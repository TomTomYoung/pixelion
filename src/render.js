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
  uniform float lightness, clockTime, orbit, submerged, buried;
  uniform vec4 weather;
  out vec4 pixel;
  float random(vec2 p) {return fract(sin(dot(p,vec2(23.41,113.141)))*4325.123);}
  // Directions are anchored in world space, never in the view plane.
  float dust(vec2 p){
    vec2 f=fract(p),i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(random(i),random(i+vec2(1.,0.)),f.x),
      mix(random(i+vec2(0.,1.)),random(i+1.),f.x),f.y);
  }
  float sparks(vec2 q,float amount){
    float n=random(floor(q));
    if(n<amount)return 0.;
    vec2 v=fract(q)-.5;
    float size=.052+.095*pow(n,32.);
    return (1.-smoothstep(size*.32,size,length(v)))*(.7+.28*sin(n*491.+clockTime*1.6));
  }
  vec3 starscape(vec3 ray){
    vec2 p=vec2(atan(ray.x,-ray.z),asin(clamp(ray.y,-1.,1.)));
    float cloud=dust(p*4.)*.52+dust(p*14.)*.30+dust(p*43.)*.18;
    float belt=dot(ray,normalize(vec3(.34,.9,.25)))+(cloud-.5)*.26;
    vec3 mist=mix(vec3(.06,.34,.49),vec3(.42,.12,.51),dust(p*2.1));
    vec3 c=vec3(.009,.017,.066)+mist*pow(cloud,2.)*exp(-abs(belt)*5.);
    c+=vec3(.72,.84,1.)*sparks(p*45.,.81)+vec3(1.,.94,.79)*sparks(p*16.,.94);
    // Gas giant with banded cloud tops, a dark limb and a tilted ring plane.
    vec3 center=normalize(vec3(.54,.155,-1.));
    float z=dot(center,ray);
    if(z>.77){
      vec3 east=normalize(cross(center,vec3(0.,1.,0.)));
      vec2 q=vec2(dot(east,ray),dot(cross(east,center),ray))/(z*.176);
      q=mat2(.96,-.28,.28,.96)*q;
      q=floor(q*74.)/74.;
      float r=length(q),ring=length(q*vec2(1.,3.75));
      c+=vec3(.28,.13,.20)*exp(-max(0.,r-1.)*8.);
      if(r<1.){
        vec3 n=vec3(q,sqrt(1.-r*r));
        float height=q.y-.21*n.z+.018*dust(q*6.);
        vec3 gas=mix(vec3(.76,.31,.24),vec3(1.,.83,.54),.55+.34*sin(height*20.)+.10*cos(height*73.));
        float lit=dot(n,normalize(vec3(-.82,.6,.4)));
        c=mix(vec3(.109,.075,.19),gas,smoothstep(-.13,.73,lit));
        c+=vec3(.51,.32,.22)*pow(1.-n.z,2.);
      }
      if((r>=1.||q.y<0.)&&ring>1.31&&ring<2.03&&abs(ring-1.67)>.05){
        float line=sin(floor(ring*53.)*3.15);
        c=mix(c,mix(vec3(.93,.61,.49),vec3(1.,.91,.69),line*.45+.45),ring<1.63?.85:.55);
      }
    }
    // Blue atmospheric limb below the islands and an illuminated cloud deck.
    float limb=ray.y+.19;
    c+=vec3(.05,.35,.82)*exp(-abs(limb)*18.);
    vec2 sea=ray.xz/max(.1,-ray.y);
    float w=dust(sea*5.)*.7+dust(sea*17.)*.3;
    return mix(c,mix(vec3(.025,.21,.44),vec3(.62,.91,1.),smoothstep(.36,.75,w)),
      1.-smoothstep(-.19,.02,limb));
  }
  void main(){
    vec3 dir=normalize(forward+rightDir*plane.x*halfSize.x+upDir*plane.y*halfSize.y);
    vec3 zenith=mix(vec3(.047,.075,.2),vec3(.025,.38,.84),lightness);
    vec3 sky=mix(haze,zenith,pow(clamp(dir.y*1.52,0.,1.),.58));
    float d=length(dir-sun);
    sky+=vec3(1.,.8,.45)*(.17*exp(-d*4.)+.38*exp(-d*14.));
    sky=mix(sky,vec3(1.,1.,.85),1.-smoothstep(.047,.051,d));
    float moon=length(dir+sun);
    vec3 side=normalize(cross(sun,vec3(1.,0.,0.)));
    vec2 disk=vec2(dot(dir+sun,side),dot(dir+sun,cross(side,sun)))/.038;
    float moonFace=disk.x*sin(weather.z)-sqrt(max(0.,1.-dot(disk,disk)))*cos(weather.z);
    float phase=mix(.06,1.,smoothstep(-.04,.04,moonFace));
    sky+=vec3(.72,.91,1.)*(phase*(1.-smoothstep(.035,.038,moon))+.08*exp(-moon*13.));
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
    if(dir.y>-.02 && weather.x>0.){
      vec2 p=dir.xz/max(.1,dir.y+.08)*3.+vec2(clockTime*.05,clockTime*.014);
      float h=dust(p)*.68+dust(p*3.)*.32;
      float layer=smoothstep(.1,.6,h)*.43+.55;
      sky=mix(sky,mix(haze,vec3(.75,.79,.86)*(.25+.72*lightness),h),layer*weather.x);
    }
    sky=mix(sky,haze,weather.y*.58);
    if(orbit>0.)sky=mix(sky,starscape(dir),orbit);
    sky=mix(sky,vec3(.028,.048,.10),buried);
    if(submerged>.5){
      vec2 st=dir.xz/max(.13,dir.y)*12.;
      float ripple=dust(st+clockTime*.41)+dust(st*2.-clockTime*.22);
      sky=mix(vec3(.022,.17,.28),vec3(.16,.83,.85),smoothstep(.12,.86,dir.y)*(.48+.39*ripple));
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
  uniform float lightness, clockTime, orbit, submerged, buried;
  uniform vec4 weather;
  uniform int lamps;
  uniform float foliage;
  uniform vec4 cameraPivot;
  uniform vec3 bulb[12], lampColor[12];
  out vec4 pixel;
  void main(){
    if((mat==6.||mat==7.)&&orbit<.01)discard;
    vec4 albedo=texture(atlas,tex);
    if(albedo.a<.38) discard;
    // Keep reflections on distant lenses, clear the pilot's sight line.
    if(mat==8.&&length(world-eye)<2.25&&albedo.r>.75)discard;
    if(mat==5.){
      float radius=length(fract(tex*vec2(32.,128.))*2.-1.);
      pixel=vec4(.105,.065,.06,.42*(1.-smoothstep(.42,.96,radius)));return;
    }
    if((mat==11.||mat==12.)&&cameraPivot.w>.5){
      vec3 v=cameraPivot.xyz-eye;
      float u=dot(world-eye,v)/max(.01,dot(v,v));
      if(u<1.05&&distance(world,eye+v*clamp(u,0.,1.))<1.12)discard;
    }
    vec3 base=albedo.rgb*tint;
    if(mat==9.||mat==10.||mat==12.){
      vec3 target=foliage<.5?vec3(.63,.9,.34):foliage<1.5?vec3(.16,.65,.34):
        foliage<2.5?(mat!=10.?vec3(.98,.38,.09):vec3(.77,.61,.25)):vec3(.66,.79,.85);
      base=mix(base,target*tint,foliage<1.5?.22:.64);
    }
    if(mat==2.){
      vec3 p=floor(world*7.);
      float wave=sin(p.x*.31+p.z*1.7+clockTime*2.+p.y*.21)*sin(p.z*.25+clockTime+p.y*.55);
      base=mix(vec3(.048,.55,.77),vec3(.22,.88,.91),.55+wave*.42)*tint;
      if(wave>.84) base+=vec3(.43,.25,.12);
      if(world.y<0.){
        float band=sin(world.x*.49+sin(world.z*.59)+clockTime*.8)*cos(world.z*.25-clockTime*.48);
        base=mix(vec3(.014,.185,.43),vec3(.09,.76,.81),.46+.22*band+.2*wave);
        if(wave>.76)base+=vec3(.42,.54,.46);
      }
    }
    vec3 lighting=mix(vec3(.28,.33,.56),vec3(1.055,1.025,.99),lightness);
    lighting=mix(lighting,vec3(.90,.94,1.14),orbit);
    float cave=max(buried,smoothstep(2.,18.,-world.y));
    lighting=mix(lighting,vec3(.39,.45,.62),cave);
    if(mat==1.||mat==7.) lighting=vec3(1.17,1.12,1.04);
    if(mat!=4.) for(int i=0;i<12;i++){
      if(i>=lamps) break;
      vec3 q=world-bulb[i];
      lighting+=lampColor[i]*max(0.,1.-length(q)*.165)*(.93-lightness*.66*(1.-cave));
    }
    float dist=length(world-eye);
    float fog=1.-exp(-pow(max(0.,dist-7.)/(mat==4.?124.:77.),1.75));
    fog=max(fog,1.-exp(-max(0.,dist-3.)*weather.y*.095));
    if(mat==2.)base+=vec3(.11,.18,.23)*weather.w*step(.79,fract(sin(dot(floor(world.xz*5.),vec2(19.7,7.2)))*841.1+clockTime*2.));
    vec3 col=base*lighting;
    if(mat==4.) col=mix(col*vec3(1.14,1.24,1.36),vec3(1.,.61,.49),.38*(1.-abs(lightness*2.-1.)));
    vec3 fogColor=mix(haze,mix(vec3(.27,.59,.86),vec3(.026,.046,.115),smoothstep(45.,76.,world.y)),orbit);
    if(mat==6.||mat==7.)fog=mix(1.,fog*.73,orbit);
    if(cave>0.){
      float lamp=max(0.,1.-dist*.088);
      col+=base*vec3(.66,.61,.48)*lamp*cave;
      fogColor=mix(fogColor,vec3(.042,.056,.115),cave);
      fog=max(fog,cave*smoothstep(7.,35.,dist));
    }
    if(submerged>.5){
      vec3 q=floor(world*9.)/9.;
      float ray=sin(q.x*1.6+sin(q.z*1.23+clockTime)+clockTime*.71)+sin(q.z*1.17-q.y*.6+clockTime*.77);
      col=col*vec3(.56,1.,1.17)+.21*vec3(.39,.96,.81)*smoothstep(1.25,1.9,ray);
      fogColor=vec3(.022,.17,.28);
      fog=1.-exp(-.071*dist);
    }
    float surfaceAlpha=mix(.42,.99,smoothstep(3.,14.,dist));
    pixel=vec4(mix(col,fogColor,fog),mat==4.?1.-orbit:mat==2.&&submerged<.5?surfaceAlpha:1.);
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
        (tile%32+.5+s*.49)/32,((tile>>5)+.5-t*.49)/128,kind);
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
    if(g.water){
      this.water??=new Mesh();this.water.update(g.water);
    }else if(this.water){discardMesh(this.water);this.water=null;}
  }
  draw(){
    if(!this.count) return;
    gl.bindVertexArray(this.vao);gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_INT,0);
  }
}
// Geometry classification is fixed per tile. Avoid checking item categories
// for every neighbour in a buried 16³ section.
const occlusion=Uint8Array.from(materials,(_,id)=>+opaque(id));
const modelOnly=Uint8Array.from(materials,(_,id)=>+mobileModel(id));
const shadeAt=(x,y,z)=>occlusion[get(x,y,z)];
function drawWildflower(g,x,y,z,id) {
  const h=id===HERB?.38:.72;
  for(const i of [-1,1]){
    const pts=[[x,y,z+.5-.5*i],[x+1,y,z+.5+.5*i],[x+1,y+h,z+.5+.5*i],[x,y+h,z+.5-.5*i]];
    g.quad(pts,id,white,3);
    g.quad([pts[1],pts[0],pts[3],pts[2]],id,white,3);
  }
}
function chunkGeometry(cx,cz,low=-1,highY=H){
  const g=new Geometry();
  for(let x=cx;x<cx+CHUNK;x++)for(let z=cz;z<cz+CHUNK;z++) {
    const col=planet&&outer(x,z)?planet.columnView(x,z):null;
    let roof=0,top=0,limit=highY;
    if(col){
      while(limit>low&&col[limit-1-BOTTOM]===AIR)--limit;
      if(low>=-1){
        top=limit;while(top>0&&!surfaceSolid[col[top-1-BOTTOM]])--top;
        roof=Math.min(BAND,top);while(roof>0&&!surfaceSolid[col[roof-1-BOTTOM]])--roof;
      }
    }else if(low>=-1){
      roof=surface(x,z);top=surface(x,z,false,H);
    }
    for(let y=low;y<limit;y++){
      const id=col?col[y-BOTTOM]:get(x,y,z);
      if(!id||modelOnly[id]||(movingTimber.size&&movingTimber.has(index(x,y,z))))continue;
      if(y<0||planet&&outer(x,z)){
        // Most of the seabed is solid and most water has no air boundary.
        const hidden=v=>occlusion[v]||v===id;
        if(hidden(get(x,y+1,z))&&hidden(get(x,y-1,z))&&
           hidden(get(x-1,y,z))&&hidden(get(x+1,y,z))&&
           hidden(get(x,y,z-1))&&hidden(get(x,y,z+1)))continue;
      }
      if(grassOrFlower(id)){drawWildflower(g,x,y,z,id);continue;}
      const bright=id===ORE||lightSource(id), water=id===WATER;
      let shadow=1;
      if(!bright&&y>=0){
        const cover=y<BAND?roof:top;
        if(cover>y+1) shadow=cover-y>6?.69:.85;
        for(let j=1;j<=7;j++) if(opaque(get(x-Math.floor(j*.75),y+j,z+Math.floor(j*.42)))){
          shadow*=.78;break;
        }
      }
      const foliageKind=softTree(x,y,z,id)?(id===LEAF?12:11):id===LEAF?9:id===GRASS?10:0;
      const orbital=y>=SPACE_Y&&!changes.has(index(x,y,z));
      const variation= .955+hash(x,y,z)*.09;
      for(let f=0;f<6;f++) {
        const [n,u,v,shade]=faces[f],a=x+n[0],b=y+n[1],c=z+n[2], next=get(a,b,c);
        if((y<0&&!inside(a,b,c))||occlusion[next]||next===id)continue;
        const pts=[],ao=[];
        for(const [s,t] of corners) {
          const dx=u[0]*s,dy=u[1]*s,dz=u[2]*s,ex=v[0]*t,ey=v[1]*t,ez=v[2]*t;
          const high=n[1]+dy+ey;
          // Extend a falling side to meet the lowered surface in the next cell.
          const lip=water&&high===-1&&n[1]===0&&get(x,y-1,z)===WATER&&get(a,y-1,c)===WATER;
          const dip=water&&(lip||(high===1&&get(x,y+1,z)!==WATER))?.13:0;
          pts.push([x+.5*(1+n[0]+dx+ex),y+.5*(1+high)-dip,z+.5*(1+n[2]+dz+ez)]);
          const l=shadeAt(a+dx,b+dy,c+dz),r=shadeAt(a+ex,b+ey,c+ez);
          const occ=l&&r?3:l+r+shadeAt(a+dx+ex,b+dy+ey,c+dz+ez);
          ao.push(bright?1:variation*shade*shadow*(1-occ*.105));
        }
        const tone=y===BOTTOM?[.28,.29,.38]:id!==ROCK?white:
          y<-85?[.58,.53,.85]:y<-42?[.78,.77,.9]:y<-10?[1.09,.9,.77]:white;
        const batch=water?(g.water??=new Geometry()):g;
        batch.quad(pts,tileFor(id,f),tone,orbital?(bright?7:6):id===LENS?8:bright?1:water?2:foliageKind,ao);
      }
    }
  }
  return g;
}
const chunks=new Map(), pending=new Set(),deepChunks=new Map();
// Below the waterline, mesh only nearby 16³ sections. Reuse buffers and
// invalidate neighbouring sections as edits change their exposed faces.
function drawDepths(eye,waterPass){
  if(eye[1]>13)return;
  const [a,b,c]=eye.map(v=>Math.floor(v/CHUNK)),side=mapWidth()/CHUNK;
  const needed=new Set();
  for(let i=Math.max(0,a-2);i<=Math.min(side-1,a+2);i++)
    for(let k=Math.max(0,c-2);k<=Math.min((planet?.size||N)/CHUNK-1,c+2);k++)
      for(let j=Math.max(-8,b-2);j<=Math.min(-1,b+2);j++){
        if(!inside(i*CHUNK,0,k*CHUNK))continue;
        const key=(i*side+k)*8-j-1;
        needed.add(key);
        let section=deepChunks.get(key);
        if(!section){
          section={mesh:new Mesh(),dirty:true,x:i,z:k};
          deepChunks.set(key,section);
        }
        if(section.dirty){
          section.mesh.update(chunkGeometry(i*CHUNK,k*CHUNK,Math.max(BOTTOM,j*CHUNK),Math.min(-1,(j+1)*CHUNK)));
          section.dirty=false;
        }
        section.mesh.draw();if(section.mesh.water)waterPass.push(section.mesh.water);
      }
  for(const [key,{mesh}] of deepChunks)if(!needed.has(key)){
    discardMesh(mesh);
    deepChunks.delete(key);
  }
}
function invalidate(x,z) {
  for(const s of deepChunks.values())if(Math.abs(s.x*CHUNK+8-x)<=9&&Math.abs(s.z*CHUNK+8-z)<=9)s.dirty=true;
  for(let i=x-7;i<=x+7;i+=14) for(let j=z-7;j<=z+7;j+=14){
    if(inside(i,0,j)){
      const k=Math.floor(i/CHUNK)*mapWidth()+Math.floor(j/CHUNK);
      if(!planet||chunks.has(k))pending.add(k);
    }
  }
}
function discardMesh(m){
  if(m.water)discardMesh(m.water);
  gl.deleteBuffer(m.i);gl.deleteBuffer(m.v);gl.deleteVertexArray(m.vao);
}
let meshWindow='';
function streamLandscape(eye){
  if(!planet)return;
  const a=Math.floor(eye[0]/16),b=Math.floor(eye[2]/16),tag=a+','+b;
  if(tag===meshWindow)return;
  meshWindow=tag;
  const keep=new Set();
  for(let r=0;r<=5;r++)for(let i=a-r;i<=a+r;i++)for(let j=b-r;j<=b+r;j++){
    if(Math.max(Math.abs(i-a),Math.abs(j-b))!==r||!inside(i*16,0,j*16))continue;
    const k=i*mapWidth()+j;
    keep.add(k);if(!chunks.has(k))pending.add(k);
  }
  for(const [k,m] of chunks)if(!keep.has(k)){discardMesh(m);chunks.delete(k);}
  for(const k of pending)if(!keep.has(k))pending.delete(k);
}
function rebuild(eye) {
  // Keep the player and live edits synchronous. Amortize distant mesh uploads
  // after a new landing, even when the camera remains on the same chunk.
  const stream=planet&&eye,deadline=stream?performance.now()+6:0;
  const a=stream?Math.floor(eye[0]/CHUNK):0,b=stream?Math.floor(eye[2]/CHUNK):0;
  let made=0;
  for(const k of pending){
    const i=Math.floor(k/mapWidth()),j=k%mapWidth();
    const arrival=planet?.realms&&planet.zone(eye[0])>=6&&Math.abs(i-a)<=1&&j>=b-2&&j<b;
    if(stream&&made&&!arrival&&!chunks.has(k)&&Math.max(Math.abs(i-a),Math.abs(j-b))>1&&performance.now()>deadline)continue;
    const m=chunks.get(k)||new Mesh();
    m.update(chunkGeometry(i*CHUNK,j*CHUNK));
    chunks.set(k,m);pending.delete(k);made++;
  }
}
const cloudMesh=new Mesh(), actors=new Mesh();
function setupLandscape(){
  for(const m of chunks.values())discardMesh(m);
  for(const s of deepChunks.values())discardMesh(s.mesh);
  deepChunks.clear();chunks.clear();pending.clear();meshWindow='';
  if(planet)streamLandscape([player.x,player.y,player.z]);
  else for(let x=0;x<N;x+=CHUNK)for(let z=0;z<N;z+=CHUNK)pending.add(x/CHUNK*N+z/CHUNK);
  rebuild([player.x,player.y,player.z]);
  const g=new Geometry();
  for(let i=0;i<58;i++){
    const x=hash(i,31)*310-80,z=hash(i,32)*310-90,y=49+hash(i,33)*12;
    for(let k=0;k<6;k++) {
      const h=k===0?6:1+hash(i,k)*4;
      g.cuboid(x+Math.floor(hash(i,k+9)*9)*2,y+h/2,z+Math.floor(hash(i,k+20)*4)*2,8+hash(i,k+27)*9,h,7,'#fffeff',0,4);
    }
  }
  cloudMesh.update(g);
}
const loc=(p,k)=>gl.getUniformLocation(p,k);
function render(eye,yaw,pitch,t,day,lamps,models,quality,zoom=1,third=false) {
  const ratio=Math.min(devicePixelRatio,quality,1900/innerWidth);
  const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
  if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
  streamLandscape(eye);rebuild(eye);
  const forward=look(yaw,pitch), right=[Math.cos(yaw),0,Math.sin(yaw)], up=look(yaw,pitch+Math.PI/2);
  const preview=mode==='title',angleSun=preview?day*TAU:solarAngle(skyHour(),calendar.date);
  const sun=[0,Math.sin(angleSun),-Math.cos(angleSun)];
  const s=preview?{kind:'clear'}:climateAt(player.x,player.y,player.z),k=s.kind;
  const clouds=({cloud:.65,rain:.86,storm:1,mist:.55,dust:.78,snow:.72,ash:.82})[k]||0;
  const fog=({mist:.87,storm:.32,rain:.12,snow:.18,dust:.62,ash:.53})[k]||0;
  const light=clamp(.54+sun[1]*1.65,0,1)*(1-clouds*.39);
  const skyColor=k==='dust'?[.98,.63,.36]:k==='ash'?[.65,.58,.46]:planet?.bodies[planet.zone(player.x)]?.sky||[.73,.923,.98];
  const haze=skyColor.map((x,i)=>mix([.125,.19,.36][i],mix(x,.78,clouds*.57),light)+[.30,.02,-.12][i]*Math.max(0,1-Math.abs(sun[1]*3)));
  const angle=.61*Math.max(1,Math.min(1.36,1.18*h/w))/zoom;
  const fraction=mode==='title'?0:clamp((player.y-50)/(SPACE_Y-50),0,1);
  const orbit=fraction*fraction*(3-2*fraction);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  for(const p of [skyProgram,sceneProgram]) {
    gl.useProgram(p);
    for(const [name,val] of Object.entries({eye,forward,rightDir:right,upDir:up,sun,haze})) gl.uniform3fv(loc(p,name),val);
    gl.uniform2f(loc(p,'halfSize'),angle*w/h,angle);
    gl.uniform4f(loc(p,'cameraPivot'),player.x,stepHeight()+(inChair()?.63:1),player.z,third?1:0);
    gl.uniform1f(loc(p,'foliage'),dateSeason(calendar.date));
    gl.uniform4f(loc(p,'weather'),clouds,fog,(calendar.date%8)*TAU/8,s.rain?1:0);
    gl.uniform1f(loc(p,'orbit'),orbit);
    gl.uniform1f(loc(p,'submerged'),get(...eye.map(Math.floor))===WATER?1:0);
    gl.uniform1f(loc(p,'buried'),clamp((-eye[1]-1)/9,0,1));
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
      const waterPass=[];
      for(const [k,m] of chunks) {
        const dx=Math.floor(k/mapWidth())*CHUNK+8-eye[0],dz=k%mapWidth()*CHUNK+8-eye[2];
        // Test a sphere around the populated height range against the view cone.
        const depth=dx*forward[0]+dz*forward[2]+(H*.5-eye[1])*forward[1];
        const extent=12+H*.5*Math.abs(forward[1]);
        if(depth < -extent || Math.abs(dx*right[0]+dz*right[2])>12+(depth+extent)*angle*w/h) continue;
        m.draw();if(m.water)waterPass.push(m.water);
      }
      drawDepths(eye,waterPass);
      drawBoundaries();
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      // Fade local clouds into the distant atmosphere after opaque terrain.
      if(orbit<.998&&k!=='vacuum')cloudMesh.draw();
      actors.update(models,true);actors.draw();
      for(const mesh of waterPass)mesh.draw();
      gl.disable(gl.BLEND);
    }
  }
  return {eye,forward,right,up,angle,aspect:w/h};
}

// Project a mesh range with the same view basis and halfSize as the vertex
// shader. Use its actual silhouette even when the avatar bobs, turns or swims.
function screenTop(v,first,{eye,forward,right,up,angle,aspect}){
  let left=Infinity,rightmost=-Infinity,top=-Infinity;
  for(let i=first;i<v.length;i+=9){
    const x=v[i]-eye[0],y=v[i+1]-eye[1],z=v[i+2]-eye[2];
    const depth=x*forward[0]+y*forward[1]+z*forward[2];
    if(depth<=.043)continue;
    const u=(x*right[0]+z*right[2])/(depth*angle*aspect);
    left=Math.min(left,u);rightmost=Math.max(rightmost,u);
    top=Math.max(top,(x*up[0]+y*up[1]+z*up[2])/(depth*angle));
  }
  if(Number.isFinite(top))return {
    x:(2+left+rightmost)*innerWidth/4,top:(1-top)*innerHeight/2,width:(rightmost-left)*innerWidth/2
  };
}
