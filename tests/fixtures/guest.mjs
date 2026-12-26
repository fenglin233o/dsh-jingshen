// Local negative control only. This provider can only produce a non-owner.
import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'

export const inject = ['connection','connection.authentication']
export function apply(ctx) {
  const { SPIRIT_TEST_TOKEN:secret, SPIRIT_TEST_ADDRESS_FILE:file, SPIRIT_TEST_WIRE:wire } = process.env
  assert(secret && file && wire && process.env.DSH_HOME)
  const guest = ctx.connection.createPeer({ principal:{ kind:'fixture-guest' }, interactions:'answer' })
  ctx.connection.authentication.register({ authenticate({headers}) {
    const value = headers instanceof Headers ? headers.get('x-fixture-guest') : headers['x-fixture-guest']
    if (value === secret) return guest
  } })
  // Move the disposable process clock only. The Host still checks its own
  // signed login, expiry and revocation state, including across open streams.
  const now = Date.now
  const timer = setInterval(()=>{
    if (existsSync(file + '.advance')) {
      Date.now = () => now() + 31 * 86400000
      clearInterval(timer)
      writeFileSync(file+'.advanced','ok')
    }
  },100)
  ctx.effect(()=>()=>{clearInterval(timer); Date.now=now})
  writeFileSync(file,'ready')
}
