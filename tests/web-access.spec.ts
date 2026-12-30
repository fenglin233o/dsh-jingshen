// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { sameOrigin } from '../src/web-access.ts'
import { spiritPath, spiritFetch } from '../src/web-client.ts'

afterEach(() => {
  document.querySelectorAll('base').forEach(element => element.remove())
  history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
})

describe('0.4.0-rc.2 Web deployment', () => {
  const path = '/personal-spirit/api/export'
  it('keeps the external mount for both application entry paths', async () => {
    const base = document.createElement('base')
    base.href = './'
    document.head.append(base)
    for (const root of ['/', '/nested/app/', '/nested/app/index.html?test=1']) {
      history.replaceState(null, '', root)
      const prefix = root === '/' ? '' : '/nested/app'
      expect(spiritPath(path + '?before=2')).toBe(prefix + path + '?before=2')
      expect(spiritPath('/personal-spirit/assets/fish/activity.png')).toBe(prefix + '/personal-spirit/assets/fish/activity.png')
    }
    const fetch = vi.fn(async () => new Response())
    vi.stubGlobal('fetch', fetch)
    await spiritFetch(path)
    expect(fetch).toHaveBeenCalledWith('/nested/app' + path, expect.objectContaining({
      credentials: 'same-origin', mode: 'same-origin', redirect: 'error', cache: 'no-store',
    }))
    expect(spiritPath.bind(null, '/personal-spirit/../elsewhere')).toThrow()
    base.href = '//elsewhere.test/app/'
    expect(() => spiritFetch(path)).toThrow()
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('checks the public HTTPS scheme even when the Host uses a loopback HTTP listener', () => {
    const advertised = 'https://my.test:9443/prefix/'
    const headers = { host:'my.test:9443', origin:'https://my.test:9443', 'x-personal-spirit':'1' }
    expect(sameOrigin(headers,'http:',advertised)).toBe(true)
    expect(sameOrigin(headers,'https:')).toBe(true)
    expect(sameOrigin({ ...headers, 'x-forwarded-proto':'https' },'http:')).toBe(false)
    for (const origin of ['http://my.test:9443','https://my.test','https://other.test:9443','null']) {
      expect(sameOrigin({ ...headers,origin }, 'http:', advertised)).toBe(false)
    }
    for (const site of ['cross-site','same-site','none']) {
      expect(sameOrigin({ ...headers,'sec-fetch-site':site },'http:',advertised)).toBe(false)
    }
    expect(sameOrigin({ ...headers,host:'localhost:3080',origin:'http://localhost:3080' },'http:',advertised)).toBe(true)
    expect(sameOrigin({ ...headers,host:'[::1]:3080',origin:'https://[::1]:3080' },'https:')).toBe(true)
  })
})
