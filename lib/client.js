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
`;function u(e){return e?.kind===`approval`&&typeof e.answer==`function`}function d(e){return(e?.kind===`question`||e?.kind===`plan-review`)&&typeof e.answer==`function`}let f=()=>()=>{},p=e=>e instanceof Error?e.message:String(e);function m(){let e=(0,y.useRef)(!1),[t,n]=(0,y.useState)(!1),[r,i]=(0,y.useState)(``);return{pending:t,error:r,run:async t=>{if(!e.current){e.current=!0,n(!0),i(``);try{await t()}catch(t){i(p(t)),e.current=!1,n(!1)}}}}}function h({approval:e}){let{pending:t,error:n,run:r}=m(),a=e.displayReason?.[`zh-CN`]??e.displayReason?.zh??e.reason??e.displayReason?.en;return/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`jingshen-native-interaction`,"data-native-interaction":`approval`,"aria-label":`敏感操作审批`,children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`敏感操作审批`}),/* @__PURE__ */ (0,i.jsx)(`code`,{children:e.toolName}),a&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:a}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-native-actions`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:t||!e.answerable,onClick:()=>void r(async()=>{e.answerable&&await e.answer(`rejected`)}),children:`拒绝`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:t||!e.answerable,onClick:()=>void r(async()=>{e.answerable&&await e.answer(`allowed-once`)}),children:`允许一次`})]}),n&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:n})]})}function g({card:e}){let t=(0,y.useSyncExternalStore)(e.subscribe,e.getSnapshot,e.getSnapshot),{pending:n,error:r,run:a}=m(),[o,s]=(0,y.useState)({}),[c,l]=(0,y.useState)({}),u=e.questions.map(({id:e})=>({id:e,selected:o[e]??[],...c[e]?.trim()?{custom:c[e].trim()}:{}})),d=!t.closed&&t.channel!==`none`&&!n&&u.every(e=>e.selected.length||e.custom);return/* @__PURE__ */ (0,i.jsxs)(`form`,{className:`jingshen-native-interaction`,"data-native-interaction":`question`,"aria-label":`精神正在询问`,onSubmit:t=>{t.preventDefault(),d&&a(()=>e.answer({answers:u}))},onFocus:()=>e.holdFocus(),onBlur:t=>{t.currentTarget.contains(t.relatedTarget)||e.releaseFocus()},children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:e.kind===`plan-review`?`请核对方案`:`精神正在询问`}),e.questions.map(r=>/* @__PURE__ */ (0,i.jsxs)(`fieldset`,{disabled:n||t.closed,children:[/* @__PURE__ */ (0,i.jsxs)(`legend`,{children:[r.header?`${r.header} · `:``,r.question]}),r.detail&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:r.detail}),r.options?.map(t=>/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:r.multiSelect?`checkbox`:`radio`,name:r.id,checked:o[r.id]?.includes(t.label)??!1,onChange:n=>{e.engage();let i=n.target.checked;s(e=>({...e,[r.id]:r.multiSelect?i?[...e[r.id]??[],t.label]:(e[r.id]??[]).filter(e=>e!==t.label):[t.label]})),r.multiSelect||l(e=>({...e,[r.id]:``}))}}),t.label,t.description&&/* @__PURE__ */ (0,i.jsx)(`small`,{children:t.description})]},t.label)),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[r.options?.length?`其他回答`:`回答`,/* @__PURE__ */ (0,i.jsx)(`input`,{type:`text`,maxLength:8e3,value:c[r.id]??``,onChange:t=>{e.engage(),l(e=>({...e,[r.id]:t.target.value})),r.multiSelect||s(e=>({...e,[r.id]:[]}))}})]})]},r.id)),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-native-actions`,children:/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,disabled:!d,children:`发送回答`})}),r&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:r})]})}function _({ctx:e,sessionId:t,onPendingChange:n}){let r=e,a=r.uiSession?.sessionStatus,o=(0,y.useCallback)(e=>a?.subscribe(e)??f(),[a]),s=(0,y.useCallback)(()=>a?.getSnapshot().get(t)?.pendingInteraction,[a,t]),c=(0,y.useSyncExternalStore)(o,s,s);(0,y.useEffect)(()=>{if(!a)return;let e=new AbortController,n,i=!1,o=()=>{if(!(e.signal.aborted||i||n||!r.sessions.list.getSnapshot().byId[t])){i=!0;try{let i=r.sessions.retain(t,{signal:e.signal,source:`personalSpiritInteractions`});n=i,i.ready.catch(()=>{i.release(),n===i&&(n=void 0)})}catch{}finally{i=!1}}},s=r.sessions.list.subscribe(o);return o(),n||r.sessions.refresh().then(o).catch(()=>{}),()=>{e.abort(),s(),n?.release()}},[r,a,t]);let p=c?.sessionId===t&&u(c)?c:void 0,m=c?.sessionId===t&&d(c)?c:void 0,_=p||m?1:0;return(0,y.useEffect)(()=>{n?.(_)},[_,n]),(0,y.useEffect)(()=>()=>n?.(0),[n]),p?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`style`,{children:l}),/* @__PURE__ */ (0,i.jsx)(h,{approval:p},p.key)]}):m?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`style`,{children:l}),/* @__PURE__ */ (0,i.jsx)(g,{card:m},m.key)]}):null}let v={smile:[`微笑`,1700],wave:[`挥手`,2060],thoughtful:[`若有所思`,2040],excited:[`欢呼`,1740],sad:[`难过`,2080],neutral:[`收起表情`,0],nod:[`点头`,1580],shake:[`摇头`,1620],bow:[`鞠躬`,2080],wink:[`眨眼`,1480],laugh:[`开怀大笑`,1760],shy:[`害羞`,2100],heart:[`送出爱心`,2060],surprised:[`惊讶`,1650]},r={frame:0,open:!0,face:[274,195],mouth:[277,225]},b={frame:2,face:[239,186],mouth:[241,218]},x={frame:3,face:[277,205],mouth:[280,228]},S={frame:4,face:[255,184],mouth:[255,213]},C={frame:5,face:[235,200],mouth:[234,226]},w={wave:{...b,open:!0},smile:b,nod:r,shake:r,thoughtful:{...C,open:!0},sad:x,wink:{...b,open:!0},laugh:b,excited:{...S,open:!0},surprised:S,bow:C,shy:C,heart:{...C,open:!0}};function T({kind:e,speaking:t}){let n=(0,y.useId)().replaceAll(`:`,``),r=e=>`url(#${n}-${e})`,a=w[e],[s,c]=a.face,l={"--fish-x":s/5.12+`%`,"--fish-y":c/5.12+`%`,"--fish-center":(250-s)/5.12+`% 0%`},u=(e=!!a.open)=>/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`512`,height:`512`,overflow:`hidden`,children:/* @__PURE__ */ (0,i.jsx)(`image`,{width:`1536`,height:`1024`,x:-512*(a.frame%3),y:-512*Math.floor(a.frame/3),href:o(`/personal-spirit/assets/fish/${e?`social`:`social-rest`}.png`)})}),d=e===`nod`||e===`shake`,f=d||e===`wink`||e===`wave`||e===`thoughtful`||e===`heart`,p=[`smile`,`wink`,`excited`,`laugh`].includes(e),m=a.frame!==0&&(t||e===`laugh`)?/* @__PURE__ */ (0,i.jsx)(`g`,{clipPath:r(`mouth`),className:t?`spirit-fish-social-speech`:void 0,children:u(!a.open)}):null,h=f?/* @__PURE__ */ (0,i.jsx)(`g`,{className:`spirit-fish-lids`,clipPath:r(`eyes`),children:u(!1)}):null;return/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-social`,children:/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-framing`,style:l,children:/* @__PURE__ */ (0,i.jsxs)(`svg`,{className:`spirit-fish-motion`,viewBox:`0 0 512 512`,fill:`none`,focusable:`false`,children:[/* @__PURE__ */ (0,i.jsxs)(`defs`,{children:[/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-mouth`,children:/* @__PURE__ */ (0,i.jsx)(`ellipse`,{cx:a.mouth[0],cy:a.mouth[1],rx:`24`,ry:`14`})}),f&&/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-eyes`,children:e===`wink`?/* @__PURE__ */ (0,i.jsx)(`ellipse`,{cx:`203`,cy:`196`,rx:`29`,ry:`23`}):/* @__PURE__ */ (0,i.jsx)(`ellipse`,{cx:s,cy:c,rx:`67`,ry:e===`wave`?22:24})}),d&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-head`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M72 0H454V222H368Q356 246 324 230Q280 259 222 232Q202 244 179 222H72Z`})}),/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-body`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M72 217H179Q202 238 223 227Q280 254 323 225Q356 240 368 217H500V512H72Z`})})]}),e===`wave`&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`clipPath`,{id:n+`-palm`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M153 261L143 252Q127 245 132 240L139 240Q128 230 139 231Q132 216 145 226Q149 211 161 232L168 225Q178 222 173 245L172 253Q164 265 153 261Z`})}),/* @__PURE__ */ (0,i.jsxs)(`linearGradient`,{id:n+`-lock`,x1:`.1`,x2:`1`,y1:`1`,y2:`0`,children:[/* @__PURE__ */ (0,i.jsx)(`stop`,{stopColor:`#4666a6`}),/* @__PURE__ */ (0,i.jsx)(`stop`,{offset:`.45`,stopColor:`#2d3f77`}),/* @__PURE__ */ (0,i.jsx)(`stop`,{offset:`.84`,stopColor:`#213560`})]})]})]}),/* @__PURE__ */ (0,i.jsxs)(`g`,{className:`spirit-fish-pose`,children:[d?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`g`,{clipPath:r(`body`),children:u()}),/* @__PURE__ */ (0,i.jsxs)(`g`,{className:`spirit-fish-head`,children:[/* @__PURE__ */ (0,i.jsx)(`g`,{clipPath:r(`head`),children:u()}),h]})]}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[u(),h,m]}),e===`wave`&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`path`,{fill:r(`lock`),d:`M123 249Q132 238 136 223Q149 224 152 215Q160 224 171 225Q179 245 171 252Q163 261 151 261Q147 256 142 251Q131 256 123 259Q130 252 132 247Z`}),/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M125 248Q145 237 151 224M129 255Q155 243 160 229M147 255Q169 245 170 231`,stroke:`#5e80b9`,strokeWidth:`1.6`,opacity:`.38`}),/* @__PURE__ */ (0,i.jsx)(`g`,{className:`spirit-fish-palm`,children:/* @__PURE__ */ (0,i.jsx)(`g`,{clipPath:r(`palm`),children:u()})}),/* @__PURE__ */ (0,i.jsx)(`g`,{className:`spirit-fish-swish`,stroke:`#6289c4`,strokeWidth:`5`,strokeLinecap:`round`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M112 238Q103 222 108 206M98 226Q94 219 96 211`})})]}),e===`shy`&&/* @__PURE__ */ (0,i.jsx)(`g`,{className:`spirit-fish-blush`,stroke:`#de7980`,strokeWidth:`3`,strokeLinecap:`round`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M178 224l5-7m2 9 5-7m69-6 5-7m2 9 5-7`})}),e===`sad`&&/* @__PURE__ */ (0,i.jsx)(`path`,{className:`spirit-fish-tear`,fill:`#98c9ee`,stroke:`#4f82b6`,strokeWidth:`1.5`,d:`M231 214C227 224 221 229 226 233Q231 237 236 232C240 227 234 221 231 214Z`})]}),e===`heart`&&/* @__PURE__ */ (0,i.jsxs)(`g`,{className:`spirit-fish-heart`,children:[/* @__PURE__ */ (0,i.jsx)(`path`,{fill:`#fb899f`,stroke:`#9e476c`,strokeWidth:`3`,d:`M214 242C198 225 170 208 178 189C184 173 206 177 214 192C221 177 242 171 250 188C260 208 230 228 214 242Z`}),/* @__PURE__ */ (0,i.jsx)(`path`,{stroke:`#fff1ef`,strokeLinecap:`round`,strokeWidth:`5`,d:`M186 196q1-8 8-9`})]}),p&&/* @__PURE__ */ (0,i.jsxs)(`g`,{fill:`#ffde8d`,stroke:`#90604c`,strokeWidth:`2`,children:[/* @__PURE__ */ (0,i.jsx)(`path`,{className:`spirit-fish-star`,d:`M112 124Q115 145 131 147Q116 150 112 171Q109 151 93 147Q108 144 112 124Z`}),/* @__PURE__ */ (0,i.jsx)(`path`,{className:`spirit-fish-star`,d:`M408 218Q411 234 423 236Q411 239 408 254Q406 239 393 236Q406 233 408 218Z`})]}),e===`surprised`&&/* @__PURE__ */ (0,i.jsx)(`path`,{className:`spirit-fish-swish`,stroke:`#7274a9`,strokeWidth:`7`,strokeLinecap:`round`,d:`M124 143l-22-21m42-1-9-25m-23 68-25-7`})]})})})}let E={working:{sheet:`activity`,frame:0,center:[-6.25,1.85],mouth:[50.8,50.6],portrait:[50.8,45],hair:[80,62],tail:[89,70],alternate:{frame:1,align:[5.7,0],cadence:`typing`}},video:{sheet:`activity`,frame:2,center:[-.4,1.7],mouth:[44.7,51],portrait:[44.8,46.2],hair:[75,64],tail:[83,70],alternate:{frame:3,align:[-3.5,-.2],cadence:`scrolling`}},observing:{sheet:`activity`,frame:5,center:[2.7,.6],mouth:[38.4,43],portrait:[38.2,38],hair:[66,57],tail:[78,69]},sleep:{sheet:`activity`,frame:4,center:[5.3,-6.3],mouth:[46,64],portrait:[48,60],hair:[24,70],tail:[80,72]}},D={sheet:`social`,frame:0,center:[-7,.7],mouth:[54,44],portrait:[54,38],hair:[77,59],tail:[87,70],ear:[84,37],alternate:{sheet:`social-rest`,frame:0,align:[0,0],cadence:`blink`}},O={sheet:`social-rest`,frame:1,center:[-2.8,.8],mouth:[46,43.2],portrait:[46,37],hair:[74,59],tail:[80,70],ear:[78,37]},k={smile:{...O,frame:2,center:[0,.7],mouth:[47.1,42.6],portrait:[47,36],ear:[76,34]},sad:{...O,frame:3,center:[-8.4,1.1],mouth:[54.7,44.5],portrait:[54,40],ear:[83,34],tail:[87,71]},surprise:{...O,frame:4,center:[-1.9,1.1],mouth:[49.8,41.4],portrait:[50,36],ear:[79,35]},warm:{...O,frame:5,center:[-2.1,1.1],mouth:[45.7,44.1],portrait:[46,39],ear:[76,34]}},A={thinking:{...k.warm,alternate:{sheet:`social`,frame:5,align:[0,0],cadence:`ponder`}},resting:{...D,sheet:`social-rest`,alternate:void 0},paused:{...D,alternate:void 0},stopped:{...D,sheet:`social-rest`,alternate:void 0}};function j({sheet:e,frame:t}){return{backgroundImage:`url("${o(`/personal-spirit/assets/fish/`+e+`.png`)}")`,backgroundSize:`300% 200%`,backgroundPosition:`${t%3*50}% ${100*Math.floor(t/3)}%`}}function M([e,t]){return{"--fish-x":`${e}%`,"--fish-y":`${t}%`}}function N({activity:e,speaking:t=!1,onCall:n=!1,listening:r,mood:a,action:o,variant:s,className:c,style:l}){let u=e===`working`||e===`video`?e:n?`call`:e===`sleep`&&t?`idle`:e,d=u===`sleep`?void 0:a??void 0,f=d&&k[d],p=u===`idle`||u===`call`,m=p?f||(t||n?O:D):u===`thinking`||u===`resting`||u===`paused`||u===`stopped`?A[u]:E[u],h=p&&t?{sheet:`social`,frame:m.frame,align:[0,0],cadence:`speech`}:m.alternate,g=j(m),_=o&&o.kind!==`neutral`&&e!==`paused`&&e!==`stopped`?o.kind:void 0,y=_?{...l,"--fish-duration":v[_][1]+`ms`}:l;return/* @__PURE__ */ (0,i.jsx)(`span`,{"aria-hidden":`true`,className:c?`spirit-fish ${c}`:`spirit-fish`,style:y,"data-activity":e,"data-scene":u,"data-speaking":t||void 0,"data-on-call":n||void 0,"data-listening":n&&r||void 0,"data-social":_,"data-action-id":_&&o?.id,"data-mood":d,"data-variant":s,"data-cadence":h?.cadence,children:/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-stage`,style:{...M(m.portrait),"--fish-center":`${m.center[0]}% ${m.center[1]}%`},children:[/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-framing`,children:/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-rhythm`,children:/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-attitude`,children:[/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-original`,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-art`,style:g}),m.hair&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-part spirit-fish-hair`,style:{...g,...M(m.hair)}}),m.tail&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-part spirit-fish-tail`,style:{...g,...M(m.tail)}}),u===`working`&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-part spirit-fish-keystroke`,style:g})]}),h&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-alt`,style:{...j({sheet:h.sheet??m.sheet,frame:h.frame}),...M(m.mouth),translate:`${h.align[0]}% ${h.align[1]}%`}}),t&&h?.cadence!==`speech`&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-fish-mouth`,style:M(m.mouth)}),u===`call`&&m.ear&&/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-earwave`,style:M(m.ear),children:[/* @__PURE__ */ (0,i.jsx)(`i`,{}),/* @__PURE__ */ (0,i.jsx)(`i`,{})]}),d&&/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-fish-accent`,style:M(m.portrait),children:[/* @__PURE__ */ (0,i.jsx)(`i`,{}),/* @__PURE__ */ (0,i.jsx)(`i`,{})]})]},d??`plain`)})}),_&&/* @__PURE__ */ (0,i.jsx)(T,{kind:_,speaking:t},o?.id)]})})}let P=[[`call`,`.jingshen-call-orbit`],[`launcher`,`.jingshen-launcher`],[`portrait`,`.jingshen-header-avatar`]];function F(e){if(!document.hidden)for(let[t,n]of P){let r=e.querySelector(n),i=r?.querySelector(`.spirit-fish[data-social]`);if(!r||!i||i.checkVisibility?.({opacityProperty:!0,visibilityProperty:!0})===!1)continue;if(typeof i.checkVisibility!=`function`){let e=getComputedStyle(r);if(e.visibility!==`visible`||e.opacity===`0`)continue}let a=i.getBoundingClientRect();if(!a.width||!a.height)continue;let o=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);if(o&&r.contains(o))return t}}let I;function L(){return I??=Promise.all([`social`,`social-rest`].map(e=>{let t=new Image;return t.src=o(`/personal-spirit/assets/fish/`+e+`.png`),t.decode()})).then(()=>{}).catch(e=>{throw I=void 0,e})}function R(e,t,n){let r=v[t.kind][1],i=matchMedia(`(prefers-reduced-motion: reduce)`),a=0,o=0,s=0,c=t=>{let l=F(e);if(l){let a=e.getAnimations({subtree:!0}).filter(e=>e instanceof CSSAnimation&&e.animationName.startsWith(`spirit-social-`));if(i.matches||a.length){s&&(o+=Math.min(80,t-s)),s=t;for(let e of a)e.currentTime=Math.min(r,o);if(o>=r){n({surface:l,mode:i.matches?`still`:`motion`,visibleMs:Math.floor(o)});return}}}else s=0;a=requestAnimationFrame(c)};return a=requestAnimationFrame(c),()=>cancelAnimationFrame(a)}function z(e){try{let t=JSON.parse(sessionStorage.getItem(e)??`[]`);if(Array.isArray(t))return t.filter(e=>typeof e==`string`).slice(-24)}catch{}return[]}function ee(e,t,n,r,i){let a=n?.revision,o=t&&a!==void 0?JSON.stringify([t,a]):void 0,[s,c]=(0,y.useState)(),l=(0,y.useRef)(void 0),u=(0,y.useRef)(void 0);(0,y.useEffect)(()=>{if(!o)return;let e=`dsh-jingshen-played:`+t,n=z(e),s=new AbortController,d,f=0,p=0,m=-1,h=[],g=!1,_=/* @__PURE__ */ new Map,y=(e,t)=>{_.delete(e),r(`expressions`,{revision:a,id:e,...t},s.signal).catch(()=>{s.signal.aborted||_.set(e,t)})},b=()=>{let e=h[0];!e||document.hidden||g?c(void 0):L().then(()=>{s.signal.aborted||e!==h[0]||document.hidden||g||c(t=>t?.event.id===e.id&&t.scope===o?t:{scope:o,event:e})}).catch(()=>{!s.signal.aborted&&e===h[0]&&(window.clearTimeout(p),p=window.setTimeout(b,1500))})},x=e=>{if(e.mainId!==t||e.revision!==a||e.cursor<m||g)return;m=e.cursor;let r=e.events.findLastIndex(e=>e.kind===`neutral`);h=e.events.slice(r+1).filter(e=>Object.hasOwn(v,e.kind)&&!n.includes(e.id));for(let[t,n]of _)e.events.some(e=>e.id===t&&!e.playback)?y(t,n):_.delete(t);b()};l.current=x,u.current=(t,r)=>{if(t.id===h[0]?.id){n.push(t.id),n.length>24&&n.shift();try{sessionStorage.setItem(e,JSON.stringify(n))}catch{}h.shift(),b(),y(t.id,r)}};let S=async e=>{let n=m<0||g?``:`&after=`+m;try{let o=await r(`expressions?revision=${a}${n}`,void 0,e);if(e.aborted)return;if(o.mainId!==t||o.revision!==a)throw Object.assign(/* @__PURE__ */ Error(`主会话或控制状态已改变`),{status:409});if(!Number.isSafeInteger(o.cursor)||!Array.isArray(o.events))throw Error(`表情事件格式无法读取`);g=!1,m>=0&&o.cursor>m&&i(),x(o),f=window.setTimeout(()=>void S(e),0)}catch(t){if(e.aborted)return;[401,403,409].includes(t.status)&&(g=!0,c(void 0),i()),f=window.setTimeout(()=>void S(e),1500)}},C=()=>{d?.abort(),window.clearTimeout(f),document.hidden?(g=!0,c(void 0)):(d=new AbortController,S(d.signal))};return C(),document.addEventListener(`visibilitychange`,C),window.addEventListener(`online`,C),()=>{l.current=u.current=void 0,d?.abort(),s.abort(),window.clearTimeout(f),window.clearTimeout(p),document.removeEventListener(`visibilitychange`,C),window.removeEventListener(`online`,C),c(void 0)}},[t,o,a,r,i]),(0,y.useEffect)(()=>{n&&l.current?.(n)},[n]);let d=o&&o===s?.scope?s.event:void 0;return(0,y.useEffect)(()=>{if(d&&e.current)return R(e.current,d,e=>u.current?.(d,e))},[e,d]),d}let B={phone:`M7 3H4a1 1 0 0 0-1 1v1c0 8.84 7.16 16 16 16h1a1 1 0 0 0 1-1v-3a1 1 0 0 0-.76-.97l-4-1a1 1 0 0 0-1.03.34l-1.63 2.04a13.04 13.04 0 0 1-6.99-6.99l2.04-1.63a1 1 0 0 0 .34-1.03l-1-4A1 1 0 0 0 7 3Z`,hangup:`M2.6 14.6a1.5 1.5 0 0 1 0-2.1 13 13 0 0 1 18.8 0 1.5 1.5 0 0 1 0 2.1l-1.8 1.8a1.2 1.2 0 0 1-1.6.1l-2.6-1.9a1.2 1.2 0 0 1-.5-1v-1.4a9 9 0 0 0-5.8 0v1.4a1.2 1.2 0 0 1-.5 1l-2.6 1.9a1.2 1.2 0 0 1-1.6-.1Z`,camera:`M5.5 5.5h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3ZM15.5 10l4.6-2.8a1 1 0 0 1 1.4.9v7.8a1 1 0 0 1-1.4.9L15.5 14`,cameraOff:`M3 3l18 18M9.5 5.5h3a3 3 0 0 1 3 3v2L20 7.6a1 1 0 0 1 1.5.9v7m-7.4 2.55a3 3 0 0 1-1.6.45h-7a3 3 0 0 1-3-3v-7c0-.8.3-1.5.8-2`,screen:`M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 20.5h8m-4-3.5v3m-3-10 3-3 3 3m-3-3v6.5`,screenOff:`M3 3l18 18M9 4h10a2 2 0 0 1 2 2v9m-4 2H5a2 2 0 0 1-2-2V8m5 12.5h8m-4-3.5v3`,flip:`M3.5 10a8.7 8.7 0 0 1 15.2-3.5L21 9m0-5v5h-5M20.5 14a8.7 8.7 0 0 1-15.2 3.5L3 15m0 5v-5h5M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z`,film:`M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM10 9l5 3-5 3Z`,back:`m14 6-6 6 6 6`,next:`m10 6 6 6-6 6`,close:`m6 6 12 12M6 18 18 6`,mic:`M9 10V6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0v-1ZM5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6`,muted:`m3 3 18 18M9 9v2a3 3 0 0 0 4.5 2.6M9.8 4a3 3 0 0 1 5.2 2v4m-10 1a7 7 0 0 0 11 5.7m2.5-3.1c.3-.8.5-1.7.5-2.6M12 18v3m-3 0h6`,stop:`M7 7h10v10H7z`};function V({name:e}){return/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`20`,height:`20`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.7`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:B[e]})})}function H(e){let t=e.facingMode;if(t===`user`||t===`environment`)return t}function U(e){for(let t of e?.getTracks()??[])t.readyState!==`ended`&&t.stop()}let te={width:{ideal:1280},height:{ideal:720}};function ne(){return navigator.mediaDevices.getUserMedia({audio:!1,video:{...te,facingMode:{ideal:`user`}}})}async function re(e,t){let n=navigator.mediaDevices,r=H(e),i=r===`environment`?`user`:`environment`,a;if(!r&&e.deviceId&&n.enumerateDevices){let t=(await n.enumerateDevices().catch(()=>[])).filter(e=>e.kind===`videoinput`&&e.deviceId),r=t.findIndex(t=>t.deviceId===e.deviceId);t.length>1&&r>=0&&(a=t[(r+1)%t.length]?.deviceId)}t.throwIfAborted();let o=a?{deviceId:{exact:a}}:{facingMode:{exact:i}},s=await n.getUserMedia({audio:!1,video:{...te,...o}});try{t.throwIfAborted();let n=s.getVideoTracks()[0];if(!n||n.readyState!==`live`)throw Error(`新镜头未能提供画面。`);let o=n.getSettings(),c=!!e.deviceId&&e.deviceId===o.deviceId,l=!!e.deviceId&&!!o.deviceId&&!c,u=!!r&&H(o)===i;if(c||!(l||u)||(a?o.deviceId!==a:o.facingMode&&o.facingMode!==i))throw Error(`浏览器未能确认切换到另一镜头。`);return s}catch(e){throw U(s),e}}function ie(e,t){let n=t?`屏幕共享`:`摄像头`;if(e instanceof DOMException)switch(e.name){case`NotAllowedError`:case`SecurityError`:return t?`未获得屏幕共享权限，或已取消选择。`:`未获得摄像头权限，请检查浏览器和系统设置。`;case`NotSupportedError`:return`此浏览器不支持`+n+`。`;case`InvalidStateError`:return`请回到当前窗口，重新点按以授权。`;case`NotFoundError`:case`OverconstrainedError`:return t?`没有可共享的画面。`:`没有找到可用的镜头。`;case`NotReadableError`:case`AbortError`:return n+`暂时不可用，可能正被其他应用占用。`;default:return n+`无法启动，请检查权限后重试。`}return e instanceof Error?e.message:n+`无法启动。`}let ae=`dsh-jingshen/video-tab/v1`,oe=/^spirit-video-[0-9a-f-]{36}$/;async function se(e,t){let n=e,r=n.getCaptureHandle?.()?.handle;if(!r||!oe.test(r)||t.aborted)return;let i=async i=>{if(t.throwIfAborted(),e.readyState===`ended`||n.getCaptureHandle?.()?.handle!==r)throw Error(`视频标签页的共享已结束。`);let a=crypto.randomUUID();return new Promise((o,s)=>{let c=()=>{window.clearTimeout(f),window.removeEventListener(`message`,d),t.removeEventListener(`abort`,l),e.removeEventListener(`ended`,l),e.removeEventListener(`capturehandlechange`,u)},l=()=>{c(),s(/* @__PURE__ */ Error(`视频标签页的授权已结束。`))},u=()=>{n.getCaptureHandle?.()?.handle!==r&&l()},d=e=>{if(e.source!==window||e.origin!==location.origin||e.data?.channel!==ae||e.data.kind!==`reply`||e.data.id!==a)return;c();let t=e.data.result;n.getCaptureHandle?.()?.handle!==r||!t||typeof t.playing!=`boolean`||typeof t.time!=`number`||!Number.isFinite(t.time)||t.time<0?s(/* @__PURE__ */ Error(`视频标签页无法执行此操作，请检查标签页授权和播放器。`)):o({time:t.time,playing:t.playing})},f=window.setTimeout(()=>{c(),s(/* @__PURE__ */ Error(`视频标签页控制已超时。`))},1500);window.addEventListener(`message`,d),t.addEventListener(`abort`,l,{once:!0}),e.addEventListener(`ended`,l,{once:!0}),e.addEventListener(`capturehandlechange`,u),window.postMessage({channel:ae,kind:`command`,id:a,action:i,handle:r},location.origin)})};try{return await i(`status`),{control:i}}catch{}}let ce=/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$/i;function le(e){let t=e.trim().toLowerCase();if(t.length>253||!ce.test(t)||t.split(`.`).some(e=>e.length>63))throw Error(`请输入一个 HTTPS 视频域名，不含地址路径或端口。`);return t}function ue(e,t){let n=/^https:\/\/([^/?#]+)(?:[/?]|$)/i.exec(e)?.[1];if(!n||n.toLowerCase()!==t||e.includes(`#`)||/[\\\s]/.test(e))throw Error(`视频地址必须位于本人授权的 HTTPS 域名，不含登录信息、端口或片段。`);let r=new URL(e);if(r.protocol!==`https:`||r.hostname!==t||r.username||r.password||r.port)throw Error(`视频地址超出本人授权的来源。`);return r.href}let W=e=>e===`video`||e===`video-library`;async function G(e,t,n={}){let r=await s(`/personal-spirit/api/vision`+e,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify(t),keepalive:n.keepalive,signal:n.signal?AbortSignal.any([n.signal,AbortSignal.timeout(7e3)]):AbortSignal.timeout(7e3)}),i=await r.json();if(!r.ok)throw Error(i.error??`视觉连接失败。`);return i}function de(e){let t=new URL(e.trim());if(t.protocol!==`https:`||t.username||t.password||!t.hostname)throw Error(`请输入不包含登录信息的 HTTPS 直链视频。`);return t.href}async function K(e,t){let n=await fetch(e,{credentials:`omit`,redirect:`error`,referrerPolicy:`no-referrer`,signal:AbortSignal.any([t,AbortSignal.timeout(15e3)])}),r=n.headers.get(`content-type`)?.split(`;`,1)[0];if(!n.ok||!n.body||!r?.startsWith(`video/`))throw await n.body?.cancel(),Error(`无法取得可直接播放的 HTTPS 视频。`);if(Number(n.headers.get(`content-length`))>26214400)throw await n.body.cancel(),Error(`所选视频超过 25 MiB。`);let i=n.body.getReader(),a=[],o=0;try{for(;;){let e=await i.read();if(e.done)break;if((o+=e.value.byteLength)>26214400)throw Error(`所选视频超过 25 MiB。`);a.push(e.value)}return new Blob(a,{type:r})}catch(e){throw await i.cancel().catch(()=>{}),e}finally{i.releaseLock()}}function q(e,t){e.download?.abort(),e.download=void 0,t.pause(),t.removeAttribute(`src`),t.load(),e.downloadedUrl&&URL.revokeObjectURL(e.downloadedUrl),e.downloadedUrl=void 0}function et(e,t,n=document.createElement(`canvas`)){let r=Math.min(1,t/Math.max(e.videoWidth,e.videoHeight));n.width=Math.max(1,Math.round(e.videoWidth*r)),n.height=Math.max(1,Math.round(e.videoHeight*r));let i=n.getContext(`2d`);if(!i)throw Error(`浏览器无法读取这帧画面。`);return i.drawImage(e,0,0,n.width,n.height),n}function tt(e){let t=e.toDataURL(`image/jpeg`,.77);if(!t.startsWith(`data:image/jpeg;base64,`)||t.length===23)throw Error(`浏览器无法编码当前画面。`);return t.slice(23)}function nt(e,t,n=3e3){if(e.switching||e.controller.signal.aborted||t.paused||t.ended||t.readyState<2||!t.videoWidth||!t.videoHeight||e.deadline<=e.now())return!1;if(e.stream){let r=e.stream.getVideoTracks()[0];if(t.srcObject!==e.stream||!r||r.readyState!==`live`||r.muted||!r.enabled)return!1;let i=0;try{let e=t.getVideoPlaybackQuality?.();e&&(i=Math.max(0,e.totalVideoFrames-e.droppedVideoFrames))}catch{}let a=i||(e.lastDecoded===void 0?t.currentTime:void 0);if(i&&(e.lastDecoded=i),a!==void 0&&a!==e.lastSample&&(e.lastSample=a,e.lastPresented=performance.now()),e.lastPresented===void 0||performance.now()-e.lastPresented>n)return!1}return!W(e.source)||e.command?.action===`play`&&e.command.expires>e.now()}function rt(e,t){window.clearInterval(e.timer),window.clearTimeout(e.deadlineTimer),e.frameCallback!==void 0&&t?.cancelVideoFrameCallback?.(e.frameCallback),e.picture=void 0,e.controller.abort(),U(e.stream),t&&(t.pause(),t.srcObject=null,t.removeAttribute(`src`),t.load())}function it({paused:e=!1,inPhone:t,callInProgress:n,open:r,panelId:a,onToggle:o,onClose:s,callId:l,mainId:u}){let[d,f]=(0,y.useState)(),[p,m]=(0,y.useState)(),[h,g]=(0,y.useState)(!1),[_,v]=(0,y.useState)(!1),[b,x]=(0,y.useState)(``),[S,C]=(0,y.useState)(),[w,T]=(0,y.useState)(!1),[E,D]=(0,y.useState)(!1),[O,k]=(0,y.useState)(!1),[A,j]=(0,y.useState)(),[M,N]=(0,y.useState)(``),[P,F]=(0,y.useState)(!1),[I,L]=(0,y.useState)(!1),[R,z]=(0,y.useState)(),[ee,B]=(0,y.useState)(!1),[te,ae]=(0,y.useState)(!1),[oe,ce]=(0,y.useState)(``),[it,at]=(0,y.useState)(`upload.wikimedia.org`),ot=(0,y.useRef)(null),J=(0,y.useRef)(void 0),st=(0,y.useRef)(0),ct=(0,y.useRef)(void 0),lt=(0,y.useRef)(void 0),ut=(0,y.useRef)(l),dt=(0,y.useRef)(e),en=(0,y.useRef)(t),tn=(0,y.useRef)(n);ut.current=l,dt.current=e,en.current=t;let Y=(0,y.useCallback)((e=!1)=>{st.current++,ct.current?.controller.abort(),ct.current=void 0;let t=J.current;J.current=void 0,t&&(t.command?.action===`play`&&t.tab?.control(`stop`).catch(()=>{}),t.download?.abort(),t.downloadedUrl&&URL.revokeObjectURL(t.downloadedUrl),rt(t,ot.current),t.objectUrl&&URL.revokeObjectURL(t.objectUrl),lt.current=G(`/stop`,{token:t.token},{keepalive:e}).catch(()=>{})),m(void 0),f(void 0),g(!1),C(void 0),k(!1),z(void 0),B(!1),ae(!1),F(!1),L(!1),D(!1),T(!1)},[]);(0,y.useLayoutEffect)(()=>{let e=()=>Y(!0);return window.addEventListener(`pagehide`,e),window.addEventListener(`offline`,e),()=>{window.removeEventListener(`pagehide`,e),window.removeEventListener(`offline`,e),e()}},[Y,u]),(0,y.useLayoutEffect)(()=>{e&&(Y(),x(``))},[Y,e]);let nn=(0,y.useCallback)(()=>{let e=J.current?.source??ct.current?.source;e&&!W(e)&&(Y(),x(`画面共享已结束。`))},[Y]);(0,y.useLayoutEffect)(()=>{let e=tn.current&&!n;tn.current=n,(!t||e)&&nn()},[nn,t,n]),(0,y.useEffect)(()=>{!r&&!J.current&&(ct.current&&Y(),f(void 0),F(!1),L(!1))},[r,Y]),(0,y.useEffect)(()=>{if(!b||r)return;let e=window.setTimeout(()=>x(``),5200);return()=>window.clearTimeout(e)},[b,r]),(0,y.useEffect)(()=>{if(S||E||!r||!t||e)return;let n=new AbortController;return j(void 0),N(``),F(!1),L(!1),G(`/capability`,{},{signal:n.signal}).then(e=>{if(!e?.route?.provider||!e.route.model||!e.registration)throw Error(`无法确认模型图像能力。`);n.signal.aborted||j(e)}).catch(e=>{n.signal.aborted||N(e instanceof Error?e.message:`无法确认模型能力。`)}),()=>n.abort()},[S,E,e,r,t]);let rn=(e,t)=>{J.current!==e||e.controller.signal.aborted||(Y(),x(t instanceof Error?t.message:String(t)))},an=async(e,t=!1)=>{let n=e.command;if(n&&n.action===`play`&&J.current===e){e.command=void 0,e.picture=void 0,e.lastCapturedAt=void 0,e.lastMediaTime=void 0,T(!1),k(!1),z(void 0);try{await G(`/ended`,{token:e.token,commandId:n.id,...t?{failed:!0}:{}},{signal:e.controller.signal})}catch(t){rn(e,t)}}},on=async(e,t,n)=>{let r=new AbortController;e.download=r;try{let i=e.objectUrl;if(!i){let t=e.allowedHost&&n.url?ue(n.url,e.allowedHost):e.media;if(!t)throw Error(`没有已选择的视频。`);let a=await K(t,AbortSignal.any([r.signal,e.controller.signal]));if(r.signal.aborted||e.command?.id!==n.id)return;i=URL.createObjectURL(a),e.downloadedUrl=i}t.removeAttribute(`crossorigin`),t.src=i,await t.play()}catch(n){if(r.signal.aborted||J.current!==e)return;q(e,t),x(n instanceof Error?n.message:String(n)),await an(e,!0)}},sn=async(e,t,n,r)=>{if(J.current!==e||!nt(e,t))return;let i=t.currentTime,a=e.stream?e.lastPresented:i;if(e.lastMediaTime===a)return;e.lastMediaTime=a;let o=e.now(),s=W(e.source)?i:r,c={token:e.token,seq:++e.seq,capturedAt:o,commandId:e.command?.id,mediaTime:s,data:n?tt(et(t,640)):void 0},{accepted:l}=await G(`/frame`,c,{signal:e.controller.signal});J.current===e&&l&&c.commandId===e.command?.id&&(e.lastCapturedAt=o,k(!0))},cn=async(e,t)=>{if(!(J.current!==e||e.polling)){e.polling=!0;try{e.lastCapturedAt&&e.now()-e.lastCapturedAt>3900&&(e.lastCapturedAt=void 0,k(!1),z(void 0));let n=W(e.source)||e.tab,r,i=await G(`/poll`,{token:e.token,call:W(e.source)?void 0:ut.current},{signal:e.controller.signal});if(J.current!==e)return;if(T(i.watching),z(i.reading),B(i.pending),ae(!!i.archiveError),n){let n=i.command;if(n?.id!==e.command?.id&&(e.command=n,e.picture=void 0,e.lastMediaTime=void 0,e.lastCapturedAt=void 0,k(!1),z(void 0),e.tab?n&&await e.tab.control(n.action):(q(e,t),n?.action===`play`&&n.expires>e.now()&&on(e,t,n))),e.command?.action===`play`&&e.command.expires<=e.now()&&(e.tab?await e.tab.control(`stop`):q(e,t),await an(e)),e.tab){let t=await e.tab.control(`status`);t.playing&&e.command?.action===`play`&&(r=t.time)}else if(e.command?.action!==`play`)return}await sn(e,t,i.wantImage,r)}catch(t){rn(e,t)}finally{e.polling=!1}}},ln={scene:S?st.current:0,hangup:nn,mute(){J.current&&(J.current.picture=void 0)},hear(e){let t=J.current,n=ot.current;if(!t||!n||!en.current||dt.current||!ut.current)return;let r=t.now();if(e!==void 0&&e>250)t.failure=`stale`,t.picture=void 0;else if(!(t.picture&&r-t.picture.capturedAt<250)){if(!nt(t,n,450))t.failure=`stalled`,t.picture=void 0;else try{let i=et(n,640,t.picture?.canvas);t.failure=void 0,t.picture={canvas:i,capturedAt:r,spokenAt:e===void 0?void 0:r-e,commandId:t.command?.id,mediaTime:W(t.source)?n.currentTime:void 0}}catch{t.failure=`encode`,t.picture=void 0}}},async submit(e,t){let n=J.current,r=ot.current;if(!n)return ct.current?`starting`:`off`;if(!n.picture)return n.failure??(n.switching?`changed`:`stalled`);let{canvas:i,spokenAt:a,...o}=n.picture,s;if(n.picture=void 0,t.aborted||!en.current||dt.current||e.call!==ut.current||!r||o.commandId!==n.command?.id)return`changed`;if(!nt(n,r))return`stalled`;if(n.now()-o.capturedAt>1800)return`stale`;try{s=tt(i)}catch{return`encode`}let c=AbortSignal.timeout(2800);try{return(await G(`/frame`,{...o,token:n.token,seq:++n.seq,data:s,speech:n.serverNow===void 0?e:{...e,spokenAt:a}},{signal:AbortSignal.any([t,n.controller.signal,c])})).accepted?`sent`:`rejected`}catch{return J.current===n?c.aborted?`timeout`:`upload`:`changed`}}},un=e=>{e.deadlineTimer=window.setTimeout(()=>{J.current===e&&(Y(),x(`本次画面授权到期，已停止共享。`))},Math.max(0,e.deadline-e.now()))},dn=async(e,t)=>{let n=e.stream,r=()=>{t.videoHeight&&(t.style.setProperty(`--frame-ratio`,String(t.videoWidth/t.videoHeight)),t.toggleAttribute(`data-portrait`,t.videoWidth<t.videoHeight))};if(t.addEventListener(`resize`,r,{signal:e.controller.signal}),n){let i=n.getVideoTracks()[0];if(!i||i.readyState!==`live`)throw Error(`画面共享已结束。`);let a=()=>{J.current===e&&(Y(),x(`画面已中断，共享已停止。`))};if(i.addEventListener(`ended`,a,{once:!0,signal:e.controller.signal}),i.addEventListener(`mute`,a,{once:!0,signal:e.controller.signal}),t.muted=!0,t.playsInline=!0,t.srcObject=n,typeof t.requestVideoFrameCallback==`function`){let n=()=>{if(J.current===e){e.lastPresented=performance.now();try{e.frameCallback=t.requestVideoFrameCallback(n)}catch{e.frameCallback=void 0}}};try{e.frameCallback=t.requestVideoFrameCallback(n)}catch{e.frameCallback=void 0}}if(await t.play(),J.current!==e)return;r(),m(e.source===`camera`?H(i.getSettings()):void 0)}e.switching=!1,g(!1),e.timer=window.setInterval(()=>{cn(e,t)},850),cn(e,t)},er=async(e,t)=>{if(!A||!P||dt.current||!en.current||J.current||ct.current){t?.objectUrl&&URL.revokeObjectURL(t.objectUrl);return}let n=++st.current,r=new AbortController;ct.current={source:e,controller:r},D(!0),x(``);let i,a,o,c=()=>st.current!==n||dt.current||!en.current,l=()=>U(i);r.signal.addEventListener(`abort`,l,{once:!0});try{let n=e,u;if(e===`camera`){let e=await G(`/capability`,{},{signal:r.signal});if(c())return;if(e.registration!==A.registration||e.route.provider!==A.route.provider||e.route.model!==A.route.model)throw Error(`视觉服务已变更，请重新打开视觉选项。`);if(i=await ne(),c())return}else if(!W(e)){if(i=await navigator.mediaDevices.getDisplayMedia({audio:!1,video:e!==`video-tab`||{displaySurface:`browser`}}),c())return;let t=i.getVideoTracks()[0];e===`video-tab`&&(t?.getSettings().displaySurface===`browser`?t&&(u=await se(t,r.signal))&&(n=`tab-video`):n=`screen`)}if(await lt.current,c()||!ot.current)return;let d=ot.current;if(o=await G(`/start`,{source:n,allowedHost:t?.allowedHost,route:A.route,registration:A.registration,shareWithModel:!0,remember:I,call:W(n)?void 0:ut.current}),c())return;let f=(o.serverNow??Date.now())-performance.now();a={...o,now:()=>Math.round(f+performance.now()),source:n,stream:i,media:t?.url,objectUrl:t?.objectUrl,allowedHost:t?.allowedHost,tab:u,controller:r,seq:0},r.signal.removeEventListener(`abort`,l),J.current=a,un(a),C(n),W(n)?x(`视频已授权，由精神选择何时播放。`):s(),await dn(a,d)}catch(t){if(a)rn(a,t);else if(st.current===n){F(!1),L(!1);let n=e===`screen`||e===`video-tab`;n&&t instanceof DOMException&&t.name===`NotSupportedError`&&v(!0),x(ie(t,n))}}finally{r.signal.removeEventListener(`abort`,l),a||(o&&G(`/stop`,{token:o.token},{keepalive:!0}).catch(()=>{}),l(),t?.objectUrl&&URL.revokeObjectURL(t.objectUrl)),ct.current?.controller===r&&(ct.current=void 0),st.current===n&&D(!1)}},tr=async()=>{let e=J.current,t=ot.current,n=e?.stream?.getVideoTracks()[0];if(!e||!t||!n||e.source!==`camera`||e.switching||E||!en.current||dt.current)return;let r=n.getSettings();st.current++;let i={token:e.token,source:`camera`,controller:new AbortController,seq:e.seq,now:e.now,serverNow:e.serverNow,deadline:e.deadline,switching:!0};J.current=i,g(!0),m(void 0),k(!1),z(void 0),B(!1),x(``),rt(e,t),un(i);let a=window.setTimeout(()=>{J.current===i&&(Y(),x(`切换超时，摄像头已关闭。`))},8400);try{let n=await G(`/switch`,{token:e.token});if(J.current!==i){G(`/stop`,{token:n.token},{keepalive:!0}).catch(()=>{});return}i.token=n.token;let a=await re(r,i.controller.signal);if(J.current!==i){U(a);return}i.stream=a,await dn(i,t)}catch(e){J.current===i&&(Y(),x(`切换失败，摄像头已关闭。`+ie(e,!1)))}finally{window.clearTimeout(a)}},nr=async()=>{let e=J.current,t=ot.current;if(!e||!t||!en.current||dt.current||!e.lastCapturedAt||e.now()-e.lastCapturedAt>3900||!nt(e,t))return x(`暂时没有新画面可发送。`);let n=e.now();try{await G(`/image`,{token:e.token,requestId:c(),commandId:e.command?.id,capturedAt:n,data:tt(et(t,800))},{signal:e.controller.signal}),J.current===e&&x(`当前画面已发送到精神主会话。`)}catch(t){J.current===e&&x(t instanceof Error?t.message:String(t))}},rr=typeof navigator<`u`&&typeof navigator.mediaDevices?.getUserMedia==`function`,ir=!_&&typeof navigator<`u`&&typeof navigator.mediaDevices?.getDisplayMedia==`function`,X=S===`camera`,ar=S&&W(S),or=t&&S&&(!ar||w)?X?`camera`:ar?`video`:`screen`:void 0,sr=h?`正在切换镜头`:X?p===`user`?`前置镜头`:p===`environment`?`后置镜头`:`摄像头`:ar?`授权视频`:`屏幕共享`,cr=e=>{S&&Y(),x(``),F(!1),L(!1),f(e)};return{entry:/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-vision`,hidden:!t,children:[t&&/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,"data-capturing":!!S||void 0,title:S?`管理画面共享`:`视频通话与屏幕共享`,"aria-label":S?`视觉已开启`:`视觉`,"aria-controls":a,"aria-expanded":r,onClick:o,children:/* @__PURE__ */ (0,i.jsx)(V,{name:S&&!X&&!ar?`screen`:`camera`})}),/* @__PURE__ */ (0,i.jsx)(`div`,{id:a,hidden:!r,className:`spirit-vision-controls`,role:`region`,"aria-label":`画面共享`,children:t&&r&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-vision-heading`,children:[d&&!S&&!E&&/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`spirit-panel-icon`,"aria-label":`重新选择画面`,onClick:()=>cr(),children:/* @__PURE__ */ (0,i.jsx)(V,{name:`back`})}),/* @__PURE__ */ (0,i.jsx)(`h2`,{children:S?sr:d===`camera`?`摄像头`:d===`screen`?`共享屏幕`:d?`授权观看视频`:`分享画面`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`spirit-panel-icon`,"aria-label":`关闭画面选项`,onClick:s,children:/* @__PURE__ */ (0,i.jsx)(V,{name:`close`})})]}),!S&&!E&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[!d&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-source-list`,children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,"aria-label":`共享屏幕`,disabled:!ir||e,onClick:()=>cr(`screen`),children:[/* @__PURE__ */ (0,i.jsx)(`span`,{children:/* @__PURE__ */ (0,i.jsx)(V,{name:`screen`})}),/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`共享屏幕`}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:ir?`在浏览器中选择要分享的画面`:`此浏览器或连接不支持屏幕共享`}),/* @__PURE__ */ (0,i.jsx)(V,{name:`next`})]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,"aria-label":`摄像头`,disabled:!rr||e,onClick:()=>cr(`camera`),children:[/* @__PURE__ */ (0,i.jsx)(`span`,{children:/* @__PURE__ */ (0,i.jsx)(V,{name:`camera`})}),/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`摄像头`}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:rr?`让精神看到你面前的事物`:`此浏览器或连接不支持摄像头`}),/* @__PURE__ */ (0,i.jsx)(V,{name:`next`})]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`spirit-video-files`,disabled:e,onClick:()=>cr(`media`),children:[/* @__PURE__ */ (0,i.jsx)(V,{name:`film`}),`授权精神观看视频`,/* @__PURE__ */ (0,i.jsx)(V,{name:`next`})]})]}),e?/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:`当前连接不可用，暂时不能共享画面。`}):!A&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:M||`正在核对当前模型的图像能力。`}),d&&/* @__PURE__ */ (0,i.jsxs)(`fieldset`,{disabled:e||!A,children:[A&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-vision-model`,children:[`主会话模型 · `,A.route.provider,` / `,A.route.model]}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`最长 5 分钟。每 6 秒最多自动请求一次，每次最多 2 帧。通话时每句话可另附 1 帧。模型处理可能计费，图片会保存在宿主附件库，服务商也可能留存。判断和对话可进入主会话历史。`}),/* @__PURE__ */ (0,i.jsxs)(`label`,{className:`spirit-vision-check`,children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:`checkbox`,checked:P,onChange:e=>F(e.target.checked)}),`允许将所选画面连续发送给上述模型`]}),A.canRemember&&/* @__PURE__ */ (0,i.jsxs)(`label`,{className:`spirit-vision-check`,children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:`checkbox`,checked:I,onChange:e=>L(e.target.checked)}),`允许将模型判断留作经验`]})]}),d!==`media`&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:`关闭画面、挂断或离开通话窗口都会结束共享。`}),/* @__PURE__ */ (0,i.jsxs)(`fieldset`,{disabled:!P||!A,children:[d===`camera`&&/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`spirit-vision-primary`,disabled:!rr,onClick:()=>void er(`camera`),children:[/* @__PURE__ */ (0,i.jsx)(V,{name:`camera`}),`开启摄像头`]}),d===`screen`&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`spirit-vision-primary`,disabled:!ir,onClick:()=>void er(`screen`),children:[/* @__PURE__ */ (0,i.jsx)(V,{name:`screen`}),`开始共享屏幕`]}),/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsx)(`summary`,{children:`共享浏览器标签页`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`若要让精神控制网页播放器，先在 Harness 和该网页分别点击已安装的配套扩展图标，再共享该标签页。`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:!ir,onClick:()=>void er(`video-tab`),children:`共享正在用的浏览器标签页`})]})]}),d===`media`&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:`缩小或离开通话时仍可观看已授权的视频。选择“停止视觉”可撤回。网络短片须允许跨域读取，大小上限 25 MiB。`}),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`授权精神观看本地视频`,/* @__PURE__ */ (0,i.jsx)(`input`,{"aria-label":`授权精神观看本地视频`,type:`file`,accept:`video/*`,onChange:e=>{let t=e.currentTarget.files?.[0];if(e.currentTarget.value=``,t){let e=URL.createObjectURL(t);er(`video`,{url:e,objectUrl:e})}}})]}),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`HTTPS 视频直链`,/* @__PURE__ */ (0,i.jsx)(`input`,{type:`url`,value:oe,onChange:e=>ce(e.target.value)})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:!oe.trim(),onClick:()=>{try{er(`video`,{url:de(oe)})}catch(e){x(e instanceof Error?e.message:String(e))}},children:`授权精神观看网络视频`}),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`允许自行选片的 HTTPS 域名`,/* @__PURE__ */ (0,i.jsx)(`input`,{value:it,onChange:e=>at(e.target.value)})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>{try{er(`video-library`,{allowedHost:le(it)})}catch(e){x(e instanceof Error?e.message:String(e))}},children:`授权精神从此域名选片`})]})]})]})]}),E&&!S&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:`正在等待浏览器授权和连接确认…`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>{Y(),x(`已取消开启。`)},children:`取消开启`})]}),S&&/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`共享给 `,A?.route.provider,` / `,A?.route.model,`。单独发送会把图片写入主会话，可能随历史交给后续模型。`]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:!O||e,onClick:()=>void nr(),children:`发送当前画面`}),!ar&&/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:h||(X?!ir:!rr),onClick:()=>cr(X?`screen`:`camera`),children:X?ir?`切换到屏幕共享`:`此浏览器不支持屏幕共享`:`切换到摄像头`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`spirit-vision-stop`,onClick:()=>{Y(),x(`画面共享已结束。`)},children:`停止视觉`}),ee&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:`正在请求模型判断。`}),R&&/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`模型判断（采样于 `,new Date(R.capturedAt).toLocaleTimeString(),`） `,R.summary]}),te&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:`有视觉判断未能留作经验。`})]}),b&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,className:`spirit-vision-message`,children:b})]})}),t&&!r&&b&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,className:`spirit-vision-toast`,children:b})]}),stage:/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-video-stage`,hidden:!or,"data-lens":p,children:[/* @__PURE__ */ (0,i.jsx)(`video`,{ref:ot,muted:!0,playsInline:!0,disablePictureInPicture:!0,"aria-label":`视觉预览`,onEnded:()=>{J.current&&an(J.current)},onError:()=>{let e=J.current;e&&W(e.source)&&e.command?.action===`play`&&(ot.current&&q(e,ot.current),x(`浏览器无法播放此视频。可选择其他来源，或分享原浏览器标签页。`),an(e,!0))}}),h&&/* @__PURE__ */ (0,i.jsx)(`span`,{role:`status`,children:`正在切换镜头…`})]}),visible:or,label:sr,pictures:ln,buttons:or&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[X&&/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,"data-action":`flip`,"aria-label":`翻转镜头`,disabled:h||E,onClick:()=>void tr(),children:[/* @__PURE__ */ (0,i.jsx)(V,{name:`flip`}),`翻转`]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,"data-action":`video-off`,"aria-label":X?`关闭摄像头`:`停止共享`,onClick:()=>{Y(),x(X?`摄像头已关闭。`:`画面共享已结束。`),s()},children:[/* @__PURE__ */ (0,i.jsx)(V,{name:X?`cameraOff`:`screenOff`}),X?`关镜头`:`停止共享`]})]}),watching:w}}let at=16e3;var ot=class{begin;complete;calibrated;audibleFrame;head=[];utterance=null;quiet=0;age=0;room=[];floor=5e-4;onset=[];constructor(e,t,n,r){this.begin=e,this.complete=t,this.calibrated=n,this.audibleFrame=r}learn(e){this.room.push(e),this.room.length>24&&this.room.shift();let t=this.room.slice().sort((e,t)=>e-t),n=t[Math.floor(t.length*.3)],r=this.room.length<8?.45:n<this.floor?.35:.18;this.floor+=(n-this.floor)*r}frame(e,t,n,r=!1){let i=0;for(let t of e)i+=t*t;let a=Math.sqrt(i/e.length);n||t||r||this.learn(a),++this.age===12&&this.calibrated?.();let o=this.utterance?1.25:t?3.2:1.9,s=!r&&n&&a>=Math.max(5e-4,this.floor*o);this.onset.push(s?a:0),this.onset.length>12&&this.onset.shift();let c=this.onset.filter(Boolean).sort((e,t)=>e-t),l=c.at(-2)??0,u=c.filter(e=>e>=l*.2),d=u.length>=5&&l>u[1]*1.28,f=s&&(c.length<12||d);if(r&&e.fill(0),!this.utterance){if(this.head.push(e),this.head.length>24&&this.head.shift(),!s||!d||u.length<(t?9:6))return;this.utterance=this.head,this.head=[],this.quiet=0,this.begin(),this.audibleFrame?.();return}if(f&&this.audibleFrame?.(),this.utterance.push(e),this.quiet=f?0:this.quiet+1,this.quiet<38&&this.utterance.length<1250)return;let p=this.utterance;this.utterance=null,this.onset=[],this.complete(p)}},J=class{ring=/* @__PURE__ */ new Float32Array(24e3);block=/* @__PURE__ */ new Float32Array(160);end=0;lag;lastMatch=-1;add(e,t){let n=Math.round(t*8e3);for(let e=Math.max(this.end,n-this.ring.length);e<n;e++)this.ring[e%this.ring.length]=0;for(let t=0;t<e.length;t+=3){let r=0;for(let n=t;n<Math.min(t+3,e.length);n++)r+=e[n];this.ring[(n+t/3)%this.ring.length]=r/3}this.end=n+Math.ceil(e.length/3)}stop(e){this.end=Math.min(this.end,Math.round(e*8e3))}matches(e,t){let n=Math.round(t*8e3),r=this.lag!==void 0&&t-this.lastMatch<.16,i=Math.min(this.end,n,r?n-this.lag+96:1/0),a=Math.max(0,n-2800,r?n-this.lag-96-160:0);if(i-a<160)return!1;let o=0;for(let t=0;t<160;t++){let n=Math.floor(t*e.length/160),r=Math.floor((t+1)*e.length/160),i=0;for(let t=n;t<r;t++)i+=e[t];let a=this.block[t]=i/(r-n);o+=a*a}if(!o)return!1;let s=0,c=0,l=0;for(let e=a;e<a+160;e++)s+=this.ring[e%this.ring.length]**2;for(let e=a;e<=i-160;e++){let t=n-e-160;if(s>1e-7){let n=0;for(let t=0;t<160;t++)n+=this.block[t]*this.ring[(e+t)%this.ring.length];let r=n*n/(o*s);r>c&&(r>.92||Math.abs(n)<=1.5*s)&&(c=r,l=t)}s+=this.ring[(e+160)%this.ring.length]**2-this.ring[e%this.ring.length]**2}return c<(r?.58:.8)||c<.88&&(1-c)*o>160*.003**2?!1:(this.lag=l,this.lastMatch=t,!0)}};function st(e,t){let n=e.reduce((e,t)=>e+t.length,0),r=new Float32Array(n),i=0;for(let t of e)r.set(t,i),i+=t.length;let a=Math.min(at*25,Math.floor(n*at/t)),o=new ArrayBuffer(44+a*2),s=new DataView(o),c=(e,t)=>[...t].forEach((t,n)=>s.setUint8(e+n,t.charCodeAt(0)));c(0,`RIFF`),s.setUint32(4,o.byteLength-8,!0),c(8,`WAVE`),c(12,`fmt `),s.setUint32(16,16,!0),s.setUint16(20,1,!0),s.setUint16(22,1,!0),s.setUint32(24,at,!0),s.setUint32(28,at*2,!0),s.setUint16(32,2,!0),s.setUint16(34,16,!0),c(36,`data`),s.setUint32(40,a*2,!0);let l=t/at;for(let e=0;e<a;e++){let t=Math.floor(e*l),n=Math.max(t+1,Math.floor((e+1)*l)),i=0;for(let e=t;e<n;e++)i+=r[e]??0;s.setInt16(44+e*2,Math.min(1,Math.max(-1,i/(n-t)))*32767,!0)}return o}function ct(e,t){return t.throwIfAborted(),new Promise((n,r)=>{let i=setTimeout(()=>{t.removeEventListener(`abort`,a),n()},e),a=()=>{clearTimeout(i),r(t.reason)};t.addEventListener(`abort`,a,{once:!0})})}var lt=class{context;sources=/* @__PURE__ */ new Set;end=0;reference=new J;echo(e,t){return this.reference.matches(e,t)}constructor(e){this.context=e}stop(){for(let e of this.sources)e.onended=null,e.stop(),e.disconnect();this.sources.clear(),this.reference.stop(this.context.currentTime),this.end=0}queue(e,t,n){let r=this.context.createBuffer(1,e.byteLength/2,24e3),i=r.getChannelData(0),a=new DataView(e.buffer,e.byteOffset,e.byteLength);for(let e=0;e<i.length;e++)i[e]=a.getInt16(e*2,!0)/32768;let o=this.context.createBufferSource();o.buffer=r,o.connect(this.context.destination);let s=Math.max(this.end,this.context.currentTime+.045),c=n/48e3;o.start(s,t/48e3,c),this.reference.add(i.subarray(t/2,(t+n)/2),s),this.end=s+c,this.sources.add(o),o.onended=()=>{this.sources.delete(o),o.disconnect()}}async stream(e,t,n){let r=e.getReader(),i=this.context.sampleRate===24e3?0:64,a=i?2:0,o=/* @__PURE__ */ new Uint8Array,s=!0,c=/* @__PURE__ */ new Uint8Array,l=(e,t)=>{if(i){let n=new Uint8Array(c.length+e.length+(t?.length??0));n.set(c),n.set(e,c.length),t?.length&&n.set(t,c.length+e.length),this.queue(n,c.length,e.length),c=e.slice(-i)}else this.queue(e,0,e.length);s&&(s=!1,n())};try{for(;;){let e=await r.read();if(t.throwIfAborted(),e.done)break;let n=new Uint8Array(o.length+e.value.length);n.set(o),n.set(e.value,o.length);let s=0,c=n.length-(n.length&1);for(;s+4800+a<=c;s+=4800){for(;this.end-this.context.currentTime>1.5;)await ct(55,t);t.throwIfAborted();let e=s+4800;l(n.subarray(s,e),n.subarray(e,Math.min(e+i,c)))}o=n.slice(s)}if(o.byteLength&1)throw Error(`语音片段不完整`);for(o.length&&l(o);this.end>this.context.currentTime;)await ct(35,t)}finally{r.cancel().catch(()=>{})}}};let ut;async function dt(){let e=new URL(o(`/personal-spirit/assets/voice/vad/fvad.js`),window.location.href);return ut??=import(e.href).then(t=>t.default({locateFile:t=>new URL(t,e).href})).catch(e=>{throw ut=void 0,e}),en(await ut)}function en(e){let t=e._fvad_new(),n=e._malloc(640),r=()=>{t&&e._fvad_free(t),n&&e._free(n)};if(!t||!n||e._fvad_set_sample_rate(t,16e3)||e._fvad_set_mode(t,2))throw r(),Error(`无法初始化人声检测`);return{close:r,voiced(r){let i=e.HEAP16.subarray(n/2,n/2+320);for(let e=0;e<320;e++){let t=Math.floor(e*r.length/320),n=Math.max(t+1,Math.floor((e+1)*r.length/320)),a=0;for(let e=t;e<n;e++)a+=r[e];i[e]=Math.round(Math.max(-1,Math.min(1,a/(n-t)))*32767)}return e._fvad_process(t,n,320)===1}}}let tn={checking:`正在检查语音连接`,idle:`语音未接通`,connecting:`正在接通语音`,calibrating:`正在适应环境声音`,ready:`等你开口`,listening:`正在聆听`,muted:`已关闭麦克风`,speaking:`精神正在说话`,transcribing:`正在处理语音`,disconnected:`语音连接已断开`},Y={connected:!1,listening:!1,speaking:!1,phase:`checking`,label:tn.checking},nn=`personal-spirit:voice-output`;function rn(){try{let e=window.localStorage.getItem(nn);if(e===`system`||e===`input`)return`input`}catch{}return`auto`}let an={off:`未共享画面`,starting:`镜头还没就绪`,stalled:`未采到正在更新的画面`,changed:`画面已切换或关闭`,stale:`采样已过期`,encode:`浏览器未能读取画面`,upload:`画面上传失败`,timeout:`画面上传超时`,rejected:`宿主未接收这帧画面`,sent:`等待宿主配对`,unpaired:`画面已过期或授权已结束`,invalid:`宿主未能读取图片`,paired:`宿主已配对，等待主会话`,skipped:`主会话未附上这张图`,dispatched:`主会话请求已附图`,failed:`带图请求中断或失败`};function on(e,t){if(e!==`input`&&t?.provider===`breezeblue`)return{kind:`host`,info:t}}function sn(e){return e?`Breeze · ${e.info.name}`:`仅字幕`}var cn=class extends Error{status;code;constructor(e,t,n){super(e),this.status=t,this.code=n}};function ln(e){if(e instanceof cn){if(e.status===402||e.code===`breeze-credits`||/积分|余额|额度|credits?/i.test(e.message))return{message:`BreezeBlue 积分不足。请到 BreezeBlue 检查余额后重新接通。`,pause:!0};if(e.status===401||e.status===403||e.code===`breeze-auth`||/认证|密钥|凭据|unauthorized|api key/i.test(e.message))return{message:`BreezeBlue 认证失败。请检查 Harness 凭据 BREEZE_API_KEY 后重新接通。`,pause:!0};if(e.status===429||/请求过多|HTTP 429/i.test(e.message))return{message:`BreezeBlue 请求过多，未能朗读这条回复。`,pause:!1}}return{message:`BreezeBlue 未能朗读这条回复。`,pause:!1}}async function un(e,t={},n={}){let r=new URLSearchParams(t).toString(),i=await s(`/personal-spirit/api/voice/${e}${r?`?`+r:``}`,n);if(i.ok)return i;let a=await i.json().catch(()=>({}));throw new cn(a.error??`语音连接失败`,i.status,a.code)}var dn=class{changed;pictures;state=Y;call;checkEpoch=0;constructor(e,t){this.changed=e,this.pictures=t}update(e,t){let n=this.call?.input&&!this.call.output&&(t===`ready`||t===`listening`||t===`muted`||t===`transcribing`);this.state={...this.state,...e,...t?{phase:t,label:n?`仅字幕 · ${tn[t]}`:tn[t]}:{}},this.changed(this.state)}async check(e){let t=++this.checkEpoch;try{let n=await(await un(`status`,{},{signal:e})).json();t===this.checkEpoch&&!e?.aborted&&!this.call&&this.update({availability:n,error:void 0},`idle`)}catch(n){t===this.checkEpoch&&!e?.aborted&&!this.call&&this.update({availability:void 0,error:n instanceof Error?n.message:`无法检查语音服务`},`disconnected`)}}async connect(e){if(this.call)return;let t=this.state.availability;if(!t?.active||!t.consent)return;let n=on(e,t.output),r;try{r=new AudioContext}catch{this.update({error:`浏览器不支持通话所需的 Web Audio`},`disconnected`);return}let i={abort:new AbortController,context:r,player:new lt(r),input:!1,recording:!1,framesPending:0,lastSequence:0,pending:[],utterances:Promise.resolve(),micEpoch:0};this.call=i,this.update({error:void 0,outputError:void 0},`connecting`);try{await r.resume();let a=await(await un(`call`,{consent:t.consent,...t.input&&{input:t.input.kind},...n&&{output:`breezeblue`}},{method:`POST`,signal:i.abort.signal})).json();if(i.id=a.id,i.input=a.input,this.call!==i){this.sendHangup(i);return}if(i.output=on(e,a.output),a.input!==!!t.input||!!i.output!=!!n||!i.output&&!a.input||n&&(!a.neural||a.setup))throw Error(`语音服务已变化，请检查后重新接通。`);await this.events(i),this.call===i&&this.hangup(`语音连接已断开`)}catch(e){this.call===i&&this.hangup(e instanceof Error?e.message:`语音连接失败`)}}async events(e){let t=await un(`events`,{call:e.id},{signal:e.abort.signal});if(!t.body)throw Error(`无法读取语音连接`);let n=t.body.getReader(),r=new TextDecoder,i=``,a;try{for(;;){clearTimeout(a),a=setTimeout(()=>{this.call===e&&this.hangup(`语音连接超时`)},24e3);let t=await n.read();if(t.done||this.call!==e)return;i+=r.decode(t.value,{stream:!0});let o=i.split(`
`);if((i=o.pop()??``).length>1e6)throw Error(`语音连接数据无效`);for(let t of o)t&&this.receive(e,JSON.parse(t))}}finally{clearTimeout(a),n.cancel().catch(()=>{})}}receive(e,t){if(this.call===e){if(t.type===`ready`){if(this.state.connected)return;this.update({connected:!0,callId:e.id,microphoneAvailable:e.input,outputLabel:sn(e.output)},`muted`),e.input&&this.unmute()}else if(t.type===`closed`)this.hangup(t.reason);else if(t.type===`picture`)t.request===e.lastInput&&this.update({picture:{stage:t.stage,seq:t.seq}});else if(t.type===`withdrawn`)e.pending=e.pending.filter(e=>e.id!==t.id),e.captionId===t.id&&this.caption(e),e.playback?.message.id===t.id&&(this.stopPlayback(e),this.update({speaking:!1},this.restingPhase(e)),this.speakNext(e));else if(t.type===`speech`){if(t.request&&t.request===e.lastInput&&(e.lastReply=t.message.id,this.update({playbackStatus:e.output?`已收到回复，等待朗读`:`已收到字幕`})),e.lastSequence=Math.max(t.message.sequence,e.lastSequence),!e.output){this.caption(e,t.message),this.media(e,t.message,`end`);return}e.pending.push(t.message),this.speakNext(e)}}}caption(e,t){e.captionId=t?.id,this.update({caption:t?.text})}changeScene(){let e=this.call;e&&(e.playback||this.caption(e),e.lastInput=e.lastReply=void 0,this.update({heard:void 0,sound:void 0,picture:void 0,playbackStatus:void 0}))}media(e,t,n){un(`playing`,{call:e.id,message:t.id,state:n},{method:`POST`,signal:e.abort.signal}).catch(()=>{})}async speakNext(e){if(this.call!==e||e.playback||e.recording)return;let t=e.pending.shift();if(!t)return;this.caption(e,t);let n={message:t,abort:new AbortController};e.playback=n;let r=AbortSignal.any([e.abort.signal,n.abort.signal]),i=e.output,a=!1,o=()=>{r.aborted||this.call!==e||a||(a=!0,e.lastReply===t.id&&this.update({playbackStatus:`正在朗读`}),this.update({speaking:!0,outputError:void 0},`speaking`),this.media(e,t,`start`))};try{if(i){let n=await un(`speech`,{call:e.id,message:t.id},{signal:r});if(r.throwIfAborted(),!n.body||n.headers.get(`x-spirit-pcm-rate`)!==`24000`)throw Error(`无效的语音播放数据`);await e.player.stream(n.body,r,o),!r.aborted&&e.lastReply===t.id&&this.update({playbackStatus:a?`朗读完成`:`未收到声音`})}}catch(i){if(e.playback===n&&e.player.stop(),!r.aborted&&this.call===e){e.lastReply===t.id&&this.update({playbackStatus:`朗读失败`});let n=ln(i);if(n.pause){e.output=void 0;let t=e.pending.at(-1);t&&this.caption(e,t);for(let t of e.pending)this.media(e,t,`end`);e.pending=[],e.input?this.update({outputLabel:sn(),outputError:n.message}):this.hangup(n.message)}else this.update({outputError:n.message})}}finally{this.call===e&&this.media(e,t,`end`),e.playback===n&&(e.playback=void 0,this.call===e&&(this.update({speaking:!1},this.restingPhase(e)),this.speakNext(e)))}}restingPhase(e){return this.state.speaking&&e.playback?`speaking`:e.recording?`listening`:e.framesPending?`transcribing`:e.microphone?e.microphone.calibrated?`ready`:`calibrating`:`muted`}bargeIn(e){this.call===e&&(e.recording=!0,this.state.speaking&&e.playback?this.interruptPlayback(e):this.update({error:void 0},`listening`))}interrupt(){let e=this.call;e&&this.state.speaking&&this.interruptPlayback(e)}interruptPlayback(e){let t=e.playback?.message.id;e.pending=[],this.stopPlayback(e),this.update({speaking:!1},this.restingPhase(e)),un(`interrupt`,{call:e.id,through:String(e.lastSequence),...t?{reading:t}:{}},{method:`POST`,signal:e.abort.signal}).catch(()=>{})}stopPlayback(e){let t=e.playback;t&&t.message.id===e.lastReply&&this.update({playbackStatus:`朗读已停止`}),e.playback=void 0,t?.abort.abort(),e.player.stop()}sendFrames(e,t){if(this.call!==e)return;e.recording=!1;let n=e.capture;if(!n?.grant)return;let r=n.grant,i=c();e.lastInput=i,e.lastReply=void 0;let a=this.pictures?.current?.submit({call:e.id,request:i,grant:r},n.stop.signal),o=st(t,e.context.sampleRate);e.framesPending++,this.update({error:void 0,picture:void 0,playbackStatus:void 0},`transcribing`),e.utterances=e.utterances.then(async()=>{let t=await a??`off`;if(n.stop.signal.aborted||this.call!==e||e.capture!==n)return;i===e.lastInput&&this.update({picture:{stage:t}});let s=await(await un(`audio`,{call:e.id,request:i,grant:r},{method:`POST`,signal:n.stop.signal,headers:{"content-type":`audio/wav`,"x-spirit-picture":t},body:o})).json();this.call===e&&e.capture===n&&i===e.lastInput&&this.update({heard:s.text||void 0,sound:s.sound,error:s.sceneEnded?`画面已切换或停止，请再说一次。`:s.text||s.sound?void 0:`没听清这句话，请再说一次。`})}).catch(t=>{this.call===e&&e.capture===n&&(this.mute(),this.update({error:t instanceof cn?t.message:`语音输入已中止，请检查后重新开麦。`}))}).finally(()=>{e.framesPending--,this.call===e&&(this.update({},this.restingPhase(e)),this.speakNext(e))})}async unmute(){let e=this.call;if(!e?.input||e.microphone||this.state.microphoneOpening)return;let t=++e.micEpoch,n={stop:new AbortController};e.capture=n,this.update({microphoneOpening:!0,error:void 0});let r,i,a=`请使用支持录音的浏览器，通过 HTTPS 或本机回环地址打开。`;try{if(!navigator.mediaDevices?.getUserMedia||!e.context.audioWorklet)throw Error(a);let o=await(await un(`status`,{call:e.id},{signal:n.stop.signal})).json();if(this.call!==e||e.micEpoch!==t)return;if(!o.active||!o.input)throw Error(`语音服务已变化`);if(await nr(e),this.call!==e||e.micEpoch!==t)return;if(r=await dt().catch(()=>{throw Error(`人声检测未能加载，请重新开麦`)}),this.call!==e||e.micEpoch!==t){r.close();return}if(i=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:!0,noiseSuppression:!0,autoGainControl:!1}}),this.call!==e||e.micEpoch!==t){r.close(),i.getTracks().forEach(e=>e.stop());return}if(i.getAudioTracks().some(e=>e.readyState===`ended`))throw Error(`麦克风已断开`);let s=r,c=e.context.createMediaStreamSource(i),l=new AudioWorkletNode(e.context,`spirit-mic`,{processorOptions:{timed:!0}}),u=e.context.createGain();u.gain.value=0;let d={stream:i,source:c,node:l,sink:u,detector:r,calibrated:!1},f,p=0,m=new ot(()=>this.bargeIn(e),t=>{n.grant?this.sendFrames(e,t):f=t},()=>{d.calibrated=!0,this.update({},this.restingPhase(e))},()=>this.pictures?.current?.hear(p));l.port.onmessage=n=>{if(this.call!==e||e.micEpoch!==t||f)return;let r=e.context.currentTime,{pcm:i,end:a}=n.data instanceof Float32Array?{pcm:n.data,end:r}:n.data;p=Math.max(0,Math.round((r-a)*1e3));let o=s.voiced(i);m.frame(i,this.state.speaking,o,o&&e.player.echo(i,a))},c.connect(l),l.connect(u),u.connect(e.context.destination),e.microphone=d,r=void 0;let h=()=>{this.call===e&&e.micEpoch===t&&(this.mute(),this.update({error:`麦克风已中断，请重新开麦。`}))};for(let e of i.getAudioTracks())e.addEventListener(`ended`,h,{once:!0,signal:n.stop.signal}),e.addEventListener(`mute`,h,{once:!0,signal:n.stop.signal});l.onprocessorerror=h;let{grant:g}=await(await un(`unmute`,{call:e.id},{method:`POST`,signal:AbortSignal.any([n.stop.signal,AbortSignal.timeout(7e3)])})).json();if(!g)throw Error(`语音授权无效`);if(this.call!==e||e.micEpoch!==t){this.revoke(e,g);return}if(n.grant=g,f){let t=f;f=void 0,this.sendFrames(e,t)}this.update({listening:!0,microphoneOpening:!1,error:void 0},this.restingPhase(e))}catch(n){if(r?.close(),this.call===e&&e.micEpoch===t){e.microphone||i?.getTracks().forEach(e=>e.stop()),this.releaseMic(e);let t=n instanceof DOMException&&n.name===`NotAllowedError`?`未获得麦克风权限`:n instanceof Error&&[a,`人声检测未能加载，请重新开麦`].includes(n.message)?n.message:`无法打开麦克风`;this.update({listening:!1,microphoneOpening:!1,error:t},this.restingPhase(e))}}}revoke(e,t){e.id&&!e.abort.signal.aborted&&un(`mute`,{call:e.id,grant:t},{method:`POST`,keepalive:!0}).catch(()=>{this.call===e&&this.hangup(`无法确认关麦，已挂断`)})}releaseMic(e){this.pictures?.current?.mute(),e.lastInput=e.lastReply=void 0,e.micEpoch++;let t=e.capture;e.capture=void 0,t?.stop.abort(),t?.grant&&this.revoke(e,t.grant),e.recording=!1;let n=e.microphone;e.microphone=void 0,n&&(n.node.port.onmessage=null,n.node.onprocessorerror=null,n.node.port.close(),n.detector.close(),n.source.disconnect(),n.node.disconnect(),n.sink.disconnect(),n.stream.getTracks().forEach(e=>e.stop()))}mute(){let e=this.call;e&&(this.releaseMic(e),this.update({listening:!1,microphoneOpening:!1,error:void 0,picture:void 0,playbackStatus:void 0},this.restingPhase(e)),this.speakNext(e))}sendHangup(e){e.id&&un(`hangup`,{call:e.id},{method:`POST`,keepalive:!0}).catch(()=>{})}hangup(e){let t=this.call;t&&(this.call=void 0,this.pictures?.current?.hangup(),t.abort.abort(),t.pending=[],this.stopPlayback(t),this.releaseMic(t),this.sendHangup(t),t.context.close().catch(()=>{}),this.update({connected:!1,callId:void 0,listening:!1,speaking:!1,error:e,outputError:void 0,outputLabel:void 0,heard:void 0,sound:void 0,caption:void 0,microphoneAvailable:void 0,microphoneOpening:void 0,picture:void 0,playbackStatus:void 0},e?`disconnected`:`idle`))}};let er=/* @__PURE__ */ new WeakMap;async function tr(e){let t=await(await un(`worklet.js`,{},{signal:e.abort.signal})).blob(),n=URL.createObjectURL(t);try{await e.context.audioWorklet.addModule(n)}finally{URL.revokeObjectURL(n)}}function nr(e){let t=er.get(e.context);return t||(t=tr(e).catch(t=>{throw er.delete(e.context),t}),er.set(e.context,t)),t}function rr({missing:e,save:t,refresh:n}){let r=(0,y.useRef)(null),a=(0,y.useRef)(!1),[o,s]=(0,y.useState)(!1),[c,l]=(0,y.useState)(!1),[u,d]=(0,y.useState)(``);(0,y.useEffect)(()=>{o&&r.current?.focus()},[o]);async function f(e){if(e.preventDefault(),a.current||!r.current)return;let i=r.current.value.trim();if(r.current.value=``,!i)d(`请输入 Breeze API 密钥。`);else{a.current=!0,l(!0),d(``);try{await t(i),await n(),s(!1)}catch{d(`无法保存 Breeze 密钥，请重试。`)}finally{a.current=!1,l(!1)}}}return o?/* @__PURE__ */ (0,i.jsxs)(`form`,{onSubmit:e=>void f(e),"aria-busy":c,children:[/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`Breeze API 密钥 `,/* @__PURE__ */ (0,i.jsx)(`input`,{ref:r,type:`password`,autoComplete:`off`,autoCapitalize:`none`,spellCheck:!1,required:!0,disabled:c})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,disabled:c,children:c?`正在保存`:`保存至 Harness`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:c,onClick:()=>{d(``),s(!1)},children:`取消`}),u&&/* @__PURE__ */ (0,i.jsx)(`span`,{role:`alert`,children:u})]}):/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>s(!0),children:e?`配置 Breeze 密钥`:`更新 Breeze 密钥`})}function ir({active:e=!0,optionsOpen:t=!1,optionsId:n,onCallChange:r,saveBreezeKey:a,pictures:o,videoButtons:s}){let[c,l]=(0,y.useState)(Y),u=(0,y.useRef)(o);(0,y.useLayoutEffect)(()=>{u.current=o},[o]);let[d]=(0,y.useState)(()=>new dn(l,u));(0,y.useLayoutEffect)(()=>{d.changeScene()},[d,o?.scene]);let[f,p]=(0,y.useState)(rn);(0,y.useEffect)(()=>{if(!e){d.hangup();return}let t=new AbortController;return d.check(t.signal),()=>{t.abort(),d.hangup()}},[e,d]),(0,y.useEffect)(()=>{let e=()=>d.hangup(),t=()=>d.hangup(`网络连接已断开`);return window.addEventListener(`pagehide`,e),window.addEventListener(`offline`,t),()=>{window.removeEventListener(`pagehide`,e),window.removeEventListener(`offline`,t)}},[d]),(0,y.useEffect)(()=>{r?.(c)},[r,c]);let{availability:m,connected:h}=c,g=m?.output??void 0,_=m?.setup?.kind===`breeze-key`,v=on(f,g),b=!v&&!!m?.input,x=e&&!!m?.active&&!!m.consent&&(!!v||b),S=[c.outputError,c.error].filter(Boolean).join(` `),C=!h&&c.phase!==`connecting`&&e,w=C||h&&!!c.outputError,T=c.listening||c.microphoneOpening,E=c.picture,D=E&&![`off`,`sent`,`paired`,`dispatched`].includes(E.stage),O=E&&(E.seq?`第 ${E.seq} 帧 · `:``)+an[E.stage]+(D&&E.stage!==`failed`?`，本句无图`:``);return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-voice`,children:[/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-voice-status`,"data-phase":c.phase,"data-error":!!S||void 0,role:`status`,children:[S||(e?c.microphoneOpening&&!c.speaking?`正在打开麦克风`:c.label:`当前无法通话`),C&&m?.active&&/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`spirit-voice-consent`,children:[m.input?`开麦发送至 ${m.input.name}，原话提交主会话，可能计费。`:m.inputError,v&&` Breeze 接收回复文字并计费。`]})]}),h&&E&&(s||D)&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,className:`spirit-voice-picture`,"data-stage":E.stage,"data-warning":D||void 0,children:O}),h&&c.heard&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-voice-heard`,title:c.heard,children:[`刚听到：`,c.heard]}),h&&c.sound&&(!s||!c.heard)&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-voice-heard`,title:c.sound,children:[`声音观察 · `,c.sound]}),h&&c.caption&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-voice-caption`,"aria-live":`polite`,children:[`精神：`,c.caption]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-voice-controls`,children:[s,h||c.phase===`connecting`?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[h&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,onClick:()=>T?d.mute():void d.unmute(),disabled:!c.microphoneAvailable,"data-mic-on":T||void 0,"data-action":`mic`,children:[/* @__PURE__ */ (0,i.jsx)(V,{name:T?`mic`:`muted`}),T?`关麦`:`开麦`]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,"data-action":`interrupt`,disabled:!c.speaking,onClick:()=>d.interrupt(),children:[/* @__PURE__ */ (0,i.jsx)(V,{name:`stop`}),`打断朗读`]})]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,"data-action":`hangup`,onClick:()=>d.hangup(),children:[/* @__PURE__ */ (0,i.jsx)(V,{name:`hangup`}),`挂断`]})]}):/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,"data-action":`connect`,disabled:!x,onClick:()=>void d.connect(f),children:[/* @__PURE__ */ (0,i.jsx)(V,{name:`phone`}),m?.input?.kind===`gpt-transcribe`?`同意独立转写并开麦`:b?`开麦并显示字幕`:m?.input?`接通并开麦`:`接通朗读`]})]}),/* @__PURE__ */ (0,i.jsxs)(`section`,{id:n,className:`spirit-voice-options`,"aria-label":`语音选项`,hidden:!t,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{children:`语音选项`}),t&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[C&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-voice-option-actions`,children:/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>void d.check(),children:`检查语音`})}),(C||h)&&m&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-voice-providers`,children:[/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`通话输出 `,/* @__PURE__ */ (0,i.jsxs)(`select`,{"aria-label":`通话输出`,value:f,disabled:h,onChange:e=>{let t=e.target.value;p(t);try{window.localStorage.setItem(nn,t)}catch{}},children:[/* @__PURE__ */ (0,i.jsx)(`option`,{value:`auto`,children:`Breeze 朗读（未配置时仅字幕）`}),/* @__PURE__ */ (0,i.jsx)(`option`,{value:`input`,children:`仅字幕`})]})]}),C&&/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[`通话输出 · `,sn(v)]}),m.input?/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[`输入 · `,m.input.name,` · 主会话 `,m.input.model]}):/* @__PURE__ */ (0,i.jsx)(`span`,{children:m.inputError??`未配置云端语音输入`}),m.input&&/* @__PURE__ */ (0,i.jsx)(`span`,{children:`浏览器在本机自动适应环境声音。`}),h&&E&&/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[`上句 · `,O,c.playbackStatus&&` · `+c.playbackStatus]})]}),w&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-voice-setup`,children:[_?/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`在 Harness 凭据中保存 `,/* @__PURE__ */ (0,i.jsx)(`code`,{children:`BREEZE_API_KEY`}),`，再点「检查语音」。请勿把密钥发到聊天中。`]}):C&&v?.kind===`host`?/* @__PURE__ */ (0,i.jsx)(`p`,{children:`BreezeBlue 接收要朗读的回复文字，并按用量计费。`}):null,/* @__PURE__ */ (0,i.jsx)(`a`,{href:`https://breezeblue.ai/zh/app/developer/api-keys`,target:`_blank`,rel:`noopener noreferrer`,children:`BreezeBlue API 密钥`}),/* @__PURE__ */ (0,i.jsx)(`a`,{href:`https://breezeblue.ai/zh/voice-library/dafeiyu-dreamy-girl-voice-v8yud7hz7c9q2`,target:`_blank`,rel:`noopener noreferrer`,children:`官方试听 · 大肥鱼（迷糊版）`}),C&&a&&/* @__PURE__ */ (0,i.jsx)(rr,{missing:_,save:a,refresh:()=>d.check()})]}),h&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-voice-provider`,role:`status`,children:c.outputLabel}),h&&s&&c.heard&&c.sound&&/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`声音观察 · `,c.sound]})]})]})]})}let X={owner:`我`,spirit:`精神`},ar=[`👍`,`❤️`,`😄`,`😮`,`😢`,`🙏`],or=e=>Array.isArray(e)&&e.every(e=>e&&Object.hasOwn(X,e.author)&&ar.includes(e.emoji))&&new Set(e.map(e=>e.author)).size===e.length,sr=e=>e&&typeof e.id==`string`&&e.id.length>0&&Number.isSafeInteger(e.cursor)&&e.cursor>0&&Object.hasOwn(X,e.author)&&typeof e.text==`string`&&e.source&&[`native`,`say`].includes(e.source.kind)&&typeof e.source.sessionId==`string`&&(e.source.title===void 0||typeof e.source.title==`string`);function cr({target:e,mainId:t,locate:n,composing:r}){if(`unavailable`in e)return/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-quote`,"data-reply-to":e.id,children:`原消息已撤回或不可用`});let a=e.source.sessionId===t?`主会话`:e.source.title||`其他会话`,o=e.text.trim().replace(/\s+/gu,` `);return/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`jingshen-quote`,"data-reply-to":e.id,onClick:()=>n(e),title:`定位原消息`,children:[/* @__PURE__ */ (0,i.jsxs)(`strong`,{children:[r?`正在回复`:`回复`,X[e.author],` · `,/* @__PURE__ */ (0,i.jsx)(`bdi`,{children:a})]}),/* @__PURE__ */ (0,i.jsx)(`span`,{dir:`auto`,children:o})]})}function lr({row:e,enabled:t,react:n}){return e.reactions?.map(({author:r,emoji:a})=>r===`owner`?/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`jingshen-reaction`,type:`button`,"data-by":r,disabled:!t,"aria-label":`撤回我的回应 ${a}`,title:`撤回我的回应`,onClick:()=>n(e.id,null),children:[`我 `,a]},r):/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`jingshen-reaction`,"data-by":r,"aria-label":`精神回应 ${a}`,children:[`精神 `,a]},r))}let ur=e=>{let t=window.getSelection();return t&&!t.isCollapsed&&t.containsNode(e,!0)};function dr(e){let t=e.querySelector(`.jingshen-message-text`),n=window.getSelection();if(!t||!n)return;e.dataset.selecting=`true`;let r=document.createRange();r.selectNodeContents(t),n.removeAllRanges(),n.addRange(r);let i=()=>{ur(e)||(delete e.dataset.selecting,document.removeEventListener(`selectionchange`,i))};document.addEventListener(`selectionchange`,i)}function ei({mainId:e,messages:t,enabled:n,canSend:r,canReact:a,onReply:o,onReact:s,onNotice:c}){let[l,u]=(0,y.useState)(),d=(0,y.useId)(),f=(0,y.useRef)(null),p=(0,y.useRef)(void 0),m=(0,y.useRef)(void 0),h=l&&t.find(e=>e.id===l.id),g=()=>{p.current&&window.clearTimeout(p.current.timer),p.current=void 0};(0,y.useLayoutEffect)(()=>(u(void 0),m.current=void 0,g),[e,n]),(0,y.useLayoutEffect)(()=>{if(!l||!f.current)return;let e=f.current,t=()=>{let t=e.offsetParent?.getBoundingClientRect();if(!t)return;let n=l.x-t.left,r=l.y-t.top;e.style.left=Math.max(6,Math.min(n-32,t.width-e.offsetWidth-8))+`px`;let i=l.anchor.getBoundingClientRect(),a=i.top-t.top-e.offsetHeight-6,o=i.bottom-t.top+4,s=o+e.offsetHeight+8<=t.height?o:a>=6?a:r+e.offsetHeight+12<t.height?r+6:r-e.offsetHeight-6;e.style.top=Math.max(6,Math.min(s,t.height-e.offsetHeight-8))+`px`},n=t=>{e.contains(t.target)||u(void 0)},r=l.anchor.closest(`.jingshen-transcript`),i=r?.scrollTop,a=()=>{r?.scrollTop!==i&&u(void 0)};return t(),e.querySelector(`button:not(:disabled)`)?.focus({preventScroll:!0}),document.addEventListener(`pointerdown`,n,!0),document.addEventListener(`focusin`,n,!0),r?.addEventListener(`scroll`,a),window.addEventListener(`resize`,t),()=>{document.removeEventListener(`pointerdown`,n,!0),document.removeEventListener(`focusin`,n,!0),r?.removeEventListener(`scroll`,a),window.removeEventListener(`resize`,t)}},[l]);let _=()=>{u(void 0),l?.anchor.querySelector(`.jingshen-more`)?.focus({preventScroll:!0})},v=(e,t,n,r)=>{g();let i=e.getBoundingClientRect();u({anchor:e,id:t.id,x:n??i.left+i.width/2,y:r??i.bottom})},b=e=>({onContextMenu(t){ur(t.currentTarget)||(t.preventDefault(),t.stopPropagation(),v(t.currentTarget,e,t.clientX,t.clientY))},onKeyDown(t){(t.key===`ContextMenu`||t.key===`F10`&&t.shiftKey)&&(t.preventDefault(),t.stopPropagation(),v(t.currentTarget,e))},onPointerDown(t){g(),m.current=void 0;let n=t.currentTarget;if(!t.isPrimary||t.pointerType===`mouse`||t.button!==0||ur(n))return;let{pointerId:r,clientX:i,clientY:a}=t,o=n.closest(`.jingshen-transcript`),s=o?.scrollTop;p.current={pointerId:r,x:i,y:a,timer:window.setTimeout(()=>{n.isConnected&&!ur(n)&&s===o?.scrollTop&&(m.current=n,v(n,e,i,a))},440)}},onPointerMove(e){let t=p.current;t&&(e.pointerId!==t.pointerId||Math.hypot(e.clientX-t.x,e.clientY-t.y)>9)&&g()},onPointerUp:g,onPointerCancel:g,onPointerLeave:g,onMouseDownCapture(e){m.current===e.currentTarget&&e.preventDefault()},onClickCapture(e){e.detail&&m.current===e.currentTarget&&(e.preventDefault(),e.stopPropagation(),m.current=void 0)}}),x=e=>/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-more`,title:`消息操作`,"aria-label":`消息操作`,"aria-haspopup":`menu`,"aria-expanded":h?.id===e.id,"aria-controls":h?.id===e.id?d:void 0,onClick:t=>v(t.currentTarget.closest(`article`),e),children:/* @__PURE__ */ (0,i.jsxs)(`svg`,{width:`17`,height:`14`,viewBox:`0 0 20 12`,fill:`currentColor`,"aria-hidden":`true`,children:[/* @__PURE__ */ (0,i.jsx)(`circle`,{cx:`4`,cy:`6`,r:`1.6`}),/* @__PURE__ */ (0,i.jsx)(`circle`,{cx:`10`,cy:`6`,r:`1.6`}),/* @__PURE__ */ (0,i.jsx)(`circle`,{cx:`16`,cy:`6`,r:`1.6`})]})}),S=e=>{if(e.key===`Escape`||e.key===`Tab`){_(),e.key===`Escape`&&e.preventDefault(),e.stopPropagation();return}let t=[...e.currentTarget.querySelectorAll(`button:not(:disabled)`)],n=t.indexOf(document.activeElement),r=e.key===`ArrowDown`||e.key===`ArrowRight`,i=e.key===`ArrowUp`||e.key===`ArrowLeft`,a=e.key===`Home`?0:e.key===`End`?t.length-1:r||i?(n+(r?1:-1)+t.length)%t.length:void 0;a!==void 0&&(e.stopPropagation(),e.preventDefault(),t[a]?.focus())},C=async()=>{if(h&&l){_();try{await navigator.clipboard.writeText(h.text)}catch{l.anchor.isConnected&&(dr(l.anchor),c(`正文已选中，请用系统菜单复制。`))}}};return{menu:n&&l&&h&&/* @__PURE__ */ (0,i.jsxs)(`div`,{ref:f,id:d,role:`menu`,"aria-label":`消息操作`,className:`jingshen-message-menu`,onKeyDown:S,onContextMenu:e=>e.preventDefault(),children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,role:`menuitem`,disabled:!r,onClick:()=>{u(void 0),o(h)},children:[/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`18`,height:`18`,viewBox:`0 0 20 20`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M8 4 2 9l6 5V10c5 0 8 2 10 6 0-6-3-9-10-9Z`})}),`回复`]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,role:`menuitem`,onClick:()=>void C(),children:`复制`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,role:`menuitem`,onClick:()=>{_(),dr(l.anchor)},children:`选择文字`}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-reaction-options`,role:`group`,"aria-label":`表情回应`,children:ar.map(e=>{let t=h.reactions?.some(t=>t.author===`owner`&&t.emoji===e)??!1;return/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,role:`menuitemcheckbox`,"aria-checked":t,"aria-label":`${t?`撤回我的回应`:`回应`} ${e}`,disabled:!a,onClick:()=>{_(),s(h.id,t?null:e)},children:e},e)})})]}),bind:b,trigger:x}}function ti(e){return e<1024?e+` B`:e<1024**2?(e/1024).toFixed(1)+` KiB`:(e/1024**2).toFixed(1)+` MiB`}let ni={image:`图片`,video:`视频`,audio:`音频`,text:`文本`,pdf:`PDF`,download:`文件`};function ri({messageId:e,index:t,name:n,close:r}){let a=(0,y.useRef)(null),c=(0,y.useId)(),[l,u]=(0,y.useState)(),[d,f]=(0,y.useState)(),[p,m]=(0,y.useState)(``),[h,g]=(0,y.useState)(0);(0,y.useEffect)(()=>{let e=a.current;return e.showModal(),()=>e.close()},[]),(0,y.useEffect)(()=>{let n=new AbortController,r=AbortSignal.any([n.signal,AbortSignal.timeout(2e4)]);return u(void 0),f(void 0),m(``),(async()=>{let n=await s(`/personal-spirit/api/file`,{signal:r,method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({messageId:e,index:t})}),i=await n.json().catch(()=>void 0);if(!n.ok)throw Error(n.status===401?`登录已过期，请重新连接。`:i?.error||`暂时无法打开文件。`);if(!i||typeof i.ticket!=`string`||!/^[a-f0-9]{48}$/u.test(i.ticket)||!Object.hasOwn(ni,i.view)||!Number.isSafeInteger(i.bytes)||i.bytes<0)throw Error(`文件信息不完整。`);let a=i;if(r.throwIfAborted(),u(a),a.view===`text`){if(!a.bytes){f(``);return}let e=await s(`/personal-spirit/files/`+a.ticket+`/preview`,{signal:r,headers:{Range:`bytes=0-131071`}});if(!e.ok||Number(e.headers.get(`content-length`))>131072)throw Error(`文件已变化或暂时无法预览。`);let t=await e.arrayBuffer();r.throwIfAborted();try{f(new TextDecoder(`utf-8`,{fatal:!0}).decode(t,{stream:t.byteLength<a.bytes}))}catch{throw Error(`无法用 UTF-8 显示，请下载原件。`)}}})().catch(e=>{n.signal.aborted||m(r.aborted?`打开文件超时。`:e.message)}),()=>n.abort()},[e,t,h]);let _=e=>o(`/personal-spirit/files/`+l.ticket+`/`+e),v=()=>m(`当前浏览器无法播放或显示此文件，访问也可能已过期。可重新打开或下载原件。`);return/* @__PURE__ */ (0,i.jsxs)(`dialog`,{ref:a,className:`jingshen-preview`,"aria-labelledby":c,onPointerDown:e=>e.stopPropagation(),onContextMenu:e=>e.stopPropagation(),onKeyDown:e=>e.stopPropagation(),onCancel:e=>{e.preventDefault(),r()},children:[/* @__PURE__ */ (0,i.jsxs)(`header`,{children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{id:c,children:n}),l&&/* @__PURE__ */ (0,i.jsxs)(`small`,{children:[ni[l.view],` · `,ti(l.bytes)]})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,"aria-label":`关闭文件预览`,onClick:r,children:`×`})]}),/* @__PURE__ */ (0,i.jsx)(`section`,{children:p?/* @__PURE__ */ (0,i.jsxs)(`div`,{role:`alert`,children:[p,/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>g(e=>e+1),children:`重新打开`})]}):!l||l.view===`text`&&d===void 0?/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:`正在读取会话文件…`}):l.view===`text`?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`pre`,{dir:`auto`,children:d||`空文件`}),l.bytes>131072&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:`仅预览前 128 KiB。下载可查看全文。`})]}):l.view===`image`?/* @__PURE__ */ (0,i.jsx)(`img`,{alt:n,src:_(`preview`),onError:v}):l.view===`video`?/* @__PURE__ */ (0,i.jsx)(`video`,{playsInline:!0,controls:!0,preload:`metadata`,src:_(`preview`),onError:v}):l.view===`audio`?/* @__PURE__ */ (0,i.jsx)(`audio`,{controls:!0,preload:`metadata`,src:_(`preview`),onError:v}):l.view===`pdf`?/* @__PURE__ */ (0,i.jsx)(`a`,{href:_(`preview`),target:`_blank`,rel:`noopener noreferrer`,children:`在浏览器中打开 PDF ↗`}):/* @__PURE__ */ (0,i.jsx)(`p`,{children:`此格式暂不支持预览，下载后可用设备上的应用打开。`})}),l&&/* @__PURE__ */ (0,i.jsxs)(`footer`,{children:[/* @__PURE__ */ (0,i.jsx)(`span`,{children:`主会话 · 当前版本`}),/* @__PURE__ */ (0,i.jsx)(`a`,{href:_(`download`),download:l.name,children:`下载原件`})]})]})}function ii({row:e,files:t}){let[n,r]=(0,y.useState)(),a=[],o=0;for(let{from:n,through:s,label:c,index:l}of t.links)!t.cards[l]||n<o||s>e.text.length||(a.push(e.text.slice(o,n),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-file-link`,onClick:()=>r(l),children:c},n)),o=s);return/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-message-text`,dir:`auto`,children:[a,e.text.slice(o)]}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-files`,children:t.cards.map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`jingshen-file`,onClick:()=>r(t),"aria-label":`打开文件 `+e.name,children:[/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`25`,height:`29`,viewBox:`0 0 24 28`,stroke:`currentColor`,strokeWidth:`1.5`,strokeLinejoin:`round`,fill:`none`,"aria-hidden":`true`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M3 2h11l7 7v17H3zM14 2v7h7M7 14h10M7 19h7`})}),/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{dir:`auto`,children:e.name}),/* @__PURE__ */ (0,i.jsxs)(`small`,{children:[e.description||(e.presented?`会话交付`:`会话文件`),` · 打开`]})]}),/* @__PURE__ */ (0,i.jsx)(`span`,{"aria-hidden":`true`,children:`›`})]},t))}),n!==void 0&&t.cards[n]&&/* @__PURE__ */ (0,i.jsx)(ri,{messageId:e.id,index:n,name:t.cards[n].name,close:()=>r(void 0)})]})}let ai={idle:`在线`,thinking:`在思考`,working:`工作中`,observing:`在看画面`,phone:`通话中`,sleep:`休息中`,paused:`已暂停`,stopped:`已停止`},oi={smile:`smile`,wave:`smile`,thoughtful:`curious`,excited:`surprise`,sad:`sad`},si=new Intl.DateTimeFormat(`zh-CN`,{month:`long`,day:`numeric`}),ci=new Intl.DateTimeFormat(`zh-CN`,{hour:`2-digit`,minute:`2-digit`}),li=e=>`dsh-jingshen-read:${e}`,ui=e=>e instanceof Error?e.message:String(e);var di=class extends Error{status;constructor(e,t){super(t),this.status=e}};async function ea(e,t,n){let r=AbortSignal.timeout(15e3),i=await s(`/personal-spirit/api/${e}`,{signal:n?AbortSignal.any([n,r]):r,...t===void 0?{}:{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify(t)}}),a=await i.json().catch(()=>void 0);if(!i.ok){let e=a&&typeof a==`object`&&`error`in a&&typeof a.error==`string`?a.error:`HTTP ${i.status}`;throw new di(i.status,e)}if(a===void 0)throw Error(`宿主返回了无法读取的数据。`);return a}let ta=e=>({...e instanceof di?{status:e.status}:{},message:ui(e)}),na=e=>e?.status!==403&&e?.status!==401;function ra(e){if(!e||typeof e.mainId!=`string`||!Number.isSafeInteger(e.cursor)||!Array.isArray(e.messages)||e.messages.some(e=>!sr(e)||typeof e.at!=`string`||e.reactions!==void 0&&!or(e.reactions)||e.replyTo!==void 0&&(!e.replyTo||typeof e.replyTo.id!=`string`||(`unavailable`in e.replyTo?e.replyTo.unavailable!==!0:!sr(e.replyTo))))||e.reactionCursor!==void 0&&(!Number.isSafeInteger(e.reactionCursor)||e.reactionCursor<0)||e.reactionUpdates!==void 0&&(!Array.isArray(e.reactionUpdates)||e.reactionUpdates.some(e=>!e||typeof e.id!=`string`||!or(e.reactions)))||e.deliveryIssue!==void 0&&typeof e.deliveryIssue!=`string`||!e.presence||!Object.hasOwn(ai,e.presence.activity?.kind))throw Error(`通讯记录格式无法读取。`);return e}function ia(e,t){if(!t?.length)return e;let n=new Map(t.map(e=>[e.id,e.reactions])),r=e=>n.has(e.id)?{...e,reactions:n.get(e.id)}:e;return{...e,messages:e.messages.map(r),located:e.located&&r(e.located)}}function aa(e,t){if(!t.length)return e;let n=new Map(e.map(e=>[e.id,e]));for(let e of t)n.set(e.id,e);return[...n.values()].sort((e,t)=>e.cursor-t.cursor)}function oa(e){try{let t=localStorage.getItem(li(e)),n=t===null?void 0:Number(t);return Number.isSafeInteger(n)&&n>=0?n:void 0}catch{}}function sa(e,t){try{localStorage.setItem(li(e),String(t))}catch{}}function ca(e){let[t,n]=(0,y.useState)(),[r,i]=(0,y.useState)(),[a,o]=(0,y.useState)(),[s,c]=(0,y.useState)(!1),[l,u]=(0,y.useState)(0),[d,f]=(0,y.useState)(0),[p,m]=(0,y.useState)(),h=(0,y.useRef)(void 0),g=(0,y.useRef)(void 0),_=(0,y.useRef)(void 0),v=e=>{g.current=e,n(e)},b=e=>{let t=ta(e);return na(t)||(v(),i(t),f(0),m(void 0)),t},x=(0,y.useCallback)(()=>{if(!g.current)return;let{mainId:e,cursor:t}=g.current;h.current={sessionId:e,cursor:t},sa(e,t),f(0)},[]),S=(0,y.useCallback)(()=>u(e=>e+1),[]);(0,y.useEffect)(()=>{let e=()=>{document.hidden||S()};return document.addEventListener(`visibilitychange`,e),window.addEventListener(`online`,S),()=>{document.removeEventListener(`visibilitychange`,e),window.removeEventListener(`online`,S)}},[S]),(0,y.useEffect)(()=>{let t=new AbortController,n,r=async()=>{try{let e=g.current,a=e?.reactionCursor===void 0?``:`&reactionsAfter=${e.reactionCursor}`,o=ra(await ea(`chat${e?`?after=${e.cursor}&limit=50${a}`:`?limit=40`}`,void 0,t.signal));if(t.signal.aborted)return;if(e&&o.mainId!==e.mainId){if(v(),m(void 0),o=ra(await ea(`chat?limit=40`,void 0,t.signal)),t.signal.aborted)return}else if(e&&(g.current?.mainId!==e.mainId||(g.current.reactionCursor??0)<(e.reactionCursor??0))){S();return}let s=g.current,c=s?.mainId===o.mainId,l=c?ia({...o,messages:aa(s.messages,o.messages),located:s.located,hasMore:s.hasMore,nextBefore:s.nextBefore},o.reactionUpdates):o;v(l),i(void 0);let u=c&&o.messages.findLast(e=>e.author===`spirit`&&e.cursor>s.cursor);u&&m({duration:Math.max(700,Math.min(2400,u.text.length*30))}),h.current?.sessionId!==o.mainId&&(h.current={sessionId:o.mainId,cursor:oa(o.mainId)??o.cursor});let d=h.current.cursor;if(f(l.messages.filter(e=>e.author===`spirit`&&e.cursor>d).length),c&&o.hasMore&&o.messages.length&&o.cursor>(e?.cursor??0)){n=window.setTimeout(()=>void r(),50);return}}catch(e){t.signal.aborted||i(b(e))}t.signal.aborted||(n=window.setTimeout(()=>void r(),e?1600:6e3))};return r(),()=>{t.abort(),n!==void 0&&window.clearTimeout(n)}},[e,l]),(0,y.useEffect)(()=>(o(void 0),c(!1),()=>{_.current?.abort(),_.current=void 0}),[t?.mainId]);let C=(e,t)=>{e.reactionCursor!==void 0&&e.reactionCursor<(t.reactionCursor??0)?(v({...t,reactionCursor:e.reactionCursor}),S()):v(t)};return{data:t,error:r,unread:d,refresh:S,acknowledge:x,loadOlder:async()=>{let e=g.current;if(!e?.hasMore||e.nextBefore===null||_.current)return!1;let t=new AbortController;_.current=t,o(void 0),c(!0);try{let n=ra(await ea(`chat?before=${e.nextBefore}&limit=40`,void 0,t.signal)),r=g.current;if(t.signal.aborted||r?.mainId!==n.mainId||n.mainId!==e.mainId)return!1;let i=aa(n.messages,r.messages),a=i.some(e=>e.id===r.located?.id)?void 0:r.located;return C(n,{...r,messages:i,located:a,hasMore:n.hasMore,nextBefore:n.nextBefore}),!0}catch(e){return t.signal.aborted||o(b(e).message),!1}finally{_.current===t&&(_.current=void 0),t.signal.aborted||c(!1)}},olderBusy:s,olderError:a,publication:p,locate:async(e,t)=>{let n=g.current;if(!n||t.aborted)return!1;let r=t=>t?.id===e.id&&t.cursor===e.cursor&&t.author===e.author&&t.source.sessionId===e.source.sessionId;if(r(n.located)||n.messages.some(r))return!0;let i=ra(await ea(`chat?before=${e.cursor+1}&limit=1`,void 0,t)),a=g.current;if(t.aborted||a?.mainId!==n.mainId)return!1;let o=i.messages[0];if(i.mainId!==a.mainId||!r(o)){let t=t=>t.replyTo?.id===e.id?{...t,replyTo:{id:e.id,unavailable:!0}}:t;throw v({...a,messages:a.messages.map(t),located:a.located&&t(a.located)}),Error(`原消息已撤回或不可用。`)}return a.messages.some(r)||C(i,{...a,located:o}),!0},failed:b}}function la({name:e}){return/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`18`,height:`18`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.65`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:{arrow:`m14 6-6 6 6 6 M8 12h12`,chevron:`m8 10 4 4 4-4`,settings:`M4 7h16M4 17h16M8 4v6m8 4v6`,minus:`M5 12h14`,send:`m21 3-7 18-3.5-7.5L3 10l18-7ZM10.5 13.5 21 3`,model:`M8 3h8v4h4v10h-4v4H8v-4H4V7h4V3Zm1 7h6v4H9v-4Z`,chat:`M20 11.5a7.8 7.8 0 0 1-8 7.5H5l1.8-2.6A7.14 7.14 0 0 1 4 11.5 7.8 7.8 0 0 1 12 4a7.8 7.8 0 0 1 8 7.5ZM9 12h.01m3 0h.01m3 0h.01`,history:`M3 12a9 9 0 1 1 2.7 6.4M3 12V6m0 6h6m3-4v4l2.5 1.5`}[e]})})}function ua(e,t){let n=new Date(e);return Number.isFinite(+n)?t.format(n):``}function da(e){let t=e?.activity;if(t?.media?.kind===`video`&&t.media.state===`playing`)return`video`;if(t?.media?.state===`observing`)return`observing`;switch(t?.kind){case`thinking`:return`thinking`;case`working`:return`working`;case`observing`:return`observing`;case`sleep`:return`sleep`;case`paused`:return`paused`;case`stopped`:return`stopped`;case`idle`:return t.until?`resting`:`idle`;default:return`idle`}}function eo(e){let[t,n]=(0,y.useState)({left:0,right:0});return(0,y.useLayoutEffect)(()=>{let t=e.current,r=t?.closest(`[data-shell-overlay]`),i=r?.parentElement?.querySelector(`[data-rightbar-col]`),a=i?.previousElementSibling;if(!t||!r||!i||!a)return;let o=()=>{let e=r.getBoundingClientRect(),t=a.getBoundingClientRect(),i=Math.max(0,Math.round(t.left-e.left)),o=Math.max(0,Math.round(e.right-t.right));n(e=>e.left===i&&e.right===o?e:{left:i,right:o})},s=window.visualViewport,c=()=>{s&&s.scale===1&&(t.style.setProperty(`--jingshen-visible-height`,`${s.height}px`),t.style.setProperty(`--jingshen-keyboard-inset`,`${Math.max(0,window.innerHeight-s.height-s.offsetTop)}px`))};o(),c();let l=new ResizeObserver(o);return l.observe(r),l.observe(a),s?.addEventListener(`resize`,c),s?.addEventListener(`scroll`,c),()=>{l.disconnect(),s?.removeEventListener(`resize`,c),s?.removeEventListener(`scroll`,c)}},[e]),t}let to=Symbol.for(`dsh-jingshen.temporary-reading.v1`);function no(){return document}function ro({retainReading:e,hideLauncher:t,renderManagement:n,renderModels:r,renderNativeInteractions:a,openSource:o,saveBreezeKey:s,onMainId:l,openSignal:u}){let[d,f]=(0,y.useState)(`closed`),[p,m]=(0,y.useState)({text:``}),h=(0,y.useRef)(null),[g,_]=(0,y.useState)(!1),[b,x]=(0,y.useState)(),S=(0,y.useRef)(void 0),[C,w]=(0,y.useState)(),[T,E]=(0,y.useState)(!1),[D,O]=(0,y.useState)(),[k,A]=(0,y.useState)(),[j,M]=(0,y.useState)(!0),[P,F]=(0,y.useState)(0),[I,L]=(0,y.useState)(),R=(0,y.useRef)(void 0),[z,B]=(0,y.useState)(``),H=(0,y.useRef)(void 0),U=(0,y.useRef)(!1),te=(0,y.useRef)(void 0),ne=(0,y.useRef)(null),re=(0,y.useRef)(null),ie=(0,y.useRef)(null),ae=(0,y.useRef)(null),oe=(0,y.useRef)(null),se=(0,y.useRef)(!1),ce=(0,y.useRef)(!1),le=(0,y.useRef)(u),ue=(0,y.useRef)(void 0),W=(0,y.useId)(),G=d!==`closed`,de=ca(G),{data:K,error:q,unread:et,acknowledge:tt,refresh:nt,publication:rt}=de,at=(0,y.useRef)({}),ot=(0,y.useRef)(void 0),J=(0,y.useRef)(void 0),st=(0,y.useRef)(void 0);(0,y.useLayoutEffect)(()=>{if(!e)return;let t=no(),n=t[to];return delete t[to],n&&n.until>=Date.now()&&(st.current=n),()=>{if(!J.current)return;let e={...J.current,until:Date.now()+1800};t[to]=e,setTimeout(()=>{t[to]===e&&delete t[to]},1800)}},[e]),(0,y.useLayoutEffect)(()=>{if((q||d!==`closed`||t)&&(st.current=void 0),st.current&&K?.mainId){let e=st.current;st.current=void 0,e.owner===K.mainId&&e.until>=Date.now()&&(at.current=e.location,f(e.mode))}(q||ot.current?.owner!==K?.mainId)&&(ot.current=void 0),d!==`manage`&&d!==`closed`&&(at.current={}),J.current=K&&!q&&!t&&(d===`manage`||d===`chat`)?{owner:K.mainId,mode:d,location:at.current,until:0}:void 0},[K?.mainId,q,t,d]);let ct=[...et?[`${et} 条未读`]:[],...P?[`${P} 项需要处理`]:[]],{left:lt,right:ut}=eo(ne),dt=K?.presence.activity.kind,en=dt===`paused`||dt===`stopped`;(0,y.useEffect)(()=>{na(q)||(f(e=>e===`closed`?e:`chat`),A(void 0),F(0))},[q]);let tn=!!K&&!q&&!en,Y=d===`phone`,nn=it({inPhone:Y,callInProgress:D?.phase===`connecting`||D?.connected===!0,callId:D?.callId,mainId:K?.mainId,paused:!tn,open:k===`vision`,panelId:`${W}-vision`,onToggle:()=>di(`vision`),onClose:()=>A(e=>e===`vision`?void 0:e)}),rn=K?.presence.activity.media,an=nn.watching||rn?.kind===`video`&&rn.state===`playing`,on=q?`idle`:an&&!en?`video`:da(K?.presence),sn=q?na(q)?`连接中断`:`需要授权`:on===`video`?`在看视频`:on===`resting`?`发呆中`:dt?ai[dt]:`正在连接`,cn=q?void 0:K?.presence.activity.label,ln=ee(ne,K?.mainId,en?void 0:K?.presence.expressions,ea,nt),un=!K?.presence.expressions&&K?.presence.expression,dn=Y&&D?.connected===!0&&!en&&!q,er=un&&Date.parse(un.until)>Date.now()?oi[un.kind]:void 0,tr=!en&&!q&&(Y?dn&&!!D?.speaking:!!I),nr=d===`chat`&&!Y,rr=K?.cursor,X=tn&&K.reactionCursor!==void 0,ar=async(e,t)=>{if(!X||g)return;let n=te.current?.signal;_(!0),B(``);try{let r=await ea(`chat/reaction`,{messageId:e,emoji:t},n);if(r.id!==e||!or(r.reactions))throw Error(`宿主尚未确认这次回应。`);n?.aborted||nt()}catch(e){n?.aborted||B(de.failed(e).message)}finally{n?.aborted||_(!1)}},sr=e=>{m(t=>({text:t.text,reply:e})),w(void 0),h.current?.focus({preventScroll:!0})},ur=K?.located?[K.located,...K.messages]:K?.messages??[],dr=ei({mainId:K?.mainId,messages:ur,enabled:nr&&!!K,canSend:X,canReact:X&&!g,onReply:sr,onReact:ar,onNotice:B}),ti=nr&&j&&!dr.menu;(0,y.useLayoutEffect)(()=>{let e=new AbortController;return te.current=e,H.current=void 0,U.current=!1,m({text:``}),E(!1),_(!1),w(void 0),B(``),x(void 0),()=>e.abort()},[K?.mainId]),(0,y.useEffect)(()=>()=>S.current?.abort(),[K?.mainId,nr]),(0,y.useEffect)(()=>{if(!rt||R.current===rt||Y){(Y||!rt)&&(R.current=rt,L(void 0));return}R.current=rt,L(rt);let e=window.setTimeout(()=>L(void 0),rt.duration);return()=>window.clearTimeout(e)},[rt,Y]),(0,y.useEffect)(()=>{K?.mainId&&l?.(K.mainId)},[K?.mainId,l]),(0,y.useEffect)(()=>{le.current!==u&&(le.current=u,M(!0),f(`chat`),A(void 0),O(void 0))},[u]),(0,y.useEffect)(()=>{d===`chat`&&se.current?(se.current=!1,oe.current?.focus({preventScroll:!0})):d===`closed`?(ce.current&&ie.current?.focus({preventScroll:!0}),ce.current=!1):re.current?.focus({preventScroll:!0})},[d]),(0,y.useEffect)(()=>{ti&&!document.hidden&&tt()},[ti,rr,tt]),(0,y.useEffect)(()=>{let e=()=>{ti&&!document.hidden&&tt()};return document.addEventListener(`visibilitychange`,e),()=>document.removeEventListener(`visibilitychange`,e)},[ti,tt]),(0,y.useLayoutEffect)(()=>{let e=ae.current;if(e){if(ue.current&&!de.olderBusy){let{top:t,height:n}=ue.current;ue.current=void 0,e.scrollTop=e.scrollHeight-n+t}else ti&&(e.scrollTop=e.scrollHeight)}},[ti,K?.messages,p.reply,de.olderBusy]),(0,y.useLayoutEffect)(()=>{if(!b||!ae.current)return;let e=[...ae.current.querySelectorAll(`[data-message-id]`)].find(e=>e.dataset.messageId===b.id);if(!e)return;e.focus({preventScroll:!0}),e.scrollIntoView?.({block:e.offsetHeight>ae.current.clientHeight?`start`:`center`});let t=window.setTimeout(()=>x(void 0),2200);return()=>window.clearTimeout(t)},[b]);let ni=()=>{ce.current=!0,f(`closed`),O(void 0),A(void 0)},ri=()=>{M(!0),f(`chat`)},li=()=>{Y&&(O(void 0),se.current=!0),A(void 0),f(`chat`)},di=e=>A(t=>t===e?void 0:e),ta=async e=>{let t=at.current,n=K?.mainId;e!==n&&await o(e),d===`manage`&&n&&t.activity?.scope&&(ot.current={owner:n,address:t}),e===n?ri():ni()},ra=async e=>{B(``);try{await ta(e)}catch(e){B(ui(e))}},ia=async e=>{S.current?.abort();let t=new AbortController;S.current=t,B(``);try{await de.locate(e,t.signal)&&!t.signal.aborted&&(M(!1),x({...e}))}catch(e){t.signal.aborted||B(de.failed(e).message)}},aa=async()=>{let e=p.text.trim(),t=p.reply?.id;if(!e||!tn||U.current||t&&!X)return;let n=te.current?.signal;(H.current?.text!==e||H.current.replyTo!==t)&&(H.current={requestId:c(),text:e,replyTo:t}),U.current=!0,E(!0),w(void 0);try{let e=await ea(`chat`,H.current,n);if(n?.aborted)return;if(!e.accepted)throw Error(`宿主尚未接收这条消息。`);m(e=>e===p?{text:``}:e.reply===p.reply?{text:e.text}:e),H.current=void 0,M(!0),nt()}catch(e){n?.aborted||w(de.failed(e).message)}finally{n?.aborted||(U.current=!1,E(!1))}},oa=e=>{if(e.key===`Escape`){if(e.preventDefault(),e.stopPropagation(),k){let t=e.currentTarget.querySelector(`button[aria-controls="${W}-${k}"]`);A(void 0),t?.focus({preventScroll:!0})}else d===`chat`?p.reply?sr():ni():li()}},sa=async()=>{let e=ae.current;e&&(ue.current={top:e.scrollTop,height:e.scrollHeight}),M(!1),await de.loadOlder()||(ue.current=void 0)},ro=(e,t)=>{if(!K)return null;let n=ua(e.at,si),r=n&&(t<=0||n!==ua(K.messages[t-1].at,si)),a=e.source.sessionId!==K.mainId;return/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[r&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-date`,children:/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[t<0&&`原消息 · `,n]})}),/* @__PURE__ */ (0,i.jsxs)(`article`,{className:`jingshen-message`,"data-author":e.author,"data-message-id":e.id,"data-located":b?.id===e.id||void 0,tabIndex:-1,"aria-label":e.author===`owner`?`我的消息`:`精神的消息`,"aria-keyshortcuts":`Shift+F10`,...dr.bind(e),children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-bubble`,children:[e.replyTo&&/* @__PURE__ */ (0,i.jsx)(cr,{target:e.replyTo,mainId:K.mainId,locate:ia}),Array.isArray(e.files?.cards)&&e.files.cards.length>0&&Array.isArray(e.files.links)&&e.author===`spirit`&&!a?/* @__PURE__ */ (0,i.jsx)(ii,{row:e,files:e.files}):/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-message-text`,dir:`auto`,children:e.text})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-message-meta`,children:[/* @__PURE__ */ (0,i.jsx)(lr,{row:e,enabled:X&&!g,react:ar}),a&&/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`jingshen-source`,onClick:()=>void ra(e.source.sessionId),children:[e.source.title||`查看来源会话`,` `,/* @__PURE__ */ (0,i.jsx)(`span`,{"aria-hidden":`true`,children:`↗`})]}),/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:e.at,children:ua(e.at,ci)}),dr.trigger(e)]})]})]},e.id)};return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-dock`,ref:ne,"data-active-call":Y||void 0,style:{"--jingshen-work-left":`${lt}px`,"--jingshen-work-right":`${ut}px`},children:[/* @__PURE__ */ (0,i.jsxs)(`style`,{children:[`.jingshen-dock {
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
.jingshen-window[data-view="manage"] { width: min(844px, calc(100% - var(--anchor) - 60px)); height: min(780px, calc(100% - 132px)); }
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
.jingshen-message {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: fit-content;
  max-width: 89%;
  margin: 0 0 9px;
  border-radius: 12px;
  scroll-margin-block: 12px;
}
.jingshen-message[data-author="owner"] { align-items: flex-end; margin-inline-start: auto; }
.jingshen-message:has(.jingshen-more[aria-expanded="true"]) .jingshen-bubble { box-shadow: 0 0 0 3px #7988d64d; }
.jingshen-message[data-located] .jingshen-bubble {
  outline: 2px solid #6973d7;
  outline-offset: 2px;
  box-shadow: 0 0 0 6px #9298e332;
}
.jingshen-bubble {
  min-width: 24px;
  max-width: 100%;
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
.jingshen-message-text { user-select: text; -webkit-user-select: text; }
.jingshen-message[data-author="owner"] .jingshen-bubble {
  background: #4a53a9;
  border-color: #454fa5;
  border-radius: 15px 4px 15px 15px;
  color: #fff;
}
.jingshen-message-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  max-width: 100%;
  gap: 3px 6px;
  margin-top: 3px;
  color: #646f8d;
  font-size: 10px;
}
.jingshen-message[data-author="owner"] .jingshen-message-meta { justify-content: flex-end; }
.jingshen-message-meta button {
  padding: 1px 4px;
  border: none;
  background: #e9edf8;
  border-radius: 4px;
  font-size: 10px;
  color: #4b5690;
}
.jingshen-message-meta button:hover:not(:disabled) { background: #e0e6f8; }
.jingshen-message-meta .jingshen-source { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jingshen-message-meta .jingshen-more {
  display: grid;
  place-items: center;
  width: 28px;
  height: 24px;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
}
.jingshen-message-meta .jingshen-reaction {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  min-height: 26px;
  border: 1px solid #d5def3;
  border-radius: 20px;
  font-size: 12px;
  background: #fff;
  color: #494f73;
}
.jingshen-message-meta .jingshen-reaction[data-by="owner"] { background: #e7ebff; border-color: #bcc4f3; color: var(--navy); }
.jingshen-window .jingshen-quote {
  display: block;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  padding: 6px 10px;
  margin-bottom: 7px;
  white-space: normal;
  text-align: left;
  color: #445181;
  background: #edf1fc;
  border: none;
  border-inline-start: 3px solid #7988d6;
  border-radius: 3px 9px 9px 3px;
  font-size: 12px;
  line-height: 1.5;
}
.jingshen-quote strong, .jingshen-quote > span {
  display: block;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.jingshen-quote strong { font-weight: 600; }
.jingshen-message[data-author="owner"] .jingshen-quote {
  color: #f4f6ff;
  background: #373e8d;
  border-color: #c0cbff;
}
.jingshen-window button.jingshen-quote:hover strong { text-decoration: underline; text-underline-offset: 2px; }
.jingshen-message[data-author="owner"] .jingshen-quote:focus-visible { outline-color: white; }
.jingshen-reply-preview { display: flex; gap: 4px; align-items: center; padding-bottom: 7px; }
.jingshen-reply-preview .jingshen-quote { margin: 0; flex: 1; }
.jingshen-sending { color: var(--muted); font-size: 12px; }
.jingshen-message-menu {
  position: absolute;
  z-index: 6;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  width: min(288px, calc(100% - 16px));
  max-height: calc(100% - 16px);
  padding: 6px;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid #cdd6ee;
  border-radius: 17px;
  background: #fff;
  box-shadow: 0 8px 28px #25366030, 0 2px 6px #37477c14;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
}
.jingshen-message-menu button {
  display: flex;
  gap: 5px;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  padding: 0 2px;
  background: transparent;
  border: none;
  border-radius: 10px;
  color: var(--ink);
  font-size: 14px;
}
.jingshen-message-menu button:first-child { color: var(--navy); font-weight: 600; }
.jingshen-message-menu button:disabled { opacity: .5; }
.jingshen-message-menu button[aria-checked="true"] { background: #e1e6ff; box-shadow: inset 0 0 0 1px #acb8f4; }
.jingshen-message-menu button:not(:disabled):hover { background: #edf1fc; }
.jingshen-message-menu button:focus-visible { outline-offset: -2px; }
.jingshen-reaction-options {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  grid-column: 1/-1;
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px solid var(--line);
}
.jingshen-reaction-options button { font: 21px/1 "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif; }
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
.jingshen-compose p, .jingshen-notice {
  margin: 6px 2px 0;
  color: #934929;
  font-size: 12px;
  max-height: 6em;
  overflow-y: auto;
  overflow-wrap: anywhere;
}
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
@media (pointer: coarse) {
  .jingshen-message:not([data-selecting]), .jingshen-message:not([data-selecting]) .jingshen-message-text {
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
  .jingshen-message-meta .jingshen-more { width: 36px; height: 32px; }
  .jingshen-message-meta .jingshen-reaction { min-height: 32px; }
  .jingshen-message-menu button { min-height: 44px; }
}
@media (max-width: 370px) {
  .jingshen-window .jingshen-header { gap: 6px; padding-inline: 9px; }
  .jingshen-window .jingshen-header-avatar { width: 34px; height: 34px; }
  .jingshen-window .jingshen-header-actions { gap: 0; }
  .jingshen-header-actions .jingshen-icon { width: 36px; }
}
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
.spirit-voice-options {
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
.spirit-voice-options :is(button, select) {
  max-width: 100%;
  padding: 3px 8px;
  min-height: 28px;
  border: 1px solid #dce4f6;
  border-radius: 7px;
  background: #f7f9ff;
  color: #394889;
  font: inherit;
}
.spirit-voice-options button:hover:not(:disabled) { background: #e7edff; }
.spirit-voice-options button:disabled { opacity: .6; }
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
`,`/* All camera, screen and film choices share the same inline permission surface. */
.jingshen-window[data-phone] {
  --call-header: 68px;
  --call-pad-top: 0px;
  --call-pad-bottom: 0px;
  --call-pad-start: 0px;
  --call-pad-end: 0px;
}
.jingshen-window[data-phone] .jingshen-header {
  flex: none;
  height: calc(var(--call-header) + var(--call-pad-top));
  padding-block: calc(var(--call-pad-top) + 6px) 6px;
}
.jingshen-window[data-phone] .jingshen-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.jingshen-window[data-phone] .jingshen-icon svg { width: 21px; height: 21px; }
.jingshen-window[data-phone]:not([data-video]) { container: call-window / size; }
@container call-window (min-width: 700px) {
  .jingshen-window:has(.spirit-vision-controls:not([hidden])) .jingshen-call-scene {
    padding-inline-end: min(370px, 50cqw);
  }
}
@container call-window (max-width: 699px) and (min-height: 650px) {
  .jingshen-window:has(.spirit-vision-controls:not([hidden])) .jingshen-window-main { margin-top: min(286px, 42cqh); }
  .jingshen-window:has(.spirit-vision-controls:not([hidden]) fieldset) .jingshen-window-main { margin-top: min(410px, 55cqh); }
}
.spirit-vision-controls {
  position: absolute;
  z-index: 6;
  inset: calc(var(--call-header) + var(--call-pad-top) + 6px) calc(var(--call-pad-end) + 12px) auto calc(var(--call-pad-start) + 12px);
  width: min(352px, calc(100% - var(--call-pad-start) - var(--call-pad-end) - 24px));
  margin-inline-start: auto;
  max-height: calc(100% - var(--call-header) - var(--call-pad-top) - var(--call-pad-bottom) - 18px);
  padding: 10px 16px 16px;
  overflow: auto;
  overflow-wrap: anywhere;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  color: var(--muted);
  background: #fff;
  border: 1px solid #dbe0f3;
  border-radius: 22px;
  box-shadow: 0 22px 55px -15px #24335938, 0 4px 14px -2px #32396118;
  text-align: start;
  font-size: 13px;
  line-height: 1.6;
  color-scheme: light;
}
.spirit-vision-controls > * { min-width: 0; }
.spirit-vision-controls p { margin: 6px 0 11px; }
.spirit-vision-controls fieldset { min-width: 0; border: 0; margin: 0; padding: 0; }
.spirit-vision-controls label { display: grid; gap: 5px; margin-block: 8px; min-width: 0; }
.spirit-vision-controls input { min-width: 0; max-width: 100%; color: var(--ink); font: inherit; }
.spirit-vision-controls input:not([type=checkbox]) {
  width: 100%;
  padding: 8px;
  border-radius: 10px;
  border: 1px solid #dce1f0;
  background: #f9faff;
}
.spirit-vision-controls summary { cursor: pointer; padding: 10px 0; text-align: center; }
.spirit-vision-controls button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  width: 100%;
  padding: 8px;
  margin: 6px 0 0;
  border: none;
  border-radius: 13px;
  background: #eff2fd;
  color: var(--navy);
  font-size: 14px;
  font-weight: 550;
  transition: background .16s ease;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.spirit-vision-controls button:hover:not(:disabled) { background: #e4eaff; }
.spirit-vision-controls button:disabled { opacity: .6; }
.spirit-vision-heading { display: flex; align-items: center; margin-inline-end: -7px; }
.spirit-vision-heading h2 { margin: 0; flex: 1; color: var(--ink); font-size: 16px; font-weight: 650; }
.spirit-vision-heading .spirit-panel-icon { margin: 0; width: 44px; background: transparent; border-radius: 50%; color: var(--muted); }
.spirit-vision-heading .spirit-panel-icon:first-child { margin-inline-start: -13px; }
.spirit-source-list button:not(.spirit-video-files) {
  display: grid;
  grid-template-columns: 44px 1fr 16px;
  grid-template-rows: auto auto;
  gap: 2px 12px;
  align-content: center;
  align-items: center;
  padding: 14px;
  background: #f4f6fc;
  border-radius: 15px;
  color: var(--ink);
  text-align: start;
}
.spirit-source-list button + button:not(.spirit-video-files) { margin-top: 10px; }
.spirit-source-list button > span {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  grid-row: 1 / span 2;
  color: #4651b0;
  border-radius: 14px;
  background: #e1e6ff;
}
.spirit-source-list button:nth-child(2) > span { color: #18705d; background: #d4f0ea; }
.spirit-source-list button > span svg { width: 24px; height: 24px; }
.spirit-source-list button strong { font-weight: 620; font-size: 15px; }
.spirit-source-list button small { font-size: 12px; color: var(--muted); font-weight: 400; }
.spirit-source-list button > svg:last-child { color: #7b86a7; width: 16px; }
.spirit-source-list button:not(.spirit-video-files) > svg { grid-column: 3; grid-row: 1 / span 2; }
.spirit-source-list .spirit-video-files {
  margin-block: 9px -6px;
  color: var(--muted);
  background: transparent;
  font-size: 13px;
  font-weight: 500;
}
.spirit-video-files svg:first-child { width: 17px; }
.spirit-vision-controls .spirit-vision-model { color: var(--navy); font-weight: 560; }
.spirit-vision-controls label.spirit-vision-check {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 8px 10px;
  margin-block: 5px;
  border-radius: 12px;
  background: #f3f5fc;
  color: var(--ink);
  cursor: pointer;
}
.spirit-vision-check input { flex: none; width: 17px; height: 17px; margin: 0; accent-color: var(--iris); }
.spirit-vision-controls button.spirit-vision-primary { background: var(--iris); color: #fff; font-weight: 570; }
.spirit-vision-controls button.spirit-vision-primary:hover:not(:disabled) { background: #3d479b; }
.spirit-vision-controls button.spirit-vision-stop { background: #fff1f2; color: #9a2948; }
.spirit-vision-controls button.spirit-vision-stop:hover { background: #ffe5e8; }
.spirit-vision-controls p.spirit-vision-message { color: #743c27; margin-bottom: 0; }
.spirit-vision-toast {
  position: absolute;
  inset: calc(var(--call-header) + var(--call-pad-top) + 12px) 12px auto;
  z-index: 4;
  margin: 0 auto;
  width: fit-content;
  max-width: calc(100% - 24px);
  padding: 10px 15px;
  border-radius: 15px;
  background: #171d34ed;
  font-size: 13px;
  color: white;
  text-align: center;
  overflow-wrap: anywhere;
  box-shadow: 0 4px 16px #1e223225;
  pointer-events: none;
}

/* The live preview occupies its own flex row between the call identity and
   controls. No subtitle, control bar or self-view is drawn into the pixels. */
.jingshen-window[data-video] {
  --call-header: 84px;
  --call-fish: 78px;
  --call-gutter: 17px;
  color: #f4f7ff;
  background: radial-gradient(ellipse at 45% -10%, #2b3857 0, #151e34 48%, #10182d 100%);
  border-color: #384664;
  box-shadow: 0 22px 70px #0c172542, 0 4px 16px #0b1a3440;
  overflow: hidden;
}
.jingshen-window[data-video] .jingshen-header {
  gap: 8px;
  background: none;
  border: none;
  padding-inline: calc(var(--call-pad-start) + var(--call-gutter)) calc(var(--call-pad-end) + var(--call-gutter));
}
.jingshen-window[data-video] .jingshen-header-text { padding-left: calc(var(--call-fish) + 5px); }
.jingshen-window[data-video] .jingshen-header h1 { font-size: 17px; color: #fff; letter-spacing: .05em; }
.jingshen-window[data-video] .jingshen-icon { color: #e3e9ff; }
.jingshen-window[data-video] .jingshen-icon:hover:not(:disabled),
.jingshen-window[data-video] .jingshen-icon[aria-expanded="true"] { color: #fff; background: #ffffff24; }
.jingshen-window[data-video] .jingshen-icon[data-capturing] { color: #afffe1; background: #64e7bb1f; }
.spirit-sharing-label {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 3px;
  font-size: 12px;
  color: #ced9f4;
  white-space: nowrap;
}
.spirit-sharing-label::before {
  content: "";
  display: block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #6fefc5;
}
.spirit-video-stage[hidden] { display: none; }
.spirit-video-stage {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  container-type: size;
  position: relative;
  overflow: hidden;
  min-height: 0;
  margin-inline: calc(var(--call-pad-start) + var(--call-gutter)) calc(var(--call-pad-end) + var(--call-gutter));
  background: #0c1223;
  border-radius: 17px;
  isolation: isolate;
}
.spirit-video-stage video {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  border-radius: inherit;
}
@supports (width: 1cqw) {
  .spirit-video-stage video {
    width: min(100cqw, calc(100cqh * var(--frame-ratio, 1)));
    height: min(100cqh, calc(100cqw / var(--frame-ratio, 1)));
  }
}
/* Mirroring is purely for the user's front-camera preview. */
.spirit-video-stage[data-lens="user"] video { transform: scaleX(-1); }
.spirit-video-stage > span { position: absolute; color: #dfe4ff; font-size: 14px; }
.jingshen-window[data-video] .jingshen-window-main {
  flex: none;
  position: static;
  padding-bottom: var(--call-pad-bottom);
}
.jingshen-window[data-video] .jingshen-call-scene {
  position: static;
  display: block;
  background: none;
  overflow: visible;
  padding: 11px calc(var(--call-pad-end) + var(--call-gutter)) 17px calc(var(--call-pad-start) + var(--call-gutter));
}
.jingshen-window[data-video] .jingshen-call-orbit {
  position: absolute;
  top: calc(var(--call-pad-top) + (var(--call-header) - var(--call-fish)) / 2);
  left: calc(var(--call-pad-start) + var(--call-gutter) + 48px);
  width: var(--call-fish);
  height: var(--call-fish);
  pointer-events: none;
}
.jingshen-window[data-video] .jingshen-call-orbit::before {
  width: 78%;
  background: radial-gradient(ellipse at 60% 35%, #f9f8ff, #cad5ff);
  border: none;
  box-shadow: 0 0 0 3px #ffffff12;
}
.jingshen-window[data-video] .spirit-voice {
  position: static;
  display: grid;
  gap: 4px;
  grid-template-columns: minmax(0, 1fr);
  max-width: none;
}
.jingshen-window[data-video] .spirit-voice-status {
  color: #bfcde9;
  font-size: 13px;
  line-height: 1.4;
  background: transparent;
  padding: 0;
  max-width: 100%;
  overflow: auto;
  max-height: 5.6em;
}
.jingshen-window[data-video] .spirit-voice-status[data-error] { color: #ffd2c5; }
.spirit-voice-picture { margin: 0; color: var(--muted); font-size: 12px; line-height: 1.4; }
.jingshen-window[data-video] .spirit-voice-picture { color: #afffe1; }
.jingshen-window[data-video] .spirit-voice-picture[data-warning] { color: #ffd2c5; }
.jingshen-window[data-video] .spirit-voice-caption { color: #fff; font-size: 15px; }
.jingshen-window[data-video] .spirit-voice-heard { color: #cdd7ef; }
.jingshen-window[data-video] :is(.spirit-voice-heard, .spirit-voice-caption) { max-width: min(100%, 70ch); }
.jingshen-window[data-video] .spirit-voice-controls {
  display: flex;
  align-items: flex-start;
  width: min(100%, 530px);
  gap: clamp(4px, 5%, 27px);
  margin-top: 9px;
  max-width: 100%;
}
.jingshen-window[data-video] .spirit-voice-controls > button {
  color: #f4f7ff;
  order: 1;
  min-width: 48px;
  font-size: 12px;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.jingshen-window[data-video] button[data-action="video-off"] { order: 2; }
.jingshen-window[data-video] button[data-action="flip"] { order: 3; }
.jingshen-window[data-video] .spirit-voice-controls button[data-action="interrupt"] { order: 4; }
.jingshen-window[data-video] .spirit-voice-controls button[data-action="hangup"] { order: 5; }
.jingshen-window[data-video] .spirit-voice-controls > button > svg {
  width: 54px;
  height: 54px;
  padding: 15px;
  background: #ffffff1c;
  box-shadow: inset 0 0 0 1px #ffffff0a;
  transition: background .18s ease, transform .18s ease;
}
.jingshen-window[data-video] .spirit-voice-controls > button:active:not(:disabled) > svg { transform: scale(.94); }
.jingshen-window[data-video] .spirit-voice-controls > button:hover:not(:disabled) > svg { background: #ffffff36; }
.jingshen-window[data-video] .spirit-voice-controls > button:not([data-mic-on])[data-action="mic"] > svg {
  background: #f4f6ff;
  color: #192444;
}
.jingshen-window[data-video] .spirit-voice-controls button[data-action="connect"] > svg { background: #71e5be; color: #102b2f; }
.jingshen-window[data-video] .spirit-voice-controls button[data-action="hangup"] > svg { background: #ec495d; color: white; }
.jingshen-window[data-video] .spirit-voice-controls button[data-action="hangup"]:hover > svg { background: #d9334e; }
.jingshen-window[data-video] .spirit-voice-options {
  inset: calc(var(--call-header) + var(--call-pad-top) + 6px) calc(var(--call-pad-end) + 12px) auto calc(var(--call-pad-start) + 12px);
  max-height: calc(100% - var(--call-header) - var(--call-pad-top) - var(--call-pad-bottom) - 18px);
  color-scheme: light;
  color: var(--muted);
}
.jingshen-window[data-video] .jingshen-native-interactions { bottom: calc(var(--call-pad-bottom) + 108px); color: var(--ink); }

/* A CSS viewport keeps Safari's inline camera, permissions and call controls together. */
@media (max-width: 650px), (pointer: coarse) and (max-width: 1100px), (max-height: 500px) and (max-width: 1000px) {
  .jingshen-window[data-video] {
    --call-header: 76px;
    --call-fish: 68px;
    --call-gutter: 8px;
    --call-pad-top: env(safe-area-inset-top, 0px);
    --call-pad-start: env(safe-area-inset-left, 0px);
    --call-pad-end: env(safe-area-inset-right, 0px);
    --call-pad-bottom: env(safe-area-inset-bottom, 0px);
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100vh;
    height: var(--jingshen-visible-height, 100dvh);
    max-height: none;
    border: none;
    border-radius: 0;
    transform: none;
    z-index: 5;
  }
  .jingshen-window[data-video] .jingshen-header { gap: 3px; }
  .jingshen-window[data-video] .spirit-video-stage { margin-inline: var(--call-pad-start) var(--call-pad-end); border-radius: 0; }
  .jingshen-window[data-video] .jingshen-call-scene { padding-block: 10px 13px; }
  .jingshen-window[data-video] .spirit-voice-controls > button > svg { width: 51px; height: 51px; padding: 14px; }
  .spirit-vision-controls { inset-inline: calc(var(--call-pad-start) + 6px) calc(var(--call-pad-end) + 6px); width: auto; max-width: 385px; }
  .spirit-vision-controls input:not([type=checkbox]) { font-size: 16px; }
}
@media (max-width: 365px) {
  .jingshen-window[data-video] { --call-fish: 54px; --call-header: 66px; --call-gutter: 3px; }
  .jingshen-window[data-video] .spirit-voice-controls > button > svg { width: 46px; height: 46px; padding: 12px; }
  .jingshen-window[data-video] .spirit-voice-controls { gap: 6px; }
  .jingshen-window[data-video] .jingshen-call-orbit { left: calc(var(--call-pad-start) + 44px); }
  .jingshen-window[data-video] .jingshen-header-text { padding-left: calc(var(--call-fish) + 2px); }
  .jingshen-window[data-video] .jingshen-header h1 { font-size: 15px; }
  .jingshen-window[data-video] .spirit-sharing-label { font-size: 11px; }
  .spirit-source-list button:not(.spirit-video-files) { padding: 11px; gap: 2px 8px; }
}
@media (max-height: 590px) {
  .jingshen-window[data-phone] { --call-header: 56px; --call-fish: 52px; }
  .jingshen-window[data-phone] .jingshen-header { min-height: 0; }
  .jingshen-window[data-video] .spirit-voice-controls > button > svg { width: 44px; height: 44px; padding: 11px; }
  .jingshen-window[data-video] .spirit-voice-controls { margin-top: 2px; gap: 8px; }
  .jingshen-window[data-video] .jingshen-call-scene { padding-block: 5px; }
  .jingshen-window[data-video] :is(.spirit-voice-heard, .spirit-voice-caption) { line-height: 1.45; max-height: 1.45em; font-size: 13px; }
  .jingshen-window[data-video] .spirit-voice-status { max-height: 4.2em; font-size: 12px; }
  .jingshen-window[data-video] .jingshen-native-interactions { bottom: calc(var(--call-pad-bottom) + 76px); }
}
/* Keep the entire portrait camera field visible on a wide desktop. The
   rail is part of the call window, so voice and controls never cover it. */
@media (min-width: 1050px) and (min-height: 591px) {
  .jingshen-window[data-video]:has(video[data-portrait]) {
    display: grid;
    min-width: 630px;
    left: clamp(330px, calc((100% + var(--jingshen-work-left) - var(--jingshen-work-right)) / 2), calc(100% - 330px));
    grid-template-columns: minmax(0, 1fr) clamp(300px, 37%, 380px);
    grid-template-rows: auto minmax(0, 1fr);
    --call-gutter: 12px;
  }
  .jingshen-window[data-video]:has(video[data-portrait]) .jingshen-header { grid-column: 2; gap: 0; }
  .jingshen-window[data-video]:has(video[data-portrait]) .jingshen-header-text { padding: 0; }
  .jingshen-window[data-video]:has(video[data-portrait]) .spirit-video-stage {
    grid-row: 1 / -1;
    margin: 12px 0 12px 12px;
  }
  .jingshen-window[data-video]:has(video[data-portrait]) .jingshen-call-scene {
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    padding-block: 0 26px;
  }
  .jingshen-window[data-video]:has(video[data-portrait]) .jingshen-call-orbit {
    position: relative;
    inset: auto;
    width: 100%;
    height: 100%;
    max-height: 330px;
  }
  .jingshen-window[data-video]:has(video[data-portrait]) .jingshen-call-orbit::before {
    width: min(80cqw, 80cqh);
    box-shadow: 0 0 0 8px #ffffff08, 0 0 0 9px #ffffff1c;
  }
  .jingshen-window[data-video]:has(video[data-portrait]) .spirit-voice-controls { gap: 9px; margin-top: 18px; }
  .jingshen-window[data-video]:has(video[data-portrait]) .spirit-voice-controls button > svg { width: 47px; height: 47px; padding: 12px; }
}

/* Landscape phones get a full-height preview and a compact two-row keypad. */
@media (max-height: 540px) and (min-width: 560px) {
  .jingshen-window[data-video] {
    --rail: clamp(196px, 27vw, 260px);
    display: grid;
    grid-template-columns: minmax(0, 1fr) calc(var(--rail) + var(--call-pad-end));
    grid-template-rows: auto minmax(0, 1fr);
  }
  .jingshen-window[data-video] .spirit-video-stage {
    grid-row: 1 / -1;
    margin: var(--call-pad-top) 0 var(--call-pad-bottom) var(--call-pad-start);
  }
  .jingshen-window[data-video] .jingshen-header {
    grid-column: 2;
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr);
    grid-template-rows: var(--call-header) 44px;
    padding: var(--call-pad-top) calc(var(--call-pad-end) + 8px) 0 8px;
    height: auto;
    gap: 0;
  }
  .jingshen-window[data-video] .jingshen-header-actions { grid-column: 1 / -1; margin: 0; justify-content: space-evenly; }
  .jingshen-window[data-video] .jingshen-call-orbit {
    left: auto;
    right: calc(var(--call-pad-end) + var(--rail) - var(--call-fish) - 50px);
  }
  .jingshen-window[data-video] .jingshen-call-scene { padding: 4px calc(var(--call-pad-end) + 10px) 8px 10px; }
  .jingshen-window[data-video] .spirit-voice {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    min-height: 0;
    height: 100%;
  }
  .jingshen-window[data-video] .spirit-voice-controls { max-width: 180px; flex: none; flex-wrap: wrap; gap: 6px 12px; }
  .jingshen-window[data-video="screen"] .spirit-voice-controls:has([data-action="mic"]) { max-width: 150px; }
  .jingshen-window[data-video] .spirit-voice-controls > button { gap: 1px; }
  .jingshen-window[data-video] :is(.spirit-voice-options, .spirit-vision-controls) {
    inset: calc(var(--call-pad-top) + 8px) calc(var(--rail) + var(--call-pad-end) + 8px) auto calc(var(--call-pad-start) + 8px);
    max-height: calc(100% - var(--call-pad-top) - var(--call-pad-bottom) - 16px);
    width: auto;
  }
}
@media (min-height: 360px) and (max-height: 540px) and (min-width: 560px) {
  .jingshen-window[data-video] .spirit-voice-caption { max-height: 2.9em; }
}
@media (prefers-reduced-motion: reduce) {
  .spirit-vision-controls button, .jingshen-window[data-video] .spirit-voice-controls > button > svg { transition: none; }
}
`,`.jingshen-bubble:has(.jingshen-files) { width: min(305px, 100%); }
.jingshen-dock .jingshen-file-link { padding: 0 2px; border: 0; background: transparent; color: var(--iris); text-decoration: underline; text-underline-offset: 3px; overflow-wrap: anywhere; }
.jingshen-files { display: grid; gap: 6px; padding-top: 9px; white-space: normal; }
.jingshen-dock .jingshen-file { width: 100%; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; text-align: left; padding: 10px; min-height: 60px; background: var(--paper); color: var(--navy); border: 1px solid var(--line); border-radius: 11px; }
.jingshen-file > span { min-width: 0; }
.jingshen-file > span:last-child { font-size: 22px; line-height: 1; }
.jingshen-file strong, .jingshen-file small { display: block; overflow-wrap: anywhere; line-height: 1.48; }
.jingshen-file strong { color: var(--ink); font-weight: 580; }
.jingshen-file small { color: var(--muted); margin-top: 3px; font-size: 11px; }
.jingshen-file:hover { border-color: #b4bee3; }
.jingshen-preview { pointer-events: auto; margin: auto; background: white; padding: 0; border: 0; color: var(--ink); width: min(660px, 94vw); max-width: 94vw; max-height: 90dvh; white-space: normal; border-radius: 18px; box-shadow: 0 16px 48px #0f174d47; }
.jingshen-preview[open] { display: flex; flex-direction: column; }
.jingshen-preview::backdrop { background: #17234480; }
.jingshen-preview > header, .jingshen-preview > footer { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; gap: 12px; }
.jingshen-preview > header > div { min-width: 0; }
.jingshen-preview h2 { font-size: 16px; font-weight: 600; overflow-wrap: anywhere; margin: 0; }
.jingshen-preview small, .jingshen-preview footer span { color: var(--muted); font-size: 12px; }
.jingshen-preview button, .jingshen-preview a { display: inline-flex; min-height: 42px; align-items: center; justify-content: center; color: var(--iris); background: var(--paper); padding: 8px 14px; border-radius: 12px; text-decoration: none; border: none; }
.jingshen-preview header button { font-size: 22px; line-height: 1; }
.jingshen-preview footer a { color: white; background: var(--iris); }
.jingshen-preview > section { background: var(--paper); padding: 16px; min-height: 0; overflow: auto; overscroll-behavior: contain; }
.jingshen-preview :is(img, video, audio) { display: block; width: 100%; max-height: 61dvh; object-fit: contain; margin: auto; }
.jingshen-preview pre { margin: 0; font: 14px/1.75 ui-monospace, monospace; user-select: text; -webkit-user-select: text; white-space: pre-wrap; overflow-wrap: anywhere; }
.jingshen-preview [role="alert"] { display: grid; justify-items: start; gap: 10px; }
.jingshen-preview [role="alert"] button, .jingshen-preview section a { background: #fff; }
`]}),/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-gesture-announcement`,role:`status`,"aria-live":`polite`,children:ln&&/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[`小肥鱼`,v[ln.kind][0]]},ln.id)}),/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,ref:ie,className:`jingshen-launcher`,hidden:t,"aria-label":G?`缩小精神通讯`:[`打开精神通讯`,...ct].join(`，`),title:cn||sn,"aria-expanded":G,"aria-controls":G?W:void 0,tabIndex:G?-1:0,onClick:G?ni:ri,children:[/* @__PURE__ */ (0,i.jsx)(N,{activity:on,mood:er,action:ln,speaking:tr,onCall:dn}),!G&&ln&&on!==`idle`&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-action-state`,"aria-hidden":`true`,children:sn}),/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-launcher-marker`,"data-status":q?`error`:dt,"aria-hidden":`true`,children:et&&!G?Math.min(et,99):/* @__PURE__ */ (0,i.jsx)(`span`,{})}),!G&&P>0&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-approval-marker`,"aria-hidden":`true`,children:`!`})]}),/* @__PURE__ */ (0,i.jsxs)(`section`,{id:W,role:`dialog`,hidden:!G,"aria-labelledby":`${W}-title`,className:`jingshen-window`,"data-view":d,"data-phone":Y||void 0,"data-video":nn.visible,onKeyDown:oa,children:[/* @__PURE__ */ (0,i.jsxs)(`header`,{className:`jingshen-header`,children:[d!==`chat`&&d!==`closed`?/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,"aria-label":`返回通讯`,title:`返回通讯`,onClick:li,children:/* @__PURE__ */ (0,i.jsx)(la,{name:`arrow`})}):/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-header-avatar`,children:/* @__PURE__ */ (0,i.jsx)(N,{variant:`portrait`,activity:on,mood:er,action:ln,speaking:tr})}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-header-text`,children:[/* @__PURE__ */ (0,i.jsx)(`h1`,{ref:re,id:`${W}-title`,tabIndex:-1,children:nn.visible?`精神`:Y?`语音通话`:d===`manage`?`管理精神`:d===`model`?`会话模型`:`精神`}),nn.visible&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-sharing-label`,children:nn.label}),!Y&&/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`jingshen-status`,"data-state":dt,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{"aria-hidden":`true`}),sn,d===`chat`&&cn&&/* @__PURE__ */ (0,i.jsx)(`small`,{title:cn,children:cn})]})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-header-actions`,children:[P>0&&d!==`chat`&&!Y&&/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`jingshen-pending-link`,"aria-label":`返回通讯查看待处理请求`,onClick:ri,children:[P,` 项待处理`]}),d===`chat`&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,ref:oe,className:`jingshen-icon`,title:`语音通话`,"aria-label":`语音通话`,disabled:!K||!!q||en,onClick:()=>{A(void 0),f(`phone`)},children:/* @__PURE__ */ (0,i.jsx)(V,{name:`phone`})}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,title:`选择主会话模型`,"aria-label":`选择主会话模型`,disabled:!K||!!q,onClick:()=>{A(void 0),f(`model`)},children:/* @__PURE__ */ (0,i.jsx)(la,{name:`model`})}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,title:`管理精神`,"aria-label":`管理精神`,disabled:!K||!!q,onClick:()=>{let e=ot.current;at.current=e&&e.owner===K?.mainId?e.address:{},ot.current=void 0,A(void 0),f(`manage`)},children:/* @__PURE__ */ (0,i.jsx)(la,{name:`settings`})})]}),K&&nn.entry,Y&&/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,title:`语音选项`,"aria-label":`语音选项`,"aria-expanded":k===`voice`,"aria-controls":`${W}-voice`,onClick:()=>di(`voice`),children:/* @__PURE__ */ (0,i.jsx)(la,{name:`settings`})}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,title:`缩小窗口`,"aria-label":`缩小窗口`,onClick:ni,children:/* @__PURE__ */ (0,i.jsx)(la,{name:`minus`})})]})]}),nn.stage,/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-window-main`,children:Y?/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-call-scene`,children:[/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-call-orbit`,children:/* @__PURE__ */ (0,i.jsx)(N,{activity:on===`video`?`video`:`idle`,mood:er,action:ln,onCall:dn,listening:dn&&D?.phase===`listening`,speaking:tr})}),/* @__PURE__ */ (0,i.jsx)(ir,{active:!!K&&!en&&!q,optionsOpen:k===`voice`,optionsId:`${W}-voice`,onCallChange:O,saveBreezeKey:s,pictures:nn.pictures,videoButtons:nn.buttons})]}):d===`manage`&&K?/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-management`,children:n(ta,at.current)}):d===`model`?/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-model-view`,children:K?r(K.mainId):/* @__PURE__ */ (0,i.jsx)(`p`,{children:`连接到主会话后可选择模型。`})}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-transcript`,ref:ae,role:`region`,"aria-label":`通讯记录`,tabIndex:0,onScroll:e=>{let t=e.currentTarget;M(t.scrollHeight-t.clientHeight-t.scrollTop<44)},children:[K?.located&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-located`,children:[ro(K.located,-1),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-date`,children:/* @__PURE__ */ (0,i.jsx)(`span`,{children:`中间的消息尚未加载`})})]}),K?.hasMore&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-history`,children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,disabled:de.olderBusy,onClick:()=>void sa(),children:[/* @__PURE__ */ (0,i.jsx)(la,{name:`history`}),de.olderBusy?`正在读取`:`查看更早消息`]}),de.olderError&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:de.olderError})]}),!K?.messages.length&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-empty`,children:[/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-empty-icon`,children:/* @__PURE__ */ (0,i.jsx)(la,{name:`chat`})}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:q?na(q)?`无法读取通讯记录`:`此窗口尚未获得授权`:K?`这里是你和精神的主会话`:`正在连接精神`}),K&&!q&&/* @__PURE__ */ (0,i.jsx)(`small`,{children:`发一条消息，继续今天的事。`})]}),K?.messages.map(ro)]}),!j&&/* @__PURE__ */ (0,i.jsxs)(`button`,{type:`button`,className:`jingshen-jump`,onClick:()=>M(!0),children:[et?`${et} 条新消息`:`回到最新`,` `,/* @__PURE__ */ (0,i.jsx)(la,{name:`chevron`})]})]})}),K&&a&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-native-interactions`,hidden:d===`manage`||d===`model`,children:a(K.mainId,F)}),z&&nr&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-notice`,role:`alert`,children:[z,/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>B(``),children:`关闭`})]}),nr&&K?.deliveryIssue&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`jingshen-notice`,role:`status`,children:K.deliveryIssue}),q&&d===`chat`&&!Y&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-notice`,role:`alert`,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{children:na(q)?q.message:`请重新登录 Harness，再打开此窗口。`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:nt,children:`重试`})]}),nr&&/* @__PURE__ */ (0,i.jsx)(`footer`,{className:`jingshen-footer`,children:/* @__PURE__ */ (0,i.jsxs)(`form`,{className:`jingshen-compose`,onSubmit:e=>{e.preventDefault(),aa()},children:[p.reply&&K&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-reply-preview`,id:`${W}-quote`,"aria-live":`polite`,children:[/* @__PURE__ */ (0,i.jsx)(cr,{target:p.reply,mainId:K.mainId,locate:ia,composing:!0}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,className:`jingshen-icon`,"aria-label":`取消回复`,title:`取消回复`,onClick:()=>sr(),children:/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`18`,height:`18`,"aria-hidden":`true`,viewBox:`0 0 18 18`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`m4 4 10 10 M4 14 14 4`})})})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`jingshen-compose-box`,children:[/* @__PURE__ */ (0,i.jsx)(`textarea`,{rows:1,"aria-label":`给精神发消息`,value:p.text,maxLength:8e3,ref:h,"aria-describedby":p.reply?`${W}-quote`:void 0,disabled:!tn,placeholder:en?`恢复活动后发送消息`:`发消息给精神`,onChange:e=>{m({...p,text:e.target.value}),w(void 0)},onKeyDown:e=>{e.key!==`Enter`||e.shiftKey||e.nativeEvent.isComposing||e.keyCode===229||(e.preventDefault(),aa())}}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,className:`jingshen-send`,"aria-label":`发送消息`,title:`发送消息`,disabled:!tn||!p.text.trim()||T||!!p.reply&&!X,children:/* @__PURE__ */ (0,i.jsx)(la,{name:`send`})})]}),T&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`jingshen-sending`,role:`status`,children:`发送中…`}),C&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:C})]})}),dr.menu]})]})}let io=`[data-chat-flow-kind="assistant-step"]:not([data-chat-group-part="reasoning"])`,ao=`[data-conversation-session]`,oo=(e,t)=>{let n=t.dataset.chatNodeKey,r=n?e?.nodes.get(n):void 0;return r?.kind===`assistant-step`&&r.data?.status===`settled`?r.data.finalNode?.messageId:void 0};function so(e,t){let n=/* @__PURE__ */ new Map,r=/* @__PURE__ */ new Map,i,a=(e,t)=>{t.abort.abort(),clearTimeout(t.retry),t.badge?.remove(),r.delete(e)},o=(e,t,i)=>{let o=r.get(e);if(o?.sessionId===t&&o.messageId===i){o.badge&&o.badge.parentElement!==e&&e.append(o.badge);return}o&&a(e,o);let s={sessionId:t,messageId:i,abort:new AbortController};r.set(e,s);let c=new URLSearchParams({sessionId:t,messageId:i}),l=()=>!s.abort.signal.aborted&&e.isConnected&&e.matches(io)&&e.closest(ao)?.dataset.conversationSession===t&&oo(n.get(t)?.binding.target(`chat`).getSnapshot(),e)===i,u=async n=>{if(l())try{let n=await ea(`mediation?${c}`,void 0,s.abort.signal);if(!Array.isArray(n?.records))throw Error(`无法读取交付回执`);if(!l()||!n.records.some(e=>e?.sessionId===t&&e.messageId===i&&e.source===`spirit`&&(e.disposition===`speak`||e.disposition===`continue`)))return;let r=document.createElement(`span`);r.className=`jingshen-mediation-badge`,r.dataset.messageId=i,r.title=`这条答复经过精神中介后交付`,r.textContent=`精神`,s.badge=r,e.append(r)}catch{l()&&(s.retry=setTimeout(()=>{u(Math.min(3e4,n*2))},n))}};u(1e3)},s=()=>{i=void 0;let s=/* @__PURE__ */ new Set,l=/* @__PURE__ */ new Set;for(let r of document.querySelectorAll(ao)){let i=r.dataset.conversationSession;if(!i||i===t)continue;s.add(i);let a=n.get(i);if(!a)try{let t=e.binding(i);a={binding:t,unsubscribe:t.snapshot.subscribe(c)},n.set(i,a)}catch{continue}let u=a.binding.target(`chat`).getSnapshot();for(let e of r.querySelectorAll(io)){if(e.closest(ao)!==r)continue;let t=oo(u,e);t&&(l.add(e),o(e,i,t))}}for(let[e,t]of r)l.has(e)||a(e,t);for(let[e,t]of n)s.has(e)||(t.unsubscribe(),n.delete(e))},c=()=>{i??=requestAnimationFrame(s)},l=new MutationObserver(c);return l.observe(document.body,{subtree:!0,childList:!0,attributes:!0,attributeFilter:[`data-conversation-session`,`data-chat-flow-kind`,`data-chat-node-key`,`data-chat-group-part`]}),c(),()=>{l.disconnect(),i!==void 0&&cancelAnimationFrame(i);for(let e of n.values())e.unsubscribe();for(let[e,t]of r)a(e,t)}}var co=class extends Error{constructor(){super(`本次登录已变更，请重新读取记录。`)}};let lo=[`intents`,`outlooks`,`exchanges`,`activity`,`observations`,`materials`,`runs`,`files`],uo=e=>/^\d{1,16}(?:\.\d{1,16}){7}$/.test(e)&&e.split(`.`).every(e=>Number.isSafeInteger(Number(e)));var es=class{scope;read;publish;expired;life=new AbortController;completed;target;wanted;cursor;seen=/* @__PURE__ */ new Set;confirmed=[];pending=[];busy=!1;failed=!1;archive;lastPaint=0;constructor(e,t,n,r){this.scope=e,this.read=t,this.publish=n,this.expired=r}close(){this.life.abort()}update(e){if(this.life.signal.aborted||e===this.wanted)return;let t=this.wanted?.split(`.`).map(Number);(!e||!uo(e)||t&&e.split(`.`).some((e,n)=>Number(e)<t[n]))&&(this.close(),this.life=new AbortController,this.completed=this.target=this.cursor=this.archive=void 0,this.confirmed=[],this.pending=[],this.seen.clear(),this.failed=this.busy=!1,this.publish({pages:[],phase:e?uo(e)?`loading`:`failed`:`ready`})),this.wanted=e,e&&uo(e)&&!this.failed&&this.run()}retry(){this.failed&&!this.life.signal.aborted&&(this.failed=!1,this.run())}emit(e){this.lastPaint=performance.now(),this.publish({pages:[...this.pending,...this.confirmed],phase:e,...this.archive&&{archive:this.archive}})}async run(){if(this.busy||!this.wanted||this.completed===this.wanted)return;this.busy=!0;let{signal:e}=this.life;this.emit(`loading`);try{for(;this.completed!==this.wanted;){this.target??=this.wanted;let t=await this.read(this.cursor,e,this.completed,this.scope);if(e.aborted)return;let n=Array.isArray(t)?t:[t];if(!n.length)throw Error(`缺少历史页`);for(let[e,t]of n.entries()){if(!t||!lo.every(e=>Array.isArray(t[e]))||e<n.length-1&&!t.next||t.next!==void 0&&(typeof t.next!=`string`||!/^[0-7]\.\d{1,16}$/.test(t.next)||this.seen.has(t.next)))throw Error(`历史页不完整或位置重复`);t.archive?(this.archive=t.archive,this.lastPaint=performance.now(),this.pending.push({...t,archive:void 0})):this.pending.push(t),this.cursor=t.next,this.cursor&&this.seen.add(this.cursor)}if(this.cursor){(this.pending.length===1||this.cursor===`6.0`||performance.now()-this.lastPaint>650)&&this.emit(`loading`);continue}let r=this.confirmed.flatMap(e=>e.runs.length?lo.some(t=>t!==`runs`&&e[t].length)?[{...e,runs:[]}]:[]:[e]);this.confirmed=[...this.pending.filter(e=>lo.some(t=>e[t].length)),...r],this.pending=[],this.seen.clear(),this.completed=this.target,this.target=void 0,this.emit(this.completed===this.wanted?`ready`:`loading`)}}catch(t){if(e.aborted)return;t instanceof co?(this.close(),this.pending=[],this.confirmed=[],this.expired()):(this.failed=!0,this.emit(`failed`))}finally{e.aborted||(this.busy=!1)}}};let Z=(e,t,n)=>({key:e,why:t,...n&&{effect:n}}),ts=(e,t)=>({key:e,why:t,context:!0}),ns=e=>Number.isSafeInteger(e)&&e>=0,rs=e=>e&&Date.parse(e)||0,is={read:`读取文件`,write:`写入文件`,edit:`编辑文件`,bash:`执行命令`,present:`交付文件`,jingshen_read:`查阅记录`,jingshen_memory:`记录记忆`,jingshen_pursue:`更新目标`,jingshen_intent:`更新意图`,jingshen_change:`自身改动`,jingshen_report:`报告进展`},as=e=>Object.hasOwn(is,e)?is[e]:e,os=e=>e===`error`?`失败`:e===`returned`?`已返回`:e===`pending`?`执行中`:`状态待确认`,ss=(e,t=1)=>`intent:`+t+`/`+e,cs=/* @__PURE__ */ new Set([`intent`,`memory`,`reflection`,`change`,`file`,`event`,`revisit`,`opportunity`]),ls=/* @__PURE__ */ new WeakMap;function us(e,t){let n=/* @__PURE__ */ new Map,r=e=>{if(typeof e.title!=`string`||!e.title||!e.id)return;let t=e.kind+`:`+e.id;n.has(t)||n.set(t,{...e,key:t})},i=e=>{if(!e.id||!e.summary)return;let t=ls.get(e);if(t||(t={key:`log:`+e.id,kind:`log`,id:e.id,at:e.at,title:e.summary,detail:e.reason,session:e.sessionId,meta:e.kind,rank:0,time:rs(e.at)},ls.set(e,t)),!n.has(t.key)){let r=e.sessionId&&n.get(`session:`+e.sessionId);n.set(t.key,r?{...t,refs:[ts(r.key,`关联会话`)]}:t)}},a=e.mainId,o=e.pursuit,s=e.working,c=new Set(e.sessions?.map(e=>e.id).filter(e=>e!==a)),l=new Set(e.sessions?.filter(e=>e.status===`running`).map(e=>e.id)),u=!!o&&[`planning`,`working`,`reviewing`,`recovering`,`waiting`,`paused`,`choice`].includes(o.phase),d=!!o&&!!s&&o.sessionId===a&&ns(s.startSeq)&&s.startSeq===o.lastTurnStart&&(!s.ownerMessageId||s.ownerMessageId===o.ownerMessageId),f=e.autonomy?.state===`running`,p=s&&ns(s.startSeq)?{sessionId:a,startSeq:s.startSeq}:void 0,m=a+`/`+(p?.startSeq??`live`),h=e.sessions?.find(e=>e.id===a&&e.status===`running`);if((s||h)&&!d&&r({kind:`live`,id:m,session:a,origin:p,title:s?.question||`主会话`,status:f?`正在处理`:void 0,rank:100,step:s?.tool?`#`+s.seq+`  `+s.tool+` · `+os(s.status):void 0}),o){let e=`goal:`+o.id,t={sessionId:o.sessionId,startSeq:o.startSeq};r({kind:`goal`,id:o.id,session:o.sessionId,origin:t,at:o.updatedAt,status:o.phase,title:o.goal,detail:o.reason,step:o.next,rank:u?s&&!d?87:99:55}),o.next&&u&&r({kind:`step`,id:o.id,session:o.sessionId,at:o.updatedAt,status:`计划`,title:o.next,rank:83,refs:[Z(e,`计划`)]});for(let t of o.observed)r({kind:`tool`,id:o.sessionId+`/`+t.throughSeq,title:as(t.name)+` #`+t.throughSeq,session:o.sessionId,origin:{sessionId:o.sessionId,startSeq:t.startSeq,throughSeq:t.throughSeq},status:os(t.status),meta:`#`+t.throughSeq+`  `+t.name,refs:[Z(e,o.reviewed?.includes(t.throughSeq)?`复核引用`:`执行回执`)],rank:t===o.observed.at(-1)&&u?84:24})}s?.tool&&ns(s.seq)&&!o?.observed.some(e=>o.sessionId===a&&e.throughSeq===s.seq)&&r({kind:`tool`,id:a+`/`+s.seq,session:a,origin:p,title:as(s.tool),status:os(s.status),meta:`#`+s.seq+`  `+s.tool,rank:89,refs:d?[Z(`goal:`+o.id,`当前工具`)]:[Z(`live:`+m,`正在调用`)]});let g=/* @__PURE__ */ new Map;for(let t of e.decisions??[])t.intentId&&t.intentRevision&&(t.intentState||t.revisit)&&t.dispatchId&&g.set(ss(t.intentId,t.intentRevision+1),t);let _=(e,t=!1)=>{let n=(e.updatedBy??e.source)?.turn,i=e.revision??1,a=(e.eventIds??[]).map(e=>Z(`event:`+e,`依据观察`)),o=g.get(ss(e.id,i));o&&e.updatedBy?.kind===`self`&&e.updatedBy.reference===o.dispatchId&&a.push(Z(`decision:`+o.id,`据决定更新`)),i>1&&a.push(Z(ss(e.id,i-1),`意图修订`,`revision`)),r({kind:`intent`,id:i+`/`+e.id,title:e.title,refs:a,meta:`意图第 `+i+` 版`,at:e.updatedAt,origin:n,session:e.sessionId,detail:e.reason,status:e.question?`等待决定`:e.state,step:e.question,rank:t?15:e.question?94:e.state===`open`?73:e.state===`waiting`?42:21})};for(let t of e.intentions??[])_(t);for(let t of e.tasks){let e=!t.ended&&l.has(t.sessionId);e&&l.delete(t.sessionId);let n=!!t.attention&&!t.ended,i=t.experience?.latestSource,a=[];i?.kind===`self`&&i.intent&&ns(i.intent.revision)&&a.push(Z(ss(i.intent.id,i.intent.revision),`依据意图`)),i?.sessionId&&c.has(i.sessionId)&&i.sessionId!==t.sessionId&&a.push(ts(`session:`+i.sessionId,`来源会话`)),t.experience?.parentTicketId&&a.push(Z(`task:`+t.experience.parentTicketId,`上级事项`));let o=t.experience,s=t.id+`/`,u=e=>e.map(e=>Z(`evidence:`+s+e,`证据`)),d=e=>`claim:`+s+e;for(let e of o?.evidence??[]){let n=e.source?.kind===`self`&&e.source.intent;r({kind:`evidence`,task:t.id,id:s+e.id,at:e.at,title:e.content,meta:e.reference,origin:e.source?.turn,session:t.sessionId,rank:20,refs:[ts(`task:`+t.id,`事项材料`),...!e.source?.turn&&e.source?.sessionId&&c.has(e.source.sessionId)?[ts(`session:`+e.source.sessionId,`来源会话`)]:[],...n?[Z(ss(n.id,n.revision),`委托意图`)]:[]]})}for(let e of o?.frames??[]){let n=e.transition,i=e.claims.map(e=>n?.preserved.includes(e.id)?Z(d(e.id),`保留判断`,`preserve`):Z(d(e.id),`形成判断`));if(n){i.push(Z(`check:`+s+n.examination,`经过检验`));for(let e of n.negated)i.push(Z(d(e),`否定判断`,`counter`))}for(let n of e.claims)r({kind:`claim`,id:s+n.id,task:t.id,title:n.statement,at:e.at,session:t.sessionId,rank:n.insteadOf?53:28,refs:[...u(n.evidenceIds),...n.insteadOf?[Z(d(n.insteadOf),`改写判断`,`revision`)]:[]]});r({kind:`frame`,id:s+e.number,task:t.id,title:e.object,at:e.at,session:t.sessionId,refs:i,detail:n?.reason,meta:`第 `+e.number+` 版 · `+e.limits,rank:n?71:35})}for(let e of o?.examinations??[]){let n=[...e.checks,...e.contradictions,...e.criterionContradictions??[]];r({kind:`check`,id:s+e.id,at:e.at,task:t.id,title:`检验第 `+e.frame+` 版`,session:t.sessionId,rank:32,detail:n.map(e=>e.reason).join(`；`),refs:[Z(`frame:`+s+e.frame,`检验对象`),...u(n.flatMap(e=>e.evidenceIds)),...e.contradictions.map(e=>Z(d(e.claimId),`检验反例`,`counter`))]})}for(let[e,n]of(o?.results??[]).entries())r({kind:`result`,id:s+e,title:n.text,detail:n.check,task:t.id,at:n.at,session:t.sessionId,origin:n.turn,rank:52,refs:[ts(`task:`+t.id,`事项成果`),...u(n.evidenceIds),...n.frame?[Z(`frame:`+s+n.frame,`据此完成`)]:[]]});let f=t.assignments.at(-1);r({kind:`task`,id:t.id,task:t.id,at:t.updatedAt,session:t.sessionId,title:t.title,refs:a,origin:i?.turn,step:t.attention?.question,detail:t.ended?.reason??f?.report?.summary,status:n?`等待决定`:e?`running`:t.ended?.outcome??f?.report?.state??f?.state,rank:n?95:e?92:t.ended?28:56})}for(let t of e.sessions??[])t.id!==a&&r({kind:`session`,id:t.id,session:t.id,at:t.createdAt,title:t.title||`未命名会话`,detail:t.reason,status:t.status,meta:[t.model,t.effort].filter(Boolean).join(` · `),rank:l.has(t.id)?91:13});let v=new Map(e.methods?.map(e=>[e.memoryId,e])),y=/* @__PURE__ */ new Map,b=/* @__PURE__ */ new Map;for(let t of e.memories)if(t.state!==`forgotten`){y.set(t.id,t);for(let e of t.history??[])e.action===`supersede`&&e.replacementId&&b.set(t.id,e.replacementId)}for(let e of y.values()){let t=e.meaning,n=t?.basis.map(e=>{let t=y.get(e),n=t?.state===`superseded`||t?.state===`rejected`||t?.state===`proposed`;return n||t?.meaning?.usable===!1?Z(`memory:`+e,`原有依据`,!n&&t?.meaning?.restrictedBy?`limited`:`withdrawn`):Z(`memory:`+e,`依据`)})??[];if(e.ticketId){n.push(Z(`task:`+e.ticketId,`来源事项`)),e.claimId&&n.push(Z(`claim:`+e.ticketId+`/`+e.claimId,`记下判断`,t?.blockedBy?.includes(e.claimId)?`withdrawn`:void 0));for(let t of e.evidenceIds??[])n.push(Z(`evidence:`+e.ticketId+`/`+t,`引用证据`))}let i=v.get(e.id);i?.intent&&n.push(Z(ss(i.intent.id,i.intent.revision),`依据意图`)),i?.changeId&&n.push(Z(`change:`+i.changeId,`沿用已验证改动`));let a=t?.cases??[];if(!t?.restrictedBy||t.restrictedBy===e.id)for(let e of a)for(let t of e.materialIds)n.push(e.outcome===`met`?Z(`material:`+t,`检验支持`,`support`):e.outcome===`counter`?Z(`material:`+t,`检验反例`,`counter`):Z(`material:`+t,`检验有分歧`,`conflict`));for(let e of t?.findings??[])n.push(Z(`material:`+e,`检验发现`,t?.blockedBy?.includes(e)?`withdrawn`:void 0));for(let e of t?.materials??[])n.push(Z(`material:`+e,`观察材料`));if(e.replaces){let t=`memory:`+e.replaces,r=b.get(e.replaces);if(e.state===`proposed`)n.push(Z(t,`拟修订`,`pending`));else if(e.state===`rejected`)n.push(Z(t,`修订未接纳`,`rejected`));else if(r&&r!==e.id){let i=y.get(r),a=i?.provenance?.kind===`owner`&&i.replaces===e.id&&b.get(e.id)===r;n.push(Z(t,a?`曾拟修订`:`修订待核实`,`pending`))}else n.push(Z(t,`修订`,`revision`))}r({kind:`memory`,id:e.id,title:e.statement,short:e.provenance?.kind===`owner`?void 0:e.meaning?.name,detail:e.history?.at(-1)?.reason||e.provenance?.reason,search:[e.meaning?.name,e.limits,e.provenance?.reason].filter(Boolean).join(` `),text:a.length?(t?.restrictedBy&&t.restrictedBy!==e.id?`所依据的判断受到限制
`:``)+a.map(e=>e.condition+` · `+(e.outcome===`met`?`得到支持`:e.outcome===`counter`?`出现反例`:`检验有分歧`)).join(`
`):void 0,status:t?.usable===!1&&[`active`,`accepted`].includes(e.state)?t.restrictedBy?`适用范围受限`:`依据失效`:e.state,meta:e.history?.map(e=>({record:`记录`,correct:`本人纠正`,accept:`本人接纳`,reject:`未接纳`,forget:`遗忘`,supersede:`被修订`})[e.action]).join(` → `),at:e.createdAt??e.updatedAt,session:e.provenance?.sessionId,origin:e.provenance?.turn,task:e.ticketId,refs:n,corrected:e.provenance?.kind===`owner`&&!!e.replaces,rank:e.provenance?.kind===`owner`?74:e.replaces?57:36})}for(let[e,t]of b){let r=n.get(`memory:`+t);r&&y.get(t)?.replaces!==e&&r.refs.push(Z(`memory:`+e,`修订`,`revision`))}for(let t of e.reflections??[])r({kind:`reflection`,id:t.id,title:t.new,at:t.at,task:t.ticketId,session:t.provenance?.sessionId,origin:t.provenance?.turn,detail:t.reason,meta:t.previous&&`此前 · `+t.previous,refs:t.ticketId?[Z(`task:`+t.ticketId,`来源事项`),...(t.evidenceIds??[]).map(e=>Z(`evidence:`+t.ticketId+`/`+e,`引用证据`))]:[],rank:46});let x=e=>{e?.revision&&r({kind:`orientation`,id:String(e.revision),title:e.outlook,at:e.at,detail:e.reason,session:e.source?.sessionId,origin:e.source,rank:62,meta:`共同理解第 `+e.revision+` 版`,refs:e.revision>1?[Z(`orientation:`+(e.revision-1),`理解修订`,`revision`)]:[]})};x(e.orientation);let S=e=>r({kind:`file`,id:e.id,at:e.at,title:e.names[0],short:e.names.length>1?e.names.length+` 个文件`:void 0,session:e.sessionId,status:`ready`,origin:ns(e.startSeq)?{sessionId:e.sessionId,startSeq:e.startSeq,throughSeq:Number(e.id)}:void 0,detail:e.names.join(`  ·  `),meta:`交付回执 #`+e.id,rank:61});for(let t of e.deliveries??[])S(t);for(let t of e.changes??[])r({kind:`change`,id:t.id,change:t.id,origin:t.origin,title:t.summary,at:t.updatedAt??t.at,detail:t.reason,text:t.history?.map(e=>e.at+` · `+e.event).join(`
`),session:t.sessionId,status:t.status,rank:64,refs:t.parentId?[Z(`change:`+t.parentId,`承接候选`)]:[]});for(let t of e.activation?.receipts??[])r({kind:`receipt`,id:t.id,title:`加载回执`,short:t.status===`runtime-loaded`?`已加载`:`加载回执`,change:t.changeId,at:t.updatedAt,status:t.status,detail:t.error||t.loadedAt,refs:[Z(`change:`+t.changeId,`加载回执`)],rank:47});for(let t of e.activity??[])i(t);for(let t of e.opportunities??[])r({kind:`opportunity`,id:t.id,session:t.sessionId,title:t.reason,at:t.createdAt,detail:t.resolution,status:t.state,rank:22,refs:t.revisitIds.map(e=>Z(`revisit:`+e,`触发复查`))});for(let t of e.revisits??[]){r({kind:`revisit`,id:t.id,session:t.sessionId,title:t.condition?.description||t.reason,origin:t.source?.turn,at:t.createdAt,detail:t.resolution,rank:32,status:t.state,refs:[Z(ss(t.intentId,t.intentRevision),`安排复查`),...t.matchedEventId?[Z(`event:`+t.matchedEventId,`候选事件`)]:[]]});let e=t.opportunityId&&n.get(`opportunity:`+t.opportunityId);e&&e.session===t.sessionId&&e.refs.push(Z(`revisit:`+t.id,`触发复查`))}for(let t of e.decisions??[])r({kind:`decision`,id:t.id,title:t.reason,session:t.turn?.sessionId,origin:t.turn,at:t.at,rank:42,status:t.decision,short:{act:`行动`,defer:`推迟`,inquire:`询问`,learn:`学习`,refrain:`不行动`}[t.decision],refs:[Z(`opportunity:`+t.opportunityId,`作出决定`),...t.intentId&&t.intentRevision?[Z(ss(t.intentId,t.intentRevision),`审视意图`)]:[]]});let C=/* @__PURE__ */ new Map;for(let e of t){for(let t of e.intents)_({...t,title:t.statement},!0);for(let t of e.outlooks)x(t);for(let t of e.files)S(t);for(let t of e.exchanges)r({kind:`exchange`,id:t.sessionId+`/`+t.startSeq,title:t.request||t.reply||`会话回合`,session:t.sessionId,at:t.at,origin:t,detail:t.reply,meta:`对话摘录`,rank:17});for(let t of e.activity)i(t);for(let t of e.materials)r({kind:`material`,id:t.id,title:t.tool?as(t.tool):t.layer===`vision`?`视觉观察`:`材料`,origin:t.turn,at:t.at,session:t.turn?.sessionId,meta:t.tool,status:t.outcome,rank:15});for(let t of e.runs){let e=[Z(`memory:`+t.memoryId,`依此实践`)];r({kind:`run`,id:t.id,at:t.at,title:t.reason,origin:t.source,session:t.source?.sessionId,status:t.state,rank:39,refs:e});for(let e of t.materials)C.set(e,t.id)}for(let t of e.observations){let e=t.kind===`activation-loaded`&&t.source?.kind===`system`&&t.id===`activation-loaded:`+t.source.reference?n.get(`receipt:`+t.source.reference):void 0,i=e?.status===`runtime-loaded`&&t.sessionId===a,o=i?[Z(e.key,`启动通知`)]:[],s=t.sessionId===a&&t.source?.kind===`system`&&t.id===`task-result:`+t.source.reference&&(t.kind===`task-result`||t.kind===`task-status`)&&t.ticketId;s&&o.push(Z(`task:`+s,t.kind===`task-result`?`事项反馈`:`事项通知`)),t.visual&&t.kind===`native-vision`&&t.sessionId===a&&t.source?.kind===`self`&&o.push(Z(`material:`+t.id,`视觉观察`)),r({kind:`event`,id:t.id,at:t.at,title:t.summary,detail:t.reason,session:t.sessionId,rank:i?74:19,origin:t.source?.turn,task:s||void 0,short:i?`观察到加载`:void 0,refs:o});let c=t.opportunityId&&n.get(`opportunity:`+t.opportunityId);c&&c.session===t.sessionId&&t.disposition===`queued`&&(c.refs.push(Z(`event:`+t.id,`触发思考`)),c.short=`思考机会`)}}for(let[e,t]of C){let r=n.get(`material:`+e);r&&(r.refs??=[]).push(Z(`run:`+t,`实践产出`))}for(let e of n.values()){let t=e.kind===`task`?e.session:e.origin?.sessionId??(cs.has(e.kind)?e.session:void 0);if(t&&t!==a){let r=n.get(`session:`+t);r&&r!==e&&(e.refs??=[]).push(ts(r.key,e.kind===`task`?`执行会话`:e.origin?`来源会话`:`所属会话`))}if(!e.origin)continue;let r=ds(e),i=r&&n.get(`exchange:`+r);i&&i!==e&&ds(i)===r&&e.origin.throughSeq!==void 0&&e.origin.throughSeq<=i.origin.throughSeq&&(e.refs??=[]).push(ts(i.key,`记录于此回合`))}return n}let ds=({origin:e})=>e?.sessionId&&ns(e.startSeq)&&(e.throughSeq===void 0||ns(e.throughSeq)&&e.throughSeq>=e.startSeq)?e.sessionId+`/`+e.startSeq:void 0;function ec(e,t=[]){let n=us(e,t),r=[...n.values()],i=/* @__PURE__ */ new Map,a=/* @__PURE__ */ new Map,o=/* @__PURE__ */ new Map,s=(e,t,n)=>{let r=e.get(t);r?r.push(n):e.set(t,[n])};for(let e of r){if(e.kind===`log`&&!e.refs)continue;e.time=rs(e.at);let t=ds(e);if(t&&s(o,t,e),!e.refs?.length)continue;let r=/* @__PURE__ */ new Set;for(let t of e.refs??[]){if(r.has(t.key))continue;if(r.add(t.key),e.key===t.key||!n.has(t.key)){e.missing=(e.missing??0)+1;continue}let o={from:t.key,to:e.key,why:t.why,...t.context&&{context:!0},...t.effect&&{effect:t.effect}};s(i,e.key,o),s(a,t.key,o)}}let c=r.filter(e=>e.rank>=90).sort((e,t)=>t.rank-e.rank)[0],l=c&&ds(c),u=e=>(i.get(e)?.length??0)+(a.get(e)?.length??0);r.sort((e,t)=>t.time-e.time||e.key.localeCompare(t.key));let d=r.filter(e=>e.kind!==`log`),f=e=>!e.context&&e.effect!==`revision`&&e.effect!==`withdrawn`&&e.effect!==`pending`&&e.effect!==`rejected`,p=new Map(d.map((e,t)=>{let n=i.get(e.key)?.filter(f).length??0,r=a.get(e.key)?.filter(f).length??0,o=(e.kind===`goal`||e.kind===`task`||e.kind===`intent`)&&e.rank>=90,s=e===c||l&&ds(e)===l,u=n&&r?78:n>1||r>1?60:0,d=e.status===`superseded`||e.status===`rejected`||e.status===`依据失效`,p=(e.corrected&&e.status===`accepted`?172:50)/(1+t/8);return[e.key,(d?-104:0)+(o?500:s?310:0)+u+Math.min(5,n+r)*16+e.rank+p]}));d.sort((e,t)=>p.get(t.key)-p.get(e.key));let m=/* @__PURE__ */ new Set,h=[],g=r.filter(e=>!u(e.key));for(let e of d){if(m.has(e.key)||!u(e.key))continue;let t=[e];m.add(e.key);for(let e of t){let r=e=>{m.has(e)||(m.add(e),t.push(n.get(e)))};for(let t of i.get(e.key)??[])r(t.from);for(let t of a.get(e.key)??[])r(t.to)}h.push({head:e,members:t,independent:!1})}return g.length&&h.push({head:g[0],members:g,independent:!0}),{points:r,byKey:n,inputs:i,outputs:a,turns:o,groups:h,live:c,primary:d.find(e=>e.rank>0),degrees:u}}let tc=e=>e.startsWith(`event:`)||e.startsWith(`intent:1/`);function nc(e,t,n,r,i,a){let o=/* @__PURE__ */ new Set,s=/* @__PURE__ */ new Set;for(let{page:e,independentKeys:t}of i){for(let t of e.observations)o.add(`event:`+t.id);for(let t of e.intents)o.add(`intent:`+t.revision+`/`+t.id);for(let e of t??[])s.add(e)}let c=o.size?ec(e,[...n.pages,...i.map(e=>e.page)]):t,l=r.direct,u=r.independent;for(let[e,t]of c.inputs)if(!o.has(e))for(let e of t)e.context||l++;for(let e of s)c.degrees(e)&&u--;for(let e of c.groups.find(e=>e.independent)?.members??[])o.has(e.key)||u++;let d={...r,shown:c.points.length,total:t.points.length+r.total,rows:r.total,direct:l,independent:u,active:a};return{...c,primary:t.primary&&c.byKey.get(t.primary.key)||c.primary,archive:d}}function rc(e,t,n,r,i,a){let[o,s]=(0,y.useState)(),[c,l]=(0,y.useState)(),[u,d]=(0,y.useState)(0),f=e.largeHistory?n.archive:void 0,p=n.phase===`ready`,m=f&&a&&!t.byKey.has(a)&&tc(a)?a:!t.points.length&&p?f?.groups[0]?.key:void 0,h=m&&c?.key===m?c.cursor:void 0,g=(0,y.useMemo)(()=>{let e=/* @__PURE__ */ new Set;if(f&&p){for(let n of t.points)if(n.missing)for(let r of n.refs??[])tc(r.key)&&!t.byKey.has(r.key)&&e.add(r.key)}return[...e]},[f,t,p]),_=f&&r&&(m||g.length)?JSON.stringify([e.reading,m,h,g,f.total]):``;(0,y.useLayoutEffect)(()=>{if(!_||!r||!p)return;let t=new AbortController;return(async()=>{let n=[];for(let i=0;i<Math.max(1,g.length);i+=32)if(n.push(await r({...i?{}:{key:m,cursor:h},pins:g.slice(i,i+32)},t.signal,e.reading)),t.signal.aborted)return;s({lookup:_,data:n})})().catch(e=>{t.signal.aborted||(e instanceof co?i():s({lookup:_,failed:!0}))}),()=>t.abort()},[_,p,u,r,i]);let v=_&&o?.lookup===_?o:void 0,b=m&&a,x=(0,y.useMemo)(()=>f?nc(e,t,n,f,v?.data??[],b):t,[t,f,v?.data,b]),S=v?.data?.[0]?.next;return{map:x,phase:n.phase===`ready`?v?.failed?`failed`:_&&!v?`loading`:`ready`:n.phase,retry:()=>{s(void 0),d(e=>e+1)},more:m&&S?()=>l({key:m,cursor:S}):void 0,reset:()=>l(void 0)}}function ic(e,t,n,r,i){let[a,o]=(0,y.useState)(),[s,c]=(0,y.useState)(),[l,u]=(0,y.useState)(0),d=a?.q===r?a.value:void 0,f=t&&e.largeHistory?JSON.stringify([r,d,i,e.reading]):``;(0,y.useLayoutEffect)(()=>{if(!f||!t)return;let a=new AbortController,o=setTimeout(()=>{t(i?{pins:i.filter(tc)}:{q:r,cursor:d},a.signal,e.reading).then(e=>{a.signal.aborted||c({id:f,value:e})}).catch(e=>{a.signal.aborted||(e instanceof co?n():c({id:f}))})},r?210:0);return()=>{a.abort(),clearTimeout(o)}},[f,t,n,l]);let p=f&&s?.id===f?s:void 0,m=(0,y.useMemo)(()=>{if(!p?.value)return[];let{page:t}=p.value,n=ec({...e,tasks:[],memories:[],reflections:[],activity:[],intentions:[],sessions:[],changes:[],opportunities:[],decisions:[],revisits:[],deliveries:[],orientation:void 0,working:void 0,pursuit:void 0,activation:void 0},[t]);return i?n.points.filter(e=>i.includes(e.key)):n.points},[p]),h=p?.value?.next;return{items:m,waiting:!!f&&!p,failed:!!p&&!p.value,retry:()=>{c(void 0),u(e=>e+1)},more:h?()=>o({q:r,value:h}):void 0,reset:()=>o(void 0)}}let ac={记录于此回合:`来源对话`,会话摘录:`来源会话`,事项成果:`所属事项`,事项材料:`所属事项`,修订:`原记录`,拟修订:`原记录`,改写判断:`原判断`,理解修订:`此前理解`,意图修订:`先前意图`,承接候选:`此前候选`,依此实践:`采用方法`,实践产出:`实践`,加载回执:`自身改动`,上级事项:`上级事项`,执行回执:`所属目标`,复核引用:`所属目标`,当前工具:`所属目标`,计划:`所属目标`,启动通知:`加载回执`,触发思考:`观察`,检验对象:`原判断`},oc=(e,t)=>t?ac[e.why]||e.why:e.why===`关联会话`?`活动记录`:e.why===`来源会话`?`会话记录`:e.why===`执行会话`?`执行事项`:e.why===`记录于此回合`?`本回合记录`:e.why===`依据意图`?`落实意图`:e.why===`依据`?`据此形成`:e.why===`原有依据`?`曾以此为据`:e.why===`来源事项`?`事项记录`:e.why===`上级事项`?`下级事项`:e.why;function sc(e,t){let n=e.inputs.get(t.key)??[],r=e.outputs.get(t.key)??[],i=n.filter(e=>!e.context),a=r.filter(e=>!e.context),o=i.filter(e=>e.effect===`withdrawn`),s=a.filter(e=>e.effect===`withdrawn`),c=i.find(e=>e.effect===`revision`),l=a.find(e=>e.effect===`revision`),u=i.filter(e=>e.why===`依据`),d=a.filter(e=>e.why===`依据`);if(a.some(e=>e.effect===`counter`))return a.some(e=>e.why===`观察材料`)?{note:`同一份材料既被引用，又构成反例`}:{note:`这条记录在检验中成为反例或被否定`};if(t.kind===`decision`&&i.some(e=>e.why===`审视意图`)&&a.some(e=>e.why===`据决定更新`))return{note:`复查原有意图后作出决定，意图随之更新`};if(t.kind===`event`&&i.some(e=>e.why===`事项反馈`)&&a.some(e=>e.why===`触发思考`))return{note:`事项回执触发了新的思考机会`};if(t.kind===`run`&&i.some(e=>e.why===`依此实践`)&&a.some(e=>e.why===`实践产出`))return{note:`按既有做法执行，留下实测材料`};if(o.length)return{note:o.length+` 项依据失效`+(u.length?`，另有 `+u.length+` 项依据保留`:``),detail:s.length?s.length+` 项后续失去依据`:`失效前的原件仍可查阅`};if(s.length)return{note:(l?`已修订，`:``)+s.length+` 项直接引用失去依据`,detail:l?`修订和原有引用可分别查看`:`查看原件可核对失效原因`};if(t.status===`适用范围受限`)return{note:i.some(e=>e.effect===`counter`)?`检验出现反例，适用范围受限`:`适用范围受限，原件仍可追溯`};if(i.some(e=>e.effect===`conflict`))return{note:`检验有分歧，需核对原件`};if(i.some(e=>e.effect===`counter`))return{note:`有反例或被否定的判断，点开可核对`};if(i.some(e=>e.effect===`pending`))return{note:`拟议中的修订，尚未代替原记录`};if(i.some(e=>e.effect===`rejected`))return{note:`修订未接纳，保留提案记录`};if(c&&t.corrected){let t=(e.outputs.get(c.from)??[]).filter(e=>e.effect===`withdrawn`).length;return{note:t?`本人已纠正，原记录有 `+t+` 项直接引用失效`:`本人已纠正，可回看原记录`}}if(u.length>1)return{note:u.length+` 项依据在此汇合`+(d.length?`，`+d.length+` 项后续引用`:``)};if(d.length>1)return{note:d.length+` 项后续共同引用这条记录`};if(c)return{note:c.why+`，可沿原记录回看`};if(l)return{note:`已有修订，可从依据查看新记录`};if(i.length&&a.length)return{note:`有 `+i.length+` 项来由，也有 `+a.length+` 项后续`};if(i.length||a.length){let e=i[0]??a[0];return{note:oc(e,!!i.length)+` · 可查原件`}}return t.missing?{note:`有引用尚未核实，暂不连接`}:{note:n.length||r.length?`只有归属记录，尚无承接依据`:`独立记录，按时间定位`}}let{sin:cc,cos:lc,min:uc,max:dc,hypot:el}=Math,tl=(e,t,n)=>uc(n,dc(t,e)),nl=e=>1.17*uc(e.width,e.height);function rl(e){let t=lc(e.yaw),n=cc(e.yaw),r=lc(e.pitch),i=cc(e.pitch),a=nl(e),o=e.width>e.height*1.24;return s=>{let c=s.x-e.target[0],l=s.y-e.target[1],u=s.z-e.target[2],d=o?l:c,f=o?-c:l,p=u*t-d*n,m=e.distance-f*i-p*r,h=a/m;return{x:e.width/2+(d*t+u*n)*h,y:e.height/2-(f*r-p*i)*h,radius:s.radius*h,depth:m}}}function il(e,t,n){let r={width:1,height:1,dpr:1,target:[0,0,0],distance:4,yaw:0,pitch:0},i=window.matchMedia(`(prefers-reduced-motion: reduce)`),a=/* @__PURE__ */ new Map,o=new AbortController,s=o.signal,c=0,l=!1,u=!1,d=!1,f=4,p=0,m=0,h=0,g=0,_=0,v,y,b=()=>3.4/dc(r.width,r.height*.76,240),x=()=>{!d&&!c&&(c=requestAnimationFrame(w))},S=()=>({yaw:r.yaw,pitch:r.pitch,distance:r.distance,target:[...r.target]}),C=()=>{let t=JSON.stringify(S());e.dataset.pose!==t&&(e.dataset.pose=t)};function w(e){if(c=0,d)return;let n=tl(e-_,1,40);if(_=e,v){let{from:t,to:n,start:i,duration:a}=v,o=tl((e-i)/a,0,1),s=o*o*(3-2*o);r.distance=t.distance*(n.distance/t.distance)**+s;let c=n.distance<t.distance?1-(1-s)**2:s*s;r.target=t.target.map((e,t)=>e+(n.target[t]-e)*c),r.yaw=t.yaw+(n.yaw-t.yaw)*s,r.pitch=t.pitch+(n.pitch-t.pitch)*s,o>=1&&(r.distance=n.distance,r.target=[...n.target],r.yaw=n.yaw,r.pitch=n.pitch,v=void 0)}else if(!a.size&&(h||g)){let e=.8**(n/16.7);r.yaw+=h*n,r.pitch=tl(r.pitch+g*n,-1.53,1.53),h*=e,g*=e,Math.abs(h)+Math.abs(g)<4e-5&&(h=g=0)}let i=!!v||!!h||!!g||a.size>0||e<m;t(y?{...r,...y}:r,i),i||C(),(v||!a.size&&(h||g))&&x()}function T(){v=y=void 0,h=g=0}function E(){T(),u=!0,x()}let D=(e,t,n=r.distance/nl(r))=>{let i=lc(r.yaw),a=cc(r.yaw),o=lc(r.pitch),s=cc(r.pitch),c=r.width>r.height*1.24,l=(-e*i+t*a*s)*n,u=t*o*n;r.target=[r.target[0]+(c?-u:l),r.target[1]+(c?l:u),r.target[2]+(-e*a-t*i*s)*n]};function O(e,t=r.width/2,n=r.height/2){if(d)return;E();let i=r.distance;r.distance=tl(i*e,.034,f*3),D(r.width/2-t,r.height/2-n,(i-r.distance)/nl(r)),m=performance.now()+105,clearTimeout(p),p=window.setTimeout(x,130)}let k=e.parentElement;k.addEventListener(`wheel`,t=>{if(d)return;t.preventDefault();let n=e.getBoundingClientRect();O(Math.exp(tl(t.deltaY*(t.deltaMode===1?.035:.00165),-.9,.9)),t.clientX-n.x,t.clientY-n.y)},{signal:s,passive:!1}),e.addEventListener(`contextmenu`,e=>e.preventDefault(),{signal:s});let A;document.addEventListener(`click`,e=>{if(!A||!e.isTrusted||e.detail===0)return;let t=A;A=void 0,performance.now()-t.at<650&&el(e.clientX-t.x,e.clientY-t.y)<4&&(!(`pointerType`in e)||e.pointerType===`touch`&&(e.pointerId===t.id||e.pointerId===0))&&(e.stopImmediatePropagation(),e.preventDefault())},{capture:!0,signal:s}),k.addEventListener(`pointerdown`,t=>{if(d)return;let n=t.target.closest(`.sp-caption`)??void 0;t.button>2||t.target!==e&&!n||(T(),e.setPointerCapture(t.pointerId),a.set(t.pointerId,{caption:n,x:t.clientX,y:t.clientY,startX:t.clientX,startY:t.clientY,pan:t.button!==0||t.shiftKey}),l=a.size===1&&t.button===0,_=performance.now())},{signal:s});let j=0,M;e.addEventListener(`pointermove`,t=>{let n=a.get(t.pointerId);if(!n)return;let o=t.clientX,s=t.clientY,c=o-n.x,d=s-n.y;if(l&&el(o-n.startX,s-n.startY)<5){if(!n.caption&&!n.pan&&!i.matches){let e=b();y={yaw:r.yaw+c*e,pitch:tl(r.pitch+d*e,-1.53,1.53)},x()}return}y=void 0,l=!1,u=!0;let f=performance.now();if(a.size>1){let t=[...a.values()].find(e=>e!==n),r=M??=e.getBoundingClientRect(),i=dc(8,el(n.x-t.x,n.y-t.y))/dc(8,el(o-t.x,s-t.y));D(c/2,d/2),O(i,(o+t.x)/2-r.x,(s+t.y)/2-r.y)}else if(n.pan)D(c,d);else{let e=b();r.yaw+=c*e,r.pitch=tl(r.pitch+d*e,-1.53,1.53);let t=tl(f-j,9,100);h=tl(c*e/t,-.006,.006),g=tl(d*e/t,-.006,.006)}n.x=o,n.y=s,j=f,x()},{signal:s});let N=t=>{let r=a.get(t.pointerId);if(r&&a.delete(t.pointerId)){if(M=y=void 0,(t.type!==`pointerup`||i.matches||performance.now()-j>65)&&(h=g=0),l&&t.type===`pointerup`){let i=e.getBoundingClientRect();t.pointerType===`touch`&&(A={id:t.pointerId,x:t.clientX,y:t.clientY,at:performance.now()}),r.caption?r.caption.click():n(t.clientX-i.x,t.clientY-i.y)}l=!1,x()}};for(let t of[`pointerup`,`pointercancel`,`lostpointercapture`])e.addEventListener(t,N,{signal:s});function P(e,t,n=!1,a=!1,o=!1){if(d)return;T(),u=o;let s={...r,target:e,distance:tl(t,.034,f*3)};n&&(s.yaw=Math.round(r.yaw/(2*Math.PI))*2*Math.PI,s.pitch=0),i.matches||a?Object.assign(r,s):v={from:{...r},to:s,start:performance.now(),duration:430},x()}return e.addEventListener(`keydown`,e=>{if(!d){if(e.key===`+`||e.key===`=`)O(.72);else if(e.key===`-`)O(1/.72);else if(e.key===`Home`)P([0,0,0],f,!0);else{let t=Number(e.key===`ArrowRight`)-Number(e.key===`ArrowLeft`),n=Number(e.key===`ArrowDown`)-Number(e.key===`ArrowUp`);if(!t&&!n)return;E(),e.shiftKey?D(t*34,n*34):(r.yaw+=t*.17,r.pitch=tl(r.pitch+n*.14,-1.53,1.53))}e.preventDefault()}},{signal:s}),{view:r,update:x,fly:P,zoom:O,pause:function(t){if(t===d)return;if(!(d=t)){x();return}v&&(u=!0),T(),l=!1,M=void 0,m=_=j=0,clearTimeout(p),cancelAnimationFrame(c),c=0;let n=[...a.keys()];a.clear();for(let t of n)e.hasPointerCapture?.(t)&&e.releasePointerCapture(t);C()},pose:S,follow:function(e,t){if(d||e.every((e,n)=>e===t[n]))return;let n=n=>{n.target=n.target.map((n,r)=>n+(t[r]-e[r]))};n(r),v&&(n(v.from),n(v.to)),x()},restore(e,t=!0){d||(E(),u=t,r.yaw=e.yaw,r.pitch=e.pitch,r.distance=e.distance,r.target=[...e.target])},get paused(){return d},get free(){return u},setFit(e){f=e},dispose(){o.abort(),cancelAnimationFrame(c),clearTimeout(p)}}}let{min:al,max:Q,sqrt:ol,hypot:sl,log2:cl}=Math,ll=(e,t)=>e.time-t.time||t.i-e.i,ul={width:.945,height:.91},{sin:dl,cos:eu,tanh:tu,abs:nu}=Math,ru=(e,t,n)=>[e*(1-n/7.5),t*(1-n/7.5),n],iu=e=>[e.x/(1-e.z/7.5),e.y/(1-e.z/7.5),e.z];function au(e,t,n){let r=e+.23*t,i=t+.145*e+.09-.035*e*t;return ru(r,i,3.2*tu((n-.36*t-.22*e)/3.2))}function ou(e,t,n,r,i){let a=au(t,n,r);e.x=a[0],e.y=a[1],e.z=a[2],e.radius=i*(1-a[2]/7.5)}let su=(e,t)=>[(e[0]-t[0])/2,(e[1]-t[1])/2,(e[2]-t[2])/2];function cu(e,t,n,r,i,a,o,s,c,l){let u=a(o,c),d=a(o,l),f=(c+l)*.5,p=su(a(o+s,f),a(o-s,f)),m=su(d,u);e.x=(u[0]+d[0])/2,e.y=(u[1]+d[1])/2,e.z=(u[2]+d[2])/2,e.tile={u:p,v:m,group:t,row:n,index:r,count:i};let h=sl(...p),g=sl(...m);e.radius=Q(.0025,al(.38,e.end?h*.94:ol(h*g)))}function lu({marks:e,links:t}){if(t.length!==e.length-1||t.some(e=>e.effect!==`revision`))return;let n=/* @__PURE__ */ new Map,r=new Map(e.map(e=>[e.i,e])),i;for(let t of e){if(t.after>1||t.before>1)return;t.before||(i=t)}if(!i)return;for(let e of t)n.set(e.a,e.b);let a=[i];for(let e of a){let t=n.get(e.i);t!=null&&a.push(r.get(t))}if(a.length===e.length)return a}function uu(e,t,n){if(!e.length)return;let r=e.slice(1).map((t,n)=>t.time-e[n].time).filter(e=>e>0).sort((e,t)=>e-t),i=Q(1,r[r.length-1>>1]??0),a=Q(8,i*7),o=[],s=0,c=0,l=n;for(let t=1;t<=e.length;t++){let n=t===e.length?1/0:e[t].time-e[t-1].time;if(!(n<=a)){for(let e=c,n=0;e<t;n++){let r=Math.floor(2+.63*ol(e-c)),i=al(r,t-e);o.push({period:l,size:t-c,at:s++,row:n,count:i,start:e,capacity:r}),e+=i}c=t,l++,t!==e.length&&(s+=al(5,.48+.72*cl(n/a)))}}let u=t===0,d=al(1,.23+ol(e.length/900)),f=al(1,.33+ol(e.length/320));for(let n of o){let r=.8+.18/(1+(e[n.start+n.count-1].time-e[n.start].time)/i),a=(e,n)=>{let i=(1-2*n)*d,a=r*f*e*(1-(u?.62:.49)*i*i);if(u)return ru(2.04*i-1.41*a,2.59*i+1.28*a,1.12*a-2.07*i);let o=Q(0,i)**2,s=.16+1.46*i+.32*a-.23*o,c=-2.93+.24*i+(.44-.08*i)*a-.25*o,l=-.38-.8*i-.5*a-.43*i*i+.34*a*a+.23*i*a;return ru(t*s,t*c,t*l)};for(let t=0;t<n.count;t++){let r=e[n.start+t];r.period=n.period,r.burst=n.size;let i=(2*t+1)/n.capacity-1;cu(r,n.period,n.row,t,n.count,a,i,ul.width/n.capacity,(n.at+.5*(1-ul.height))/s,(n.at+.5*(1+ul.height))/s)}}}function du(e,t,n){let r=e.map(e=>e.length**.36),i=r.reduce((e,t)=>e+t,0),a=r.reduce((e,t)=>Q(e,t),0),o=e.map(e=>cl(1+Q(0,e.at(-1).time-e[0].time)/e.length)),s=o.slice().sort((e,t)=>e-t)[o.length>>1]??0,c=r.map((e,t)=>{let n=r.slice(Q(0,t-3),t+4);return n.reduce((e,t)=>e+t,0)/n.length}),l=0;for(let[u,d]of e.entries()){let e=r[u]/i,f=l*2+e-1;l+=e;let p=r[u]/a,m=tu((o[u]-s)*.5),h=Q(0,1-7*e),g=p*(1-h)+c[u]/a*h,_=d.map((e,t)=>t&&e.time&&d[t-1].time?Q(0,e.time-d[t-1].time):0),v=_.reduce((e,t)=>e+t,0),y=(e,n)=>{let r=(1-2*n)*(.24+.78*g**1.37)*(1-.56*f*f*h)+(.17-.1*h)*m;if(!t)return ru(1.49*e+1.45*r,2.35*r-1.01*e+.28*(1-r*r),-.87*e-1.91*r);let i=-1.49+1.14*e+.41*r+.07*(1-r*r),a=2.88+.32*e-.104*e*e+.58*r+.046*(1-r*r),o=-2.38-.98*r-.19*e;return ru(-t*i,-t*a,-t*o)},b=0,x=0;for(let[t,r]of d.entries()){b+=_[t];let i=(t+1)/d.length,a=v?.76*i+.24*b/v:i;r.edition=(t+.5)/d.length,r.end=t===d.length-1,cu(r,n+u,t,0,1,y,f,e*.87,x,a),x=a}}}function ed(e,t,n){if(!e.length)return;if(e.length===1){n(e[0].marks,e[0].links,t);return}let r=e.map(e=>ol(e.links.length+e.marks.length)),i=r.reduce((e,t)=>e+t,0),a=1,o=r[0];for(;a<e.length-1&&o+r[a]*.5<i*.5;)o+=r[a++];let s=t.right-t.left>t.top-t.bottom,c=s?`left`:`bottom`,l=s?`right`:`top`,u=t[c]+(t[l]-t[c])*o/i;ed(e.slice(0,a),{...t,[l]:u},n),ed(e.slice(a),{...t,[c]:u},n)}function td(e,t,n,r,i){if(!e.length)return;e.sort(ll);let a=e.length,o=new Map(e.map(e=>[e.i,[]]));for(let e of t)e.context&&(o.get(e.a)?.push(n[e.b]),o.get(e.b)?.push(n[e.a]));let s=/* @__PURE__ */ new Map;for(let e of o.values())for(let t of e)(t.before||t.after)&&s.set(t.i,iu(t));let c=r.filter(e=>e.landmark).map(e=>{let[t,n]=iu(e);return{x:t,y:n,r:e.radius/(1-e.z/7.5)}}),l=!r.length&&n.length===a?al(1.78,ol(34/a)):al(1,ol(50/a)),u=e=>e.domain===`change`||e.state===`open`||e.kind===`task`||e.kind===`intent`,d=new Map(e.map((e,t)=>[e.i,t])),f=e=>(d.get(e.i)+.5)/a-.5,p=e=>{let t=f(e);return[.59/Q(1,l)-3.14*t,-4.69*t,-.74+1.49*t]},m=r.length<=90?t.flatMap(e=>{if(e.context||!n[e.a].landmark||!n[e.b].landmark)return[];let t=iu(n[e.a]),r=iu(n[e.b]);return[.26,.5,.74].map(e=>({x:t[0]*(1-e)+e*r[0],y:t[1]*(1-e)+e*r[1],r:.23}))}):[];function h(e,t,n,r,o=0){let[u,p,h]=t,g=f(e),_=cl(1+e.context),v=1/0,y=u,b=p,x=c.length>160||a>220,S=.52+.86*g,C=x?1:r?60:16,w=!x&&r&&m.length?c.concat(m):c;for(let e=0;e<C;e++){let t=S+e*2.39996,i=x?.12+.39*nu(g):ol(e)*(r?.263:.156)*Q(1,l),a=u+i*eu(t),o=p+i*dl(t),s=Q(-2.48,al(2.49,a)),c=al(2.75,Q(s>2.02?-2.06:-2.64,o)),d=(r?.32:.67)*i+sl(s-a,c-o);if(!x)for(let e of w){let t=sl((s-e.x)*.91,c-e.y),i=(r?1.13:.66)*(e.r+n)+.05;d+=Q(0,i-t)*(r?4:2.7)}d<v&&(y=s,b=c,v=d)}let T=Q(-4.3,al(2.43,h)),[E,D]=ru(y,b,T);e.x=E,e.y=D,e.z=T,e.radius=n*(1-T/7.5);let O=d.get(e.i);if(r)e.landmark=!0;else{let t=.48+.23*o+.12*(y-u)-.14*g,n=eu(t),r=dl(t),a=e.radius*(1.62+.19*_),s=e.radius*.52;e.tile={u:[n*a,r*a,-.56*a],v:[-r*s,n*s,.23*s],group:i+O,row:0,index:0,count:1}}e.context||(e.period=i+O,e.burst=1),c.push({x:y,y:b,r:n}),s.set(e.i,iu(e))}function g(e,t=!1){let n=0,r=0,i=0,a=0;for(let c of o.get(e.i)){let e=s.get(c.i);if(!e||t&&c.domain===`session`)continue;let o=c.kind===`exchange`?2:c.domain===`session`?.45:1;n+=e[0]*o,r+=e[1]*o,i+=e[2]*o,a+=o}if(a)return[n/a,r/a,i/a]}for(let t of e)if(u(t)){let e=g(t)??p(t);h(t,[e[0],e[1],e[2]+.91],(t.domain===`change`?.365:.324)*l,!0)}let _=/* @__PURE__ */ new Map,v=/* @__PURE__ */ new Map;for(let t of e)if(t.thread!=null){let e=_.get(t.thread)??[];e.push(t),_.set(t.thread,e)}for(let e of _.values()){let t=0,n=e.map((n,r)=>{let i=e[r-1],a=i?.time&&n.time?Q(0,n.time-i.time):0;return r&&(t+=1+al(2.4,cl(1+a/1e3)*.48)),t});e.forEach((e,r)=>v.set(e.i,n[r]/Q(1,t)-.5))}for(let t of e)if(!u(t)&&t.kind===`exchange`){let e=g(t,!0),n=v.get(t.i)??f(t),[r,i,a]=e??p(t),o=cl(1+t.context);h(t,[r+.39*n-.22,i+.25+.21*n,a-(e?.88:.56)+.26*n],(.178+.049*o)*l,!1,n)}for(let t of e)if(!u(t)&&t.kind===`session`){let[e,n,r]=g(t)??p(t);h(t,[e+.08,n+.41,r-1.29],(.224+.042*cl(1+t.context))*l,!1)}for(let t of e)if(!s.has(t.i)){let e=g(t),[n,r,i]=e??p(t),a=f(t);h(t,[n+.43*a,r-.14+.26*a,i+(e?.35:0)],(.126+.038*cl(1+t.context))*l,!1)}}function nd(e,t,n,r){let i=Int32Array.from(e,e=>e.i);function a(e){for(;i[e]!==e;)i[e]=i[i[e]],e=i[e];return e}let o=t.filter(e=>!e.context&&!r.has(e.a)&&!r.has(e.b));for(let e of o)i[a(e.b)]=a(e.a);let s=/* @__PURE__ */ new Map,c=[],l=[];for(let t of e){if(r.has(t.i))continue;if(!t.before&&!t.after){t.context?l.push(t):c.push(t);continue}let e=a(t.i),n=s.get(e);n||s.set(e,n={marks:[],links:[]}),n.marks.push(t)}for(let e of o)s.get(a(e.a)).links.push(e);let u=[],d=[];for(let e of s.values()){let t=lu(e);t?u.push(t):(e.marks.sort(ll),d.push(e))}u.sort((e,t)=>ll(e[0],t[0])),d.sort((e,t)=>ll(e.marks[0],t.marks[0])),l.sort(ll),c.sort(ll);let f=d.flatMap(e=>e.marks).sort(ll),p=f.length||l.length,m=al(f[0]?.time??1/0,l[0]?.time??1/0),h=Q(f.at(-1)?.time??-1/0,l.at(-1)?.time??-1/0),g=p?(h-m)*.06:0,_=c.find((e,t)=>e.time>=h&&(c[t+2]?.time??1/0)-e.time<10),v=[],y=[];for(let e of c)!p||e.time>h+g||_&&e.time>=_.time?y.push(e):e.time<m-g?v.push(e):l.push(e);ed(d,{left:-2.23,right:2.23,bottom:-3.03,top:3.03},n);let b=u.filter(e=>p&&e[0].time<(m+h)/2),x=u.filter(e=>!p||e[0].time>=(m+h)/2);du(b,-1,0),du(x,p?1:c.length?-1:0,b.length),uu(v,-1,u.length),uu(y,p||u.length?1:0,u.length+v.length),td(l,t,e,f,u.length+c.length)}function rd(e){let t=1/0,n=1/0,r=1/0,i=-1/0,a=-1/0,o=-1/0,s=0;for(let c of e)t=al(t,c.x),i=Q(i,c.x),n=al(n,c.y),a=Q(a,c.y),r=al(r,c.z),o=Q(o,c.z),s=Q(s,c.radius);let c={x:(t+i)/2,y:(n+a)/2,z:(r+o)/2,radius:.5*sl(i-t,a-n,o-r)+1.6*s,maxRadius:s};if(e.length<=22)c.ids=e.map(e=>e.i);else{let s=i-t>Q(o-r,a-n)?`x`:a-n>o-r?`y`:`z`;e.sort((e,t)=>e[s]-t[s]);let l=e.length>>1;c.left=rd(e.slice(0,l)),c.right=rd(e.slice(l))}return c}function id(e,t,n,r,i){if(t.some(e=>e.context||e.kind!==`event`&&e.kind!==`intent`))return;let a=new Set(t.map(e=>e.i)),o=r.filter(e=>a.has(e.a)||a.has(e.b)),s=/* @__PURE__ */ new Map;for(let e of o){if(!a.has(e.a)||!a.has(e.b)||e.why!==`依据观察`||e.effect||e.context||n[e.a].kind!==`event`||n[e.b].kind!==`intent`)return;let t=s.get(e.b)??[];t.push(e.a),s.set(e.b,t)}let c=e.kind===`event`?[e.i]:s.get(e.i);if(!c||!o.length)return;let l=new Map(c.map((e,t)=>[e,t-(c.length-1)/2])),u=/* @__PURE__ */ new Map;for(let e of s.values()){let t=e.filter(e=>l.has(e));if(!t.length)return;let n=t.reduce((e,t)=>e+l.get(t),0)/t.length;for(let t of e)if(!l.has(t)){let e=u.get(t)??{sum:0,uses:0};e.sum+=n,e.uses++,u.set(t,e)}}let d=[...u].sort(([,e],[,t])=>e.sum/e.uses-t.sum/t.uses),f=d.filter(([,e],t)=>e.sum<0||e.sum===0&&t<d.length/2).length,p=(c.length-1)/2;for(let[e,[t]]of d.entries())l.set(t,e-f+(e<f?-p:p+1));if(l.size+s.size!==t.length)return;let m=.71*Math.min(1,4/Math.max(l.size,s.size));function h(e,t,n,r,a){e.x=1.17+m*(t+.22*n),e.y=2.21+m*(n+.29*t),e.z=1.66+m*(r-.18*t),e.radius=m*a,i.add(e.i)}for(let[t,r]of l){let i=n[t],a=u.has(t);h(i,r,a?.01:.1,a?-.32:.04,a?.15:i===e?.225:.177)}let g=[...s].map(([e,t])=>({p:n[e],joint:t.length>1,x:t.reduce((e,t)=>e+l.get(t),0)/t.length})).sort((e,t)=>e.x-t.x);for(let t of[!1,!0]){let n=g.filter(e=>e.joint===t),r=n.map(e=>e.x);for(let e=1;e<r.length;e++)r[e]=Math.max(r[e],r[e-1]+.84);let i=r.reduce((e,t,r)=>e+t-n[r].x,0)/Math.max(1,r.length);for(let[a,{p:o}]of n.entries()){let n=o===e;h(o,r[a]-i,t?-.67:.95,n?.3:t?-.13:-.46,n?.231:t?.175:.158)}}e.inspecting=!0;for(let e of o)e.bend=n[e.b].before===1?-.035:.08}function ad(e,t,n,r){let i=e?1.78*t:1.42+t,a=e?2.6*n:2.78+n,o=(e?0:-2.44)-.76*t+r;return[i*(1-o/7.5),a*(1-o/7.5),o]}function od(e,t){let n=e.reduce((e,t)=>e+t.events+t.intents,0),r=0;return e.map(e=>{let i=e.events+e.intents,a=r/n,o=(r+=i)/n,s=a+o-1,[c,l,u]=ad(t,s*1.29,.34*s,0),d=(t?1.73:.77)*Math.sqrt(o-a);return{...e,rows:i,x:c,y:l,z:u,radius:d,start:a,end:o,alone:t}})}function sd(e,t,n){if(!t.layers?.length)return;let r=[.048,.304,.365],i=[.63,.35,.114];for(let[o,s]of t.layers.entries()){let c=[t.nodes.length+o+1,0,0,40],l=s.joins/Math.max(1,s.intents),u=s.shared/Math.max(1,s.events),d=s.direct-s.intents,f=s.cross/Math.max(1,d),p=n?2:6,m=Math.max(1,Math.ceil((s.end-s.start)*(n?8:20)));function a(t,n,r){e.reserve((m+1)*(p+1),6*m*p);for(let i=0;i<=m;i++){let a=s.start+(s.end-s.start)*(i/m);for(let o=0;o<=p;o++){let s=2*o/p-1,l=e.size,u=r(2*a-1,s);e.put(u,a,s,c,[.37,.15,.9],t,n,[.15,.1,.12],1),i&&o&&e.quad(l-p-2,l-1,l-p-1,l)}}}if(a(r,.6,(e,t)=>ad(s.alone,1.29*e+.19*t,.34*e+(.3-.12*e*e)*t,.22*t-.11*t*t)),u&&a(r,.48+.24*u,(e,t)=>ad(s.alone,1.03*e+.19*t-.1*u,.43*e+(.24-.11*e*e)*t-.12*u,.54*u-.12*t+.1*e*t)),s.intents>s.joins&&a(i,.47+.21*(1-l),(e,t)=>ad(s.alone,.46+.81*e+.17*t,.43+.22*e-.12*e*e+(.25-.08*e*e)*t*Math.sqrt(1-l),-.23-.1*t+.28*e)),s.joins){let e=Math.log2(1+d/s.joins),t=Math.sqrt(l);a(r,.65,(e,n)=>ad(s.alone,.94*e+.16*n-.1,.08*e-.39+.17*e*e+(.27-.04*e*e)*n*t,.46-.38*f+.16*n+.5*e)),a(i,.51+.18*l,(n,r)=>ad(s.alone,.88*n+.37*r-.24,.13*n-.32+.06*n*n+(.36-.14*n*n)*r*t,.39+.29*e-.17*r-.36*n))}}}let cd={session:`session`,exchange:`session`,live:`session`,log:`activity`,tool:`activity`,file:`activity`,material:`activity`,run:`activity`,event:`activity`,opportunity:`activity`,revisit:`activity`,decision:`activity`,goal:`intent`,step:`intent`,task:`intent`,intent:`intent`,evidence:`intent`,frame:`intent`,claim:`intent`,check:`intent`,result:`intent`,memory:`memory`,reflection:`memory`,orientation:`memory`,change:`change`,receipt:`change`};function ld(e,t){let n=e.status;if(e.kind===`memory`){if(n===`superseded`)return`replaced`;if(n===`依据失效`)return`invalid`;if(n===`适用范围受限`)return`restricted`;if(n===`proposed`)return`open`;if(n===`rejected`)return`closed`;if(e.corrected&&n===`accepted`)return`revised`}if(e.kind===`claim`&&t.outputs.get(e.key)?.some(e=>!e.context&&e.effect===`counter`&&(t.byKey.get(e.to)?.kind===`check`||t.byKey.get(e.to)?.kind===`frame`)))return`invalid`;if(e.kind===`intent`||e.kind===`task`||e.kind===`goal`){if(n===`done`||n===`completed`||n===`merged`||n===`closed`||n===`stopped`||n===`cancelled`||n===`dropped`)return`closed`;if(e.kind===`intent`&&t.outputs.get(e.key)?.some(e=>!e.context&&e.effect===`revision`&&t.byKey.get(e.to)?.kind===`intent`))return`normal`;if(n===`open`||n===`waiting`||n===`choice`||n===`等待决定`)return`open`}return e.kind===`opportunity`&&n===`awaiting_decision`?`open`:e.kind===`opportunity`&&n===`settled`?`closed`:`normal`}function ud(e){let t=/* @__PURE__ */ new Map;for(let n of e){if(n.point.kind!==`intent`)continue;let e=/^([1-9]\d*)\/(.+)$/s.exec(n.point.id);if(!e)continue;let r=Number(e[1]),i=e[2];if(!Number.isSafeInteger(r))continue;let a=t.get(i);!a||a.revision<r?(a?.node.state===`open`&&(a.node.state=`normal`),t.set(i,{revision:r,node:n})):a.revision>r&&n.state===`open`&&(n.state=`normal`)}}function dd(e){let t=e.points.map(t=>({point:t,domain:cd[t.kind],state:ld(t,e)}));ud(t);let n=[];for(let t of e.inputs.values())for(let r of t)r.from!==r.to&&e.byKey.has(r.from)&&e.byKey.has(r.to)&&n.push(r);return{nodes:t,edges:n}}function ef(e){let{nodes:t,edges:n}=dd(e),r=/* @__PURE__ */ new Map,i=[];return t.forEach(({point:e},t)=>{e.kind===`exchange`&&e.session&&(r.has(e.session)||r.set(e.session,r.size),i.push([t,r.get(e.session)]))}),{...i.length?{turns:i}:{},keys:t.map(e=>e.point.key),times:t.map(e=>e.point.at),status:t.map(e=>e.point.status),ranks:t.map(e=>e.point.rank),domains:t.map(e=>e.domain),states:t.map(e=>e.state),groups:e.groups.filter(e=>!e.independent).map(e=>e.members.map(e=>e.key)),edges:n,current:e.live?.key,primary:e.primary?.key,...e.archive?.groups.length?{ranges:e.archive.groups,inspecting:e.archive.active}:{}}}let tf=(e,t)=>t.fit*Math.max(1,1.29*Math.min(e.width,e.height)/Math.max(e.width,e.height));function nf(e){let t=/* @__PURE__ */ new Map,n=[];for(let r of e.nodes)t.set(r.key,r),n.push([]);for(let t of e.edges)n[t.a].push(t),n[t.b].push(t);return{...e,byKey:t,incident:n}}let{sin:rf,cos:af,min:of,max:sf,atan2:cf,sqrt:lf,hypot:uf,PI:df}=Math,ep=e=>e.before+e.after,tp=e=>1+Math.log2(1+ep(e))+.24*Math.log2(1+e.context),np=e=>1-e.z/7.5,rp=e=>e.x/np(e),ip=e=>e.y/np(e);function ap(e,t,n){let r=rp(t)-rp(e),i=ip(t)-ip(e),a=uf(r,i),o=(rp(e)+rp(t))*i>(ip(e)+ip(t))*r?1:-1,s=n.bend??o*(n.context?.08:n.effect===`revision`?.31:.12),c=(e.z+t.z)/2+(n.context?-.22:.21)*of(2.8,a),l=1-c/7.5;return[((rp(e)+rp(t))/2+i*s)*l,((ip(e)+ip(t))/2-r*s)*l,c]}function op(e,t,n,r){let i=t.length,{left:a,right:o,bottom:s,top:c}=r,l=o-a,u=c-s,d=new Map(t.map((e,t)=>[e.i,t])),f=t.map(()=>[]),p=t.map(()=>[]),m=new Int32Array(i),h=new Int32Array(i);for(let e of n){let t=d.get(e.a),n=d.get(e.b);f[t].push(n),f[n].push(t),e.effect!==`counter`&&e.effect!==`revision`&&(p[t].push(n),m[n]++)}let g=t.flatMap((e,t)=>m[t]?[]:[t]),_=0;for(let e of g)for(let t of p[e])h[t]=sf(h[t],h[e]+1),--m[t]||(_=sf(_,h[t]),g.push(t));let v=t.map(e=>e.domain===`memory`?-1:e.kind===`intent`||e.kind===`goal`?1:e.kind===`decision`||e.kind===`opportunity`?.62:e.kind===`material`||e.kind===`evidence`?-.54:0),y=v;for(let e=0;e<5;e++)y=f.map((e,t)=>{let n=e.reduce((e,t)=>e+y[t],0)/sf(1,e.length);return v[t]?v[t]*.7+n*.3:n});let b=sf(1,i-1),x=y.reduce((e,t)=>sf(e,t),-1),S=y.reduce((e,t)=>of(e,t),1),C=sf(2,Math.round(lf(i)*1.31)),w=Array.from({length:C},()=>[]),T=t.map((e,t)=>{let n=t/b;return!_||m[t]||!h[t]?n:.39*n+.61*h[t]/_}),E=t.map((e,t)=>t).sort((e,t)=>T[e]-T[t]||e-t);for(let[e,t]of E.entries())w[Math.floor((e+.5)*C/i)].push(t);for(let[e,n]of w.entries()){n.sort((e,t)=>y[e]-y[t]||e-t);let r=n.length,o=of(l/sf(1,r-.35),u/(C-.05)),s=of(.64,1.75/sf(1,r-1)),d=-1-s;for(let[f,p]of n.entries()){let n=t[p],m=r===1?0:2*f/(r-1)-1,h=x-S>.1?(2*y[p]-x-S)/(x-S):m,g=of(1-s*(r-1-f),sf(d+s,.18*m+.82*h));d=g;let _=.78*e/(C-1)+.22*T[p],v=(n.after-n.before)/(ep(n)+1);ou(n,a+l*(.5+g*.413+.064*v),c-u*(.113+.774*_-.034*g*v),1.38*(T[p]-.5)+.59*of(2,Math.log2(1+ep(n))-.9)-.33*g,of(.54,.31+.073*Math.log2(ep(n)+1)+(n.state===`open`?.07:0),o*.45)),n.landmark=i<=64||n.state===`open`||n.state===`revised`||n.state===`restricted`}}if(i>72||l<2.4||u<2.8)return;let D=/* @__PURE__ */ new Set,O=(e,t,n,r,i)=>{e.z=r,e.x=(a+l*t)*np(e),e.y=(s+u*n)*np(e),e.radius=i*np(e),D.add(e)};if(t.every(e=>e.kind===`memory`)){let e=t.filter(e=>e.before>=2&&e.after>0).sort((e,t)=>t.before*t.after-e.before*e.after)[0];if(e){let r=r=>t.filter(t=>t!==e&&n.some(n=>r?n.a===t.i&&n.b===e.i:n.a===e.i&&n.b===t.i)),a=r(!0),o=r(!1);if(a.length>=2&&o.length&&sf(a.length,o.length)<=5&&a.length+o.length+1===i&&n.length===i-1){let t=(e,t)=>t===1?0:2*e/(t-1)-1;O(e,.465,.541-.06*((a.length-o.length)/(a.length+o.length)),.82,.488+.032*of(3,a.length)),a.forEach((e,n)=>{let r=t(n,a.length);O(e,.586+r*.275,.789+.054*r-.019*r*r,-.89-.52*r,of(.439,1.42/a.length))}),o.forEach((e,n)=>{let r=t(n,o.length);O(e,.381+.294*r,.285+.036*r-.027*r*r,1.04-.9*r,of(.423,1.3/o.length))});for(let t of n)t.bend=t.b===e.i?-.22:.215;return}}}for(let t of n){if(t.effect!==`counter`)continue;let r=n.find(n=>n.a===t.a&&n.b!==t.b&&n.why===`观察材料`&&e[n.b].state===`normal`);if(!r)continue;let i=e[t.a],a=e[t.b],o=e[r.b];O(i,.279,.494,1.12,.435),O(a,.124,.713,-.08,.39),O(o,.135,.282,2.04,.52);let s=n.find(e=>e.b===i.i&&e.why===`实践产出`),c=s&&n.find(e=>e.b===s.a&&e.why===`依此实践`);s&&O(e[s.a],.446,.599,.55,.285),c&&O(e[c.a],.428,.739,.03,.347);let l=n.find(e=>e.b===a.i&&e.why===`观察材料`&&e.a!==i.i);l&&O(e[l.a],.302,.837,-.97,.32);break}if(!D.size)for(let t of n){if(t.why!==`观察材料`)continue;let r=n.find(e=>e.b===t.b&&e.why===`依据意图`),i=n.find(e=>e.a===t.a&&e.b!==t.b&&e.why===`观察材料`);if(!r||!i||e[i.b].before!==1)continue;O(e[t.a],.302,.837,-.97,.32),O(e[i.b],.124,.713,.08,.39),O(e[t.b],.46,.48,.92,.403),O(e[r.a],.896,.803,-1.31,.356);let a=n.find(e=>e.a===r.a&&e.why===`委托意图`),o=n.find(e=>e.a===r.a&&e.why===`安排复查`);a&&O(e[a.b],.579,.331,.77,.328),o&&O(e[o.b],.867,.515,-.37,.293);break}let k=n.find(e=>e.why===`据决定更新`&&n.some(t=>t.b===e.b&&t.effect===`revision`));if(k&&i>6){O(e[k.a],.841,.377,1.31,.38),O(e[k.b],.679,.229,1.83,.436);let t=n.find(e=>e.b===k.b&&e.effect===`revision`);t&&O(e[t.a],.896,.803,-1.31,.356);let r=n.find(e=>e.b===k.a&&e.why===`作出决定`);r&&O(e[r.a],.768,.504,.53,.325);let i=r&&n.find(e=>e.b===r.a&&e.why===`触发复查`),a=r&&n.find(e=>e.b===r.a&&e.why===`触发思考`);if(i&&a&&i.a!==a.a){let t=(t,n,r,i,a)=>{D.has(e[t])||O(e[t],n,r,i,a)},r=n.find(e=>e.a===a.a&&e.b===i.a&&e.why===`候选事件`);t(i.a,.815,.677,-.64,.303),t(a.a,r?.571:.6,.482,.04,.292);let o=n.find(e=>e.b===a.a&&e.why===`事项反馈`);o&&t(o.a,.447,.352,.89,.31)}}if(D.size){let e=[...D];for(let n of t.filter(e=>!D.has(e)).sort((e,t)=>ep(t)-ep(e))){n.radius*=.79;let t=rp(n),r=ip(n),i=1/0,l=t,u=r,d=n.radius/np(n);for(let n=0;n<80;n++){let f=Math.sqrt(n)*.214,p=n*2.39996,m=sf(a-.1,of(o+.04,t*.83+af(p)*f)),h=sf(s+.77,of(c-.87,r*.76+rf(p)*f)),g=f*.32;for(let t of e){let e=uf(m-rp(t),(h-ip(t))*1.1);g+=sf(0,(D.has(t)?.97:.78)*(d+t.radius/np(t))+.085-e)*5}g<i&&(i=g,l=m,u=h)}n.x=l*np(n),n.y=u*np(n),e.push(n)}}for(let e of n)e.bend=e.effect===`counter`?.045:e.effect===`revision`?-.219:e.why===`审视意图`?-.13:.062}function sp(e,t,n){let r=rp(t),i=ip(t),a=-1/0;for(let o=0;o<40;o++){let s=o*df/20,c=t.radius/np(t)+.67,l=r+c*af(s),u=i+c*rf(s),d=of(2.81-Math.abs(l),3.39-u,u+(l>2.02?2.08:2.92));for(let e of n)d=of(d,uf(rp(e)-l,ip(e)-u)-e.radius/np(e));let f=d+.04*(af(s)*r+rf(s)*i);f>a&&(a=f,e.x=l,e.y=u)}e.z=of(2.7,t.z+1.53),e.x*=np(e),e.y*=np(e),e.radius=.39*np(e),e.landmark=!0}function cp(e,t=!0){let n=e.keys.map((t,n)=>({key:t,i:n,domain:e.domains[n],state:e.states[n],kind:t.split(`:`,1)[0],time:Date.parse(e.times[n]??``)||0,status:e.status[n],before:0,after:0,context:0,x:0,y:0,z:0,radius:.22,angle:0,emphasis:0}));for(let[t,r]of e.turns??[])n[t].thread=r;let r=new Map(n.map(e=>[e.key,e])),i=[],a=/* @__PURE__ */ new Map;for(let t of e.edges){let e=r.get(t.from),n=r.get(t.to);e&&n&&e!==n&&(t.context?(e.context++,n.context++):(e.after++,n.before++,t.effect===`revision`&&n.domain===`memory`&&n.state===`revised`&&a.set(n,e)),i.push({a:e.i,b:n.i,context:!!t.context,effect:t.effect,why:t.why}))}let o=/* @__PURE__ */ new Set;for(let[e,t]of a)e.after||e.before!==1?a.delete(e):(e.before--,t.after--,o.add(e.i));let s=e.inspecting&&r.get(e.inspecting),c=s&&e.groups.find(e=>e.includes(s.key));if(s&&c&&id(s,c.map(e=>r.get(e)),n,i,o),nd(n,i,(e,t,r)=>op(n,e,t,r),o),a.size){let e=n.filter(e=>!o.has(e.i));for(let[t,n]of a)sp(t,n,e),e.push(t),t.before++,n.after++}let l=n.map(()=>[0,0,0,0]);for(let e of i){let t=n[e.a],r=n[e.b],i=e.context?.14:1,a=cf(r.y-t.y,r.x-t.x);for(let t of[e.a,e.b])l[t][0]+=af(2*a)*i,l[t][1]+=rf(2*a)*i,l[t][2]+=af(a)*i,l[t][3]+=rf(a)*i}for(let e of n){let[t,n,r,i]=l[e.i];e.angle=t||n?cf(n,t)*.5:.38+e.z/7.5,af(e.angle)*r+rf(e.angle)*i<0&&(e.angle+=df),e.state===`open`&&uf(r,i)>.05&&(e.angle=cf(i,r)),e.tile&&(e.angle=cf(e.tile.u[1],e.tile.u[0])),e.emphasis=tp(e)+(e.state===`open`||e.state===`revised`||e.state===`restricted`?2:0)}return{nodes:n,edges:i,fit:7.5,layers:e.ranges?.length?od(e.ranges,n.length===o.size):void 0,tree:t&&n.length?rd(n.slice()):void 0}}function lp(e,t){let n=[];for(let r of e.nodes){let e=t.byKey.get(r.key);if(!e)return;let i=r.tile&&e.tile&&r.edition!=null==(e.edition!=null)&&r.period!=null==(e.period!=null)?{...r.tile,u:e.tile.u,v:e.tile.v}:r.tile;n.push({...r,x:e.x,y:e.y,z:e.z,radius:e.radius,angle:e.angle,tile:i})}return nf({nodes:n,layers:e.layers,edges:e.edges.map(e=>({...e})),fit:t.fit,tree:t.tree&&n.length?rd(n.slice()):void 0})}function up(e,t){let n=t?e.byKey.get(t):void 0;if(!n||n.before||n.after||!n.context)return[];let r=e.incident[n.i].filter(e=>e.context),i=r.find(t=>t.b===n.i&&e.nodes[t.a].kind===`exchange`),a=i?.a??(n.kind===`exchange`?n.i:void 0),o=[];function s(t,n,r){if(!n.length)return;let i=[...new Set(n.flatMap(e=>[e.a,e.b]))];o.push({title:t,nodes:i,edges:n.map(t=>e.edges.indexOf(t)),target:r,direction:1})}if(a!==void 0){let t=e.incident[a].filter(e=>e.context&&e.a===a&&e!==i),n=i?[i,...t]:t;s(n.length>3?`同一回合中的部分记录`:`这一回合留下的记录`,n.slice(0,3),i?.a??n[0]?.b??a);let r=e.incident[a].find(t=>t.context&&t.b===a&&e.nodes[t.a].kind===`session`);r&&s(`回看这一回合所在的会话`,[r],r.a)}if(!o.length&&r.length){let e=r[0];s(r.length>3?`部分归属记录`:`记录归属`,r.slice(0,3),e.a===n.i?e.b:e.a)}return o}function dp(e,t){let n=e.archive,r=t.archive;if(!!n!=!!r)return;if(n&&r&&r.rows>n.rows&&r.newest&&n.newest!==r.newest)return{key:r.newest,archived:!0};if(n&&r&&(n.active!==r.active||n.rows===r.rows&&n.total===r.total&&n.shown!==r.shown))return;let i=-1/0,a=``;for(let o of t.points){let s=e.byKey.get(o.key);if(s&&s.status===o.status&&s.title===o.title&&s.step===o.step&&s.detail===o.detail||!s&&n&&r&&n.total===r.total&&(o.kind===`intent`||o.kind===`event`))continue;let c=(o.corrected?1e4:0)+(s?0:100)+(o===t.live?1e3:0)+o.rank;c>i&&(i=c,a=o.key)}if(a)return{key:a}}function em(e,t){let n=[],r=t=>e.incident[t].filter(e=>!e.context&&e.b===t),i=t=>e.incident[t].filter(e=>!e.context&&e.a===t),a=(e,t)=>e.find(e=>e.why===t),o=(t,r,i=!1)=>{let a=r.filter(e=>!!e).slice(0,3);if(!a.length)return;let o=[...new Set(a.flatMap(e=>i?[e.b,e.a]:[e.a,e.b]))];n.push({title:t,nodes:o,edges:a.map(t=>e.edges.indexOf(t)),direction:i?-1:1,target:i?a[0].a:a[0].b})},s=t=>!t.context&&t.effect===`revision`&&e.nodes[t.b].state===`revised`,c=t=>!t.context&&t.effect===`counter`&&e.nodes[t.a].kind===`material`,l=t?e.byKey.get(t):void 0;if(t&&!l)return[];let u=e=>!l||e.a===l.i||e.b===l.i,d=e.edges.find(e=>s(e)&&(u(e)||i(e.a).some(u)));if(d){o(`从更正回看旧依据`,[d],!0);let e=i(d.a).filter(e=>e.effect===`withdrawn`);for(let t of e.slice(0,2)){let e=r(t.b).find(e=>e.why===`依据`&&e.a!==d.a);o(e?`一项撤回，另一项仍可用`:`原判断失去依据`,[t,e]);let n=i(t.b).filter(e=>e.effect===`withdrawn`);o(n.length>1?`后续判断共同失据`:`后续判断失据`,n)}return n}let f=e.edges.find(e=>c(e)&&(u(e)||i(e.a).some(u)||r(e.a).some(u)));if(f){let t=a(r(f.a),`实践产出`),s=t&&a(r(t.a),`依此实践`);if(s){let e=r(s.a);o(`做法的原有依据`,[a(e,`观察材料`),a(e,`依据意图`)]),o(`用这项做法实际执行`,[s])}o(`执行取得这份材料`,[t]);let c=i(f.a).find(t=>t.why===`观察材料`&&t.b!==f.b&&e.nodes[t.b].state===`normal`);return o(c?`同一材料，反例与观察并存`:`用这份材料检验原判断`,[f,c]),n}let p=e.edges.find(e=>!e.context&&e.why===`作出决定`&&(u(e)||r(e.b).some(u)||i(e.b).some(u)||r(e.a).some(u)));if(p){let e=r(p.a),t=a(e,`触发思考`),s=a(e,`触发复查`);if(t&&o(`收到事项的实际反馈`,[a(r(t.a),`事项反馈`)]),s){let e=r(s.a);o(`对照复查约定与候选事件`,[a(e,`安排复查`),a(e,`候选事件`)])}o(`引出思考机会`,e);let c=a(r(p.b),`审视意图`);o(c?`对照原意图作出决定`:`记录作出的决定`,[p,c]);let l=a(i(p.b),`据决定更新`);return l&&o(`据决定更新意图`,[l,r(l.b).find(e=>e.effect===`revision`&&e.a===c?.a)]),n}let m=l??e.nodes.find(e=>e.before&&e.after)??e.nodes.find(e=>e.before||e.after);if(!m)return n;let h=r(m.i),g=i(m.i);if(!g.length&&h.length){let t=h.find(t=>e.nodes[t.a].after>1);t&&(o(`回查共同依据`,[t],!0),o(`这项依据也用于别处`,[t,...i(t.a).filter(e=>e.b!==m.i)]))}function _(e){return[...new Set(e.slice(0,3).map(e=>e.effect===`withdrawn`?`原有依据失效`:e.why))].join(`、`)}return h.length>1&&h.every(e=>e.why===`依据观察`)?o(`合看各处观察`,h):h.length&&o(_(h),h),g.length&&o(_(g),g),!n.length&&l&&n.push({title:`该条没有已知的直接引用`,nodes:[m.i],edges:[],direction:1,target:m.i}),n}function tm(e){let t=[],n=[];for(let r of e.nodes)r.edition==null?r.burst&&!e.incident[r.i].length&&n.push(r):t.push(r);let r=[];function i(e,t){if(e.length<32)return;let n=e.length,i=0,a=0,o=0;for(let t of e)i+=t.x,a+=t.y,o+=t.z;i/=n,a/=n,o/=n;let s=e[0],c=1/0;for(let t of e){let e=(t.x-i)**2+(t.y-a)**2+(t.z-o)**2;e<c&&(c=e,s=t)}let l=e.reduce((e,t)=>e+Number(!!t.end),0),u=t===`independent`?`独立记录 `+n:l+` 组修订 · `+n+` 版`;r.push({label:u,anchor:s,count:n,kind:t})}return i(n,`independent`),i(t,`editions`),r}function nm(e,t,n,r){let i=n.sites?.[r];return i?{key:``,x:i[0],y:i[1],z:i[2],radius:0}:rm(e,t,n,.32+.18*r)}function rm(e,t,n,r){let[i,a,o]=ap(e,t,n),s=(e,t,n)=>e*(1-r)*(1-r)+t*2*r*(1-r)+n*r*r;return{key:``,x:s(e.x,i,t.x),y:s(e.y,a,t.y),z:s(e.z,o,t.z),radius:0}}function im(e,t){let n=[],r=[],i=[];for(let a of e.incident[t.i])a.context||(a.effect===`counter`||a.effect===`withdrawn`||a.effect===`conflict`?n.push(a):a.a===t.i&&a.why===`观察材料`?r.push(a):i.push(a));return[...n,...r,...i]}function am(e,t,n,r){let i=n.incident[r.i],a=Math.max(.039,r.radius*(i.length?9.6:7.8));if(r.inspecting){let o=rl({...e,target:[r.x,r.y,r.z],distance:t});for(let s of i){let i=o(n.nodes[r.i===s.a?s.b:s.a]),c=(e,t)=>i.depth*(Math.abs(e-t/2)+i.radius*1.55)/(t*.43);a=Math.max(a,t-i.depth+Math.max(c(i.x,e.width),c(i.y,e.height)))}}else if(r.tile){let e=Math.hypot(...r.tile.u),t=Math.hypot(...r.tile.v);a=Math.max(.039,3.15*e,Math.sqrt(e*t)*(i.length?9.6:7.8))}else if(i.length){let i=nl(e),o=rl({...e,target:[r.x,r.y,r.z],distance:t}),s=t*.66;for(let c of im(n,r).slice(0,2)){let l=n.nodes[c.a],u=n.nodes[c.b],d=o(nm(l,u,c,1)),f=Math.abs(d.x-e.width/2)*d.depth/i,p=Math.abs(d.y-e.height/2)*d.depth/i,m=t-d.depth+i*Math.max(f/(e.width*.38),p/(e.height*.38));a=Math.max(a,Math.min(m,Math.max(r.radius*16,t*.29)));let h=o(nm(l,u,c,r===l?2:0)),g=Math.hypot(h.x-e.width/2,h.y-e.height/2)*h.depth;s=Math.min(s,t-h.depth+g/63)}a=Math.max(.06,r.radius*6,Math.min(a,s))}return Math.min(t*.86,a)}function om(e,t){return Math.min(e*.59,Math.max(e*.134,t.radius*26))}let{sin:sm,cos:cm,sqrt:lm,abs:um,max:dm,min:eh,hypot:th}=Math,nh=e=>dm(0,eh(1,e)),rh=e=>[e.x,e.y,e.z],$=(e,t,n=1)=>[e[0]+n*t[0],e[1]+n*t[1],e[2]+n*t[2]],ih=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],ah=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n],oh=e=>ih(e,1/(th(...e)||1)),sh=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],ch=e=>oh([-e[1],e[0]||+!e[1],0]),lh=(e,t)=>oh([e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]),uh={session:[.22,.3,.47],activity:[.065,.226,.32],intent:[.63,.355,.092],memory:[.018,.316,.297],change:[.412,.225,.427]};function dh(e){return e.state===`invalid`||e.state===`replaced`?[.61,.211,.12]:e.state===`restricted`?[.8,.214,.104]:e.state===`revised`?[.028,.356,.26]:e.edition===void 0?uh[e.domain]:ah([.33,.24,.16],uh[e.domain],e.edition)}var eg=class{vertices;indices;size=0;used=0;sections=[];constructor(e){this.vertices=new Float32Array(e*20),this.indices=new Uint32Array(5*e)}reserve(e,t){if(this.sections.push(this.size,this.used),(this.size+e)*20>this.vertices.length){let t=new Float32Array(dm(this.vertices.length*2,(this.size+e)*20));t.set(this.vertices),this.vertices=t}if(this.used+t>this.indices.length){let e=new Uint32Array(dm(this.indices.length*2,this.used+t));e.set(this.indices),this.indices=e}}put(e,t,n,r,i,a,o,s,c){let l=this.size++*20,u=this.vertices;u[l]=e[0],u[l+1]=e[1],u[l+2]=e[2],u[l+3]=t,u[l+4]=n,u[l+5]=r[0],u[l+6]=r[1],u[l+7]=r[2],u[l+8]=r[3],u[l+9]=i[0],u[l+10]=i[1],u[l+11]=i[2],u[l+12]=a[0],u[l+13]=a[1],u[l+14]=a[2],u[l+15]=o,u[l+16]=s[0],u[l+17]=s[1],u[l+18]=s[2],u[l+19]=c}quad(e,t,n,r){let i=this.indices,a=this.used;i[a]=e,i[a+1]=t,i[a+2]=n,i[a+3]=n,i[a+4]=t,i[a+5]=r,this.used+=6}finish(e){let t=this.vertices.subarray(0,this.size*20),n=this.indices.subarray(0,this.used),r=[],i=[],a=0;for(let n=0;n<this.sections.length;n+=2){let o=this.sections[n+1];if(o>=e)break;let s=this.sections[n]*20+5,c=t[s],l=t[s+1],u=t[s+2],d=r.length;d&&r[d-3]===c&&r[d-2]===l&&r[d-1]===u||r.push(o,c,l,u);let f=this.sections[n+3]??this.used,p=this.sections[n+2]??this.size;if(e<24e3||p-a<192&&f!==e)continue;let m=1/0,h=1/0,g=1/0,_=-1/0,v=-1/0,y=-1/0;for(let e=a*20;e<p*20;e+=20){let n=t[e+8],r=n===21||n===22||n===24||n===30||n===31,i=r?um(t[e+16]):0,a=r?um(t[e+17]):0,o=r?um(t[e+18]):0,s=t[e],c=t[e+1],l=t[e+2];m=eh(m,s-i),_=dm(_,s+i),h=eh(h,c-a),v=dm(v,c+a),g=eh(g,l-o),y=dm(y,l+o)}i.push(f,(m+_)/2,(h+v)/2,(g+y)/2,(_-m)/2,(v-h)/2,(y-g)/2),a=p}return{vertices:t,indices:n,fullCount:e,runs:new Uint32Array(r),boxes:new Float64Array(i)}}};function tg(e,t,n,r,i,a,o,s=0,c=1,l=-1,u=1,d=!0){for(let f=0;f<(d?2:1);f++){let d=o+1;e.reserve(d*(a+1),a*o*6);let p=f===1;for(let f=0;f<=a;f++){let m=s+(c-s)*f/a,h=ih($(n(m,u,p),n(m,l,p),-1),1/(u-l)),g=r(m);for(let r=0;r<=o;r++){let a=l+(u-l)*r/o,s=e.size,c=n(m,a,p),_=$(n(m+.002,a,p),c,-1),v=lh(_,h),y=typeof i==`number`?i:i(m,a);e.put(c,m,a,t,v,g,y*(p?.62:1),h,p?-1:1),f&&r&&e.quad(s-d-1,s-1,s-d,s)}}}}let ng=e=>[e.x/(1-e.z/7.5),e.y/(1-e.z/7.5),0],rg=e=>e.effect===`withdrawn`||e.effect===`rejected`,ig=e=>e.effect===`counter`||e.effect===`limited`||e.effect===`conflict`,ag=e=>e.why===`审视意图`||e.why===`安排复查`||e.why===`依据意图`;function og(e,t,n,r,i,a){let o=rh(t),s=t.radius,c=!!t.tile,l=t.state,u=t.kind===`exchange`,d=t.kind===`session`,f=n.incident[t.i],p=f.filter(e=>!e.context),m=p.filter(e=>e.b===t.i&&e.effect!==`revision`),h=eh(2,m.length),g=eh(3,t.after),_=t.domain===`change`?17:l===`open`?11:l===`closed`?12:l===`invalid`?13:l===`restricted`?14:l===`replaced`?15:l===`revised`?16:d||u?19:c?23:h>1?18:10,v=[t.i+1,0,0,_],y=dh(t),b=f.filter(e=>e.context&&e.a===t.i).length,x=Math.log2(1+b),S=m.length>1&&m.every(e=>e.why===`依据观察`),C=d?1.5+.24*x:u?1.46+.28*x:c?1.19:1.15+.19*h+.105*g+(S?.45:t.domain===`memory`&&!t.after?.14:l===`open`?.18:0),w=d?.54+.07*x:u?.43+.055*x:c?.36:.76+.115*h+.08*eh(2,g)+(t.kind===`change`||l===`open`?.22:0),T=s*C,E=s*w,D=.29+(c?.1:.19)*sm(2*t.angle)-(S?.13:0),O=[cm(D),sm(D),-.23+.19*sm(t.angle)],k=[.28+.19*cm(t.angle),1,.3-.36*cm(t.angle)],A=ng(t),j=p.filter(e=>rg(e)||e.b===t.i&&ig(e)).map(e=>{let r=n.nodes[e.a===t.i?e.b:e.a],i=oh($(ng(r),A,-1));return{a:sh(i,O),x:sh(i,k),depth:rg(e)?.78:.45}}),M=cm(t.angle-D)<0?-1:1,N=(e,t,n)=>{let r=2*e-1,i=0;for(let e of j)i=dm(i,nh((e.a*r+e.x*t-.26)*1.45)*e.depth);let a=l===`open`?dm(0,r*M)*nh(1.45-2.66*um(t))*.96:0,c=(r-M*a)*(1-.52*i)+(.14+.07*g)*t+.11*r*t,d=t*(1-.76*i-.1*r*r)+(u?.16*um(r):.07*r),f=$($(o,O,T*c),k,E*d);return f[2]+=s*(n?-.64+.22*r-.22*t:.24-.21*t*t+.12*r*t-.12*r*r-.37*i),f},P=h>1&&m.some(e=>e.why===`依据`||e.why===`原有依据`),F=d?a?.48:.27:u?(a?.39:.16)+.03*eh(3,x):c?a?.43:.21:t.domain===`change`?.79:l===`restricted`?.95:l===`invalid`?.65:P?.66:h>1?.95:t.after&&t.before?.86:.81,I=c||i?2:6,L=c?2:i?4:6;if(t.kind===`change`&&t.status&&t.status!==`checkpoint-failed`){let n=t.status===`applied`,r=t.status===`verified`,a=t.status===`rolled-back`,o=n?0:r?.29:.42,c=n?0:r?.18:a?-.54:.48;tg(e,v,N,()=>y,a?.36:F,I,3,0,1,-1,.06,!i),tg(e,v,(e,t,r)=>{let i=$(N(e,t,r),O,T*c);return i[2]-=s*(n?.08:.54),i},()=>y,a?F:.54,I,2,0,1,.06+o,1,!i)}else tg(e,v,N,()=>y,F,I,L,0,1,-1,1,!i&&(!c||d));if(!p.length)return;let R=[cm(t.angle),sm(t.angle),0],z=ch(R),ee=p.map(e=>{let r=n.nodes[t.i===e.a?e.b:e.a],i=oh($(ng(r),A,-1)),a=e.effect===`revision`?.42:ag(e)?.69:1;return{e,side:+(sh(R,i)>=0),offset:sh(z,i),share:a}});for(let e of[0,1]){let n=ee.filter(t=>t.side===e).sort((e,t)=>e.offset-t.offset),i=n.reduce((e,t)=>e+t.share,0),a=0;for(let{e:o,share:c}of n){let l=t.i===o.a,u=(e?1:-1)*(l?1:-1),d=r.get(o)??{},f=2*a/i-1,p=2*(a+c)/i-1;a+=c;let m=!l&&n.length>1,h=eh(1.38,.66+.22*(n.length-1)+(m?.29:0));d[l?`source`:`target`]={edge:(t,n,r=0)=>{let i=(f+p+u*t*(p-f)*(m?.82:1))*.5,a=rg(o)?.37:l?.34:ig(o)?.46:m?.08:.26,c=m?(.24*t+.12*t*t)*nh(1-r):0,d=(e?1:-1)*(a+r+c+.19*i-.09*i*i),_=R[0]*d+z[0]*h*i,v=((R[1]*d+z[1]*h*i)*O[0]-_*O[1])/(w*(O[0]-O[1]*k[0])),y=((_-w*k[0]*v)/(C*O[0])-(.14+.07*g)*v)/(1+.11*v),b=N(.5+.5*dm(-.88,eh(.88,y)),dm(-.86,eh(.86,v)),n);return b[2]+=s*(n?-.05:.055),b}},r.set(o,d)}}}function sg(e,t,n,r,i,a){let o=r.nodes[t.a],s=r.nodes[t.b],c=rh(o),l=rh(s),u=ap(o,s,t),d=$(ng(s),ng(o),-1),f=th(...d),p=t.context?1:rg(t)?2:ig(t)?3:t.effect===`revision`?4:t.effect===`pending`?5:0,m=[t.a+1,t.b+1,n,p],h=dh(o),g=dh(s);if(t.context){for(let t of[!1,!0]){let n=t?s:o,r=rh(n),i=n.kind===`change`?.29+.19*sm(2*n.angle):n.angle,a=[cm(i),sm(i),-.29],c=ch(a),l=n.kind===`change`?-1:sh(d,c)*(t?-1:1)>0?1:-1;tg(e,m,(e,i)=>{let o=t?1-e:e,s=$($(r,a,n.radius*(i*(.87-1.4*o)+.8*o)),c,n.radius*l*(.29+o));return s[2]-=n.radius*(.33+o),s},()=>t?h:g,.22,1,2,t?.76:0,t?1:.24,-1,1,!1)}return}let _=ch(d),v=lm(o.radius*s.radius),y=t.why===`依据观察`,b=t.why===`依据`||t.why===`原有依据`,x=t.why===`观察材料`||t.why===`实践产出`,S=ag(t)||t.why===`委托意图`,C=f/(o.radius/(1-o.z/7.5)+s.radius/(1-s.z/7.5)),w=nh((C-1.2)/2.1),T=eh(th(...$(l,c,-1))*.45,v*(p===3?1.07:x?.84:y?.48:b?.54:S||p===4?.49:.65)*(1-.42*w)),E=ih(_,T),D=.32*sm(o.angle+s.angle),O=ah(ah(c,l,.5),[...u],.5),k=(e,t,n)=>{let r=1-e,a=4*e*r,u=(e,r)=>r?.edge(t,n)??$(e,E,t*.33),d=u(c,i?.source),f=u(l,i?.target),m=ah(d,f,e),h=$(m,$($(O,E,t),ah(d,f,.5),-1),a),g=a*(1-a)*4*t*(e>.5&&s.before>1?.17:o.after>1?.04:.09),_=t*(.16+.23*(e-.5)+.12*t)*T*a;if(h[0]+=g*E[0],h[1]+=g*E[1],h[0]+=_,h[1]+=_*.49,h[2]+=a*T*((n?-.71:.26)+t*(D+.39)-.3*t*t-w*(p===4?2.1:1.04)),e>.61&&i?.target){let r=nh((e-.61)/.28);return ah(h,i.target.edge(t,n,(1-e)*3.2),r*r*(3-2*r))}return h},A=p===0&&s.state===`invalid`&&o.state===`normal`,j=p===0&&s.before>1&&(b||y),M=e=>j?ah(h,ih(h,.73),nh((e-.65)*5)):ah(h,g,nh((e-.28)*2.31)*(A?.13:p===0&&s.before>1?.6+.26*nh((e-.86)*7):1)),N=a?4:8,P=a?2:4,F=p===2||p===5,I=p===3?.33:p===5?.38:.32,L=p===3?.8:p===5?.61:.81;if(!a||F&&!t.sites){let e=2/N;t.sites=(F?[I*(1-e),I,L+(1-L)*e]:[.25,.5,.75]).map((e,t)=>k(e,p===3&&t!==1?-.5:0,!1))}let R=p===4?.71:p===3?.96:S?.64:x?.95:y&&s.before===1?.67:.82,z=p===4?.6+.34*w:S?.34+.54*w:x?.12+.39*w:y||b?.34+.42*w:.23+.53*w,ee=(e,t)=>{let n=4*e*(1-e),r=j?.24*nh((e-.62)*4)*(1-.27*t):0;return(R+r)*(1-z*n*n)*(1+.16*(e-.5)*t)};if(!F&&p!==3){tg(e,m,k,M,ee,N,P,0,1,-1,1,!a);return}p===3&&tg(e,m,k,M,ee,N,P/2,0,1,-1,0,!a);let B=p===3?0:-1;for(let t of[!1,!0]){let n=t?L:0,r=t?1:I;tg(e,m,(e,n,r)=>k(e+(t?1-e:e)*(.17*n-.07*n*n),n,r),M,ee,N/2,F?2:P/2,n,r,B,1,!a)}}function cg(e,t,n,r,i,a){let o=e.size,s=$(r.point,n.point,-1);e.reserve(8,36);for(let[o,c]of[n,r].entries()){let{point:n,side:r}=c,l=c.up??lh(s,r),u=l[2]<0?ih(l,-1):l,d=th(...r),f=a?eh(d,th(...s))*.62:d*.57,p=oh(r);for(let l=0;l<4;l++){let d=l===0?-1:l===2?1:l===1?-.17:.12,m=l===1?.86:l===3?-.67:l===2?.02:-.16,h=a?0:.86-.1428/1.17,g=$($(n,r,d),u,f*(m-h));if(a){let e=(o?1:-1)*.15*(1-m)+.1*d;g[0]-=e*s[0],g[1]-=e*s[1],g[2]-=e*s[2]}let _=l===3?ih(u,-1):oh($(u,p,l===1?.18:d*1.8));e.put(g,o,d,t,_,i,l===3?.58:l===1?1:.79,r,(l===3?-1:1)*(c.pressure??1))}}for(let t=0;t<4;t++){let n=(t+1)%4;e.quad(o+t,o+t+4,o+n,o+n+4)}e.quad(o,o+1,o+3,o+2),e.quad(o+4,o+5,o+7,o+6)}function lg(e){let{index:t,count:n}=e.tile,r=1-um((2*t+1)/n-1);return(.74+.48*n/(n+8))*(.58+.53*lm(r))}function ug(e,t,n,r){let{u:i,v:a}=t.tile,o=rh(t);if(t.edition!==void 0){let s=ih(i,.69);cg(e,[t.i+1,n?.previous??0,n?.id??0,t.end?22:21],n??{point:$(o,a,-1),side:s},r??{point:$(o,a),side:s},dh(t),!1);return}let s=ih(a,.73),c=lg(t);cg(e,[t.i+1,0,0,24],{point:$(o,i,-.96),side:s,pressure:c},{point:$(o,i,.96),side:s,pressure:c},dh(t),!0)}function dg(e,t,n,r){t.sort((e,t)=>e.tile.row-t.tile.row||e.tile.index-t.tile.index);let i=t[0].edition!==void 0,a=i?dm(1,Math.ceil(t.length/7)):24;for(let o=0;o<t.length;){let s=o,c=t[o];for(;s+1<t.length&&s-o+1<a;){let e=t[s],a=t[s+1];if(i){if(!n.has(a.i)||n.get(a.i)!==r.get(e.i))break}else if(e.tile.row!==a.tile.row||a.tile.index!==e.tile.index+1||e.domain!==a.domain||e.state!==a.state)break;s++}let l=t[s];o=s+1;let u=c.tile,d=l.tile,f=i?n.get(c.i)??{point:$(rh(c),u.v,-1),side:ih(u.u,.69)}:{point:$(rh(c),u.u,-1),side:ih(u.v,.73),pressure:lg(c)},p=i?r.get(l.i)??{point:$(rh(l),d.v),side:ih(d.u,.69)}:{point:$(rh(l),d.u),side:ih(d.v,.73),pressure:lg(l)};cg(e,[c.i+1,l.i+1,0,i?31:30],f,p,ah(dh(c),dh(l),.5),!1)}}function e_(e){let{nodes:t,edges:n}=e,r=new eg(dm(2048,t.length*10)),i=/* @__PURE__ */ new Map,a=/* @__PURE__ */ new Map,o=/* @__PURE__ */ new Map,s=[];for(let[e,r]of n.entries()){let n=t[r.a],o=t[r.b],c=n.tile,l=o.tile;if(!c||!l||n.edition===void 0||o.edition===void 0||c.group!==l.group||l.row!==c.row+1||r.context||r.effect!==`revision`||a.has(r.a)||i.has(r.b)){s.push(e);continue}let u=ah($(rh(n),c.v),$(rh(o),l.v,-1),.5),d=ih(ah(c.u,l.u,.5),.69),f={point:u,side:d,up:lh($(c.v,l.v),d),previous:r.a+1,id:e+1};i.set(r.b,f),a.set(r.a,f)}let c=s.length>400||t.filter(e=>!e.tile).length>400,l=!e.layers?.length&&n.length>0&&n.every(e=>e.context);function u(u){let d=/* @__PURE__ */ new Map;for(let n of t)if(u&&n.tile&&(n.edition!==void 0||n.burst&&n.burst>=32)){let e=d.get(n.tile.group);e||d.set(n.tile.group,e=[]),e.push(n)}else if(n.tile&&(n.burst&&n.burst>1||n.edition!=null))ug(r,n,i.get(n.i),a.get(n.i));else if(c){let e=[cm(n.angle),sm(n.angle),0],t=ih(ch(e),n.radius*.55);cg(r,[n.i+1,0,0,10],{point:$(rh(n),e,-n.radius),side:t},{point:$(rh(n),e,n.radius),side:t},dh(n),!0)}else og(r,n,e,o,u,l);for(let e of d.values())dg(r,e,i,a);for(let t of s)sg(r,n[t],t+1,e,o.get(n[t]),c||u);e.layers?.length&&sd(r,e,u)}u(!1);let d=r.used;return!c&&d>1800&&u(!0),r.finish(d)}function t_(e,t){let n=/* @__PURE__ */ new Float32Array(24),r=t.edges.slice(0,6).map(t=>e.edges[t]);for(let[i,a]of t.nodes.slice(0,6).entries()){let o=e.nodes[a];if(!o)continue;let s=r.some(e=>e?.a===a&&!e.context),c=r.some(e=>e?.b===a&&!e.context),l=t.direction*(!!c-+!!s),u=Math.max(0,Math.min(1,t.progress)),d=.5+.185*l,f=Math.min(1,Math.max(0,1-Math.abs(u-d)/.52)),p=f*f*(3-2*f)*Math.sin(u*Math.PI),m=o.state===`invalid`||o.state===`restricted`||o.state===`replaced`,h=0,g=0,_=0;for(let t of r){if(!t||t.context||t.a!==a&&t.b!==a)continue;let n=e.nodes[t.a===a?t.b:t.a],r=n.x-o.x,i=n.y-o.y,s=Math.hypot(r,i)||1;h+=r/s,g+=i/s,_++}let v=o.radius*p*(m?-.94:.92)*(t.live?1.18:1),y=_>1?.26/_:l<0?.36:.64,b=_>1?.19:.41;n.set([(y*h-b*Math.sin(o.angle))*v,(y*g+b*Math.cos(o.angle))*v,v,a+1],4*i)}return n}function n_(e){let t=e.getContext(`webgl2`,{alpha:!0,depth:!0,antialias:!1,preserveDrawingBuffer:!1,desynchronized:!0});if(!t)return;let n=t.createProgram(),r=[];for(let[e,i]of[[t.VERTEX_SHADER,`#version 300 es
precision highp float;
layout(location=0) in vec3 world;
layout(location=1) in vec2 section;
layout(location=2) in vec4 identity;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 color;
layout(location=5) in vec4 breadth;
uniform mat3 rot;
uniform vec3 center;
uniform vec4 camera;
uniform vec2 offset;
uniform vec2 zoom;
uniform vec4 action;
uniform vec3 usesA,usesB;
uniform vec4 previousNodes;
uniform vec3 previousUses;
uniform vec4 shifts[6];
uniform float focus;
flat out vec4 tag;
out vec3 dye,face,stone,surface;
out vec4 detail;
out vec2 local;
out vec2 scaleOfPrint;
bool includesId(float id,vec3 a,vec3 b){
  return any(equal(vec3(id),a))||any(equal(vec3(id),b));
}
vec4 shiftAt(float id){
  for(int i=0;i<6;++i)if(shifts[i].w==id)return shifts[i];
  return vec4(0.);
}
void main(){
  float kind=identity.w,t=section.x,x=section.y;
  vec3 position=world;
  float load=0.;
  bool joint=kind<10.;
  float involvement=0.;
  if(action.y!=0.){
    // A foot belongs to both its address and every use meeting that
    // address. Give all copies exactly the same displacement at the join.
    vec4 start=shiftAt(identity.x);
    vec4 end=joint?shiftAt(identity.y):start;
    float lead=1.-smoothstep(0.,.33,t),tail=smoothstep(.67,1.,t);
    position+=joint?start.xyz*lead+end.xyz*tail:start.xyz;
    bool engaged=joint&&includesId(identity.z,usesA,usesB);
    float from=start.w>0.?1.:0.;
    float to=end.w>0.?1.:0.;
    involvement=joint?(engaged?1.:from*lead+to*tail):from;
    // Keep a common address dark across a change of beat. Only the ink
    // at the last use subsides. Do not replay that use or move its geometry.
    if(previousNodes.x>0.&&action.x<.23){
      bool before=joint?any(equal(vec3(identity.z),previousUses)):any(equal(vec4(identity.x),previousNodes));
      involvement=mix(before?1.:0.,involvement,smoothstep(0.,.23,action.x));
    }
    if(engaged&&kind!=1.){
      float progress=clamp(action.x,0.,1.);
      float place=action.y<0.?1.-t:t;
      float wave=1.-smoothstep(.06,.48,abs(place-(1.53*progress-.27)));
      float onset=smoothstep(0.,.23,progress)*(1.-smoothstep(.72,1.,progress));
      float retreat=kind==2.?1.:kind==3.?smoothstep(-.10,.39,x):0.;
      float w=min(length(breadth.xyz),.36);
      vec3 side=breadth.xyz;
      vec3 along=vec3(side.y,-side.x,0.);
      float layer=.89+.11*breadth.w;
      load=wave*onset*(1.+action.z*.21)*(1.-.76*(lead+tail));
      position+=load*side*(.17+.24*x-.97*retreat)*layer;
      position.z+=load*w*(1.28-2.85*retreat)*layer;
      if(kind==2.||kind==3.)position+=along*load*retreat*(t<.56?-.65:.65);
    }else if(!joint&&from>0.&&kind<20.){
      // The rim meets the new impression last. Its response stays on the
      // same sheet when it bends, including the detached checkpoint.
      float flex=start.z*(2.*t-1.)*x;
      if(kind==17.)flex*=x>.25?-.76:.54;
      position.z+=.41*flex;
      position+=breadth.xyz*(.36*x*abs(start.z));
      load=abs(start.z)*(.85-.58*x*x);
    }
  }
  // A mark thinner than a finger at the middle distance is read
  // through its neighbours. Filter its footprint across the width of
  // writing, never across an unwritten interval between editions.
  bool edition=kind==21.||kind==22.||kind==31.;
  vec3 p=rot*(position-center)-vec3(0.,0.,camera.w);
  float width=length(breadth.xyz)*camera.z/max(.01,-p.z);
  float farInk=1.-smoothstep(2.4,14.,width);
  scaleOfPrint=vec2(farInk,1.-smoothstep(.33,2.55,camera.w));
  if(edition||kind==24.||kind==30.){
    // Very fine, independent rows should not flicker into a wire lattice.
    // .73 of the row, enlarged by 1.34 at most, still leaves a real gap.
    vec3 extension=breadth.xyz*(x*farInk*(edition?.95:.34));
    p+=rot*extension;
    position+=extension;
  }
  float z=-p.z;
  gl_Position=vec4((p.xy*camera.z*2./camera.xy+offset*z)*zoom,z*1.00002-max(.004,.46*camera.w),z);
  bool selected=focus>0.&&(focus==identity.x||(joint&&focus==identity.y));
  float context=kind==1.?.44:kind==23.?.63:1.;
  float selection=selected?1.:0.;
  if(joint&&selected){
    float along=focus==identity.x?t:1.-t;
    selection=1.-(kind==1.?1.:.38)*smoothstep(.50,1.,along);
  }
  if(!joint&&focus>0.&&!selected&&action.y==0.&&includesId(identity.x,usesA,usesB))selection=.66;
  float level=focus<0.?.29:action.y!=0.?mix(.29,1.13,involvement):focus==0.?1.:mix(kind>=20.?.31:.37,1.10,selection);
  if(kind==19.||kind==23.){
    // A faint turn remains inspectable on its own, without promoting it
    // to a source of evidence in the overview.
    level*=1.+2.6*(action.y==0.?selection:involvement);
  }
  float haze=clamp(1.-.109*(z-camera.w),.38,1.13);
  tag=identity;
  local=section;
  dye=color.rgb;
  face=rot*normal;
  surface=p;
  stone=edition?position:world;
  detail=vec4(color.a*haze*level*context,breadth.w,load,selection);
}
`],[t.FRAGMENT_SHADER,`#version 300 es
precision highp float;
flat in vec4 tag;
in vec3 dye,face,stone,surface;
in vec4 detail;
in vec2 local;
in vec2 scaleOfPrint;
uniform sampler2D pigment;
uniform vec4 camera;
uniform vec4 action;
uniform bool picking;
out vec4 pixel;
vec4 idColor(float value){
  float n=round(value);
  return vec4(mod(n,256.),mod(floor(n/256.),256.),floor(n/65536.),255.)/255.;
}
void main(){
  float mode=tag.w,t=local.x,x=local.y;
  bool type=mode>=10.&&(mode<20.||mode==23.||mode==40.);
  bool compact=mode>=20.&&mode!=23.&&mode!=40.;
  // A common direction of printing across all uses. Both grain and the
  // gaps between strokes stay on their own material when turned.
  vec2 page=vec2(stone.x+.11*stone.z,stone.y-.285*stone.x+.024*stone.z)/max(.35,1.-stone.z/7.5);
  bool editions=mode==21.||mode==22.||mode==31.;
  vec3 tooth=texture(pigment,page*vec2(.034,.29)).rgb-.5;
  vec3 dry=texture(pigment,page*vec2(.011,.043)).rgb-.5;
  float mark=page.y*21.+dry.x*.50;
  float fine=1.-smoothstep(.35,1.24,fwidth(mark));
  float trace=smoothstep(.23,.50,abs(fract(mark)-.5))*fine;
  if(compact&&scaleOfPrint.y>0.){
    // Resolve a finer fixed impression on approaching an original.
    // Interpolate two stationary densities, never slide the texture.
    vec3 finer=texture(pigment,page*vec2(.51,4.35)).rgb-.5;
    vec3 ink=texture(pigment,page*vec2(.165,.645)).rgb-.5;
    float f=scaleOfPrint.y;
    tooth=mix(tooth,finer,f);
    dry=mix(dry,ink,f);
    float hatch=page.y*315.+ink.x*.43;
    float visible=1.-smoothstep(.35,1.24,fwidth(hatch));
    trace=mix(trace,smoothstep(.20,.50,abs(fract(hatch)-.5))*visible,f);
  }
  float ends=abs(2.*t-1.);
  float edge=type?max(abs(x)+.18*ends,ends+.25*abs(x))-.08*x*(2.*t-1.):
    compact?abs(x)*.56:abs(x)+.14*ends;
  // Material pulled over from the preceding sheet is dense at the join.
  // The exposed margin breaks earlier than the shared middle.
  float cut=edge+.56*dry.y+.55*tooth.x+.20*trace;
  if(compact){
    float fray=editions?abs(x)*.81:abs(x)*.86+ends*.32;
    float margin=mix(fray,fray*.24,scaleOfPrint.x);
    cut=margin+.69*dry.y+.59*tooth.x+.32*trace;
    if(cut>1.04&&abs(x)>.32)discard;
  }else if(cut>1.01)discard;
  if(picking){
    pixel=idColor(mode<10.&&t>.5?tag.y:tag.x);
    return;
  }
  float density=detail.x;
  if(!compact){
    // Fibres are most evident where the two faces part. The broad ink
    // between them can carry the smaller grain without striping it all.
    float margin=smoothstep(.22,1.02,cut);
    density*=1.16-.41*margin;
    density*=1.+.31*dry.x+.22*tooth.z-(.21+.24*margin+.19*dry.z)*trace;
    if(tooth.y+.38*dry.z+.19*trace>.61)discard;
  }else{
    // Individual inked edges emerge only at reading distance. At the
    // middle stop, accumulation and interruptions distinguish histories
    // without turning each storage lane into a repeated dark stripe.
    float farInk=scaleOfPrint.x;
    float reading=scaleOfPrint.y;
    vec2 angle=surface.xy/max(.001,-surface.z);
    float centre=1.-smoothstep(.07,.51,length(angle));
    float nearInk=.14+.86*centre;
    float field=mix(1.,nearInk,max(reading,1.-farInk));
    float pressure=mix(.79,editions?.73:.86,farInk);
    if(!editions){
      // Distant, closely written independent addresses still have their
      // own gaps. Let the raised side show without a dark regular grid.
      float faceOn=abs(dot(normalize(face),vec3(-.47,.58,.64)));
      float front=1.-smoothstep(-.9,1.35,-surface.z-camera.w);
      float farPressure=(.28+.19*faceOn+.23*front)*abs(detail.y);
      pressure=mix(pressure,farPressure,farInk*(1.-reading));
    }
    density*=pressure*field+.26*detail.w;
    density*=1.08+.41*dry.z+.28*tooth.z-.55*trace-.27*smoothstep(.52,1.,cut);
    if(cut>.42&&tooth.y+.29*dry.x+.21*trace>.57)discard;
  }
  // Ink has diffuse absorption only. No reflection line or bevel.
  vec3 n=normalize(face);
  if(dot(n,surface)>0.)n=-n;
  float incidence=dot(n,vec3(-.47,.58,.64));
  vec3 ink=dye*(.79+.32*incidence+.12*dry.z);
  if(detail.y<0.)ink*=.78;
  if(compact)ink=mix(ink,dye*(.79+.28*dry.z),scaleOfPrint.x);
  float load=detail.z;
  density+=.26*load;
  ink*=1.-.26*load;
  vec3 paper=vec3(.973,.963,.928);
  pixel=vec4(mix(paper,ink,clamp(density,.035,1.)),1.);
}
`]]){let a=t.createShader(e);t.shaderSource(a,i),t.compileShader(a),r.push(a),t.attachShader(n,a),t.deleteShader(a)}if(t.linkProgram(n),!t.getProgramParameter(n,t.LINK_STATUS))throw Error([t.getProgramInfoLog(n),...r.map(e=>t.getShaderInfoLog(e))].filter(Boolean).join(`
`));t.useProgram(n),t.depthMask(!0),t.enable(t.DEPTH_TEST),t.disable(t.DITHER),t.disable(t.BLEND);let i=t.createTexture();t.bindTexture(t.TEXTURE_2D,i);let a=/* @__PURE__ */ new Uint8Array(196608),o=1942321;for(let e=0;e<a.length;e++)o=Math.imul(o,1664525)+0x3c6ef35f>>>0,a[e]=o>>>24;t.texImage2D(t.TEXTURE_2D,0,t.RGB8,256,256,0,t.RGB,t.UNSIGNED_BYTE,a),t.generateMipmap(t.TEXTURE_2D);let s=e=>t.getUniformLocation(n,e),c=s(`rot`),l=s(`center`),u=s(`camera`),d=s(`offset`),f=s(`zoom`),p=s(`focus`),m=s(`picking`),h=s(`action`),g=s(`shifts[0]`),_=s(`usesA`),v=s(`usesB`),y=s(`previousNodes`),b=s(`previousUses`),x=(e,n,r)=>{let i=e=>(r?.[e]??-2)+1;t.uniform3f(e,i(0),i(1),i(2)),t.uniform3f(n,i(3),i(4),i(5))},S=t.createVertexArray(),C=t.createBuffer(),w=t.createBuffer();t.bindVertexArray(S),t.bindBuffer(t.ARRAY_BUFFER,C);for(let[e,n,r]of[[0,3,0],[1,2,3],[2,4,5],[3,3,9],[4,4,12],[5,4,16]])t.enableVertexAttribArray(e),t.vertexAttribPointer(e,n,t.FLOAT,!1,80,r*4);t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,w);let T=/* @__PURE__ */ new Uint8Array(1444),E=t.createFramebuffer(),D=t.createRenderbuffer(),O=t.createRenderbuffer();t.bindFramebuffer(t.FRAMEBUFFER,E);for(let[e,n,r]of[[t.COLOR_ATTACHMENT0,t.RGBA8,D],[t.DEPTH_ATTACHMENT,t.DEPTH_COMPONENT24,O]])t.bindRenderbuffer(t.RENDERBUFFER,r),t.renderbufferStorage(t.RENDERBUFFER,n,19,19),t.framebufferRenderbuffer(t.FRAMEBUFFER,e,t.RENDERBUFFER,r);t.bindFramebuffer(t.FRAMEBUFFER,null);let k,A=0,j=0,M=``,N=-1,P=[],F,I=/* @__PURE__ */ new Uint32Array,L=/* @__PURE__ */ new Float64Array,R=[],z=()=>({fb:t.createFramebuffer(),color:t.createRenderbuffer(),depth:t.createRenderbuffer()}),ee=[],B=``,V=``,H=0,U=0,te=()=>{for(let e of ee)t.deleteFramebuffer(e.fb),t.deleteRenderbuffer(e.color),t.deleteRenderbuffer(e.depth);ee=[],H=U=0,B=``},ne=(e,n)=>{if(!ee.length)ee=[z(),z()];else if(H===e&&U===n)return!0;for(let r of ee){t.bindFramebuffer(t.FRAMEBUFFER,r.fb);for(let[i,a,o]of[[t.COLOR_ATTACHMENT0,t.RGBA8,r.color],[t.DEPTH_ATTACHMENT,t.DEPTH_COMPONENT24,r.depth]])t.bindRenderbuffer(t.RENDERBUFFER,o),t.renderbufferStorage(t.RENDERBUFFER,a,e,n),t.framebufferRenderbuffer(t.FRAMEBUFFER,i,t.RENDERBUFFER,o);if(t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE)return t.bindFramebuffer(t.FRAMEBUFFER,null),te(),!1}return H=e,U=n,B=``,!0},re=t.getExtension(`WEBGL_multi_draw`),ie=/* @__PURE__ */ new Int32Array(64),ae=/* @__PURE__ */ new Int32Array(64),oe=0,se=()=>{oe&&=(oe===1?t.drawElements(t.TRIANGLES,ie[0],t.UNSIGNED_INT,ae[0]):re.multiDrawElementsWEBGL(t.TRIANGLES,ie,0,t.UNSIGNED_INT,ae,0,oe),0)},ce=(e,n)=>{n<=e||(re?(ie[oe]=n-e,ae[oe]=e*4,++oe===ie.length&&se()):t.drawElements(t.TRIANGLES,n-e,t.UNSIGNED_INT,e*4))},le=e=>{let t=new Set(e.nodes.map(e=>e+1)),n=new Set(e.edges.map(e=>e+1));R.length=0;for(let e=0;e<I.length;e+=4)(t.has(I[e+1])||t.has(I[e+2])||n.has(I[e+3]))&&R.push(I[e],I[e+4]??A)},ue=(e,n)=>{let[r,i,a]=e.target,o=.5/nl(e),s=(e.width+2)*o,c=(e.height+2)*o,[l,u,d,f,p,m,h,g,_]=n,v=0,y=0;for(let n=0;n<L.length;n+=7){let o=L[n+1]-r,b=L[n+2]-i,x=L[n+3]-a,S=L[n+4],C=L[n+5],w=L[n+6],T=e.distance-(d*o+m*b+_*x)+Math.abs(d)*S+Math.abs(m)*C+Math.abs(_)*w+1e-4;(T<0||Math.abs(l*o+f*b+h*x)>T*s+Math.abs(l)*S+Math.abs(f)*C+Math.abs(h)*w+1e-4||Math.abs(u*o+p*b+g*x)>T*c+Math.abs(u)*S+Math.abs(p)*C+Math.abs(g)*w+1e-4)&&(y>v&&t.drawElements(t.TRIANGLES,y-v,t.UNSIGNED_INT,v*4),v=L[n]),y=L[n]}A>v&&t.drawElements(t.TRIANGLES,A-v,t.UNSIGNED_INT,v*4)},W=(n,r,i=!1,a)=>{if(!k)return;let{width:o,height:s,yaw:S,pitch:C}=n,w=Math.sin(S),T=Math.cos(S),D=Math.sin(C),O=Math.cos(C),M=o>s*1.24?[0,-O,-D,T,w*D,-w*O,w,-T*D,T*O]:[T,w*D,-w*O,0,O,D,w,-T*D,T*O],I=i?Math.min(1,n.dpr,Math.sqrt(152e3/(o*s))):F?Math.min(1.55,n.dpr,Math.sqrt(41e4/(o*s))):n.dpr,z=Math.round(o*I),H=Math.round(s*I);!a&&e.width!==z&&(e.width=z),!a&&e.height!==H&&(e.height=H),t.bindFramebuffer(t.FRAMEBUFFER,a?E:null),t.viewport(0,0,a?19:z,a?19:H),t.uniformMatrix3fv(c,!1,M),t.uniform3fv(l,n.target),t.uniform4f(u,o,s,nl(n),n.distance),t.uniform2f(d,a?1-2*a[0]/o:0,a?2*a[1]/s-1:0),t.uniform2f(f,a?o/19:1,a?s/19:1);let U=r&&!k.byKey.has(r)?k.layers?.findIndex(e=>e.key===r)??-1:-1,re=U>=0?k.nodes.length+1+U:r?(k.byKey.get(r)?.i??-1)+1:0;if(t.uniform1f(p,re),t.uniform1i(m,+!!a),t.uniform4f(h,F?.progress??0,F?.direction??0,+!!F?.live,+!!i),F){t.uniform4fv(g,t_(k,F)),x(_,v,F.edges);let e=e=>(F.previous?.nodes[e]??-2)+1,n=e=>(F.previous?.edges[e]??-2)+1;t.uniform4f(y,e(0),e(1),e(2),e(3)),t.uniform3f(b,n(0),n(1),n(2))}else if(re){if(re!==N){N=re;let e=k.incident[re-1]??[],t=e.filter(e=>!e.context),n=t.length?t:e;P=n.length>6?[]:n.map(e=>e.a===re-1?e.b:e.a)}x(_,v,P)}let ie=t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT;if(ee.length&&!F&&!a&&te(),F&&!i&&!a&&ne(z,H)){let e=ee[0],r=ee[1],i=F.participants??F,a=i.nodes+`/`+i.edges,c=[o,s,S,C,n.distance,...n.target,a].join(`/`);if(B!==c){V!==a&&(le(i),V=a),t.bindFramebuffer(t.FRAMEBUFFER,e.fb),t.clear(ie),t.uniform1f(p,-1),t.uniform4f(h,0,0,0,0);let n=0;for(let e=0;e<R.length;e+=2)ce(n,R[e]),n=R[e+1];ce(n,A),se(),t.uniform1f(p,re),t.uniform4f(h,F.progress,F.direction,+!!F.live,0),B=c}t.bindFramebuffer(t.READ_FRAMEBUFFER,e.fb),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,r.fb),t.blitFramebuffer(0,0,z,H,0,0,z,H,ie,t.NEAREST);for(let e=R.length-2;e>=0;e-=2)ce(R[e],R[e+1]);se(),t.bindFramebuffer(t.READ_FRAMEBUFFER,r.fb),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,null),t.blitFramebuffer(0,0,z,H,0,0,z,H,t.COLOR_BUFFER_BIT,t.NEAREST),t.bindFramebuffer(t.FRAMEBUFFER,null)}else t.clear(ie),i&&!a&&j&&n.distance>=k.fit*.36&&!(r&&k.byKey.get(r)?.tile)?t.drawElements(t.TRIANGLES,j,t.UNSIGNED_INT,A*4):i&&!F&&!a&&L.length&&n.distance<k.fit*.6?ue(n,M):t.drawElements(t.TRIANGLES,A,t.UNSIGNED_INT,0)};return{set(n,r=e_(n)){k=n,M=``,F=void 0,B=``,N=-1,I=r.runs,L=r.boxes,V=``,R.length=0,t.bindBuffer(t.ARRAY_BUFFER,C),t.bufferData(t.ARRAY_BUFFER,r.vertices,t.STATIC_DRAW),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,w),t.bufferData(t.ELEMENT_ARRAY_BUFFER,r.indices,t.STATIC_DRAW),A=r.fullCount,j=r.indices.length-A,e.dataset.triangles=String(A/3)},draw(e,t,n=!1,r){let i=[e.width,e.height,e.dpr,e.yaw,e.pitch,e.distance,...e.target,n,t,r?.progress,r?.direction,r?.live,r?.nodes,r?.edges,r?.previous?.nodes,r?.previous?.edges].join(`/`);i!==M&&(F=r&&{...r,nodes:r.nodes.slice(0,6),edges:r.edges.slice(0,6)},W(e,t,n),M=i)},hit(e,n,r){if(!k||n<0||n>=e.width||r<0||r>=e.height)return;W(e,void 0,!1,[n,r]),t.readPixels(0,0,19,19,t.RGBA,t.UNSIGNED_BYTE,T),t.bindFramebuffer(t.FRAMEBUFFER,null);let{nodes:i,layers:a}=k,o=e=>{let t=T[e]+256*T[e+1]+65536*T[e+2]-1;return t<i.length?i[t]:a?.[t-i.length]},s=o(720);if(s)return s;if(F)return;let c=rl(e),l,u=82;for(let e=-9,t=0;e<=9;e++)for(let i=-9;i<=9;i++,t+=4){let a=i*i+e*e;if(a>=u)continue;let s=o(t);if(!s||!(`i`in s))continue;let d=c(s);d.depth<=0||Math.hypot(d.x-n,d.y-r)>Math.max(1.5,d.radius*.78)||(l=s,u=a)}return l},dispose(){t.bindVertexArray(null),t.useProgram(null),t.deleteVertexArray(S),t.deleteProgram(n),t.deleteBuffer(C),t.deleteBuffer(w),t.deleteTexture(i),te(),I=/* @__PURE__ */ new Uint32Array,L=/* @__PURE__ */ new Float64Array,R.length=0,t.deleteFramebuffer(E),t.deleteRenderbuffer(D),t.deleteRenderbuffer(O),k=void 0}}}function r_(e,t,n){let r=t=>e.querySelector(`.sp-`+t),i=e.querySelector(`.sp-study`),a=i.querySelector(`output`),o=r(`read`),s=r(`fresh`),c=r(`finish`),l=r(`hold`),u=r(`advance`),d=r(`locate`),f=Array.from(e.querySelectorAll(`.sp-pin`)),p=matchMedia(`(prefers-reduced-motion: reduce)`),m,h,g,_,v,y=!0,b;function x(){let{ready:t,focus:r}=n(),c=r?h?.byKey.get(r):void 0,g=c&&!c.before&&!c.after&&c.context;if(o.textContent=g?`看归属`:`看作用`,o.hidden=!!m||y||!t||!h||!(c?c.before||c.after||g:h.edges.some(e=>!e.context)),s.hidden=!!m||y||!t||!v,s.textContent=v?.archived?`定位新增`:`看变化`,i.hidden=!m,!m){delete e.dataset.beat,delete e.dataset.study;for(let e of f)e.hidden=!0;return}let{steps:_,at:b,live:x,held:S}=m,w=_[b];e.dataset.beat=String(b+1),e.dataset.study=x?`fresh`:`reading`,a.textContent=(x?`新变化`:`研读`)+`  `+(b+1)+` / `+_.length+`　`+w.title,l.textContent=S?`继续`:`暂停`,l.hidden=p.matches,u.textContent=b===_.length-1?`重看`:`下一步`;let T=n().map.byKey.get(m.scene.nodes[w.target].key);d.textContent=T?`定位 `+C(T):`定位`}function S(e=!1){let n=m?.returnTo;m=void 0,e&&n&&t.restore(n,n.free),x(),t.update()}function C(e){let t=e.short||n().name(e);if(e.kind===`intent`&&e.meta){let{map:t}=n();if(t.inputs.get(e.key)?.some(e=>e.effect===`revision`)||t.outputs.get(e.key)?.some(e=>e.effect===`revision`))return e.meta}if(e.corrected){let e=t.match(/^(.{2}).+?(\d{2}:\d{2})/)?.slice(1);if(e)return e.join(` `)}let r=e=>[...e].reduce((e,t)=>e+(t.charCodeAt(0)<128?1:2),0)<=15;if(e.kind===`memory`&&e.short){let t=e.title.match(/\b\d{1,2}:\d{2}\b/gu),n=e.short+` `+t?.[0];if(t?.length===1&&r(n))return n}if(r(t))return t;let i=t.replace(/[。！]$/u,``);if([...i].length<=9)return i;let a=t.replace(/(\p{Script=Han})\s+(?=\d)|(\d)\s+(?=\p{Script=Han})/gu,`$1$2`);if(r(a))return a;let o=a.match(/\d{1,2}:\d{2}|\d{4,}/u);if(o&&o[0].length<=10)return[...a.slice(0,o.index)].slice(0,2).join(``)+`…`+o[0];let s=[...i];return s.length<=8?t:s.slice(0,5).join(``)+`…`+s.slice(-2).join(``)}function w(e){let{focus:t,map:r,choose:i,source:a,onRegion:o}=n(),s=r.byKey.get(e);S(),s?t===e?a():i(s):o?.(e)}function T(e,r=!1){let{focus:i,paused:a}=n();if(!h||y||a||t.paused)return;b=void 0;let o=e?v?.key:i;if(o&&!h.byKey.has(o)){r||w(o);return}let s=up(h,o),c=s.length?s:em(h,o);if(!c.length)return;let l=p.matches,u;if(!r&&!l){let e=new Set(c.flatMap(e=>e.nodes)),n=Array.from(e,e=>h.nodes[e]),r=e=>(Math.min(...e)+Math.max(...e))*.5,i=[r(n.map(e=>e.x)),r(n.map(e=>e.y)),r(n.map(e=>e.z))],{view:a}=t,o=nl(a),l=rl({...a,target:i,distance:h.fit}),d=c.flatMap(e=>e.edges.flatMap(e=>{let t=h.edges[e];return t.context?[]:[0,1,2].map(e=>nm(h.nodes[t.a],h.nodes[t.b],t,e))})),f=[...n,...d].map(e=>{let t=l(e),n=s.length?2.07:1.15,r=(r,i)=>(Math.abs(r*t.depth)+o*e.radius*n)/i;return h.fit-t.depth+Math.max(r(t.x-a.width/2,a.width*.43),r(t.y-a.height/2,a.height*.37))}),p=Math.max(.16,...f);u={...t.pose(),free:t.free},t.fly(i,p,!1,!1,!0)}let d={nodes:[...new Set(c.flatMap(e=>e.nodes))],edges:[...new Set(c.flatMap(e=>e.edges))]};m={scene:h,steps:c,participants:d,at:0,start:performance.now()+(u?310:0),progress:l?.65:0,live:e,held:l,returnTo:u},x(),t.update()}function E(e,r,i,a){let{view:o}=t,s=rl(o),c=[];for(let[t,l]of f.entries()){let u=r.nodes[t];if(u==null||i){l.hidden=!0;continue}let d=e.scene.nodes[u],f=n().map.byKey.get(d.key),p=s({...d,x:d.x+a[4*t],y:d.y+a[4*t+1],z:d.z+a[4*t+2]});if(!f||p.depth<=0||p.x<0||p.x>o.width||p.y<0||p.y>o.height){l.hidden=!0;continue}let m=d.kind===`material`&&r.edges.some(t=>e.scene.edges[t].effect===`counter`),h=Math.round(Math.max(3,Math.min(o.width-113,p.x-(m?p.x<o.width*.5?134:-24:55)))),g=(m?[-16,14,-44,32,-63,51,-82]:[-44,14,-63,32,-82,51]).map(e=>Math.round(p.y+e)).find(e=>e>33&&e<o.height-80&&!c.some(t=>Math.abs(h-t.x)<109&&Math.abs(e-t.y)<31));g==null?l.hidden=!0:(c.push({x:h,y:g}),l.dataset.key!==d.key&&(l.dataset.key=d.key,l.textContent=C(f),l.style.fontSize=[...l.textContent].length===9?`11px`:``,l.setAttribute(`aria-label`,`定位，`+(f.meta&&f.kind===`intent`?f.meta+`，`:``)+n().name(f)),l.dataset.tone=d.state===`restricted`||d.state===`invalid`||d.state===`replaced`?`past`:d.domain),l.style.transform=`translate3d(`+h+`px,`+g+`px,0)`,l.hidden=!1)}}function D(){m&&!m.held&&(m.held=!0,x())}for(let e of f)e.onclick=()=>w(e.dataset.key);o.onclick=()=>T(!1),s.onclick=()=>T(!0),c.onclick=()=>S(!0),d.onclick=()=>{m&&w(m.scene.nodes[m.steps[m.at].target].key)},l.onclick=()=>{m&&(m.held=!m.held,m.start=performance.now()-m.progress*2040,x(),t.update())},u.onclick=()=>{m&&(m.at=(m.at+1)%m.steps.length,m.progress=m.held?.65:0,m.start=performance.now(),x(),t.update())};let O=()=>{document.hidden&&D()};return document.addEventListener(`visibilitychange`,O),p.addEventListener?.(`change`,D),{received(e,t){h!==e&&(b=void 0,m&&S()),h=e;let r=n();if(r.scope!==_&&(_=r.scope,v=g=void 0),!r.ready||t!==r.map||!_||t===g)return;let i=g&&dp(g,t);g=t,i?(v=i,!p.matches&&!document.hidden&&T(!0,!0)):v&&!v.archived&&!t.byKey.has(v.key)&&(v=void 0)},enable(e){(y=!e)&&m&&S(),n().paused&&D(),x()},approach(e,t){if(p.matches||y||m||!n().ready)return;let r=e.byKey.get(t);if(!r||r.tile||!r.before&&!r.after)return;let i=em(e,t).findLast(e=>e.nodes.includes(r.i));i&&(b={step:i,at:performance.now()})},stop(){b=void 0,m&&S()},frame(e){let n=performance.now();if(!m){if(!b)return;let e=(n-b.at)/760;if(e>=1||p.matches){b=void 0;return}return t.update(),{...b.step,progress:e,live:!1}}if(!m.held){if(n-m.start>=2040){if(++m.at>=m.steps.length){S(!0);return}m.start=n,x()}m.progress=Math.max(0,(n-m.start)/2040),t.update()}let r=m.steps[m.at],i=m.progress<.23&&m.at>0?m.steps[m.at-1]:void 0,a={participants:m.participants,nodes:r.nodes,edges:r.edges,direction:r.direction,progress:m.progress,live:m.live,previous:i};return E(m,r,e,t_(m.scene,a)),a},dispose(){document.removeEventListener(`visibilitychange`,O),p.removeEventListener?.(`change`,D);for(let e of[o,s,c,d,l,u,...f])e.onclick=null}}}function i_(e,t,n=[]){let r=rl(e),i=[],{width:a,height:o}=e,s=t.nodes.length<=240?t.nodes.map(r):[],c=t.nodes.flatMap(e=>!s.length&&!e.landmark&&!e.end?[]:[{...s[e.i]??r(e),important:!!(e.before||e.after||e.domain===`change`||e.end||e.state===`open`)}]),l=t.edges.flatMap(e=>{let n=t.nodes[e.a],i=t.nodes[e.b];return e.context||n.tile||i.tile||!s.length&&!n.landmark&&!i.landmark?[]:(e.sites?e.sites.map((t,a)=>r(nm(n,i,e,a))):Array.from({length:7},(t,a)=>r(rm(n,i,e,(a+1)/8)))).filter(e=>e.depth>.01&&e.x>=0&&e.x<=a&&e.y>=0&&e.y<=o)}),u=(e,t,n)=>Math.max(0,t-e,e-n);return(e,d,f,p=!1)=>{let m=s[e.i]??r(e);if(m.depth<.01||m.x<0||m.y<0||m.x>a||m.y>o)return;let h=p?t.nodes.flatMap(t=>{if(t===e||t.domain!==e.domain)return[];let n=s[t.i]??r(t);return n.depth>.01&&n.x>0&&n.x<a&&n.y>0&&n.y<o?[n]:[]}):[],g=1/0,_=0,v=0,y=Math.min(103,m.radius*(e.state===`open`?1.11:.88))+4;for(let e=0;e<(p?96:48);e++){let t=Math.cos(e*Math.PI/12),r=Math.sin(e*Math.PI/12),s=e<24?0:e<48?Math.min(17,d*.21):e<72?-Math.min(14,y*.58):Math.min(0,7-y),p=Math.round(Math.max(2,Math.min(a-d-2,m.x+(y+s+d/2)*t-d/2))),b=Math.round(Math.max(2,Math.min(o-f-2,m.y+(y+s+f/2)*r-f/2))),x=([e,t,n,r])=>p<n+3&&b<r+2&&p+d>e-3&&b+f>t-2;if(i.some(x)||n.some(x)||p+d>a-43&&b+f>o-85||p<120&&b+f>o-38)continue;let S=(e,t)=>Math.hypot(u(e,p,p+d),u(t,b,b+f)),C=S(m.x,m.y);if(C<Math.min(6,y*.65)||C>y+22)continue;let w=(e,t)=>Math.hypot(u(e,p+2,p+d-2),u(t,b+Math.max(1,(f-18)/2),b+f-Math.max(1,(f-18)/2)));if(c.some(e=>e.important&&e.depth>.01&&(e.x!==m.x||e.y!==m.y)&&e.radius>3&&w(e.x,e.y)<Math.min(72,e.radius*.8)+2))continue;let T=(e,t)=>Math.hypot(e-p-d/2,t-b-f/2),E=T(m.x,m.y);if(h.some(e=>T(e.x,e.y)<E+3||w(e.x,e.y)-e.radius<w(m.x,m.y)-m.radius+2))continue;let D=Math.abs(C-y)*1.6+E*.4;for(let e of c)e.depth>.01&&(D+=Math.max(0,Math.min(86,e.radius*.86)+4-S(e.x,e.y))*4,e.important&&(D+=Math.max(0,E-T(e.x,e.y))*2.2));for(let e of l)S(e.x,e.y)<7&&(D+=8);D<g&&(g=D,_=p,v=b)}if(Number.isFinite(g))return i.push([_,v,_+d,v+f]),{x:_,y:v}}}let a_,o_=/* @__PURE__ */ new WeakMap,s_=(e,t)=>[...(e.inputs.get(t)??[]).map(e=>({key:e.from,context:e.context})),...(e.outputs.get(t)??[]).map(e=>({key:e.to,context:e.context}))].sort((e,t)=>Number(!!e.context)-Number(!!t.context)),c_=e=>Math.min(124,Math.max(54,12+[...e.slice(0,11)].reduce((e,t)=>e+(t.charCodeAt(0)<128?7:13),0)));function l_(e,t){let{map:n,name:r,focus:i}=t;if(e.corrected)return e.title.match(/^(.{2}).+?(\d{2}:\d{2})/)?.slice(1).join(` `)||r(e);if(e.kind===`intent`&&e.meta){let t=e.meta.replace(/^意图第\s*/u,``).replace(/\s+版$/u,`版`),a=n.inputs.get(e.key)?.some(e=>e.effect===`revision`),o=n.outputs.get(e.key)?.some(e=>e.effect===`revision`);if(a||o){let n=e.status===`waiting`&&e.detail?.split(/[。，、！？；]/u).filter(Boolean).at(-1),o=n&&n.match(/(?:^|前)(等待.{1,6})$/u)?.[1];if(a&&!i&&o&&[...o].length<=6)return o.replace(/^等待/u,`等`);let s=o||r(e),c=s.replace(/\s*·?\s*第\s*\d+\s*版$/u,``).trim()||s,l=[...c];return t+` · `+(l.length<=6?c:l.slice(0,3).join(``)+`…`+l.slice(-2).join(``))}}if(i&&e.kind===`memory`&&e.short)return e.short;if(e.kind===`change`&&e.status===`verified`)return`仅验证`;if(e.kind===`material`){let t=n.outputs.get(e.key)??[];if(t.some(e=>e.effect===`counter`))return t.some(e=>!e.context&&e.why===`观察材料`)?`反例兼观察`:`反例材料`}if(i)return r(e);let a=r(e);return e.kind===`memory`&&/(?:\d{1,2}:\d{2}|\d+\s*分钟)/u.test(a)&&[...a].reduce((e,t)=>e+(t.charCodeAt(0)<128?7:13),12)<=124||[...a].length<=7?a:[...a].slice(0,6).join(``)+`…`}function u_(e){let{map:t,center:n}=e,r=/* @__PURE__ */ new Set([n.key]),i=s_(t,n.key);if(!e.focus&&!n.corrected){let e=t.points.find(e=>e.status===`适用范围受限`),n=e&&(t.inputs.get(e.key)??[]).find(e=>e.effect===`counter`)?.from,i=t.points.find(e=>e.kind===`intent`&&(e.status===`waiting`||e.status===`open`||e.status===`等待决定`)&&!t.outputs.get(e.key)?.some(e=>e.effect===`revision`)),a=n&&(t.outputs.get(n)??[]).find(e=>!e.context&&e.why===`观察材料`)?.to,o=t.points.find(e=>e.kind===`change`);for(let t of[i?.key,e?.key,n,a,o?.key])t&&r.add(t);if(i)for(let e of t.inputs.get(i.key)??[])(e.effect===`revision`||e.why===`据决定更新`)&&r.add(e.from);if(!e)for(let e of[`task`,`memory`,`run`]){let n=t.points.find(t=>t.kind===e);n&&r.add(n.key)}}for(let e of i)!e.context&&r.size<7&&r.add(e.key);if(n.corrected||n.status===`superseded`||n.status===`依据失效`)for(let e=0;e<2;e++)for(let e of[...r]){for(let n of t.outputs.get(e)??[])r.size<7&&(n.effect===`withdrawn`||n.effect===`revision`)&&r.add(n.to);for(let n of t.inputs.get(e)??[])r.size<7&&n.why===`依据`&&r.add(n.from)}if(r.size===1)for(let e of i.slice(0,4))r.add(e.key);if(!e.focus&&r.size<3)for(let e of t.groups)!e.independent&&r.size<7&&r.add(e.head.key);let a=t.groups.find(e=>e.independent)?.members;return!e.focus&&a&&a.length>40&&(r.add(a[0].key),r.add(a.at(-1).key)),[...r].map(e=>t.byKey.get(e))}function d_(e){let{map:t}=e,n=/* @__PURE__ */ new Map;if(e.focus||e.center.corrected)return n;let r=t.points.find(e=>e.status===`适用范围受限`),i=r&&t.inputs.get(r.key)?.find(e=>!e.context&&e.effect===`counter`)?.from,a=i&&t.outputs.get(i)?.find(e=>!e.context&&e.why===`观察材料`&&e.to!==r.key),o=a&&t.byKey.get(a.to);if(!r||!i||!o)return n;for(let[e,t]of[[r,`limit`],[o,`kept`]]){let r=e.title.match(/\b\d{1,2}:\d{2}\b/gu);r?.length===1&&e.short&&[...e.short].length<=7&&n.set(e.key,{role:t,value:r[0]})}n.set(i,{role:`receipt`,value:``});let s=t.points.find(e=>e.kind===`intent`&&(e.status===`waiting`||e.status===`open`)&&t.inputs.get(e.key)?.some(e=>e.effect===`revision`)&&!t.outputs.get(e.key)?.some(e=>e.effect===`revision`)),c=s&&t.inputs.get(s.key)?.find(e=>!e.context&&e.why===`据决定更新`),l=c&&t.byKey.get(c.from);return s&&l?.short&&[...l.short].length<=4&&(n.set(l.key,{role:`decision`,value:l.short}),n.set(s.key,{role:`waiting`,value:``})),n}function e1(e,t,n,r,i,a,o){let{focus:s}=i;if(r||i.unlabelled){for(let t of e)t.hidden||=!0;return}let c=rl(n),l=[[0,n.height-40,217,n.height]],{width:u,height:d}=n,f=e.filter(e=>e.hasAttribute(`data-local`)),p=e.filter(e=>e.hasAttribute(`data-inset`)),m=e.slice(0,e.length-f.length-p.length);for(let e of p)e.hidden=!0;if(a&&!r&&f.length&&(!s||m.length<3)){let e=new Set(m.map(e=>e.dataset.key)),n=[];for(let r of t.nodes){let t=c(r);if(t.depth<.009||t.x<4||t.y<4||t.x>u-4||t.y>d-4||e.has(r.key))continue;let a=(t.x-u/2)**2+(t.y-d/2)**2+t.depth*u*6,o=i.map.byKey.get(r.key);!o||n.length===f.length&&a>=n.at(-1).score||(n.push({score:a,point:o}),n.sort((e,t)=>e.score-t.score),n.length>f.length&&n.pop())}for(let[e,t]of f.entries()){let r=n[e]?.point;if(!r){t.hidden=!0;continue}let a=r.kind===`intent`?l_(r,i):i.name(r),o=c_(a);t.dataset.width=String(o),t.style.width=o+`px`,t.dataset.key=r.key,t.dataset.kind=r.kind,t.firstElementChild.textContent=a,t.setAttribute(`aria-label`,`聚焦，`+(r.kind===`event`&&r.task?i.name(r):r.title)),m.push(t)}}else for(let e of f)e.hidden||=!0;let h=m.map(e=>{let n=t.byKey.get(e.dataset.key);if(n)return c(n)}),g=(e,t,n,r,i)=>{let a=e.dataset.state===`group`?Math.min(u-12,16+[...r].reduce((e,t)=>e+(t.charCodeAt(0)<128?7:12),0)):c_(r)+6;return t=Math.round(Math.max(3,Math.min(u-a-3,t-a/2))),(n=Math.round(n-16))<1||n+32>d-2||t<135&&n+32>d-39||t+a>u-49&&n+32>d-92||l.some(([e,r,i,o])=>t<i+2&&n<o+1&&t+a>e-2&&n+32>r-1)?!1:(e.style.width=a+`px`,e.style.transform=`translate3d(`+t+`px,`+n+`px,0)`,e.firstElementChild.textContent=r,e.setAttribute(`aria-label`,i),e.hidden=!1,l.push([t,n,t+a,n+32]),!0)},_=s&&t.byKey.get(s);if(_&&_.tile){let e=c(_);e.depth>0&&l.push([e.x-18,e.y-18,e.x+18,e.y+18])}if(_&&!_.tile){let e=c(_);if(e.depth<=0)return;let n=0;for(let r of im(t,_)){if(n>=p.length)break;let a=t.nodes[r.a],o=t.nodes[r.b],s=a===_?o:a,l=i.map.outputs.get(a.key)?.find(e=>!e.context&&e.to===o.key&&e.why===r.why&&e.effect===r.effect),d=i.map.byKey.get(s.key);if(!l||!d)continue;let f=s===a?`原依据失效`:d.short&&[...d.short].length<=5?d.short+`失据`:`后续失据`,m=r.effect===`withdrawn`?f:r.effect===`counter`?`检验反例`:oc(l,s===a),v=_.inspecting&&r.why===`依据观察`&&d.title&&[...d.title].reduce((e,t)=>e+(t.charCodeAt(0)<128?7:13),0)<=108,y=p[n];y.dataset.state=r.effect===`withdrawn`||r.effect===`counter`?`past`:``;e:for(let t of v?[d.title,m]:[m])for(let l of[1,2,0]){let f=c(nm(a,o,r,_===a?l:2-l)),p=f.x-e.x,v=f.y-e.y,b=Math.hypot(p,v);if(!(f.depth<=.01||f.x<15||f.x>u-15||b<43)&&[0,16,-16].some(e=>{let n=f.x-e*v/b,r=f.y+e*p/b,a=c_(t)/2+9;return!h.some(e=>e&&e.depth>0&&Math.abs(n-e.x)<a&&Math.abs(r-e.y)<23)&&g(y,n,r,t,m+`，聚焦`+i.name(d))})){y.dataset.key=s.key,y.dataset.domain=s.domain,n++;break e}}}}if(!s&&n.distance>=t.fit*.88){let e=t.layers,n=p[2];if(e?.length&&n){let t=e[e.length>>1],r=e.map(c).filter(e=>e.depth>.01),i=r.length?{x:r.reduce((e,t)=>e+t.x,0)/r.length,y:r.reduce((e,t)=>e+t.y,0)/r.length,depth:c(t).depth}:c(t);if(i.depth>.01&&i.x>=0&&i.x<=u&&i.y>0&&i.y<d){n.dataset.key=``,n.dataset.domain=`intent`,n.dataset.state=`group`;let t=t=>{let n=e.reduce((e,n)=>e+n[t],0);return n>=1e4&&n%1e3==0?n/1e4+`万`:String(n)},r=t(`events`)+`观察 · `+t(`intents`)+`意图`;for(let e of[0,-23,23])if(g(n,i.x,i.y+e,r,`展开，`+r))break}}for(let[e,{anchor:t,label:n}]of o.entries()){let r=c(t),i=p[e];if(!(r.depth<.01||r.x<0||r.x>u||r.y<0||r.y>d)){i.dataset.key=``,i.dataset.domain=t.domain,i.dataset.state=`group`;for(let e of[0,-23,23,-38,38])if(g(i,r.x,r.y+e,n,`靠近，`+n))break}}}let v=/* @__PURE__ */ new Set;for(let e of m)e.dataset.edition&&(delete e.dataset.edition,e.style.width=e.dataset.width+`px`),e.dataset.imprint&&(delete e.dataset.imprint,e.style.width=e.dataset.width+`px`,e.style.removeProperty(`--type`));if(!s&&u>=290&&d>=305&&n.distance>=t.fit*.81){let e=d_(i);for(let[n,{role:r,value:i}]of e){let e=m.findIndex(e=>e.dataset.key===n),a=m[e],o=h[e];if(!a||!o||o.depth<=.01||o.x<=1||o.x>=u-2||o.y<=1||o.y>=d-2)continue;let s=Math.max(.82,Math.min(1.55,o.radius/25)),f=r===`kept`?39:r===`limit`?30:r===`decision`?22:13,p=Math.round(r===`kept`?Math.min(f*s,Math.max(26,(o.x+1)/2.6)):f*s),g=r===`limit`||r===`kept`?Math.ceil(2.47*p+12):r===`decision`?p*i.length+12:Number(a.dataset.width)+12,_=r===`limit`||r===`kept`?p+22:Math.max(p+6,28),y=r===`limit`?[[-.72,-1,-12],[-1,-1,0],[.25,-1,-6]]:r===`kept`?[[-1,0,(o.radius+12)/s],[-1,0,(o.radius+4)/s],[-.72,-1,0]]:r===`receipt`?[[-.4,-.5,2],[-.73,-.5,-8]]:r===`decision`?[[-.01,0,14],[-.8,0,10],[.2,-1,-4]]:[[.15,0,9],[-.6,0,6],[-1,-1,-10]];for(let[e,i,f]of y){let m=Math.round(Math.max(7,Math.min(u-g-7,o.x+e*g))),h=Math.round(o.y+i*_+f*s);if(!(h<4||h+_>d-4||m+g>u-50&&h+_>d-90||l.some(([e,t,n,r])=>m<n+2&&h<r+1&&m+g>e-2&&h+_>t-1))){if(r===`receipt`){let e=t.byKey.get(n),r=(e,t)=>Math.hypot(e-m-g/2,t-h-_/2),i=r(o.x,o.y)+3;if(t.nodes.some(t=>{if(t===e||t.domain!==e.domain)return!1;let n=c(t);return n.depth>.01&&r(n.x,n.y)<i}))continue}a.dataset.imprint=r,a.dataset.domain=t.byKey.get(n).domain,a.style.width=g+`px`,a.style.setProperty(`--type`,p+`px`),a.style.transform=`translate3d(`+m+`px,`+h+`px,0)`,a.style.setProperty(`--spot-x`,o.x-m+`px`),a.style.setProperty(`--spot-y`,o.y-h+`px`),a.hidden=!1,l.push([m,h,m+g,h+_]),v.add(n);break}}}}let y=i_(n,t,l.slice()),b=d>328||u>510?s?4:i.center.corrected?6:5:3;for(let[e,n]of m.entries()){if(v.has(n.dataset.key))continue;let c=h[e],p=e===0,m=n.dataset.key===s,g=a&&!s&&n.hasAttribute(`data-local`),x=()=>{n.hidden||=!0},S=t.byKey.get(n.dataset.key),C=_&&_.edition!=null&&S?.edition!=null&&S.tile?.group===_.tile?.group;if(g&&S?.edition!=null&&f[0]!==n&&t.byKey.get(f[0].dataset.key)?.tile?.group===S.tile?.group||!c||!S||!m&&!p&&c.radius<(g?2.4:5)||c.depth<=.009||c.x<1||c.x>=u||c.y<=3||c.y>=d||!p&&(r||l.length>=b)||!m&&!C&&h.some(e=>e&&e.depth>0&&e.depth<c.depth&&Math.hypot(e.x-c.x,e.y-c.y)<e.radius*.83)){x();continue}let w=Number(n.dataset.width);if(n.dataset.domain=S.domain,C){let e=i.map.byKey.get(S.key)?.meta;if(e){let t=e.replace(/^意图第\s*/u,``).replace(/\s+版$/u,`版`),r=c_(t),i=Math.round(c.y-17),a=Math.max(36,Math.min(64,c.radius+7)),o=[c.x+a,c.x-a-r].map(Math.round).find(e=>e>=3&&e+r<=u-3&&i>=2&&i+34<=d-2&&!(e+r>u-48&&i+34>d-90)&&!l.some(([t,n,a,o])=>e<a+2&&i<o+1&&e+r>t-2&&i+34>n-1));if(o!=null){n.style.width=r+`px`,n.dataset.edition=t,n.style.transform=`translate3d(`+o+`px,`+i+`px,0)`,n.style.setProperty(`--spot-x`,c.x-o+`px`),n.style.setProperty(`--spot-y`,c.y-i+`px`),n.hidden=!1,l.push([o,i,o+r,i+34]);continue}if(!m){x();continue}}}let T=!s&&S.kind===`material`&&t.incident[S.i].some(e=>e.a===S.i&&e.effect===`counter`),E=y(S,w,34,T),D=!1;if(E){let{x:e,y:t}=E;if(e<134&&t+34>d-38&&!p){x();continue}n.style.transform=`translate3d(`+e+`px,`+t+`px,0)`,r||(n.style.setProperty(`--spot-x`,c.x-e+`px`),n.style.setProperty(`--spot-y`,c.y-t+`px`)),n.hidden&&=!1,l.push([e,t,e+w,t+34]),D=!0}if(!D&&!T&&p&&(m||!o.length)){let e=Math.round(Math.max(5,Math.min(u-w-5,c.x-w/2))),t=[c.y-34-18,c.y+18,c.y-34-62,c.y+62].map(e=>Math.round(Math.max(0,Math.min(d-34,e)))).find(t=>!l.some(([n,r,i,a])=>e<i&&t<a&&e+w>n&&t+34>r));if(t==null){x();continue}n.style.transform=`translate3d(`+e+`px,`+t+`px,0)`,n.style.setProperty(`--spot-x`,c.x-e+`px`),n.style.setProperty(`--spot-y`,c.y-t+`px`),n.hidden=!1,l.push([e,t,e+w,t+34])}else D||x()}}function t1(e,t,n){let r=e.parentElement,i=t().resume,a=r.querySelector(`.sp-recall`),o=r.querySelector(`.sp-forget`),s,c=[],l,u,d,f,p,m=4,h=i&&(t().focus??t().location?.activity?.selected),g=i&&o_.get(i),_=i?t().reset:-1,v=[],y,b=!1,x=il(e,(e,n)=>{if(!l||!u||b)return;let{focus:r}=t(),i=S.frame(n);if(l.draw(e,s?void 0:r,n,i),s||i)for(let e of v)e.hidden=!0;else e1(v,u,e,n,t(),x.free,c)},(e,n)=>{if(!u||b)return;let r=t(),i=l?.hit(x.view,e,n);if(i&&`rows`in i){s&&O(),S.stop(),r.onRegion?.(i.key);return}let a=i&&r.map.byKey.get(i.key);a&&(S.stop(),s&&O(),a.key===r.focus?r.source():r.choose(a))}),S=r_(r,x,t);i&&x.restore(i),x.pause(!!t().paused);let C=(e=!1)=>{if(!u)return;let{focus:n}=t(),r=n&&u.byKey.get(n);if(!r){x.fly([0,0,0],m,!0,e);return}let i=am(x.view,m,u,r);x.fly([r.x,r.y,r.z],i,!1,e)},w=()=>{if(x.paused)return;let e=r.clientWidth,t=r.clientHeight;if(!e||!t)return;let n=x.view;n.width=e,n.height=t,n.dpr=Math.max(1,Math.min(devicePixelRatio||1,2,Math.sqrt(82e4/(e*t)))),u&&(m=tf(n,u),x.setFit(m),!x.free&&!h&&(n.distance=m)),x.update()},T=()=>{if(!u||x.paused)return;let{focus:e,reset:n,location:r,map:i}=t(),a=e&&u.byKey.get(e);if(e&&!a||!e&&h&&n===_&&!i.byKey.has(h)&&r?.activity?.selected===h)return;let o=a?[a.x,a.y,a.z]:void 0;h!==e||n!==_?(S.stop(),e&&_>=0&&n!==_&&S.approach(u,e),C(_<0)):g&&o&&x.follow(g,o),g=o,h=e,_=n},E,D=()=>{if(E!==s){E=s;let e=t().compared;if(!s||!u)e?.();else{let t=u,n=s.edges.filter(e=>!e.context).length,r=s.layers??[],i=s.nodes.filter(e=>t.byKey.get(e.key)?.status!==e.status).length;e?.({count:s.nodes.length+r.reduce((e,t)=>e+t.rows,0),direct:n+r.reduce((e,t)=>e+t.direct,0),context:s.edges.length-n,changed:i})}}let{scope:n,ready:i}=t();a_&&a_.scope!==n&&(a_=void 0),a.hidden=!n||!i||!u||!l||y!=null||!!t().map.archive?.active,o.hidden=a.hidden||!a_,a.textContent=s?`回到现在`:a_?`看留存 `+(a_.prior.nodes.length+(a_.prior.layers??[]).reduce((e,t)=>e+t.rows,0)):`留作对照`,S.enable(!s&&!!u&&!!l),r.dataset.comparing=s?`true`:`false`,s?e.dataset.earlier=String(s.nodes.length):delete e.dataset.earlier},O=()=>{s=void 0,u&&l?.set(u),D(),x.update()};a.onclick=()=>{if(u&&!x.paused&&t().scope&&!y){if(S.stop(),s)O();else{if(a_)(s=lp(a_.prior,u))?l?.set(s):a_=void 0;else{let{nodes:e,edges:n,fit:r,layers:i}=u;a_={scope:t().scope,prior:{nodes:e,edges:n,fit:r,layers:i}}}D(),x.update()}}},o.onclick=()=>{a_=void 0,O()};let k=(t,{mesh:n,...r})=>{b||!l||x.paused||(u=nf(r),c=tm(u),s=s&&a_?lp(a_.prior,u):void 0,l.set(s??u,s?void 0:n),D(),e.dataset.shape=`parallax`,e.dataset.records=String(u.nodes.length),e.dataset.total=String(t.archive?.total??u.nodes.length),e.dataset.ranges=String(u.layers?.length??0),e.dataset.relationships=String([...t.inputs.values()].reduce((e,t)=>e+t.length,0)),e.dataset.layout=d?`worker`:`inline`,f=t,w(),T(),S.received(u,t),S.enable(!s))},A=e=>{if(!(l||d)||b||x.paused)return;if(y){p=e;return}if(e===f)return;let t=ef(e);if(!d){k(e,cp(t,!1));return}y=e;let n=t=>{if(!(b||y!==e)){if(y=void 0,x.paused)p=void 0;else if(p&&u||k(e,t),p){let e=p;p=void 0,A(e)}}};d.onmessage=e=>n(e.data),d.onerror=e=>{e.preventDefault(),d?.terminate(),d=void 0,b||n(cp(t,!1))},d.postMessage(t)},j=()=>{b=!1;let r;try{r=URL.createObjectURL(new Blob(["(function(){let{sin:e,cos:t,min:n,max:r,hypot:i}=Math,{min:a,max:o,sqrt:s,hypot:c,log2:l}=Math,u=(e,t)=>e.time-t.time||t.i-e.i,d={width:.945,height:.91},{sin:f,cos:p,tanh:m,abs:h}=Math,g=(e,t,n)=>[e*(1-n/7.5),t*(1-n/7.5),n],_=e=>[e.x/(1-e.z/7.5),e.y/(1-e.z/7.5),e.z];function v(e,t,n){let r=e+.23*t,i=t+.145*e+.09-.035*e*t;return g(r,i,3.2*m((n-.36*t-.22*e)/3.2))}function y(e,t,n,r,i){let a=v(t,n,r);e.x=a[0],e.y=a[1],e.z=a[2],e.radius=i*(1-a[2]/7.5)}let b=(e,t)=>[(e[0]-t[0])/2,(e[1]-t[1])/2,(e[2]-t[2])/2];function x(e,t,n,r,i,l,u,d,f,p){let m=l(u,f),h=l(u,p),g=(f+p)*.5,_=b(l(u+d,g),l(u-d,g)),v=b(h,m);e.x=(m[0]+h[0])/2,e.y=(m[1]+h[1])/2,e.z=(m[2]+h[2])/2,e.tile={u:_,v,group:t,row:n,index:r,count:i};let y=c(..._),x=c(...v);e.radius=o(.0025,a(.38,e.end?y*.94:s(y*x)))}function S({marks:e,links:t}){if(t.length!==e.length-1||t.some(e=>e.effect!==`revision`))return;let n=/* @__PURE__ */ new Map,r=new Map(e.map(e=>[e.i,e])),i;for(let t of e){if(t.after>1||t.before>1)return;t.before||(i=t)}if(!i)return;for(let e of t)n.set(e.a,e.b);let a=[i];for(let e of a){let t=n.get(e.i);t!=null&&a.push(r.get(t))}if(a.length===e.length)return a}function C(e,t,n){if(!e.length)return;let r=e.slice(1).map((t,n)=>t.time-e[n].time).filter(e=>e>0).sort((e,t)=>e-t),i=o(1,r[r.length-1>>1]??0),c=o(8,i*7),u=[],f=0,p=0,m=n;for(let t=1;t<=e.length;t++){let n=t===e.length?1/0:e[t].time-e[t-1].time;if(!(n<=c)){for(let e=p,n=0;e<t;n++){let r=Math.floor(2+.63*s(e-p)),i=a(r,t-e);u.push({period:m,size:t-p,at:f++,row:n,count:i,start:e,capacity:r}),e+=i}p=t,m++,t!==e.length&&(f+=a(5,.48+.72*l(n/c)))}}let h=t===0,_=a(1,.23+s(e.length/900)),v=a(1,.33+s(e.length/320));for(let n of u){let r=.8+.18/(1+(e[n.start+n.count-1].time-e[n.start].time)/i),a=(e,n)=>{let i=(1-2*n)*_,a=r*v*e*(1-(h?.62:.49)*i*i);if(h)return g(2.04*i-1.41*a,2.59*i+1.28*a,1.12*a-2.07*i);let s=o(0,i)**2,c=.16+1.46*i+.32*a-.23*s,l=-2.93+.24*i+(.44-.08*i)*a-.25*s,u=-.38-.8*i-.5*a-.43*i*i+.34*a*a+.23*i*a;return g(t*c,t*l,t*u)};for(let t=0;t<n.count;t++){let r=e[n.start+t];r.period=n.period,r.burst=n.size;let i=(2*t+1)/n.capacity-1;x(r,n.period,n.row,t,n.count,a,i,d.width/n.capacity,(n.at+.5*(1-d.height))/f,(n.at+.5*(1+d.height))/f)}}}function w(e,t,n){let r=e.map(e=>e.length**.36),i=r.reduce((e,t)=>e+t,0),a=r.reduce((e,t)=>o(e,t),0),s=e.map(e=>l(1+o(0,e.at(-1).time-e[0].time)/e.length)),c=s.slice().sort((e,t)=>e-t)[s.length>>1]??0,u=r.map((e,t)=>{let n=r.slice(o(0,t-3),t+4);return n.reduce((e,t)=>e+t,0)/n.length}),d=0;for(let[l,f]of e.entries()){let e=r[l]/i,p=d*2+e-1;d+=e;let h=r[l]/a,_=m((s[l]-c)*.5),v=o(0,1-7*e),y=h*(1-v)+u[l]/a*v,b=f.map((e,t)=>t&&e.time&&f[t-1].time?o(0,e.time-f[t-1].time):0),S=b.reduce((e,t)=>e+t,0),C=(e,n)=>{let r=(1-2*n)*(.24+.78*y**1.37)*(1-.56*p*p*v)+(.17-.1*v)*_;if(!t)return g(1.49*e+1.45*r,2.35*r-1.01*e+.28*(1-r*r),-.87*e-1.91*r);let i=-1.49+1.14*e+.41*r+.07*(1-r*r),a=2.88+.32*e-.104*e*e+.58*r+.046*(1-r*r),o=-2.38-.98*r-.19*e;return g(-t*i,-t*a,-t*o)},w=0,T=0;for(let[t,r]of f.entries()){w+=b[t];let i=(t+1)/f.length,a=S?.76*i+.24*w/S:i;r.edition=(t+.5)/f.length,r.end=t===f.length-1,x(r,n+l,t,0,1,C,p,e*.87,T,a),T=a}}}function T(e,t,n){if(!e.length)return;if(e.length===1){n(e[0].marks,e[0].links,t);return}let r=e.map(e=>s(e.links.length+e.marks.length)),i=r.reduce((e,t)=>e+t,0),a=1,o=r[0];for(;a<e.length-1&&o+r[a]*.5<i*.5;)o+=r[a++];let c=t.right-t.left>t.top-t.bottom,l=c?`left`:`bottom`,u=c?`right`:`top`,d=t[l]+(t[u]-t[l])*o/i;T(e.slice(0,a),{...t,[u]:d},n),T(e.slice(a),{...t,[l]:d},n)}function E(e,t,n,r,i){if(!e.length)return;e.sort(u);let d=e.length,m=new Map(e.map(e=>[e.i,[]]));for(let e of t)e.context&&(m.get(e.a)?.push(n[e.b]),m.get(e.b)?.push(n[e.a]));let v=/* @__PURE__ */ new Map;for(let e of m.values())for(let t of e)(t.before||t.after)&&v.set(t.i,_(t));let y=r.filter(e=>e.landmark).map(e=>{let[t,n]=_(e);return{x:t,y:n,r:e.radius/(1-e.z/7.5)}}),b=!r.length&&n.length===d?a(1.78,s(34/d)):a(1,s(50/d)),x=e=>e.domain===`change`||e.state===`open`||e.kind===`task`||e.kind===`intent`,S=new Map(e.map((e,t)=>[e.i,t])),C=e=>(S.get(e.i)+.5)/d-.5,w=e=>{let t=C(e);return[.59/o(1,b)-3.14*t,-4.69*t,-.74+1.49*t]},T=r.length<=90?t.flatMap(e=>{if(e.context||!n[e.a].landmark||!n[e.b].landmark)return[];let t=_(n[e.a]),r=_(n[e.b]);return[.26,.5,.74].map(e=>({x:t[0]*(1-e)+e*r[0],y:t[1]*(1-e)+e*r[1],r:.23}))}):[];function E(e,t,n,r,u=0){let[m,x,w]=t,E=C(e),D=l(1+e.context),O=1/0,k=m,A=x,j=y.length>160||d>220,M=.52+.86*E,N=j?1:r?60:16,P=!j&&r&&T.length?y.concat(T):y;for(let e=0;e<N;e++){let t=M+e*2.39996,i=j?.12+.39*h(E):s(e)*(r?.263:.156)*o(1,b),l=m+i*p(t),u=x+i*f(t),d=o(-2.48,a(2.49,l)),g=a(2.75,o(d>2.02?-2.06:-2.64,u)),_=(r?.32:.67)*i+c(d-l,g-u);if(!j)for(let e of P){let t=c((d-e.x)*.91,g-e.y),i=(r?1.13:.66)*(e.r+n)+.05;_+=o(0,i-t)*(r?4:2.7)}_<O&&(k=d,A=g,O=_)}let F=o(-4.3,a(2.43,w)),[I,L]=g(k,A,F);e.x=I,e.y=L,e.z=F,e.radius=n*(1-F/7.5);let R=S.get(e.i);if(r)e.landmark=!0;else{let t=.48+.23*u+.12*(k-m)-.14*E,n=p(t),r=f(t),a=e.radius*(1.62+.19*D),o=e.radius*.52;e.tile={u:[n*a,r*a,-.56*a],v:[-r*o,n*o,.23*o],group:i+R,row:0,index:0,count:1}}e.context||(e.period=i+R,e.burst=1),y.push({x:k,y:A,r:n}),v.set(e.i,_(e))}function D(e,t=!1){let n=0,r=0,i=0,a=0;for(let o of m.get(e.i)){let e=v.get(o.i);if(!e||t&&o.domain===`session`)continue;let s=o.kind===`exchange`?2:o.domain===`session`?.45:1;n+=e[0]*s,r+=e[1]*s,i+=e[2]*s,a+=s}if(a)return[n/a,r/a,i/a]}for(let t of e)if(x(t)){let e=D(t)??w(t);E(t,[e[0],e[1],e[2]+.91],(t.domain===`change`?.365:.324)*b,!0)}let O=/* @__PURE__ */ new Map,k=/* @__PURE__ */ new Map;for(let t of e)if(t.thread!=null){let e=O.get(t.thread)??[];e.push(t),O.set(t.thread,e)}for(let e of O.values()){let t=0,n=e.map((n,r)=>{let i=e[r-1],s=i?.time&&n.time?o(0,n.time-i.time):0;return r&&(t+=1+a(2.4,l(1+s/1e3)*.48)),t});e.forEach((e,r)=>k.set(e.i,n[r]/o(1,t)-.5))}for(let t of e)if(!x(t)&&t.kind===`exchange`){let e=D(t,!0),n=k.get(t.i)??C(t),[r,i,a]=e??w(t),o=l(1+t.context);E(t,[r+.39*n-.22,i+.25+.21*n,a-(e?.88:.56)+.26*n],(.178+.049*o)*b,!1,n)}for(let t of e)if(!x(t)&&t.kind===`session`){let[e,n,r]=D(t)??w(t);E(t,[e+.08,n+.41,r-1.29],(.224+.042*l(1+t.context))*b,!1)}for(let t of e)if(!v.has(t.i)){let e=D(t),[n,r,i]=e??w(t),a=C(t);E(t,[n+.43*a,r-.14+.26*a,i+(e?.35:0)],(.126+.038*l(1+t.context))*b,!1)}}function D(e,t,n,r){let i=Int32Array.from(e,e=>e.i);function s(e){for(;i[e]!==e;)i[e]=i[i[e]],e=i[e];return e}let c=t.filter(e=>!e.context&&!r.has(e.a)&&!r.has(e.b));for(let e of c)i[s(e.b)]=s(e.a);let l=/* @__PURE__ */ new Map,d=[],f=[];for(let t of e){if(r.has(t.i))continue;if(!t.before&&!t.after){t.context?f.push(t):d.push(t);continue}let e=s(t.i),n=l.get(e);n||l.set(e,n={marks:[],links:[]}),n.marks.push(t)}for(let e of c)l.get(s(e.a)).links.push(e);let p=[],m=[];for(let e of l.values()){let t=S(e);t?p.push(t):(e.marks.sort(u),m.push(e))}p.sort((e,t)=>u(e[0],t[0])),m.sort((e,t)=>u(e.marks[0],t.marks[0])),f.sort(u),d.sort(u);let h=m.flatMap(e=>e.marks).sort(u),g=h.length||f.length,_=a(h[0]?.time??1/0,f[0]?.time??1/0),v=o(h.at(-1)?.time??-1/0,f.at(-1)?.time??-1/0),y=g?(v-_)*.06:0,b=d.find((e,t)=>e.time>=v&&(d[t+2]?.time??1/0)-e.time<10),x=[],D=[];for(let e of d)!g||e.time>v+y||b&&e.time>=b.time?D.push(e):e.time<_-y?x.push(e):f.push(e);T(m,{left:-2.23,right:2.23,bottom:-3.03,top:3.03},n);let O=p.filter(e=>g&&e[0].time<(_+v)/2),k=p.filter(e=>!g||e[0].time>=(_+v)/2);w(O,-1,0),w(k,g?1:d.length?-1:0,O.length),C(x,-1,p.length),C(D,g||p.length?1:0,p.length+x.length),E(f,t,e,h,p.length+d.length)}function O(e){let t=1/0,n=1/0,r=1/0,i=-1/0,s=-1/0,l=-1/0,u=0;for(let c of e)t=a(t,c.x),i=o(i,c.x),n=a(n,c.y),s=o(s,c.y),r=a(r,c.z),l=o(l,c.z),u=o(u,c.radius);let d={x:(t+i)/2,y:(n+s)/2,z:(r+l)/2,radius:.5*c(i-t,s-n,l-r)+1.6*u,maxRadius:u};if(e.length<=22)d.ids=e.map(e=>e.i);else{let a=i-t>o(l-r,s-n)?`x`:s-n>l-r?`y`:`z`;e.sort((e,t)=>e[a]-t[a]);let c=e.length>>1;d.left=O(e.slice(0,c)),d.right=O(e.slice(c))}return d}function k(e,t,n,r,i){if(t.some(e=>e.context||e.kind!==`event`&&e.kind!==`intent`))return;let a=new Set(t.map(e=>e.i)),o=r.filter(e=>a.has(e.a)||a.has(e.b)),s=/* @__PURE__ */ new Map;for(let e of o){if(!a.has(e.a)||!a.has(e.b)||e.why!==`依据观察`||e.effect||e.context||n[e.a].kind!==`event`||n[e.b].kind!==`intent`)return;let t=s.get(e.b)??[];t.push(e.a),s.set(e.b,t)}let c=e.kind===`event`?[e.i]:s.get(e.i);if(!c||!o.length)return;let l=new Map(c.map((e,t)=>[e,t-(c.length-1)/2])),u=/* @__PURE__ */ new Map;for(let e of s.values()){let t=e.filter(e=>l.has(e));if(!t.length)return;let n=t.reduce((e,t)=>e+l.get(t),0)/t.length;for(let t of e)if(!l.has(t)){let e=u.get(t)??{sum:0,uses:0};e.sum+=n,e.uses++,u.set(t,e)}}let d=[...u].sort(([,e],[,t])=>e.sum/e.uses-t.sum/t.uses),f=d.filter(([,e],t)=>e.sum<0||e.sum===0&&t<d.length/2).length,p=(c.length-1)/2;for(let[e,[t]]of d.entries())l.set(t,e-f+(e<f?-p:p+1));if(l.size+s.size!==t.length)return;let m=.71*Math.min(1,4/Math.max(l.size,s.size));function h(e,t,n,r,a){e.x=1.17+m*(t+.22*n),e.y=2.21+m*(n+.29*t),e.z=1.66+m*(r-.18*t),e.radius=m*a,i.add(e.i)}for(let[t,r]of l){let i=n[t],a=u.has(t);h(i,r,a?.01:.1,a?-.32:.04,a?.15:i===e?.225:.177)}let g=[...s].map(([e,t])=>({p:n[e],joint:t.length>1,x:t.reduce((e,t)=>e+l.get(t),0)/t.length})).sort((e,t)=>e.x-t.x);for(let t of[!1,!0]){let n=g.filter(e=>e.joint===t),r=n.map(e=>e.x);for(let e=1;e<r.length;e++)r[e]=Math.max(r[e],r[e-1]+.84);let i=r.reduce((e,t,r)=>e+t-n[r].x,0)/Math.max(1,r.length);for(let[a,{p:o}]of n.entries()){let n=o===e;h(o,r[a]-i,t?-.67:.95,n?.3:t?-.13:-.46,n?.231:t?.175:.158)}}e.inspecting=!0;for(let e of o)e.bend=n[e.b].before===1?-.035:.08}function A(e,t,n,r){let i=e?1.78*t:1.42+t,a=e?2.6*n:2.78+n,o=(e?0:-2.44)-.76*t+r;return[i*(1-o/7.5),a*(1-o/7.5),o]}function j(e,t){let n=e.reduce((e,t)=>e+t.events+t.intents,0),r=0;return e.map(e=>{let i=e.events+e.intents,a=r/n,o=(r+=i)/n,s=a+o-1,[c,l,u]=A(t,s*1.29,.34*s,0),d=(t?1.73:.77)*Math.sqrt(o-a);return{...e,rows:i,x:c,y:l,z:u,radius:d,start:a,end:o,alone:t}})}function M(e,t,n){if(!t.layers?.length)return;let r=[.048,.304,.365],i=[.63,.35,.114];for(let[o,s]of t.layers.entries()){let c=[t.nodes.length+o+1,0,0,40],l=s.joins/Math.max(1,s.intents),u=s.shared/Math.max(1,s.events),d=s.direct-s.intents,f=s.cross/Math.max(1,d),p=n?2:6,m=Math.max(1,Math.ceil((s.end-s.start)*(n?8:20)));function a(t,n,r){e.reserve((m+1)*(p+1),6*m*p);for(let i=0;i<=m;i++){let a=s.start+(s.end-s.start)*(i/m);for(let o=0;o<=p;o++){let s=2*o/p-1,l=e.size,u=r(2*a-1,s);e.put(u,a,s,c,[.37,.15,.9],t,n,[.15,.1,.12],1),i&&o&&e.quad(l-p-2,l-1,l-p-1,l)}}}if(a(r,.6,(e,t)=>A(s.alone,1.29*e+.19*t,.34*e+(.3-.12*e*e)*t,.22*t-.11*t*t)),u&&a(r,.48+.24*u,(e,t)=>A(s.alone,1.03*e+.19*t-.1*u,.43*e+(.24-.11*e*e)*t-.12*u,.54*u-.12*t+.1*e*t)),s.intents>s.joins&&a(i,.47+.21*(1-l),(e,t)=>A(s.alone,.46+.81*e+.17*t,.43+.22*e-.12*e*e+(.25-.08*e*e)*t*Math.sqrt(1-l),-.23-.1*t+.28*e)),s.joins){let e=Math.log2(1+d/s.joins),t=Math.sqrt(l);a(r,.65,(e,n)=>A(s.alone,.94*e+.16*n-.1,.08*e-.39+.17*e*e+(.27-.04*e*e)*n*t,.46-.38*f+.16*n+.5*e)),a(i,.51+.18*l,(n,r)=>A(s.alone,.88*n+.37*r-.24,.13*n-.32+.06*n*n+(.36-.14*n*n)*r*t,.39+.29*e-.17*r-.36*n))}}}function N(e){let t=/* @__PURE__ */ new Map,n=[];for(let r of e.nodes)t.set(r.key,r),n.push([]);for(let t of e.edges)n[t.a].push(t),n[t.b].push(t);return{...e,byKey:t,incident:n}}let{sin:P,cos:F,min:I,max:L,atan2:R,sqrt:ee,hypot:z,PI:te}=Math,ne=e=>e.before+e.after,re=e=>1+Math.log2(1+ne(e))+.24*Math.log2(1+e.context),B=e=>1-e.z/7.5,V=e=>e.x/B(e),H=e=>e.y/B(e);function ie(e,t,n){let r=V(t)-V(e),i=H(t)-H(e),a=z(r,i),o=(V(e)+V(t))*i>(H(e)+H(t))*r?1:-1,s=n.bend??o*(n.context?.08:n.effect===`revision`?.31:.12),c=(e.z+t.z)/2+(n.context?-.22:.21)*I(2.8,a),l=1-c/7.5;return[((V(e)+V(t))/2+i*s)*l,((H(e)+H(t))/2-r*s)*l,c]}function ae(e,t,n,r){let i=t.length,{left:a,right:o,bottom:s,top:c}=r,l=o-a,u=c-s,d=new Map(t.map((e,t)=>[e.i,t])),f=t.map(()=>[]),p=t.map(()=>[]),m=new Int32Array(i),h=new Int32Array(i);for(let e of n){let t=d.get(e.a),n=d.get(e.b);f[t].push(n),f[n].push(t),e.effect!==`counter`&&e.effect!==`revision`&&(p[t].push(n),m[n]++)}let g=t.flatMap((e,t)=>m[t]?[]:[t]),_=0;for(let e of g)for(let t of p[e])h[t]=L(h[t],h[e]+1),--m[t]||(_=L(_,h[t]),g.push(t));let v=t.map(e=>e.domain===`memory`?-1:e.kind===`intent`||e.kind===`goal`?1:e.kind===`decision`||e.kind===`opportunity`?.62:e.kind===`material`||e.kind===`evidence`?-.54:0),b=v;for(let e=0;e<5;e++)b=f.map((e,t)=>{let n=e.reduce((e,t)=>e+b[t],0)/L(1,e.length);return v[t]?v[t]*.7+n*.3:n});let x=L(1,i-1),S=b.reduce((e,t)=>L(e,t),-1),C=b.reduce((e,t)=>I(e,t),1),w=L(2,Math.round(ee(i)*1.31)),T=Array.from({length:w},()=>[]),E=t.map((e,t)=>{let n=t/x;return!_||m[t]||!h[t]?n:.39*n+.61*h[t]/_}),D=t.map((e,t)=>t).sort((e,t)=>E[e]-E[t]||e-t);for(let[e,t]of D.entries())T[Math.floor((e+.5)*w/i)].push(t);for(let[e,n]of T.entries()){n.sort((e,t)=>b[e]-b[t]||e-t);let r=n.length,o=I(l/L(1,r-.35),u/(w-.05)),s=I(.64,1.75/L(1,r-1)),d=-1-s;for(let[f,p]of n.entries()){let n=t[p],m=r===1?0:2*f/(r-1)-1,h=S-C>.1?(2*b[p]-S-C)/(S-C):m,g=I(1-s*(r-1-f),L(d+s,.18*m+.82*h));d=g;let _=.78*e/(w-1)+.22*E[p],v=(n.after-n.before)/(ne(n)+1);y(n,a+l*(.5+g*.413+.064*v),c-u*(.113+.774*_-.034*g*v),1.38*(E[p]-.5)+.59*I(2,Math.log2(1+ne(n))-.9)-.33*g,I(.54,.31+.073*Math.log2(ne(n)+1)+(n.state===`open`?.07:0),o*.45)),n.landmark=i<=64||n.state===`open`||n.state===`revised`||n.state===`restricted`}}if(i>72||l<2.4||u<2.8)return;let O=/* @__PURE__ */ new Set,k=(e,t,n,r,i)=>{e.z=r,e.x=(a+l*t)*B(e),e.y=(s+u*n)*B(e),e.radius=i*B(e),O.add(e)};if(t.every(e=>e.kind===`memory`)){let e=t.filter(e=>e.before>=2&&e.after>0).sort((e,t)=>t.before*t.after-e.before*e.after)[0];if(e){let r=r=>t.filter(t=>t!==e&&n.some(n=>r?n.a===t.i&&n.b===e.i:n.a===e.i&&n.b===t.i)),a=r(!0),o=r(!1);if(a.length>=2&&o.length&&L(a.length,o.length)<=5&&a.length+o.length+1===i&&n.length===i-1){let t=(e,t)=>t===1?0:2*e/(t-1)-1;k(e,.465,.541-.06*((a.length-o.length)/(a.length+o.length)),.82,.488+.032*I(3,a.length)),a.forEach((e,n)=>{let r=t(n,a.length);k(e,.586+r*.275,.789+.054*r-.019*r*r,-.89-.52*r,I(.439,1.42/a.length))}),o.forEach((e,n)=>{let r=t(n,o.length);k(e,.381+.294*r,.285+.036*r-.027*r*r,1.04-.9*r,I(.423,1.3/o.length))});for(let t of n)t.bend=t.b===e.i?-.22:.215;return}}}for(let t of n){if(t.effect!==`counter`)continue;let r=n.find(n=>n.a===t.a&&n.b!==t.b&&n.why===`观察材料`&&e[n.b].state===`normal`);if(!r)continue;let i=e[t.a],a=e[t.b],o=e[r.b];k(i,.279,.494,1.12,.435),k(a,.124,.713,-.08,.39),k(o,.135,.282,2.04,.52);let s=n.find(e=>e.b===i.i&&e.why===`实践产出`),c=s&&n.find(e=>e.b===s.a&&e.why===`依此实践`);s&&k(e[s.a],.446,.599,.55,.285),c&&k(e[c.a],.428,.739,.03,.347);let l=n.find(e=>e.b===a.i&&e.why===`观察材料`&&e.a!==i.i);l&&k(e[l.a],.302,.837,-.97,.32);break}if(!O.size)for(let t of n){if(t.why!==`观察材料`)continue;let r=n.find(e=>e.b===t.b&&e.why===`依据意图`),i=n.find(e=>e.a===t.a&&e.b!==t.b&&e.why===`观察材料`);if(!r||!i||e[i.b].before!==1)continue;k(e[t.a],.302,.837,-.97,.32),k(e[i.b],.124,.713,.08,.39),k(e[t.b],.46,.48,.92,.403),k(e[r.a],.896,.803,-1.31,.356);let a=n.find(e=>e.a===r.a&&e.why===`委托意图`),o=n.find(e=>e.a===r.a&&e.why===`安排复查`);a&&k(e[a.b],.579,.331,.77,.328),o&&k(e[o.b],.867,.515,-.37,.293);break}let A=n.find(e=>e.why===`据决定更新`&&n.some(t=>t.b===e.b&&t.effect===`revision`));if(A&&i>6){k(e[A.a],.841,.377,1.31,.38),k(e[A.b],.679,.229,1.83,.436);let t=n.find(e=>e.b===A.b&&e.effect===`revision`);t&&k(e[t.a],.896,.803,-1.31,.356);let r=n.find(e=>e.b===A.a&&e.why===`作出决定`);r&&k(e[r.a],.768,.504,.53,.325);let i=r&&n.find(e=>e.b===r.a&&e.why===`触发复查`),a=r&&n.find(e=>e.b===r.a&&e.why===`触发思考`);if(i&&a&&i.a!==a.a){let t=(t,n,r,i,a)=>{O.has(e[t])||k(e[t],n,r,i,a)},r=n.find(e=>e.a===a.a&&e.b===i.a&&e.why===`候选事件`);t(i.a,.815,.677,-.64,.303),t(a.a,r?.571:.6,.482,.04,.292);let o=n.find(e=>e.b===a.a&&e.why===`事项反馈`);o&&t(o.a,.447,.352,.89,.31)}}if(O.size){let e=[...O];for(let n of t.filter(e=>!O.has(e)).sort((e,t)=>ne(t)-ne(e))){n.radius*=.79;let t=V(n),r=H(n),i=1/0,l=t,u=r,d=n.radius/B(n);for(let n=0;n<80;n++){let f=Math.sqrt(n)*.214,p=n*2.39996,m=L(a-.1,I(o+.04,t*.83+F(p)*f)),h=L(s+.77,I(c-.87,r*.76+P(p)*f)),g=f*.32;for(let t of e){let e=z(m-V(t),(h-H(t))*1.1);g+=L(0,(O.has(t)?.97:.78)*(d+t.radius/B(t))+.085-e)*5}g<i&&(i=g,l=m,u=h)}n.x=l*B(n),n.y=u*B(n),e.push(n)}}for(let e of n)e.bend=e.effect===`counter`?.045:e.effect===`revision`?-.219:e.why===`审视意图`?-.13:.062}function oe(e,t,n){let r=V(t),i=H(t),a=-1/0;for(let o=0;o<40;o++){let s=o*te/20,c=t.radius/B(t)+.67,l=r+c*F(s),u=i+c*P(s),d=I(2.81-Math.abs(l),3.39-u,u+(l>2.02?2.08:2.92));for(let e of n)d=I(d,z(V(e)-l,H(e)-u)-e.radius/B(e));let f=d+.04*(F(s)*r+P(s)*i);f>a&&(a=f,e.x=l,e.y=u)}e.z=I(2.7,t.z+1.53),e.x*=B(e),e.y*=B(e),e.radius=.39*B(e),e.landmark=!0}function se(e,t=!0){let n=e.keys.map((t,n)=>({key:t,i:n,domain:e.domains[n],state:e.states[n],kind:t.split(`:`,1)[0],time:Date.parse(e.times[n]??``)||0,status:e.status[n],before:0,after:0,context:0,x:0,y:0,z:0,radius:.22,angle:0,emphasis:0}));for(let[t,r]of e.turns??[])n[t].thread=r;let r=new Map(n.map(e=>[e.key,e])),i=[],a=/* @__PURE__ */ new Map;for(let t of e.edges){let e=r.get(t.from),n=r.get(t.to);e&&n&&e!==n&&(t.context?(e.context++,n.context++):(e.after++,n.before++,t.effect===`revision`&&n.domain===`memory`&&n.state===`revised`&&a.set(n,e)),i.push({a:e.i,b:n.i,context:!!t.context,effect:t.effect,why:t.why}))}let o=/* @__PURE__ */ new Set;for(let[e,t]of a)e.after||e.before!==1?a.delete(e):(e.before--,t.after--,o.add(e.i));let s=e.inspecting&&r.get(e.inspecting),c=s&&e.groups.find(e=>e.includes(s.key));if(s&&c&&k(s,c.map(e=>r.get(e)),n,i,o),D(n,i,(e,t,r)=>ae(n,e,t,r),o),a.size){let e=n.filter(e=>!o.has(e.i));for(let[t,n]of a)oe(t,n,e),e.push(t),t.before++,n.after++}let l=n.map(()=>[0,0,0,0]);for(let e of i){let t=n[e.a],r=n[e.b],i=e.context?.14:1,a=R(r.y-t.y,r.x-t.x);for(let t of[e.a,e.b])l[t][0]+=F(2*a)*i,l[t][1]+=P(2*a)*i,l[t][2]+=F(a)*i,l[t][3]+=P(a)*i}for(let e of n){let[t,n,r,i]=l[e.i];e.angle=t||n?R(n,t)*.5:.38+e.z/7.5,F(e.angle)*r+P(e.angle)*i<0&&(e.angle+=te),e.state===`open`&&z(r,i)>.05&&(e.angle=R(i,r)),e.tile&&(e.angle=R(e.tile.u[1],e.tile.u[0])),e.emphasis=re(e)+(e.state===`open`||e.state===`revised`||e.state===`restricted`?2:0)}return{nodes:n,edges:i,fit:7.5,layers:e.ranges?.length?j(e.ranges,n.length===o.size):void 0,tree:t&&n.length?O(n.slice()):void 0}}let{sin:U,cos:W,sqrt:ce,abs:le,max:G,min:K,hypot:ue}=Math,q=e=>G(0,K(1,e)),J=e=>[e.x,e.y,e.z],Y=(e,t,n=1)=>[e[0]+n*t[0],e[1]+n*t[1],e[2]+n*t[2]],X=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],Z=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n],de=e=>X(e,1/(ue(...e)||1)),et=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],tt=e=>de([-e[1],e[0]||+!e[1],0]),nt=(e,t)=>de([e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]),rt={session:[.22,.3,.47],activity:[.065,.226,.32],intent:[.63,.355,.092],memory:[.018,.316,.297],change:[.412,.225,.427]};function Q(e){return e.state===`invalid`||e.state===`replaced`?[.61,.211,.12]:e.state===`restricted`?[.8,.214,.104]:e.state===`revised`?[.028,.356,.26]:e.edition===void 0?rt[e.domain]:Z([.33,.24,.16],rt[e.domain],e.edition)}var it=class{vertices;indices;size=0;used=0;sections=[];constructor(e){this.vertices=new Float32Array(e*20),this.indices=new Uint32Array(5*e)}reserve(e,t){if(this.sections.push(this.size,this.used),(this.size+e)*20>this.vertices.length){let t=new Float32Array(G(this.vertices.length*2,(this.size+e)*20));t.set(this.vertices),this.vertices=t}if(this.used+t>this.indices.length){let e=new Uint32Array(G(this.indices.length*2,this.used+t));e.set(this.indices),this.indices=e}}put(e,t,n,r,i,a,o,s,c){let l=this.size++*20,u=this.vertices;u[l]=e[0],u[l+1]=e[1],u[l+2]=e[2],u[l+3]=t,u[l+4]=n,u[l+5]=r[0],u[l+6]=r[1],u[l+7]=r[2],u[l+8]=r[3],u[l+9]=i[0],u[l+10]=i[1],u[l+11]=i[2],u[l+12]=a[0],u[l+13]=a[1],u[l+14]=a[2],u[l+15]=o,u[l+16]=s[0],u[l+17]=s[1],u[l+18]=s[2],u[l+19]=c}quad(e,t,n,r){let i=this.indices,a=this.used;i[a]=e,i[a+1]=t,i[a+2]=n,i[a+3]=n,i[a+4]=t,i[a+5]=r,this.used+=6}finish(e){let t=this.vertices.subarray(0,this.size*20),n=this.indices.subarray(0,this.used),r=[],i=[],a=0;for(let n=0;n<this.sections.length;n+=2){let o=this.sections[n+1];if(o>=e)break;let s=this.sections[n]*20+5,c=t[s],l=t[s+1],u=t[s+2],d=r.length;d&&r[d-3]===c&&r[d-2]===l&&r[d-1]===u||r.push(o,c,l,u);let f=this.sections[n+3]??this.used,p=this.sections[n+2]??this.size;if(e<24e3||p-a<192&&f!==e)continue;let m=1/0,h=1/0,g=1/0,_=-1/0,v=-1/0,y=-1/0;for(let e=a*20;e<p*20;e+=20){let n=t[e+8],r=n===21||n===22||n===24||n===30||n===31,i=r?le(t[e+16]):0,a=r?le(t[e+17]):0,o=r?le(t[e+18]):0,s=t[e],c=t[e+1],l=t[e+2];m=K(m,s-i),_=G(_,s+i),h=K(h,c-a),v=G(v,c+a),g=K(g,l-o),y=G(y,l+o)}i.push(f,(m+_)/2,(h+v)/2,(g+y)/2,(_-m)/2,(v-h)/2,(y-g)/2),a=p}return{vertices:t,indices:n,fullCount:e,runs:new Uint32Array(r),boxes:new Float64Array(i)}}};function $(e,t,n,r,i,a,o,s=0,c=1,l=-1,u=1,d=!0){for(let f=0;f<(d?2:1);f++){let d=o+1;e.reserve(d*(a+1),a*o*6);let p=f===1;for(let f=0;f<=a;f++){let m=s+(c-s)*f/a,h=X(Y(n(m,u,p),n(m,l,p),-1),1/(u-l)),g=r(m);for(let r=0;r<=o;r++){let a=l+(u-l)*r/o,s=e.size,c=n(m,a,p),_=Y(n(m+.002,a,p),c,-1),v=nt(_,h),y=typeof i==`number`?i:i(m,a);e.put(c,m,a,t,v,g,y*(p?.62:1),h,p?-1:1),f&&r&&e.quad(s-d-1,s-1,s-d,s)}}}}let at=e=>[e.x/(1-e.z/7.5),e.y/(1-e.z/7.5),0],ot=e=>e.effect===`withdrawn`||e.effect===`rejected`,st=e=>e.effect===`counter`||e.effect===`limited`||e.effect===`conflict`,ct=e=>e.why===`审视意图`||e.why===`安排复查`||e.why===`依据意图`;function lt(e,t,n,r,i,a){let o=J(t),s=t.radius,c=!!t.tile,l=t.state,u=t.kind===`exchange`,d=t.kind===`session`,f=n.incident[t.i],p=f.filter(e=>!e.context),m=p.filter(e=>e.b===t.i&&e.effect!==`revision`),h=K(2,m.length),g=K(3,t.after),_=t.domain===`change`?17:l===`open`?11:l===`closed`?12:l===`invalid`?13:l===`restricted`?14:l===`replaced`?15:l===`revised`?16:d||u?19:c?23:h>1?18:10,v=[t.i+1,0,0,_],y=Q(t),b=f.filter(e=>e.context&&e.a===t.i).length,x=Math.log2(1+b),S=m.length>1&&m.every(e=>e.why===`依据观察`),C=d?1.5+.24*x:u?1.46+.28*x:c?1.19:1.15+.19*h+.105*g+(S?.45:t.domain===`memory`&&!t.after?.14:l===`open`?.18:0),w=d?.54+.07*x:u?.43+.055*x:c?.36:.76+.115*h+.08*K(2,g)+(t.kind===`change`||l===`open`?.22:0),T=s*C,E=s*w,D=.29+(c?.1:.19)*U(2*t.angle)-(S?.13:0),O=[W(D),U(D),-.23+.19*U(t.angle)],k=[.28+.19*W(t.angle),1,.3-.36*W(t.angle)],A=at(t),j=p.filter(e=>ot(e)||e.b===t.i&&st(e)).map(e=>{let r=n.nodes[e.a===t.i?e.b:e.a],i=de(Y(at(r),A,-1));return{a:et(i,O),x:et(i,k),depth:ot(e)?.78:.45}}),M=W(t.angle-D)<0?-1:1,N=(e,t,n)=>{let r=2*e-1,i=0;for(let e of j)i=G(i,q((e.a*r+e.x*t-.26)*1.45)*e.depth);let a=l===`open`?G(0,r*M)*q(1.45-2.66*le(t))*.96:0,c=(r-M*a)*(1-.52*i)+(.14+.07*g)*t+.11*r*t,d=t*(1-.76*i-.1*r*r)+(u?.16*le(r):.07*r),f=Y(Y(o,O,T*c),k,E*d);return f[2]+=s*(n?-.64+.22*r-.22*t:.24-.21*t*t+.12*r*t-.12*r*r-.37*i),f},P=h>1&&m.some(e=>e.why===`依据`||e.why===`原有依据`),F=d?a?.48:.27:u?(a?.39:.16)+.03*K(3,x):c?a?.43:.21:t.domain===`change`?.79:l===`restricted`?.95:l===`invalid`?.65:P?.66:h>1?.95:t.after&&t.before?.86:.81,I=c||i?2:6,L=c?2:i?4:6;if(t.kind===`change`&&t.status&&t.status!==`checkpoint-failed`){let n=t.status===`applied`,r=t.status===`verified`,a=t.status===`rolled-back`,o=n?0:r?.29:.42,c=n?0:r?.18:a?-.54:.48;$(e,v,N,()=>y,a?.36:F,I,3,0,1,-1,.06,!i),$(e,v,(e,t,r)=>{let i=Y(N(e,t,r),O,T*c);return i[2]-=s*(n?.08:.54),i},()=>y,a?F:.54,I,2,0,1,.06+o,1,!i)}else $(e,v,N,()=>y,F,I,L,0,1,-1,1,!i&&(!c||d));if(!p.length)return;let R=[W(t.angle),U(t.angle),0],ee=tt(R),z=p.map(e=>{let r=n.nodes[t.i===e.a?e.b:e.a],i=de(Y(at(r),A,-1)),a=e.effect===`revision`?.42:ct(e)?.69:1;return{e,side:+(et(R,i)>=0),offset:et(ee,i),share:a}});for(let e of[0,1]){let n=z.filter(t=>t.side===e).sort((e,t)=>e.offset-t.offset),i=n.reduce((e,t)=>e+t.share,0),a=0;for(let{e:o,share:c}of n){let l=t.i===o.a,u=(e?1:-1)*(l?1:-1),d=r.get(o)??{},f=2*a/i-1,p=2*(a+c)/i-1;a+=c;let m=!l&&n.length>1,h=K(1.38,.66+.22*(n.length-1)+(m?.29:0));d[l?`source`:`target`]={edge:(t,n,r=0)=>{let i=(f+p+u*t*(p-f)*(m?.82:1))*.5,a=ot(o)?.37:l?.34:st(o)?.46:m?.08:.26,c=m?(.24*t+.12*t*t)*q(1-r):0,d=(e?1:-1)*(a+r+c+.19*i-.09*i*i),_=R[0]*d+ee[0]*h*i,v=((R[1]*d+ee[1]*h*i)*O[0]-_*O[1])/(w*(O[0]-O[1]*k[0])),y=((_-w*k[0]*v)/(C*O[0])-(.14+.07*g)*v)/(1+.11*v),b=N(.5+.5*G(-.88,K(.88,y)),G(-.86,K(.86,v)),n);return b[2]+=s*(n?-.05:.055),b}},r.set(o,d)}}}function ut(e,t,n,r,i,a){let o=r.nodes[t.a],s=r.nodes[t.b],c=J(o),l=J(s),u=ie(o,s,t),d=Y(at(s),at(o),-1),f=ue(...d),p=t.context?1:ot(t)?2:st(t)?3:t.effect===`revision`?4:t.effect===`pending`?5:0,m=[t.a+1,t.b+1,n,p],h=Q(o),g=Q(s);if(t.context){for(let t of[!1,!0]){let n=t?s:o,r=J(n),i=n.kind===`change`?.29+.19*U(2*n.angle):n.angle,a=[W(i),U(i),-.29],c=tt(a),l=n.kind===`change`?-1:et(d,c)*(t?-1:1)>0?1:-1;$(e,m,(e,i)=>{let o=t?1-e:e,s=Y(Y(r,a,n.radius*(i*(.87-1.4*o)+.8*o)),c,n.radius*l*(.29+o));return s[2]-=n.radius*(.33+o),s},()=>t?h:g,.22,1,2,t?.76:0,t?1:.24,-1,1,!1)}return}let _=tt(d),v=ce(o.radius*s.radius),y=t.why===`依据观察`,b=t.why===`依据`||t.why===`原有依据`,x=t.why===`观察材料`||t.why===`实践产出`,S=ct(t)||t.why===`委托意图`,C=f/(o.radius/(1-o.z/7.5)+s.radius/(1-s.z/7.5)),w=q((C-1.2)/2.1),T=K(ue(...Y(l,c,-1))*.45,v*(p===3?1.07:x?.84:y?.48:b?.54:S||p===4?.49:.65)*(1-.42*w)),E=X(_,T),D=.32*U(o.angle+s.angle),O=Z(Z(c,l,.5),[...u],.5),k=(e,t,n)=>{let r=1-e,a=4*e*r,u=(e,r)=>r?.edge(t,n)??Y(e,E,t*.33),d=u(c,i?.source),f=u(l,i?.target),m=Z(d,f,e),h=Y(m,Y(Y(O,E,t),Z(d,f,.5),-1),a),g=a*(1-a)*4*t*(e>.5&&s.before>1?.17:o.after>1?.04:.09),_=t*(.16+.23*(e-.5)+.12*t)*T*a;if(h[0]+=g*E[0],h[1]+=g*E[1],h[0]+=_,h[1]+=_*.49,h[2]+=a*T*((n?-.71:.26)+t*(D+.39)-.3*t*t-w*(p===4?2.1:1.04)),e>.61&&i?.target){let r=q((e-.61)/.28);return Z(h,i.target.edge(t,n,(1-e)*3.2),r*r*(3-2*r))}return h},A=p===0&&s.state===`invalid`&&o.state===`normal`,j=p===0&&s.before>1&&(b||y),M=e=>j?Z(h,X(h,.73),q((e-.65)*5)):Z(h,g,q((e-.28)*2.31)*(A?.13:p===0&&s.before>1?.6+.26*q((e-.86)*7):1)),N=a?4:8,P=a?2:4,F=p===2||p===5,I=p===3?.33:p===5?.38:.32,L=p===3?.8:p===5?.61:.81;if(!a||F&&!t.sites){let e=2/N;t.sites=(F?[I*(1-e),I,L+(1-L)*e]:[.25,.5,.75]).map((e,t)=>k(e,p===3&&t!==1?-.5:0,!1))}let R=p===4?.71:p===3?.96:S?.64:x?.95:y&&s.before===1?.67:.82,ee=p===4?.6+.34*w:S?.34+.54*w:x?.12+.39*w:y||b?.34+.42*w:.23+.53*w,z=(e,t)=>{let n=4*e*(1-e),r=j?.24*q((e-.62)*4)*(1-.27*t):0;return(R+r)*(1-ee*n*n)*(1+.16*(e-.5)*t)};if(!F&&p!==3){$(e,m,k,M,z,N,P,0,1,-1,1,!a);return}p===3&&$(e,m,k,M,z,N,P/2,0,1,-1,0,!a);let te=p===3?0:-1;for(let t of[!1,!0]){let n=t?L:0,r=t?1:I;$(e,m,(e,n,r)=>k(e+(t?1-e:e)*(.17*n-.07*n*n),n,r),M,z,N/2,F?2:P/2,n,r,te,1,!a)}}function dt(e,t,n,r,i,a){let o=e.size,s=Y(r.point,n.point,-1);e.reserve(8,36);for(let[o,c]of[n,r].entries()){let{point:n,side:r}=c,l=c.up??nt(s,r),u=l[2]<0?X(l,-1):l,d=ue(...r),f=a?K(d,ue(...s))*.62:d*.57,p=de(r);for(let l=0;l<4;l++){let d=l===0?-1:l===2?1:l===1?-.17:.12,m=l===1?.86:l===3?-.67:l===2?.02:-.16,h=a?0:.86-.1428/1.17,g=Y(Y(n,r,d),u,f*(m-h));if(a){let e=(o?1:-1)*.15*(1-m)+.1*d;g[0]-=e*s[0],g[1]-=e*s[1],g[2]-=e*s[2]}let _=l===3?X(u,-1):de(Y(u,p,l===1?.18:d*1.8));e.put(g,o,d,t,_,i,l===3?.58:l===1?1:.79,r,(l===3?-1:1)*(c.pressure??1))}}for(let t=0;t<4;t++){let n=(t+1)%4;e.quad(o+t,o+t+4,o+n,o+n+4)}e.quad(o,o+1,o+3,o+2),e.quad(o+4,o+5,o+7,o+6)}function en(e){let{index:t,count:n}=e.tile,r=1-le((2*t+1)/n-1);return(.74+.48*n/(n+8))*(.58+.53*ce(r))}function tn(e,t,n,r){let{u:i,v:a}=t.tile,o=J(t);if(t.edition!==void 0){let s=X(i,.69);dt(e,[t.i+1,n?.previous??0,n?.id??0,t.end?22:21],n??{point:Y(o,a,-1),side:s},r??{point:Y(o,a),side:s},Q(t),!1);return}let s=X(a,.73),c=en(t);dt(e,[t.i+1,0,0,24],{point:Y(o,i,-.96),side:s,pressure:c},{point:Y(o,i,.96),side:s,pressure:c},Q(t),!0)}function nn(e,t,n,r){t.sort((e,t)=>e.tile.row-t.tile.row||e.tile.index-t.tile.index);let i=t[0].edition!==void 0,a=i?G(1,Math.ceil(t.length/7)):24;for(let o=0;o<t.length;){let s=o,c=t[o];for(;s+1<t.length&&s-o+1<a;){let e=t[s],a=t[s+1];if(i){if(!n.has(a.i)||n.get(a.i)!==r.get(e.i))break}else if(e.tile.row!==a.tile.row||a.tile.index!==e.tile.index+1||e.domain!==a.domain||e.state!==a.state)break;s++}let l=t[s];o=s+1;let u=c.tile,d=l.tile,f=i?n.get(c.i)??{point:Y(J(c),u.v,-1),side:X(u.u,.69)}:{point:Y(J(c),u.u,-1),side:X(u.v,.73),pressure:en(c)},p=i?r.get(l.i)??{point:Y(J(l),d.v),side:X(d.u,.69)}:{point:Y(J(l),d.u),side:X(d.v,.73),pressure:en(l)};dt(e,[c.i+1,l.i+1,0,i?31:30],f,p,Z(Q(c),Q(l),.5),!1)}}function rn(e){let{nodes:t,edges:n}=e,r=new it(G(2048,t.length*10)),i=/* @__PURE__ */ new Map,a=/* @__PURE__ */ new Map,o=/* @__PURE__ */ new Map,s=[];for(let[e,r]of n.entries()){let n=t[r.a],o=t[r.b],c=n.tile,l=o.tile;if(!c||!l||n.edition===void 0||o.edition===void 0||c.group!==l.group||l.row!==c.row+1||r.context||r.effect!==`revision`||a.has(r.a)||i.has(r.b)){s.push(e);continue}let u=Z(Y(J(n),c.v),Y(J(o),l.v,-1),.5),d=X(Z(c.u,l.u,.5),.69),f={point:u,side:d,up:nt(Y(c.v,l.v),d),previous:r.a+1,id:e+1};i.set(r.b,f),a.set(r.a,f)}let c=s.length>400||t.filter(e=>!e.tile).length>400,l=!e.layers?.length&&n.length>0&&n.every(e=>e.context);function u(u){let d=/* @__PURE__ */ new Map;for(let n of t)if(u&&n.tile&&(n.edition!==void 0||n.burst&&n.burst>=32)){let e=d.get(n.tile.group);e||d.set(n.tile.group,e=[]),e.push(n)}else if(n.tile&&(n.burst&&n.burst>1||n.edition!=null))tn(r,n,i.get(n.i),a.get(n.i));else if(c){let e=[W(n.angle),U(n.angle),0],t=X(tt(e),n.radius*.55);dt(r,[n.i+1,0,0,10],{point:Y(J(n),e,-n.radius),side:t},{point:Y(J(n),e,n.radius),side:t},Q(n),!0)}else lt(r,n,e,o,u,l);for(let e of d.values())nn(r,e,i,a);for(let t of s)ut(r,n[t],t+1,e,o.get(n[t]),c||u);e.layers?.length&&M(r,e,u)}u(!1);let d=r.used;return!c&&d>1800&&u(!0),r.finish(d)}self.onmessage=({data:e})=>{let t=se(e,!1),n=rn(N(t));self.postMessage({...t,mesh:n},{transfer:[n.vertices.buffer,n.indices.buffer,n.runs.buffer,n.boxes.buffer]})}})();"],{type:`text/javascript`})),d=new Worker(r,{name:`jingshen-spatial`})}catch{d=void 0}finally{r&&URL.revokeObjectURL(r)}d&&!x.paused&&A(t().map);try{l=n_(e)}catch{l=void 0}n(!l),x.pause(!l||!!t().paused),l?(w(),y||A(t().map)):(d?.terminate(),d=void 0,y=p=void 0)},M=()=>{S.stop(),b=!0,s=void 0,E&&(E=void 0,t().compared?.()),d?.terminate(),d=void 0,l?.dispose(),l=void 0,y=void 0,f=p=u=void 0},N=e=>{e.preventDefault(),x.pause(!0),M(),n(!0)};e.addEventListener(`webglcontextlost`,N),e.addEventListener(`webglcontextrestored`,j);let P=new ResizeObserver(w);return P.observe(r),j(),{camera:x,visit(e){if(e===2&&u?.layers?.length&&!s){t().onRegion?.(u.layers[u.layers.length>>1].key);return}let n=c[e]?.anchor;n&&!s&&x.fly([n.x,n.y,n.z],om(m,n),!1,!1,!0)},refresh(){let{map:e,focus:n,reset:i,paused:a}=t();s&&(i!==_||n!==h)&&O(),D();let o=x.paused;x.pause(!l||!!a),x.paused||(o&&w(),v=Array.from(r.querySelectorAll(`.sp-caption`)),e!==f&&e!==y?A(e):u&&e===f&&S.received(u,e),(h!==n||i!==_)&&T(),x.update())},destroy(){let n=t().location?.activity;n&&n.selected===h&&(x.free||h)&&(n.pose=x.pose(),g&&o_.set(n.pose,g)),e.removeEventListener(`webglcontextlost`,N),e.removeEventListener(`webglcontextrestored`,j),a.onclick=null,o.onclick=null,P.disconnect(),x.dispose(),M(),S.dispose()}}}function n1(e){let t=(0,y.useRef)(e),n=(0,y.useRef)(null),r=(0,y.useRef)(void 0),[a,o]=(0,y.useState)(typeof WebGL2RenderingContext>`u`||typeof ResizeObserver>`u`),{map:s,focus:c,center:l,choose:u,source:d,name:f}=e;(0,y.useLayoutEffect)(()=>{if(typeof WebGL2RenderingContext>`u`||typeof ResizeObserver>`u`)return;let e=r.current=t1(n.current,()=>t.current,o);return()=>{e.destroy(),r.current=void 0}},[]),(0,y.useLayoutEffect)(()=>{t.current=e}),(0,y.useLayoutEffect)(()=>{r.current?.refresh()},[s,c,l,f,e.reset,e.ready,e.paused,e.scope,e.unlabelled,a]);let p=(0,y.useMemo)(()=>[...s.inputs.values()].reduce((e,t)=>e+t.length,0),[s]),m=(0,y.useMemo)(()=>d_(e),[s,c,l]),h=(0,y.useMemo)(()=>u_(e),[s,c,l]);return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-space`,"data-links":p,children:[/* @__PURE__ */ (0,i.jsx)(`canvas`,{ref:n,hidden:a,tabIndex:0,role:`application`,"aria-label":`三维记录。拖动旋转，双指或按住 Shift 平移，捏合或滚轮缩放。可用方向键和加减键，按 Home 回全景。`}),a?/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-alternate`,children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:`三维视图不可用，可从历史和依据继续查阅。`}),h.map(e=>/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-vertex`,onClick:()=>e===l?d():u(e),children:f(e)},e.key))]}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[h.map(t=>{let n=t.status===`依据失效`?`失效`:t.status===`superseded`?`已修订`:t.status===`适用范围受限`?`受限`:void 0,r=l_(t,e),a=c_(r),o=m.get(t.key);return/* @__PURE__ */ (0,i.jsxs)(`button`,{"data-state":n?`past`:t.corrected?`revised`:void 0,"data-key":t.key,"data-kind":t.kind,"data-width":a,style:{width:a},className:`sp-caption`,"data-priority":t===l||void 0,"aria-label":(t.key===c?`查看依据`:`聚焦`)+`，`+(t.kind===`event`&&t.task?f(t):t.title),onClick:()=>t.key===c?d():u(t),children:[/* @__PURE__ */ (0,i.jsx)(`span`,{children:r}),o?.value&&/* @__PURE__ */ (0,i.jsx)(`em`,{children:o.role===`decision`?o.value:/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`small`,{children:t.short}),o.value]})})]},t.key)}),[0,1].map(e=>/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-caption`,"data-local":``,hidden:!0,onClick:e=>{let t=s.byKey.get(e.currentTarget.dataset.key);t&&u(t)},children:/* @__PURE__ */ (0,i.jsx)(`span`,{})},e)),[0,1,2].map(e=>/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-caption`,"data-inset":e,hidden:!0,onClick:t=>{let n=t.currentTarget.dataset.key;if(!n){r.current?.visit(e);return}let i=s.byKey.get(n);i&&u(i)},children:/* @__PURE__ */ (0,i.jsx)(`span`,{})},`use`+e)),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-zoom`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{"aria-label":`放大`,onClick:()=>r.current?.camera.zoom(.69),children:`＋`}),/* @__PURE__ */ (0,i.jsx)(`button`,{"aria-label":`缩小`,onClick:()=>r.current?.camera.zoom(1/.69),children:`−`})]})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-study`,hidden:!0,children:[/* @__PURE__ */ (0,i.jsx)(`output`,{"aria-live":`polite`}),/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-hold`,children:`暂停`}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-advance`,children:`下一步`}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-locate`,children:`定位`}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-finish`,"aria-label":`结束研读`,children:`×`})]})]}),[0,1,2,3].map(e=>/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-pin`,hidden:!0},`pin`+e)),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-compare`,hidden:a,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-read`,hidden:!0,children:`看作用`}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-fresh`,hidden:!0,children:`看变化`}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-recall`,hidden:!0}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-forget`,hidden:!0,"aria-label":`清除留存的对照`,children:`×`}),/* @__PURE__ */ (0,i.jsx)(`span`,{children:`对照中 · 点原件回到现在`})]})]})}let r1={session:`会话`,live:`请求`,goal:`目标`,step:`下一步`,tool:`工具`,task:`事项`,intent:`意图`,file:`交付`,memory:`记忆`,change:`自身改动`,receipt:`加载`,orientation:`理解`,reflection:`反思`,log:`运行记录`,exchange:`对话`,frame:`理解版本`,evidence:`证据`,claim:`判断`,check:`检验`,result:`结果`,material:`实测材料`,run:`实践`,event:`观察`,opportunity:`思考机会`,decision:`决定`,revisit:`复查`},i1={stored:`已保存`,pending:`待处理`,fired:`已触发`,stale:`已失效`,settled:`已处理`,expired:`已过期`,started:`已开始`,halted:`已中止`,finished:`已结束`,unavailable:`不可用`,act:`行动`,defer:`推迟`,inquire:`询问`,learn:`学习`,refrain:`不行动`,retry:`待重试`,dispatching:`正在转交`,awaiting_decision:`待判断`,planning:`正在规划`,working:`正在执行`,reviewing:`正在复核`,recovering:`正在恢复`,waiting:`等待条件`,paused:`已暂停`,choice:`等待决定`,blocked:`遇到阻碍`,done:`已完成`,stopped:`已停止`,limit:`达到上限`,failed:`失败`,open:`待推进`,cancelled:`已取消`,completed:`已完成`,progress:`推进中`,ready:`已交付`,running:`进行中`,dropped:`已结束`,active:`已保留`,proposed:`待接纳`,rejected:`未接纳`,accepted:`已确认`,superseded:`已修订`,"runtime-loaded":`已加载`,"restart-required":`待重启`,applied:`文件已应用`,verified:`已验证`,"rolled-back":`已回退`,requested:`等待加载`,restarting:`正在重启`,booting:`正在启动`,candidate:`候选`,"checkpoint-failed":`备份失败`,verifying:`验证中`,"verification-failed":`验证失败`,applying:`应用中`,"apply-failed":`应用失败`,"rolling-back":`回退中`,"rollback-conflict":`回退冲突`,"rollback-failed":`回退失败`},a1=e=>e&&(Object.hasOwn(i1,e)?i1[e]:e),o1=new Intl.DateTimeFormat(`zh-CN`,{year:`numeric`,month:`numeric`,day:`numeric`,hour:`2-digit`,minute:`2-digit`,hour12:!1}),s1=e=>Number.isFinite(Date.parse(e))?o1.format(new Date(e)):`时间未记录`;function c1(e){if(e.kind!==`event`||!e.task||!e.title.trimStart().startsWith(`{`))return e.title;try{let t=JSON.parse(e.title);if(typeof t.result==`string`&&t.result.trim())return t.result}catch{}return`事项反馈`}let l1=e=>e.short||c1(e);function u1({items:e,choose:t,tag:n}){let[r,a]=(0,y.useState)(30);return/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[e.slice(0,r).map(e=>/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`sp-jump`,"data-kind":e.kind,onClick:()=>t(e),children:[/* @__PURE__ */ (0,i.jsx)(`small`,{children:n?.(e)??r1[e.kind]}),/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[e.short&&e.short+` · `,c1(e),e.at&&/* @__PURE__ */ (0,i.jsx)(`time`,{children:s1(e.at)})]}),/* @__PURE__ */ (0,i.jsx)(`span`,{"aria-hidden":`true`,children:`›`})]},e.key)),r<e.length&&/* @__PURE__ */ (0,i.jsxs)(`button`,{onClick:()=>a(r+30),children:[`继续查看 · 余 `,e.length-r,` 条`]})]})}function d1({items:e,choose:t,index:n,state:r,atlas:a,expired:o}){let[s,c]=(0,y.useState)(n.matches),[l,u]=(0,y.useState)(``),d=ic(r,a,o,l.trim(),s),f=(0,y.useMemo)(()=>{let t=l.trim().toLowerCase(),n=t?e.filter(e=>[e.title,e.detail,e.short,e.at,e.meta,e.text,e.id,e.key,e.step,e.search,e.status&&a1(e.status),r1[e.kind],e.kind===`task`?`事情`:e.kind===`log`?`活动`:e.kind===`exchange`?`会话`:void 0,...(e.refs??[]).map(e=>e.why)].some(e=>e?.toLowerCase().includes(t))):s?e.filter(e=>s.includes(e.key)):e;if(!d.items.length)return n;let r=new Set(n.map(e=>e.key)),i=d.items.filter(e=>!r.has(e.key));return t?[...i,...n]:[...n.slice(0,12),...i,...n.slice(12)]},[e,l,s,d.items]);return(0,y.useLayoutEffect)(()=>{if(s)return;let e=l.trim()?f.slice(0,30).map(e=>e.key):void 0;n.matches=e?.length?e:void 0},[n,l,f,s]),/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:`search`,placeholder:`搜内容、类别或日期`,"aria-label":`搜索历史`,value:l,onChange:e=>{c(void 0),d.reset(),u(e.target.value)}}),s&&/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`刚才定位的记录　`,/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>c(void 0),children:`显示全部`})]}),/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,role:`status`,children:[r.largeHistory?`当前结果 · `:``,f.length,` 条 · 仅含宿主留存的记录。不会还原已遗忘的内容和未记录的过程。持续委托只保留当前状态及已写入的日志。`]}),d.waiting&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:`正在核对完整档案…`}),d.failed&&/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:d.retry,children:`归并记录未读到，点此重试`}),!d.waiting&&!d.failed&&!f.length&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:`在已读历史中没有找到记录。`}),/* @__PURE__ */ (0,i.jsx)(u1,{items:f,choose:t},l),d.more&&/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:d.more,children:`下一页归并记录`})]})}function e0({state:e,map:t,point:n,choose:r,open:a,follow:o,busy:s}){let c=n.kind===`goal`?e.pursuit:void 0,l=ds(n),u=[...t.inputs.get(n.key)??[],...t.outputs.get(n.key)??[]].filter(e=>e.context),d=new Map(u.map(e=>[e.from===n.key?e.to:e.from,oc(e,e.to===n.key)]));return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-evidence`,children:[/* @__PURE__ */ (0,i.jsxs)(`small`,{children:[r1[n.kind],`　`,a1(n.status),`　`,n.at&&/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:n.at,children:s1(n.at)})]}),/* @__PURE__ */ (0,i.jsx)(`h3`,{className:`spirit-prose`,children:c1(n)}),c1(n)!==n.title&&/* @__PURE__ */ (0,i.jsxs)(`details`,{className:`sp-archive`,children:[/* @__PURE__ */ (0,i.jsx)(`summary`,{children:`查看原始回执`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:n.title})]}),n.step&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[n.kind===`intent`&&/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`等待你的决定 · `}),c&&`下一步 · `,n.step]}),n.detail&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:n.detail}),n.meta&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:n.meta}),c&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`已用 `,c.steps,` / `,c.limit,` 步　工具 `,c.toolCalls,c.toolLimit!==void 0&&` / `+c.toolLimit,` 次`,c.readOnly?`　仅限只读`:c.localOnly?`　仅限本地工具`:``,c.followups>0&&`　追加核查 `+c.followups+` 次`]}),/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`期限 `,s1(c.expiresAt),c.until&&`　复查 `+s1(c.until)]}),c.criteria.map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`验收 `,t+1,`　`,e]},t)),c.observed.map(e=>/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`#`,e.throughSeq,`　`,e.name,` · `,e.status===`error`?`失败`:`已返回`]},e.throughSeq))]}),n.origin&&Number.isSafeInteger(n.origin.startSeq)&&n.origin.startSeq>=0&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[n.origin.sessionId===e.mainId?`主会话`:e.sessions?.find(e=>e.id===n.origin?.sessionId)?.title??`来源会话`,` · 回合起点 #`,n.origin.startSeq,n.origin.throughSeq!==void 0&&`　记录位置 #`+n.origin.throughSeq]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[n.session&&e.sessions?.some(e=>e.id===n.session)&&/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>o({kind:`session`,id:n.session}),children:`查看会话资料`}),n.kind===`memory`&&/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>o({kind:`memory`,id:n.id}),children:`查看记忆依据`}),n.task&&e.tasks.some(e=>e.id===n.task)&&/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>o({kind:`task`,id:n.task}),children:`查看事情`}),n.change&&e.changes?.some(e=>e.id===n.change)&&/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>o({kind:`change`,id:n.change}),children:`查看加载回执`}),n.origin&&n.session!==n.origin.sessionId&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:s,onClick:()=>a(n.origin.sessionId),children:`查看来源会话 ↗`}),n.kind===`intent`&&n.step?/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:s,onClick:()=>a(n.session??e.mainId),children:`进入相关会话 ↗`}):n.session&&/* @__PURE__ */ (0,i.jsxs)(`button`,{disabled:s,onClick:()=>a(n.session),children:[n.session===e.mainId?`回到主会话`:`查看会话`,` ↗`]})]}),n.kind===`goal`&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`委托只保留当前状态。过去的进度可在历史中查看留存的运行记录。`}),n.text&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:n.text}),!!n.missing&&/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`有 `,n.missing,` 处引用未能核对，未画出对应关系。`]}),[`inputs`,`outputs`].map(e=>{let a=e===`inputs`,o=new Map((t[e].get(n.key)??[]).filter(e=>!e.context).map(e=>[a?e.from:e.to,oc(e,a)]));return!!o.size&&/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsxs)(`h4`,{children:[a?`来自哪里`:`后来用于哪里`,` · `,o.size]}),/* @__PURE__ */ (0,i.jsx)(u1,{items:[...o.keys()].map(e=>t.byKey.get(e)),tag:e=>o.get(e.key),choose:r})]},e)}),t.degrees(n.key)===u.length&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:n.missing?`承接关系待核实。`:`没有已记录的承接关系。`}),!!d.size&&/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsxs)(`h4`,{children:[`记录归属 · `,d.size]}),/* @__PURE__ */ (0,i.jsx)(u1,{items:[...d.keys()].map(e=>t.byKey.get(e)),tag:e=>d.get(e.key),choose:r})]}),n.kind!==`exchange`&&l&&(t.turns.get(l)?.length??0)>1&&/* @__PURE__ */ (0,i.jsxs)(`details`,{className:`sp-archive`,children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[`同一回合另有 `,t.turns.get(l).length-1,` 条 · 不代表因果`]}),/* @__PURE__ */ (0,i.jsx)(u1,{items:t.turns.get(l).filter(e=>e!==n),choose:r})]})]})}function t0({state:e,read:t,atlas:n,expired:r},i){let[a,o]=(0,y.useState)({pages:[],phase:e.motionVersion?`loading`:`ready`}),s=(0,y.useRef)(void 0);(0,y.useLayoutEffect)(()=>{let n=s.current=new es(e.reading,e.largeHistory?(e,n,r,i)=>t(e,n,r,i,!0):t,o,r);return()=>n.close()},[e.mainId,e.reading,t,r,e.largeHistory]),(0,y.useLayoutEffect)(()=>{s.current?.update(e.motionVersion)},[e.motionVersion,e.mainId,e.reading,t,r,e.largeHistory]);let c=JSON.stringify([e.working,e.pursuit,e.sessions,e.activity,e.autonomy?.state,e.changes,e.intentions,e.orientation,e.decisions,e.revisits,e.opportunities,e.activation?.receipts,e.deliveries]),l=rc(e,(0,y.useMemo)(()=>ec(e,a.pages),[e.tasks,e.memories,e.reflections,e.methods,c,a.pages]),a,n,r,i);return{...l,retry:a.phase===`failed`?()=>s.current?.retry():l.retry}}function n0(e,t){let n=e.inputs.get(t.key)??[],r=e.outputs.get(t.key)??[],i=n.filter(e=>!e.context),a=r.filter(e=>!e.context);return t.step&&t.rank>=80?t.step:i.length||a.length?[i.length>1?i.length+` 项依据`:i[0]&&oc(i[0],!0)+` · `+l1(e.byKey.get(i[0].from)),a.length>1?a.length+` 项后续`:a[0]&&oc(a[0],!1)+` · `+l1(e.byKey.get(a[0].to))].filter(Boolean).join(`　/　`):t.missing?`有引用尚未核实`:n.length||r.length?`仅有归属记录，承接关系未知`:t.at?s1(t.at)+` · 独立记录`:`独立记录`}function r0(e){let{state:t,location:n}=e,r=t.reading&&t.reading===n?.activity?.scope?n?.activity:void 0,a=(0,y.useRef)(r?.index??{}),[o,s]=(0,y.useState)(),[c,l]=(0,y.useState)(!1),[u,d]=(0,y.useState)(r?.selected),{map:f,phase:p,retry:m,more:h,reset:g}=t0(e,u),[_,v]=(0,y.useState)(r?.sheet),[b,x]=(0,y.useState)(r?.origin),[S,C]=(0,y.useState)(r?.trail??[]),w=S.at(-1),[T,E]=(0,y.useState)(0),[D,O]=(0,y.useState)(r?.expanded??!1),k=(0,y.useRef)(null),A=(0,y.useRef)(null),j=(0,y.useId)(),M=(0,y.useRef)(null),N=u&&f.byKey.get(u),P=N||f.primary||f.points[0],F=b?f.byKey.get(b):void 0,I=w&&w.kind+`:`+w.id,L=I&&f.byKey.get(I),R=()=>{v(void 0),x(void 0),C([])},z=e=>C(t=>{let n=t.findIndex(t=>t.kind===e.kind&&t.id===e.id);return n<0?[...t,e]:t.slice(0,n+1)}),ee=()=>C(e=>e.slice(0,-1));(0,y.useLayoutEffect)(()=>{_!==`all`&&(a.current={}),n&&(n.activity={index:_===`all`?a.current:void 0,selected:u,origin:b,trail:w?S:void 0,scope:t.reading,expanded:D,whole:!u,sheet:_===`key`?void 0:_}),p===`ready`&&u&&!N&&d(void 0)},[n,p,u,N,_,D,t.reading,b,S,w]),(0,y.useLayoutEffect)(()=>{let e=k.current;_?(e.open||e.showModal(),e.scrollTop=0,M.current?.focus({preventScroll:!0})):e.open&&e.close()},[_,I,b]);let B=e=>{R(),g(),d(e?.key),E(e=>e+1),requestAnimationFrame(()=>{k.current?.open||A.current?.querySelector(`.sp-alternate button,canvas:not([hidden])`)?.focus({preventScroll:!0})})},V=()=>{P&&(e.clearFeedback(),x(P.key),v(`source`))},H=!!t.activity&&!!t.intentions,U=f.live,te=f.archive?.total??f.points.length,ne=N&&f.archive?.groups.find(e=>e.key===N.key),re=P&&sc(f,P),ie=(0,y.useMemo)(()=>{let e=0,t=0,n=/* @__PURE__ */ new Set;for(let r of f.inputs.values())for(let i of r)i.context?t++:(e++,i.effect===`revision`&&i.to.startsWith(`intent:`)&&n.add(i.to.slice(i.to.indexOf(`/`)+1)));e=f.archive?.direct??e;let r=f.archive?.independent??f.groups.find(e=>e.independent)?.members.length??0,i=f.archive?.rows?e+` 项关联 · 展开 `+f.archive.shown+` 件`:n.size>1?n.size+` 项意向有修订 · `+r+` 条独立`:r>e+t?r+` 条独立 · `+e+` 项关联`:e+` 项关联　`+t+` 项归属`;return{direct:e,context:t,independent:r,overview:i}},[f]);return/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`sp-board`,ref:A,"data-expanded":D||void 0,"data-loading":p,"data-total":te,"data-direct":ie.direct,"data-shown":f.points.length,"data-regions":f.archive?.groups.length,"aria-label":`精神活动与历史`,onKeyDown:e=>{e.key===`Escape`&&(_?e.stopPropagation():N?(e.stopPropagation(),B()):D&&(e.stopPropagation(),O(!1)))},children:[/* @__PURE__ */ (0,i.jsxs)(`header`,{className:`sp-map-top`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>B(),disabled:!te,"aria-label":`全景`,children:`全景`}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-orient`,disabled:!P,onClick:()=>B(N?U??f.primary:U??P),children:N?`回到当前`:U?`当前活动`:`聚焦`}),e.refresh,/* @__PURE__ */ (0,i.jsxs)(`button`,{onClick:()=>v(`all`),"aria-haspopup":`dialog`,className:`sp-count`,title:`搜索全部历史`,children:[/* @__PURE__ */ (0,i.jsxs)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.8`,"aria-hidden":`true`,children:[/* @__PURE__ */ (0,i.jsx)(`circle`,{cx:`10`,cy:`10`,r:`7`}),/* @__PURE__ */ (0,i.jsx)(`path`,{d:`m15.5 15.5 5.5 5.5`})]}),o?`全部`:`历史`,` `,te]}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-enlarge`,onClick:()=>O(!D),"aria-label":D?`退出大图`:`展开大图`,children:/* @__PURE__ */ (0,i.jsx)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.7`,strokeLinecap:`round`,strokeLinejoin:`round`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:D?`M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5`:`M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6`})})})]}),p===`failed`&&/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-history-error`,onClick:m,children:`部分历史未读到，点此重试`}),P&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-map-key`,children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`sp-legend`,onClick:()=>v(`key`),"aria-label":`如何读图`,children:[N&&!o?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`small`,{children:r1[P.kind]}),/* @__PURE__ */ (0,i.jsx)(`span`,{children:re?.note})]}):/* @__PURE__ */ (0,i.jsxs)(`span`,{className:`sp-palette`,children:[/* @__PURE__ */ (0,i.jsx)(`i`,{children:`会话`}),/* @__PURE__ */ (0,i.jsx)(`i`,{children:`活动`}),/* @__PURE__ */ (0,i.jsx)(`i`,{children:`事情与意向`}),/* @__PURE__ */ (0,i.jsx)(`i`,{children:`记忆`}),/* @__PURE__ */ (0,i.jsx)(`i`,{children:`自改`})]}),/* @__PURE__ */ (0,i.jsx)(`b`,{children:`?`})]}),!o&&/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-names`,onClick:()=>l(!c),children:c?`显示短注`:`隐去短注`})]}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`sp-plot`,children:P?/* @__PURE__ */ (0,i.jsx)(n1,{unlabelled:c,compared:s,ready:p===`ready`,scope:t.reading,paused:!!_,location:n,resume:r?.pose,map:f,center:P,focus:N?N.key:void 0,reset:T,choose:B,source:V,name:l1,onRegion:e=>B({key:e})}):/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-quiet`,children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:H?p===`loading`?`正在读取历史`:t.busy?`正在处理，等待记录`:`还没有活动记录`:`活动尚未同步`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`有了记录后，就能在这里查看它的来由和后续。`})]})}),P&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-summary`,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{children:o?o.direct+` 项关联　`+o.context+` 项归属`:p===`loading`?`正在补充历史…`:ne?`本区 `+ne.events+` 观察 · `+ne.intents+` 意图`:N?r1[P.kind]+(P.status?` · `+a1(P.status):``):ie.overview}),!o&&U&&U!==P?/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>B(U),children:U.step||l1(U)}):/* @__PURE__ */ (0,i.jsx)(`span`,{className:`sp-gesture`,children:`拖转 · 双指平移缩放`})]}),/* @__PURE__ */ (0,i.jsx)(`footer`,{className:`sp-map-footer`,children:o?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`sp-what`,disabled:!0,children:[/* @__PURE__ */ (0,i.jsxs)(`strong`,{children:[`留存时 · `,o.count,` 件`]}),/* @__PURE__ */ (0,i.jsxs)(`small`,{children:[`此后新增 `,te-o.count,` 件，`,o.changed,` 件状态变化`]})]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{onClick:()=>A.current?.querySelector(`.sp-recall`)?.click(),children:[`看现在 `,te]})]}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`sp-what sp-center`,"data-key":P.key,"data-kind":P.kind,onClick:()=>N?V():B(P),"aria-label":`聚焦，`+c1(P),children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:l1(P)}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:p===`loading`&&!N?f.archive?`正在核对展开的记录…`:`已读取 `+te+` 条，正在核对关联`:re?.detail??n0(f,P)})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:V,"aria-haspopup":`dialog`,children:`查看依据`})]})})]}),/* @__PURE__ */ (0,i.jsxs)(`dialog`,{className:`sp-sheet`,ref:k,"aria-labelledby":j,onCancel:e=>{e.preventDefault(),w?ee():R()},onClose:e=>{!e.currentTarget.open&&_&&R()},children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-sheet-head`,children:[w&&/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:ee,children:`返回`}),/* @__PURE__ */ (0,i.jsx)(`h2`,{id:j,tabIndex:-1,ref:M,children:w?{memory:`记忆原件`,session:`会话资料`,task:`事情详情`,change:`自身改动`}[w.kind]:_===`source`?`原始依据`:_===`key`?`如何读图`:`历史记录`}),/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:R,children:`关闭`})]}),_===`source`&&e.feedback&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`sp-notice`,role:`status`,children:e.feedback}),_===`source`?F?w?/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-original`,"data-sp-focus":!0,"data-kind":w.kind,children:[e.original(w,z),L&&I!==b&&/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>B(L),children:`在空间中定位此记录`})]},I):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(e0,{...e,map:f,point:F,choose:B,follow:z}),h&&/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:h,children:`下一页关联原件`})]}):/* @__PURE__ */ (0,i.jsx)(`p`,{children:p===`loading`?`正在读取原记录…`:`这条记录已不可用。`}):_===`all`?/* @__PURE__ */ (0,i.jsx)(d1,{index:a.current,items:f.points,choose:B,state:t,atlas:e.atlas,expired:e.expired}):_===`key`?/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`sp-guide`,children:[/* @__PURE__ */ (0,i.jsxs)(`h3`,{children:[te,` 条记录 · `,ie.direct,` 项承接`]}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`沿着起伏的交接处，可以查一份材料从哪里来、用在了哪里。点一下靠近，再点中间的用途名称就能沿它走到另一件。点「隐去短注」可以单看全貌。`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`「看作用」从这处的实际依据读起。点暂停后可逐步看用途，点名字定位。研读快慢与实际用时无关。「看变化」指这次打开后读到的新增或更改。`}),f.archive?.rows?/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`后侧有 `,f.archive.groups.length,` 段观察与意图，共 `,f.archive.rows,` 件。每一段里，蓝色是观察，金色是引用它们的意图。分层处有多份依据。点该段查原件，也可以从历史搜索。`]}):null,/* @__PURE__ */ (0,i.jsx)(`p`,{children:`同一份材料可以在一处支持观察，另一处成为反例。橙红色的局部缺口表示限制，失去依据时会整段断开。颜色与上方五域相应，具体状态请查原件。`}),/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`后层的浅痕标出 `,ie.context,` 项归属。选中只有归属的记录，点「看归属」可一起看回合与原件。紫色候选和存照错开时，核验通过仍要等到应用才会合拢。加载另查回执。`]}),/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[ie.independent,` 条独立记录按写入时间相邻排列，间隔处留空。相邻、同属一个回合或印迹交叠，都不足以认定引用。`]}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`没有分支的连续修订逐版相接。有其他用途的修订在分岔处展开。按成片记录上的数量靠近，点其中一处定位原件。远近会改变投影大小，版次可在原文核对。`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`点“留作对照”记下此刻的形态。更新后点“看留存”，旧记录落在现在的相同位置，下方显示留存时的统计。点旧记录可回到现在核对原件。切换登录或重载后对照清空。`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:`拖动旋转，双指移动或捏合。鼠标滚轮缩放，按住 Shift 拖动平移。点记录靠近，再点一次查看原文。点全景复位。`})]}):null]})]})}let i0={open:`待推进`,done:`已完成`,cancelled:`已取消`,progress:`进行中`,waiting:`等待继续`,ready:`已交付`,blocked:`等待决定`,failed:`受阻`,dropped:`已结束`,stopped:`已停止`,completed:`已完成`,pending:`等待执行`,running:`进行中`,ended:`已结束`,idle:`空闲`,busy:`运行中`,paused:`已暂停`,proposed:`待考虑`,active:`推进中`,dismissed:`已搁置`,accepted:`已采纳`,rejected:`未采纳`,planned:`已计划`,applied:`已应用`,verified:`已验证`,rolled_back:`已回退`,interrupted:`曾中断`,recovered:`已恢复`,error:`发生错误`,stored:`已保存`,awaiting_decision:`等待判断`,retry:`等待重试`},a0={candidate:`候选改动`,"checkpoint-failed":`备份失败`,verifying:`正在验证`,verified:`验证通过`,"verification-failed":`验证未通过`,applying:`正在应用文件`,"apply-failed":`文件应用失败`,applied:`文件已应用`,"rolling-back":`正在回退文件`,"rollback-conflict":`回退遇到冲突`,"rollback-failed":`文件回退失败`,"rolled-back":`文件已回退`},o0={requested:`等待加载`,"restart-required":`需要重新启动`,restarting:`正在重启`,booting:`正在启动`,"runtime-loaded":`运行版本已加载`,failed:`加载失败`,cancelled:`已取消加载`},s0={proposed:`待接纳`,active:`自主保留`,accepted:`本人已确认`,rejected:`未接纳`,superseded:`已修订`,forgotten:`已遗忘`},c0={preference:`偏好`,fact:`事实记录`,practice:`方法`,judgment:`判断`},l0={record:`记录`,accept:`本人接纳`,reject:`本人撤回或不接纳`,correct:`本人纠正`,supersede:`由新记录修订`},u0={met:`符合判据`,counter:`出现反例`,conflict:`结果相抵`},d0={full:`完全访问`,ask:`敏感操作询问`},ev=e=>e instanceof Error?e.message:String(e),tv=e=>!!e&&typeof e==`object`&&!Array.isArray(e),nv=e=>Array.isArray(e)&&e.every(e=>typeof e==`string`),rv=e=>tv(e)&&typeof e.name==`string`&&typeof e.usable==`boolean`&&nv(e.basis)&&nv(e.materials)&&nv(e.blockedBy)&&Array.isArray(e.cases)&&(e.findings===void 0||nv(e.findings))&&(e.restrictedBy===void 0||typeof e.restrictedBy==`string`)&&(e.external===void 0||typeof e.external==`boolean`)&&e.cases.every(e=>tv(e)&&typeof e.condition==`string`&&typeof e.outcome==`string`&&Object.hasOwn(u0,e.outcome)&&nv(e.materialIds)),iv=e=>e.state===`active`||e.state===`accepted`;function av(e){let t=new Date(e);return Number.isFinite(t.getTime())?t.toLocaleString():e||`时间未记录`}function ov(){return/* @__PURE__ */ (0,i.jsx)(`svg`,{width:`13`,height:`13`,viewBox:`0 0 16 16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.4`,"aria-hidden":`true`,focusable:`false`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M4 12 12 4M4 4h8v8`,strokeLinecap:`round`,strokeLinejoin:`round`})})}async function sv(e,t,n,r,i){let a=new AbortController,o=()=>a.abort();n?.addEventListener(`abort`,o,{once:!0}),n?.aborted&&o();let c=setTimeout(o,2e4);try{let n=await s(`/personal-spirit/api/${e}`,{method:t===void 0?`GET`:`POST`,signal:a.signal,headers:{...r&&{"x-spirit-view":r},...i&&{"x-spirit-reading":i},...t!==void 0&&{"content-type":`application/json`}},...t===void 0?{}:{body:JSON.stringify(t)}}),o=n.headers?.get(`x-spirit-reading`),c;if(n.status===401||n.status===403||i&&(n.status===409||n.ok&&o!==i))throw new co;try{c=await n.json()}catch{throw Error(n.ok?`服务返回了无法读取的数据，请重试。`:`请求失败（HTTP ${n.status}），请重试。`)}if(!n.ok)throw Error(tv(c)&&typeof c.error==`string`?c.error:`请求失败（HTTP ${n.status}）`);return e===`state`&&o&&tv(c)&&(c.reading=o),c}catch(e){throw a.signal.aborted&&!n?.aborted?Error(`请求超时，当前状态尚未确认。请刷新后查看。`):e}finally{clearTimeout(c),n?.removeEventListener(`abort`,o)}}let cv=(e,t,n)=>sv(`history`,e,t,void 0,n),lv=(e,t,n,r,i)=>{let a=new URLSearchParams;return i&&(a.set(`core`,`1`),a.set(`early`,`1`)),e&&(a.set(`cursor`,e),a.set(`batch`,`1`)),n&&a.set(`since`,n),sv(`motion`+(a.size?`?`+a:``),void 0,t,void 0,r)};function uv(e,t){if(!tv(e)||typeof e.mainId!=`string`||!e.mainId||!Array.isArray(e.tasks)||!Array.isArray(e.memories)||!tv(e.health)||typeof e.busy!=`number`)throw Error(`面板状态不完整，请刷新或检查精神服务。`);if(e.tasks!==t?.tasks&&e.tasks.some(e=>!tv(e)||typeof e.id!=`string`||typeof e.title!=`string`||typeof e.sessionId!=`string`||!Array.isArray(e.assignments))||e.memories!==t?.memories&&e.memories.some(e=>!tv(e)||typeof e.id!=`string`||typeof e.statement!=`string`||typeof e.state!=`string`||e.meaning!==void 0&&!rv(e.meaning)||e.history!==void 0&&(!Array.isArray(e.history)||e.history.some(e=>!tv(e)||typeof e.action!=`string`||typeof e.at!=`string`||e.reason!==void 0&&typeof e.reason!=`string`))))throw Error(`记录格式无法读取，请检查精神服务。`);if(e.permissions!==void 0&&(!tv(e.permissions)||![`full`,`ask`].includes(String(e.permissions.mode))||![`applied`,`pending`,`error`].includes(String(e.permissions.status))))throw Error(`权限状态无法读取，尚未确认当前权限。`);if(e.autonomy!==void 0&&(!tv(e.autonomy)||![`running`,`paused`,`stopped`].includes(String(e.autonomy.state))))throw Error(`运行状态无法读取，请刷新后查看。`);for(let t of[`sessions`,`intentions`,`activity`,`changes`,`reflections`,`decisions`,`opportunities`,`revisits`])if(e[t]!==void 0&&(!Array.isArray(e[t])||e[t].some(e=>!tv(e)||typeof e.id!=`string`)))throw Error(`活动记录无法读取，请刷新后查看。`);if(e.largeHistory!==void 0&&typeof e.largeHistory!=`boolean`||e.motionVersion!==void 0&&typeof e.motionVersion!=`string`||Array.isArray(e.opportunities)&&e.opportunities.some(e=>!Array.isArray(e.revisitIds))||Array.isArray(e.intentions)&&e.intentions.some(e=>e.eventIds!==void 0&&!nv(e.eventIds))||Array.isArray(e.changes)&&e.changes.some(e=>e.history!==void 0&&!Array.isArray(e.history)))throw Error(`历史记录格式无法读取，请刷新后查看。`);if(e.runtime!==void 0&&(!tv(e.runtime)||typeof e.runtime.version!=`string`||typeof e.runtime.runtimeHash!=`string`)||e.working!==void 0&&(!tv(e.working)||e.working.question!==void 0&&typeof e.working.question!=`string`||e.working.tool!==void 0&&typeof e.working.tool!=`string`)||e.pursuit!==void 0&&(!tv(e.pursuit)||typeof e.pursuit.goal!=`string`||e.pursuit.reviewed!==void 0&&!Array.isArray(e.pursuit.reviewed)||typeof e.pursuit.phase!=`string`||!Array.isArray(e.pursuit.observed)||e.pursuit.observed.some(e=>!tv(e)||typeof e.name!=`string`||!Number.isInteger(e.throughSeq))||!Array.isArray(e.pursuit.criteria)||e.pursuit.criteria.some(e=>typeof e!=`string`))||e.deliveries!==void 0&&(!Array.isArray(e.deliveries)||e.deliveries.some(e=>!tv(e)||!Array.isArray(e.names)||!e.names.length||e.names.some(e=>typeof e!=`string`))))throw Error(`无法确认当前工作或交付状态，请刷新后查看。`);if(e.activation!==void 0&&(!tv(e.activation)||!Array.isArray(e.activation.receipts)||e.activation.receipts.some(e=>!tv(e)||typeof e.id!=`string`||typeof e.changeId!=`string`||typeof e.requestedAt!=`string`||typeof e.updatedAt!=`string`||typeof e.status!=`string`||!Object.hasOwn(o0,e.status))))throw Error(`运行加载回执无法读取，请刷新后查看。`);return e}function dv({change:e,receipts:t}){let n=t?.filter(t=>t.changeId===e.id).reduce((e,t)=>!e||t.requestedAt>=e.requestedAt?t:e,void 0);return!n&&!e.activation?.length?null:/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-activation`,children:[/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`最近加载回执`}),` · `,n?o0[n.status]:`尚无加载回执`]}),n?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[n.error&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,role:n.status===`failed`?`alert`:void 0,children:n.error}),n.runtime?.version&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`加载版本：`,n.runtime.version]}),/* @__PURE__ */ (0,i.jsxs)(`small`,{children:[`回执更新：`,/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:n.updatedAt,children:av(n.updatedAt)})]})]}):/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:e.activation?.some(e=>e.required===`host-restart`)?`改动应用后还需请求重启宿主，加载结果将记录在这里。`:`改动应用后还需请求加载插件，加载结果将记录在这里。`})]})}function ey({experience:e}){return e?/* @__PURE__ */ (0,i.jsxs)(`details`,{className:`spirit-history`,children:[/* @__PURE__ */ (0,i.jsx)(`summary`,{children:`历史经验记录`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`保留当时的材料、判断和修改原因，便于回看。`}),!e.frames.length&&!e.evidence.length&&!e.reflections?.length&&!e.results?.length&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`尚无历史经验记录。`}),e.reflections?.map(e=>/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[av(e.at),` · 留下的认识`]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.new}),e.previous&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`此前的理解：`,e.previous]}),e.reason&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`调整原因：`,e.reason]}),e.check&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`检验情况：`,e.check]}),e.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`尚有限制：`,e.limits]})]},e.id)),e.results?.map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[av(e.at),` · 当时的成果`]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.text}),e.check&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`检验情况：`,e.check]}),e.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`尚有限制：`,e.limits]})]},`${e.at}:${t}`)),e.frames.map(t=>/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[av(t.at),` · 当时的判断`]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:t.object}),/* @__PURE__ */ (0,i.jsx)(`ul`,{children:t.claims.map(e=>/* @__PURE__ */ (0,i.jsx)(`li`,{children:e.statement},e.id))}),t.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`尚有限制：`,t.limits]}),t.transition&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`调整原因：`,t.transition.reason]}),!!t.criteria.length&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`h4`,{children:`当时的检验依据`}),/* @__PURE__ */ (0,i.jsx)(`ul`,{children:t.criteria.map(e=>/* @__PURE__ */ (0,i.jsx)(`li`,{children:e.text},e.id))})]}),e.examinations.filter(e=>e.frame===t.number).map(e=>/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-history-check`,children:[e.checks.map(e=>/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[e.outcome===`met`?`符合`:e.outcome===`unmet`?`不符合`:`尚不清楚`,` · `,t.criteria.find(t=>t.id===e.criterionId)?.text,`：`,e.reason]},e.criterionId)),[...e.contradictions,...e.criterionContradictions].map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[`发现的问题：`,e.reason]},t))]},e.id))]},t.number)),!!e.evidence.length&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`h4`,{children:`留下的材料`}),e.evidence.map(e=>/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsx)(`summary`,{children:e.reference}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.content}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:av(e.at)})]},e.id))]})]}):null}function ty({memory:e,related:t,byId:n,follow:r,busy:a,decide:o,open:s,showTask:c,hasTask:l}){let[u,d]=(0,y.useState)(),[f,p]=(0,y.useState)(``),[m,h]=(0,y.useState)(``),{meaning:g,provenance:_}=e,v=iv(e)||e.state===`proposed`,b=JSON.stringify([e.updatedAt,e.state,e.statement,g]),x=u&&u.version!==b,S=g?.restrictedBy,C=g?.blockedBy.filter(t=>t!==e.id&&t!==S)??[],w=e=>{let t=n.get(e);return t?/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`spirit-link`,disabled:a,onClick:()=>r(e),children:[t.meaning?.name||t.statement,` · `,s0[t.state]??t.state]}):/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-muted`,children:`原记录已不可用`})},T=(e,t)=>t.length>0&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-memory-links`,children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:e}),t.map(e=>/* @__PURE__ */ (0,i.jsx)(`div`,{children:w(e)},e))]}),E=()=>{d(void 0),p(``),h(``)};return/* @__PURE__ */ (0,i.jsxs)(`article`,{className:`spirit-record spirit-memory`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-heading`,children:[g?.name&&/* @__PURE__ */ (0,i.jsx)(`h3`,{children:g.name}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-meta`,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{children:s0[e.state]??e.state}),/* @__PURE__ */ (0,i.jsx)(`span`,{children:_?.kind===`owner`?`本人纠正`:`模型记录`}),g?.external&&/* @__PURE__ */ (0,i.jsx)(`span`,{children:`含外部材料或观察`}),iv(e)&&g&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:g.usable?`spirit-tag`:`spirit-attention-text`,children:g.usable?`可作为依据`:`不能直接沿用`})]})]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-memory-text spirit-prose`,children:e.statement}),e.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`适用范围 · `,e.limits]}),_?.reason&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`形成原因 · `,_.reason]}),!!g?.cases.length&&/* @__PURE__ */ (0,i.jsx)(`ul`,{className:`spirit-memory-cases`,"aria-label":`在不同条件下的实际结果`,children:g.cases.map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`li`,{"data-outcome":e.outcome,children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:u0[e.outcome]}),/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-prose`,children:e.condition}),!!e.materialIds.length&&/* @__PURE__ */ (0,i.jsxs)(`details`,{children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[`查看材料编号（`,e.materialIds.length,`）`]}),/* @__PURE__ */ (0,i.jsx)(`code`,{children:e.materialIds.join(` · `)})]})]},t))}),iv(e)&&g&&!g.usable&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-attention`,children:S?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:g.cases.some(e=>e.outcome===`met`)?`只有符合判据的已测条件仍可沿用。`:`目前没有可以沿用的已测条件。`}),S!==e.id&&T(`限制来自`,[S])]}):C.length?T(`已失效的依据`,C):/* @__PURE__ */ (0,i.jsx)(`span`,{children:`当前依据不足以直接沿用原判断。本人接纳也不会消除反例。`})}),T(`所依据的记忆`,g?.basis.filter(e=>!C.includes(e)&&e!==S)??[]),T(`以此为依据的记忆`,t),e.replaces&&T(e.state===`proposed`?`拟修订的记录`:`修订前的记录`,[e.replaces]),/* @__PURE__ */ (0,i.jsxs)(`details`,{className:`spirit-memory-history`,children:[/* @__PURE__ */ (0,i.jsx)(`summary`,{children:`来源与变更记录`}),/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[c0[e.kind]??`记录`,` · `,e.id]}),_?.reference&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`来源记录 · `,_.reference]}),!!e.evidenceIds?.length&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`事情证据 · `,e.evidenceIds.join(` · `)]}),!!g?.materials.length&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`实际材料 · `,g.materials.join(` · `)]}),!!g?.findings?.length&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`所依据的检验结果 · `,g.findings.join(` · `)]}),/* @__PURE__ */ (0,i.jsx)(`ol`,{className:`spirit-timeline`,children:e.history?.map((e,t)=>/* @__PURE__ */ (0,i.jsxs)(`li`,{children:[/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:e.at,children:av(e.at)}),` · `,l0[e.action]??e.action,e.reason&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.reason}),e.replacementId&&/* @__PURE__ */ (0,i.jsx)(`div`,{children:w(e.replacementId)})]},t))})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[l&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>c(e.ticketId),children:`查看来源`}),_?.sessionId&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>s(_.sessionId),children:`查看来源会话`}),!u&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[v&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>{p(e.statement),d({action:`correct`,version:b})},children:`纠正`}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>void o(e,`reject`),children:e.state===`accepted`?`撤回此条`:`不接纳`}),e.state!==`accepted`&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,onClick:()=>void o(e,`accept`),children:`接纳`})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:a,className:`spirit-danger`,onClick:()=>d({action:`forget`,version:b}),children:`遗忘此条`})]})]}),u&&/* @__PURE__ */ (0,i.jsxs)(`form`,{className:`spirit-memory-review`,onSubmit:t=>{if(t.preventDefault(),a||x||u.action===`correct`&&(!f.trim()||!v))return;let n=u.action===`correct`?{statement:f.trim(),reason:m.trim()||void 0}:void 0;o(e,u.action,n).then(e=>{e&&E()})},children:[u.action===`correct`?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`纠正后的内容`,/* @__PURE__ */ (0,i.jsx)(`textarea`,{autoFocus:!0,value:f,required:!0,maxLength:8e3,rows:3,disabled:a,onChange:e=>p(e.target.value)})]}),/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`纠正理由（可选）`,/* @__PURE__ */ (0,i.jsx)(`textarea`,{value:m,maxLength:8e3,rows:2,disabled:a,onChange:e=>h(e.target.value)})]}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:`请写明适用条件。提交后以本人名义保留新记录，原记录可在历史中查看。`})]}):/* @__PURE__ */ (0,i.jsx)(`p`,{children:`遗忘会清空这条记忆的内容和来源引用。原会话、事情记录和独立备份仍会保留。`}),x&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:`记录或依据已发生变化。请取消本次操作，核对后再决定。`}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,disabled:a,onClick:E,children:`取消`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,className:u.action===`correct`?`spirit-primary`:`spirit-danger`,disabled:a||x||u.action===`correct`&&!f.trim(),children:u.action===`correct`?`确认纠正`:`确认遗忘`})]})]})]})}function ny({state:e,id:t,follow:n,...r}){let{byId:a,citedBy:o}=(0,y.useMemo)(()=>{let t=new Map(e.memories.filter(e=>e.state!==`forgotten`).map(e=>[e.id,e])),n=/* @__PURE__ */ new Map;for(let e of t.values())for(let t of e.meaning?.basis??[]){let r=n.get(t)??[];r.push(e.id),n.set(t,r)}return{byId:t,citedBy:n}},[e.memories]),s=a.get(t);if(!s)return/* @__PURE__ */ (0,i.jsx)(`p`,{children:`这条记忆已不可用。`});let c=[...a.values()].filter(e=>e.replaces===t);return/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,y.createElement)(ty,{...r,key:t,memory:s,related:o.get(t)??[],hasTask:!!s.ticketId&&e.tasks.some(e=>e.id===s.ticketId),byId:a,follow:n}),c.map(e=>/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`spirit-link`,onClick:()=>n(e.id),children:[`查看后续版本 · `,e.meaning?.name||e.statement]},e.id)),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`接纳只确认这条记录。模型和外部材料都不能授予操作权限。撤回后停止采用，历史仍可查看。`})]})}function ry({target:e,state:t,follow:n,stop:r,...a}){let{busy:o,open:s}=a,{kind:c,id:l}=e;if(c===`memory`)return/* @__PURE__ */ (0,i.jsx)(ny,{...a,id:l,state:t,follow:e=>n({kind:`memory`,id:e}),showTask:e=>n({kind:`task`,id:e})});if(c===`session`){let e=t.sessions?.find(e=>e.id===l);return e?/* @__PURE__ */ (0,i.jsxs)(`article`,{className:`spirit-record`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-heading`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:e.title||`未命名会话`}),e.status&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-tag`,children:i0[e.status]??e.status})]}),e.reason&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:e.reason}),/* @__PURE__ */ (0,i.jsxs)(`dl`,{className:`spirit-meta`,children:[/* @__PURE__ */ (0,i.jsx)(`dt`,{children:`模型`}),/* @__PURE__ */ (0,i.jsx)(`dd`,{children:e.model||`尚未选定`}),e.effort&&/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`dt`,{children:`推理强度`}),/* @__PURE__ */ (0,i.jsx)(`dd`,{children:e.effort})]})]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{disabled:o,onClick:()=>void s(e.id),children:[`打开会话 `,/* @__PURE__ */ (0,i.jsx)(ov,{})]})]},e.id):/* @__PURE__ */ (0,i.jsx)(`p`,{children:`这次会话已不可用。`})}if(c===`change`){let e=t.changes?.find(e=>e.id===l);return e?/* @__PURE__ */ (0,i.jsxs)(`article`,{className:`spirit-record`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-heading`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:e.summary}),e.status&&/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-tag`,children:a0[e.status]??i0[e.status]??e.status})]}),e.reason&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`改动原因：`,e.reason]}),/* @__PURE__ */ (0,i.jsx)(dv,{change:e,receipts:t.activation?.receipts}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-meta`,children:[/* @__PURE__ */ (0,i.jsx)(`time`,{dateTime:e.at,children:av(e.at)}),e.sessionId&&/* @__PURE__ */ (0,i.jsx)(`button`,{className:`spirit-link`,disabled:o,onClick:()=>void s(e.sessionId),children:`查看相关会话`})]})]},e.id):/* @__PURE__ */ (0,i.jsx)(`p`,{children:`这条改动已不可用。`})}let u=t.tasks.find(e=>e.id===l);if(!u)return/* @__PURE__ */ (0,i.jsx)(`p`,{children:`这件事已不可用。`});let d=u.ended?.outcome??u.assignments.at(-1)?.report?.state??u.assignments.at(-1)?.state??`pending`;return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-task`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-record-heading`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-tag`,children:i0[d]??d}),/* @__PURE__ */ (0,i.jsx)(`h2`,{children:u.title})]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[/* @__PURE__ */ (0,i.jsxs)(`button`,{disabled:o,onClick:()=>void s(u.sessionId),children:[`查看执行会话 `,/* @__PURE__ */ (0,i.jsx)(ov,{})]}),!u.ended&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:o,className:`spirit-danger`,onClick:()=>r(u.id),children:`停止这件事`})]})]}),u.attention&&/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-attention`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:`等待你的决定`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:u.attention.question}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:o,onClick:()=>void s(t.mainId),children:`回到对话`})]}),u.assignments.at(-1)?.report&&/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:`最近进展`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:u.assignments.at(-1).report.summary})]}),/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:`这件事的来由`}),u.experience?.source&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:u.experience.source.kind===`self`?`精神主动发起`:`来自本人请求`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:u.mandate?.scope||`尚未记录。`}),u.experience?.source?.kind===`self`&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-prose`,children:[`发起原因：`,u.experience.source.reason]})]}),u.experience?.result&&/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-section`,children:[/* @__PURE__ */ (0,i.jsx)(`h3`,{children:`留下的成果`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:u.experience.result.text}),u.experience.result.limits&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted spirit-prose`,children:[`尚有限制：`,u.experience.result.limits]})]}),/* @__PURE__ */ (0,i.jsx)(ey,{experience:u.experience})]})}function iy({openSession:e,embedded:t=!1,location:n}){let[r,a]=(0,y.useState)(),[o,s]=(0,y.useState)(``),[c,l]=(0,y.useState)(``),[u,d]=(0,y.useState)(),[f,p]=(0,y.useState)(!1),[m,h]=(0,y.useState)(``),[g,_]=(0,y.useState)(``),[v,b]=(0,y.useState)(),[x,S]=(0,y.useState)(),C=(0,y.useRef)(!1),w=(0,y.useRef)(0),T=(0,y.useRef)(!1),E=(0,y.useRef)(!1),D=(0,y.useRef)(void 0),O=(0,y.useId)(),k=(0,y.useRef)(void 0),A=(0,y.useCallback)(()=>{w.current++,E.current=!1,k.current=void 0,h(``),l(``),_(``),a(void 0),b(void 0),s(new co().message),n&&delete n.activity},[n]),j=(0,y.useCallback)(async()=>{let e=++w.current;E.current=!0;try{let t=k.current,n=await sv(`state`,void 0,D.current?.signal,t?.viewVersion,t?.reading),r=uv(tv(n)&&n.unchanged===!0&&t?.viewVersion&&n.viewVersion===t.viewVersion?{...n,memories:t.memories,tasks:t.tasks,reflections:t.reflections,methods:t.methods}:n,t);return C.current&&e===w.current&&(k.current=r,a(r),s(``),S((/* @__PURE__ */ new Date()).toISOString())),r}catch(t){throw C.current&&e===w.current&&(t instanceof co?A():s(ev(t))),t}finally{e===w.current&&(E.current=!1)}},[A]);(0,y.useEffect)(()=>{C.current=!0,D.current=new AbortController,j().catch(()=>{});let e=setInterval(()=>{!T.current&&!E.current&&j().catch(()=>{})},5e3);return()=>{C.current=!1,w.current++,D.current?.abort(),clearInterval(e)}},[j]);let M=async()=>{if(!f){p(!0);try{await j()}catch{}finally{C.current&&p(!1)}}},N=async(e,t,n=``,r=!0)=>{if(T.current)return!1;T.current=!0,w.current++,E.current=!1;let i=/^(memory|session|stop):/.test(e);d(e),l(``),_(``),i||h(``);let a=!1;try{return await t(),a=!0,C.current?(r&&await j(),C.current&&(i?_:h)(n),!0):!1}catch(e){if(r&&!a&&C.current)try{await j()}catch{}return C.current&&l(`${a&&r?`操作已提交，最新状态尚未确认：`:``}${ev(e)}`),!1}finally{T.current=!1,C.current&&d(void 0)}},P=t=>N(`session:${t}`,()=>e(t),``,!1),F=e=>N(`control:${e}`,()=>sv(`control`,{action:e},D.current?.signal),e===`recover`?`已请求重试未决思考。`:`运行状态已同步。`),I=(e,t,n)=>N(`memory:${e.id}`,()=>sv(`memory`,{id:e.id,action:t,correction:n},D.current?.signal),`记忆已更新。`),L=()=>N(`export`,async()=>{let e=await sv(`export`,void 0,D.current?.signal),t=URL.createObjectURL(new Blob([JSON.stringify(e,null,2)],{type:`application/json`})),n=document.createElement(`a`);n.href=t,n.download=`精神记录.json`,document.body.append(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(t),1e3)},`已准备记录文件。`,!1),R=r?.permissions,z=v??R?.mode,ee=!!R&&z!==R.mode,B=!!u,V=u&&/^(memory|session|stop):/.test(u),H=Object.entries(r?.health??{}).filter(([,e])=>e?.state===`error`),U=r?.intentions?.filter(e=>e.question)??[];return/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit`,children:[/* @__PURE__ */ (0,i.jsxs)(`style`,{children:[`/* Host theme tokens also work when this panel is opened beside a native Session. */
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
.spirit button:focus-visible, .spirit input:focus-visible, .spirit textarea:focus-visible, .spirit summary:focus-visible { outline: 2px solid var(--sp-brand); outline-offset: 3px; }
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
.spirit-meta { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 12px; margin: 12px 0; font-size: 12px; }
.spirit-meta dt { color: var(--sp-muted); }
.spirit-meta dd { margin: 0; overflow-wrap: anywhere; }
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
.spirit-memory-review textarea { display: block; width: 100%; min-width: 0; max-width: 100%; border: 1px solid var(--sp-line); border-radius: 8px; background: var(--sp-bg); color: var(--sp-text); padding: 8px 10px; font: inherit; }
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
.spirit-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@container (max-width: 760px) {
  .spirit-overview { grid-template-columns: 1fr; }
  .spirit-card { padding: 16px; }
}
@media (max-width: 600px) {
  .spirit { padding: 20px 16px 32px; }
  .spirit-header { flex-direction: column; }
  .spirit-header > .spirit-actions { width: 100%; }
  .spirit-header > .spirit-actions .spirit-primary { flex: 1; }
  .spirit button { min-height: 40px; }
  .spirit-error { align-items: flex-start; flex-direction: column; }
}
`,`/* All sizes are relative to the actual management pane, including split view. */
.spirit .spirit-overview { display: block; }
.spirit .spirit-runtime { display: flex; align-items: center; gap: 5px; justify-content: space-between; flex-wrap: wrap; }
.spirit .spirit-runtime-title { font-size: 13px; font-weight: 650; margin: 0; gap: 6px; }
.spirit .spirit-runtime > .spirit-actions { margin: 0; gap: 5px; }
.spirit .spirit-runtime > .spirit-actions button { padding: 6px 9px; min-height: 36px; font-size: 12px; }
.spirit .spirit-recovery, .spirit-runtime > .spirit-attention-text { width: 100%; }
.spirit .spirit-permissions { border: none; padding: 0; margin: 4px 0; }
.spirit .spirit-permissions summary { font-size: 12px; padding: 6px 0; color: var(--sp-muted); }
.spirit .spirit-permissions small[title] { float: right; font-size: 11px; }
.spirit .spirit-permission-status { color: var(--sp-text); font-size: 12px; }
.spirit .spirit-permissions form { border: 1px solid var(--sp-line); border-radius: 12px; padding: 0 12px 12px; }

/* Let the plot take the remainder of the actual host window. Only open
   permissions, warnings and secondary views can grow the scroll surface. */
.spirit-content:has(.sp-board) { height: 100%; display: flex; flex-direction: column; }
.spirit-content:has(.sp-board) > * { flex: none; }
.spirit-content > .sp-board { flex: 1 0 auto; margin-top: 5px; }
.spirit-content > .sp-board[data-expanded] { margin-top:0; }
.jingshen-management > .spirit:has(.sp-board) { padding: 10px; }
.spirit-content:has(.sp-board[data-expanded]) > .spirit-overview { display:none; }
.spirit .sp-board {
  --ice:#172f35; --mist:#475e62; --rim:#304d5133; --ink:#f8f5ed;
  --paper-type:"Songti SC","Noto Serif CJK SC","STSong",serif; --edge:0 0 2px var(--ink),0 0 4px var(--ink),0 0 6px var(--ink);
  display:flex; flex-direction:column; width:100%; min-height:238px; overflow:hidden;
  color:var(--ice); isolation:isolate; position:relative; border-radius:17px; container-type:size;
  background:var(--ink); font-variant-numeric:tabular-nums;
}
.sp-board > .sp-plot { flex:1; position:relative; min-height:0; isolation:isolate; overflow:hidden; }
.sp-board .sp-space,.sp-board .sp-quiet,.sp-space > canvas,.sp-space .sp-alternate { position:absolute; inset:0; }
.sp-board .sp-space { user-select:none; -webkit-user-select:none; }
.sp-space > canvas { width:100%; height:100%; touch-action:none; cursor:grab; outline-offset:-2px; }
.sp-space > canvas:active { cursor:grabbing; }
.sp-space > canvas:focus-visible { outline:1px solid #477391; }
.sp-quiet,.sp-alternate { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:15px; text-align:center; }
.sp-quiet p,.sp-alternate p { color:var(--mist); font-size:13px; margin:5px 0; }
.sp-alternate { overflow:auto; justify-content:flex-start; gap:6px; }
.sp-board:has(.sp-alternate) .sp-gesture { display:none; }
.spirit .sp-board .sp-alternate button { white-space:normal; overflow-wrap:anywhere; max-width:100%; flex:none; }
.sp-board > header,.sp-board > footer,.sp-summary { display:flex; align-items:center; gap:6px; padding:6px 12px; }
.spirit .sp-board > :is(header,footer,.sp-summary) button, .spirit .sp-space button,.spirit .sp-board > button,.spirit .sp-board :where(.sp-map-key) button {
  min-height:44px; padding:4px 8px; color:var(--ice); border-radius:10px; border:0; white-space:nowrap;
  background:transparent; font-size:13px; gap:4px; touch-action:manipulation;
}
.spirit .sp-board > :is(header,footer) button:not(:disabled):hover { filter:contrast(1.6); }
.spirit .sp-board button:focus-visible { outline:2px solid #96c8f5; outline-offset:-2px; }
.spirit .sp-board .sp-count { margin-left:auto; font-weight:600; }
.spirit .sp-board .sp-map-refresh,.spirit .sp-board .sp-enlarge { width:40px; padding:0; }
.sp-map-top svg { width:17px; height:17px; flex:none; }
.sp-map-key { display:flex; align-items:center; width:100%; padding-inline:13px 8px; gap:9px; }
.spirit .sp-board .sp-map-key .sp-names { padding:0 5px; flex:none; min-height:31px; font-size:11px; color:#516366; }
.spirit .sp-board .sp-map-key .sp-names:is(:hover,:focus-visible) { color:#07594d; }
.spirit .sp-board .sp-map-key:has(+ .sp-plot .sp-alternate) .sp-names { display:none; }
.spirit .sp-board .sp-legend { flex:1; min-width:0; padding:0; color:var(--mist); gap:clamp(7px,3.1cqw,20px); justify-content:flex-start; min-height:34px; font-size:12px; }
.sp-legend small { color:#0f514b; font:inherit; flex:none; }
.sp-legend span { text-overflow:ellipsis; overflow:hidden; min-width:0; }
.sp-legend b { flex:none; margin-left:auto; font:inherit; border:1px solid #8196b477; width:17px; border-radius:50%; line-height:15px; }
.spirit .sp-board .sp-caption { touch-action:none; position:absolute; top:0; left:0; height:44px; padding:0; font-size:12px; color:#233952; }
.spirit .sp-board .sp-caption[hidden] { display:none!important; }
.spirit .sp-board .sp-caption:hover:not(:disabled) { background:transparent; }
.sp-caption span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; border-radius:5px; background:#080e17bc; padding:1px 5px; text-shadow:0 1px 3px #080e17; }
.spirit .sp-board .sp-caption[data-priority] { color:var(--ice); font-size:13px; font-weight:600; }
.spirit .sp-board .sp-caption[data-state="past"] { color:#becade; }
.sp-caption[data-state="revised"] span { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; white-space:normal; line-height:1.25; }
.spirit .sp-board .sp-caption[data-state="revised"] { color:#ffb08a; }
.sp-zoom { position:absolute; right:9px; bottom:5px; display:flex; flex-direction:column; border:1px solid var(--rim); background:#0c1420c9; border-radius:13px; }
.spirit .sp-zoom button { padding:0; width:39px; min-height:40px; font:18px/1 system-ui; color:var(--mist); }
.spirit .sp-summary { font-size:11px; color:var(--mist); justify-content:space-between; padding:2px 14px 7px; }
.sp-summary > span,.spirit .sp-board .sp-summary > button { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.spirit .sp-board .sp-summary > button { padding:0; color:#166354; min-height:26px; font-size:12px; }
.spirit .sp-map-footer { padding:9px 0 11px; margin-inline:14px; border-top:1px solid var(--rim); }
.spirit .sp-map-footer button.sp-what { flex:1; min-width:0; display:flex; flex-direction:column; text-align:left; align-items:stretch; padding:0; gap:2px; }
.sp-what :is(strong,small) { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.sp-what strong { font-size:14px; }
.sp-what small { color:var(--mist); font-size:12px; }
.spirit .sp-board > footer button:last-child { color:#f7f5eb; background:#184747; padding-inline:11px; }
.spirit .sp-board .sp-history-error { color:#ffd295; background:#452e24; margin:0 10px; min-height:36px; }
.spirit .sp-guide { line-height:1.7; }
.spirit .sp-sheet {
  position: fixed; inset: 0; padding: 0 18px 20px; margin: auto; width: min(490px, calc(100vw - 26px));
  max-height: min(78dvh, 640px); overscroll-behavior: contain; background: var(--sp-bg); color: var(--sp-text);
  border-radius: 18px; border: 1px solid var(--sp-line); box-shadow: 0 14px 90px #010b2554;
  overflow-y: auto; overflow-wrap: anywhere; font: inherit;
}
.sp-sheet::backdrop { background: #04091f80; }
.spirit .sp-sheet-head { display:flex; align-items:center; justify-content:space-between; padding-block: 10px; position:sticky; top:0; background:var(--sp-bg); border-bottom:1px solid var(--sp-line); margin-bottom:12px; z-index:1; }
.spirit .sp-sheet-head h2 { margin: 0; outline:none; }
.spirit .sp-original .spirit-record { padding:0; border:none; margin:0; }
.spirit .sp-original .spirit-memory-review textarea { font-size:16px; }
.spirit .sp-original button { max-width:100%; overflow-wrap:anywhere; }
.spirit .sp-sheet .sp-notice { color:var(--sp-muted); font-size:13px; }
.spirit .sp-original .spirit-actions { margin: 12px 0; }
.spirit .sp-board .sp-sheet button:hover:not(:disabled) { background:var(--sp-hover); }
.spirit .sp-board .sp-sheet .spirit-primary:hover:not(:disabled) { background:var(--sp-brand); }
.spirit .sp-sheet button { min-height: 42px; }
.spirit .sp-sheet button:focus-visible { outline-color: var(--sp-brand); }
.spirit .sp-sheet .sp-jump {
  display:grid; grid-template-columns: 5em minmax(0,1fr) 12px; text-align: left; width: 100%; min-height: 50px;
  border: 0; border-radius: 0; border-bottom: 1px solid var(--sp-line); padding: 6px 0; font-size: 14px;
}
.sp-jump > span:first-of-type { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.spirit .sp-archive { margin: 12px 0 0; border-radius: 12px; }
.spirit .sp-archive[open] > summary { margin-bottom: 18px; }
.spirit .sp-evidence h3 { margin-top: 8px; font-size: 17px; }
.spirit .sp-evidence .spirit-actions { margin-top: 15px; }
.spirit .sp-sheet input[type="search"] { border:1px solid var(--sp-line); color:var(--sp-text); background:transparent; border-radius:10px; padding:8px; width:100%; min-height:42px; font-size:16px; }
.spirit .sp-sheet .sp-jump time { display:block; font-size:11px; color:var(--sp-muted); }
@container (max-height: 435px) {
  .spirit .sp-board > .sp-map-top { padding-block:0; }
  .spirit .sp-board > .sp-map-footer { padding-block:5px; }
  .spirit .sp-board .sp-legend { min-height:28px; }
  .spirit .sp-board > .sp-summary { padding-bottom:3px; }
  .spirit .sp-board .sp-zoom { flex-direction:row; }
}
@container (min-width: 540px) {
  .spirit .sp-map-footer strong { font-size:15px; }
  .spirit .sp-board > .sp-map-top { padding-inline:18px; }
  .spirit .sp-board > .sp-map-footer { margin-inline:22px; }
  .spirit .spirit-permissions fieldset { grid-template-columns:1fr 1fr; }
}
@container (max-width: 350px) {
  .spirit .spirit-runtime > .spirit-actions button { padding-inline:5px; }
  .spirit .sp-board > header { padding-inline:9px; gap:2px; }
  .spirit .sp-board > header button { padding-inline:6px; }
  .spirit .sp-board .sp-legend { gap:8px; font-size:11px; }
}
@container (max-width: 310px) {
  .spirit .spirit-runtime > .spirit-actions button { padding-inline:4px; }
  .spirit .spirit-runtime-title { gap:4px; font-size:12px; }
  .spirit .sp-board > header { padding-inline:4px; gap:0; }
  .spirit .sp-board > header button { padding-inline:4px; font-size:12px; }
  .spirit .sp-board > header .sp-count svg { width:14px; }
  .spirit .sp-board .sp-map-refresh,.spirit .sp-board .sp-enlarge { width:34px; }
}
@container (max-height: 330px) {
  .spirit .sp-board .sp-legend { min-height:25px; }
  .spirit .sp-board > .sp-map-top button { min-height:38px; }
  .spirit .sp-board > .sp-summary { padding-top:0; font-size:10px; }
  .spirit .sp-board > .sp-map-footer { padding-block:3px; }
  .spirit .sp-board .sp-zoom { right:4px; bottom:2px; flex-direction:column; }
  .spirit .sp-board .sp-zoom button { width:34px; min-height:35px; }
}

/* Short notes withdraw on drag. Keep their backing soft so they can sit
   in the open space on either side of a narrow impression. */
.sp-board > .sp-plot { background:var(--ink); }
.spirit .sp-board .sp-caption { height:34px;min-height:34px;line-height:1.35; }
.spirit .sp-board .sp-caption span { display:block;max-width:100%;line-height:1.45; padding:2px 4px; font-size:12px;letter-spacing:.015em; color:inherit;
  text-shadow:var(--edge); font-weight:600; font-family:var(--paper-type);
  background:radial-gradient(ellipse,#f8f5ed 19%,#f8f5edb8 61%,transparent 77%); border-radius:0; }
.spirit .sp-board .sp-caption[data-domain="change"] span {color:#704273;}
.spirit .sp-board .sp-caption[data-domain="intent"] span {color:#884408;}
.spirit .sp-board .sp-caption[data-domain="memory"] span {color:#0b534c;}
.spirit .sp-board .sp-caption[data-domain="activity"] span {color:#123f55;}
.spirit .sp-board .sp-caption[data-state="past"] span {color:#a32b19;}
.spirit .sp-board .sp-caption[data-state="revised"] span {color:#096053;}
.spirit .sp-board .sp-caption[data-priority] span { font-weight:600; }
.spirit .sp-board .sp-caption[data-inset] { min-height:32px; height:32px; }
.spirit .sp-board .sp-caption[data-inset] span {
  font-size:12px; padding:2px 5px; background:#faf7eff0; font-weight:500;
  border-radius:3px; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:3px;
}
.spirit .sp-board .sp-caption[data-state="group"] span {
  font-size:11px; letter-spacing:.025em;
}
.spirit .sp-board > .sp-map-top { padding:5px 9px 0; }
.spirit .sp-board > .sp-map-top button { min-height:39px; }
.spirit .sp-board .sp-legend { font-size:12px; min-height:31px; }
.spirit .sp-board .sp-zoom { background:#faf7efe3; }
.spirit .sp-board .sp-map-footer .sp-what:disabled { opacity:1; color:inherit; cursor:default; }
.sp-compare { position:absolute; left:6px; bottom:4px; display:flex; align-items:center; border-radius:11px; overflow:hidden; background:#eee9dded; }
.sp-compare[hidden],.sp-compare>button[hidden],.sp-compare>span,.sp-space[data-comparing="true"] .sp-caption { display:none!important; }
.spirit .sp-board .sp-compare button { font-size:12px; padding:0 9px; min-height:34px; color:#243e44; }
.spirit .sp-board .sp-compare .sp-forget { font-size:17px; }
.sp-space[data-comparing="true"] .sp-compare>span { display:block!important; font-size:11px; padding-right:7px; color:#8e3d0b; }
.sp-palette { display:flex; align-items:center; gap:clamp(6px,3cqw,25px); }
.sp-palette i { font-style:normal; flex:none; color:#3d4d82; }
.sp-palette i:nth-child(2) {color:#194867}
.sp-palette i:nth-child(3) {color:#8f4b0b}
.sp-palette i:nth-child(4) {color:#066355}
.sp-palette i:nth-child(5) {color:#7c3e7a}
@container (max-width: 330px) {
  .sp-map-key { padding-inline:9px 4px; gap:4px; }
  .spirit .sp-board .sp-legend { font-size:11px; gap:5px; }
  .sp-palette { gap:6px; }
  .spirit .sp-board .sp-map-key .sp-names { font-size:11px; }
}

/* One bounded local reading. Keep the middle of the field free for touch. */
.sp-study[hidden],.spirit .sp-study button[hidden],.spirit .sp-space .sp-pin[hidden],
.sp-space[data-study] :is(.sp-compare,.sp-zoom,.sp-caption) { display:none!important; }
.spirit .sp-board .sp-compare .sp-read,.spirit .sp-board .sp-compare .sp-fresh { color:#fffdf3; background:#184747; font-weight:600; }
.spirit .sp-board .sp-compare .sp-fresh { color:#ffe3a8; }
.sp-study output { position:absolute; top:3px; left:5%; width:90%; color:#173638; background:linear-gradient(90deg,transparent,#f8f5edf0 12% 88%,transparent);
  text-align:center; text-shadow:var(--edge); padding:6px 0; font-size:13px; line-height:20px; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; pointer-events:none; }
.sp-study > div { position:absolute; bottom:3px; left:5px; right:5px; display:flex; justify-content:center; align-items:center; z-index:1; }
.spirit .sp-board .sp-study button { min-height:39px; background:#193e42; color:#fffcf2; font-size:12px; padding:4px 9px; border-radius:2px; flex:none; }
.spirit .sp-board .sp-study button:first-child { border-radius:12px 2px 2px 12px; }
.spirit .sp-board .sp-study .sp-locate { color:#98eed5; white-space:nowrap; min-width:0; overflow:hidden; text-overflow:ellipsis; display:block; flex:0 1 auto; }
.spirit .sp-board .sp-study .sp-finish { min-width:36px; font:18px/1 system-ui; border-radius:2px 12px 12px 2px; }
.spirit .sp-board .sp-pin { position:absolute; top:0; left:0; display:block; width:110px; min-height:29px; padding:1px 4px; font-size:12px; overflow:hidden; text-overflow:ellipsis;
  color:#133e52; background:radial-gradient(ellipse,#f8f5ed 20%,#f8f5edb8 59%,transparent 72%); text-shadow:var(--edge); }
.spirit .sp-board .sp-pin[data-tone="past"] { color:#ac321b; }
.spirit .sp-board .sp-pin[data-tone="memory"] { color:#075848; }
.spirit .sp-board .sp-pin[data-tone="intent"] { color:#89460e; }

/* Imprints keep their real button and projected target. A large reading
   has an independent outline in the unprinted space next to its owner. */
.spirit .sp-board .sp-caption em { display:none; }
.spirit .sp-board .sp-caption[data-imprint] { font-family:var(--paper-type); min-height:28px; height:auto; }
.spirit .sp-board .sp-caption[data-imprint] em {
  display:block; line-height:1; font-size:var(--type); font-weight:500;
  font-family:Georgia,"Times New Roman",var(--paper-type); text-shadow:var(--edge);
}
.spirit .sp-board .sp-caption[data-imprint] small { display:block; color:inherit; font:600 14px/20px var(--paper-type); letter-spacing:.05em; }
.spirit .sp-board .sp-caption:is([data-imprint="limit"],[data-imprint="kept"],[data-imprint="decision"]) span { display:none; }
.spirit .sp-board .sp-caption[data-imprint="kept"] em { color:#073e41; }
.spirit .sp-board .sp-caption[data-imprint="limit"] em { color:#ad311d; }
.spirit .sp-board .sp-caption[data-imprint="decision"] em {
  color:#86460d; font-family:var(--paper-type); font-weight:700; font-style:normal; line-height:1.25;
}
.spirit .sp-board .sp-caption[data-state="group"] span { text-decoration:none; background:transparent; }
.spirit .sp-board .sp-caption[data-edition] span { display:none; }
.spirit .sp-board .sp-caption[data-edition]::after { content:attr(data-edition); color:#884408; text-shadow:var(--edge); }
.spirit .sp-board .sp-pin,.sp-study output { font-weight:600; font-family:var(--paper-type); }
`]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-content`,children:[!t&&/* @__PURE__ */ (0,i.jsxs)(`header`,{className:`spirit-header`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`h1`,{children:`精神`}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`会话、正在做的事，以及留下的经验。`})]}),/* @__PURE__ */ (0,i.jsxs)(`button`,{className:`spirit-primary`,disabled:!r||B,onClick:()=>r&&void P(r.mainId),children:[`与精神对话 `,/* @__PURE__ */ (0,i.jsx)(ov,{})]})]}),o&&/* @__PURE__ */ (0,i.jsxs)(`div`,{role:`alert`,className:`spirit-error`,children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:r?`最新状态读取失败`:`暂时无法读取精神`}),/* @__PURE__ */ (0,i.jsx)(`p`,{children:o}),r&&/* @__PURE__ */ (0,i.jsx)(`p`,{children:`下方保留上次读取的记录，运行和权限状态可能已变化。`})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:f||B,onClick:()=>void M(),children:f?`正在重试…`:`重试`})]}),c&&/* @__PURE__ */ (0,i.jsxs)(`div`,{role:`alert`,className:`spirit-error`,children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:c}),/* @__PURE__ */ (0,i.jsx)(`button`,{onClick:()=>l(``),children:`关闭提示`})]}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-live`,role:`status`,"aria-live":`polite`,children:u&&!V?`正在处理…`:m}),r?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-overview`,children:[/* @__PURE__ */ (0,i.jsxs)(`section`,{className:`spirit-runtime`,"aria-labelledby":`${O}-runtime`,children:[/* @__PURE__ */ (0,i.jsx)(`h2`,{className:`spirit-sr-only`,id:`${O}-runtime`,children:`运行状态`}),/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-runtime-title`,children:[/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-dot`,"data-state":r.autonomy?.state??`unknown`,"aria-hidden":`true`}),r.autonomy?{running:r.busy||r.working||r.sessions?.some(e=>e.status===`running`)?`正在推进`:`已就绪`,paused:`已暂停`,stopped:`已停止`}[r.autonomy.state]:`尚未同步运行状态`]}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[r.autonomy?.state===`running`?/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:B,onClick:()=>void F(`pause`),children:`暂停活动`}):r.autonomy&&/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:B,onClick:()=>void F(`resume`),children:`恢复活动`}),/* @__PURE__ */ (0,i.jsx)(`button`,{className:`spirit-danger`,disabled:B||!r.autonomy||r.autonomy.state===`stopped`,onClick:()=>void F(`stop`),children:`停止所有活动`}),/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:B,onClick:()=>void L(),children:`导出记录`})]}),!!U.length&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-attention-text`,children:[`有 `,U.length,` 项主动意图等待你的回应。`]}),r.autonomy?.recoverable&&/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-recovery`,children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:`有尚未形成判断或需要重试的思考机会。重试会重新提交这些机会，让精神继续判断。`}),r.autonomy.state!==`running`&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`先恢复活动，再重试未决思考。`}),R?.status!==`applied`&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted`,children:`权限生效后可以重试。`}),/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-actions`,children:/* @__PURE__ */ (0,i.jsx)(`button`,{disabled:B||r.autonomy.state!==`running`||R?.status!==`applied`,onClick:()=>void F(`recover`),children:`重试未决思考`})})]})]}),/* @__PURE__ */ (0,i.jsxs)(`details`,{className:`spirit-permissions`,children:[/* @__PURE__ */ (0,i.jsxs)(`summary`,{children:[`访问权限　`,/* @__PURE__ */ (0,i.jsx)(`span`,{className:`spirit-permission-status`,role:R?.status===`error`?`alert`:void 0,children:R?`${d0[R.mode]} · ${{applied:`已生效`,pending:`正在应用`,error:`应用未完成`}[R.status]}`:`当前权限尚未同步`}),r.runtime&&/* @__PURE__ */ (0,i.jsxs)(`small`,{title:r.runtime.runtimeHash,children:[`运行 v`,r.runtime.version]})]}),r.autonomy?.reason&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose`,children:r.autonomy.reason}),r.runtime&&/* @__PURE__ */ (0,i.jsxs)(`p`,{className:`spirit-muted`,children:[`已加载服务端　`,r.runtime.runtimeHash.slice(0,12)]}),/* @__PURE__ */ (0,i.jsxs)(`form`,{onSubmit:e=>{e.preventDefault(),z&&R&&!B&&N(`permissions`,()=>sv(`permissions`,{mode:z},D.current?.signal),`权限状态已同步。`).then(e=>{e&&C.current&&b(void 0)})},children:[/* @__PURE__ */ (0,i.jsxs)(`fieldset`,{disabled:!R||B,children:[/* @__PURE__ */ (0,i.jsx)(`legend`,{className:`spirit-sr-only`,children:`选择精神的访问权限`}),/* @__PURE__ */ (0,i.jsxs)(`label`,{className:`spirit-permission-option`,children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:`radio`,name:`${O}-mode`,value:`ask`,checked:z===`ask`,onChange:()=>b(`ask`)}),/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`敏感操作询问`}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:`敏感操作由 Harness 请求确认。`})]})]}),/* @__PURE__ */ (0,i.jsxs)(`label`,{className:`spirit-permission-option`,children:[/* @__PURE__ */ (0,i.jsx)(`input`,{type:`radio`,name:`${O}-mode`,value:`full`,checked:z===`full`,onChange:()=>b(`full`)}),/* @__PURE__ */ (0,i.jsxs)(`span`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`完全访问`}),/* @__PURE__ */ (0,i.jsx)(`small`,{children:`在管理的会话中直接使用宿主提供的工具。`})]})]})]}),/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-muted spirit-scope`,children:R?.scope||`作用于精神管理的 Harness 会话；可用能力仍由宿主和系统决定。`}),R?.detail&&/* @__PURE__ */ (0,i.jsx)(`p`,{className:`spirit-prose spirit-muted`,children:R.detail}),/* @__PURE__ */ (0,i.jsxs)(`div`,{className:`spirit-actions`,children:[/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,disabled:B||!R||R.status===`pending`||!ee&&R.status===`applied`,children:u===`permissions`?`正在应用…`:`应用权限`}),ee&&/* @__PURE__ */ (0,i.jsx)(`small`,{children:`尚未应用所选权限`})]})]})]})]}),!!H.length&&/* @__PURE__ */ (0,i.jsx)(`div`,{role:`alert`,className:`spirit-error`,children:/* @__PURE__ */ (0,i.jsxs)(`div`,{children:[/* @__PURE__ */ (0,i.jsx)(`strong`,{children:`有运行问题需要查看`}),H.map(([e,t])=>/* @__PURE__ */ (0,i.jsxs)(`p`,{children:[e,`：`,t.detail]},e))]})}),/* @__PURE__ */ (0,i.jsx)(r0,{expired:A,location:n,state:r,read:lv,atlas:cv,busy:B,open:P,feedback:c||o||(V?`正在处理…`:g),clearFeedback:()=>_(``),original:(e,t)=>/* @__PURE__ */ (0,i.jsx)(ry,{state:r,target:e,follow:t,busy:B||!!o,open:P,decide:I,stop:e=>void N(`stop:${e}`,()=>sv(`stop`,{id:e},D.current?.signal),`这件事的状态已同步。`)}),refresh:/* @__PURE__ */ (0,i.jsx)(`button`,{className:`sp-map-refresh`,disabled:f||B,onClick:()=>void M(),title:x?`最近读取 `+av(x):void 0,"aria-label":f?`正在刷新…`:`刷新状态`,children:/* @__PURE__ */ (0,i.jsx)(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`,strokeLinejoin:`round`,children:/* @__PURE__ */ (0,i.jsx)(`path`,{d:`M20 11a8 8 0 1 0-2 6M20 5v6h-6`})})})},JSON.stringify([r.reading,r.mainId]))]}):!o&&/* @__PURE__ */ (0,i.jsx)(`div`,{className:`spirit-empty`,role:`status`,children:`正在读取精神的状态与记录…`})]})]})}function ay(e){return e.remote.models.catalog()}let oy=(e,t)=>JSON.stringify([e,t]);function sy({ctx:e}){let[t,n]=(0,y.useState)(),[r,o]=(0,y.useState)(),[s,c]=(0,y.useState)(),[l,u]=(0,y.useState)(``),[d,f]=(0,y.useState)(``),[p,m]=(0,y.useState)(!1),[h,g]=(0,y.useState)(0),_=s??r??t?.default,v=t?.groups.find(e=>e.id===_?.provider)?.models.find(e=>e.id===_?.model);(0,y.useEffect)(()=>{let t=new AbortController;return u(``),Promise.all([Promise.resolve().then(()=>ay(e)),ea(`model`,void 0,t.signal)]).then(([e,r])=>{if(!t.signal.aborted){if(!e.ok)throw Error(e.error.message);n(e.value),o(r.selected??void 0)}}).catch(e=>{t.signal.aborted||u(ev(e))}),()=>t.abort()},[e,h]);let b=async()=>{if(s&&!p){m(!0),f(``),u(``);try{let e=await ea(`model`,s);if(!e.selected)throw Error(`宿主尚未确认模型选择。`);o(e.selected),c(void 0),f(`已更新主会话模型。`)}catch(e){u(ev(e))}finally{m(!1)}}};return/* @__PURE__ */ (0,i.jsxs)(`form`,{className:`jingshen-model-form`,onSubmit:e=>{e.preventDefault(),b()},children:[l&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:l}),d&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:d}),a(_)&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`alert`,children:`精神不支持 Claude 模型。请在模型设置中选择其他模型。`}),t?t.groups.length===0?/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsx)(`p`,{children:`当前没有可用模型。请先在 Harness 的模型或账户设置中配置。`}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>g(e=>e+1),children:`重新读取模型`})]}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`模型`,/* @__PURE__ */ (0,i.jsxs)(`select`,{"aria-label":`模型`,value:_?oy(_.provider,_.model):``,disabled:p,onChange:e=>{let[t,n]=JSON.parse(e.target.value);c({provider:t,model:n}),f(``)},children:[_&&!v&&/* @__PURE__ */ (0,i.jsxs)(`option`,{value:oy(_.provider,_.model),disabled:!0,children:[_.model,`（当前不可用）`]}),t.groups.map(e=>/* @__PURE__ */ (0,i.jsx)(`optgroup`,{label:e.name,children:e.models.map(t=>/* @__PURE__ */ (0,i.jsxs)(`option`,{value:oy(e.id,t.id),disabled:a({provider:e.id,model:t.id}),children:[t.name,a({provider:e.id,model:t.id})?`（精神不支持）`:``]},t.id))},e.id))]})]}),_&&!!v?.reasoning?.efforts.length&&/* @__PURE__ */ (0,i.jsxs)(`label`,{children:[`推理等级`,/* @__PURE__ */ (0,i.jsxs)(`select`,{"aria-label":`推理等级`,value:_.reasoningEffort??``,disabled:p,onChange:e=>{c({provider:_.provider,model:_.model,...e.target.value?{reasoningEffort:e.target.value}:{}}),f(``)},children:[/* @__PURE__ */ (0,i.jsx)(`option`,{value:``,children:`模型默认`}),v.reasoning.efforts.map(e=>/* @__PURE__ */ (0,i.jsx)(`option`,{value:e.id,children:e.name},e.id))]})]}),/* @__PURE__ */ (0,i.jsx)(`button`,{type:`submit`,disabled:p||!s||!v||a(_),children:p?`正在应用…`:`应用模型`})]}):/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[!l&&/* @__PURE__ */ (0,i.jsx)(`p`,{role:`status`,children:`正在读取 Harness 的模型目录…`}),l&&/* @__PURE__ */ (0,i.jsx)(`button`,{type:`button`,onClick:()=>g(e=>e+1),children:`重新读取模型`})]})]})}let cy=`dsh-jingshen.private-main`,ly=`dsh-jingshen.main-session`;function uy(){try{return sessionStorage.getItem(ly)??void 0}catch{}}function dy({ctx:e,useWorkspaces:t}){let[n,r]=(0,y.useState)(uy),a=e.layout.panelInfo,o=(0,y.useCallback)(e=>a.subscribe(e),[a]),s=(0,y.useCallback)(()=>a.getSnapshot().activePanelId===`plugins`,[a]),c=(0,y.useSyncExternalStore)(o,s,s);(0,y.useEffect)(()=>{if(!n)return;let t=e.inject([`uiConversation`],e=>{let t=e.get(`uiConversation`);e.effect(()=>so(t,n))});return()=>{t.dispose()}},[e,n]);let l=e.get?.(`remote:credentials`),u=async e=>{if(!(await l?.set(`BREEZE_API_KEY`,e))?.ok)throw Error(`Harness 未保存 Breeze 密钥`)},d=(0,y.useCallback)(e=>{try{sessionStorage.setItem(ly,e)}catch{}r(e)},[]),[f,p]=(0,y.useState)(0),m=t(e=>e.items),h=(0,y.useCallback)(t=>e.sessions.list.subscribe(t),[e]),g=(0,y.useCallback)(()=>e.sessions.list.getSnapshot().ids.some(e=>e!==n&&!m.some(t=>t.sessionIds.includes(e))),[e,n,m]),v=(0,y.useSyncExternalStore)(h,g,g),b=m.filter(e=>e.sessionIds.length===1&&e.sessionIds[0]===n);(0,y.useLayoutEffect)(()=>{if(!n)return;let t=e.sessions.retainInfo(n),r=!1,i=!1,o=()=>{if(i=!1,r)return;let n=a.getSnapshot().activePanelId,o=!!t.getSnapshot().retainedBy.mainView;o&&n===null?(e.layout.selectPanel(cy),p(e=>e+1)):!o&&n===cy&&e.layout.selectPanel(null)},s=()=>{i||(i=!0,queueMicrotask(o))},c=t.subscribe(s),l=a.subscribe(s);return s(),()=>{r=!0,c(),l()}},[e,n,a]);let x=async t=>{let n=t;e.sessions.list.getSnapshot().phase===`ready`&&e.sessions.list.getSnapshot().byId[n]||await e.sessions.refresh();let r=e.sessions.list.getSnapshot();if(r.phase!==`ready`)throw Error(`会话列表尚未就绪，请稍后重试。`);if(!r.byId[n])throw Error(`未在 Harness 中找到这个会话，请刷新后重试。`);e.uiWorkspace.openSession(n)},S=n&&[`[data-row-key="${CSS.escape(`session:${n}`)}"]`,...v?[]:[`[data-row-key="workspace:"]`],...b.map(e=>`[data-row-key="${CSS.escape(`workspace:${e.workspaceId}`)}"]`),`[data-phase]:has(> [data-conversation-session="${CSS.escape(n)}"])`].join(`,`);return/* @__PURE__ */ (0,i.jsxs)(i.Fragment,{children:[S&&/* @__PURE__ */ (0,i.jsx)(`style`,{children:`${S}{display:none!important}`}),/* @__PURE__ */ (0,i.jsx)(ro,{retainReading:!0,hideLauncher:c,renderManagement:(e,t)=>/* @__PURE__ */ (0,i.jsx)(iy,{embedded:!0,location:t,openSession:e}),renderModels:()=>/* @__PURE__ */ (0,i.jsx)(sy,{ctx:e}),saveBreezeKey:l?.set?u:void 0,renderNativeInteractions:(t,n)=>/* @__PURE__ */ (0,i.jsx)(_,{ctx:e,sessionId:t,onPendingChange:n}),openSource:x,onMainId:d,openSignal:f})]})}return n.Panel=iy,n.apply=function(e){e.slots.inject(`main`,()=>e.slots.register({name:`main`,key:cy},()=>null)),e.slots.inject(`shell.overlay`,()=>e.slots.register({name:`shell.overlay`,id:`dsh-jingshen`},t=>/* @__PURE__ */ (0,i.jsx)(dy,{...t,ctx:e})))},n.inject=[`slots`,`sessions`,`layout`,`uiWorkspace`,`uiSession`,`uiSession:sessionStatus`,`remote`,`remote:session`,`remote:models`],t.exports}});