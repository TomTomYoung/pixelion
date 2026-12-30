'use strict';
function paintingPanel(root,d){
  root.innerHTML='<div class="artBench">'+
    '<canvas id="artPad" width="360" height="360" tabindex="0" aria-label="12×12の絵。矢印キーで移動、空白キーで描く"></canvas>'+
    '<div id="artInks" aria-label="絵の具"></div></div>'+
    '<div class="hobbyRow"><button id="artUndo">戻す</button><button id="artRedo">やり直す</button><button id="artPour" aria-pressed="false">塗りつぶし</button></div>'+
    '<div class="hobbyRow"><button id="artBlank">白紙</button><button id="artSample">見本</button><button id="artShow" class="primary">飾る</button></div>'+
    '<div class="hobbyRow"><select id="artSlot" aria-label="作品帳"></select><button id="artStore">保存</button><button id="artRead">読込</button></div>'+
    '<p role="status" id="artNote"></p>';
  const pad=$('artPad'),ctx=pad.getContext('2d'),size=pad.width/artSize;
  let draft=d.paint||blankArt,ink='1',pour=false,next=0,drag=null,cursor=0,keyboard=false;
  const undo=[],redo=[],slot=()=>+$('artSlot').value;
  function drawPad(){
    for(let i=0;i<draft.length;i++){
      const x=i%artSize*size,y=Math.floor(i/artSize)*size;
      ctx.fillStyle=artColors[parseInt(draft[i],16)];
      ctx.fillRect(x,y,size,size);
      ctx.lineWidth=1;ctx.strokeStyle='#12244045';ctx.strokeRect(x+.5,y+.5,size-1,size-1);
      if(keyboard&&cursor===i){
        ctx.lineWidth=5;ctx.strokeStyle='#182237';ctx.strokeRect(x+3,y+3,size-6,size-6);
        ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.strokeRect(x+3,y+3,size-6,size-6);
      }
    }
  }
  function refresh(note){
    drawPad();
    $('artUndo').disabled=!undo.length;$('artRedo').disabled=!redo.length;
    $('artPour').setAttribute('aria-pressed',pour);
    $('artRead').disabled=!artBook[slot()];
    $('artStore').textContent=artBook[slot()]?'上書き':'保存';
    $('artNote').textContent=note||artNames[parseInt(ink,16)]+' ・ '+(pour?'同じ色をまとめて塗ります':'なぞって描く。左上の色で消せます');
  }
  function gallery(){
    const n=slot();
    $('artSlot').replaceChildren(...artBook.map((s,i)=>new Option('作品 '+(i+1)+(s?'':'　空き'),i)));
    $('artSlot').value=n;
  }
  function remember(before){
    if(before===draft)return;
    undo.push(before);if(undo.length>64)undo.shift();
    redo.length=0;
  }
  function change(s,note){
    const before=draft;draft=s;remember(before);refresh(note);
  }
  function point(e){
    const r=pad.getBoundingClientRect(),coord=v=>clamp(Math.floor(v*artSize),0,artSize-1);
    return coord((e.clientY-r.top)/r.height)*artSize+coord((e.clientX-r.left)/r.width);
  }
  function startStroke(i){
    if(pour)change(artFill(draft,i,ink));
    else change(artLine(draft,i,i,ink));
  }
  pad.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    e.preventDefault();keyboard=false;
    const i=point(e);
    if(pour)return startStroke(i);
    pad.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,before:draft,last:i};
    draft=artLine(draft,i,i,ink);drawPad();
  };
  pad.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const i=point(e);if(i===drag.last)return;
    draft=artLine(draft,drag.last,i,ink);drag.last=i;drawPad();
  };
  pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{
    if(drag?.id!==e.pointerId)return;
    remember(drag.before);drag=null;refresh();
  };
  pad.onkeydown=e=>{
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-artSize,ArrowDown:artSize}[e.code];
    if(!step&&e.code!=='Space'&&e.code!=='Enter')return;
    e.preventDefault();keyboard=true;
    if(!step)return startStroke(cursor);
    if(!(step===1&&cursor%artSize===artSize-1||step===-1&&cursor%artSize===0))
      cursor=clamp(cursor+step,0,draft.length-1);
    drawPad();
  };
  pad.onfocus=()=>{keyboard=true;drawPad();};
  pad.onblur=()=>{keyboard=false;drawPad();};
  const swatches=artColors.map((color,i)=>{
    const btn=document.createElement('button');
    btn.id='ink'+i;btn.style.background=color;btn.title=artNames[i];btn.setAttribute('aria-label',artNames[i]);
    btn.onclick=()=>{
      ink=i.toString(16);
      swatches.forEach(b=>b.setAttribute('aria-pressed',b===btn));
      refresh();
    };
    $('artInks').append(btn);return btn;
  });
  $('artPour').onclick=()=>{pour=!pour;refresh();};
  $('artUndo').onclick=()=>{redo.push(draft);draft=undo.pop();refresh();};
  $('artRedo').onclick=()=>{undo.push(draft);draft=redo.pop();refresh();};
  $('artBlank').onclick=()=>change(blankArt);
  $('artSample').onclick=()=>{
    change(artSamples[next],['夕暮れの島','桜の木','軌道からの眺め'][next]+' ・ 描き足してから飾れます');
    next=(next+1)%artSamples.length;
  };
  $('artSlot').onchange=()=>refresh();
  $('artRead').onclick=()=>change(artBook[slot()],'「飾る」でこの額に反映します');
  $('artStore').onclick=()=>{
    artBook[slot()]=draft;gallery();
    refresh(storeGame()?'作品 '+(slot()+1)+' に保存しました。額に反映するには「飾る」。':'このブラウザに保存できません');
  };
  $('artShow').onclick=()=>{
    if(!exhibit(d,draft))return refresh('額を確認してください');
    sfx('craft');refresh(storeGame()?'この額に飾りました。別の額に使うなら作品帳に保存。':'飾りましたが、このブラウザに保存できません');
  };
  gallery();swatches[1].click();
}
