export const VOICE_PATH = '/personal-spirit/api/voice'
export const RECORD_RATE = 16_000
export const PLAY_RATE = 24_000
export const MAX_UTTERANCE_SECONDS = 25
export const MAX_WAV_BYTES = 44 + RECORD_RATE * 2 * MAX_UTTERANCE_SECONDS

export type VoiceTone = 'neutral' | 'warm' | 'serious' | 'gentle' | 'playful'
export type VoiceLanguage = 'zh' | 'en'
export type SpeechLanguage = VoiceLanguage | 'mixed'
export function speechLanguage(text: string): SpeechLanguage {
  const latin = /\p{Script=Latin}/u.test(text)
  if (/\p{Script=Han}/u.test(text)) return latin ? 'mixed' : 'zh'
  return latin ? 'en' : 'zh'
}
export interface VoiceMessage { id: string; text: string; tone?: VoiceTone }
export interface VoiceDelivery extends VoiceMessage { sequence: number }
export interface VoiceAvailability {
  input: { name: string; provider: string; model: string; kind: 'native-audio' | 'deepseek-asr' | 'gpt-transcribe'; location: 'cloud' } | null
  inputError?: string
  consent?: string
  output: { name: string; model: string; voice: string; location: 'cloud'; provider: 'breezeblue' } | null
  setup?: { kind: 'breeze-key' }
  active: boolean
}
export type VoiceEvent =
  | { type: 'ready' | 'heartbeat' }
  | { type: 'closed'; reason: string }
  | { type: 'withdrawn'; id: string }
  | { type: 'speech'; message: VoiceDelivery }
