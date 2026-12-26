window.__ModuleLoader__.load({id:`dsh-jingshen`,factory:e=>{var t={exports:{}},n=t.exports;Object.defineProperty(n,Symbol.toStringTag,{value:`Module`});let y=e("react"),i=e("react/jsx-runtime");function a(e){if(!e)return!1;let t=e.model.trim().toLowerCase().split(`/`).at(-1);return/^(?:(?:[a-z]{2}|global)\.)?(?:anthropic\.)?claude(?:$|[-_.:@\s]|[0-9])/.test(t)}function o(e){if(!e.startsWith(`/personal-spirit/`))throw Error(`精神资源地址无效`);if(typeof document>`u`)return e;let t=new URL(`./`,document.baseURI),n=new URL(e.slice(1),t);if(![`https:`,`http:`].includes(t.protocol)||t.origin!==window.location.origin||!n.pathname.startsWith(t.pathname+`personal-spirit/`)||n.pathname.startsWith(`//`))throw Error(`请从当前 Harness 的同源入口重新打开。`);return n.pathname+n.search}function s(e,t={}){let n=new Headers(t.headers);return n.set(`x-personal-spirit`,`1`),fetch(o(e),{...t,headers:n,credentials:`same-origin`,mode:`same-origin`,redirect:`error`,cache:`no-store`})}function c(){if(typeof crypto.randomUUID==`function`)return crypto.randomUUID();let e=crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16));return e[6]=e[6]&15|64,e[8]=e[8]&63|128,Array.from(e,(e,t)=>([4,6,8,10].includes(t)?`-`:``)+e.toString(16).padStart(2,`0`)).join(``)}var l=`.jingshen-native-interaction {
  color: inherit;
  background: color-mix(in srgb, #d78320 9%, transparent);
  border: 1px solid color-mix(in srgb, #d78320 28%, transparent);
  border-radius: 14px;
  display: grid;
  gap: 9px;
  padding: 12px 14px;
  text-align: start;
}

.jingshen-native-interaction p {
  margin: 0;
  font-size: .88rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.jingshen-native-interaction code { font-size: .78rem; overflow-wrap: anywhere; }
.jingshen-native-interaction fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.jingshen-native-interaction legend { font-weight: 600; margin-bottom: 4px; }
.jingshen-native-interaction label { display: block; font-size: .85rem; margin: 5px 0; }
.jingshen-native-interaction label small { display: block; margin-inline-start: 21px; }
.jingshen-native-interaction input[type="text"] {
  color: inherit;
  background: transparent;
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  border-radius: 8px;
  display: block;
  margin-top: 3px;
  padding: 5px 7px;
  width: 100%;
}

.jingshen-native-actions { display: flex; flex-wrap: wrap; gap: 7px; justify-content: end; }
.jingshen-native-actions button {
  color: inherit;
  background: transparent;
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  border-radius: 9px;
  cursor: pointer;
  font: inherit;
  font-size: .83rem;
  padding: 5px 10px;
}
.jingshen-native-actions button:last-child { background: #326cb1; border-color: transparent; color: white; }
.jingshen-native-actions button:disabled { cursor: default; opacity: .55; }
`;function u(e){return e?.kind===`approval`&&typeof e.answer==`function`}function d(e){return(e?.kind===`question`||e?.kind===`plan-review`)&&typeof e.answer==`function`}let f=()=>()=>{},p=e=>e instanceof Error?e.message:String(e);function m(){let e=(0,y.useRef)(!1),[t,n]=(0,y.useState)(!1),[r,i]=(0,y.useState)(``);return{pending:t,error:r,run:async t=>{if(!e.current){e.current=!0,n(!0),i(``);try{await t()}catch(t){i(p(t)),e.current=!1,n(!1)}}}}}function h({approval:e}){let{pending:t,error:n,run:r}=m(),a=e.displayReason?.[`zh-CN`]??e.displayReason?.zh??e.reason??e.displayReason?.en;return/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`jingshen-native-interaction`,"data-native-interaction":`approval`,"aria-label":`敏感操作审批`,children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`敏感操作审批`}),/* @__PURE__ */ (0,i.jsx)(`code`,{children:e.toolName}),a&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:a}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-native-actions`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:t||!e.answerable,onClick:()=>void r(async()=>{e.answerable&&await e.answer(`rejected`)}),children:`拒绝`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:t||!e.answerable,onClick:()=>void r(async()=>{e.answerable&&await e.answer(`allowed-once`)}),children:`允许一次`})]}),n&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:n})]})}function g({card:e}){let t=(0,y.useSyncExternalStore)(e.subscribe,e.getSnapshot,e.getSnapshot),{pending:n,error:r,run:a}=m(),[o,s]=(0,y.useState)({}),[c,l]=(0,y.useState)({}),u=e.questions.map(({id:e})=>({id:e,selected:o[e]??[],...c[e]?.trim()?{custom:c[e].trim()}:{}})),d=!t.closed&&t.channel!==`none`&&!n&&u.every(e=>e.selected.length||e.custom);return/* @__PURE__ */ (0,i.jsxs)(`form`,{className:`jingshen-native-interaction`,"data-native-interaction":`question`,"aria-label":`精神正在询问`,onSubmit:t=>{t.preventDefault(),d&&a(()=>e.answer({answers:u}))},onFocus:()=>e.holdFocus(),onBlur:t=>{t.currentTarget.contains(t.relatedTarget)||e.releaseFocus()},children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:e.kind===`plan-review`?`请核对方案`:`精神正在询问`}),e.questions.map(r=>/* @__PURE__ */ (0,i.jsxs)(`fieldset`,{disabled:n||t.closed,children:[/* @__PURE__ */ (0,i.jsxs)(`legend`,{children:[r.header?`${r.header} · `:``,r.question]}),r.detail&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:r.detail}),r.options?.map(t=>/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:r.multiSelect?`checkbox`:`radio`,name:r.id,checked:o[r.id]?.includes(t.label)??!1,onChange:n=>{e.engage();let i=n.target.checked;s(e=>({...e,[r.id]:r.multiSelect?i?[...e[r.id]??[],t.label]:(e[r.id]??[]).filter(e=>e!==t.label):[t.label]})),r.multiSelect||l(e=>({...e,[r.id]:``}))}}),t.label,t.description&&/* @__PURE__ */ (0,i.jsx)(`small`,{children:t.description})]},t.label)),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[r.options?.length?`其他回答`:`回答`,/* @__PURE__ */ (0,i.jsx)(`input`,{type:`text`,maxLength:8e3,value:c[r.id]??``,onChange:t=>{e.engage(),l(e=>({...e,[r.id]:t.target.value})),r.multiSelect||s(e=>({...e,[r.id]:[]}))}})]})]},r.id)),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-native-actions`,children:/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,disabled:!d,children:`发送回答`})}),r&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:r})]})}function _({ctx:e,sessionId:t,onPendingChange:n}){let r=e,a=r.uiSession?.sessionStatus,o=(0,y.useCallback)(e=>a?.subscribe(e)??f(),[a]),s=(0,y.useCallback)(()=>a?.getSnapshot().get(t)?.pendingInteraction,[a,t]),c=(0,y.useSyncExternalStore)(o,s,s);(0,y.useEffect)(()=>{if(!a)return;let e=new AbortController,n,i=!1,o=()=>{if(!(e.signal.aborted||i||n||!r.sessions.list.getSnapshot().byId[t])){i=!0;try{let i=r.sessions.retain(t,{signal:e.signal,source:`personalSpiritInteractions`});n=i,i.ready.catch(()=>{i.release(),n===i&&(n=void 0)})}catch{}finally{i=!1}}},s=r.sessions.list.subscribe(o);return o(),n||r.sessions.refresh().then(o).catch(()=>{}),()=>{e.abort(),s(),n?.release()}},[r,a,t]);let p=c?.sessionId===t&&u(c)?c:void 0,m=c?.sessionId===t&&d(c)?c:void 0,_=p||m?1:0;return(0,y.useEffect)(()=>{n?.(_)},[_,n]),(0,y.useEffect)(()=>()=>n?.(0),[n]),p?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`style`,{children:l}),/* @__PURE__ */ (0,i.jsx)(h,{approval:p},p.key)]}):m?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`style`,{children:l}),/* @__PURE__ */ (0,i.jsx)(g,{card:m},m.key)]}):null}let v={smile:[`微笑`,1700],wave:[`挥手`,2060],thoughtful:[`若有所思`,2040],excited:[`欢呼`,1740],sad:[`难过`,2080],neutral:[`收起表情`,0],nod:[`点头`,1580],shake:[`摇头`,1620],bow:[`鞠躬`,2080],wink:[`眨眼`,1480],laugh:[`开怀大笑`,1760],shy:[`害羞`,2100],heart:[`送出爱心`,2060],surprised:[`惊讶`,1650]},r={frame:0,open:!0,face:[274,195],mouth:[277,225]},b={frame:2,face:[239,186],mouth:[241,218]},x={frame:3,face:[277,205],mouth:[280,228]},S={frame:4,face:[255,184],mouth:[255,213]},C={frame:5,face:[235,200],mouth:[234,226]},w={wave:{...b,open:!0},smile:b,nod:r,shake:r,thoughtful:{...C,open:!0},sad:x,wink:{...b,open:!0},laugh:b,excited:{...S,open:!0},surprised:S,bow:C,shy:C,heart:{...C,open:!0}};function T({kind:e,speaking:t}){let n=(0,y.useId)().replaceAll(`:`,``),r=e=>`url(#${n}-${e})`,a=w[e],[s,c]=a.face,l={"--fish-x":s/5.12+`%`,"--fish-y":c/5.12+`%`,"--fish-center":(250-s)/5.12+`% 0%`},u=(e=!!a.open)=>/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`512`,height:`512`,overflow:`hidden`,children:/* @__PURE__ */ (0,i.jsx)(`image`,{width:`1536`,height:`1024`,x:-512*(a.frame%3),y:-512*Math.floor(a.frame/3),href:o(`/personal-spirit/assets/fish/${e?`social`:`social-rest`}.png`)})}),d=e===`nod`||e===`shake`,f=d||e===`wink`||e===`wave`||e===`thoughtful`||e===`heart`,p=[`smile`,`wink`,`excited`,`laugh`].includes(e),m=a.frame!==0&&(t||e===`laugh`)?/* @__PURE__ */ (0,i.jsx)(`g`,{clipPath:r(`mouth`),className:t?`spirit-fish-social-speech`:void 0,children:u(!a.open)}):null,h=f?/* @__PURE__ */ (0,i.jsx)(`g`,{className:`spirit-fish-lids`,clipPath:r(`eyes`),children:u(!1)}):null;return/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-social`,children:/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-framing`,style:l,children:/* @__PURE__ */ (0,i.jsxs)(`svg`,{className:`spirit-fish-motion`,viewBox:`0 0 512 512`,fill:`none`,focusable:`false`,children:[/* @__PURE__ */ (0,i.jsxs)(`defs`,{children:[/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-mouth`,children:/* @__PURE__ */ (0,i.jsx)(`ellipse`,{cx:a.mouth[0],cy:a.mouth[1],rx:`24`,ry:`14`})}),f&&/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-eyes`,children:e===`wink`?/* @__PURE__ */ (0,i.jsx)(`ellipse`,{cx:`203`,cy:`196`,rx:`29`,ry:`23`}):/* @__PURE__ */ (0,i.jsx)(`ellipse`,{cx:s,cy:c,rx:`67`,ry:e===`wave`?22:24})}),d&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-head`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M72 0H454V222H368Q356 246 324 230Q280 259 222 232Q202 244 179 222H72Z`})}),/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-body`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M72 217H179Q202 238 223 227Q280 254 323 225Q356 240 368 217H500V512H72Z`})})]}),e===`wave`&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-palm`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M153 261L143 252Q127 245 132 240L139 240Q128 230 139 231Q132 216 145 226Q149 211 161 232L168 225Q178 222 173 245L172 253Q164 265 153 261Z`})}),/* @__PURE__ */ (0,i.jsxs)(`linearGradient`,{id:n+`-lock`,x1:`.1`,x2:`1`,y1:`1`,y2:`0`,children:[/* @__PURE__ */ (0,i.jsx)(`stop`,{stopColor:`#4666a6`}),/* @__PURE__ */ (0,i.jsx)(`stop`,{offset:`.45`,stopColor:`#2d3f77`}),/* @__PURE__ */ (0,i.jsx)(`stop`,{offset:`.84`,stopColor:`#213560`})]})]})]}),/* @__PURE__ */ (0,i.jsxs)(`g`,{className:`spirit-fish-pose`,children:[d?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`g`,{clipPath:r(`body`),children:u()}),/* @__PURE__ */ (0,i.jsxs)(`g`,{className:`spirit-fish-head`,children:[/* @__PURE__ */ (0,i.jsx)(`g`,{clipPath:r(`head`),children:u()}),h]})]}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[u(),h,m]}),e===`wave`&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`path`,{fill:r(`lock`),d:`M123 249Q132 238 136 223Q149 224 152 215Q160 224 171 225Q179 245 171 252Q163 261 151 261Q147 256 142 251Q131 256 123 259Q130 252 132 247Z`}),/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M125 248Q145 237 151 224M129 255Q155 243 160 229M147 255Q169 245 170 231`,stroke:`#5e80b9`,strokeWidth:`1.6`,opacity:`.38`}),/* @__PURE__ */ (0,i.jsx)(`g`,{className:`spirit-fish-palm`,children:/* @__PURE__ */ (0,i.jsx)(`g`,{clipPath:r(`palm`),children:u()})}),/* @__PURE__ */ (0,i.jsx)(`g`,{className:`spirit-fish-swish`,stroke:`#6289c4`,strokeWidth:`5`,strokeLinecap:`round`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M112 238Q103 222 108 206M98 226Q94 219 96 211`})})]}),e===`shy`&&/* @__PURE__ */ (0,i.jsx)(`g`,{className:`spirit-fish-blush`,stroke:`#de7980`,strokeWidth:`3`,strokeLinecap:`round`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M178 224l5-7m2 9 5-7m69-6 5-7m2 9 5-7`})}),e===`sad`&&/* @__PURE__ */ (0,i.jsx)(`path`,{className:`spirit-fish-tear`,fill:`#98c9ee`,stroke:`#4f82b6`,strokeWidth:`1.5`,d:`M231 214C227 224 221 229 226 233Q231 237 236 232C240 227 234 221 231 214Z`})]}),e===`heart`&&/* @__PURE__ */ (0,i.jsxs)(`g`,{className:`spirit-fish-heart`,children:[/* @__PURE__ */ (0,i.jsx)(`path`,{fill:`#fb899f`,stroke:`#9e476c`,strokeWidth:`3`,d:`M214 242C198 225 170 208 178 189C184 173 206 177 214 192C221 177 242 171 250 188C260 208 230 228 214 242Z`}),/* @__PURE__ */ (0,i.jsx)(`path`,{stroke:`#fff1ef`,strokeLinecap:`round`,strokeWidth:`5`,d:`M186 196q1-8 8-9`})]}),p&&/* @__PURE__ */ (0,i.jsxs)(`g`,{fill:`#ffde8d`,stroke:`#90604c`,strokeWidth:`2`,children:[/* @__PURE__ */ (0,i.jsx)(`path`,{className:`spirit-fish-star`,d:`M112 124Q115 145 131 147Q116 150 112 171Q109 151 93 147Q108 144 112 124Z`}),/* @__PURE__ */ (0,i.jsx)(`path`,{className:`spirit-fish-star`,d:`M408 218Q411 234 423 236Q411 239 408 254Q406 239 393 236Q406 233 408 218Z`})]}),e===`surprised`&&/* @__PURE__ */ (0,i.jsx)(`path`,{className:`spirit-fish-swish`,stroke:`#7274a9`,strokeWidth:`7`,strokeLinecap:`round`,d:`M124 143l-22-21m42-1-9-25m-23 68-25-7`})]})})})}let E={working:{sheet:`activity`,frame:0,center:[-6.25,1.85],mouth:[50.8,50.6],portrait:[50.8,45],hair:[80,62],tail:[89,70],alternate:{frame:1,align:[5.7,0],cadence:`typing`}},video:{sheet:`activity`,frame:2,center:[-.4,1.7],mouth:[44.7,51],portrait:[44.8,46.2],hair:[75,64],tail:[83,70],alternate:{frame:3,align:[-3.5,-.2],cadence:`scrolling`}},observing:{sheet:`activity`,frame:5,center:[2.7,.6],mouth:[38.4,43],portrait:[38.2,38],hair:[66,57],tail:[78,69]},sleep:{sheet:`activity`,frame:4,center:[5.3,-6.3],mouth:[46,64],portrait:[48,60],hair:[24,70],tail:[80,72]}},D={sheet:`social`,frame:0,center:[-7,.7],mouth:[54,44],portrait:[54,38],hair:[77,59],tail:[87,70],ear:[84,37],alternate:{sheet:`social-rest`,frame:0,align:[0,0],cadence:`blink`}},O={sheet:`social-rest`,frame:1,center:[-2.8,.8],mouth:[46,43.2],portrait:[46,37],hair:[74,59],tail:[80,70],ear:[78,37]},k={smile:{...O,frame:2,center:[0,.7],mouth:[47.1,42.6],portrait:[47,36],ear:[76,34]},sad:{...O,frame:3,center:[-8.4,1.1],mouth:[54.7,44.5],portrait:[54,40],ear:[83,34],tail:[87,71]},surprise:{...O,frame:4,center:[-1.9,1.1],mouth:[49.8,41.4],portrait:[50,36],ear:[79,35]},warm:{...O,frame:5,center:[-2.1,1.1],mouth:[45.7,44.1],portrait:[46,39],ear:[76,34]}},ee={thinking:{...k.warm,alternate:{sheet:`social`,frame:5,align:[0,0],cadence:`ponder`}},resting:{...D,sheet:`social-rest`,alternate:void 0},paused:{...D,alternate:void 0},stopped:{...D,sheet:`social-rest`,alternate:void 0}};function A({sheet:e,frame:t}){return{backgroundImage:`url("${o(`/personal-spirit/assets/fish/`+e+`.png`)}")`,backgroundSize:`300% 200%`,backgroundPosition:`${t%3*50}% ${100*Math.floor(t/3)}%`}}function j([e,t]){return{"--fish-x":`${e}%`,"--fish-y":`${t}%`}}function M({activity:e,speaking:t=!1,onCall:n=!1,listening:r,mood:a,action:o,variant:s,className:c,style:l}){let u=e===`working`||e===`video`?e:n?`call`:e===`sleep`&&t?`idle`:e,d=u===`sleep`?void 0:a??void 0,f=d&&k[d],p=u===`idle`||u===`call`,m=p?f||(t||n?O:D):u===`thinking`||u===`resting`||u===`paused`||u===`stopped`?ee[u]:E[u],h=p&&t?{sheet:`social`,frame:m.frame,align:[0,0],cadence:`speech`}:m.alternate,g=A(m),_=o&&o.kind!==`neutral`&&e!==`paused`&&e!==`stopped`?o.kind:void 0,y=_?{...l,"--fish-duration":v[_][1]+`ms`}:l;return/* @__PURE__ */ (0,i.jsx)(`span`,{"aria-hidden":`true`,className:c?`spirit-fish ${c}`:`spirit-fish`,style:y,"data-activity":e,"data-scene":u,"data-speaking":t||void 0,"data-on-call":n||void 0,"data-listening":n&&r||void 0,"data-social":_,"data-action-id":_&&o?.id,"data-mood":d,"data-variant":s,"data-cadence":h?.cadence,children:/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-stage`,style:{...j(m.portrait),"--fish-center":`${m.center[0]}% ${m.center[1]}%`},children:[/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-framing`,children:/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-rhythm`,children:/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-attitude`,children:[/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-original`,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-art`,style:g}),m.hair&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-part spirit-fish-hair`,style:{...g,...j(m.hair)}}),m.tail&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-part spirit-fish-tail`,style:{...g,...j(m.tail)}}),u===`working`&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-part spirit-fish-keystroke`,style:g})]}),h&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-alt`,style:{...A({sheet:h.sheet??m.sheet,frame:h.frame}),...j(m.mouth),translate:`${h.align[0]}% ${h.align[1]}%`}}),t&&h?.cadence!==`speech`&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-mouth`,style:j(m.mouth)}),u===`call`&&m.ear&&/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-earwave`,style:j(m.ear),children:[/* @__PURE__ */ (0,i.jsx)(`i`,{}),/* @__PURE__ */ (0,i.jsx)(`i`,{})]}),d&&/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-accent`,style:j(m.portrait),children:[/* @__PURE__ */ (0,i.jsx)(`i`,{}),/* @__PURE__ */ (0,i.jsx)(`i`,{})]})]},d??`plain`)})}),_&&/* @__PURE__ */ (0,i.jsx)(T,{kind:_,speaking:t},o?.id)]})})}let N=[[`call`,`.jingshen-call-orbit`],[`launcher`,`.jingshen-launcher`],[`portrait`,`.jingshen-header-avatar`]];function te(e){if(!document.hidden)for(let[t,n]of N){let r=e.querySelector(n),i=r?.querySelector(`.spirit-fish[data-social]`);if(!r||!i||i.checkVisibility?.({opacityProperty:!0,visibilityProperty:!0})===!1)continue;if(typeof i.checkVisibility!=`function`){let e=getComputedStyle(r);if(e.visibility!==`visible`||e.opacity===`0`)continue}let a=i.getBoundingClientRect();if(!a.width||!a.height)continue;let o=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);if(o&&r.contains(o))return t}}let ne;function re(){return ne??=Promise.all([`social`,`social-rest`].map(e=>{let t=new Image;return t.src=o(`/personal-spirit/assets/fish/`+e+`.png`),t.decode()})).then(()=>{}).catch(e=>{throw ne=void 0,e})}function P(e,t,n){let r=v[t.kind][1],i=matchMedia(`(prefers-reduced-motion: reduce)`),a=0,o=0,s=0,c=t=>{let l=te(e);if(l){let a=e.getAnimations({subtree:!0}).filter(e=>e instanceof CSSAnimation&&e.animationName.startsWith(`spirit-social-`));if(i.matches||a.length){s&&(o+=Math.min(80,t-s)),s=t;for(let e of a)e.currentTime=Math.min(r,o);if(o>=r){n({surface:l,mode:i.matches?`still`:`motion`,visibleMs:Math.floor(o)});return}}}else s=0;a=requestAnimationFrame(c)};return a=requestAnimationFrame(c),()=>cancelAnimationFrame(a)}function F(e){try{let t=JSON.parse(sessionStorage.getItem(e)??`[]`);if(Array.isArray(t))return t.filter(e=>typeof e==`string`).slice(-24)}catch{}return[]}function I(e,t,n,r,i){let a=n?.revision,o=t&&a!==void 0?JSON.stringify([t,a]):void 0,[s,c]=(0,y.useState)(),l=(0,y.useRef)(void 0),u=(0,y.useRef)(void 0);(0,y.useEffect)(()=>{if(!o)return;let e=`dsh-jingshen-played:`+t,n=F(e),s=new AbortController,d,f=0,p=0,m=-1,h=[],g=!1,_=/* @__PURE__ */ new Map,y=(e,t)=>{_.delete(e),r(`expressions`,{revision:a,id:e,...t},s.signal).catch(()=>{s.signal.aborted||_.set(e,t)})},b=()=>{let e=h[0];!e||document.hidden||g?c(void 0):re().then(()=>{s.signal.aborted||e!==h[0]||document.hidden||g||c(t=>t?.event.id===e.id&&t.scope===o?t:{scope:o,event:e})}).catch(()=>{!s.signal.aborted&&e===h[0]&&(window.clearTimeout(p),p=window.setTimeout(b,1500))})},x=e=>{if(e.mainId!==t||e.revision!==a||e.cursor<m||g)return;m=e.cursor;let r=e.events.findLastIndex(e=>e.kind===`neutral`);h=e.events.slice(r+1).filter(e=>Object.hasOwn(v,e.kind)&&!n.includes(e.id));for(let[t,n]of _)e.events.some(e=>e.id===t&&!e.playback)?y(t,n):_.delete(t);b()};l.current=x,u.current=(t,r)=>{if(t.id===h[0]?.id){n.push(t.id),n.length>24&&n.shift();try{sessionStorage.setItem(e,JSON.stringify(n))}catch{}h.shift(),b(),y(t.id,r)}};let S=async e=>{let n=m<0||g?``:`&after=`+m;try{let o=await r(`expressions?revision=${a}${n}`,void 0,e);if(e.aborted)return;if(o.mainId!==t||o.revision!==a)throw Object.assign(/* @__PURE__ */ Error(`主会话或控制状态已改变`),{status:409});if(!Number.isSafeInteger(o.cursor)||!Array.isArray(o.events))throw Error(`表情事件格式无法读取`);g=!1,m>=0&&o.cursor>m&&i(),x(o),f=window.setTimeout(()=>void S(e),0)}catch(t){if(e.aborted)return;[401,403,409].includes(t.status)&&(g=!0,c(void 0),i()),f=window.setTimeout(()=>void S(e),1500)}},C=()=>{d?.abort(),window.clearTimeout(f),document.hidden?(g=!0,c(void 0)):(d=new AbortController,S(d.signal))};return C(),document.addEventListener(`visibilitychange`,C),window.addEventListener(`online`,C),()=>{l.current=u.current=void 0,d?.abort(),s.abort(),window.clearTimeout(f),window.clearTimeout(p),document.removeEventListener(`visibilitychange`,C),window.removeEventListener(`online`,C),c(void 0)}},[t,o,a,r,i]),(0,y.useEffect)(()=>{n&&l.current?.(n)},[n]);let d=o&&o===s?.scope?s.event:void 0;return(0,y.useEffect)(()=>{if(d&&e.current)return P(e.current,d,e=>u.current?.(d,e))},[e,d]),d}let L={phone:`M7 3H4a1 1 0 0 0-1 1v1c0 8.84 7.16 16 16 16h1a1 1 0 0 0 1-1v-3a1 1 0 0 0-.76-.97l-4-1a1 1 0 0 0-1.03.34l-1.63 2.04a13.04 13.04 0 0 1-6.99-6.99l2.04-1.63a1 1 0 0 0 .34-1.03l-1-4A1 1 0 0 0 7 3Z`,hangup:`M2.6 14.6a1.5 1.5 0 0 1 0-2.1 13 13 0 0 1 18.8 0 1.5 1.5 0 0 1 0 2.1l-1.8 1.8a1.2 1.2 0 0 1-1.6.1l-2.6-1.9a1.2 1.2 0 0 1-.5-1v-1.4a9 9 0 0 0-5.8 0v1.4a1.2 1.2 0 0 1-.5 1l-2.6 1.9a1.2 1.2 0 0 1-1.6-.1Z`,camera:`M15 10l5-3v10l-5-3m-1 5H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2Z`,mic:`M9 10V6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0v-1ZM5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6`,muted:`m3 3 18 18M9 9v2a3 3 0 0 0 4.5 2.6M9.8 4a3 3 0 0 1 5.2 2v4m-10 1a7 7 0 0 0 11 5.7m2.5-3.1c.3-.8.5-1.7.5-2.6M12 18v3m-3 0h6`,stop:`M7 7h10v10H7z`};function R({name:e}){return/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`20`,height:`20`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.7`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:L[e]})})}let z=`dsh-jingshen/video-tab/v1`,B=/^spirit-video-[0-9a-f-]{36}$/;async function ie(e,t){let n=e,r=n.getCaptureHandle?.()?.handle;if(!r||!B.test(r)||t.aborted)return;let i=async i=>{if(t.throwIfAborted(),e.readyState===`ended`||n.getCaptureHandle?.()?.handle!==r)throw Error(`视频标签页的共享已结束。`);let a=crypto.randomUUID();return new Promise((o,s)=>{let c=()=>{window.clearTimeout(f),window.removeEventListener(`message`,d),t.removeEventListener(`abort`,l),e.removeEventListener(`ended`,l),e.removeEventListener(`capturehandlechange`,u)},l=()=>{c(),s(/* @__PURE__ */ Error(`视频标签页的授权已结束。`))},u=()=>{n.getCaptureHandle?.()?.handle!==r&&l()},d=e=>{if(e.source!==window||e.origin!==location.origin||e.data?.channel!==z||e.data.kind!==`reply`||e.data.id!==a)return;c();let t=e.data.result;n.getCaptureHandle?.()?.handle!==r||!t||typeof t.playing!=`boolean`||typeof t.time!=`number`||!Number.isFinite(t.time)||t.time<0?s(/* @__PURE__ */ Error(`视频标签页无法执行此操作，请检查标签页授权和播放器。`)):o({time:t.time,playing:t.playing})},f=window.setTimeout(()=>{c(),s(/* @__PURE__ */ Error(`视频标签页控制已超时。`))},1500);window.addEventListener(`message`,d),t.addEventListener(`abort`,l,{once:!0}),e.addEventListener(`ended`,l,{once:!0}),e.addEventListener(`capturehandlechange`,u),window.postMessage({channel:z,kind:`command`,id:a,action:i,handle:r},location.origin)})};try{return await i(`status`),{control:i}}catch{}}let ae=/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$/i;function oe(e){let t=e.trim().toLowerCase();if(t.length>253||!ae.test(t)||t.split(`.`).some(e=>e.length>63))throw Error(`请输入一个 HTTPS 视频域名，不含地址路径或端口。`);return t}function se(e,t){let n=/^https:\/\/([^/?#]+)(?:[/?]|$)/i.exec(e)?.[1];if(!n||n.toLowerCase()!==t||e.includes(`#`)||/[\\\s]/.test(e))throw Error(`视频地址必须位于本人授权的 HTTPS 域名，不含登录信息、端口或片段。`);let r=new URL(e);if(r.protocol!==`https:`||r.hostname!==t||r.username||r.password||r.port)throw Error(`视频地址超出本人授权的来源。`);return r.href}let V=e=>e===`video`||e===`video-library`;async function H(e,t,n={}){let r=await s(`/personal-spirit/api/vision`+e,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify(t),keepalive:n.keepalive,signal:n.signal?AbortSignal.any([n.signal,AbortSignal.timeout(7e3)]):AbortSignal.timeout(7e3)}),i=await r.json();if(!r.ok)throw Error(i.error??`视觉连接失败。`);return i}function U(e){let t=new URL(e.trim());if(t.protocol!==`https:`||t.username||t.password||!t.hostname)throw Error(`请输入不包含登录信息的 HTTPS 直链视频。`);return t.href}async function ce(e,t){let n=await fetch(e,{credentials:`omit`,redirect:`error`,referrerPolicy:`no-referrer`,signal:AbortSignal.any([t,AbortSignal.timeout(15e3)])}),r=n.headers.get(`content-type`)?.split(`;`,1)[0];if(!n.ok||!n.body||!r?.startsWith(`video/`))throw await n.body?.cancel(),Error(`无法取得可直接播放的 HTTPS 视频。`);if(Number(n.headers.get(`content-length`))>26214400)throw await n.body.cancel(),Error(`所选视频超过 25 MiB。`);let i=n.body.getReader(),a=[],o=0;try{for(;;){let e=await i.read();if(e.done)break;if((o+=e.value.byteLength)>26214400)throw Error(`所选视频超过 25 MiB。`);a.push(e.value)}return new Blob(a,{type:r})}catch(e){throw await i.cancel().catch(()=>{}),e}finally{i.releaseLock()}}function W(e,t){e.download?.abort(),e.download=void 0,t.pause(),t.removeAttribute(`src`),t.load(),e.downloadedUrl&&URL.revokeObjectURL(e.downloadedUrl),e.downloadedUrl=void 0}function G(e,t){let n=document.createElement(`canvas`),r=Math.min(1,t/Math.max(e.videoWidth,e.videoHeight));n.width=Math.max(1,Math.round(e.videoWidth*r)),n.height=Math.max(1,Math.round(e.videoHeight*r));let i=n.getContext(`2d`);if(!i)throw Error(`浏览器无法读取这帧画面。`);i.drawImage(e,0,0,n.width,n.height);let a=n.toDataURL(`image/jpeg`,.77);if(!a.startsWith(`data:image/jpeg;base64,`)||a.length===23)throw Error(`浏览器无法编码当前画面。`);return a.slice(23)}function K({paused:e=!1,inPhone:t,callInProgress:n,open:r,panelId:a,onToggle:o,onWatchingChange:s}){let[l,u]=(0,y.useState)(``),[d,f]=(0,y.useState)(),[p,m]=(0,y.useState)(!1),[h,g]=(0,y.useState)(!1),[_,v]=(0,y.useState)(!1),[b,x]=(0,y.useState)(),[S,C]=(0,y.useState)(``),[w,T]=(0,y.useState)(!1),[E,D]=(0,y.useState)(!1),[O,k]=(0,y.useState)(),[ee,A]=(0,y.useState)(!1),[j,M]=(0,y.useState)(!1),[N,te]=(0,y.useState)(``),[ne,re]=(0,y.useState)(`upload.wikimedia.org`),P=(0,y.useRef)(null),F=(0,y.useRef)(void 0),I=(0,y.useRef)(0),L=(0,y.useRef)(void 0),z=(0,y.useRef)(e),B=(0,y.useRef)(t),ae=(0,y.useRef)(n);z.current=e,B.current=t;let K=(0,y.useCallback)((e=!1)=>{I.current++,L.current?.controller.abort(),L.current=void 0;let t=F.current;if(F.current=void 0,t){window.clearInterval(t.timer),window.clearTimeout(t.deadlineTimer),t.command?.action===`play`&&t.tab?.control(`stop`).catch(()=>{}),t.download?.abort(),t.downloadedUrl&&URL.revokeObjectURL(t.downloadedUrl),t.controller.abort();for(let e of t.stream?.getTracks()??[])e.stop();t.objectUrl&&URL.revokeObjectURL(t.objectUrl),H(`/stop`,{token:t.token},{keepalive:e}).catch(()=>{})}let n=P.current;t&&n&&(n.pause(),n.srcObject=null,n.removeAttribute(`src`),n.load()),f(void 0),v(!1),k(void 0),A(!1),M(!1),T(!1),D(!1),g(!1),m(!1)},[]);(0,y.useEffect)(()=>{let e=()=>K(!0);return window.addEventListener(`pagehide`,e),()=>{window.removeEventListener(`pagehide`,e),e()}},[K]),(0,y.useEffect)(()=>{e&&(K(),u(``))},[K,e]),(0,y.useEffect)(()=>{let e=ae.current&&!n;if(ae.current=n,t&&!e)return;let r=F.current?.source??L.current?.source;r&&!V(r)&&(K(),u(`视觉共享已结束。`))},[K,t,n]),(0,y.useEffect)(()=>{s?.(p)},[p,s]),(0,y.useEffect)(()=>{if(d||h||!r||!t||e)return;let n=new AbortController;return x(void 0),C(``),T(!1),D(!1),H(`/capability`,{},{signal:n.signal}).then(e=>{if(!e?.route?.provider||!e.route.model||!e.registration)throw Error(`无法确认模型图像能力。`);n.signal.aborted||x(e)}).catch(e=>{n.signal.aborted||C(e instanceof Error?e.message:`无法确认模型能力。`)}),()=>n.abort()},[d,h,e,r,t]);let q=(e,t)=>{F.current!==e||e.controller.signal.aborted||(K(),u(t instanceof Error?t.message:String(t)))},le=async(e,t=!1)=>{let n=e.command;if(n&&n.action===`play`&&F.current===e){e.command=void 0,e.lastCapturedAt=void 0,e.lastMediaTime=void 0,m(!1),v(!1),k(void 0);try{await H(`/ended`,{token:e.token,commandId:n.id,...t?{failed:!0}:{}},{signal:e.controller.signal})}catch(t){q(e,t)}}},ue=async(e,t,n)=>{let r=new AbortController;e.download=r;try{let i=e.objectUrl;if(!i){let t=e.allowedHost&&n.url?se(n.url,e.allowedHost):e.media;if(!t)throw Error(`没有已选择的视频。`);let a=await ce(t,AbortSignal.any([r.signal,e.controller.signal]));if(r.signal.aborted||e.command?.id!==n.id)return;i=URL.createObjectURL(a),e.downloadedUrl=i}t.removeAttribute(`crossorigin`),t.src=i,await t.play()}catch(n){if(r.signal.aborted||F.current!==e)return;W(e,t),u(n instanceof Error?n.message:String(n)),await le(e,!0)}},J=async(e,t,n,r)=>{if(F.current!==e||t.paused||t.readyState<2||!t.videoWidth||!t.videoHeight)return;let i=t.currentTime;if(e.lastMediaTime===i)return;e.lastMediaTime=i;let a=Date.now(),o=V(e.source)?i:r,s={token:e.token,seq:++e.seq,capturedAt:a,commandId:e.command?.id,mediaTime:o,data:n?G(t,640):void 0},{accepted:c}=await H(`/frame`,s,{signal:e.controller.signal});F.current===e&&c&&s.commandId===e.command?.id&&(e.lastCapturedAt=a,v(!0))},de=async(e,t)=>{if(!(F.current!==e||e.polling)){e.polling=!0;try{e.lastCapturedAt&&Date.now()-e.lastCapturedAt>3900&&(e.lastCapturedAt=void 0,v(!1),k(void 0));let n=V(e.source)||e.tab,r,i=await H(`/poll`,{token:e.token},{signal:e.controller.signal});if(F.current!==e)return;if(m(i.watching),k(i.reading),A(i.pending),M(!!i.archiveError),n){let n=i.command;if(n?.id!==e.command?.id&&(e.command=n,e.lastMediaTime=void 0,e.lastCapturedAt=void 0,v(!1),k(void 0),e.tab?n&&await e.tab.control(n.action):(W(e,t),n?.action===`play`&&n.expires>Date.now()&&ue(e,t,n))),e.command?.action===`play`&&e.command.expires<=Date.now()&&(e.tab?await e.tab.control(`stop`):W(e,t),await le(e)),e.tab){let t=await e.tab.control(`status`);t.playing&&e.command?.action===`play`&&(r=t.time)}else if(e.command?.action!==`play`)return}await J(e,t,i.wantImage,r)}catch(t){q(e,t)}finally{e.polling=!1}}},Y=async(e,t)=>{if(!b||!w||z.current||!B.current||F.current||L.current){t?.objectUrl&&URL.revokeObjectURL(t.objectUrl);return}let n=++I.current,r=new AbortController;L.current={source:e,controller:r},g(!0),u(``);let i,a,o,s=()=>I.current!==n||z.current||!B.current&&!V(e),c=()=>{for(let e of i?.getTracks()??[])e.stop()};r.signal.addEventListener(`abort`,c,{once:!0});try{let n=e,c;if(!V(e)&&!navigator.mediaDevices)throw Error(`请使用 HTTPS 或本机回环地址，并允许浏览器访问画面。`);if(!V(e)){let e=await H(`/capability`,{},{signal:r.signal});if(s())return;if(e.registration!==b.registration||e.route.provider!==b.route.provider||e.route.model!==b.route.model)throw Error(`视觉服务已变更，请重新打开视觉选项。`)}if(e===`camera`)i=await navigator.mediaDevices.getUserMedia({audio:!1,video:{width:{ideal:640},height:{ideal:480}}});else if(!V(e)){i=await navigator.mediaDevices.getDisplayMedia({audio:!1,video:e!==`video-tab`||{displaySurface:`browser`}});let t=i.getVideoTracks()[0];e===`video-tab`&&(t?.getSettings().displaySurface===`browser`?t&&(c=await ie(t,r.signal))&&(n=`tab-video`):n=`screen`)}if(s()||!P.current)return;let l=P.current,d=await H(`/start`,{source:n,allowedHost:t?.allowedHost,route:b.route,registration:b.registration,shareWithModel:!0,remember:E});if(o=d.token,s())return;if(i&&!i.getVideoTracks().some(e=>e.readyState===`live`))throw Error(`视觉共享已结束。`);a={token:o,source:n,stream:i,media:t?.url,objectUrl:t?.objectUrl,allowedHost:t?.allowedHost,tab:c,controller:r,seq:0},F.current=a;let p=a;p.deadlineTimer=window.setTimeout(()=>{F.current===p&&(K(),u(`本次视觉授权到期，已停止。`))},Math.max(0,d.deadline-Date.now())),u(V(n)||n===`tab-video`?`视频已授权，由精神选择何时播放。`:`已授权共享。`);for(let e of i?.getVideoTracks()??[])e.addEventListener(`ended`,()=>{F.current===p&&(K(),u(`视觉共享已结束。`))},{once:!0});if(i&&(l.srcObject=i,await l.play()),F.current!==p)return;f(n),p.timer=window.setInterval(()=>{de(p,l)},850),de(p,l)}catch(e){a?q(a,e):I.current===n&&u(e instanceof Error?e.message:String(e))}finally{r.signal.removeEventListener(`abort`,c),a||(o&&H(`/stop`,{token:o}).catch(()=>{}),c(),t?.objectUrl&&URL.revokeObjectURL(t.objectUrl)),L.current?.controller===r&&(L.current=void 0),I.current===n&&g(!1)}},et=async()=>{let e=F.current,t=P.current;if(!e||!t||!B.current||z.current||t.paused||!e.lastCapturedAt||Date.now()-e.lastCapturedAt>3900||t.readyState<2)return u(`暂时没有新画面可发送。`);let n=Date.now();try{await H(`/image`,{token:e.token,requestId:c(),commandId:e.command?.id,capturedAt:n,data:G(t,800)},{signal:e.controller.signal}),F.current===e&&u(`当前画面已发送到精神主会话。`)}catch(t){F.current===e&&u(t instanceof Error?t.message:String(t))}};return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-vision`,hidden:!t,children:[t&&/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,"data-capturing":!!d||void 0,title:d?`视觉已开启`:`视觉`,"aria-label":d?`视觉已开启`:`视觉`,"aria-controls":a,"aria-expanded":r,onClick:o,children:/* @__PURE__ */ (0,i.jsx)(R,{name:`camera`})}),/* @__PURE__ */ (0,i.jsxs)(`div`,{id:a,hidden:!r,className:`spirit-vision-controls`,children:[t&&!d&&/* @__PURE__ */ (0,i.jsxs)(`fieldset`,{disabled:e||h,children:[/* @__PURE__ */ (0,i.jsx)(`legend`,{children:`主会话原生视觉`}),!b&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:S||`正在核对当前模型的图像能力。`}),b&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`当前模型 `,b.route.provider,` / `,b.route.model,` 声明支持图像输入。是否能返回判断，以实际请求为准。`]}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`最长 5 分钟，每 6 秒最多发起一次自动请求，每次最多 2 帧，可能计费。宿主附件库会保存采样图片，服务商也可能留存。主会话可读取判断并留在会话历史中。`}),/* @__PURE__ */ (0,i.jsxs)(`label`,{style:{display:`flex`},children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:`checkbox`,checked:w,onChange:e=>T(e.target.checked)}),`允许将所选画面连续发送给上述模型`]}),b.canRemember&&/* @__PURE__ */ (0,i.jsxs)(`label`,{style:{display:`flex`},children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:`checkbox`,checked:E,onChange:e=>D(e.target.checked)}),`允许将模型判断留作经验`]})]}),/* @__PURE__ */ (0,i.jsxs)(`fieldset`,{disabled:!w||!b,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>void Y(`camera`),children:`开启摄像头`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>void Y(`screen`),children:`共享屏幕`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>void Y(`video-tab`),children:`共享正在用的浏览器标签页`}),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`授权精神观看本地视频 `,/* @__PURE__ */ (0,i.jsx)(`input`,{"aria-label":`授权精神观看本地视频`,type:`file`,accept:`video/*`,onChange:e=>{let t=e.currentTarget.files?.[0];if(e.currentTarget.value=``,t){let e=URL.createObjectURL(t);Y(`video`,{url:e,objectUrl:e})}}})]}),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`HTTPS 视频直链`,/* @__PURE__ */ (0,i.jsx)(`input`,{type:`url`,value:N,onChange:e=>te(e.target.value)})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:!N.trim(),onClick:()=>{try{Y(`video`,{url:U(N)})}catch(e){u(e instanceof Error?e.message:String(e))}},children:`授权精神观看网络视频`}),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`允许自行选片的 HTTPS 域名`,/* @__PURE__ */ (0,i.jsx)(`input`,{value:ne,onChange:e=>re(e.target.value)})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>{try{Y(`video-library`,{allowedHost:oe(ne)})}catch(e){u(e instanceof Error?e.message:String(e))}},children:`授权精神从此域名选片`})]}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`缩小或离开通话时释放摄像头和屏幕共享。单独授权的本地视频、网络视频和选片域名仍可使用，点“停止视觉”可撤回。`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`网页视频需允许跨域读取，网络短片上限 25 MiB。已登录的网页可共享画面。若要让精神控制网页播放器，先在 Harness 和该网页分别点击已安装的配套扩展图标，再共享该标签页。`})]}),t&&h&&/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>{K(),u(`已取消视觉共享。`)},children:`取消开启`}),t&&d&&/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>{K(),u(`视觉共享已结束。`)},children:`停止视觉`}),/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`共享给 `,b?.route.provider,` / `,b?.route.model,`。单独发送会把图片写入主会话，可能随历史交给后续模型。`]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:!_||e,onClick:()=>void et(),children:`发送当前画面`})]}),/* @__PURE__ */ (0,i.jsx)(`video`,{ref:P,hidden:!d||V(d)&&!p,muted:!0,playsInline:!0,"aria-label":`视觉预览`,onEnded:()=>{F.current&&le(F.current)},onError:()=>{let e=F.current;e&&V(e.source)&&e.command?.action===`play`&&(P.current&&W(e,P.current),u(`浏览器无法播放此视频。可选择其他来源，或分享原浏览器标签页。`),le(e,!0))}}),t&&ee&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:`正在请求模型判断。`}),t&&O&&/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`模型判断（采样于 `,new Date(O.capturedAt).toLocaleTimeString(),`） `,O.summary]}),t&&j&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:`有视觉判断未能留作经验。`}),t&&l&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:l})]})]})}let q=16e3;var le=class{begin;complete;calibrated;head=[];utterance=null;consecutive=0;quiet=0;floor=.001;calibration=[];constructor(e,t,n){this.begin=e,this.complete=t,this.calibrated=n}frame(e,t,n,r){let i=0;for(let t of e)i+=t*t;let a=Math.sqrt(i/e.length);n||(this.floor+=.04*(a-this.floor)),this.calibration&&(this.calibration.push(a),this.calibration.length===12&&(this.calibration.sort((e,t)=>e-t),this.floor=this.calibration[2],this.calibration=void 0,this.calibrated?.(),this.consecutive=0));let o=10**((r+(this.utterance?-5:t?5:0))/20),s=n&&a>=Math.max(o,this.floor*(this.utterance?1.35:2.2));if(!this.utterance){if(this.head.push(e),this.head.length>24&&this.head.shift(),this.consecutive=s?this.consecutive+1:0,this.calibration||this.consecutive<(t?9:6))return;this.utterance=this.head,this.head=[],this.quiet=0,this.begin();return}if(this.utterance.push(e),this.quiet=s?0:this.quiet+1,this.quiet<38&&this.utterance.length<1250)return;let c=this.utterance;this.utterance=null,this.consecutive=0,this.complete(c)}};function ue(e,t){let n=e.reduce((e,t)=>e+t.length,0),r=new Float32Array(n),i=0;for(let t of e)r.set(t,i),i+=t.length;let a=Math.min(q*25,Math.floor(n*q/t)),o=new ArrayBuffer(44+a*2),s=new DataView(o),c=(e,t)=>[...t].forEach((t,n)=>s.setUint8(e+n,t.charCodeAt(0)));c(0,`RIFF`),s.setUint32(4,o.byteLength-8,!0),c(8,`WAVE`),c(12,`fmt `),s.setUint32(16,16,!0),s.setUint16(20,1,!0),s.setUint16(22,1,!0),s.setUint32(24,q,!0),s.setUint32(28,q*2,!0),s.setUint16(32,2,!0),s.setUint16(34,16,!0),c(36,`data`),s.setUint32(40,a*2,!0);let l=t/q;for(let e=0;e<a;e++){let t=Math.floor(e*l),n=Math.max(t+1,Math.floor((e+1)*l)),i=0;for(let e=t;e<n;e++)i+=r[e]??0;s.setInt16(44+e*2,Math.min(1,Math.max(-1,i/(n-t)))*32767,!0)}return o}function J(e,t){return t.throwIfAborted(),new Promise((n,r)=>{let i=setTimeout(()=>{t.removeEventListener(`abort`,a),n()},e),a=()=>{clearTimeout(i),r(t.reason)};t.addEventListener(`abort`,a,{once:!0})})}var de=class{context;sources=/* @__PURE__ */ new Set;end=0;constructor(e){this.context=e}stop(){for(let e of this.sources)e.onended=null,e.stop(),e.disconnect();this.sources.clear(),this.end=0}queue(e,t,n){let r=this.context.createBuffer(1,e.byteLength/2,24e3),i=r.getChannelData(0),a=new DataView(e.buffer,e.byteOffset,e.byteLength);for(let e=0;e<i.length;e++)i[e]=a.getInt16(e*2,!0)/32768;let o=this.context.createBufferSource();o.buffer=r,o.connect(this.context.destination);let s=Math.max(this.end,this.context.currentTime+.045),c=n/48e3;o.start(s,t/48e3,c),this.end=s+c,this.sources.add(o),o.onended=()=>{this.sources.delete(o),o.disconnect()}}async stream(e,t,n){let r=e.getReader(),i=this.context.sampleRate===24e3?0:64,a=i?2:0,o=/* @__PURE__ */ new Uint8Array,s=!0,c=/* @__PURE__ */ new Uint8Array,l=(e,t)=>{if(i){let n=new Uint8Array(c.length+e.length+(t?.length??0));n.set(c),n.set(e,c.length),t?.length&&n.set(t,c.length+e.length),this.queue(n,c.length,e.length),c=e.slice(-i)}else this.queue(e,0,e.length);s&&(s=!1,n())};try{for(;;){let e=await r.read();if(t.throwIfAborted(),e.done)break;let n=new Uint8Array(o.length+e.value.length);n.set(o),n.set(e.value,o.length);let s=0,c=n.length-(n.length&1);for(;s+4800+a<=c;s+=4800){for(;this.end-this.context.currentTime>1.5;)await J(55,t);t.throwIfAborted();let e=s+4800;l(n.subarray(s,e),n.subarray(e,Math.min(e+i,c)))}o=n.slice(s)}if(o.byteLength&1)throw Error(`语音片段不完整`);for(o.length&&l(o);this.end>this.context.currentTime;)await J(35,t)}finally{r.cancel().catch(()=>{})}}};let Y;async function et(){let e=new URL(o(`/personal-spirit/assets/voice/vad/fvad.js`),window.location.href);Y??=import(e.href).then(t=>t.default({locateFile:t=>new URL(t,e).href})).catch(e=>{throw Y=void 0,e});let t=await Y,n=t._fvad_new(),r=t._malloc(640),i=()=>{n&&t._fvad_free(n),r&&t._free(r)};if(!n||!r||t._fvad_set_sample_rate(n,16e3)||t._fvad_set_mode(n,2))throw i(),Error(`无法初始化人声检测`);return{close:i,voiced(e){let i=t.HEAP16.subarray(r/2,r/2+320);for(let t=0;t<320;t++){let n=Math.floor(t*e.length/320),r=Math.max(n+1,Math.floor((t+1)*e.length/320)),a=0;for(let t=n;t<r;t++)a+=e[t];i[t]=Math.round(Math.max(-1,Math.min(1,a/(r-n)))*32767)}return t._fvad_process(n,r,320)===1}}}let tt={checking:`正在检查语音连接`,idle:`语音未接通`,connecting:`正在接通语音`,calibrating:`正在适应环境声音`,ready:`等你开口`,listening:`正在聆听`,muted:`已关闭麦克风`,speaking:`精神正在说话`,transcribing:`正在处理语音`,disconnected:`语音连接已断开`},X={connected:!1,listening:!1,speaking:!1,phase:`checking`,label:tt.checking},nt=`personal-spirit:voice-output`;function rt(){try{let e=window.localStorage.getItem(nt);if(e===`system`||e===`input`)return`input`}catch{}return`auto`}function it(){try{let e=window.localStorage.getItem(`personal-spirit:mic-threshold-db`);if(e&&Number.isFinite(Number(e)))return Math.max(-54,Math.min(-24,Number(e)))}catch{}return-42}function at(e,t){if(e!==`input`&&t?.provider===`breezeblue`)return{kind:`host`,info:t}}function ot(e){return e?`Breeze · ${e.info.name}`:`仅字幕`}var st=class extends Error{status;code;constructor(e,t,n){super(e),this.status=t,this.code=n}};function ct(e){if(e instanceof st){if(e.status===402||e.code===`breeze-credits`||/积分|余额|额度|credits?/i.test(e.message))return{message:`BreezeBlue 积分不足。请到 BreezeBlue 检查余额后重新接通。`,pause:!0};if(e.status===401||e.status===403||e.code===`breeze-auth`||/认证|密钥|凭据|unauthorized|api key/i.test(e.message))return{message:`BreezeBlue 认证失败。请检查 Harness 凭据 BREEZE_API_KEY 后重新接通。`,pause:!0};if(e.status===429||/请求过多|HTTP 429/i.test(e.message))return{message:`BreezeBlue 请求过多，未能朗读这条回复。`,pause:!1}}return{message:`BreezeBlue 未能朗读这条回复。`,pause:!1}}async function Z(e,t={},n={}){let r=new URLSearchParams(t).toString(),i=await s(`/personal-spirit/api/voice/${e}${r?`?`+r:``}`,n);if(i.ok)return i;let a=await i.json().catch(()=>({}));throw new st(a.error??`语音连接失败`,i.status,a.code)}var Q=class{changed;thresholdDb=it();state=X;call;checkEpoch=0;constructor(e){this.changed=e}update(e,t){let n=this.call?.input&&!this.call.output&&(t===`ready`||t===`listening`||t===`muted`||t===`transcribing`);this.state={...this.state,...e,...t?{phase:t,label:n?`仅字幕 · ${tt[t]}`:tt[t]}:{}},this.changed(this.state)}async check(e){let t=++this.checkEpoch;try{let n=await(await Z(`status`,{},{signal:e})).json();t===this.checkEpoch&&!e?.aborted&&!this.call&&this.update({availability:n,error:void 0},`idle`)}catch(n){t===this.checkEpoch&&!e?.aborted&&!this.call&&this.update({availability:void 0,error:n instanceof Error?n.message:`无法检查语音服务`},`disconnected`)}}async connect(e){if(this.call)return;let t=this.state.availability;if(!t?.active||!t.consent)return;let n=at(e,t.output),r;try{r=new AudioContext}catch{this.update({error:`浏览器不支持通话所需的 Web Audio`},`disconnected`);return}let i={abort:new AbortController,context:r,player:new de(r),input:!1,recording:!1,framesPending:0,lastSequence:0,pending:[],utterances:Promise.resolve(),micEpoch:0};this.call=i,this.update({error:void 0,outputError:void 0},`connecting`);try{await r.resume();let a=await(await Z(`call`,{consent:t.consent,...t.input&&{input:t.input.kind},...n&&{output:`breezeblue`}},{method:`POST`,signal:i.abort.signal})).json();if(i.id=a.id,i.input=a.input,this.call!==i){this.sendHangup(i);return}if(i.output=at(e,a.output),a.input!==!!t.input||!!i.output!=!!n||!i.output&&!a.input||n&&(!a.neural||a.setup))throw Error(`语音服务已变化，请检查后重新接通。`);await this.events(i),this.call===i&&this.hangup(`语音连接已断开`)}catch(e){this.call===i&&this.hangup(e instanceof Error?e.message:`语音连接失败`)}}async events(e){let t=await Z(`events`,{call:e.id},{signal:e.abort.signal});if(!t.body)throw Error(`无法读取语音连接`);let n=t.body.getReader(),r=new TextDecoder,i=``,a;try{for(;;){clearTimeout(a),a=setTimeout(()=>{this.call===e&&this.hangup(`语音连接超时`)},24e3);let t=await n.read();if(t.done||this.call!==e)return;i+=r.decode(t.value,{stream:!0});let o=i.split(`
`);if((i=o.pop()??``).length>1e6)throw Error(`语音连接数据无效`);for(let t of o)t&&this.receive(e,JSON.parse(t))}}finally{clearTimeout(a),n.cancel().catch(()=>{})}}receive(e,t){if(this.call===e){if(t.type===`ready`){if(this.state.connected)return;this.update({connected:!0,microphoneAvailable:e.input,outputLabel:ot(e.output)},`muted`),e.input&&this.unmute()}else if(t.type===`closed`)this.hangup(t.reason);else if(t.type===`speech`){if(e.lastSequence=Math.max(t.message.sequence,e.lastSequence),!e.output){this.update({caption:t.message.text}),this.media(e,t.message,`end`);return}e.pending.push(t.message),this.speakNext(e)}}}media(e,t,n){Z(`playing`,{call:e.id,message:t.id,state:n},{method:`POST`,signal:e.abort.signal}).catch(()=>{})}async speakNext(e){if(this.call!==e||e.playback||e.recording)return;let t=e.pending.shift();if(!t)return;this.update({caption:t.text});let n={message:t,abort:new AbortController};e.playback=n;let r=AbortSignal.any([e.abort.signal,n.abort.signal]),i=e.output,a=!1,o=()=>{r.aborted||this.call!==e||a||(a=!0,this.update({speaking:!0,outputError:void 0},`speaking`),this.media(e,t,`start`))};try{if(i){let n=await Z(`speech`,{call:e.id,message:t.id},{signal:r});if(!n.body||n.headers.get(`x-spirit-pcm-rate`)!==`24000`)throw Error(`无效的语音播放数据`);await e.player.stream(n.body,r,o)}}catch(t){if(e.playback===n&&e.player.stop(),!r.aborted&&this.call===e){let n=ct(t);if(n.pause){e.output=void 0;let t=e.pending.at(-1);t&&this.update({caption:t.text});for(let t of e.pending)this.media(e,t,`end`);e.pending=[],e.input?this.update({outputLabel:ot(),outputError:n.message}):this.hangup(n.message)}else this.update({outputError:n.message})}}finally{this.call===e&&this.media(e,t,`end`),e.playback===n&&(e.playback=void 0,this.call===e&&(this.update({speaking:!1},this.restingPhase(e)),this.speakNext(e)))}}restingPhase(e){return this.state.speaking&&e.playback?`speaking`:e.recording?`listening`:e.framesPending?`transcribing`:e.microphone?e.microphone.calibrated?`ready`:`calibrating`:`muted`}bargeIn(e){this.call===e&&(e.recording=!0,this.state.speaking&&e.playback?this.interruptPlayback(e):this.update({error:void 0},`listening`))}interrupt(){let e=this.call;e&&this.state.speaking&&this.interruptPlayback(e)}interruptPlayback(e){let t=e.playback?.message.id;e.pending=[],this.stopPlayback(e),this.update({speaking:!1},this.restingPhase(e)),Z(`interrupt`,{call:e.id,through:String(e.lastSequence),...t?{reading:t}:{}},{method:`POST`,signal:e.abort.signal}).catch(()=>{})}stopPlayback(e){let t=e.playback;e.playback=void 0,t?.abort.abort(),e.player.stop()}sendFrames(e,t){if(this.call!==e)return;e.recording=!1;let n=e.capture;if(!n?.grant)return;let r=n.grant,i=c(),a=ue(t,e.context.sampleRate);e.framesPending++,this.update({error:void 0},`transcribing`),e.utterances=e.utterances.then(async()=>{if(n.stop.signal.aborted||this.call!==e||e.capture!==n)return;let t=await(await Z(`audio`,{call:e.id,request:i,grant:r},{method:`POST`,signal:n.stop.signal,headers:{"content-type":`audio/wav`},body:a})).json();this.call===e&&e.capture===n&&this.update({heard:t.text||void 0,sound:t.sound,error:t.text||t.sound?void 0:`没听清这句话，请再说一次。`})}).catch(t=>{this.call===e&&e.capture===n&&(this.mute(),this.update({error:t instanceof st?t.message:`语音输入已中止，请检查后重新开麦。`}))}).finally(()=>{e.framesPending--,this.call===e&&(this.update({},this.restingPhase(e)),this.speakNext(e))})}async unmute(){let e=this.call;if(!e?.input||e.microphone||this.state.microphoneOpening)return;let t=++e.micEpoch,n={stop:new AbortController};e.capture=n,this.update({microphoneOpening:!0,error:void 0});let r,i,a=`请使用支持录音的浏览器，通过 HTTPS 或本机回环地址打开。`;try{if(!navigator.mediaDevices?.getUserMedia||!e.context.audioWorklet)throw Error(a);let o=await(await Z(`status`,{call:e.id},{signal:n.stop.signal})).json();if(this.call!==e||e.micEpoch!==t)return;if(!o.active||!o.input)throw Error(`语音服务已变化`);if(i=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:!0,noiseSuppression:!0,autoGainControl:!1}}),this.call!==e||e.micEpoch!==t){i.getTracks().forEach(e=>e.stop());return}if(e.openingStream=i,await dt(e),this.call!==e||e.micEpoch!==t)return;if(r=await et().catch(()=>{throw Error(`人声检测未能加载，请重新开麦`)}),this.call!==e||e.micEpoch!==t){r.close();return}let{grant:s}=await(await Z(`unmute`,{call:e.id},{method:`POST`,signal:n.stop.signal})).json();if(!s)throw Error(`语音授权无效`);if(n.grant=s,this.call!==e||e.micEpoch!==t){r.close(),this.revoke(e,s);return}let c=r,l=e.context.createMediaStreamSource(i),u=new AudioWorkletNode(e.context,`spirit-mic`),d=e.context.createGain();d.gain.value=0;let f={stream:i,source:l,node:u,sink:d,detector:r,calibrated:!1},p=new le(()=>this.bargeIn(e),t=>this.sendFrames(e,t),()=>{f.calibrated=!0,this.update({},this.restingPhase(e))});u.port.onmessage=n=>{this.call===e&&e.micEpoch===t&&p.frame(n.data,this.state.speaking,c.voiced(n.data),this.thresholdDb)},l.connect(u),u.connect(d),d.connect(e.context.destination),e.microphone=f,r=void 0,e.openingStream=void 0;for(let n of i.getAudioTracks())n.addEventListener(`ended`,()=>{this.call===e&&e.micEpoch===t&&(this.mute(),this.update({error:`麦克风已断开`}))},{once:!0});this.update({listening:!0,microphoneOpening:!1,error:void 0},this.restingPhase(e))}catch(n){if(r?.close(),this.call===e&&e.micEpoch===t){this.releaseMic(e),i?.getTracks().forEach(e=>e.stop());let t=n instanceof DOMException&&n.name===`NotAllowedError`?`未获得麦克风权限`:n instanceof Error&&[a,`人声检测未能加载，请重新开麦`].includes(n.message)?n.message:`无法打开麦克风`;this.update({listening:!1,microphoneOpening:!1,error:t},this.restingPhase(e))}}}revoke(e,t){e.id&&!e.abort.signal.aborted&&Z(`mute`,{call:e.id,grant:t},{method:`POST`,keepalive:!0}).catch(()=>{this.call===e&&this.hangup(`无法确认关麦，已挂断`)})}releaseMic(e){e.micEpoch++;let t=e.capture;e.capture=void 0,t?.stop.abort(),t?.grant&&this.revoke(e,t.grant),e.recording=!1,e.openingStream?.getTracks().forEach(e=>e.stop()),e.openingStream=void 0;let n=e.microphone;e.microphone=void 0,n&&(n.node.port.onmessage=null,n.node.port.close(),n.detector.close(),n.source.disconnect(),n.node.disconnect(),n.sink.disconnect(),n.stream.getTracks().forEach(e=>e.stop()))}mute(){let e=this.call;e&&(this.releaseMic(e),this.update({listening:!1,microphoneOpening:!1,error:void 0},this.restingPhase(e)),this.speakNext(e))}sendHangup(e){e.id&&Z(`hangup`,{call:e.id},{method:`POST`,keepalive:!0}).catch(()=>{})}hangup(e){let t=this.call;t&&(this.call=void 0,t.abort.abort(),t.pending=[],this.stopPlayback(t),this.releaseMic(t),this.sendHangup(t),t.context.close().catch(()=>{}),this.update({connected:!1,listening:!1,speaking:!1,error:e,outputError:void 0,outputLabel:void 0,heard:void 0,sound:void 0,caption:void 0,microphoneAvailable:void 0,microphoneOpening:void 0},e?`disconnected`:`idle`))}};let lt=/* @__PURE__ */ new WeakMap;async function ut(e){let t=await(await Z(`worklet.js`,{},{signal:e.abort.signal})).blob(),n=URL.createObjectURL(t);try{await e.context.audioWorklet.addModule(n)}finally{URL.revokeObjectURL(n)}}function dt(e){let t=lt.get(e.context);return t||(t=ut(e).catch(t=>{throw lt.delete(e.context),t}),lt.set(e.context,t)),t}function en({missing:e,save:t,refresh:n}){let r=(0,y.useRef)(null),a=(0,y.useRef)(!1),[o,s]=(0,y.useState)(!1),[c,l]=(0,y.useState)(!1),[u,d]=(0,y.useState)(``);(0,y.useEffect)(()=>{o&&r.current?.focus()},[o]);async function f(e){if(e.preventDefault(),a.current||!r.current)return;let i=r.current.value.trim();if(r.current.value=``,!i)d(`请输入 Breeze API 密钥。`);else{a.current=!0,l(!0),d(``);try{await t(i),await n(),s(!1)}catch{d(`无法保存 Breeze 密钥，请重试。`)}finally{a.current=!1,l(!1)}}}return o?/* @__PURE__ */ (0,i.jsxs)(`form`,{onSubmit:e=>void f(e),"aria-busy":c,children:[/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`Breeze API 密钥 `,/* @__PURE__ */ (0,i.jsx)(`input`,{ref:r,type:`password`,autoComplete:`off`,autoCapitalize:`none`,spellCheck:!1,required:!0,disabled:c})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,disabled:c,children:c?`正在保存`:`保存至 Harness`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:c,onClick:()=>{d(``),s(!1)},children:`取消`}),u&&/* @__PURE__ */ (0,i.jsx)(`span`,{role:`alert`,children:u})]}):/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>s(!0),children:e?`配置 Breeze 密钥`:`更新 Breeze 密钥`})}function tn({active:e=!0,optionsOpen:t=!1,optionsId:n,onCallChange:r,saveBreezeKey:a}){let[o,s]=(0,y.useState)(X),[c]=(0,y.useState)(()=>new Q(s)),[l,u]=(0,y.useState)(rt),[d,f]=(0,y.useState)(c.thresholdDb);(0,y.useEffect)(()=>{if(!e){c.hangup();return}let t=new AbortController;return c.check(t.signal),()=>{t.abort(),c.hangup()}},[e,c]),(0,y.useEffect)(()=>{let e=()=>c.hangup();return window.addEventListener(`pagehide`,e),()=>window.removeEventListener(`pagehide`,e)},[c]),(0,y.useEffect)(()=>{r?.(o)},[r,o]);let{availability:p,connected:m}=o,h=p?.output??void 0,g=p?.setup?.kind===`breeze-key`,_=at(l,h),v=!_&&!!p?.input,b=e&&!!p?.active&&!!p.consent&&(!!_||v),x=[o.outputError,o.error].filter(Boolean).join(` `),S=!m&&o.phase!==`connecting`&&e,C=S||m&&!!o.outputError,w=o.listening||o.microphoneOpening;return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-voice`,children:[/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-voice-status`,"data-error":!!x||void 0,role:`status`,children:[x||(e?o.microphoneOpening&&!o.speaking?`正在打开麦克风`:o.label:`当前无法通话`),S&&p?.active&&/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-voice-consent`,children:[p.input?`开麦发送至 ${p.input.name}，原话提交主会话，可能计费。`:p.inputError,_&&` Breeze 接收回复文字并计费。`]})]}),m&&o.heard&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-voice-heard`,title:o.heard,children:[`刚听到：`,o.heard]}),m&&o.sound&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-voice-heard`,title:o.sound,children:[`声音观察 · `,o.sound]}),m&&o.caption&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-voice-caption`,"aria-live":`polite`,children:[`精神：`,o.caption]}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-voice-controls`,children:m||o.phase===`connecting`?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[m&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,onClick:()=>w?c.mute():void c.unmute(),disabled:!o.microphoneAvailable,"data-mic-on":w||void 0,children:[/* @__PURE__ */ (0,i.jsx)(R,{name:w?`mic`:`muted`}),w?`关麦`:`开麦`]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,disabled:!o.speaking,onClick:()=>c.interrupt(),children:[/* @__PURE__ */ (0,i.jsx)(R,{name:`stop`}),`打断朗读`]})]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,"data-action":`hangup`,onClick:()=>c.hangup(),children:[/* @__PURE__ */ (0,i.jsx)(R,{name:`hangup`}),`挂断`]})]}):/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,"data-action":`connect`,disabled:!b,onClick:()=>void c.connect(l),children:[/* @__PURE__ */ (0,i.jsx)(R,{name:`phone`}),p?.input?.kind===`gpt-transcribe`?`同意独立转写并开麦`:v?`开麦并显示字幕`:p?.input?`接通并开麦`:`接通朗读`]})}),/* @__PURE__ */ (0,i.jsxs)(`section`,{id:n,className:`spirit-voice-options`,"aria-label":`语音选项`,hidden:!t,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{children:`语音选项`}),t&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[S&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-voice-option-actions`,children:/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>void c.check(),children:`检查语音`})}),(S||m)&&p&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-voice-providers`,children:[p.input&&/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`开口阈值 `,/* @__PURE__ */ (0,i.jsx)(`input`,{type:`range`,min:`-54`,max:`-24`,step:`1`,value:d,"aria-label":`开口阈值`,"aria-valuetext":d+` dBFS`,onChange:e=>{let t=Number(e.target.value);c.thresholdDb=t,f(t);try{window.localStorage.setItem(`personal-spirit:mic-threshold-db`,String(t))}catch{}}}),` `,d,` dBFS（调高可减少误触）`]}),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`通话输出 `,/* @__PURE__ */ (0,i.jsxs)(`select`,{"aria-label":`通话输出`,value:l,disabled:m,onChange:e=>{let t=e.target.value;u(t);try{window.localStorage.setItem(nt,t)}catch{}},children:[/* @__PURE__ */ (0,i.jsx)(`option`,{value:`auto`,children:`Breeze 朗读（未配置时仅字幕）`}),/* @__PURE__ */ (0,i.jsx)(`option`,{value:`input`,children:`仅字幕`})]})]}),S&&/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[`通话输出 · `,ot(_)]}),p.input?/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[`输入 · `,p.input.name,` · 主会话 `,p.input.model]}):/* @__PURE__ */ (0,i.jsx)(`span`,{children:p.inputError??`未配置云端语音输入`})]}),C&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-voice-setup`,children:[g?/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`在 Harness 凭据中保存 `,/* @__PURE__ */ (0,i.jsx)(`code`,{children:`BREEZE_API_KEY`}),`，再点「检查语音」。请勿把密钥发到聊天中。`]}):S&&_?.kind===`host`?/* @__PURE__ */ (0,i.jsx)(`p`,{children:`BreezeBlue 接收要朗读的回复文字，并按用量计费。`}):null,/* @__PURE__ */ (0,i.jsx)(`a`,{href:`https://breezeblue.ai/zh/app/developer/api-keys`,target:`_blank`,rel:`noopener noreferrer`,children:`BreezeBlue API 密钥`}),/* @__PURE__ */ (0,i.jsx)(`a`,{href:`https://breezeblue.ai/zh/voice-library/dafeiyu-dreamy-girl-voice-v8yud7hz7c9q2`,target:`_blank`,rel:`noopener noreferrer`,children:`官方试听 · 大肥鱼（迷糊版）`}),S&&a&&/* @__PURE__ */ (0,i.jsx)(en,{missing:g,save:a,refresh:()=>c.check()})]}),m&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-voice-provider`,role:`status`,children:o.outputLabel})]})]})]})}let nn={idle:`在线`,thinking:`在思考`,working:`工作中`,observing:`在看画面`,phone:`通话中`,sleep:`休息中`,paused:`已暂停`,stopped:`已停止`},rn={smile:`smile`,wave:`smile`,thoughtful:`curious`,excited:`surprise`,sad:`sad`},an=new Intl.DateTimeFormat(`zh-CN`,{month:`long`,day:`numeric`}),on=new Intl.DateTimeFormat(`zh-CN`,{hour:`2-digit`,minute:`2-digit`}),sn=e=>`dsh-jingshen-read:${e}`,cn=e=>e instanceof Error?e.message:String(e);var ln=class extends Error{status;constructor(e,t){super(t),this.status=e}};async function un(e,t,n){let r=AbortSignal.timeout(15e3),i=await s(`/personal-spirit/api/${e}`,{signal:n?AbortSignal.any([n,r]):r,...t===void 0?{}:{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify(t)}}),a=await i.json().catch(()=>void 0);if(!i.ok){let e=a&&typeof a==`object`&&`error`in a&&typeof a.error==`string`?a.error:`HTTP ${i.status}`;throw new ln(i.status,e)}if(a===void 0)throw Error(`宿主返回了无法读取的数据。`);return a}let dn=e=>({...e instanceof ln?{status:e.status}:{},message:cn(e)}),er=e=>e?.status!==403&&e?.status!==401;function tr(e){if(!e||typeof e.mainId!=`string`||!Number.isSafeInteger(e.cursor)||!Array.isArray(e.messages)||e.messages.some(e=>!e||!Number.isSafeInteger(e.cursor)||typeof e.id!=`string`||![`owner`,`spirit`].includes(e.author)||typeof e.text!=`string`||typeof e.at!=`string`||!e.source||typeof e.source.sessionId!=`string`)||!e.presence||!Object.hasOwn(nn,e.presence.activity?.kind))throw Error(`通讯记录格式无法读取。`);return e}function nr(e,t){if(!t.length)return e;let n=new Map(e.map(e=>[e.id,e]));for(let e of t)n.set(e.id,e);return[...n.values()].sort((e,t)=>e.cursor-t.cursor)}function rr(e){try{let t=localStorage.getItem(sn(e)),n=t===null?void 0:Number(t);return Number.isSafeInteger(n)&&n>=0?n:void 0}catch{}}function ir(e,t){try{localStorage.setItem(sn(e),String(t))}catch{}}function ar(e){let[t,n]=(0,y.useState)(),[r,i]=(0,y.useState)(),[a,o]=(0,y.useState)(),[s,c]=(0,y.useState)(!1),[l,u]=(0,y.useState)(0),[d,f]=(0,y.useState)(0),[p,m]=(0,y.useState)(),h=(0,y.useRef)(void 0),g=(0,y.useRef)(void 0),_=(0,y.useRef)(void 0),v=(0,y.useCallback)(()=>{if(!g.current)return;let{mainId:e,cursor:t}=g.current;h.current={sessionId:e,cursor:t},ir(e,t),f(0)},[]),b=(0,y.useCallback)(()=>u(e=>e+1),[]);return(0,y.useEffect)(()=>{let e=()=>{document.hidden||b()};return document.addEventListener(`visibilitychange`,e),window.addEventListener(`online`,b),()=>{document.removeEventListener(`visibilitychange`,e),window.removeEventListener(`online`,b)}},[b]),(0,y.useEffect)(()=>{let t=new AbortController,r,a=async()=>{try{let e=g.current,o=tr(await un(`chat${e?`?after=${e.cursor}&limit=50`:`?limit=40`}`,void 0,t.signal));if(t.signal.aborted)return;let s=g.current,c=s?.mainId===o.mainId,l=c?{...o,messages:nr(s.messages,o.messages),hasMore:s.hasMore,nextBefore:s.nextBefore}:o;g.current=l,n(l),i(void 0);let u=c&&o.messages.findLast(e=>e.author===`spirit`&&e.cursor>s.cursor);u&&m({duration:Math.max(700,Math.min(2400,u.text.length*30))}),h.current?.sessionId!==o.mainId&&(h.current={sessionId:o.mainId,cursor:rr(o.mainId)??o.cursor});let d=h.current.cursor;if(f(l.messages.filter(e=>e.author===`spirit`&&e.cursor>d).length),c&&o.hasMore&&o.messages.length&&o.cursor>(e?.cursor??0)){r=window.setTimeout(()=>void a(),50);return}}catch(e){if(!t.signal.aborted){let t=dn(e);i(t),er(t)||(g.current=void 0,n(void 0),f(0),m(void 0))}}t.signal.aborted||(r=window.setTimeout(()=>void a(),e?1600:6e3))};return a(),()=>{t.abort(),r!==void 0&&window.clearTimeout(r)}},[e,l]),(0,y.useEffect)(()=>()=>_.current?.abort(),[]),{data:t,error:r,unread:d,refresh:b,acknowledge:v,loadOlder:async()=>{let e=g.current;if(!e?.hasMore||e.nextBefore===null||_.current)return!1;let t=new AbortController;_.current=t,o(void 0),c(!0);try{let r=tr(await un(`chat?before=${e.nextBefore}&limit=40`,void 0,t.signal)),i=g.current;if(t.signal.aborted||i?.mainId!==r.mainId)return!1;let a={...i,messages:nr(i.messages,r.messages),hasMore:r.hasMore,nextBefore:r.nextBefore};return g.current=a,n(a),!0}catch(e){return t.signal.aborted||o(cn(e)),!1}finally{_.current===t&&(_.current=void 0),t.signal.aborted||c(!1)}},olderBusy:s,olderError:a,publication:p}}function or({name:e}){return/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`18`,height:`18`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.65`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:{arrow:`m14 6-6 6 6 6 M8 12h12`,chevron:`m8 10 4 4 4-4`,settings:`M4 7h16M4 17h16M8 4v6m8 4v6`,minus:`M5 12h14`,send:`m21 3-7 18-3.5-7.5L3 10l18-7ZM10.5 13.5 21 3`,model:`M8 3h8v4h4v10h-4v4H8v-4H4V7h4V3Zm1 7h6v4H9v-4Z`,chat:`M20 11.5a7.8 7.8 0 0 1-8 7.5H5l1.8-2.6A7.14 7.14 0 0 1 4 11.5 7.8 7.8 0 0 1 12 4a7.8 7.8 0 0 1 8 7.5ZM9 12h.01m3 0h.01m3 0h.01`,history:`M3 12a9 9 0 1 1 2.7 6.4M3 12V6m0 6h6m3-4v4l2.5 1.5`}[e]})})}function sr(e,t){let n=new Date(e);return Number.isFinite(+n)?t.format(n):``}function cr(e){let t=e?.activity;if(t?.media?.kind===`video`&&t.media.state===`playing`)return`video`;if(t?.media?.state===`observing`)return`observing`;switch(t?.kind){case`thinking`:return`thinking`;case`working`:return`working`;case`observing`:return`observing`;case`sleep`:return`sleep`;case`paused`:return`paused`;case`stopped`:return`stopped`;case`idle`:return t.until?`resting`:`idle`;default:return`idle`}}function lr(e){let[t,n]=(0,y.useState)({left:0,right:0});return(0,y.useLayoutEffect)(()=>{let t=e.current,r=t?.closest(`[data-shell-overlay]`),i=r?.parentElement?.querySelector(`[data-rightbar-col]`),a=i?.previousElementSibling;if(!t||!r||!i||!a)return;let o=()=>{let e=r.getBoundingClientRect(),t=a.getBoundingClientRect(),i=Math.max(0,Math.round(t.left-e.left)),o=Math.max(0,Math.round(e.right-t.right));n(e=>e.left===i&&e.right===o?e:{left:i,right:o})},s=window.visualViewport,c=()=>{s&&s.scale===1&&(t.style.setProperty(`--jingshen-visible-height`,`${s.height}px`),t.style.setProperty(`--jingshen-keyboard-inset`,`${Math.max(0,window.innerHeight-s.height-s.offsetTop)}px`))};o(),c();let l=new ResizeObserver(o);return l.observe(r),l.observe(a),s?.addEventListener(`resize`,c),s?.addEventListener(`scroll`,c),()=>{l.disconnect(),s?.removeEventListener(`resize`,c),s?.removeEventListener(`scroll`,c)}},[e]),t}function ur({hideLauncher:e,renderManagement:t,renderModels:n,renderNativeInteractions:r,openSource:a,saveBreezeKey:o,onMainId:s,openSignal:l}){let[u,d]=(0,y.useState)(`closed`),[f,p]=(0,y.useState)(``),[m,h]=(0,y.useState)(),[g,_]=(0,y.useState)(!1),[b,x]=(0,y.useState)(),[S,C]=(0,y.useState)(),[w,T]=(0,y.useState)(!0),[E,D]=(0,y.useState)(!1),[O,k]=(0,y.useState)(0),[ee,A]=(0,y.useState)(),j=(0,y.useRef)(void 0),[N,te]=(0,y.useState)(``),ne=(0,y.useRef)(void 0),re=(0,y.useRef)(!1),P=(0,y.useRef)(void 0),F=(0,y.useRef)(null),L=(0,y.useRef)(null),z=(0,y.useRef)(null),B=(0,y.useRef)(null),ie=(0,y.useRef)(null),ae=(0,y.useRef)(!1),oe=(0,y.useRef)(!1),se=(0,y.useRef)(l),V=(0,y.useRef)(void 0),H=(0,y.useId)(),U=u!==`closed`,ce=ar(U),{data:W,error:G,unread:q,acknowledge:le,refresh:ue,publication:J}=ce,de=[...q?[`${q} 条未读`]:[],...O?[`${O} 项需要处理`]:[]],{left:Y,right:et}=lr(F),tt=W?.presence.activity.kind,X=tt===`paused`||tt===`stopped`;(0,y.useEffect)(()=>{er(G)||(d(e=>e===`closed`?e:`chat`),C(void 0),k(0))},[G]);let nt=!!W&&!G&&!X,rt=W?.presence.activity.media,it=E||rt?.kind===`video`&&rt.state===`playing`,at=G?`idle`:it&&!X?`video`:cr(W?.presence),ot=G?er(G)?`连接中断`:`需要授权`:at===`video`?`在看视频`:at===`resting`?`发呆中`:tt?nn[tt]:`正在连接`,st=G?void 0:W?.presence.activity.label,ct=I(F,W?.mainId,X?void 0:W?.presence.expressions,un,ue),Z=!W?.presence.expressions&&W?.presence.expression,Q=u===`phone`,lt=b?.phase===`connecting`||b?.connected===!0,ut=Q&&b?.connected===!0&&!X&&!G,dt=Z&&Date.parse(Z.until)>Date.now()?rn[Z.kind]:void 0,en=!X&&!G&&(Q?ut&&!!b?.speaking:!!ee),sn=u===`chat`&&!Q,ln=W?.cursor;(0,y.useEffect)(()=>(P.current=new AbortController,()=>P.current?.abort()),[]),(0,y.useEffect)(()=>{if(!J||j.current===J||Q){(Q||!J)&&(j.current=J,A(void 0));return}j.current=J,A(J);let e=window.setTimeout(()=>A(void 0),J.duration);return()=>window.clearTimeout(e)},[J,Q]),(0,y.useEffect)(()=>{W?.mainId&&s?.(W.mainId)},[W?.mainId,s]),(0,y.useEffect)(()=>{se.current!==l&&(se.current=l,T(!0),d(`chat`),C(void 0),x(void 0))},[l]),(0,y.useEffect)(()=>{u===`chat`&&ae.current?(ae.current=!1,ie.current?.focus({preventScroll:!0})):u===`closed`?(oe.current&&z.current?.focus({preventScroll:!0}),oe.current=!1):L.current?.focus({preventScroll:!0})},[u]),(0,y.useEffect)(()=>{sn&&w&&!document.hidden&&le()},[sn,w,ln,le]),(0,y.useEffect)(()=>{let e=()=>{sn&&w&&!document.hidden&&le()};return document.addEventListener(`visibilitychange`,e),()=>document.removeEventListener(`visibilitychange`,e)},[sn,w,le]),(0,y.useLayoutEffect)(()=>{let e=B.current;if(e){if(V.current){let{top:t,height:n}=V.current;V.current=void 0,e.scrollTop=e.scrollHeight-n+t}else sn&&w&&(e.scrollTop=e.scrollHeight)}},[sn,w,W?.messages]);let dn=()=>{oe.current=!0,d(`closed`),x(void 0),C(void 0)},tr=()=>{T(!0),d(`chat`)},nr=()=>{Q&&(x(void 0),ae.current=!0),C(void 0),d(`chat`)},rr=e=>C(t=>t===e?void 0:e),ir=async e=>{e===W?.mainId?tr():(await a(e),dn())},ur=async e=>{te(``);try{await ir(e)}catch(e){te(cn(e))}},dr=async()=>{let e=f.trim();if(e&&nt&&!re.current){ne.current?.text!==e&&(ne.current={requestId:c(),text:e}),re.current=!0,_(!0),h(void 0);try{if(!(await un(`chat`,ne.current,P.current?.signal)).accepted)throw Error(`宿主尚未接收这条消息。`);p(t=>t.trim()===e?``:t),ne.current=void 0,T(!0),ue()}catch(e){P.current?.signal.aborted||h(cn(e))}finally{re.current=!1,P.current?.signal.aborted||_(!1)}}},ei=e=>{if(e.key===`Escape`){if(e.preventDefault(),e.stopPropagation(),S){let t=e.currentTarget.querySelector(`button[aria-controls="${H}-${S}"]`);C(void 0),t?.focus({preventScroll:!0})}else u===`chat`?dn():nr()}},ti=async()=>{let e=B.current;e&&(V.current={top:e.scrollTop,height:e.scrollHeight}),T(!1),await ce.loadOlder()||(V.current=void 0)};return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-dock`,ref:F,"data-active-call":Q||void 0,style:{"--jingshen-work-left":`${Y}px`,"--jingshen-work-right":`${et}px`},children:[/* @__PURE__ */ (0,i.jsxs)(`style`,{children:[`.jingshen-dock {
  --ink: #202749;
  --muted: #586485;
  --quiet: #697491;
  --iris: #464fae;
  --navy: #343e91;
  --line: #dde3f2;
  --paper: #f5f7fd;
  --move: cubic-bezier(.22, 1, .36, 1);
  position: absolute;
  inset: 0;
  pointer-events: none !important;
  color: var(--ink);
  font-family: "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", Inter, system-ui, sans-serif;
  font-size: 14px;
  line-height: 1.5;
}
.jingshen-dock *, .jingshen-dock *::before, .jingshen-dock *::after { box-sizing: border-box; }
.jingshen-dock :focus-visible { outline: 2px solid #5b64cb; outline-offset: 3px; }
.jingshen-dock button { font: inherit; cursor: pointer; }
.jingshen-dock button:disabled { cursor: default; }
.jingshen-launcher {
  pointer-events: auto;
  position: absolute;
  right: calc(var(--jingshen-work-right) + 16px);
  bottom: clamp(108px, 12vh, 144px);
  z-index: 3;
  display: grid;
  place-items: center;
  inline-size: clamp(87px, 9vw, 123px);
  block-size: clamp(104px, 12vw, 158px);
  padding: 4px;
  border: 0;
  border-radius: 25px;
  background: transparent;
  color: #fff;
  isolation: isolate;
  transform-origin: 50% 85%;
  transition: transform 220ms var(--move), filter 220ms var(--move);
  -webkit-tap-highlight-color: transparent;
}
.jingshen-launcher[hidden] { display: none; }
.jingshen-launcher::after {
  position: absolute;
  z-index: -1;
  inline-size: 68%;
  block-size: 13%;
  left: 16%;
  bottom: 5%;
  border-radius: 50%;
  background: #414c9c;
  filter: blur(12px);
  opacity: .18;
  content: "";
}
.jingshen-launcher:hover { transform: translateY(-3px) scale(1.035); }
.jingshen-launcher:active { transform: scale(.97); }
.jingshen-launcher-marker {
  position: absolute;
  top: 9%;
  right: 4%;
  min-width: 13px;
  height: 13px;
  padding: 0 2px;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 11px;
  line-height: 1;
  font-weight: 700;
  border-radius: 20px;
  background: #54a487;
  border: 2px solid #fff;
  box-shadow: 0 2px 8px #2d407134;
}
.jingshen-launcher-marker:has(> span) { top: auto; bottom: 11%; right: 15%; }
.jingshen-launcher-marker:not(:has(> span)) { min-width: 23px; height: 23px; background: #4c55b8; }
.jingshen-launcher-marker:is([data-status="thinking"], [data-status="working"]):has(> span) { background: #7273d5; }
.jingshen-launcher-marker:is([data-status="sleep"], [data-status="paused"], [data-status="stopped"]):has(> span) { background: #9e9bb1; }
.jingshen-launcher-marker[data-status="error"]:has(> span) { background: #bd715a; }
.jingshen-window {
  pointer-events: auto;
  --anchor: calc(var(--jingshen-work-right) + clamp(104px, 10vw, 145px));
  position: absolute;
  z-index: 2;
  right: var(--anchor);
  bottom: clamp(88px, 10vh, 119px);
  width: min(438px, calc(100% - var(--anchor) - 60px));
  height: min(604px, calc(100% - 130px));
  min-height: 300px;
  display: flex;
  flex-direction: column;
  border: 1px solid #ccd6ee;
  border-radius: 24px;
  background: var(--paper);
  box-shadow: 0 24px 62px #1d2a6529, 0 6px 20px #25397c1c, inset 0 1px 0 #fff;
  transform-origin: calc(100% + 24px) 94%;
  animation: jingshen-rise 230ms var(--move) both;
}
@keyframes jingshen-rise {
  from { transform: translate(7px, 11px) scale(.965); opacity: 0; }
  to { transform: none; opacity: 1; }
}
.jingshen-window::after {
  position: absolute;
  z-index: -1;
  right: -6px;
  bottom: 55px;
  width: 14px;
  height: 14px;
  transform: rotate(45deg);
  background: #fdfdff;
  border-top: 1px solid #ccd6ee;
  border-right: 1px solid #ccd6ee;
  border-radius: 2px;
  content: "";
}
.jingshen-window[data-view="manage"] { width: min(576px, calc(100% - var(--anchor) - 60px)); }
.jingshen-dock[data-active-call] .jingshen-launcher { visibility: hidden; pointer-events: none; }
.jingshen-window[data-phone] {
  top: 50%;
  right: auto;
  left: calc((100% + var(--jingshen-work-left) - var(--jingshen-work-right)) / 2);
  bottom: auto;
  width: min(1120px, calc((100% - var(--jingshen-work-left) - var(--jingshen-work-right)) * .82));
  height: min(850px, 85%);
  min-width: 0;
  min-height: 0;
  transform: translate(-50%, -50%);
  animation: none;
}
.jingshen-window[data-phone]::after { display: none; }
.jingshen-window[data-phone] .jingshen-header-avatar { display: none; }
.jingshen-header {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 67px;
  padding: 10px 12px 10px 15px;
  background: linear-gradient(108deg, #fcfdff 65%, #eef1ff 100%);
  border-radius: 24px 24px 0 0;
  border-bottom: 1px solid var(--line);
}
.jingshen-header-avatar {
  inline-size: 42px;
  block-size: 42px;
  flex: none;
  display: grid;
  overflow: hidden;
  border: 1px solid #d8def5;
  border-radius: 15px;
  background: linear-gradient(145deg, #e9f0ff, #f1eefe 88%);
}
.jingshen-header-avatar > * { min-width: 0; min-height: 0; }
.jingshen-header-text { flex: 1; min-width: 0; }
.jingshen-header h1 { margin: 0; color: var(--ink); font-size: 16px; line-height: 1.4; font-weight: 680; }
.jingshen-header h1:focus-visible { outline: none; }
.jingshen-status { display: flex; align-items: center; gap: 6px; margin-top: 4px; min-width: 0; color: var(--muted); font-size: 11px; white-space: nowrap; }
.jingshen-status > span { inline-size: 6px; block-size: 6px; flex: none; border-radius: 50%; background: #949bb7; }
.jingshen-status:is([data-state="idle"], [data-state="phone"]) > span { background: #5c9d85; }
.jingshen-status:is([data-state="working"], [data-state="thinking"]) > span { background: #7776c9; }
.jingshen-status > small {
  min-width: 0;
  overflow: hidden;
  margin-inline-start: 2px;
  padding-inline-start: 8px;
  border-inline-start: 1px solid #d1d6e8;
  text-overflow: ellipsis;
  color: var(--quiet);
  font-size: inherit;
}
.jingshen-header-actions { display: flex; gap: 3px; margin-inline-start: auto; }
.jingshen-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 35px;
  height: 35px;
  padding: 0;
  border: 0;
  border-radius: 11px;
  color: var(--muted);
  background: transparent;
}
.jingshen-icon:hover:not(:disabled) { background: #e8ecfb; color: var(--navy); }
.jingshen-icon:disabled { opacity: .38; }
.jingshen-window-main {
  position: relative;
  min-height: 0;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
}
.jingshen-transcript {
  flex: 1 1 auto;
  overflow-y: auto;
  overscroll-behavior: contain;
  min-height: 0;
  padding: 14px 17px 21px;
  scrollbar-color: #bcc7e3 transparent;
  scrollbar-width: thin;
  background:
    radial-gradient(ellipse at 98% -28%, #eaf0ff 0, transparent 58%),
    repeating-linear-gradient(0deg, transparent 0 35px, #d3ddf329 35px 36px),
    #f5f7fd;
}
.jingshen-transcript:focus-visible { outline-offset: -3px; }
.jingshen-date {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 9px;
  margin: 11px 0 17px;
  color: #626f91;
  font-size: 11px;
}
.jingshen-date::before, .jingshen-date::after { height: 1px; background: #dde5f4; content: ""; }
.jingshen-message { display: flex; flex-direction: column; align-items: flex-start; margin: 0 0 15px; }
.jingshen-message[data-author="owner"] { align-items: flex-end; }
.jingshen-bubble {
  min-width: 24px;
  max-width: 89%;
  padding: 10px 13px;
  border: 1px solid #dce4f4;
  border-radius: 4px 15px 15px 15px;
  background: #fff;
  color: #293454;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 13.5px;
  line-height: 1.68;
  box-shadow: 0 2px 4px #596c9920;
}
.jingshen-message[data-author="owner"] .jingshen-bubble {
  background: #4a53a9;
  border-color: #454fa5;
  border-radius: 15px 4px 15px 15px;
  color: #fff;
}
.jingshen-message-meta { display: flex; align-items: center; gap: 7px; margin: 4px 3px 0; color: #646f8d; font-size: 10px; }
.jingshen-message-meta button {
  padding: 1px 4px;
  border: none;
  background: #e9edf8;
  border-radius: 4px;
  font-size: 10px;
  color: #4b5690;
}
.jingshen-message-meta button:hover { background: #e0e6f8; }
.jingshen-empty { min-height: 100%; display: grid; align-content: center; justify-items: center; text-align: center; gap: 6px; padding: 18px; }
.jingshen-empty-icon {
  display: grid;
  place-items: center;
  width: 59px;
  height: 59px;
  margin-bottom: 10px;
  border: 1px solid #dde5fb;
  border-radius: 21px;
  background: linear-gradient(145deg, #edf3ff, #e8eaff);
  color: #6169b9;
  box-shadow: inset 0 1px 1px #fff, 0 6px 16px #7183c217;
}
.jingshen-empty-icon svg { width: 26px; height: 26px; }
.jingshen-empty p { margin: 0; color: var(--ink); font-size: 14px; font-weight: 620; }
.jingshen-empty small { color: var(--muted); font-size: 12px; }
.jingshen-history { display: flex; flex-direction: column; align-items: center; color: var(--muted); margin-bottom: 10px; }
.jingshen-history button, .jingshen-jump {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 5px 11px;
  border: 1px solid #d2ddf3;
  border-radius: 999px;
  background: #fbfcff;
  color: #4d5990;
  font-size: 11px;
}
.jingshen-history button:hover, .jingshen-jump:hover { background: #eaeffc; }
.jingshen-history button svg { width: 14px; height: 14px; }
.jingshen-jump { position: absolute; right: 15px; bottom: 12px; box-shadow: 0 3px 10px #283d6e26; }
.jingshen-footer {
  flex: none;
  padding: 7px 12px 12px;
  border-top: 1px solid var(--line);
  border-radius: 0 0 24px 24px;
  background: #fdfdff;
}
.jingshen-footer[hidden] { display: none; }
.jingshen-compose-box { display: flex; align-items: flex-end; gap: 6px; padding: 4px; border: 1px solid #d7dff2; border-radius: 15px; background: #f8faff; }
.jingshen-compose-box:focus-within { border-color: #9298d8; background: #fff; }
.jingshen-compose textarea {
  width: 100%;
  min-height: 34px;
  max-height: 125px;
  align-self: center;
  min-width: 0;
  resize: none;
  field-sizing: content;
  overflow-y: auto;
  outline: none !important;
  padding: 7px 8px;
  border: 0;
  color: var(--ink);
  background: transparent;
  font: inherit;
  line-height: 1.45;
}
.jingshen-compose textarea::placeholder { color: #65718d; }
.jingshen-send {
  display: grid;
  place-items: center;
  flex: none;
  width: 35px;
  height: 35px;
  padding: 0;
  border: 0;
  border-radius: 11px;
  background: #4d57b1;
  color: #fff;
}
.jingshen-send:hover:not(:disabled) { background: #3d479b; }
.jingshen-send:disabled { background: #e5eaf8; color: #61709f; }
.jingshen-compose p, .jingshen-notice { margin: 6px 2px 0; color: #934929; font-size: 12px; }
.jingshen-notice { display: flex; align-items: center; gap: 8px; justify-content: space-between; margin: 0; padding: 7px 12px; background: #fff4ea; border-top: 1px solid #f1d6c2; }
.jingshen-notice button { flex: none; padding: 3px 8px; color: inherit; border: 1px solid #dfbfa9; border-radius: 7px; background: #fffaf5; }
.jingshen-management, .jingshen-model-view {
  min-height: 0;
  overflow: auto;
  flex: 1;
  overscroll-behavior: contain;
  border-radius: 0 0 23px 23px;
  scrollbar-width: thin;
  scrollbar-color: #bcc7e3 transparent;
}
.jingshen-management .spirit-content { padding: 12px 13px; }
.jingshen-management .spirit-overview { grid-template-columns: 1fr; }
.jingshen-model-view { background: linear-gradient(180deg, #f6f8fe, #f0f3fa); padding: 17px; }
.jingshen-model-form { display: grid; gap: 15px; margin: 0; color: var(--ink); }
.jingshen-model-form label { display: grid; gap: 5px; font-size: 13px; }
.jingshen-model-form :is(select, button) { min-height: 37px; padding: 6px 9px; border: 1px solid #cbd5ee; border-radius: 9px; background: #fff; color: var(--ink); font: inherit; }
.jingshen-model-form button { justify-self: start; }
.jingshen-model-form button:disabled { opacity: .55; }
.jingshen-model-form [role="alert"] { margin: 0; color: #934929; }
.jingshen-model-form p { margin: 0; color: var(--muted); font-size: 13px; }
.jingshen-call-scene {
  min-height: 0;
  flex: 1;
  display: grid;
  position: relative;
  grid-template-rows: minmax(0, 1fr) auto;
  gap: 4px;
  align-items: center;
  justify-items: center;
  overflow: hidden;
  padding: 12px 16px 21px;
  border-radius: 0 0 23px 23px;
  background: radial-gradient(ellipse at center, #fbfdff 0 17%, #e9edfd 56%, #eef3ff 100%);
}
.jingshen-call-orbit {
  position: relative;
  width: 100%;
  height: 100%;
  container-type: size;
}
.jingshen-call-orbit::before {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(84cqh, 75cqw, 470px);
  aspect-ratio: 1;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  border: 1px solid #d9e2fa;
  box-shadow: 0 0 0 24px #f9faff70, 0 0 0 25px #d9e2fa88;
  content: "";
}
.jingshen-call-orbit .spirit-fish {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(100%, 510px);
  height: min(100%, 510px);
  transform: translate(-50%, -50%);
}
.spirit-voice {
  display: grid;
  justify-items: center;
  gap: 9px;
  z-index: 1;
  min-width: 0;
  max-width: min(100%, 520px);
  text-align: center;
}
.spirit-voice-status {
  margin: 0;
  padding: 3px 9px;
  border-radius: 9px;
  color: var(--muted);
  background: #f5f7fdd9;
  font-size: 12px;
}
.spirit-voice-consent { display: block; line-height: 1.45; overflow-wrap: anywhere; margin-top: 4px; }
.spirit-voice-status[data-error] { color: #934929; }
.spirit-voice-heard, .spirit-voice-caption {
  margin: 0;
  max-width: 100%;
  max-height: 3.2em;
  overflow: auto;
  overflow-wrap: anywhere;
  color: var(--ink);
  font-size: 13px;
  line-height: 1.6;
}
.spirit-voice-controls { display: flex; justify-content: center; gap: 10px 18px; }
.spirit-voice-controls > button {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 4px;
  min-width: 56px;
  padding: 1px 0;
  border: 0;
  border-radius: 12px;
  color: var(--ink);
  background: transparent;
  font-size: 12px;
}
.spirit-voice-controls > button:disabled { opacity: .46; }
.spirit-voice-controls > button > svg {
  width: 48px;
  height: 48px;
  padding: 13px;
  border-radius: 50%;
  background: #fbfcff;
  box-shadow: 0 2px 7px #384a921d;
}
.spirit-voice-controls > button:not(:disabled):hover > svg { background: #dfe6ff; }
.spirit-voice-controls > button[data-mic-on] > svg { background: #d8edeb; }
.spirit-voice-controls > button[data-action="connect"] > svg { background: #4d57b1; color: #fff; }
.spirit-voice-controls > button[data-action="hangup"] > svg { background: #a13558; color: #fff; }
.spirit-voice-controls > button[data-action="connect"]:not(:disabled):hover > svg { background: #3d479b; }
.spirit-voice-controls > button[data-action="hangup"]:hover > svg { background: #882a48; }
.jingshen-icon:is([aria-expanded="true"], [data-capturing]) { background: #e2e9ff; color: var(--navy); }
.jingshen-mediation-badge { display: inline-block; margin: 4px 0 0; white-space: nowrap; color: inherit; font-size: 11px; padding: 2px 6px; border: 1px solid #8599ee55; border-radius: 6px; background: #8599ee16; }
@media (max-width: 650px), (pointer: coarse) and (max-width: 950px) {
  .jingshen-launcher {
    right: max(11px, env(safe-area-inset-right));
    bottom: max(110px, calc(91px + env(safe-area-inset-bottom)));
    width: 90px;
    height: 112px;
  }
  .jingshen-launcher[aria-expanded="true"] { opacity: 0; pointer-events: none; }
  .jingshen-window, .jingshen-window[data-phone], .jingshen-window[data-view="manage"] {
    right: max(8px, env(safe-area-inset-right));
    left: max(8px, env(safe-area-inset-left));
    width: auto;
    bottom: calc(max(8px, env(safe-area-inset-bottom)) + var(--jingshen-keyboard-inset, 0px));
    max-height: calc(100% - 53px);
    height: min(780px, calc(var(--jingshen-visible-height, 100dvh) - 56px));
    min-height: 0;
    border-radius: 20px;
    transform-origin: 87% 96%;
    z-index: 4;
  }
  .jingshen-window[data-phone] {
    top: auto;
    left: max(4px, env(safe-area-inset-left));
    right: max(4px, env(safe-area-inset-right));
    bottom: max(4px, env(safe-area-inset-bottom));
    width: auto;
    height: calc(var(--jingshen-visible-height, 100dvh) - 12px);
    max-height: calc(100% - 12px);
    transform: none;
  }
  .jingshen-window::after { display: none; }
  .jingshen-call-scene { padding-bottom: 15px; }
  .jingshen-header { min-height: 62px; border-radius: 20px 20px 0 0; }
  .jingshen-header-actions { gap: 2px; }
  .jingshen-icon { width: 40px; height: 40px; }
  .jingshen-send { width: 40px; height: 40px; }
  .jingshen-footer { border-radius: 0 0 20px 20px; }
  .jingshen-compose textarea { font-size: 16px; }
  .jingshen-transcript { padding-inline: 14px; }
}
@media (max-height: 550px) and (min-width: 651px) and (pointer: fine) {
  .jingshen-window:not([data-phone]) { bottom: 12px; height: calc(100% - 24px); min-height: 0; }
  .jingshen-launcher { bottom: 77px; }
}
@media (prefers-reduced-motion: reduce) {
  .jingshen-window { animation: none; }
  .jingshen-launcher { transition: none; }
}
.spirit-voice-options, .spirit-vision-controls {
  position: absolute;
  z-index: 5;
  inset: 8px 12px auto;
  width: min(360px, calc(100% - 24px));
  margin-inline-start: auto;
  max-height: calc(100% - 20px);
  padding: 12px;
  overflow: auto;
  overscroll-behavior: contain;
  border: 1px solid #ccd7ee;
  border-radius: 13px;
  background: #fdfdff;
  box-shadow: 0 10px 35px #25366026;
  color: var(--muted);
  text-align: start;
  font-size: 12px;
}
.spirit-vision-controls { inset-block-start: 69px; max-height: calc(100% - 83px); }
.spirit-vision[hidden], .spirit-vision-controls[hidden], .spirit-voice-options[hidden] { display: none; }
.spirit-voice-options h2 { margin: 0 0 7px; color: var(--ink); font-size: 14px; font-weight: 650; }
.spirit-voice-options p { margin: 0; }
.spirit-voice-option-actions, .spirit-voice-setup, .spirit-voice-setup form {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
}
.spirit-voice-providers { display: grid; gap: 5px; margin-top: 8px; }
.spirit-voice-providers label { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.spirit-voice-setup { margin-top: 8px; }
.spirit-voice-setup :is(p, form) { flex-basis: 100%; }
.spirit-voice-setup a { color: #394889; text-underline-offset: 2px; }
.spirit-voice-setup :is(input, label) { max-width: 100%; }
:is(.spirit-voice-options, .spirit-vision-controls) :is(button, select) {
  max-width: 100%;
  padding: 3px 8px;
  min-height: 28px;
  border: 1px solid #dce4f6;
  border-radius: 7px;
  background: #f7f9ff;
  color: #394889;
  font: inherit;
}
:is(.spirit-voice-options, .spirit-vision-controls) button:hover:not(:disabled) { background: #e7edff; }
:is(.spirit-voice-options, .spirit-vision-controls) button:disabled { opacity: .6; }
.spirit-vision-controls legend { color: var(--ink); font-weight: 650; }
.spirit-vision-controls fieldset { min-width: 0; border: 0; margin: 0; padding: 0; }
.spirit-vision-controls fieldset p { margin: 3px 0 8px; }
.spirit-vision-controls label { display: grid; gap: 3px; margin-block: 8px; }
.spirit-vision-controls input { max-width: 100%; color: var(--ink); }
.spirit-vision-controls button { margin: 0 4px 4px 0; }
.spirit-vision-controls video { max-width: 100%; max-height: 180px; border-radius: 8px; }
.jingshen-management > .spirit { padding: 13px; border-radius: 0 0 23px 23px; overflow: visible; }
.jingshen-management .spirit-content { padding: 0; }
.jingshen-management .spirit-card { border-color: #dfe5f1; padding: 13px 16px; }
.jingshen-management .spirit-header { margin-bottom: 12px; }
.jingshen-management .spirit-header:has(> .spirit-actions:only-child) { justify-content: flex-end; }

.jingshen-window[hidden], .jingshen-native-interactions[hidden], .jingshen-native-interactions:empty { display: none; }
.jingshen-approval-marker {
  position: absolute;
  top: 9%;
  left: 12%;
  min-width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  padding: 0 3px;
  border: 2px solid #fff;
  border-radius: 20px;
  color: #fff;
  background: #95533f;
  box-shadow: 0 2px 8px #2d407134;
  font-size: 11px;
  font-weight: 750;
}
.jingshen-native-interactions {
  z-index: 1;
  max-height: min(45%, 290px);
  flex: none;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 7px 11px 9px;
  border-top: 1px solid var(--line);
  background: #fbfcff;
}
.jingshen-window[data-phone] .jingshen-native-interactions {
  position: absolute;
  inset: auto max(12px, calc((100% - 490px) / 2)) 82px;
  border: 1px solid #ccd7ee;
  border-radius: 12px;
  box-shadow: 0 6px 22px #25366026;
}

.jingshen-pending-link {
  align-self: center;
  min-height: 28px;
  padding: 3px 8px;
  border: 1px solid #ecd1c6;
  border-radius: 8px;
  color: #843d30;
  background: #fff5ed;
  font-size: 11px !important;
  white-space: nowrap;
}
.jingshen-pending-link:hover { background: #fce8dc; }
.jingshen-gesture-announcement {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.jingshen-action-state {
  position: absolute;
  bottom: 0;
  background: #f9faff;
  color: #394379;
  border-radius: 10px;
  padding: 1px 8px;
  font-size: 11px;
  white-space: nowrap;
  box-shadow: 0 1px 6px #343e9128;
}
`,`.spirit-fish {
  display: inline-grid;
  place-items: center;
  position: relative;
  inline-size: 100%;
  block-size: 100%;
  aspect-ratio: 1;
  container-type: size;
  vertical-align: middle;
  pointer-events: none;
  isolation: isolate;
  user-select: none;
}
.spirit-fish-stage {
  position: relative;
  inline-size: 100%;
  block-size: 100%;
  inline-size: min(100cqw, 100cqh);
  block-size: min(100cqw, 100cqh);
}
.spirit-fish-framing, .spirit-fish-rhythm, .spirit-fish-attitude, .spirit-fish-original, .spirit-fish-art,
.spirit-fish-part, .spirit-fish-alt, .spirit-fish-accent {
  position: absolute;
  inset: 0;
}
.spirit-fish-art, .spirit-fish-part, .spirit-fish-alt {
  background: center / contain no-repeat;
  filter: drop-shadow(0 2px 2px #17233b25);
}
.spirit-fish-part {
  filter: none;
}
.spirit-fish-framing { translate: var(--fish-center); }
.spirit-fish[data-variant='portrait'] { overflow: hidden; }
.spirit-fish[data-variant='portrait'] .spirit-fish-framing {
  translate: calc(50% - var(--fish-x)) calc(50% - var(--fish-y));
  transform: scale(1.75);
  transform-origin: var(--fish-x) var(--fish-y);
}
.spirit-fish-rhythm {
  --fish-float-duration: 4.6s;
  --fish-lift: -1.8%;
  --fish-rock: -1.2deg;
  transform-origin: 50% 70%;
  animation: spirit-fish-float var(--fish-float-duration) ease-in-out infinite;
}
.spirit-fish[data-scene='observing'] .spirit-fish-rhythm {
  --fish-float-duration: 5.4s;
  --fish-lift: -1.1%;
  --fish-rock: 2deg;
}
.spirit-fish[data-scene='working'] .spirit-fish-rhythm {
  --fish-float-duration: 3.5s;
  --fish-lift: -.7%;
  --fish-rock: .65deg;
}
.spirit-fish[data-scene='video'] .spirit-fish-rhythm {
  --fish-float-duration: 4.1s;
  --fish-lift: -1.2%;
  --fish-rock: -1.55deg;
}
.spirit-fish[data-scene='sleep'] .spirit-fish-rhythm {
  --fish-float-duration: 6.5s;
  --fish-lift: -.48%;
  --fish-rock: -.25deg;
}
@keyframes spirit-fish-float {
  0%, 100% { transform: translateY(0) rotate(0) scaleY(1); }
  48% { transform: translateY(var(--fish-lift)) rotate(var(--fish-rock)) scaleY(1.011); }
}
.spirit-fish-part {
  mask-image: radial-gradient(ellipse 14% 21% at var(--fish-x) var(--fish-y), #000 30%, transparent 78%);
  transform-origin: var(--fish-x) var(--fish-y);
  opacity: .76;
  animation: spirit-fish-flow 4.6s ease-in-out infinite;
}
.spirit-fish-tail {
  --fish-part-turn: -5deg;
  --fish-part-shift: -1.1%;
  mask-image: radial-gradient(ellipse 17% 14% at var(--fish-x) var(--fish-y), #000 30%, transparent 78%);
  animation-delay: -.35s;
}
.spirit-fish-hair {
  --fish-part-turn: 3.2deg;
  --fish-part-shift: .65%;
  animation-delay: -.75s;
}
.spirit-fish[data-scene='sleep'] .spirit-fish-part { animation-duration: 6.5s; }
@keyframes spirit-fish-flow {
  0%, 100% { transform: none; }
  54% { transform: translateX(var(--fish-part-shift)) rotate(var(--fish-part-turn)); }
}
/* The two activity cells have different outlines. Move the hand in place and isolate the alternate
   gaze rather than switching the laptop, phone, feet and tail every keystroke. */
.spirit-fish-keystroke {
  opacity: 1;
  mask-image: radial-gradient(ellipse 9% 6% at 54% 68%, #000 56%, transparent 99%);
  transform-origin: 60% 67%;
  animation: spirit-fish-keys 1.29s ease-in-out infinite;
}
@keyframes spirit-fish-keys {
  0%, 23%, 49%, 70%, 100% { transform: none; }
  10%, 59% { transform: translateY(-.7%) rotate(3deg); }
  34%, 82% { transform: translateY(-.35%) rotate(2deg); }
}
.spirit-fish-alt {
  opacity: 0;
  filter: none;
  mask-image: radial-gradient(ellipse 15% 6% at var(--fish-eyes), #000 74%, transparent 100%);
  animation: var(--fish-change, spirit-fish-blink) var(--fish-frame-duration, 7.65s) ease-in-out infinite;
}
.spirit-fish[data-cadence='typing'] { --fish-eyes: 44% 45%; --fish-frame-duration: 4.25s; }
.spirit-fish[data-cadence='scrolling'] { --fish-eyes: 48% 45%; --fish-change: spirit-fish-glance; --fish-frame-duration: 4.8s; }
.spirit-fish[data-cadence='ponder'] { --fish-eyes: 46% 37.5%; --fish-change: spirit-fish-ponder; --fish-frame-duration: 5.7s; }
.spirit-fish[data-cadence='blink'] { --fish-eyes: 54% 38%; }
.spirit-fish[data-cadence='speech'] .spirit-fish-alt {
  animation: spirit-fish-syllables .82s ease-in-out infinite;
  mask-image: radial-gradient(ellipse 5.6% 3.3% at var(--fish-x) var(--fish-y), #000 61%, transparent 99%);
}
@keyframes spirit-fish-ponder { 0%, 23%, 69%, 100% { opacity: 1; } 26%, 66% { opacity: 0; } }
@keyframes spirit-fish-glance { 0%, 40%, 72%, 100% { opacity: 0; } 42%, 70% { opacity: 1; } }
@keyframes spirit-fish-blink {
  0%, 29%, 32%, 65%, 69%, 100% { opacity: 0; }
  30%, 31%, 66.3%, 68% { opacity: 1; }
}
@keyframes spirit-fish-syllables {
  0%, 34%, 68%, 97%, 100% { opacity: 0; }
  9%, 18%, 46%, 58%, 80%, 90% { opacity: 1; }
}
.spirit-fish-mouth {
  position: absolute;
  inline-size: 5%;
  block-size: 2.9%;
  inset-inline-start: var(--fish-x);
  inset-block-start: var(--fish-y);
  background: linear-gradient(#533451 63%, #bc748d 64%);
  border-radius: 35% 35% 52% 52% / 52% 52% 60% 60%;
  transform: translate(-50%, -42%) scaleY(.65);
  animation: spirit-fish-speech .47s ease-in-out infinite;
}
@keyframes spirit-fish-speech {
  0%, 100% { transform: translate(-50%, -42%) scale(.9, .25); }
  23% { transform: translate(-50%, -42%) scale(1, 1); }
  51% { transform: translate(-50%, -42%) scale(.85, .43); }
  78% { transform: translate(-50%, -42%) scale(.65, .96); }
}
.spirit-fish-earwave {
  position: absolute;
  inset-inline-start: var(--fish-x);
  inset-block-start: var(--fish-y);
  inline-size: 8%;
  block-size: 8%;
  color: #6676b7;
}
.spirit-fish-earwave > i {
  position: absolute;
  inline-size: 65%;
  block-size: 88%;
  border-inline-end: max(1px, .32cqmin) solid currentColor;
  border-radius: 50%;
  opacity: .7;
}
.spirit-fish-earwave > i + i { scale: 1.48; opacity: .4; }
.spirit-fish[data-speaking] .spirit-fish-earwave > i { animation: spirit-fish-wave .91s ease-in-out infinite alternate; }
.spirit-fish[data-speaking] .spirit-fish-earwave > i + i { animation-delay: -.28s; }
@keyframes spirit-fish-wave {
  from { opacity: .28; transform: translateX(-12%); }
  to { opacity: .78; transform: translateX(14%); }
}
.spirit-fish[data-mood='smile'] .spirit-fish-attitude { animation: spirit-fish-lighten .72s ease-out; }
.spirit-fish[data-mood='warm'] .spirit-fish-attitude { animation: spirit-fish-lighten 1.14s ease-out; }
.spirit-fish[data-mood='sad'] .spirit-fish-attitude { animation: spirit-fish-lower 1.05s ease-out; }
.spirit-fish[data-mood='tired'] .spirit-fish-attitude { animation: spirit-fish-lower 1.5s ease-out; }
.spirit-fish[data-mood='surprise'] .spirit-fish-attitude { animation: spirit-fish-startle .62s ease-out; }
.spirit-fish[data-mood='curious'] .spirit-fish-attitude { animation: spirit-fish-tilt 1.12s ease-in-out; }
@keyframes spirit-fish-lighten {
  35% { transform: translateY(-3.8%) rotate(-2deg) scale(.98,1.026); }
  66% { transform: translateY(.8%) scale(1.012,.985); }
}
@keyframes spirit-fish-lower {
  45% { transform: translateY(2.3%) scale(1.015,.973) rotate(2.5deg); }
}
@keyframes spirit-fish-startle {
  21% { transform: translateY(-5.4%) scale(.965,1.04); }
  56% { transform: translateY(1.6%) scale(1.02,.975); }
}
@keyframes spirit-fish-tilt {
  42% { transform: translateX(1.1%) rotate(4deg); }
}
.spirit-fish-accent { display: none; }
.spirit-fish[data-mood='smile'] .spirit-fish-accent, .spirit-fish[data-mood='warm'] .spirit-fish-accent,
.spirit-fish[data-mood='surprise'] .spirit-fish-accent { display: block; }
.spirit-fish[data-variant='portrait'] .spirit-fish-accent { display: none; }
.spirit-fish-accent > i {
  position: absolute;
  inset-inline-start: calc(var(--fish-x) + 29%);
  inset-block-start: calc(var(--fish-y) - 14%);
  inline-size: 5%;
  block-size: 5%;
  background: #7d91d9;
  opacity: 0;
  clip-path: polygon(50% 0, 63% 35%, 100% 50%, 63% 65%, 50% 100%, 37% 65%, 0 50%, 37% 35%);
  animation: spirit-fish-glint .97s ease-out;
}
.spirit-fish-accent > i + i {
  inset-inline-start: calc(var(--fish-x) - 33%);
  inset-block-start: calc(var(--fish-y) - 6%);
  inline-size: 3.7%;
  block-size: 3.7%;
  animation-delay: .1s;
}
.spirit-fish[data-mood='warm'] .spirit-fish-accent > i { background: #b65fb5; }
.spirit-fish[data-mood='surprise'] .spirit-fish-accent > i { background: #546bc5; animation-duration: .66s; }
@keyframes spirit-fish-glint {
  14% { opacity: .95; transform: scale(.65); }
  47% { opacity: .8; transform: translateY(-24%) scale(1.06); }
  100% { opacity: 0; transform: translateY(-53%) scale(.72); }
}
@media (prefers-reduced-motion: reduce) {
  .spirit-fish *, .spirit-fish *::before, .spirit-fish *::after {
    animation: none !important;
    transition: none !important;
  }
  .spirit-fish-part, .spirit-fish-alt { display: none; }
}

/* The activity never changes when a social action arrives. Only its drawing recedes, so the live
   pose (including a changed task or call) is ready to return at the end of the movement. */
.spirit-fish { min-inline-size: 0; min-block-size: 0; }
.spirit-fish-social { position: absolute; inset: 0; }
.spirit-fish-motion { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 2px 2px #17233b25); }
.spirit-fish[data-social] .spirit-fish-stage > .spirit-fish-framing {
  animation: spirit-social-recede var(--fish-duration) ease-in-out both paused;
}
.spirit-fish-social { animation: spirit-social-appear var(--fish-duration) ease-in-out both paused; }
@keyframes spirit-social-recede { 0%, 100% { opacity: 1; } 8%, 92% { opacity: 0; } }
@keyframes spirit-social-appear { 0%, 100% { opacity: 0; } 8%, 92% { opacity: 1; } }
.spirit-fish-pose {
  transform-origin: 256px 470px;
  animation: var(--fish-action, spirit-social-lift) var(--fish-duration) cubic-bezier(.36, 0, .31, 1) both paused;
}
.spirit-fish[data-social='wave'] { --fish-action: spirit-social-greet; }
.spirit-fish[data-social='excited'] { --fish-action: spirit-social-leap; }
.spirit-fish[data-social='surprised'] { --fish-action: spirit-social-gasp; }
.spirit-fish[data-social='shy'] { --fish-action: spirit-social-shy; }
.spirit-fish[data-social='sad'] { --fish-action: spirit-social-sigh; }
.spirit-fish[data-social='bow'] { --fish-action: spirit-social-bow; }
.spirit-fish[data-social='laugh'] { --fish-action: spirit-social-laugh; }
.spirit-fish[data-social='thoughtful'] { --fish-action: spirit-social-consider; }
.spirit-fish[data-social='wink'] { --fish-action: spirit-social-wink; }
.spirit-fish[data-social='heart'] { --fish-action: spirit-social-offer; }
@keyframes spirit-social-greet {
  10% { transform: scale(1.015,.975) rotate(-1deg); }
  27% { transform: rotate(3.6deg) scale(.99,1.02); }
  46% { transform: rotate(1deg); }
  63% { transform: rotate(2.8deg) scale(1,1.015); }
  85% { transform: rotate(.4deg); }
}
.spirit-fish-palm {
  transform-origin: 164px 257px;
  animation: spirit-social-wave var(--fish-duration) ease-in-out both paused;
}
@keyframes spirit-social-wave {
  7%, 91% { transform: rotate(0); }
  18% { transform: rotate(23deg); }
  31% { transform: rotate(-16deg); }
  43% { transform: rotate(22deg); }
  56% { transform: rotate(-14deg); }
  68% { transform: rotate(17deg); }
  81% { transform: rotate(-6deg); }
}
.spirit-fish-swish { animation: spirit-social-swish var(--fish-duration) ease-out both paused; }
@keyframes spirit-social-swish {
  0%, 17%, 43%, 68%, 88%, 100% { opacity: 0; transform: translate(1px, 3px); }
  28%, 54%, 78% { opacity: .88; transform: translate(-5px, -4px); }
}
.spirit-fish-head { transform-origin: 272px 242px; animation: spirit-social-nod var(--fish-duration) ease-in-out both paused; }
.spirit-fish[data-social='shake'] .spirit-fish-head { animation-name: spirit-social-shake; }
@keyframes spirit-social-nod {
  11% { transform: translateY(-3px); }
  27% { transform: translateY(10px) scaleY(.89); }
  44% { transform: translateY(-4px) scaleY(1.02); }
  61% { transform: translateY(8px) scaleY(.92); }
  80% { transform: translateY(-1px); }
}
@keyframes spirit-social-shake {
  18%, 59% { transform: translateX(-8px) rotate(-6deg); }
  38% { transform: translateX(9px) rotate(6deg); }
  77% { transform: translateX(4px) rotate(2deg); }
}
.spirit-fish-lids { animation: spirit-social-lids var(--fish-duration) ease-in-out both paused; }
.spirit-fish[data-social='wink'] .spirit-fish-lids { animation-name: spirit-social-squeeze; }
@keyframes spirit-social-lids { 0%, 19%, 32%, 100% { opacity: 0; } 22%, 29% { opacity: 1; } }
@keyframes spirit-social-squeeze { 0%, 18%, 63%, 100% { opacity: 0; } 24%, 57% { opacity: 1; } }
.spirit-fish-social-speech { animation: spirit-fish-syllables .82s ease-in-out infinite; }
@keyframes spirit-social-leap {
  12% { transform: scale(1.045,.92); }
  27% { transform: translateY(-33px) rotate(-3deg) scale(.98,1.01); }
  43% { transform: scale(1.035,.945); }
  58% { transform: translateY(-20px) rotate(3deg); }
  73% { transform: scale(1.023,.97); }
  87% { transform: scale(.99,1.01); }
}
@keyframes spirit-social-lift {
  13% { transform: scale(1.012,.98); }
  34% { transform: translateY(-6px) scale(.99,1.016) rotate(1.6deg); }
  62% { transform: rotate(.5deg); }
}
@keyframes spirit-social-gasp {
  18% { transform: translateY(-20px) scale(.95,1.035); }
  36% { transform: scale(1.04,.95); }
  47% { transform: scale(.99,1.02); }
  64% { transform: scale(1.01,.99); }
}
@keyframes spirit-social-sigh {
  12% { transform: scale(.99,1.015); }
  44%, 61% { transform: rotate(-3.8deg) scale(1.01,.952); }
  85% { transform: rotate(-1deg) scale(1,.98); }
}
.spirit-fish-tear { animation: spirit-social-tear var(--fish-duration) ease-in both paused; }
@keyframes spirit-social-tear {
  0%, 28%, 79%, 100% { opacity: 0; }
  39% { opacity: 1; transform: translateY(0); }
  56% { opacity: .95; transform: translateY(11px); }
  79% { transform: translateY(40px); }
}
@keyframes spirit-social-bow {
  14% { transform: scale(.99,1.025); }
  38%, 60% { transform: scale(1.015,.8) skewX(-3deg) rotate(-3deg); }
  82% { transform: scale(1,1.012); }
}
@keyframes spirit-social-shy {
  24%, 70% { transform: scale(1,.967) rotate(-4.5deg); }
  49% { transform: scale(1,.945) rotate(-2.5deg); }
}
.spirit-fish-blush { animation: spirit-social-blush var(--fish-duration) ease-in both paused; }
@keyframes spirit-social-blush { 0%, 98% { opacity: 0; } 30%, 72% { opacity: .9; } }
@keyframes spirit-social-laugh {
  12%, 32%, 51%, 68% { transform: scale(1.018,.95) rotate(1.8deg); }
  22%, 41%, 60% { transform: scale(.99,1.018) rotate(-1.3deg); }
  86% { transform: scale(1,.99); }
}
@keyframes spirit-social-consider {
  19% { transform: rotate(-1.5deg); }
  45%, 69% { transform: rotate(6deg) scale(1,.976); }
  88% { transform: rotate(-.8deg); }
}
@keyframes spirit-social-wink {
  13% { transform: rotate(-2deg); }
  33%, 51% { transform: rotate(5.2deg) scale(1,.98); }
  73% { transform: rotate(-1.4deg); }
}
@keyframes spirit-social-offer {
  20% { transform: scale(1.012,.964); }
  42% { transform: rotate(-3.8deg) scale(.994,1.012); }
  72% { transform: rotate(.6deg); }
}
.spirit-fish-heart {
  transform-origin: 214px 222px;
  animation: spirit-social-heart var(--fish-duration) cubic-bezier(.22,.64,.32,1) both paused;
}
@keyframes spirit-social-heart {
  0%, 13% { transform: translate(2px,38px) scale(.08); opacity: 0; }
  34% { transform: translate(-68px,19px) scale(.82) rotate(-9deg); opacity: 1; }
  49% { transform: translate(-98px,-11px) scale(1.06) rotate(4deg); }
  67% { transform: translate(-113px,-49px) scale(.92) rotate(-5deg); opacity: 1; }
  95%, 100% { transform: translate(-108px,-114px) scale(.72); opacity: 0; }
}
.spirit-fish-star {
  transform-box: fill-box;
  transform-origin: center;
  animation: spirit-social-sparkle var(--fish-duration) ease-out both paused;
}
.spirit-fish-star + .spirit-fish-star { animation-direction: reverse; }
@keyframes spirit-social-sparkle {
  0%, 18%, 80%, 100% { opacity: 0; transform: rotate(-12deg) scale(.35); }
  34% { opacity: 1; transform: rotate(7deg) scale(1.07); }
  67% { opacity: .75; transform: rotate(-6deg) scale(.72); }
}
/* The model thinking is not a keyboard operation. Listening follows live voice activity only. */
.spirit-fish[data-scene='thinking'] .spirit-fish-rhythm {
  --fish-float-duration: 5.7s;
  --fish-lift: .8%;
  --fish-rock: 4.8deg;
}
.spirit-fish[data-listening] .spirit-fish-rhythm {
  --fish-float-duration: 2.6s;
  --fish-lift: -.8%;
  --fish-rock: -3.5deg;
}
.spirit-fish[data-listening] .spirit-fish-earwave > i { animation: spirit-fish-wave 1.12s ease-in-out infinite alternate-reverse; }
.spirit-fish[data-scene='resting'] .spirit-fish-rhythm {
  --fish-float-duration: 6.8s;
  --fish-lift: -2.4%;
  --fish-rock: .6deg;
}
.spirit-fish:is([data-scene='paused'],[data-scene='stopped']) * { animation: none; }
.spirit-fish[data-scene='paused'] { filter: saturate(.6); }
.spirit-fish[data-scene='stopped'] { filter: saturate(.25); }
@media (prefers-reduced-motion: reduce) {
  .spirit-fish[data-social] .spirit-fish-stage > .spirit-fish-framing, .spirit-fish-lids { opacity: 0; }
  .spirit-fish[data-social='wink'] .spirit-fish-lids { opacity: 1; }
  .spirit-fish-heart { transform: translate(-104px,-40px); }
  .spirit-fish[data-social='nod'] .spirit-fish-head { transform: translateY(7px) scaleY(.93); }
  .spirit-fish[data-social='shake'] .spirit-fish-head { transform: rotate(-6deg); }
  .spirit-fish[data-social='bow'] .spirit-fish-pose { transform: scaleY(.82) rotate(-3deg); }
}
`]}),/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-gesture-announcement`,role:`status`,"aria-live":`polite`,children:ct&&/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[`小肥鱼`,v[ct.kind][0]]},ct.id)}),/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,ref:z,className:`jingshen-launcher`,hidden:e,"aria-label":U?`缩小精神通讯`:[`打开精神通讯`,...de].join(`，`),title:st||ot,"aria-expanded":U,"aria-controls":U?H:void 0,tabIndex:U?-1:0,onClick:U?dn:tr,children:[/* @__PURE__ */ (0,i.jsx)(M,{activity:at,mood:dt,action:ct,speaking:en,onCall:ut}),!U&&ct&&at!==`idle`&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-action-state`,"aria-hidden":`true`,children:ot}),/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-launcher-marker`,"data-status":G?`error`:tt,"aria-hidden":`true`,children:q&&!U?Math.min(q,99):/* @__PURE__ */ (0,i.jsx)(`span`,{})}),!U&&O>0&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-approval-marker`,"aria-hidden":`true`,children:`!`})]}),/* @__PURE__ */ (0,i.jsxs)(`section`,{id:H,role:`dialog`,hidden:!U,"aria-labelledby":`${H}-title`,className:`jingshen-window`,"data-view":u,"data-phone":Q||void 0,onKeyDown:ei,children:[/* @__PURE__ */ (0,i.jsxs)(`header`,{className:`jingshen-header`,children:[u!==`chat`&&u!==`closed`?/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,"aria-label":`返回通讯`,title:`返回通讯`,onClick:nr,children:/* @__PURE__ */ (0,i.jsx)(or,{name:`arrow`})}):/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-header-avatar`,children:/* @__PURE__ */ (0,i.jsx)(M,{variant:`portrait`,activity:at,mood:dt,action:ct,speaking:en})}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-header-text`,children:[/* @__PURE__ */ (0,i.jsx)(`h1`,{ref:L,id:`${H}-title`,tabIndex:-1,children:Q?`语音通话`:u===`manage`?`管理精神`:u===`model`?`会话模型`:`精神`}),!Q&&/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`jingshen-status`,"data-state":tt,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{"aria-hidden":`true`}),ot,u===`chat`&&st&&/* @__PURE__ */ (0,i.jsx)(`small`,{title:st,children:st})]})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-header-actions`,children:[O>0&&u!==`chat`&&!Q&&/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`jingshen-pending-link`,"aria-label":`返回通讯查看待处理请求`,onClick:tr,children:[O,` 项待处理`]}),u===`chat`&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,ref:ie,className:`jingshen-icon`,title:`语音通话`,"aria-label":`语音通话`,disabled:!W||!!G||X,onClick:()=>{C(void 0),d(`phone`)},children:/* @__PURE__ */ (0,i.jsx)(R,{name:`phone`})}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,title:`选择主会话模型`,"aria-label":`选择主会话模型`,disabled:!W||!!G,onClick:()=>{C(void 0),d(`model`)},children:/* @__PURE__ */ (0,i.jsx)(or,{name:`model`})}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,title:`管理精神`,"aria-label":`管理精神`,disabled:!W||!!G,onClick:()=>{C(void 0),d(`manage`)},children:/* @__PURE__ */ (0,i.jsx)(or,{name:`settings`})})]}),W&&/* @__PURE__ */ (0,i.jsx)(K,{paused:X||!er(G),inPhone:Q,callInProgress:lt,open:S===`vision`,panelId:`${H}-vision`,onToggle:()=>rr(`vision`),onWatchingChange:D}),Q&&/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,title:`语音选项`,"aria-label":`语音选项`,"aria-expanded":S===`voice`,"aria-controls":`${H}-voice`,onClick:()=>rr(`voice`),children:/* @__PURE__ */ (0,i.jsx)(or,{name:`settings`})}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,title:`缩小窗口`,"aria-label":`缩小窗口`,onClick:dn,children:/* @__PURE__ */ (0,i.jsx)(or,{name:`minus`})})]})]}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-window-main`,children:Q?/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-call-scene`,children:[/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-call-orbit`,children:/* @__PURE__ */ (0,i.jsx)(M,{activity:at===`video`?`video`:`idle`,mood:dt,action:ct,onCall:ut,listening:ut&&b?.phase===`listening`,speaking:en})}),/* @__PURE__ */ (0,i.jsx)(tn,{active:!!W&&!X&&!G,optionsOpen:S===`voice`,optionsId:`${H}-voice`,onCallChange:x,saveBreezeKey:o})]}):u===`manage`&&W?/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-management`,children:t(ir)}):u===`model`?/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-model-view`,children:W?n(W.mainId):/* @__PURE__ */ (0,i.jsx)(`p`,{children:`连接到主会话后可选择模型。`})}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-transcript`,ref:B,role:`region`,"aria-label":`通讯记录`,tabIndex:0,onScroll:e=>{let t=e.currentTarget;T(t.scrollHeight-t.clientHeight-t.scrollTop<44)},children:[W?.hasMore&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-history`,children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,disabled:ce.olderBusy,onClick:()=>void ti(),children:[/* @__PURE__ */ (0,i.jsx)(or,{name:`history`}),ce.olderBusy?`正在读取`:`查看更早消息`]}),ce.olderError&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:ce.olderError})]}),!W?.messages.length&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-empty`,children:[/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-empty-icon`,children:/* @__PURE__ */ (0,i.jsx)(or,{name:`chat`})}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:G?er(G)?`无法读取通讯记录`:`此窗口尚未获得授权`:W?`这里是你和精神的主会话`:`正在连接精神`}),W&&!G&&/* @__PURE__ */ (0,i.jsx)(`small`,{children:`发一条消息，继续今天的事。`})]}),W?.messages.map((e,t)=>{let n=sr(e.at,an),r=n&&(t===0||n!==sr(W.messages[t-1].at,an)),a=e.source.sessionId!==W.mainId;return/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[r&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-date`,children:/* @__PURE__ */ (0,i.jsx)(`span`,{children:n})}),/* @__PURE__ */ (0,i.jsxs)(`article`,{className:`jingshen-message`,"data-author":e.author,"data-message-id":e.id,children:[/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-bubble`,children:e.text}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-message-meta`,children:[a&&/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,onClick:()=>void ur(e.source.sessionId),children:[e.source.title||`查看来源会话`,` `,/* @__PURE__ */ (0,i.jsx)(`span`,{"aria-hidden":`true`,children:`↗`})]}),/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:e.at,children:sr(e.at,on)})]})]})]},e.id)})]}),!w&&q>0&&/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`jingshen-jump`,onClick:()=>T(!0),children:[q,` 条新消息 `,/* @__PURE__ */ (0,i.jsx)(or,{name:`chevron`})]})]})}),W&&r&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-native-interactions`,hidden:u===`manage`||u===`model`,children:r(W.mainId,k)}),N&&sn&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-notice`,role:`alert`,children:N}),G&&u===`chat`&&!Q&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-notice`,role:`alert`,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{children:er(G)?G.message:`请重新登录 Harness，再打开此窗口。`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:ue,children:`重试`})]}),sn&&/* @__PURE__ */ (0,i.jsx)(`footer`,{className:`jingshen-footer`,children:/* @__PURE__ */ (0,i.jsxs)(`form`,{className:`jingshen-compose`,onSubmit:e=>{e.preventDefault(),dr()},children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-compose-box`,children:[/* @__PURE__ */ (0,i.jsx)(`textarea`,{rows:1,"aria-label":`给精神发消息`,value:f,maxLength:8e3,disabled:!nt,placeholder:X?`恢复活动后发送消息`:`发消息给精神`,onChange:e=>{p(e.target.value),h(void 0)},onKeyDown:e=>{e.key!==`Enter`||e.shiftKey||e.nativeEvent.isComposing||e.keyCode===229||(e.preventDefault(),dr())}}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,className:`jingshen-send`,"aria-label":`发送消息`,title:`发送消息`,disabled:!nt||!f.trim()||g,children:/* @__PURE__ */ (0,i.jsx)(or,{name:`send`})})]}),m&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:m})]})})]})]})}let dr=`[data-chat-flow-kind="assistant-step"]:not([data-chat-group-part="reasoning"])`,ei=`[data-conversation-session]`,ti=(e,t)=>{let n=t.dataset.chatNodeKey,r=n?e?.nodes.get(n):void 0;return r?.kind===`assistant-step`&&r.data?.status===`settled`?r.data.finalNode?.messageId:void 0};function ni(e,t){let n=/* @__PURE__ */ new Map,r=/* @__PURE__ */ new Map,i,a=(e,t)=>{t.abort.abort(),clearTimeout(t.retry),t.badge?.remove(),r.delete(e)},o=(e,t,i)=>{let o=r.get(e);if(o?.sessionId===t&&o.messageId===i){o.badge&&o.badge.parentElement!==e&&e.append(o.badge);return}o&&a(e,o);let s={sessionId:t,messageId:i,abort:new AbortController};r.set(e,s);let c=new URLSearchParams({sessionId:t,messageId:i}),l=()=>!s.abort.signal.aborted&&e.isConnected&&e.matches(dr)&&e.closest(ei)?.dataset.conversationSession===t&&ti(n.get(t)?.binding.target(`chat`).getSnapshot(),e)===i,u=async n=>{if(l())try{let n=await un(`mediation?${c}`,void 0,s.abort.signal);if(!Array.isArray(n?.records))throw Error(`无法读取交付回执`);if(!l()||!n.records.some(e=>e?.sessionId===t&&e.messageId===i&&e.source===`spirit`&&(e.disposition===`speak`||e.disposition===`continue`)))return;let r=document.createElement(`span`);r.className=`jingshen-mediation-badge`,r.dataset.messageId=i,r.title=`这条答复经过精神中介后交付`,r.textContent=`精神`,s.badge=r,e.append(r)}catch{l()&&(s.retry=setTimeout(()=>{u(Math.min(3e4,n*2))},n))}};u(1e3)},s=()=>{i=void 0;let s=/* @__PURE__ */ new Set,l=/* @__PURE__ */ new Set;for(let r of document.querySelectorAll(ei)){let i=r.dataset.conversationSession;if(!i||i===t)continue;s.add(i);let a=n.get(i);if(!a)try{let t=e.binding(i);a={binding:t,unsubscribe:t.snapshot.subscribe(c)},n.set(i,a)}catch{continue}let u=a.binding.target(`chat`).getSnapshot();for(let e of r.querySelectorAll(dr)){if(e.closest(ei)!==r)continue;let t=ti(u,e);t&&(l.add(e),o(e,i,t))}}for(let[e,t]of r)l.has(e)||a(e,t);for(let[e,t]of n)s.has(e)||(t.unsubscribe(),n.delete(e))},c=()=>{i??=requestAnimationFrame(s)},l=new MutationObserver(c);return l.observe(document.body,{subtree:!0,childList:!0,attributes:!0,attributeFilter:[`data-conversation-session`,`data-chat-flow-kind`,`data-chat-node-key`,`data-chat-group-part`]}),c(),()=>{l.disconnect(),i!==void 0&&cancelAnimationFrame(i);for(let e of n.values())e.unsubscribe();for(let[e,t]of r)a(e,t)}}let ri=[{id:`activity`,label:`活动`},{id:`sessions`,label:`会话`},{id:`tasks`,label:`事情`},{id:`memory`,label:`记忆`},{id:`changes`,label:`自身改动`}],ii={progress:`进行中`,waiting:`等待继续`,ready:`已交付`,blocked:`等待决定`,failed:`受阻`,dropped:`已结束`,stopped:`已停止`,completed:`已完成`,pending:`等待执行`,running:`进行中`,ended:`已结束`,idle:`空闲`,busy:`运行中`,paused:`已暂停`,proposed:`待考虑`,active:`推进中`,dismissed:`已搁置`,accepted:`已采纳`,rejected:`未采纳`,planned:`已计划`,applied:`已应用`,verified:`已验证`,rolled_back:`已回退`,interrupted:`曾中断`,recovered:`已恢复`,error:`发生错误`,stored:`已保存`,awaiting_decision:`等待判断`,retry:`等待重试`},ai={candidate:`候选改动`,"checkpoint-failed":`备份失败`,verifying:`正在验证`,verified:`验证通过`,"verification-failed":`验证未通过`,applying:`正在应用文件`,"apply-failed":`文件应用失败`,applied:`文件已应用`,"rolling-back":`正在回退文件`,"rollback-conflict":`回退遇到冲突`,"rollback-failed":`文件回退失败`,"rolled-back":`文件已回退`},oi={requested:`等待加载`,"restart-required":`需要重新启动`,restarting:`正在重启`,booting:`正在启动`,"runtime-loaded":`运行版本已加载`,failed:`加载失败`,cancelled:`已取消加载`},si={proposed:`待接纳`,active:`自主保留`,accepted:`本人已确认`,rejected:`未接纳`,superseded:`已修订`,forgotten:`已遗忘`},ci={preference:`偏好`,fact:`事实记录`,practice:`方法`,judgment:`判断`},li={record:`记录`,accept:`本人接纳`,reject:`本人撤回或不接纳`,correct:`本人纠正`,supersede:`由新记录修订`},ui={met:`符合判据`,counter:`出现反例`,conflict:`结果相抵`},di={full:`完全访问`,ask:`敏感操作询问`},ea=e=>e instanceof Error?e.message:String(e),$=e=>!!e&&typeof e==`object`&&!Array.isArray(e),ta=e=>Array.isArray(e)&&e.every(e=>typeof e==`string`),na=e=>$(e)&&typeof e.name==`string`&&typeof e.usable==`boolean`&&ta(e.basis)&&ta(e.materials)&&ta(e.blockedBy)&&Array.isArray(e.cases)&&(e.findings===void 0||ta(e.findings))&&(e.restrictedBy===void 0||typeof e.restrictedBy==`string`)&&(e.external===void 0||typeof e.external==`boolean`)&&e.cases.every(e=>$(e)&&typeof e.condition==`string`&&typeof e.outcome==`string`&&Object.hasOwn(ui,e.outcome)&&ta(e.materialIds)),ra=e=>e.state===`active`||e.state===`accepted`,ia=e=>ra(e)&&e.meaning?.usable!==!1;function aa(e){let t=new Date(e);return Number.isFinite(t.getTime())?t.toLocaleString():e||`时间未记录`}function oa(){return/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`13`,height:`13`,viewBox:`0 0 16 16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.4`,"aria-hidden":`true`,focusable:`false`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M4 12 12 4M4 4h8v8`,strokeLinecap:`round`,strokeLinejoin:`round`})})}async function sa(e,t,n,r){let i=new AbortController,a=()=>i.abort();n?.addEventListener(`abort`,a,{once:!0}),n?.aborted&&a();let o=setTimeout(a,2e4);try{let n=await s(`/personal-spirit/api/${e}`,{method:t===void 0?`GET`:`POST`,signal:i.signal,...r?{headers:{"x-spirit-view":r}}:{},...t===void 0?{}:{headers:{"content-type":`application/json`},body:JSON.stringify(t)}}),a;try{a=await n.json()}catch{throw Error(n.ok?`服务返回了无法读取的数据，请重试。`:`请求失败（HTTP ${n.status}），请重试。`)}if(!n.ok)throw Error($(a)&&typeof a.error==`string`?a.error:`请求失败（HTTP ${n.status}）`);return a}catch(e){throw i.signal.aborted&&!n?.aborted?Error(`请求超时，当前状态尚未确认。请刷新后查看。`):e}finally{clearTimeout(o),n?.removeEventListener(`abort`,a)}}function ca(e,t){if(!$(e)||typeof e.mainId!=`string`||!e.mainId||!Array.isArray(e.tasks)||!Array.isArray(e.memories)||!$(e.health)||typeof e.busy!=`number`)throw Error(`面板状态不完整，请刷新或检查精神服务。`);if(e.tasks!==t?.tasks&&e.tasks.some(e=>!$(e)||typeof e.id!=`string`||typeof e.title!=`string`||typeof e.sessionId!=`string`||!Array.isArray(e.assignments))||e.memories!==t?.memories&&e.memories.some(e=>!$(e)||typeof e.id!=`string`||typeof e.statement!=`string`||typeof e.state!=`string`||e.meaning!==void 0&&!na(e.meaning)||e.history!==void 0&&(!Array.isArray(e.history)||e.history.some(e=>!$(e)||typeof e.action!=`string`||typeof e.at!=`string`||e.reason!==void 0&&typeof e.reason!=`string`))))throw Error(`记录格式无法读取，请检查精神服务。`);if(e.permissions!==void 0&&(!$(e.permissions)||![`full`,`ask`].includes(String(e.permissions.mode))||![`applied`,`pending`,`error`].includes(String(e.permissions.status))))throw Error(`权限状态无法读取，尚未确认当前权限。`);if(e.autonomy!==void 0&&(!$(e.autonomy)||![`running`,`paused`,`stopped`].includes(String(e.autonomy.state))))throw Error(`运行状态无法读取，请刷新后查看。`);for(let t of[`sessions`,`intentions`,`activity`,`changes`])if(e[t]!==void 0&&(!Array.isArray(e[t])||e[t].some(e=>!$(e)||typeof e.id!=`string`)))throw Error(`活动记录无法读取，请刷新后查看。`);if(e.activation!==void 0&&(!$(e.activation)||!Array.isArray(e.activation.receipts)||e.activation.receipts.some(e=>!$(e)||typeof e.id!=`string`||typeof e.changeId!=`string`||typeof e.requestedAt!=`string`||typeof e.updatedAt!=`string`||typeof e.status!=`string`||!Object.hasOwn(oi,e.status))))throw Error(`运行加载回执无法读取，请刷新后查看。`);return e}function la({change:e,receipts:t}){let n=t?.filter(t=>t.changeId===e.id).reduce((e,t)=>!e||t.requestedAt>=e.requestedAt?t:e,void 0);return!n&&!e.activation?.length?null:/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-activation`,children:[/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`最近加载回执`}),` · `,n?oi[n.status]:`尚无加载回执`]}),n?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[n.error&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,role:n.status===`failed`?`alert`:void 0,children:n.error}),n.runtime?.version&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`加载版本：`,n.runtime.version]}),/* @__PURE__ */ (0,i.jsxs)(`small`,{children:[`回执更新：`,/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:n.updatedAt,children:aa(n.updatedAt)})]})]}):/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:e.activation?.some(e=>e.required===`host-restart`)?`改动应用后还需请求重启宿主，加载结果将记录在这里。`:`改动应用后还需请求加载插件，加载结果将记录在这里。`})]})}function ua({experience:e}){return e?/* @__PURE__ */ (0,i.jsxs)(`details`,{className:`spirit-history`,children:[/* @__PURE__ */ (0,i.jsx)(`summary`,{children:`历史经验记录`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`保留当时的材料、判断和修改原因，便于回看。`}),!e.frames.length&&!e.evidence.length&&!e.reflections?.length&&!e.results?.length&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`尚无历史经验记录。`}),e.reflections?.map(e=>/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[aa(e.at),` · 留下的认识`]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.new}),e.previous&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`此前的理解：`,e.previous]}),e.reason&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`调整原因：`,e.reason]}),e.check&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`检验情况：`,e.check]}),e.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`尚有限制：`,e.limits]})]},e.id)),e.results?.map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[aa(e.at),` · 当时的成果`]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.text}),e.check&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`检验情况：`,e.check]}),e.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`尚有限制：`,e.limits]})]},`${e.at}:${t}`)),e.frames.map(t=>/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[aa(t.at),` · 当时的判断`]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:t.object}),/* @__PURE__ */ (0,i.jsx)(`ul`,{children:t.claims.map(e=>/* @__PURE__ */ (0,i.jsx)(`li`,{children:e.statement},e.id))}),t.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`尚有限制：`,t.limits]}),t.transition&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`调整原因：`,t.transition.reason]}),!!t.criteria.length&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`h4`,{children:`当时的检验依据`}),/* @__PURE__ */ (0,i.jsx)(`ul`,{children:t.criteria.map(e=>/* @__PURE__ */ (0,i.jsx)(`li`,{children:e.text},e.id))})]}),e.examinations.filter(e=>e.frame===t.number).map(e=>/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-history-check`,children:[e.checks.map(e=>/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[e.outcome===`met`?`符合`:e.outcome===`unmet`?`不符合`:`尚不清楚`,` · `,t.criteria.find(t=>t.id===e.criterionId)?.text,`：`,e.reason]},e.criterionId)),[...e.contradictions,...e.criterionContradictions].map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`发现的问题：`,e.reason]},t))]},e.id))]},t.number)),!!e.evidence.length&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`h4`,{children:`留下的材料`}),e.evidence.map(e=>/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsx)(`summary`,{children:e.reference}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.content}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:aa(e.at)})]},e.id))]})]}):null}function da({memory:e,related:t,byId:n,follow:r,busy:a,decide:o,open:s,showTask:c,hasTask:l}){let[u,d]=(0,y.useState)(),[f,p]=(0,y.useState)(``),[m,h]=(0,y.useState)(``),{meaning:g,provenance:_}=e,v=ra(e)||e.state===`proposed`,b=JSON.stringify([e.updatedAt,e.state,e.statement,g]),x=u&&u.version!==b,S=g?.restrictedBy,C=g?.blockedBy.filter(t=>t!==e.id&&t!==S)??[],w=e=>{let t=n.get(e);return t?/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`spirit-link`,disabled:a,onClick:()=>r(e),children:[t.meaning?.name||t.statement,` · `,si[t.state]??t.state]}):/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-muted`,children:`原记录已不可用`})},T=(e,t)=>t.length>0&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-memory-links`,children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:e}),t.map(e=>/* @__PURE__ */ (0,i.jsx)(`div`,{children:w(e)},e))]}),E=()=>{d(void 0),p(``),h(``)};return/* @__PURE__ */ (0,i.jsxs)(`article`,{className:`spirit-record spirit-memory`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-heading`,children:[g?.name&&/* @__PURE__ */ (0,i.jsx)(`h3`,{children:g.name}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-meta`,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{children:si[e.state]??e.state}),/* @__PURE__ */ (0,i.jsx)(`span`,{children:_?.kind===`owner`?`本人纠正`:`模型记录`}),g?.external&&/* @__PURE__ */ (0,i.jsx)(`span`,{children:`含外部材料或观察`}),ra(e)&&g&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:g.usable?`spirit-tag`:`spirit-attention-text`,children:g.usable?`可作为依据`:`不能直接沿用`})]})]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-memory-text spirit-prose`,children:e.statement}),e.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`适用范围 · `,e.limits]}),_?.reason&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`形成原因 · `,_.reason]}),!!g?.cases.length&&/* @__PURE__ */ (0,i.jsx)(`ul`,{className:`spirit-memory-cases`,"aria-label":`在不同条件下的实际结果`,children:g.cases.map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`li`,{"data-outcome":e.outcome,children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:ui[e.outcome]}),/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-prose`,children:e.condition}),!!e.materialIds.length&&/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[`查看材料编号（`,e.materialIds.length,`）`]}),/* @__PURE__ */ (0,i.jsx)(`code`,{children:e.materialIds.join(` · `)})]})]},t))}),ra(e)&&g&&!g.usable&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-attention`,children:S?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:g.cases.some(e=>e.outcome===`met`)?`只有符合判据的已测条件仍可沿用。`:`目前没有可以沿用的已测条件。`}),S!==e.id&&T(`限制来自`,[S])]}):C.length?T(`已失效的依据`,C):/* @__PURE__ */ (0,i.jsx)(`span`,{children:`当前依据不足以直接沿用原判断。本人接纳也不会消除反例。`})}),T(`所依据的记忆`,g?.basis.filter(e=>!C.includes(e)&&e!==S)??[]),T(`以此为依据的记忆`,t),e.replaces&&T(e.state===`proposed`?`拟修订的记录`:`修订前的记录`,[e.replaces]),/* @__PURE__ */ (0,i.jsxs)(`details`,{className:`spirit-memory-history`,children:[/* @__PURE__ */ (0,i.jsx)(`summary`,{children:`来源与变更记录`}),/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[ci[e.kind]??`记录`,` · `,e.id]}),_?.reference&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`来源记录 · `,_.reference]}),!!e.evidenceIds?.length&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`事情证据 · `,e.evidenceIds.join(` · `)]}),!!g?.materials.length&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`实际材料 · `,g.materials.join(` · `)]}),!!g?.findings?.length&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`所依据的检验结果 · `,g.findings.join(` · `)]}),/* @__PURE__ */ (0,i.jsx)(`ol`,{className:`spirit-timeline`,children:e.history?.map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`li`,{children:[/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:e.at,children:aa(e.at)}),` · `,li[e.action]??e.action,e.reason&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.reason}),e.replacementId&&/* @__PURE__ */ (0,i.jsx)(`div`,{children:w(e.replacementId)})]},t))})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[l&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>c(e.ticketId),children:`查看来源`}),_?.sessionId&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>s(_.sessionId),children:`查看来源会话`}),!u&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[v&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>{p(e.statement),d({action:`correct`,version:b})},children:`纠正`}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>void o(e,`reject`),children:e.state===`accepted`?`撤回此条`:`不接纳`}),e.state!==`accepted`&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>void o(e,`accept`),children:`接纳`})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,className:`spirit-danger`,onClick:()=>d({action:`forget`,version:b}),children:`遗忘此条`})]})]}),u&&/* @__PURE__ */ (0,i.jsxs)(`form`,{className:`spirit-memory-review`,onSubmit:t=>{if(t.preventDefault(),a||x||u.action===`correct`&&(!f.trim()||!v))return;let n=u.action===`correct`?{statement:f.trim(),reason:m.trim()||void 0}:void 0;o(e,u.action,n).then(e=>{e&&E()})},children:[u.action===`correct`?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`纠正后的内容`,/* @__PURE__ */ (0,i.jsx)(`textarea`,{autoFocus:!0,value:f,required:!0,maxLength:8e3,rows:3,disabled:a,onChange:e=>p(e.target.value)})]}),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`纠正理由（可选）`,/* @__PURE__ */ (0,i.jsx)(`textarea`,{value:m,maxLength:8e3,rows:2,disabled:a,onChange:e=>h(e.target.value)})]}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:`请写明适用条件。提交后以本人名义保留新记录，原记录可在历史中查看。`})]}):/* @__PURE__ */ (0,i.jsx)(`p`,{children:`遗忘会清空这条记忆的内容和来源引用。原会话、事情记录和独立备份仍会保留。`}),x&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:`记录或依据已发生变化。请取消本次操作，核对后再决定。`}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:a,onClick:E,children:`取消`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,className:u.action===`correct`?`spirit-primary`:`spirit-danger`,disabled:a||x||u.action===`correct`&&!f.trim(),children:u.action===`correct`?`确认纠正`:`确认遗忘`})]})]})]})}function eo({state:e,...t}){let[n,r]=(0,y.useState)(``),[a,o]=(0,y.useState)(),s=(0,y.useRef)(null),{byId:c,citedBy:l}=(0,y.useMemo)(()=>{let t=new Map(e.memories.filter(e=>e.state!==`forgotten`).map(e=>[e.id,e])),n=/* @__PURE__ */ new Map;for(let e of t.values())for(let t of e.meaning?.basis??[]){let r=n.get(t)??[];r.push(e.id),n.set(t,r)}return{byId:t,citedBy:n}},[e.memories]),[u,d]=(0,y.useState)(40),f=a&&c.get(a),p=e=>{o(e),s.current?.focus()},m=n.trim().toLowerCase(),{current:h,history:g}=(0,y.useMemo)(()=>{let e=Array.from(c.values()).filter(e=>!m||[e.meaning?.name,e.statement,e.id,e.limits,e.provenance?.reason,...e.meaning?.cases.map(e=>e.condition)??[]].some(e=>e?.toLowerCase().includes(m)));return{current:e.filter(e=>ra(e)||e.state===`proposed`),history:e.filter(e=>!ra(e)&&e.state!==`proposed`)}},[c,m]),_=(0,y.useMemo)(()=>new Set(e.tasks.map(e=>e.id)),[e.tasks]),v=e=>/* @__PURE__ */ (0,y.createElement)(da,{...t,key:e.id,memory:e,related:l.get(e.id)??[],hasTask:!!e.ticketId&&_.has(e.ticketId),byId:c,follow:p});return/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{ref:s,tabIndex:-1,children:`留下的记忆`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`接纳只确认这条记录。模型和外部材料都不能授予操作权限。撤回后停止采用，历史仍可查看。`}),c.size?f?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>p(),children:`返回记忆列表`}),v(f)]}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`input`,{className:`spirit-memory-search`,type:`search`,"aria-label":`搜索记忆`,placeholder:`按名称、内容、条件或编号查找`,value:n,onChange:e=>{r(e.target.value),d(40)}}),!h.length&&!g.length&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-empty-inline`,children:`没有匹配的记忆。`}),h.slice(0,u).map(v),h.length>u&&/* @__PURE__ */ (0,i.jsxs)(`button`,{onClick:()=>d(e=>e+40),children:[`查看更多当前记忆（余 `,h.length-u,` 条）`]}),!!g.length&&/* @__PURE__ */ (0,i.jsxs)(`details`,{open:m?!0:void 0,children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[`已修订或撤回的记录（`,g.length,`）`]}),g.slice(0,u).map(v),g.length>u&&/* @__PURE__ */ (0,i.jsxs)(`button`,{onClick:()=>d(e=>e+40),children:[`查看更多历史（余 `,g.length-u,` 条）`]})]},m?`search`:`all`)]}):/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-empty-inline`,children:`目前没有长期记忆。`})]})}function to({openSession:e,embedded:t=!1}){let[n,r]=(0,y.useState)(),[a,o]=(0,y.useState)(``),[s,c]=(0,y.useState)(``),[l,u]=(0,y.useState)(),[d,f]=(0,y.useState)(`activity`),[p,m]=(0,y.useState)(),[h,g]=(0,y.useState)(!1),[_,v]=(0,y.useState)(``),[b,x]=(0,y.useState)(),[S,C]=(0,y.useState)(),w=(0,y.useRef)(!1),T=(0,y.useRef)(0),E=(0,y.useRef)(!1),D=(0,y.useRef)(!1),O=(0,y.useRef)(void 0),k=(0,y.useId)(),ee=(0,y.useRef)(void 0),A=(0,y.useCallback)(async()=>{let e=++T.current;D.current=!0;try{let t=ee.current,n=await sa(`state`,void 0,O.current?.signal,t?.viewVersion),i=ca($(n)&&n.unchanged===!0&&t?.viewVersion&&n.viewVersion===t.viewVersion?{...n,memories:t.memories,tasks:t.tasks}:n,t);return w.current&&e===T.current&&(ee.current=i,r(i),o(``),C((/* @__PURE__ */ new Date()).toISOString())),i}catch(t){throw w.current&&e===T.current&&o(ea(t)),t}finally{e===T.current&&(D.current=!1)}},[]);(0,y.useEffect)(()=>{w.current=!0,O.current=new AbortController,A().catch(()=>{});let e=setInterval(()=>{!E.current&&!D.current&&A().catch(()=>{})},5e3);return()=>{w.current=!1,T.current++,O.current?.abort(),clearInterval(e)}},[A]);let j=async()=>{if(!h){g(!0);try{await A()}catch{}finally{w.current&&g(!1)}}},M=async(e,t,n=``,r=!0)=>{if(E.current)return!1;E.current=!0,T.current++,D.current=!1,m(e),c(``),v(``);let i=!1;try{return await t(),i=!0,w.current?(r&&await A(),w.current&&v(n),!0):!1}catch(e){if(r&&!i&&w.current)try{await A()}catch{}return w.current&&c(`${i&&r?`操作已提交，最新状态尚未确认：`:``}${ea(e)}`),!1}finally{E.current=!1,w.current&&m(void 0)}},N=t=>M(`session:${t}`,()=>e(t),``,!1),te=e=>M(`control:${e}`,()=>sa(`control`,{action:e},O.current?.signal),e===`recover`?`已请求重试未决思考。`:`运行状态已同步。`),ne=(e,t,n)=>M(`memory:${e.id}`,()=>sa(`memory`,{id:e.id,action:t,correction:n},O.current?.signal),`记忆已更新。`),re=()=>M(`export`,async()=>{let e=await sa(`export`,void 0,O.current?.signal),t=URL.createObjectURL(new Blob([JSON.stringify(e,null,2)],{type:`application/json`})),n=document.createElement(`a`);n.href=t,n.download=`精神记录.json`,document.body.append(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(t),1e3)},`已准备记录文件。`,!1),P=e=>{let t=ri.findIndex(e=>e.id===d),n={ArrowRight:(t+1)%ri.length,ArrowLeft:(t+ri.length-1)%ri.length,Home:0,End:ri.length-1}[e.key];n!==void 0&&(e.preventDefault(),f(ri[n].id),e.currentTarget.querySelectorAll(`[role="tab"]`)[n]?.focus())},F=n?.tasks.find(e=>e.id===l)??n?.tasks[0],I=e=>e.ended?.outcome??e.assignments.at(-1)?.report?.state??e.assignments.at(-1)?.state??`pending`,L=n?.permissions,R=b??L?.mode,z=!!L&&R!==L.mode,B=!!p,ie=Object.entries(n?.health??{}).filter(([,e])=>e?.state===`error`),ae=n?.intentions?.filter(e=>e.question)??[],oe=t?n?.sessions?.filter(e=>e.id!==n.mainId):n?.sessions,se=(0,y.useMemo)(()=>n?.memories.filter(ia).length,[n?.memories]),V=n?{sessions:oe?.length,tasks:n.tasks.length,memory:se,changes:n.changes?.length}:{};return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit`,children:[/* @__PURE__ */ (0,i.jsx)(`style`,{children:`/* Host theme tokens also work when this panel is opened beside a native Session. */
.spirit { --sp-text: var(--dsw-alias-label-primary, #23272f); --sp-muted: var(--dsw-alias-label-tertiary, #647084); --sp-line: var(--dsw-alias-border-l3, #dfe3ea); --sp-bg: var(--dsw-alias-bg-layer-1, #fff); --sp-hover: var(--dsw-alias-interactive-bg-hover, #f0f3f8); --sp-brand: var(--dsw-alias-brand-primary, #3868d8); --sp-error: var(--dsw-alias-state-error-primary, #ba3131); --sp-warn: var(--dsw-alias-state-warn-primary, #997000); box-sizing: border-box; height: 100%; min-height: 100%; overflow: auto; scrollbar-gutter: stable; container-type: inline-size; color: var(--sp-text); background: var(--sp-bg); font: 14px/1.65 var(--ds-font-family-body, system-ui, sans-serif); padding: 28px clamp(18px, 4vw, 48px) 40px; }
.spirit *, .spirit *::before, .spirit *::after { box-sizing: border-box; }
.spirit-content { max-width: 1120px; margin: 0 auto; }
.spirit-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
[data-platform='darwin'] .spirit-header { padding-top: var(--dsh-frame-top-clearance, 0px); }
.spirit h1 { margin: 0; font-size: 24px; line-height: 1.4; font-weight: 600; letter-spacing: .02em; }
.spirit h2 { margin: 0 0 10px; font-size: 16px; font-weight: 600; }
.spirit h3 { margin: 0; font-size: 14px; font-weight: 600; }
.spirit h4 { margin: 16px 0 6px; font-size: 13px; font-weight: 600; }
.spirit p { margin: 8px 0; overflow-wrap: anywhere; }
.spirit small { font-size: 12px; color: var(--sp-muted); }
.spirit .spirit-muted { color: var(--sp-muted); font-size: 13px; }
.spirit .spirit-prose { white-space: pre-wrap; overflow-wrap: anywhere; }
.spirit button { display: inline-flex; justify-content: center; align-items: center; gap: 5px; min-height: 34px; padding: 5px 11px; border: 1px solid var(--sp-line); border-radius: 8px; background: transparent; color: inherit; font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }
.spirit button:hover:not(:disabled) { background: var(--sp-hover); }
.spirit button:focus-visible, .spirit input:focus-visible, .spirit textarea:focus-visible, .spirit summary:focus-visible, .spirit-tabpanel:focus-visible { outline: 2px solid var(--sp-brand); outline-offset: 3px; }
.spirit button:disabled, .spirit fieldset:disabled { opacity: .5; cursor: default; }
.spirit button.spirit-primary { background: var(--sp-brand); border-color: var(--sp-brand); color: var(--dsw-static-neutral-bluish-00, #fff); }
.spirit button.spirit-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--sp-brand) 90%, var(--sp-text)); }
.spirit button.spirit-danger { color: var(--sp-error); }
.spirit-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.spirit-overview { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 16px; }
.spirit-card { padding: 18px 20px; border: 1px solid var(--sp-line); border-radius: 14px; min-width: 0; }
.spirit .spirit-runtime-title { display: flex; align-items: center; gap: 9px; margin: 16px 0 10px; font-size: 20px; font-weight: 500; }
.spirit-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--sp-muted); }
.spirit-dot[data-state='running'] { background: var(--dsw-alias-state-success-primary, #24874d); }
.spirit-dot[data-state='paused'] { background: var(--sp-warn); }
.spirit-runtime > .spirit-actions { margin-top: 16px; }
.spirit-attention-text { color: var(--sp-warn); }
.spirit-recovery { margin-top: 18px; padding-top: 12px; border-top: 1px solid var(--sp-line); font-size: 13px; }
.spirit-permission-status { font-size: 13px; color: var(--sp-muted); }
.spirit-permission-status[role='alert'] { color: var(--sp-error); }
.spirit fieldset { min-width: 0; border: 0; margin: 12px 0; padding: 0; display: grid; gap: 8px; }
.spirit-permission-option { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border: 1px solid var(--sp-line); border-radius: 9px; cursor: pointer; }
.spirit-permission-option:has(input:checked) { border-color: var(--sp-brand); background: color-mix(in srgb, var(--sp-brand) 6%, transparent); }
.spirit-permission-option input { accent-color: var(--sp-brand); margin: 5px 0 0; width: 15px; height: 15px; flex: none; }
.spirit-permission-option strong { display: block; font-size: 13px; font-weight: 500; }
.spirit-permission-option small { display: block; }
.spirit .spirit-scope { font-size: 12px; }
.spirit-permissions form > .spirit-actions { margin-top: 12px; }
.spirit-error { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 14px; margin-bottom: 14px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--sp-error) 30%, transparent); background: color-mix(in srgb, var(--sp-error) 6%, transparent); font-size: 13px; overflow-wrap: anywhere; }
.spirit-error > button { flex: none; }
.spirit-error p { margin: 3px 0; }
.spirit-overview + .spirit-error { margin-top: 16px; }
.spirit-live { color: var(--sp-muted); font-size: 13px; }
.spirit-live:not(:empty) { margin: 0 0 12px; }
.spirit-tabs { display: flex; gap: 20px; overflow-x: auto; border-bottom: 1px solid var(--sp-line); margin-top: 24px; padding: 0 2px; }
.spirit .spirit-tabs button { border: 0; border-bottom: 2px solid transparent; border-radius: 0; white-space: nowrap; padding: 10px 0; min-height: 44px; color: var(--sp-muted); }
.spirit .spirit-tabs button[aria-selected='true'] { border-bottom-color: var(--sp-brand); color: var(--sp-text); font-weight: 500; }
.spirit-tabs span { padding-left: 4px; color: var(--sp-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.spirit-tabpanel { min-width: 0; padding-top: 20px; border-radius: 4px; }
.spirit-section { min-width: 0; margin-bottom: 26px; }
.spirit-section:last-child { margin-bottom: 0; }
.spirit-record { min-width: 0; padding: 16px; border: 1px solid var(--sp-line); border-radius: 12px; margin-top: 12px; }
.spirit-record-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px 16px; flex-wrap: wrap; }
.spirit-record-heading h3 { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.spirit-record-heading h2 { margin-top: 8px; }
.spirit-tag { display: inline-flex; flex: none; align-items: center; padding: 1px 7px; border: 1px solid var(--sp-line); border-radius: 6px; color: var(--sp-muted); font-size: 11px; line-height: 18px; }
.spirit-record-meta { display: flex; align-items: center; gap: 8px 14px; flex-wrap: wrap; color: var(--sp-muted); font-size: 12px; overflow-wrap: anywhere; }
.spirit button.spirit-link { border: 0; min-height: 28px; padding: 2px 0; color: var(--dsw-alias-link, var(--sp-brand)); font-size: 12px; }
.spirit button.spirit-link:hover:not(:disabled) { background: none; text-decoration: underline; }
.spirit-attention { padding: 12px 14px; margin: 12px 0; border-radius: 9px; background: color-mix(in srgb, var(--sp-warn) 10%, transparent); }
.spirit-timeline { list-style: none; padding: 0; margin: 0; }
.spirit-timeline li { padding: 12px 0; border-bottom: 1px solid var(--sp-line); }
.spirit-timeline li:last-child { border-bottom: 0; }
.spirit-timeline p:first-child { margin-top: 0; }
.spirit-session-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.spirit-session-list .spirit-record { margin-top: 0; }
.spirit-meta { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 12px; margin: 12px 0; font-size: 12px; }
.spirit-meta dt { color: var(--sp-muted); }
.spirit-meta dd { margin: 0; overflow-wrap: anywhere; }
.spirit-columns { display: grid; grid-template-columns: minmax(170px, 240px) minmax(0, 1fr); gap: 24px; }
.spirit-columns aside { border-right: 1px solid var(--sp-line); padding-right: 16px; min-width: 0; }
.spirit-columns aside button { display: block; width: 100%; text-align: left; padding: 10px 12px; margin-bottom: 8px; }
.spirit-columns aside button[aria-pressed='true'] { background: var(--sp-hover); border-color: var(--sp-brand); }
.spirit-columns aside strong { display: block; font-weight: 500; overflow-wrap: anywhere; }
.spirit-columns aside small { display: block; margin-top: 4px; }
.spirit-task { min-width: 0; }
.spirit-task > .spirit-record-heading { margin-bottom: 18px; }
.spirit-task .spirit-section { margin: 20px 0; }
.spirit-task .spirit-section h3 { margin-bottom: 8px; }
.spirit details { min-width: 0; border: 1px solid var(--sp-line); border-radius: 8px; padding: 10px 12px; margin: 10px 0; }
.spirit summary { cursor: pointer; font-size: 13px; overflow-wrap: anywhere; }
.spirit details ul { padding-left: 22px; overflow-wrap: anywhere; }
.spirit-history-check { border-left: 2px solid var(--sp-line); padding-left: 12px; font-size: 13px; }
.spirit-activation { border-left: 2px solid var(--sp-line); padding-left: 12px; margin: 14px 0; font-size: 13px; }
.spirit-activation [role='alert'] { color: var(--sp-error); }
.spirit-memory-text { margin: 10px 0 16px; font-size: 14px; }
.spirit .spirit-memory-search, .spirit-memory-review textarea { display: block; width: 100%; min-width: 0; max-width: 100%; border: 1px solid var(--sp-line); border-radius: 8px; background: var(--sp-bg); color: var(--sp-text); padding: 8px 10px; font: inherit; }
.spirit .spirit-memory-search { margin: 16px 0 0; }
.spirit-memory-review { display: grid; gap: 10px; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--sp-line); }
.spirit-memory-review label { min-width: 0; font-size: 13px; }
.spirit-memory-review textarea { resize: vertical; margin-top: 5px; }
.spirit-memory-review [role="alert"] { color: var(--sp-error); }
.spirit-memory-history, .spirit-memory-links, .spirit-memory-cases { overflow-wrap: anywhere; font-size: 13px; }
.spirit-memory-links { margin: 9px 0; }
.spirit-memory-links button, .spirit-memory-history button { max-width: 100%; white-space: normal; text-align: left; overflow-wrap: anywhere; }
.spirit .spirit-memory-cases { list-style: none; padding: 0; margin: 14px 0; }
.spirit-memory-cases li { margin: 6px 0; padding-left: 10px; border-left: 2px solid var(--sp-brand); }
.spirit-memory-cases li:not([data-outcome="met"]) { border-left-color: var(--sp-warn); }
.spirit-memory-cases strong { display: inline-block; margin-right: 10px; }
.spirit-memory-cases li:not([data-outcome="met"]) strong { color: var(--sp-warn); }
.spirit .spirit-memory-cases details { margin: 0; padding: 0; border: none; color: var(--sp-muted); }
.spirit .spirit-memory-cases summary { font-size: 12px; }
.spirit-empty { padding: 44px 12px; color: var(--sp-muted); max-width: 640px; }
.spirit-empty h2 { color: var(--sp-text); }
.spirit-empty-inline { padding: 20px 0; color: var(--sp-muted); font-size: 13px; }
.spirit-footer { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; border-top: 1px solid var(--sp-line); margin-top: 28px; padding-top: 16px; }
.spirit-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@container (max-width: 760px) {
  .spirit-overview { grid-template-columns: 1fr; }
  .spirit-session-list { grid-template-columns: 1fr; }
  .spirit-columns { grid-template-columns: 1fr; gap: 16px; }
  .spirit-columns aside { display: flex; gap: 8px; overflow-x: auto; border-right: 0; border-bottom: 1px solid var(--sp-line); padding: 0 0 10px; }
  .spirit-columns aside button { min-width: 160px; max-width: 240px; margin: 0; }
  .spirit-card { padding: 16px; }
}
@media (max-width: 600px) {
  .spirit { padding: 20px 16px 32px; }
  .spirit-header { flex-direction: column; }
  .spirit-header > .spirit-actions { width: 100%; }
  .spirit-header > .spirit-actions .spirit-primary { flex: 1; }
  .spirit-tabs { gap: 18px; }
  .spirit button { min-height: 40px; }
  .spirit-error { align-items: flex-start; flex-direction: column; }
}
`}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-content`,children:[/* @__PURE__ */ (0,i.jsxs)(`header`,{className:`spirit-header`,children:[!t&&/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`h1`,{children:`精神`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`会话、正在做的事，以及留下的经验。`})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:!n||B,onClick:()=>void re(),children:`导出记录`}),!t&&/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`spirit-primary`,disabled:!n||B,onClick:()=>n&&void N(n.mainId),children:[`与精神对话 `,/* @__PURE__ */ (0,i.jsx)(oa,{})]})]})]}),a&&/* @__PURE__ */ (0,i.jsxs)(`div`,{role:`alert`,className:`spirit-error`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:n?`最新状态读取失败`:`暂时无法读取精神`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:a}),n&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:`下方保留上次读取的记录，运行和权限状态可能已变化。`})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:h||B,onClick:()=>void j(),children:h?`正在重试…`:`重试`})]}),s&&/* @__PURE__ */ (0,i.jsxs)(`div`,{role:`alert`,className:`spirit-error`,children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:s}),/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>c(``),children:`关闭提示`})]}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-live`,role:`status`,"aria-live":`polite`,children:p?`正在处理…`:_}),n?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-overview`,children:[/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-card spirit-runtime`,"aria-labelledby":`${k}-runtime`,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{id:`${k}-runtime`,children:`运行状态`}),/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-runtime-title`,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-dot`,"data-state":n.autonomy?.state??`unknown`,"aria-hidden":`true`}),n.autonomy?{running:n.busy?`正在推进`:`已就绪`,paused:`已暂停`,stopped:`已停止`}[n.autonomy.state]:`尚未同步运行状态`]}),n.autonomy?.reason&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:n.autonomy.reason}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:n.busy?`${n.busy} 个执行会话正在运行。`:`当前没有运行中的执行会话。`}),!!ae.length&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-attention-text`,children:[`有 `,ae.length,` 项主动意图等待你的回应。`]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[n.autonomy?.state===`running`?/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:B,onClick:()=>void te(`pause`),children:`暂停活动`}):n.autonomy&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:B,onClick:()=>void te(`resume`),children:`恢复活动`}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`spirit-danger`,disabled:B||!n.autonomy||n.autonomy.state===`stopped`,onClick:()=>void te(`stop`),children:`停止所有活动`})]}),n.autonomy?.recoverable&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-recovery`,children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:`有尚未形成判断或需要重试的思考机会。重试会重新提交这些机会，让精神继续判断。`}),n.autonomy.state!==`running`&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`先恢复活动，再重试未决思考。`}),L?.status!==`applied`&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`权限生效后可以重试。`}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>f(`activity`),children:`查看活动`}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:B||n.autonomy.state!==`running`||L?.status!==`applied`,onClick:()=>void te(`recover`),children:`重试未决思考`})]})]})]}),/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-card spirit-permissions`,"aria-labelledby":`${k}-permission`,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{id:`${k}-permission`,children:`访问权限`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-permission-status`,role:L?.status===`error`?`alert`:void 0,children:L?`${di[L.mode]} · ${{applied:`已生效`,pending:`正在应用`,error:`应用未完成`}[L.status]}`:`当前权限尚未同步`}),/* @__PURE__ */ (0,i.jsxs)(`form`,{onSubmit:e=>{e.preventDefault(),R&&L&&!B&&M(`permissions`,()=>sa(`permissions`,{mode:R},O.current?.signal),`权限状态已同步。`).then(e=>{e&&w.current&&x(void 0)})},children:[/* @__PURE__ */ (0,i.jsxs)(`fieldset`,{disabled:!L||B,children:[/* @__PURE__ */ (0,i.jsx)(`legend`,{className:`spirit-sr-only`,children:`选择精神的访问权限`}),/* @__PURE__ */ (0,i.jsxs)(`label`,{className:`spirit-permission-option`,children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:`radio`,name:`${k}-mode`,value:`ask`,checked:R===`ask`,onChange:()=>x(`ask`)}),/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`敏感操作询问`}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:`敏感操作由 Harness 请求确认。`})]})]}),/* @__PURE__ */ (0,i.jsxs)(`label`,{className:`spirit-permission-option`,children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:`radio`,name:`${k}-mode`,value:`full`,checked:R===`full`,onChange:()=>x(`full`)}),/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`完全访问`}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:`在管理的会话中直接使用宿主提供的工具。`})]})]})]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted spirit-scope`,children:L?.scope||`作用于精神管理的 Harness 会话；可用能力仍由宿主和系统决定。`}),L?.detail&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose spirit-muted`,children:L.detail}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,disabled:B||!L||L.status===`pending`||!z&&L.status===`applied`,children:p===`permissions`?`正在应用…`:`应用权限`}),z&&/* @__PURE__ */ (0,i.jsx)(`small`,{children:`尚未应用所选权限`})]})]})]})]}),!!ie.length&&/* @__PURE__ */ (0,i.jsx)(`div`,{role:`alert`,className:`spirit-error`,children:/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`有运行问题需要查看`}),ie.map(([e,t])=>/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[e,`：`,t.detail]},e))]})}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-tabs`,role:`tablist`,"aria-label":`精神记录`,onKeyDown:P,children:ri.map(e=>/* @__PURE__ */ (0,i.jsxs)(`button`,{role:`tab`,id:`${k}-tab-${e.id}`,"aria-controls":`${k}-panel-${e.id}`,"aria-selected":d===e.id,tabIndex:d===e.id?0:-1,onClick:()=>f(e.id),children:[e.label,V[e.id]!==void 0&&/* @__PURE__ */ (0,i.jsx)(`span`,{children:V[e.id]})]},e.id))}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-tabpanel`,role:`tabpanel`,id:`${k}-panel-${d}`,"aria-labelledby":`${k}-tab-${d}`,tabIndex:0,children:[d===`activity`&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{children:`主动意图`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`查看精神想推进什么、为什么，以及哪些事正在等你决定。`}),!n.intentions?.length&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-empty-inline`,children:n.intentions?`目前没有记录中的主动意图。`:`主动意图尚未同步。`}),n.intentions?.map(e=>/* @__PURE__ */ (0,i.jsxs)(`article`,{className:`spirit-record`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-heading`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:e.title}),/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-tag`,children:ii[e.state]??e.state})]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.reason||`尚未记录行动理由。`}),e.question&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-attention`,children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`等待你的决定`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.question})]}),(e.sessionId||e.question)&&/* @__PURE__ */ (0,i.jsxs)(`button`,{disabled:B,onClick:()=>void N(e.sessionId??n.mainId),children:[`进入相关会话 `,/* @__PURE__ */ (0,i.jsx)(oa,{})]})]},e.id))]}),/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{children:`最近活动`}),!n.activity?.length&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-empty-inline`,children:n.activity?`尚无活动记录。可以从与精神对话开始。`:`活动记录尚未同步。`}),/* @__PURE__ */ (0,i.jsx)(`ol`,{className:`spirit-timeline`,children:n.activity?.map(e=>/* @__PURE__ */ (0,i.jsxs)(`li`,{children:[/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.summary}),e.reason&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`缘由：`,e.reason]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-meta`,children:[/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:e.at,children:aa(e.at)}),e.sessionId&&/* @__PURE__ */ (0,i.jsx)(`button`,{className:`spirit-link`,disabled:B,onClick:()=>void N(e.sessionId),children:`查看会话`})]})]},e.id))})]})]}),d===`sessions`&&/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{children:`会话`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`其他会话可从记录中的来源打开，主会话的待确认请求在通讯窗处理。`}),!oe?.length&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-empty-inline`,children:oe?`当前没有已登记的会话。`:`会话列表尚未同步。`}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-session-list`,children:oe?.map(e=>/* @__PURE__ */ (0,i.jsxs)(`article`,{className:`spirit-record`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-heading`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:e.title||`未命名会话`}),e.status&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-tag`,children:ii[e.status]??e.status})]}),e.reason&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.reason}),/* @__PURE__ */ (0,i.jsxs)(`dl`,{className:`spirit-meta`,children:[/* @__PURE__ */ (0,i.jsx)(`dt`,{children:`模型`}),/* @__PURE__ */ (0,i.jsx)(`dd`,{children:e.model||`尚未选定`}),e.effort&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`dt`,{children:`推理强度`}),/* @__PURE__ */ (0,i.jsx)(`dd`,{children:e.effort})]})]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{disabled:B,onClick:()=>void N(e.id),children:[`打开会话 `,/* @__PURE__ */ (0,i.jsx)(oa,{})]})]},e.id))})]}),d===`tasks`&&(F?/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-columns`,children:[/* @__PURE__ */ (0,i.jsx)(`aside`,{"aria-label":`事情列表`,children:n.tasks.map(e=>/* @__PURE__ */ (0,i.jsxs)(`button`,{"aria-pressed":F.id===e.id,onClick:()=>u(e.id),children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:e.title}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:ii[I(e)]??I(e)})]},e.id))}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-task`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-heading`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-tag`,children:ii[I(F)]??I(F)}),/* @__PURE__ */ (0,i.jsx)(`h2`,{children:F.title})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{disabled:B,onClick:()=>void N(F.sessionId),children:[`查看执行会话 `,/* @__PURE__ */ (0,i.jsx)(oa,{})]}),!F.ended&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:B,className:`spirit-danger`,onClick:()=>void M(`stop:${F.id}`,()=>sa(`stop`,{id:F.id},O.current?.signal),`这件事的状态已同步。`),children:`停止这件事`})]})]}),F.attention&&/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-attention`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:`等待你的决定`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:F.attention.question}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:B,onClick:()=>void N(n.mainId),children:`回到对话`})]}),F.assignments.at(-1)?.report&&/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:`最近进展`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:F.assignments.at(-1).report.summary})]}),/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:`这件事的来由`}),F.experience?.source&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:F.experience.source.kind===`self`?`精神主动发起`:`来自本人请求`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:F.mandate?.scope||`尚未记录。`}),F.experience?.source?.kind===`self`&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`发起原因：`,F.experience.source.reason]})]}),F.experience?.result&&/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:`留下的成果`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:F.experience.result.text}),F.experience.result.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`尚有限制：`,F.experience.result.limits]})]}),/* @__PURE__ */ (0,i.jsx)(ua,{experience:F.experience})]})]}):/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-empty`,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{children:`还没有记录中的事情`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`与精神对话后，持续推进的事情会在这里留下进展和相关会话。`})]})),d===`memory`&&/* @__PURE__ */ (0,i.jsx)(eo,{state:n,busy:B||!!a,decide:ne,open:N,showTask:e=>{u(e),f(`tasks`)}}),d===`changes`&&/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{children:`自身改动`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`查看对自身或宿主所作改动的理由、结果与相关会话。`}),!n.changes?.length&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-empty-inline`,children:n.changes?`尚无自身改动记录。`:`自身改动记录尚未同步。`}),n.changes?.map(e=>/* @__PURE__ */ (0,i.jsxs)(`article`,{className:`spirit-record`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-heading`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:e.summary}),e.status&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-tag`,children:ai[e.status]??ii[e.status]??e.status})]}),e.reason&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`改动原因：`,e.reason]}),/* @__PURE__ */ (0,i.jsx)(la,{change:e,receipts:n.activation?.receipts}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-meta`,children:[/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:e.at,children:aa(e.at)}),e.sessionId&&/* @__PURE__ */ (0,i.jsx)(`button`,{className:`spirit-link`,disabled:B,onClick:()=>void N(e.sessionId),children:`查看相关会话`})]})]},e.id))]})]}),/* @__PURE__ */ (0,i.jsxs)(`footer`,{className:`spirit-footer`,children:[/* @__PURE__ */ (0,i.jsx)(`small`,{children:S?`最近读取：${aa(S)}`:``}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:h||B,onClick:()=>void j(),children:h?`正在刷新…`:`刷新状态`})]})]}):!a&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-empty`,role:`status`,children:`正在读取精神的状态与记录…`})]})]})}function no(e){return e.remote.models.catalog()}let ro=(e,t)=>JSON.stringify([e,t]);function io({ctx:e}){let[t,n]=(0,y.useState)(),[r,o]=(0,y.useState)(),[s,c]=(0,y.useState)(),[l,u]=(0,y.useState)(``),[d,f]=(0,y.useState)(``),[p,m]=(0,y.useState)(!1),[h,g]=(0,y.useState)(0),_=s??r??t?.default,v=t?.groups.find(e=>e.id===_?.provider)?.models.find(e=>e.id===_?.model);(0,y.useEffect)(()=>{let t=new AbortController;return u(``),Promise.all([Promise.resolve().then(()=>no(e)),un(`model`,void 0,t.signal)]).then(([e,r])=>{if(!t.signal.aborted){if(!e.ok)throw Error(e.error.message);n(e.value),o(r.selected??void 0)}}).catch(e=>{t.signal.aborted||u(ea(e))}),()=>t.abort()},[e,h]);let b=async()=>{if(s&&!p){m(!0),f(``),u(``);try{let e=await un(`model`,s);if(!e.selected)throw Error(`宿主尚未确认模型选择。`);o(e.selected),c(void 0),f(`已更新主会话模型。`)}catch(e){u(ea(e))}finally{m(!1)}}};return/* @__PURE__ */ (0,i.jsxs)(`form`,{className:`jingshen-model-form`,onSubmit:e=>{e.preventDefault(),b()},children:[l&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:l}),d&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:d}),a(_)&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:`精神不支持 Claude 模型。请在模型设置中选择其他模型。`}),t?t.groups.length===0?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:`当前没有可用模型。请先在 Harness 的模型或账户设置中配置。`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>g(e=>e+1),children:`重新读取模型`})]}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`模型`,/* @__PURE__ */ (0,i.jsxs)(`select`,{"aria-label":`模型`,value:_?ro(_.provider,_.model):``,disabled:p,onChange:e=>{let[t,n]=JSON.parse(e.target.value);c({provider:t,model:n}),f(``)},children:[_&&!v&&/* @__PURE__ */ (0,i.jsxs)(`option`,{value:ro(_.provider,_.model),disabled:!0,children:[_.model,`（当前不可用）`]}),t.groups.map(e=>/* @__PURE__ */ (0,i.jsx)(`optgroup`,{label:e.name,children:e.models.map(t=>/* @__PURE__ */ (0,i.jsxs)(`option`,{value:ro(e.id,t.id),disabled:a({provider:e.id,model:t.id}),children:[t.name,a({provider:e.id,model:t.id})?`（精神不支持）`:``]},t.id))},e.id))]})]}),_&&!!v?.reasoning?.efforts.length&&/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`推理等级`,/* @__PURE__ */ (0,i.jsxs)(`select`,{"aria-label":`推理等级`,value:_.reasoningEffort??``,disabled:p,onChange:e=>{c({provider:_.provider,model:_.model,...e.target.value?{reasoningEffort:e.target.value}:{}}),f(``)},children:[/* @__PURE__ */ (0,i.jsx)(`option`,{value:``,children:`模型默认`}),v.reasoning.efforts.map(e=>/* @__PURE__ */ (0,i.jsx)(`option`,{value:e.id,children:e.name},e.id))]})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,disabled:p||!s||!v||a(_),children:p?`正在应用…`:`应用模型`})]}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[!l&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:`正在读取 Harness 的模型目录…`}),l&&/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>g(e=>e+1),children:`重新读取模型`})]})]})}let ao=`dsh-jingshen.private-main`,oo=`dsh-jingshen.main-session`;function so(){try{return sessionStorage.getItem(oo)??void 0}catch{}}function co({ctx:e,useWorkspaces:t}){let[n,r]=(0,y.useState)(so),a=e.layout.panelInfo,o=(0,y.useCallback)(e=>a.subscribe(e),[a]),s=(0,y.useCallback)(()=>a.getSnapshot().activePanelId===`plugins`,[a]),c=(0,y.useSyncExternalStore)(o,s,s);(0,y.useEffect)(()=>{if(!n)return;let t=e.inject([`uiConversation`],e=>{let t=e.get(`uiConversation`);e.effect(()=>ni(t,n))});return()=>{t.dispose()}},[e,n]);let l=e.get?.(`remote:credentials`),u=async e=>{if(!(await l?.set(`BREEZE_API_KEY`,e))?.ok)throw Error(`Harness 未保存 Breeze 密钥`)},d=(0,y.useCallback)(e=>{try{sessionStorage.setItem(oo,e)}catch{}r(e)},[]),[f,p]=(0,y.useState)(0),m=t(e=>e.items),h=(0,y.useCallback)(t=>e.sessions.list.subscribe(t),[e]),g=(0,y.useCallback)(()=>e.sessions.list.getSnapshot().ids.some(e=>e!==n&&!m.some(t=>t.sessionIds.includes(e))),[e,n,m]),v=(0,y.useSyncExternalStore)(h,g,g),b=m.filter(e=>e.sessionIds.length===1&&e.sessionIds[0]===n);(0,y.useLayoutEffect)(()=>{if(!n)return;let t=e.sessions.retainInfo(n),r=!1,i=!1,o=()=>{if(i=!1,r)return;let n=a.getSnapshot().activePanelId,o=!!t.getSnapshot().retainedBy.mainView;o&&n===null?(e.layout.selectPanel(ao),p(e=>e+1)):!o&&n===ao&&e.layout.selectPanel(null)},s=()=>{i||(i=!0,queueMicrotask(o))},c=t.subscribe(s),l=a.subscribe(s);return s(),()=>{r=!0,c(),l()}},[e,n,a]);let x=async t=>{let n=t;e.sessions.list.getSnapshot().phase===`ready`&&e.sessions.list.getSnapshot().byId[n]||await e.sessions.refresh();let r=e.sessions.list.getSnapshot();if(r.phase!==`ready`)throw Error(`会话列表尚未就绪，请稍后重试。`);if(!r.byId[n])throw Error(`未在 Harness 中找到这个会话，请刷新后重试。`);e.uiWorkspace.openSession(n)},S=n&&[`[data-row-key="${CSS.escape(`session:${n}`)}"]`,...v?[]:[`[data-row-key="workspace:"]`],...b.map(e=>`[data-row-key="${CSS.escape(`workspace:${e.workspaceId}`)}"]`),`[data-phase]:has(> [data-conversation-session="${CSS.escape(n)}"])`].join(`,`);return/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[S&&/* @__PURE__ */ (0,i.jsx)(`style`,{children:`${S}{display:none!important}`}),/* @__PURE__ */ (0,i.jsx)(ur,{hideLauncher:c,renderManagement:e=>/* @__PURE__ */ (0,i.jsx)(to,{embedded:!0,openSession:e}),renderModels:()=>/* @__PURE__ */ (0,i.jsx)(io,{ctx:e}),saveBreezeKey:l?.set?u:void 0,renderNativeInteractions:(t,n)=>/* @__PURE__ */ (0,i.jsx)(_,{ctx:e,sessionId:t,onPendingChange:n}),openSource:x,onMainId:d,openSignal:f})]})}return n.Panel=to,n.apply=function(e){e.slots.inject(`main`,()=>e.slots.register({name:`main`,key:ao},()=>null)),e.slots.inject(`shell.overlay`,()=>e.slots.register({name:`shell.overlay`,id:`dsh-jingshen`},t=>/* @__PURE__ */ (0,i.jsx)(co,{...t,ctx:e})))},n.inject=[`slots`,`sessions`,`layout`,`uiWorkspace`,`uiSession`,`uiSession:sessionStatus`,`remote`,`remote:session`,`remote:models`],t.exports}});