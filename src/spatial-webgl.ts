import type { Scene, View } from './spatial-geometry.ts'
import { pointerRay } from './spatial-camera.ts'
import { Face, focusSurface, hitSurface, limit, stride } from './spatial-surface.ts'

const header=`#version 300 es
precision highp float;
layout(location=0) in vec4 site;
layout(location=1) in vec4 dir;
layout(location=2) in vec4 ink;
layout(location=3) in vec2 ids;
uniform vec4 camera;
uniform vec3 target;
uniform vec4 screen;
uniform vec2 focus;
uniform bool wide;
`
const projection=`void main() {
  mat3 rot=mat3(camera.y, camera.x*camera.z,-camera.x*camera.w,0.,camera.w,camera.z,
                camera.x,-camera.y*camera.z,camera.y*camera.w);
  if(wide) rot=rot*mat3(0.,-1.,0.,1.,0.,0.,0.,0.,1.);
  vec3 p=rot*(site.xyz-target);
  float z=screen.w-p.z;
  float nearPlane=.009, farPlane=100.;
  gl_Position=vec4(p.xy*screen.z*2./screen.xy,(z*(farPlane+nearPlane)-2.*farPlane*nearPlane)/(farPlane-nearPlane),z);
`
const markVertex=header+`
flat out vec4 glyph;
flat out vec3 color;
uniform float maxSize;
`+projection+`
  float dpr=focus.x;
  vec3 unitAxis=rot*dir.xyz;
  vec2 axis=unitAxis.xy+unitAxis.z*p.xy/max(.001,z);
  float len=length(axis);
  vec2 a=len>.0001?axis/len:vec2(1.,0.);
  float size=site.w*screen.z/max(.001,z);
  bool edge=ink.w==${Face.direction}.;
  bool here=focus.y>0. && (ids.x==focus.y || ids.y==focus.y);
  bool selected=here && !edge;
  float w=max(.96*dpr,min(size*clamp(len,.4,1.),(edge?3.8:10.)*dpr));
  float h=max(.51*dpr,min(size*.29,(edge?.9:2.4)*dpr));
  if(selected){w=max(w,dpr*6.);h=max(h,dpr*2.);}
  gl_PointSize=min(maxSize,ceil(2.*(w+.48*h)));
  glyph=vec4(a,.5*gl_PointSize/vec2(w,h));
  float shade=clamp(.65+p.z*.21,.27,.95);
  if(focus.y>0.) shade*=here?1.25:.46;
  color=ink.rgb*shade+vec3(selected?.23:0.);
}
`
const markFragment=`#version 300 es
precision highp float;
flat in vec4 glyph;
flat in vec3 color;
out vec4 frag;
void main() {
  vec2 pixel=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y)*2.;
  vec2 q=vec2(dot(pixel,glyph.xy),dot(pixel,vec2(-glyph.y,glyph.x)))*glyph.zw;
  if(abs(q.y)>1. || abs(q.x-.24*q.y)>1.) discard;
  frag=vec4(color*(.95+.20*q.y),1.);
}
`
const vertex=header+`out vec3 paint;
out vec3 normal;
out vec2 uv;
flat out float kind;
flat out float pinned;
flat out float emphasis;
const int contextFace=${Face.context};
`+projection+`  uv=vec2(site.w,dir.w);
  normal=rot*dir.xyz;
  kind=ink.w;
  int k=int(kind);
  bool selected=focus.y>0. && ids.x==focus.y;
  bool local=selected || (focus.y>0. && ids.y==focus.y);
  pinned=selected && ids.y==0.?1.:0.;
  float dpr=focus.x;
  if(k==contextFace) {
    vec2 axis=normal.xy+normal.z*p.xy/max(.001,z);
    float len=length(axis);
    vec2 b=len>.0001?vec2(-axis.y,axis.x)/len:vec2(0.,1.);
    gl_Position.xy+=b*uv.x*dpr*(local?.93:.63)*(2.*z/screen.xy);
  }
  emphasis=focus.y>0. && !local && k!=contextFace?.58:1.;
  float shade=clamp(1.+p.z*.24,.34,1.15);
  if(focus.y>0.) shade*=local?(k==contextFace?.90:1.16):(k==contextFace?.34:.64);
  paint=ink.rgb*shade;
}
`
const fragment=`#version 300 es
precision highp float;
in vec3 paint;
in vec3 normal;
in vec2 uv;
flat in float kind;
flat in float pinned;
flat in float emphasis;
out vec4 color;
void main() {
  int k=int(kind);
  float u=uv.x,t=uv.y;
  if(k==${Face.context}) {
    float spacing=clamp(fwidth(t)*11.,.032,.25);
    if(fract(t/spacing)>.52) discard;
    color=vec4(paint*.68,1.);
    return;
  }
  if(k==${Face.proposal} && fract(t*11.)>.60) discard;
  vec3 n=normalize(normal);
  if(n.z<0.)n=-n;
  vec3 light=normalize(vec3(-.48,.83,.74));
  float diffuse=max(.0,dot(n,light));
  float sheen=pow(max(.0,dot(n,normalize(light+vec3(.0,.0,1.)))),14.);
  float rim=pow(1.-n.z,2.);
  float spec=.13*sheen+.12*rim;
  float edge=1.-smoothstep(0.,max(.055,fwidth(u)*1.35),1.-abs(u));
  float glow=pow(abs(u),5.);
  vec3 c=paint*(.18+.32*diffuse+.11*u+.22*glow)+vec3(.81,.94,1.)*spec;
  float boundary=smoothstep(.04,.32,abs(t-.5));
  float side=pow(max(0.,.5+.5*u),3.);
  c+=paint*side*.32+edge*(paint*.69+vec3(.15));
  c*=.72+.28*boundary;
  c+=paint*.28*pow(abs(t*2.-1.),6.);
  if(k==${Face.record}) {
    float ridge=1.-smoothstep(0.,max(.043,fwidth(t)*1.30),abs(t-.5));
    c=paint*(.24+.31*diffuse+.18*t+.64*ridge+.17*glow)+vec3(.15*ridge+.10*edge+spec*.76);
    if(pinned>0.) c+=vec3(.37,.34,.24)*(.48+ridge);
  } else if(k==${Face.cut}) {
    float tear=abs(abs(t-.5-.020*u)-.176);
    c=mix(c*.83,vec3(1.,.52,.34),1.-smoothstep(.009,max(.022,fwidth(t)*2.),tear));
  } else if(k==${Face.conflict} || k==${Face.limit}) {
    c=mix(c,vec3(1.,.54,.36),1.-smoothstep(.013,.05,abs(t-.5)));
  }
  color=vec4(c*emphasis,1.);
}
`
export function createCurrents(canvas:HTMLCanvasElement) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false})
  if(!gl) return
  const maxSize=gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] as number
  // Distant marks and full sections deliberately have separate fragment programs.
  function batch(points:boolean) {
    const program=gl!.createProgram()!
    function shader(type:number,code:string) {
      const s=gl!.createShader(type)!
      gl!.shaderSource(s,code);gl!.compileShader(s)
      if(!gl!.getShaderParameter(s,gl!.COMPILE_STATUS)) throw Error(gl!.getShaderInfoLog(s)??'WebGL')
      gl!.attachShader(program,s);gl!.deleteShader(s)
    }
    shader(gl!.VERTEX_SHADER,points?markVertex:vertex);shader(gl!.FRAGMENT_SHADER,points?markFragment:fragment)
    gl!.linkProgram(program)
    if(!gl!.getProgramParameter(program,gl!.LINK_STATUS)) throw Error(gl!.getProgramInfoLog(program)??'WebGL')
    const uniforms=['camera','target','screen','focus','wide'].map(name=>gl!.getUniformLocation(program,name)!)
    gl!.useProgram(program)
    if(points) gl!.uniform1f(gl!.getUniformLocation(program,"maxSize"),maxSize)
    const vao=gl!.createVertexArray(),buffer=gl!.createBuffer()
    gl!.bindVertexArray(vao)
    gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer)
    for(let i=0;i<4;i++){
      gl!.enableVertexAttribArray(i); gl!.vertexAttribPointer(i,i===3?2:4,gl!.FLOAT,false,stride*4,i*16)
    }
    let size=0
    return {
      set(data:Float32Array){
        size=data.length/stride
        gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer)
        gl!.bufferData(gl!.ARRAY_BUFFER,data,gl!.STATIC_DRAW)
      },
      draw(view:View,focal:number){
        if(!size)return
        const {width,height,dpr,yaw,pitch,distance,target}=view
        const w=gl!.drawingBufferWidth,h=gl!.drawingBufferHeight
        gl!.useProgram(program)
        gl!.uniform4f(uniforms[0]!,Math.sin(yaw),Math.cos(yaw),Math.sin(pitch),Math.cos(pitch))
        gl!.uniform3fv(uniforms[1]!,target)
        gl!.uniform4f(uniforms[2]!,w,h,Math.min(w,h)*1.17,distance)
        gl!.uniform2f(uniforms[3]!,dpr,focal)
        gl!.uniform1i(uniforms[4]!,width>height*1.24?1:0)
        gl!.bindVertexArray(vao)
        if(points) gl!.drawArraysInstanced(gl!.POINTS,0,size,1)
        else gl!.drawArrays(gl!.TRIANGLES,0,size)
      },
      dispose(){ gl!.deleteBuffer(buffer);gl!.deleteVertexArray(vao);gl!.deleteProgram(program) }
    }
  }
  const body=batch(false),marks=batch(true)
  let base:Float32Array, visible:Float32Array
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(.031,.053,.091,1)
  let scene:Scene,focused:string|undefined,hasDistant=false
  return {
    set(s:Scene,mesh:Float32Array,remote:Float32Array) {
      scene=s;visible=base=mesh;body.set(mesh);marks.set(remote)
      hasDistant=remote.length>0
      focused=undefined
    },
    hit(view:View,x:number,y:number,key?:string) {
      const {origin,ray}=pointerRay(view,x,y)
      const id=hitSurface(visible,origin,ray,key?scene.byKey.get(key)?.index:0)
      return scene.nodes[id-1]
    },
    draw(view:View,selection?:string){
      const {width,height,dpr}=view
      const w=Math.round(width*dpr),h=Math.round(height*dpr)
      if(!w || !h || !scene) return
      if(canvas.width!==w) canvas.width=w
      if(canvas.height!==h) canvas.height=h
      gl.viewport(0,0,w,h)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      const node=selection?scene.byKey.get(selection):undefined
      if(hasDistant && selection!==focused) {
        focused=selection
        visible=base
        if(node && (scene.links.length>limit || node.independent)) {
          const detail=focusSurface(scene,node)
          if(detail.length) {
            visible=new Float32Array(base.length+detail.length)
            visible.set(base);visible.set(detail,base.length)
          }
        }
        body.set(visible)
      }
      marks.draw(view,node?.index??0);body.draw(view,node?.index??0)
    },
    dispose(){
      marks.dispose();body.dispose()
    }
  }
}
