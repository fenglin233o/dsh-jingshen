// Isolated 0.4.0-rc.2 deployment tests only. No system trust change or real DNS.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { networkInterfaces } from 'node:os'
import http from 'node:http'
import https from 'node:https'
import { once } from 'node:events'
import { Readable } from 'node:stream'

async function listen(server, host) {
  server.listen(0, host)
  await once(server, 'listening')
  return server.address().port
}

export function certificates(root, ip) {
  const cmd = (...args) => execFileSync('openssl', args, { cwd: root, stdio: 'pipe' })
  cmd('req','-x509','-days','2','-newkey','rsa:2048','-nodes','-keyout','ca.key','-out','ca.pem',
    '-subj','/CN=Spirit disposable local test CA','-addext','basicConstraints=critical,CA:TRUE')
  cmd('req','-new','-nodes','-newkey','rsa:2048','-keyout','server.key','-out','server.csr','-subj','/CN=spirit.test')
  writeFileSync(join(root,'extension'), 'basicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:spirit.test,DNS:wrong.test,DNS:vision-media.test,DNS:ungranted-media.test,IP:' + ip + '\n')
  cmd('x509','-req','-in','server.csr','-CA','ca.pem','-CAkey','ca.key','-CAcreateserial','-days','2','-out','server.pem','-extfile','extension')
  for (const dir of ['.pki/nssdb','.local/share/pki/nssdb']) {
    const path = join(root,dir)
    mkdirSync(path,{recursive:true})
    execFileSync('certutil',['-N','-d','sql:'+path,'--empty-password'])
    execFileSync('certutil',['-A','-d','sql:'+path,'-t','C,,','-n','Only for this test','-i',join(root,'ca.pem')])
  }
  return { cert: join(root,'server.pem'), key: join(root,'server.key'), ca: readFileSync(join(root,'ca.pem')) }
}

// Preserve Host, Origin and Upgrade. Only the external mount and Cookie scope
// change. Do not expose the loopback test harness's own control endpoints.
function proxyServer(tls, port, prefix) {
  const server = https.createServer({cert:readFileSync(tls.cert),key:readFileSync(tls.key)})
  function forward(req, output, head) {
    if (!head && req.url.split('?')[0] === prefix.slice(0,-1)) {
      const query = req.url.slice(prefix.length-1)
      output.writeHead(308, {location:prefix+query}).end()
      return
    }
    if (!req.url.startsWith(prefix) || req.url.includes('__spirit-fixture')) return output.destroy()
    const upstream = http.request({ hostname:'127.0.0.1', port, method:req.method, headers:req.headers,
      path:req.url.slice(prefix.length-1) })
    upstream.on('error',()=>output.destroy())
    if (head) {
      upstream.on('upgrade',(res,socket,back)=> {
        output.write('HTTP/1.1 101 Switching Protocols\r\n')
        for (let i=0;i<res.rawHeaders.length;i+=2) output.write(res.rawHeaders[i]+': '+res.rawHeaders[i+1]+'\r\n')
        output.write('\r\n')
        if (head.length) socket.write(head)
        if (back.length) output.write(back)
        socket.on('error',()=>output.destroy())
        output.on('error',()=>socket.destroy())
        output.on('close',()=>socket.destroy())
        socket.on('close',()=>output.destroy())
        output.pipe(socket).pipe(output)
      })
      upstream.on('response',()=>output.destroy())
      upstream.end()
      return
    }
    upstream.on('response',res=>{
      const headers = {...res.headers}
      if (headers['set-cookie']) headers['set-cookie'] = headers['set-cookie'].map(s=>s.replace(/Path=\//i,'Path='+prefix)+'; Secure')
      output.writeHead(res.statusCode,headers)
      res.on('error',()=>output.destroy()).pipe(output)
    })
    output.once('close',()=>upstream.destroy())
    req.pipe(upstream)
  }
  server.on('request', (req,res)=>forward(req,res))
  server.on('upgrade', forward)
  return server
}

export async function deployment(mode,scratch) {
  assert(['tls','http','proxy'].includes(mode))
  const root = join(scratch,'isolated-chromium')
  mkdirSync(root,{mode:0o700})
  const ip = Object.values(networkInterfaces()).flat().find(i=>!i.internal && i.family==='IPv4'
    && /^(?:10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)/.test(i.address))?.address
  assert(ip,'Run in an isolated network with a private, non-loopback IPv4 interface')
  const native = mode === 'tls', proxy = mode === 'proxy'
  const listenIp = proxy ? '127.0.0.1' : ip
  const tls = mode === 'http' ? null : certificates(root,ip)
  const reservation = http.createServer()
  const port = await listen(reservation,listenIp)
  const prefix = proxy && process.env.SPIRIT_PROXY_ROOT !== '1' ? '/lab/ui/' : '/'
  const edge = proxy && proxyServer(tls,port,prefix)
  const externalPort = proxy ? await listen(edge,ip) : port
  await new Promise(resolve=>reservation.close(resolve))
  const origin = (tls ? 'https://spirit.test:' : 'http://'+ip+':')+externalPort
  const rootUrl = origin + prefix
  const foreign = tls ? https.createServer({cert:readFileSync(tls.cert),key:readFileSync(tls.key)}) : http.createServer()
  foreign.on('request',(_req,res)=>res.writeHead(200,{'content-type':'text/html'}).end('<title>Other site</title>'))
  const foreignUrl = (tls ? 'https' : 'http')+'://wrong.test:'+await listen(foreign,ip)+'/'
  const flags = ['--host', listenIp, '--port',String(port), '--no-open',
    ...(tls ? ['--public-url',rootUrl,'--trusted-host',new URL(origin).host] : []),
    ...(native ? ['--tls-cert',tls.cert,'--tls-key',tls.key] : [])]
  const browserEnv = { PATH:process.env.PATH, HOME:root, XDG_CONFIG_HOME:join(root,'.config'), XDG_DATA_HOME:join(root,'.local/share') }
  const chromiumFlags = ['--host-resolver-rules=MAP spirit.test '+ip+', MAP wrong.test '+ip]
  const fetchLocal = (url,options={}) => new Promise((resolve,reject)=>{
    const target = new URL(url)
    assert([origin,origin.replace(new URL(origin).hostname,'wrong.test')].includes(target.origin))
    const request = (tls ? https : http).request(target,{ ...options, ca:tls?.ca, family:4, lookup:(_host,_o,cb)=>cb(null,ip,4) },res=>{
      const headers = new Headers()
      for(let i=0;i<res.rawHeaders.length;i+=2) headers.append(res.rawHeaders[i],res.rawHeaders[i+1])
      resolve(new Response(Readable.toWeb(res),{status:res.statusCode,headers}))
    })
    request.once('error',reject)
    request.end(options.body)
  })
  return { origin,rootUrl,prefix,flags,browserEnv,chromiumFlags,fetchLocal,foreignUrl,close() {
    for (const server of [foreign,edge]) if (server) { server.close(); server.closeAllConnections() }
  } }
}
