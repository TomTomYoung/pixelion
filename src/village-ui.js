'use strict';
function townActionName(id){
  const v=village;
  return id===v.well?'水を汲む':id===v.board?'村づくり':id===v.stall||id===v.guild?'市と注文':
    id===v.inn?'旅籠':id===v.bath?'湯屋':'手仕事';
}
function openTown(site=0){
  if(!atHome())return toast('村づくりは母星で下船してから');
  const v=village,root=$('town'),name=id=>materials[id][0];
  const image=id=>'<img alt="" src="'+cubeIcon(id)+'">';
  let tab=0,selected=v.board,step=town.stage,trail=[];
  const first=new Map([[v.press,v.cheese],[v.oven,v.loaf],[v.vat,v.dye],[v.desk,v.ledger]]);
  if(first.has(site)){selected=first.get(site);tab=1;}
  if([v.stall,v.guild].includes(site))tab=2;
  if([v.bath,v.inn,v.well].includes(site))tab=3;
  showPage('town');
  function render(message='',reset=false){
    if(mode!=='town')return;
    const scroll=document.querySelector('.scroll'),y=scroll.scrollTop;
    root.innerHTML='<div class="townTitle"><b>'+townNames[town.stage]+'</b><span>発展 '+town.stage+' / 6　納品 '+townDeliveries()+'件</span><strong>'+image(CURRENCY)+(free?'自由建築':inventory[CURRENCY]+' 枚')+'</strong></div>'+
      '<nav class="townTabs"></nav><div id="townNote" role="status"></div><div id="townBody"></div>';
    const body=$('townBody');
    function node(parent,tag,html,cl=''){
      const n=document.createElement(tag);n.className=cl;n.innerHTML=html;parent.append(n);return n;
    }
    function button(p,label,fn,cl='',active){
      const b=node(p,'button',label,cl);b.type='button';b.disabled=!fn;
      if(active!==undefined)b.setAttribute('aria-pressed',String(active));
      b.onclick=fn||null;return b;
    }
    function jump(i){tab=i;trail=[];step=town.stage;render('',true)}
    ['村の計画','手仕事','市と注文','暮らし'].forEach((n,i)=>button(root.querySelector('nav'),n,()=>jump(i),'',i===tab));
    $('townNote').textContent=message||(free?'クリエイト中。納品・取引はサバイバルで進みます。':
      ['品名を押すと材料と作り方を確認できます。','材料をたどって工作。作った設備は手に持ちます。','納品すると次の注文に交代。報酬は金銀貨です。','各施設を4マス以内に置いて利用します。'][tab]);
    function inspect(id){
      if(tab===1&&id!==selected)trail.push(selected);
      selected=id;tab=1;render('',true);
    }
    function link(p,id,text,ready){
      return button(p,image(id)+'<span>'+name(id)+(text?'<small>'+text+'</small>':'')+'</span>',()=>inspect(id),'townItem'+(ready?' ready':''));
    }
    function save(text){
      updateHud();sfx('craft');
      render(storeGame()?text:'ブラウザに保存できませんでした。');
    }
    function exchange(p,t){
      const b=button(p,t.action,t.reason?null:()=>{
        if(!townExchange(t))return render('条件が変わりました。もう一度確認してください。');
        if(t.kind==='project')step=town.stage;
        save(t.message);
      },'primary');
      b.dataset.trade=t.kind+'-'+t.i;
      if(t.reason)node(p,'small',t.reason,'townReason');
    }
    function costLine(parent,items){
      const line=node(parent,'div','','townChips');
      for(const [id,n] of items)link(line,id,inventory[id]+' / '+n,inventory[id]>=n);
    }
    if(tab===0){
      const rail=node(body,'div','','townRail');
      for(const [i,p] of townProjects.entries()){
        button(rail,image(p[1][0])+'<small>'+(town.stage>i?'✓ ':i+1+' ')+['井戸','農村','市場','宿場','組合','大市'][i]+'</small>',
          ()=>{step=i;render()},'',step===i).dataset.stage=i;
      }
      const goal=townProjects[step];
      if(!goal){
        node(body,'h3','大市の町が完成しました');
        node(body,'p','全3系統の注文で金銀貨が1枚増えます。作物や工芸品を売り、各地で手に入りにくい材料を買い付けましょう。');
        button(body,'市と注文を見る',()=>jump(2),'primary');
      }else{
        const [title,sites,cost,n,pay,benefit]=goal;
        node(body,'h3',title+'　<em>金銀貨 ＋'+pay+'</em>');
        node(body,'p',townNames[step+1]+'になると、'+benefit+'。');
        const columns=node(body,'div','','townColumns');
        const a=node(columns,'section','<h4>設置する設備</h4>'),b=node(columns,'section','<h4>村に渡す品　所持 / 必要</h4>');
        const line=node(a,'div','','townChips');
        for(const id of [v.board,...sites]){
          const r=id===v.board?4:12,near=townNearby(id,player,r);
          link(line,id,near?'設置済み':r+'マス以内',near);
        }
        costLine(b,cost);
        if(step===0){
          const box=node(body,'div','','townChips');
          link(box,v.pail,inventory[v.pail]?'携帯中':'工作する',!!inventory[v.pail]);
          node(box,'p','手桶を持ち物に入れ、井戸を'+(touch?'調べて':'Rで調べて')+'水を汲みます。');
        }
        if(n)button(body,'注文の納品　'+townDeliveries()+' / '+n+'件　→ 市と注文',()=>jump(2),'townOrders');
        if(step===town.stage)exchange(body,townOffer('project'));
        else button(body,(step<town.stage?'達成済み':'前の計画から順に開発')+'　現在の計画へ',()=>jump(0));
      }
      node(body,'small','発展はセーブごとに記録。設備を回収しても達成した段階は残ります。');
    }
    if(tab===1){
      const column=node(body,'div','','townCraft');
      const card=node(column,'section','','townCard');
      const r=recipes.find(([id])=>id===selected),raw=wildSources[selected]||sources[selected];
      const detail=(itemHelp[selected]||'')+nutritionLabel(selected);
      node(card,'h3',image(selected)+'<span>'+name(selected)+'<small>所持 '+inventory[selected]+(r?'　1回で '+r[1]+'個':'')+'</small></span>');
      if(detail)node(card,'p',detail);
      if(r&&!free){
        node(card,'h4','材料　所持 / 必要');costLine(card,r[2]);
        if(requires[selected]){
          const a=node(card,'div','','townChips');
          for(const id of requires[selected])link(a,id,gearReady(id)?'準備済み':v.stations.has(id)?'設置・4マス':hearths.includes(id)?'点火・4マス':'携帯',gearReady(id));
        }
        button(card,canMake(r)?name(selected)+'を作る':'材料・設備を確認',canMake(r)?()=>{
          if(make(r))save(name(selected)+' ×'+r[1]+' を製作しました');
        }:null,'primary').id='townMake';
      }else if(!free){
        if(raw&&raw!==detail)node(card,'p',Array.isArray(raw)?raw[0]:raw);
        if(selected===v.milk||selected===v.water){
          const a=node(card,'div','','townChips');link(a,v.pail);
          if(selected===v.water){link(a,v.well);button(card,'井戸を使う',()=>jump(3));}
        }else if(!raw&&!detail)node(card,'p','地表や地下で採取する素材です。');
      }
      if(canBind(selected))button(card,(free?'選んで':'手に持って')+'ゲームに戻る',()=>{equip(selected);storeGame();start()}).id='townEquip';
      if(trail.length)button(card,'← '+name(trail.at(-1))+'へ戻る',()=>{selected=trail.pop();render('',true)}).id='townPrev';
      const book=node(column,'section','','townBook');
      const group=v.byId[selected]?.group??0,sel=node(book,'select','');
      sel.setAttribute('aria-label','職種と建材');
      v.groups.forEach(([s],i)=>sel.add(new Option(s,i)));sel.value=group;
      sel.onchange=()=>{selected=v.groups[+sel.value][1][0];trail=[];render('',true)};
      const tiles=node(book,'div','','townTiles');
      for(const id of v.groups[group][1]){
        button(tiles,image(id)+'<span>'+name(id)+'</span>',()=>{selected=id;trail=[];render('',true)},'',id===selected).dataset.goods=id;
      }
    }
    if(tab===2){
      node(body,'h3','村の注文');
      node(body,'p','掲示板の4マス以内で納品。開設済みの露店・商人組合の窓口でも受け付けます。');
      for(let i=0;i<townOrders.length;i++){
        const t=townOffer('order',i),[id,n]=t.cost[0],line=node(body,'div','','townLine');
        node(line,'b',t.person);link(line,id,inventory[id]+' / '+n,inventory[id]>=n);
        const act=node(line,'div','','townAction');exchange(act,t);
      }
      node(body,'h3','市の露店　<em>金銀貨 '+inventory[CURRENCY]+'枚</em>');
      const market=node(body,'div','','townMarket');
      for(const [i,[s,id,n,price]] of townStock.entries()){
        const t=townOffer('buy',i);
        const b=button(market,image(id)+'<span>'+name(id)+' ×'+n+'<small>'+price+'枚'+(t.reason?' ・ '+t.reason:'')+'</small></span>',
          t.reason?null:()=>{if(townExchange(t))save(t.message)},'townItem');
        b.dataset.buy=i;
      }
    }
    if(tab===3){
      node(body,'h3','HP '+Math.ceil(player.hp)+' / '+maxHP()+'　水分 '+Math.ceil(player.water)+'　食料 '+Math.ceil(player.food));
      const actions=[
        ['draw',v.well,'手桶を携帯して井戸水3個を入手。'],
        ['drink',v.well,'水分 ＋50。手桶は不要。'],
        ['bathe',v.bath,'井戸水・薪・石鹸 各1個でHP ＋40。'],
        ['rest',v.inn,'金銀貨3枚でHP ＋30、水分・食料 各＋45。']
      ];
      if(site)actions.sort((a,b)=>Number(b[1]===site)-Number(a[1]===site));
      for(const [kind,id,desc] of actions){
        const line=node(body,'div','','townLine service');link(line,id);
        node(line,'p',desc);exchange(node(line,'div','','townAction'),townOffer(kind));
      }
      node(body,'p','牛を若葉で飼いならすと、世話の画面で手桶に牛乳を搾れます。');
    }
    button(root,'ゲームに戻る',start,'townDone').id='townDone';
    scroll.scrollTop=reset?0:y;
  }
  render();
}
$('townPause').onclick=()=>openTown();
