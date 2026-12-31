'use strict';
// Width-bearing, axis-aligned segments and point clusters at 1/16 block steps.
// Rendered in the regular depth pass so a dot never shines through a wall.
function drawField(g,t,eye){
  if(!planet?.wild)return;
  for(const a of field.patches){
    const {x,y,z,seed,kind}=a,dist=Math.hypot(x-eye[0],y-eye[1],z-eye[2]);
    if(field.rest.has(a.key)||dist>(a.bug?13:24))continue;
    const box=(i,j,k,w,h,d,c)=>g.cuboid(x+i/16,y+j/16,z+k/16,w/16,h/16,d/16,c);
    const dot=(i,j,k,c,w=1.5)=>box(i,j,k,w,w,w,c);
    const c=materials[a.id][1],green=seed<.5?'#628a37':'#428652',lime='#aed456';
    if(a.bug){
      const n=nature.bugs.indexOf(a.id),flap=Math.sin(t*(16+n)+seed*35);
      const base='#352838',length=n===2?6:n===10?4:2.5;
      box(0,0,0,1.25,1.15,length,base);
      dot(0,0,length*.45,n===3?'#edff8e':c,1.65);
      if(n===3)dot(0,0,-1.4,'#cafe54',2.25);
      if(n===7)box(0,.32,-.65,1.35,1,.68,c);
      for(const s of [-1,1]){
        if([4,5,6,8,10].includes(n)){
          box(s*.66,.43,0,1.08,1.25,2.37,c);
          dot(s*.76,1.08,-.4,base,.44);
          if(n===5||n===10)box(s*.8,.25,2,.32,.43,1.6,base);
          if(n===4)box(0,.78,2,.57,1.25,1.35,base);
        }else{
          const butterfly=[0,1,9,11].includes(n);
          const wing=butterfly?c:'#c3f4f2',w=butterfly?2.35:n===2?3.5:1.6;
          box(s*(.6+w*.48),.56+flap*.9,.45,w,.7+Math.abs(flap),butterfly?2.65:.86,wing);
          box(s*(.6+w*.35),.42+flap*.6,-.86,w*.74,.65,butterfly?1.64:.62,wing);
          if(butterfly)dot(s*2.4,1.16+flap,.88,base,.65);
        }
      }
    }else if(kind===0){
      const petal=['#ff6f76','#fae38a','#fffada','#cf95fb','#6dbffb'][Math.floor(seed*5)];
      for(const s of [-1,0,1]){
        const k=s*2,j=s===0?4:s<0?1:0;
        box(4*s,(j-5)/2,k,.8,j+5,.8,green);
        box(4*s+1.5,-2,k,3,1,1.6,lime);
        dot(4*s,j+1,k,'#ffb72a',1.7);
        for(const d of [-1,1]){
          dot(4*s+d*1.55,j+.4,k,petal,1.8);dot(4*s,j+.4,k+d*1.55,petal,1.8);
        }
      }
    }else if(kind===1&&a.hanging){
      box(0,5,0,1,6,1,green);box(1.6,3,0,3,1,2,lime);
      dot(0,0,0,c,4.6);dot(-1,1,2,'#ffba7b',1.4);
    }else if(kind===2){
      for(let n=0;n<a.length*4;n++){
        const u=8*a.length-2-4*n,s=n%2?1:-1;
        box(0,u,0,.83,4,.83,green);box(s*1.67,u,0,3.33,.81,.81,green);
        box(s*3,u-1,0,2,2.4,2,n%3?green:lime);
      }
    }else if(kind===1||kind===3){
      box(0,-1,0,1.4,8,1.4,'#805534');
      for(let n=0;n<6;n++){
        const r=n*2.4,i=Math.round(Math.cos(r)*4),k=Math.round(Math.sin(r)*4),u=n%3*2-1;
        box(i/2,u,0,Math.abs(i)+.6,.84,.84,'#925d38');
        box(i,u,k/2,.84,.84,Math.abs(k)+.6,green);
        box(i,u,k,5,4,5,n%3?green:lime);
        if(kind===1)dot(i,u+2,k+2,c,2.14);
      }
    }else{
      for(let n=0;n<12;n++){
        const h=.6+(n*seed*7)%1.3;
        box((n%4-1.5)*3.6,h/2-1.18,(Math.floor(n/4)-1)*4,3.86,h,4.4,n%3?c:kind===5?'#b4ffe4':'#97ba4b');
      }
    }
  }
  for(const a of field.walkers)if(foodDistance(a)<30)drawWildAnimal(g,t,a);
}
function drawWildAnimal(g,t,a){
  const {form:f,color:c}=a.animal;
  const tall=f==='deer',low=['shell','newt','crab','frog','bill'].includes(f),hare=f==='hare';
  const leg=tall?.52:low?.12:hare?.16:.25,w=tall?.52:hare?.38:.48,h=low?.27:.38;
  const step=a.to?Math.sin(a.phase):0,hop=hare||f==='frog'?Math.abs(step)*.14:0;
  atYaw(g,[a.x,a.y+hop,a.z],a.yaw,()=>{
    const box=(...v)=>g.cuboid(...v),white='#ffe9c9',ink='#2c2034',head=leg+h*(tall?1.75:low?.55:1.06)+.014*Math.sin(t*3);
    const z=hare?.24:.38;
    box(0,leg+h/2,0,w,h,z*2,c);
    box(0,leg+.07,.02,w*.85,.14,z*1.75,white);
    if(tall)box(0,leg+h,.28,.22,.55,.22,c);
    box(0,head,z,w*.76,.29,.32,c);
    if(f==='bill')box(0,head-.06,z+.24,.32,.08,.22,'#d9a354');
    else if(f!=='crab')box(0,head-.05,z+.17,.14,.09,.07,f==='boar'?'#ef9372':ink);
    if(f==='shell')box(0,leg+h,-.09,.62,.31,.69,'#475538');
    if(f==='fox'||f==='newt'){
      box(0,leg+h*.5,-.55,.21,.2,.43,c);box(0,leg+h*.5,-.8,.15,.16,.13,f==='fox'?white:c);
    }
    for(const s of [-1,1]){
      for(const d of [-1,1])box(s*w*.34,leg/2,d*z*.7+s*d*step*.079,.117,leg,.14,low?c:'#594233');
      box(s*w*.27,head+.045,z+.162,.058,.075,.022,ink);
      if(!low)box(s*.115,head+(hare?.28:.18),z-.07,.09,hare?.36:.14,.105,c);
      if(tall){
        box(s*.15,head+.28,z,.053,.33,.05,'#775238');box(s*.21,head+.31,z,.16,.052,.052,'#775238');
        for(let n=0;n<3;n++)box(s*.26,leg+.27,n*.19-.24,.02,.06,.06,white);
      }
      if(f==='crab')box(s*.34,.32+step*s*.04,.24,.19,.18,.18,'#e87748');
      if(f==='boar')box(s*.16,leg+h,0,.058,.02,.46,'#e5b883');
    }
  });
}
