import { readFileSync } from 'node:fs'

type Kernel = {
  memory: WebAssembly.Memory
  reserve(size: number): number
  compile(): void
  scan(): number
  results(): number
}
const encoder = new TextEncoder()
let compiled: WebAssembly.Module | undefined
function load() {
  return compiled ??= new WebAssembly.Module(readFileSync(new URL('../kernel/names.wasm', import.meta.url)))
}

/** Match distinct non-empty names only. The output changes priority, never truth.
 * Return undefined to use the same literal predicate in JS on unsupported hosts. */
export function matchNames(names: string[], module = load): ((subject: string) => string[]) | undefined {
  try {
    const size = names.reduce((n, name) => n + 4 + Buffer.byteLength(name), 0)
    if (!size || size > 2_000_000) return
    const binary = module()
    if (WebAssembly.Module.imports(binary).length) return
    const api = new WebAssembly.Instance(binary).exports as Kernel
    const ptr = api.reserve(size)
    const data = new Uint8Array(api.memory.buffer, ptr, size)
    const header = new DataView(api.memory.buffer, ptr, size)
    let at = 0
    for (const name of names) {
      const length = encoder.encodeInto(name, data.subarray(at + 4)).written
      header.setUint32(at, length, true)
      at += length + 4
    }
    api.compile()
    return subject => {
      const size = Buffer.byteLength(subject), ptr = api.reserve(size)
      encoder.encodeInto(subject, new Uint8Array(api.memory.buffer, ptr, size))
      const length = api.scan(), offset = api.results()
      return Array.from(new Uint32Array(api.memory.buffer, offset, length), i => names[i]!)
    }
  } catch {
    return undefined
  }
}
