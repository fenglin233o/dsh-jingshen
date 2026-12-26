import assert from 'node:assert/strict'

// Use the same 0.4.0-rc.1 login as Web. Each isolated restart has a new origin and credential.
export async function testLogin(url, expectedOrigin) {
  const target = new URL(url)
  assert(target.hostname === '127.0.0.1' && target.origin === expectedOrigin)
  const response = await fetch(target, { redirect: 'manual', signal: AbortSignal.timeout(10_000) })
  assert.equal(response.status, 303, 'Harness login required')
  const cookie = response.headers.getSetCookie()[0]?.split(';')[0]
  assert(cookie, 'Harness did not issue a browser cookie')
  return cookie
}
