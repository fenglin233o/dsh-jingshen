// Run via SPIRIT_TEST_PAIRING=1 SPIRIT_DEPLOYMENT=tls|http|proxy and
// tests/voice-harness-browser-smoke.mjs. Use an isolated private test network.
import assert from 'node:assert/strict'
import { writeFileSync,existsSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

export async function verifyDeployment({mode,remote,uri,browser,scratch,token,state,address,poll,recorded,archive}) {
  const {rootUrl,origin,fetchLocal,prefix}=remote
  const checks=[]
  const pass=name=>{ checks.push(name); console.log('PASS',name) }
  const button=(page,name)=>page.getByRole('button',{name,exact:true})
  const launcher=page=>page.locator('button.jingshen-launcher')
  const context=()=>browser.newContext({locale:'zh-CN',viewport:{width:1500,height:1020},
    permissions:['camera','microphone']})
  const first=await context(), second=await context()
  const owner=await first.newPage(), device=await second.newPage()
  const failures=[],paths=[],events=[]
  for (const page of [owner,device]) {
    page.setDefaultTimeout(19000)
    page.on('pageerror',e=>failures.push(e.name))
    page.on('websocket',socket=>socket.on('framereceived',({payload})=>{
      if (payload.toString().includes('approval/request')) events.push('approval')
    }))
    page.on('response',res=>{
      const url = new URL(res.url())
      if (url.pathname.includes('/personal-spirit/')) paths.push({path:url.pathname,status:res.status(),origin:url.origin})
    })
  }
  const api=(path,headers={},method='GET',body)=>fetchLocal(rootUrl+'personal-spirit/'+path,
    {headers:{'x-personal-spirit':'1',...headers},method,body,signal:AbortSignal.timeout(12000)})
  const getCookie=async ctx=>(await ctx.cookies()).map(c=>c.name+'='+c.value).join('; ')
  const ready=async page=>{
    await launcher(page).waitFor({timeout:30000})
    const notice=page.getByRole('dialog',{name:/预览版说明|Preview Notice/})
    await notice.waitFor({timeout:4000}).catch(()=>{})
    if(await notice.isVisible()) await notice.getByRole('button',{name:/继续|Continue/}).click()
    assert.equal(await page.evaluate(()=>isSecureContext), mode!=='http')
  }
  try {
    await owner.goto(uri)
    await ready(owner)
    const cookie=await getCookie(first)
    assert(cookie)
    assert((await first.cookies()).some(c=>c.httpOnly && c.path===prefix && c.secure===(mode!=='http')))
    assert.equal((await api('api/chat',{cookie})).status,200)
    pass('Host login link, browser Cookie and authenticated chat')
    const other=await first.newPage()
    await other.goto(remote.foreignUrl)
    const target=rootUrl+'personal-spirit/api/permissions'
    const [crossSite]=await Promise.all([other.waitForResponse(target),other.evaluate(async url=>{
      await fetch(url,{ mode:'no-cors', method:'POST', credentials:'include', body:JSON.stringify({mode:'full'}) })
    },target)])
    assert.equal(crossSite.status(),403)
    await other.close()
    pass('real cross-site browser POST rejected')
    await device.goto(mode==='proxy' ? rootUrl.slice(0,-1) : rootUrl)
    assert.equal(device.url(),rootUrl)
    await device.getByRole('button',{name:/申请配对|Request to pair/}).click()
    await device.locator('dsh-device-pairing code').waitFor()
    await button(owner,'账号菜单').click()
    await owner.getByText('设置',{exact:true}).first().click()
    await owner.getByText('远程连接',{exact:true}).first().click()
    await button(owner,'批准').waitFor()
    const code=await device.locator('dsh-device-pairing code').innerText()
    assert(code && await owner.locator('code').filter({hasText:code}).count()===1,'same pairing code on both devices')
    const cases=[
      ['api/chat'],['api/model'],['api/state'],['api/mediation'],['api/export'],['api/voice/status'],['api/vision'],
      ['api/expressions'],['assets/fish/activity.png'],['assets/voice/vad/fvad.wasm'],
      ['api/permissions',{mode:'full'}],['api/control',{action:'stop'}],['api/stop',{id:'missing'}],
      ['api/memory',{action:'forget',id:'missing'}],['api/chat',{requestId:'negative',text:'must never run'}],
      ['api/model',{provider:'deepseek-official',model:'deepseek-flash'}],
      ['api/voice/call',{}],['api/voice/audio',{}],['api/vision/start',{}],['api/vision/frame',{}],['api/expressions',{}],
    ]
    const deny=async(headers,status)=>{
      for(const [path,data] of cases) {
        const res=await api(path,headers,data?'POST':'GET',JSON.stringify(data))
        await res.arrayBuffer()
        assert.equal(res.status,status,path+' expected '+status+' saw '+res.status)
      }
    }
    await deny({},401)
    await deny({'x-fixture-guest':token},403)
    const wrong = rootUrl.replace(new URL(origin).hostname,'wrong.test')
    assert.equal((await fetchLocal(wrong+'personal-spirit/api/chat',{headers:{'x-personal-spirit':'1'}})).status,403)
    const unmarked=await fetchLocal(rootUrl+'personal-spirit/api/export',{headers:{cookie}})
    assert.equal(unmarked.status,403)
    for(const mismatch of [{origin:'https://wrong.test'}, {origin:'null'}, {'sec-fetch-site':'cross-site'},
      {origin:origin.replace(/^https?:/,mode==='http'?'https:':'http:'),'x-forwarded-proto':mode==='http'?'https':'http'}]) {
      assert.equal((await api('api/permissions',{cookie,...mismatch},'POST','{"mode":"full"}')).status,403)
    }
    assert.equal((await (await api('api/state',{cookie})).json()).permissions.mode,'ask')
    pass('anonymous 401 and non-owner 403 across '+cases.length+' routes, wrong authority, scheme, origin, Fetch Metadata and missing marker')
    assert.equal((await api('api/state',{cookie:await getCookie(second)})).status,401)
    await button(owner,'批准').click()
    await ready(device)
    pass('independent browser paired by owner in Remote Connection settings')
    const paired=await getCookie(second)
    assert(paired && paired!==cookie)
    assert.equal((await api('api/chat',{cookie:paired})).status,200)
    const fish=device.locator('.jingshen-window')
    const send=async text=>{
      await fish.getByRole('textbox',{name:'给精神发消息'}).fill(text)
      await button(fish,'发送消息').click()
    }
    await device.bringToFront()
    await launcher(device).click()
    await send('小肥鱼，今天我们先做什么？')
    await fish.getByText(/我们先把手上的资料放在一起/).waitFor()
    await button(fish,'选择主会话模型').click()
    const model=fish.getByRole('combobox',{name:'模型',exact:true})
    for(const choice of [['deepseek-official','deepseek-flash'],['openai','gpt-6.3-astra']]) {
      await model.selectOption(JSON.stringify(choice))
      await button(fish,'应用模型').click()
      await poll(async()=> (await (await api('api/model',{cookie:paired})).json()).selected?.model === choice[1],'model persisted')
    }
    await button(fish,'返回通讯').click()
    pass('paired fish chat and model change in both directions')
    await send('验收记忆')
    await fish.getByText('验收记忆已响应',{exact:true}).waitFor()
    await button(fish,'管理精神').click()
    await button(fish,'暂停活动').click()
    await button(fish,'恢复活动').click()
    await button(fish,'暂停活动').waitFor()
    await fish.locator('.sp-count').click()
    await fish.locator('.sp-jump[data-kind="memory"]').first().click()
    await button(fish,'查看依据').click()
    await button(fish,'查看记忆依据').click()
    await button(fish,'纠正').click()
    await fish.getByLabel('纠正后的内容').fill('合成测试改在北馆办理')
    await button(fish,'确认纠正').click()
    await fish.locator('.sp-sheet').getByText('记忆已更新。',{exact:true}).waitFor()
    await button(fish.locator('.sp-sheet'),'关闭').click()
    const exported=await (await api('api/export',{cookie:paired})).json()
    assert(exported.state.memories.some(m=>m.statement==='合成测试改在北馆办理'))
    assert.equal(exported.state.permissions.mode,'ask')
    await button(fish,'返回通讯').click()
    pass('paired browser paused, resumed, corrected live memory and exported the new state')
    const [seen]=await Promise.all([device.waitForResponse(r=>r.url().endsWith('/api/expressions') && r.request().method()==='POST' && r.ok()), send('验收表情')])
    await fish.getByText('验收表情已响应',{exact:true}).waitFor()
    assert.equal((await seen.json()).accepted,true)
    pass('fish expression received and acknowledged')
    for(const label of ['拒绝','允许']) {
      const dir=join(scratch,'home','isolated-'+label)
      await send('验收'+label)
      const approval=fish.getByRole('region',{name:'敏感操作审批'})
      const action=button(approval,label==='允许'?'允许一次':label)
      await action.waitFor()
      assert(!existsSync(dir))
      await action.click()
      await fish.getByText('验收'+label+'已响应',{exact:true}).waitFor()
      assert.equal(existsSync(dir),label==='允许')
    }
    assert(events.includes('approval'))
    pass('native approval over WebSocket, real rejected and accepted isolated workspace operations')
    if(mode!=='http') {
      await device.evaluate(()=>{
        window.testTracks=[]
        const capture=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
        navigator.mediaDevices.getUserMedia=async spec=>{
          const stream=await capture(spec)
          window.testTracks.push(...stream.getTracks())
          return stream
        }
      })
      await button(fish,'语音通话').click()
      await button(fish,'视觉').click()
      await button(fish,'摄像头').click()
      await fish.locator('.spirit-vision-controls input[type=checkbox]').first().check()
      const [start]=await Promise.all([device.waitForResponse(r=>r.url().endsWith('/api/vision/start') && r.ok()),button(fish,'开启摄像头').click()])
      const share=await start.json()
      await poll(()=>recorded('image').length>0,'camera reached controlled transport')
      const [opening]=await Promise.all([device.waitForResponse(r=>r.url().includes('/api/voice/call?') && r.ok()),button(fish,'接通并开麦').click()])
      const call=await opening.json()
      await button(fish,'关麦').waitFor()
      await device.waitForFunction(()=>['audio','video'].every(k=>window.testTracks.some(t=>t.kind===k && t.readyState==='live')))
      assert.equal((await api('api/voice/hangup?call='+call.id,{cookie},'POST')).status,403)
      assert.equal((await api('api/vision/stop',{cookie},'POST',JSON.stringify({token:share.token}))).status,403)
      assert.equal((await (await api('api/vision',{cookie})).json()).active,true)
      pass('camera and microphone active, second owner cannot reuse media grants')
    } else {
      assert(await device.evaluate(()=>!navigator.mediaDevices))
      pass('plain HTTP remains an insecure context with capture unavailable')
    }
    await owner.getByRole('button',{name:/退出登录：/}).first().click()
    await owner.getByRole('dialog').getByRole('button',{name:'退出登录',exact:true}).click()
    await poll(async()=>(await api('api/chat',{cookie:paired})).status===401,'old cookie revoked')
    assert.equal((await api('api/chat',{cookie})).status,200)
    pass('device logout rejects the old cookie and leaves the first device signed in')
    if(mode!=='http') {
      await poll(async()=>!(await (await api('api/vision',{cookie})).json()).active,'revoked camera closed')
      await poll(async()=>device.evaluate(()=>window.testTracks ? window.testTracks.every(t=>t.readyState==='ended') : !document.querySelector('.jingshen-launcher')).catch(()=>false),'revoked media tracks ended')
      pass('revocation closed the active camera and microphone')
    }
    await deny({cookie:paired},401)
    const {revision,cursor}=(await (await api('api/chat',{cookie})).json()).presence.expressions
    const waiting=api('api/expressions?revision='+revision+'&after='+cursor,{cookie})
    await delay(250)
    writeFileSync(address+'.advance','1')
    await poll(()=>existsSync(address+'.advanced'),'fixture time advance')
    assert.equal((await waiting).status,401)
    await deny({cookie},401)
    pass('signed expiry terminates a pending read and the Host rejects all covered routes after expiry or revocation')
    assert(paths.length && paths.every(p=>p.origin===origin && p.path.startsWith(prefix+'personal-spirit/')))
    assert.deepEqual(failures,[])
    writeFileSync(join(scratch,'report.json'),JSON.stringify({mode,checks,archive,chromium:browser.version(),passed:true},null,2))
  } catch (error) {
    console.log('errors',failures,'paths',paths.slice(-4).map(p=>[p.path,p.status]))
    throw error
  }
}
