import { stride, weave } from './history-weave.ts'
import type { Scene } from './history-space.ts'
import { lens, projector, type View } from './spatial-camera.ts'

type Contacts={nodes:number[];edges:number[]}
type Rotation=[number,number,number,number,number,number,number,number,number]
export type ReliefMotion=Contacts&{participants?:Contacts;previous?:Contacts;progress:number;direction:1|-1;live:boolean}

// The caller supplies the involved addresses and uses. There is no clock
// or playback inside the renderer. The ID pass uses the identical pose.
const vertex=`#version 300 es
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
`
const fragment=`#version 300 es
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
`
// Shared contacts move once, even when several branches have been chosen.
// The active part of a return arrives first at the previous receiving end.
export function movement(scene:Scene,step:ReliefMotion){
  const shifts=new Float32Array(24)
  const uses=step.edges.slice(0,6).map(i=>scene.edges[i])
  for(const [j,i] of step.nodes.slice(0,6).entries()){
    const p=scene.nodes[i]
    if(!p)continue
    const first=uses.some(e=>e?.a===i&&!e.context),last=uses.some(e=>e?.b===i&&!e.context)
    const phase=step.direction*((last?1:0)-(first?1:0))
    const time=Math.max(0,Math.min(1,step.progress))
    const arrival=.5+.185*phase
    const onset=Math.min(1,Math.max(0,1-Math.abs(time-arrival)/.52))
    const gain=onset*onset*(3-2*onset)*Math.sin(time*Math.PI)
    const retreat=p.state==='invalid'||p.state==='restricted'||p.state==='replaced'
    // Only the actual partner of this use can pull on a margin. In a
    // fork the common part stays put while the two ends part or settle.
    let dx=0,dy=0,count=0
    for(const e of uses){
      if(!e||e.context||e.a!==i&&e.b!==i)continue
      const q=scene.nodes[e.a===i?e.b:e.a]!
      const x=q.x-p.x,y=q.y-p.y,d=Math.hypot(x,y)||1
      dx+=x/d;dy+=y/d;count++
    }
    const h=p.radius*gain*(retreat?-.94:.92)*(step.live?1.18:1)
    const reach=count>1?.26/count:phase<0?.36:.64
    const lift=count>1?.19:.41
    shifts.set([(reach*dx-lift*Math.sin(p.angle))*h,(reach*dy+lift*Math.cos(p.angle))*h,h,i+1],4*j)
  }
  return shifts
}
export function createField(canvas:HTMLCanvasElement){
  const gl=canvas.getContext('webgl2',{alpha:true,depth:true,antialias:false,preserveDrawingBuffer:false,desynchronized:true})
  if(!gl)return
  const program=gl.createProgram()!,shaders:WebGLShader[]=[]
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,code);gl.compileShader(shader)
    shaders.push(shader)
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  // Submit both stages before the one synchronising link check. Fetch
  // individual compiler diagnostics only if linking actually failed.
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))
    throw Error([gl.getProgramInfoLog(program),...shaders.map(s=>gl.getShaderInfoLog(s))].filter(Boolean).join('\n'))
  gl.useProgram(program)
  gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.disable(gl.DITHER);gl.disable(gl.BLEND)
  // Reproducible, mipmapped grain. The same 192 KiB field is sampled
  // at two scales, independent of archive size, picking and frame time.
  const pigment=gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D,pigment)
  const grain=new Uint8Array(256*256*3)
  let seed=1942321
  for(let i=0;i<grain.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    grain[i]=seed>>>24
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,256,256,0,gl.RGB,gl.UNSIGNED_BYTE,grain)
  gl.generateMipmap(gl.TEXTURE_2D)
  const loc=(key:string)=>gl.getUniformLocation(program,key)
  const rot=loc('rot'),center=loc('center'),camera=loc('camera'),offset=loc('offset'),zoom=loc('zoom')
  const focus=loc('focus'),picking=loc('picking'),action=loc('action')
  const shifts=loc('shifts[0]'),usesA=loc('usesA'),usesB=loc('usesB')
  const previousNodes=loc('previousNodes'),previousUses=loc('previousUses')
  const motionIds=(a:WebGLUniformLocation|null,b:WebGLUniformLocation|null,ids?:number[])=>{
    const id=(i:number)=>(ids?.[i]??-2)+1
    gl.uniform3f(a,id(0),id(1),id(2));gl.uniform3f(b,id(3),id(4),id(5))
  }
  const vao=gl.createVertexArray()!,vertices=gl.createBuffer()!,elements=gl.createBuffer()!
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
  for(const [i,n,j] of [[0,3,0],[1,2,3],[2,4,5],[3,3,9],[4,4,12],[5,4,16]] as const){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,j*4)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements)
  // A tap may fall just outside a narrow facet of the same address. Read
  // the visible IDs in one small square, only on a tap. The centre wins
  // outright. Nearby samples must also belong to the tapped record area.
  const reach=9,size=reach*2+1,pixels=new Uint8Array(4*size*size)
  const target=gl.createFramebuffer()!,color=gl.createRenderbuffer()!,depth=gl.createRenderbuffer()!
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  for(const [attachment,format,rb] of [[gl.COLOR_ATTACHMENT0,gl.RGBA8,color],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24,depth]] as const){
    gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,format,size,size)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,rb)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  let scene:Scene|undefined,count=0,coarse=0,lastRender=''
  let previousFocus=-1,neighbours:number[]=[]
  let motion:ReliefMotion|undefined
  // Retain colour *and depth* of the unmoving part of a reading. The
  // advancing relief can pass behind an earlier use and emerge from it.
  // Rebuild on a change of pose or participants, never for elapsed time.
  let runs:Uint32Array=new Uint32Array(0),boxes:Float64Array=new Float64Array(0)
  const active:number[]=[]
  const attachment=()=>({fb:gl.createFramebuffer()!,color:gl.createRenderbuffer()!,depth:gl.createRenderbuffer()!})
  let layers:ReturnType<typeof attachment>[]=[]
  let cached='',partition='',storedWidth=0,storedHeight=0
  const releaseLayers=()=>{
    for(const layer of layers){
      gl.deleteFramebuffer(layer.fb);gl.deleteRenderbuffer(layer.color);gl.deleteRenderbuffer(layer.depth)
    }
    layers=[];storedWidth=storedHeight=0;cached=''
  }
  const allocate=(width:number,height:number)=>{
    if(!layers.length)layers=[attachment(),attachment()]
    else if(storedWidth===width&&storedHeight===height)return true
    for(const layer of layers){
      gl.bindFramebuffer(gl.FRAMEBUFFER,layer.fb)
      for(const [at,format,buffer] of [
        [gl.COLOR_ATTACHMENT0,gl.RGBA8,layer.color],
        [gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24,layer.depth],
      ] as const){
        gl.bindRenderbuffer(gl.RENDERBUFFER,buffer)
        gl.renderbufferStorage(gl.RENDERBUFFER,format,width,height)
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,buffer)
      }
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
        gl.bindFramebuffer(gl.FRAMEBUFFER,null)
        releaseLayers()
        return false
      }
    }
    storedWidth=width;storedHeight=height;cached=''
    return true
  }
  // Submit disjoint spans in one call where supported. Keep a bounded
  // scratch list even for a reading involving thousands of addresses.
  const multi=gl.getExtension('WEBGL_multi_draw')
  const sizes=new Int32Array(64),offsets=new Int32Array(64)
  let queued=0
  const submit=()=>{
    if(!queued)return
    if(queued===1)gl.drawElements(gl.TRIANGLES,sizes[0]!,gl.UNSIGNED_INT,offsets[0]!)
    else multi!.multiDrawElementsWEBGL(gl.TRIANGLES,sizes,0,gl.UNSIGNED_INT,offsets,0,queued)
    queued=0
  }
  const span=(start:number,end:number)=>{
    if(end<=start)return
    if(!multi){gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_INT,start*4);return}
    sizes[queued]=end-start;offsets[queued]=start*4
    if(++queued===sizes.length)submit()
  }
  const separate=(step:Contacts)=>{
    const moving=new Set(step.nodes.map(id=>id+1)),uses=new Set(step.edges.map(id=>id+1))
    active.length=0
    for(let i=0;i<runs.length;i+=4){
      if(moving.has(runs[i+1]!)||moving.has(runs[i+2]!)||uses.has(runs[i+3]!))
        active.push(runs[i]!,runs[i+4]??count)
    }
  }
  // Project a containing box, never just an address or its centre.
  // The farthest corner gives the largest possible half-width at depth.
  // Keep touching boxes, with headroom for float rounding in the shader.
  const visible=(view:View,m:Rotation)=>{
    const [x,y,z]=view.target,scale=.5/lens(view)
    const w=(view.width+2)*scale,h=(view.height+2)*scale
    const [xx,xy,xz,yx,yy,yz,zx,zy,zz]=m
    let start=0,previous=0
    for(let i=0;i<boxes.length;i+=7){
      const u=boxes[i+1]!-x,v=boxes[i+2]!-y,t=boxes[i+3]!-z
      const a=boxes[i+4]!,b=boxes[i+5]!,c=boxes[i+6]!
      const far=view.distance-(xz*u+yz*v+zz*t)+Math.abs(xz)*a+Math.abs(yz)*b+Math.abs(zz)*c+.0001
      if(far<0||
        Math.abs(xx*u+yx*v+zx*t)>far*w+Math.abs(xx)*a+Math.abs(yx)*b+Math.abs(zx)*c+.0001||
        Math.abs(xy*u+yy*v+zy*t)>far*h+Math.abs(xy)*a+Math.abs(yy)*b+Math.abs(zy)*c+.0001){
        if(previous>start)gl.drawElements(gl.TRIANGLES,previous-start,gl.UNSIGNED_INT,start*4)
        start=boxes[i]!
      }
      previous=boxes[i]!
    }
    if(count>start)gl.drawElements(gl.TRIANGLES,count-start,gl.UNSIGNED_INT,start*4)
  }
  const render=(view:View,key?:string,drag=false,hit?:[number,number])=>{
    if(!scene)return
    const {width:w,height:h,yaw,pitch}=view
    const s=Math.sin(yaw),c=Math.cos(yaw),a=Math.sin(pitch),b=Math.cos(pitch)
    const matrix:Rotation=w>h*1.24?[0,-b,-a,c,s*a,-s*b,s,-c*a,c*b]:[c,s*a,-s*b,0,b,a,s,-c*a,c*b]
    const ratio=drag?Math.min(1,view.dpr,Math.sqrt(152000/(w*h))):
      motion?Math.min(1.55,view.dpr,Math.sqrt(410000/(w*h))):view.dpr
    const W=Math.round(w*ratio),H=Math.round(h*ratio)
    if(!hit&&canvas.width!==W)canvas.width=W
    if(!hit&&canvas.height!==H)canvas.height=H
    gl.bindFramebuffer(gl.FRAMEBUFFER,hit?target:null)
    gl.viewport(0,0,hit?size:W,hit?size:H)
    gl.uniformMatrix3fv(rot,false,matrix)
    gl.uniform3fv(center,view.target)
    gl.uniform4f(camera,w,h,lens(view),view.distance)
    gl.uniform2f(offset,hit?1-2*hit[0]/w:0,hit?2*hit[1]/h-1:0)
    gl.uniform2f(zoom,hit?w/size:1,hit?h/size:1)
    const group=key&&!scene.byKey.has(key)?scene.layers?.findIndex(g=>g.key===key)??-1:-1
    const chosen=group>=0?scene.nodes.length+1+group:key?(scene.byKey.get(key)?.i??-1)+1:0
    gl.uniform1f(focus,chosen)
    gl.uniform1i(picking,+!!hit)
    gl.uniform4f(action,motion?.progress??0,motion?.direction??0,motion?.live?1:0,drag?1:0)
    if(motion){
      gl.uniform4fv(shifts,movement(scene,motion))
      motionIds(usesA,usesB,motion.edges)
      const item=(i:number)=>(motion!.previous?.nodes[i]??-2)+1
      const use=(i:number)=>(motion!.previous?.edges[i]??-2)+1
      gl.uniform4f(previousNodes,item(0),item(1),item(2),item(3))
      gl.uniform3f(previousUses,use(0),use(1),use(2))
    }else if(chosen){
      if(chosen!==previousFocus){
        previousFocus=chosen
        const local=scene.incident[chosen-1]??[]
        const direct=local.filter(e=>!e.context)
        const related=direct.length?direct:local
        // High-degree items keep all endpoints equally weighted instead
        // of arbitrarily preferring the first few in transmission order.
        neighbours=related.length>6?[]:related.map(e=>e.a===chosen-1?e.b:e.a)
      }
      motionIds(usesA,usesB,neighbours)
    }
    const both=gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT
    // The two colour/depth pairs serve a finite reading only. Once the
    // regular view is restored no idle frame or timer has to reclaim them.
    if(layers.length&&!motion&&!hit)releaseLayers()
    if(motion&&!drag&&!hit&&allocate(W,H)){
      const still=layers[0]!,composed=layers[1]!
      const group=motion.participants??motion
      const members=group.nodes+'/'+group.edges
      const signature=[w,h,yaw,pitch,view.distance,...view.target,members].join('/')
      if(cached!==signature){
        if(partition!==members){separate(group);partition=members}
        gl.bindFramebuffer(gl.FRAMEBUFFER,still.fb)
        gl.clear(both)
        gl.uniform1f(focus,-1)
        gl.uniform4f(action,0,0,0,0)
        let start=0
        for(let i=0;i<active.length;i+=2){span(start,active[i]!);start=active[i+1]!}
        span(start,count);submit()
        gl.uniform1f(focus,chosen)
        gl.uniform4f(action,motion.progress,motion.direction,motion.live?1:0,0)
        cached=signature
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,still.fb)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,composed.fb)
      gl.blitFramebuffer(0,0,W,H,0,0,W,H,both,gl.NEAREST)
      // The previous packed buffer stored the active runs from its end
      // backwards. Keep that order even for exactly coincident depths.
      for(let i=active.length-2;i>=0;i-=2)span(active[i]!,active[i+1]!)
      submit()
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,composed.fb)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
      gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      return
    }
    gl.clear(both)
    if(drag&&!hit&&coarse&&view.distance>=scene.fit*.36&&!(key&&scene.byKey.get(key)?.tile))
      gl.drawElements(gl.TRIANGLES,coarse,gl.UNSIGNED_INT,count*4)
    else if(drag&&!motion&&!hit&&boxes.length&&view.distance<scene.fit*.6)visible(view,matrix)
    else gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)
  }
  return {
    set(s:Scene,mesh=weave(s)){
      scene=s;lastRender='';motion=undefined;cached='';previousFocus=-1
      runs=mesh.runs;boxes=mesh.boxes
      partition='';active.length=0
      gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
      gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
      count=mesh.fullCount;coarse=mesh.indices.length-count
      canvas.dataset.triangles=String(count/3)
    },
    draw(view:View,key?:string,drag=false,step?:ReliefMotion){
      const token=[view.width,view.height,view.dpr,view.yaw,view.pitch,view.distance,...view.target,drag,key,step?.progress,step?.direction,step?.live,step?.nodes,step?.edges,step?.previous?.nodes,step?.previous?.edges].join('/')
      if(token===lastRender)return
      motion=step&&{...step,nodes:step.nodes.slice(0,6),edges:step.edges.slice(0,6)}
      render(view,key,drag);lastRender=token
    },
    hit(view:View,x:number,y:number){
      if(!scene||x<0||x>=view.width||y<0||y>=view.height)return
      render(view,undefined,false,[x,y])
      gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      const {nodes,layers}=scene
      const read=(i:number)=>{
        const id=pixels[i]!+256*pixels[i+1]!+65536*pixels[i+2]!-1
        return id<nodes.length?nodes[id]:layers?.[id-nodes.length]
      }
      const direct=read(4*reach*(size+1))
      if(direct)return direct
      if(motion)return
      const project=projector(view)
      let found,best=reach*reach+1
      for(let dy=-reach,i=0;dy<=reach;dy++)for(let dx=-reach;dx<=reach;dx++,i+=4){
        const d=dx*dx+dy*dy
        if(d>=best)continue
        const item=read(i)
        if(!item||!('i' in item))continue
        const q=project(item)
        if(q.depth<=0||Math.hypot(q.x-x,q.y-y)>Math.max(1.5,q.radius*.78))continue
        found=item;best=d
      }
      return found
    },
    dispose(){
      gl.bindVertexArray(null);gl.useProgram(null)
      gl.deleteVertexArray(vao);gl.deleteProgram(program);gl.deleteBuffer(vertices);gl.deleteBuffer(elements)
      gl.deleteTexture(pigment)
      releaseLayers()
      runs=new Uint32Array(0);boxes=new Float64Array(0);active.length=0
      gl.deleteFramebuffer(target);gl.deleteRenderbuffer(color);gl.deleteRenderbuffer(depth)
      scene=undefined
    },
  }
}
