'use strict';
const canvas=document.getElementById('world');
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
if(!gl){
  document.getElementById('fatal').hidden=false;
  throw Error('WebGL 2 unavailable');
}
function program(vs,fs) {
  const p=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
    const s=gl.createShader(type);
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p,s);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  return p;
}
const skyProgram=program(`
  out vec2 plane;
  void main(){
    plane=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
    gl_Position=vec4(plane,1.,1.);
  }`,`
  in vec2 plane;
  uniform vec3 forward, rightDir, upDir, sun, haze;
  uniform vec2 halfSize;
  uniform float lightness, clockTime;
  out vec4 pixel;
  float random(vec2 p) {return fract(sin(dot(p,vec2(23.41,113.141)))*4325.123);}
  void main(){
    vec3 dir=normalize(forward+rightDir*plane.x*halfSize.x+upDir*plane.y*halfSize.y);
    vec3 zenith=mix(vec3(.047,.075,.2),vec3(.025,.38,.84),lightness);
    vec3 sky=mix(haze,zenith,pow(clamp(dir.y*1.52,0.,1.),.58));
    float d=length(dir-sun);
    sky+=vec3(1.,.8,.45)*(.17*exp(-d*4.)+.38*exp(-d*14.));
    sky=mix(sky,vec3(1.,1.,.85),1.-smoothstep(.047,.051,d));
    float moon=length(dir+sun);
    sky+=vec3(.72,.91,1.)*(1.-smoothstep(.032,.036,moon)+.20*exp(-moon*13.));
    if(lightness<.8 && dir.y>0.){
      vec2 uv=dir.xz/(dir.y+.3)*96.;
      float star=random(floor(uv));
      if(star>.989 && length(fract(uv)-.5)<.16)
        sky+=vec3(.8,.96,1.)*(1.-lightness)*(.7+.3*sin(clockTime*2.+star*3000.));
    }
    if(dir.y<0.) {
      vec2 p=floor(dir.xz/abs(dir.y)*23.+vec2(clockTime*.32,0.));
      float h=random(floor(p/12.))*.52+random(floor(p/6.))*.29+random(floor(p/2.))*.19;
      sky=mix(sky,mix(vec3(.31,.62,.83),vec3(.95,1.,1.),floor(h*5.)*.25)*(.28+.72*lightness),smoothstep(0.,.39,-dir.y));
    }
    pixel=vec4(sky,1.);
  }`);
const sceneProgram=program(`
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 color;
  layout(location=2) in vec2 uv;
  layout(location=3) in float kind;
  uniform vec3 eye,forward,rightDir,upDir;
  uniform vec2 halfSize;
  uniform float clockTime;
  out vec2 tex;
  out vec3 tint, world;
  flat out float mat;
  void main(){
    world=pos;
    if(kind==3.) world.x+=sin(clockTime*1.6+pos.x*.9+pos.z)*.058;
    if(kind==4.) world.x+=sin(clockTime*.017)*22.;
    vec3 rel=world-eye;
    float z=dot(rel,forward);
    gl_Position=vec4(vec2(dot(rel,rightDir),dot(rel,upDir))/halfSize,z*1.0005-.085,z);
    tex=uv; tint=color; mat=kind;
  }`,`
  in vec2 tex;
  in vec3 tint, world;
  flat in float mat;
  uniform sampler2D atlas;
  uniform vec3 eye, haze;
  uniform float lightness, clockTime;
  uniform int lamps;
  uniform vec3 bulb[12], lampColor[12];
  out vec4 pixel;
  void main(){
    vec4 albedo=texture(atlas,tex);
    if(albedo.a<.38) discard;
    if(mat==5.){
      float radius=length(fract(tex*vec2(8.,64.))*2.-1.);
      pixel=vec4(.105,.065,.06,.42*(1.-smoothstep(.42,.96,radius)));return;
    }
    vec3 base=albedo.rgb*tint;
    if(mat==2.){
      vec3 p=floor(world*7.);
      float wave=sin(p.x*.31+p.z*1.7+clockTime*2.+p.y*.21)*sin(p.z*.25+clockTime+p.y*.55);
      base=mix(vec3(.048,.55,.77),vec3(.22,.88,.91),.55+wave*.42)*tint;
      if(wave>.84) base+=vec3(.43,.25,.12);
    }
    vec3 lighting=mix(vec3(.28,.33,.56),vec3(1.055,1.025,.99),lightness);
    if(mat==1.) lighting=vec3(1.17,1.12,1.04);
    if(mat!=4.) for(int i=0;i<12;i++){
      if(i>=lamps) break;
      vec3 q=world-bulb[i];
      lighting+=lampColor[i]*max(0.,1.-length(q)*.165)*(.93-lightness*.66);
    }
    float dist=length(world-eye);
    float fog=1.-exp(-pow(max(0.,dist-7.)/(mat==4.?124.:77.),1.75));
    vec3 col=base*lighting;
    if(mat==4.) col=mix(col*vec3(1.14,1.24,1.36),vec3(1.,.61,.49),.38*(1.-abs(lightness*2.-1.)));
    pixel=vec4(mix(col,haze,fog),1.);
  }`);
const texture=gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D,texture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
// For each face the two tangent vectors give a counter-clockwise winding.
const faces=[
  [[1,0,0],[0,0,-1],[0,1,0],.73], [[-1,0,0],[0,0,1],[0,1,0],.92],
  [[0,1,0],[1,0,0],[0,0,-1],1], [[0,-1,0],[1,0,0],[0,0,1],.53],
  [[0,0,1],[1,0,0],[0,1,0],.86], [[0,0,-1],[-1,0,0],[0,1,0],.65]
];
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
const white=[1,1,1];
class Geometry {
  constructor(){this.v=[];this.idx=[];}
  quad(points,tile,tone=white,kind=0,shades=white4) {
    const i=this.v.length/9;
    for(let k=0;k<4;k++){
      const [s,t]=corners[k], [x,y,z]=points[k], a=shades[k];
      this.v.push(x,y,z,tone[0]*a,tone[1]*a,tone[2]*a,
        (tile%8+.5+s*.49)/8,((tile>>3)+.5-t*.49)/64,kind);
    }
    if(shades[0]+shades[2]>shades[1]+shades[3])this.idx.push(i,i+1,i+3,i+1,i+2,i+3);
    else this.idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Small articulated actors, sails and particles. Rotation is about local Z.
  cuboid(x,y,z,w,h,d,color,angle=0,kind=0) {
    const c=Math.cos(angle),s=Math.sin(angle),tone=rgb(color);
    for(const [n,u,v,f] of faces) {
      const pts=corners.map(([a,b])=>{
        const dx=w*.5*(n[0]+a*u[0]+b*v[0]), dy=h*.5*(n[1]+a*u[1]+b*v[1]);
        return [x+dx*c-dy*s,y+dy*c+dx*s,z+d*.5*(n[2]+a*u[2]+b*v[2])];
      });
      this.quad(pts,flat,tone.map(x=>x*f),kind);
    }
  }
}
const white4=[1,1,1,1];
class Mesh {
  constructor() {
    this.vao=gl.createVertexArray();this.v=gl.createBuffer();this.i=gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.v);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.i);
    for(const [i,n,offset] of [[0,3,0],[1,3,12],[2,2,24],[3,1,32]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,offset);
    }
    gl.bindVertexArray(null);
  }
  update(g,dynamic=false){
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.v);
    const usage=dynamic?gl.STREAM_DRAW:gl.STATIC_DRAW;
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.v),usage);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(g.idx),usage);
    this.count=g.idx.length;
  }
  draw(){
    if(!this.count) return;
    gl.bindVertexArray(this.vao);gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_INT,0);
  }
}
const shadeAt=(x,y,z)=>+opaque(get(x,y,z));
function drawWildflower(g,x,y,z,id) {
  const h=id===HERB?.38:.72;
  for(const i of [-1,1]){
    const pts=[[x,y,z+.5-.5*i],[x+1,y,z+.5+.5*i],[x+1,y+h,z+.5+.5*i],[x,y+h,z+.5-.5*i]];
    g.quad(pts,id,white,3);
    g.quad([pts[1],pts[0],pts[3],pts[2]],id,white,3);
  }
}
function chunkGeometry(cx,cz){
  const g=new Geometry();
  for(let x=cx;x<cx+CHUNK;x++)for(let z=cz;z<cz+CHUNK;z++) {
    const roof=surface(x,z);
    for(let y=0;y<H;y++){
      const id=get(x,y,z);
      if(!id||mobileModel(id)) continue;
      if(grassOrFlower(id)){drawWildflower(g,x,y,z,id);continue;}
      const bright=id===ORE||lightSource(id), water=id===WATER;
      let shadow=1;
      if(!bright){
        if(roof>y+1) shadow=roof-y>6?.69:.85;
        for(let j=1;j<=7;j++) if(opaque(get(x-Math.floor(j*.75),y+j,z+Math.floor(j*.42)))){
          shadow*=.78;break;
        }
      }
      const variation= .955+hash(x,y,z)*.09;
      for(let f=0;f<6;f++) {
        const [n,u,v,shade]=faces[f],a=x+n[0],b=y+n[1],c=z+n[2], next=get(a,b,c);
        if(opaque(next)||next===id)continue;
        const pts=[],ao=[];
        for(const [s,t] of corners) {
          const dx=u[0]*s,dy=u[1]*s,dz=u[2]*s,ex=v[0]*t,ey=v[1]*t,ez=v[2]*t;
          const high=n[1]+dy+ey;
          const dip=water && high===1 && get(x,y+1,z)!==WATER?.13:0;
          pts.push([x+.5*(1+n[0]+dx+ex),y+.5*(1+high)-dip,z+.5*(1+n[2]+dz+ez)]);
          const l=shadeAt(a+dx,b+dy,c+dz),r=shadeAt(a+ex,b+ey,c+ez);
          const occ=l&&r?3:l+r+shadeAt(a+dx+ex,b+dy+ey,c+dz+ez);
          ao.push(bright?1:variation*shade*shadow*(1-occ*.105));
        }
        g.quad(pts,tileFor(id,f),white,bright?1:water?2:0,ao);
      }
    }
  }
  return g;
}
const chunks=new Map(), pending=new Set();
function invalidate(x,z) {
  for(let i=x-7;i<=x+7;i+=14) for(let j=z-7;j<=z+7;j+=14){
    if(inside(i,0,j))pending.add(Math.floor(i/CHUNK)*N+Math.floor(j/CHUNK));
  }
}
function rebuild() {
  for(const k of pending){
    const x=Math.floor(k/N)*CHUNK,z=k%N*CHUNK;
    const m=chunks.get(k)||new Mesh();
    m.update(chunkGeometry(x,z));
    chunks.set(k,m);
  }
  pending.clear();
}
const cloudMesh=new Mesh(), actors=new Mesh();
function setupLandscape(){
  for(let x=0;x<N;x+=CHUNK)for(let z=0;z<N;z+=CHUNK)pending.add(x/CHUNK*N+z/CHUNK);
  rebuild();
  const g=new Geometry();
  for(let i=0;i<58;i++){
    const x=hash(i,31)*310-80,z=hash(i,32)*310-90,y=49+hash(i,33)*29;
    for(let k=0;k<6;k++) {
      const h=k===0?6:1+hash(i,k)*4;
      g.cuboid(x+Math.floor(hash(i,k+9)*9)*2,y+h/2,z+Math.floor(hash(i,k+20)*4)*2,8+hash(i,k+27)*9,h,7,'#fffeff',0,4);
    }
  }
  cloudMesh.update(g);
}
const loc=(p,k)=>gl.getUniformLocation(p,k);
function render(eye,yaw,pitch,t,day,lamps,models,quality,zoom=1) {
  const ratio=Math.min(devicePixelRatio,quality,1900/innerWidth);
  const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
  if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
  rebuild();
  const forward=look(yaw,pitch), right=[Math.cos(yaw),0,Math.sin(yaw)], up=look(yaw,pitch+Math.PI/2);
  const sun=[-.05,Math.sin(day*TAU),-Math.cos(day*TAU)];
  const light=clamp(.54+sun[1]*1.6,0,1);
  const haze=[.73,.923,.98].map((x,i)=>mix([.125,.19,.36][i],x,light)+[.3,.02,-.12][i]*(1-Math.abs(2*light-1)));
  const angle=.61*Math.max(1,Math.min(1.36,1.18*h/w))/zoom;
  gl.clear(gl.DEPTH_BUFFER_BIT);
  for(const p of [skyProgram,sceneProgram]) {
    gl.useProgram(p);
    for(const [name,val] of Object.entries({eye,forward,rightDir:right,upDir:up,sun,haze})) gl.uniform3fv(loc(p,name),val);
    gl.uniform2f(loc(p,'halfSize'),angle*w/h,angle);
    gl.uniform1f(loc(p,'lightness'), light);
    gl.uniform1f(loc(p,'clockTime'), t);
    if(p===skyProgram){
      gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
    } else {
      gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);
      gl.uniform1i(loc(p,'lamps'),lamps.length);
      if(lamps.length){
        gl.uniform3fv(loc(p,'bulb[0]'),lamps.flat());
        gl.uniform3fv(loc(p,'lampColor[0]'),lamps.flatMap(lamp=>lampTint(get(...lamp.map(Math.floor)))));
      }
      cloudMesh.draw();
      for(const [k,m] of chunks) {
        const dx=Math.floor(k/N)*CHUNK+8-eye[0],dz=k%N*CHUNK+8-eye[2];
        // Test a sphere around the populated height range against the view cone.
        const depth=dx*forward[0]+dz*forward[2]+(28-eye[1])*forward[1];
        const extent=12+44*Math.abs(forward[1]);
        if(depth < -extent || Math.abs(dx*right[0]+dz*right[2])>12+(depth+extent)*angle*w/h) continue;
        m.draw();
      }
      drawBoundaries();
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      actors.update(models,true);actors.draw();
      gl.disable(gl.BLEND);
    }
  }
}
