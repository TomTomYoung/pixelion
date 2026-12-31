'use strict';
// Local +Z faces the player when yaw=atan2(dx,dz). Full 3D models share
// the world's lighting, time and depth buffer, including inside the halls.
function drawEncounters(g,t,eye){
  if(!planet?.exploration)return;
  for(const a of expedition.active){
    if(a.gone||Math.hypot(a.x-eye[0],a.y-eye[1],a.z-eye[2])>43)continue;
    const beat=t*(2.3+(a.key%13)*.076)+a.key%23;
    const step=a.to?Math.sin(a.phase):0,breathe=Math.sin(beat);
    atYaw(g,[a.x,a.y,a.z],a.yaw,()=>{
      const box=(...args)=>g.cuboid(...args);
      const b=a.beast;
      if(!b){
        const coat=materials[a.coat][1],skin=['#b97853','#e4a471','#97583e','#dd905b'][a.name.charCodeAt(0)%4];
        const cloth=['#fff2b0','#bff8dd','#ffae73','#fbd298'][a.role],y=breathe*.014;
        for(const d of [-1,1]){
          box(d*.124,.23,d*step*.11,.19,.44,.21,'#404355');
          box(d*.124,.073,d*step*.115+.024,.21,.135,.26,'#5f392d');
          box(d*.302,.813+y,-d*step*.1,.152,.46,.21,coat,d*.08);
          box(d*.307,.565+y,-d*step*.1,.13,.14,.16,skin);
        }
        box(0,.79+y,0,.45,.68,.33,coat);box(0,.65+y,0,.49,.09,.36,'#5f392d');
        box(.024,.655+y,.193,.09,.082,.034,cloth);
        box(0,1.29+y,0,.44,.41,.4,skin);box(0,1.47+y,-.039,.48,.152,.47,'#372931');
        box(0,1.08+y,0,.5,.11,.37,cloth);
        for(const d of [-1,1]){
          box(d*.103,1.303+y,.206,.048,Math.sin(beat*.78)>.989?.011:.061,.024,'#221e2d');
          box(d*.221,1.38+y,-.06,.056,.24,.28,'#372931');
        }
        if(a.role===0){
          box(0,1.52+y,0,.72,.078,.67,cloth);box(0,1.6+y,0,.44,.14,.42,coat);
          box(0,.83+y,-.238,.38,.46,.18,'#9f6c3a');
        }else if(a.role===1){
          box(0,1.57+y,-.19,.24,.22,.225,'#463046');box(0,1.455+y,.203,.48,.068,.05,coat);
        }else if(a.role===2){
          box(0,1.55+y,0,.53,.17,.49,coat);box(0,1.535+y,.263,.15,.126,.05,cloth,0,1);
        }else{
          box(0,1.535+y,0,.63,.04,.6,'#ecd389');box(0,1.59+y,0,.45,.096,.41,cloth);
        }
        return;
      }
      const f=b.form,c=a.flash?'#ffede4':b.color,trim=b.accent,shadow='#2d273b';
      const hovering=f===2||f===6,slime=f===0;
      const y=(hovering?.76+breathe*.12:slime?.32+Math.abs(step)*.17:.47+.04*Math.abs(step))+.02*breathe;
      const bob=a.wind?Math.sin(t*28)*.034:0;
      const w=[.74,.68,.36,.48,.57,.48,.45,.58,.48,.54][f],h=slime?.48-.055*breathe:f===7?.72:.48;
      const d=[.66,.81,.47,.78,.67,.48,.44,.45,.53,.73][f];
      box(bob,y,0,w,h,d,c);
      if(a.wind){
        box(0,1.39+bob,0,.094,.228,.09,'#ff592f',0,1);
        box(0,1.2+bob,0,.085,.085,.09,'#fff4a0',0,1);
      }
      if(slime){box(0,y-h*.43,0,.79,.12,.72,trim);box(-.17,y+h*.48,.12,.18,.05,.135,'#d9fff8');}
      if(f===1){box(0,y+.235,0,.6,.17,.62,trim);box(0,y+.32,0,.05,.04,.57,shadow);}
      if(f===3||f===9){
        box(0,y+.18,.323,.45,.365,.384,c);
        box(0,y+.068,.558,.302,.148,.149,trim);
        box(0,y+.01,-.492,.18,.19,.35,c);
        box(Math.sin(beat)*.11,y+.16,-.723,.15,.17,.21,trim);
      }
      if(f===5){box(0,y+.34,0,.72,.24,.68,'#55944c');box(.04,y+.51,0,.46,.17,.5,trim);}
      if(f===6){box(0,y-.26,0,.325,.14,.29,trim,0,1);box(breathe*.1,y-.401,0,.133,.133,.126,c,0,1);}
      if(f===7){box(0,y+.438,0,.43,.273,.42,c);box(0,y,.235,.18,.18,.04,trim,.78,1);}
      if(f===8)box(0,y+.075,-.29,.6,.59,.57,c);
      const eyeY=y+(f===7?.44:f===3||f===9?.22:.075),eyeZ=f===3||f===9?.527:d/2+.014;
      for(const side of [-1,1]){
        if(!slime&&!hovering){
          const count=f===8?4:f===1?3:f===3||f===4||f===9?2:1;
          for(let n=0;n<count;n++){
            const z=(n-(count-1)*.5)*(.58/count*1.33);
            const phase=side*(n%2?1:-1)*step;
            box(side*(w*.34+(f===8?.17:0)),.165+.043*Math.max(0,phase),z+.09*phase,
              f===8?.071:.147,.342,.137,shadow,side*(f===8?.48:.12));
          }
        }
        if(f===2||f===9){
          const flap=Math.sin(beat*3.8)*.48;
          box(side*.4,y+.13+flap*.18,-.04,.49,.083,.41,trim,side*flap);
          box(side*.669,y+.13+flap*.47,-.09,.19,.068,.3,c,side*flap);
        }
        if(f===3||f===1||f===9)box(side*.174,y+.41,.28,.09,.225,.14,trim,-side*.24);
        if(f===4)for(let i=-1;i<=1;i++)box(side*.172,y+.32+.065*i,.15*i,.13,.45+.17*i,.126,trim,-side*.32,1);
        if(f===5||f===7)box(side*.395,y+.062,side*step*.05,.185,.56,.36,f===7?c:'#774531',side*.18);
        if(f===8)box(side*.207,y+.014,eyeZ,.073,.073,.05,trim,0,1);
        box(side*.106,eyeY,eyeZ,.083,.113,.039,shadow);
        box(side*.106,eyeY+.012,eyeZ+.025,.045,.051,.024,a.wind?'#ff5c50':'#fff9ba',0,1);
      }
      if(b.temper===1)box(0,y+h*.52,-.07,.09,.163,.38,trim);
      if(b.temper===2)box(0,y+.11,-d*.5,.24,.24,.25,trim);
      if(b.temper===3)box(0,y-.13,0,w+.03,.107,d+.03,trim);
      if(b.temper===4)box(Math.cos(beat)*.49,y+.38,Math.sin(beat)*.48,.12,.12,.12,trim,0,1);
    });
  }
}
