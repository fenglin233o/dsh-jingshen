import { assemble, STRIDE, triangleAt } from './joint-shape.ts'
import { lens, pointerRay, type View } from './spatial-camera.ts'
import { bankAt, type Scene } from './joint-layout.ts'

const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 site;
layout(location=1) in vec3 dir;
layout(location=2) in vec3 ink;
layout(location=3) in vec3 param;
layout(location=4) in vec4 attrs;
layout(location=5) in float identifier;
uniform vec4 camera;
uniform vec3 target;
uniform vec4 screen;
uniform bool wide;
out vec3 normal;
out vec3 tint;
out vec3 uv;
out vec3 eye;
out vec4 trim;
flat out float item;
void main(){
  mat3 rot=mat3(camera.y, camera.x*camera.z,-camera.x*camera.w,0.,camera.w,camera.z,
                camera.x,-camera.y*camera.z,camera.y*camera.w);
  if(wide) rot=rot*mat3(0.,-1.,0.,1.,0.,0.,0.,0.,1.);
  vec3 p=rot*(site-target);
  float z=screen.w-p.z;
  float nearPlane=.009, farPlane=500.;
  gl_Position=vec4(p.xy*screen.z*2./screen.xy,(z*(farPlane+nearPlane)-2.*farPlane*nearPlane)/(farPlane-nearPlane),z);
  normal=rot*dir;
  tint=ink;
  eye=vec3(-p.xy,z);
  uv=param;
  trim=attrs;
  item=identifier;
}`

const fragment=`#version 300 es
precision highp float;
in vec3 normal;
in vec3 tint;
in vec3 uv;
in vec3 eye;
in vec4 trim;
flat in float item;
out vec4 result;
uniform float focus;
uniform float distanceToTarget;

float line(float x, float c, float r) {
  float aa=max(.0008, fwidth(x)*.62);
  return 1.-smoothstep(r-aa,r+aa,abs(x-c));
}
void main(){
  vec3 n=normalize(normal),v=normalize(eye);
  if(dot(n,v)<0.)n=-n;
  vec3 r=reflect(-v,n);
  float face=max(.0,dot(n,v));
  float edge=pow(1.-face,3.);
  float sun=dot(n,normalize(vec3(-.52,.78,.49)));
  float sky=dot(n,normalize(vec3(.7,.73,.04)));
  float bounce=smoothstep(.0,1.,-n.y)*.19;
  float diffuse=.40+.50*smoothstep(-.46,1.,sun)+.11*max(0.,sky)+bounce;
  float strip=pow(max(0.,1.-abs(dot(r,vec3(.51,-.84,.18))+.51)),8.);
  float light=pow(max(0.,dot(r,normalize(vec3(-.48,.89,.18)))),15.);
  float right=pow(max(0.,dot(r,normalize(vec3(.92,.48,-.29)))),18.);
  vec3 spec=vec3(.95,.97,1.)*(.16*strip+.28*light+.23*right);
  spec+=vec3(.6,.86,1.)*(.23*edge+.07*max(.0,r.y));
  float state=round(trim.z);
  float effect=trim.x;
  float broken=step(.87,effect);
  float limited=step(.53,effect)-broken;
  float dock=trim.y;
  float front=abs(uv.z);
  float wall=1.-smoothstep(.82,.993,front);
  vec3 base=tint*(1.+.17*uv.x+.13*(uv.y-.5));
  base=mix(base,base*vec3(.53,.69,.78),wall);
  float border=1.-max(max(abs(uv.x),abs(2.*uv.y-1.)),front*.0);
  float lip=line(uv.z,.68,.035)*wall;
  float fold=state==5.?line(uv.x-.15*(2.*uv.y-1.),0.,.035):0.;
  if(state==4.) lip+=line(uv.z,-.22,.052)*wall;
  if(state==6.) lip=max(lip,line(uv.y,.91,.02));
  vec3 steel=mix(vec3(.44,.6,.72),vec3(.97,.95,.84),.75*max(0.,n.y)+.25*face);
  vec3 c=base*diffuse+spec;
  float depthLine=line(uv.z,-.72,.071);
  c=mix(c,vec3(.032,.09,.14),wall*(.62*depthLine+.22));
  c+=wall*line(uv.z,-.60,.012)*.33;
  c+=vec3(.035,.049,.051)*smoothstep(.93,1.,front);
  c-=vec3(.045)*line(border,.065,.008)*smoothstep(.93,1.,front);
  c=mix(c,vec3(.05,.11,.15),fold*.6);
  c=mix(c,steel+spec,clamp(lip,0.,1.)*.78);
  vec3 gold=vec3(1.,.73,.34);
  vec3 contact=mix(vec3(.84,.97,.89),vec3(1.,.49,.265),broken);
  if(limited>0.) contact=gold;
  c*=1.-.24*smoothstep(.78,.97,dock);
  float rim=line(dock,.982,.007);
  c=mix(c,contact*(.78+.25*diffuse)+spec,rim*.96);
  c=mix(c,contact*(.41+.57*diffuse+.26*uv.z)+spec,broken*smoothstep(.956,.994,dock));
  float count=round(trim.w);
  if(count>0.){
    float along=fract((.5+.5*uv.x)*count);
    float span=abs(along-.5);
    float slot=1.-smoothstep(.145,.177,span);
    float inset=smoothstep(.34,.92,dock)*slot;
    vec3 metal=mix(vec3(.5,.57,.58),vec3(1.,.88,.58),.49+.45*n.y);
    float faceLine=line(uv.z,.05,.08)+line(uv.z,.31,.014)+line(uv.z,-.21,.014);
    c=mix(c,metal*.48,faceLine*wall*.85);
    c=mix(c,mix(vec3(.03,.12,.13),metal,1.-broken),inset*.61*(1.-wall));
    c+=contact*(smoothstep(.57,.76,dock)*(.35*line(span,.158,.014)+.14*line(span,.203,.006)));
    c+=contact*.10*line(dock,.925,.01);
  }
  if(state==1.) {
    float opening=(1.-smoothstep(.35,.48,abs(uv.x)));
    c=mix(c,gold*(.91+.22*diffuse)+spec,opening*wall);
    c+=vec3(.15,.08,.03)*opening;
  }
  if(state==2.) c=mix(c,steel+spec,smoothstep(.92,.946,uv.y));
  if(state==3.) c+=vec3(.0,.17,.09)*line(border,.079,.022);
  float offset=max(0.,eye.z-distanceToTarget);
  float haze=1.-exp(-.27*max(0.,offset-.46));
  vec3 background=vec3(.057,.099,.156);
  c=mix(c,background,.84*haze);
  if(focus>.5) {
    if(item==focus)c+=vec3(.055,.085,.08)+.20*edge;
    else c=mix(c,background,.19);
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  result=vec4(c+.016*(grain-.5),1.);
}`
// During movement use the same surfaces, projection and contact states.
// Derivative-based polishing is kept out of the interactive GPU program.
const motionFragment=`#version 300 es
precision mediump float;
in highp vec3 normal;
in highp vec3 eye;
in highp vec4 trim;
in highp vec3 tint;
uniform highp float distanceToTarget;
out vec4 result;
void main(){
  vec3 n=normalize(normal);
  if(dot(n,eye)<0.)n=-n;
  float lum=.53+.48*max(0.,dot(n,vec3(-.48,.68,.53)));
  vec3 color=tint*lum;
  color=mix(color,vec3(1.,.51,.25),smoothstep(.92,.99,trim.y)*step(.8,trim.x));
  color+=.14*smoothstep(.94,.99,trim.y);
  float haze=smoothstep(.75,7.,eye.z-distanceToTarget);
  result=vec4(mix(color,vec3(.057,.099,.156),.75*haze),1.);
}`
export function createCurrents(canvas:HTMLCanvasElement){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:true,depth:true,preserveDrawingBuffer:false})!
  if(!gl)return
  const shader=(type:number,code:string)=>{
    const sh=gl.createShader(type)!
    gl.shaderSource(sh,code);gl.compileShader(sh)
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)!)
    return sh
  }
  function link(source:string){
    const program=gl.createProgram()!
    for(const sh of [shader(gl.VERTEX_SHADER,vertex),shader(gl.FRAGMENT_SHADER,source)]){
      gl.attachShader(program,sh);gl.deleteShader(sh)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)!)
    const loc=(name:string)=>gl.getUniformLocation(program,name)
    return {program,cam:loc('camera'),target:loc('target'),screen:loc('screen'),wide:loc('wide'),
      focus:loc('focus'),distance:loc('distanceToTarget')}
  }
  const full=link(fragment),lite=link(motionFragment)
  const vao=gl.createVertexArray()!,vert=gl.createBuffer()!,ind=gl.createBuffer()!
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,vert)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ind)
  for(let i=0;i<6;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,i===4?4:i===5?1:3,gl.FLOAT,false,STRIDE*4,i===5?64:i*12)
  }
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)
  let scene:Scene|undefined, length=0
  let active:ReturnType<typeof assemble>, front:ReturnType<typeof assemble>, drag:ReturnType<typeof assemble>, current=-1, detail=-1, quick=false
  // No catch-all point cloud. At close range rebuild only the chosen joint
  // and its immediate depth neighbours from the same model and coordinates.
  function select(view:View,key?:string,moving=false) {
    if(!scene)return
    const selected=key?scene.byKey.get(key):undefined
    const bank=bankAt(scene,view.target[2],key)
    const joint=selected&&selected.bank>0?selected.order:-1
    if(current===bank&&detail===joint&&quick===moving)return
    quick=moving
    current=bank;detail=joint
    if(bank===0){upload(moving?drag:front);return}
    const nearby=scene.banks.slice(bank,bank+2).flat()
    upload(assemble(nearby,joint,moving))
  }
  function upload({vertices:v,triangles:indices}:ReturnType<typeof assemble>){
    active={vertices:v,triangles:indices}
    gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
    length=indices.length
  }
  function render(view:View,key?:string){
    const {program,cam,target,screen,wide,focus,distance}=quick?lite:full
    gl.useProgram(program)
    const {width:w,height:h,yaw,pitch}=view
    const dpr=quick?Math.min(view.dpr,Math.sqrt(105000/(w*h)),1):view.dpr
    const W=Math.round(w*dpr),H=Math.round(h*dpr)
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    gl.viewport(0,0,W,H)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform4f(cam,Math.sin(yaw),Math.cos(yaw),Math.sin(pitch),Math.cos(pitch))
    gl.uniform3fv(target,view.target)
    gl.uniform4f(screen,w,h,lens(view),view.distance)
    gl.uniform1f(distance,view.distance)
    gl.uniform1i(wide,+(w>h*1.24))
    gl.uniform1f(focus,key?(scene?.byKey.get(key)?.i??-1)+1:0)
    gl.drawElements(gl.TRIANGLES,length,gl.UNSIGNED_INT,0)
  }
  return {
    set(next:Scene,geometry?:ReturnType<typeof assemble>,motion?:ReturnType<typeof assemble>){
      scene=next;current=detail=-1
      front=geometry??assemble(next.nodes.filter(n=>n.bank<=2))
      drag=motion??assemble(next.nodes.filter(n=>n.bank<=2),undefined,true)
    },
    draw(view:View,key?:string,moving=false){select(view,key,moving);render(view,key)},
    hit(view:View,x:number,y:number){
      if(!scene||!active)return
      const {ray,origin}=pointerRay(view,x,y)
      return scene.nodes[triangleAt(active,ray,origin)]
    },
    dispose(){
      gl.deleteVertexArray(vao);gl.deleteBuffer(vert);gl.deleteBuffer(ind);gl.deleteProgram(lite.program);gl.deleteProgram(full.program)
    },
  }
}
