/** 0.4.0-rc.1 serves its index with <base href="./">. A prefix belongs to the
 * document, not the listener. Never send state or a recording to another origin. */
export function spiritPath(path: string): string {
  if (!path.startsWith('/personal-spirit/')) throw new Error('精神资源地址无效')
  if (typeof document === 'undefined') return path
  const base = new URL('./', document.baseURI)
  const target = new URL(path.slice(1), base)
  if (!['https:', 'http:'].includes(base.protocol) || base.origin !== window.location.origin ||
      !target.pathname.startsWith(base.pathname + 'personal-spirit/') || target.pathname.startsWith('//')) {
    throw new Error('请从当前 Harness 的同源入口重新打开。')
  }
  return target.pathname + target.search
}

export function spiritFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  headers.set('x-personal-spirit', '1')
  return fetch(spiritPath(path), { ...init, headers, credentials: 'same-origin', mode: 'same-origin', redirect: 'error', cache: 'no-store' })
}

/** getRandomValues remains available on a private HTTP network without
 * enabling camera or microphone APIs that browsers reserve for secure contexts. */
export function requestId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const digits = crypto.getRandomValues(new Uint8Array(16))
  digits[6] = (digits[6]! & 15) | 64
  digits[8] = (digits[8]! & 63) | 128
  return Array.from(digits, (n, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + n.toString(16).padStart(2, '0')).join('')
}
