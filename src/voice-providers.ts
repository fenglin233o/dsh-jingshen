import type { Context } from '@deepseek-ai/cordis'
import { BREEZE_MODEL, BREEZE_VOICE, breezeKey, streamBreeze } from './breeze-voice.ts'
import { AudioUnavailable, selectInput, type Input } from './cloud-audio.ts'
import type { MediaRoute } from './media-route.ts'
import type { SpeechLanguage, VoiceAvailability, VoiceMessage } from './voice-protocol.ts'

type Synthesis = {
  info: NonNullable<VoiceAvailability['output']>
  stream(message: VoiceMessage, signal: AbortSignal, language?: SpeechLanguage): Promise<ReadableStream<Uint8Array>>
}
export interface VoiceProviders {
  input: Input | null
  inputError?: string
  output: Synthesis | null
  setup?: { kind: 'breeze-key' }
}

export class VoiceProviderDiscovery {
  private readonly lifecycle = new AbortController()
  constructor(private readonly ctx: Context, private readonly env = process.env) {}

  async detect(route?: MediaRoute, guard: () => void = () => {}): Promise<VoiceProviders> {
    this.lifecycle.signal.throwIfAborted()
    let input: Input | null = null, inputError: string | undefined
    try {
      if (!route) throw new AudioUnavailable('请先选择主会话模型。')
      input = await selectInput(this.ctx, route, guard)
    } catch (error) {
      inputError = error instanceof AudioUnavailable ? error.message : '无法核实所选模型的语音输入或凭据。'
    }
    const keyConfigured = !!await breezeKey(this.ctx, this.env)
    this.lifecycle.signal.throwIfAborted()
    if (!keyConfigured) return { input, inputError, output: null, setup: { kind: 'breeze-key' } }
    return { input, inputError,
      output: {
        info: { name: '大肥鱼·迷糊版', provider: 'breezeblue', model: BREEZE_MODEL, voice: BREEZE_VOICE, location: 'cloud' },
        stream: async (message, signal, language) => {
          const caller = AbortSignal.any([signal, this.lifecycle.signal])
          caller.throwIfAborted()
          const key = await breezeKey(this.ctx, this.env)
          caller.throwIfAborted()
          if (!key) throw new Error('请先设置 BreezeBlue API Key')
          return streamBreeze(key, message, caller, language)
        },
      },
    }
  }

  close(): void { this.lifecycle.abort() }
}
