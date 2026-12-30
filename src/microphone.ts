import { MAX_UTTERANCE_SECONDS, PLAY_RATE } from './voice-protocol.ts'

/** One detector per microphone grant. All windows are measured in 20 ms worklet
 * frames. No stored setting, cross-device baseline or initial period of deafness. */
export class SpeechGate {
  private head: Float32Array[] = []
  private utterance: Float32Array[] | null = null
  private quiet = 0
  private age = 0
  private room: number[] = []
  private floor = 0.0005
  private onset: number[] = []

  constructor(private readonly begin: () => void, private readonly complete: (frames: Float32Array[]) => void,
    private readonly calibrated?: () => void, private readonly audibleFrame?: () => void) {}

  private learn(energy: number) {
    this.room.push(energy)
    if (this.room.length > 24) this.room.shift()
    // Isolated knocks cannot set the background level. Follow quieter rooms
    // faster than rising levels and only learn from the non-speech channel.
    const sorted = this.room.slice().sort((a, b) => a - b)
    const estimate = sorted[Math.floor(sorted.length * .3)]!
    const rate = this.room.length < 8 ? .45 : estimate < this.floor ? .35 : .18
    this.floor += (estimate - this.floor) * rate
  }

  frame(frame: Float32Array, playback: boolean, voiced: boolean, echo = false): void {
    let sum = 0
    for (const sample of frame) sum += sample * sample
    const energy = Math.sqrt(sum / frame.length)
    if (!voiced && !playback && !echo) this.learn(energy)
    if (++this.age === 12) this.calibrated?.()
    const ratio = this.utterance ? 1.25 : playback ? 3.2 : 1.9
    const foreground = !echo && voiced && energy >= Math.max(.0005, this.floor * ratio)
    // During the first few frames and immediately after noise changes WebRTC
    // can flag a fan as voiced. Require sustained, modulated foreground. Trim
    // the two extremes so an isolated impulse cannot supply the modulation.
    this.onset.push(foreground ? energy : 0)
    if (this.onset.length > 12) this.onset.shift()
    const levels = this.onset.filter(Boolean).sort((a, b) => a - b)
    const peak = levels.at(-2) ?? 0
    const strong = levels.filter(level => level >= peak * .2)
    const modulated = strong.length >= 5 && peak > strong[1]! * 1.28
    const audible = foreground && (levels.length < 12 || modulated)
    // Confirmed playback must not re-enter a request via the pre-roll.
    if (echo) frame.fill(0)
    if (!this.utterance) {
      this.head.push(frame)
      if (this.head.length > 24) this.head.shift()
      if (!foreground || !modulated || strong.length < (playback ? 9 : 6)) return
      this.utterance = this.head
      this.head = []
      this.quiet = 0
      this.begin()
      this.audibleFrame?.()
      return
    }
    if (audible) this.audibleFrame?.()
    this.utterance.push(frame)
    this.quiet = audible ? 0 : this.quiet + 1
    if (this.quiet < 38 && this.utterance.length < MAX_UTTERANCE_SECONDS * 50) return
    const utterance = this.utterance
    this.utterance = null
    this.onset = []
    this.complete(utterance)
  }
}

/** Local second line of defense after the browser's echo canceller. Match
 * actual scheduled PCM over plausible acoustic delays, independently of gain.
 * Keep a full 8 kHz reference. At 4 kHz the fractional phase of a 24 kHz
 * block resampled by the browser could hide a syllable at the output tail. */
const referenceRate = 8000
const samplesPerFrame = referenceRate / 50
const delaySamples = Math.round(referenceRate * .35)
export class PlaybackReference {
  private readonly ring = new Float32Array(referenceRate * 3)
  private readonly block = new Float32Array(samplesPerFrame)
  private end = 0
  private lag?: number
  private lastMatch = -1

  add(samples: Float32Array, at: number) {
    const start = Math.round(at * referenceRate)
    const stride = PLAY_RATE / referenceRate
    for (let i = Math.max(this.end, start - this.ring.length); i < start; i++) this.ring[i % this.ring.length] = 0
    for (let i = 0; i < samples.length; i += stride) {
      let sum = 0
      for (let j = i; j < Math.min(i + stride, samples.length); j++) sum += samples[j]!
      this.ring[(start + i / stride) % this.ring.length] = sum / stride
    }
    this.end = start + Math.ceil(samples.length / stride)
  }

  stop(at: number) {
    this.end = Math.min(this.end, Math.round(at * referenceRate))
  }

  matches(frame: Float32Array, at: number) {
    const now = Math.round(at * referenceRate)
    // Once locked, search only around the measured path. This both bounds
    // the normal cost and avoids matching unrelated periodic vowels.
    const locked = this.lag !== undefined && at - this.lastMatch < .16
    const until = Math.min(this.end, now, locked ? now - this.lag! + referenceRate * .012 : Infinity)
    const from = Math.max(0, now - delaySamples, locked ? now - this.lag! - referenceRate * .012 - samplesPerFrame : 0)
    if (until - from < samplesPerFrame) return false
    let power = 0
    for (let i = 0; i < samplesPerFrame; i++) {
      const start = Math.floor(i * frame.length / samplesPerFrame)
      const end = Math.floor((i + 1) * frame.length / samplesPerFrame)
      let sum = 0
      for (let j = start; j < end; j++) sum += frame[j]!
      const value = this.block[i] = sum / (end - start)
      power += value * value
    }
    if (!power) return false
    let energy = 0, best = 0, lag = 0
    for (let i = from; i < from + samplesPerFrame; i++) energy += this.ring[i % this.ring.length]! ** 2
    for (let start = from; start <= until - samplesPerFrame; start++) {
      const delay = now - start - samplesPerFrame
      if (energy > 1e-7) {
        let dot = 0
        for (let j = 0; j < samplesPerFrame; j++) dot += this.block[j]! * this.ring[(start + j) % this.ring.length]!
        const score = dot * dot / (power * energy)
        if (score > best && (score > .92 || Math.abs(dot) <= 1.5 * energy)) { best = score; lag = delay }
      }
      energy += this.ring[(start + samplesPerFrame) % this.ring.length]! ** 2 - this.ring[start % this.ring.length]! ** 2
    }
    // A quiet caller and the speaker can occupy the same 20 ms window.
    // After projecting the mic onto the best playback signal, keep frames
    // with a sizeable unexplained component for the speech detector.
    if (best < (locked ? .58 : .8) || best < .88 && (1 - best) * power > samplesPerFrame * .003 ** 2) return false
    this.lag = lag
    this.lastMatch = at
    return true
  }
}
