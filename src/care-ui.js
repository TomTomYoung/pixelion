'use strict';
function openCare(a){
  showPage('care');
  const root=$('care');
  function refresh(message='',pending=false){
    const {feed,to,task,milk,yield:prize}=livestock[a.species],name=gameSpecies[a.species][0];
    const need=materials[feed][0],dest=to&&gameSpecies[to][0],count=free?'∞':inventory[feed];
    root.replaceChildren();
    function label(s,tag='p'){
      const n=document.createElement(tag);n.textContent=s;root.append(n);return n;
    }
    function button(id,s,fn,disabled=false){
      const n=label(s,'button');n.id=id;n.disabled=disabled;
      n.onclick=()=>{const msg=fn();if(msg){storeGame();refresh(msg);}};
      return n;
    }
    label(name+(a.growth?'の子　成長まで '+Math.ceil(a.growth)+'秒':'')+'　'+(a.bond?'飼育中 ・ '+orders[a.order]:'野生'),'h3');
    if(pending){
      label('この'+name+'を'+dest+'に変えますか？　元の種類には戻せません。');
      button('cancelConvert',name+'のまま飼う',()=>refresh());
      button('convertYes',dest+'に変える',()=>convertStock(a,to)?dest+'になりました':'条件を確認してください');
      return;
    }
    if(to)label('餌やり・放牧・繁殖だけなら、ずっと'+name+'のままです。家畜化は成体でなつき度 3 から。');
    label('なつき度 '+a.bond+' / 3　'+need+' × '+count+(free?'　クリエイト':''));
    button('feed','餌を与える ・ '+need+' 1',()=>feedStock(a)?name+'が食べました':'餌が足りません',!free&&!inventory[feed]);
    if(a.bond){
      for(const [k,v] of Object.entries(orders))button('order-'+k,v,()=>orderStock(a,k)&&v,a.order===k);
      if(task)button('produce',task+(milk?' ・ 守り45秒':' ・ '+materials[prize][0])+(a.produce?'　'+Math.ceil(a.produce)+'秒待ち':''),()=>collectStock(a)&&(milk?'牛乳を飲みました':materials[prize][0]+'を入手'),!!(a.growth||a.produce));
      if(milk&&!free)button('pailMilk',!inventory[village.pail]?'搾乳には木の手桶が必要':'手桶に搾る ・ 牛乳2個'+(a.produce?'　'+Math.ceil(a.produce)+'秒待ち':''),
        ()=>collectStock(a,true)&&'牛乳を2個入手しました',!inventory[village.pail]||!!(a.growth||a.produce));
      if(to)button('convert',dest+'に家畜化…',()=>refresh('',true),a.bond<3||!!a.growth);
      button('breed','繁殖 ・ '+need+' 2',()=>breedStock(a)?name+'の子が生まれました':'隣の足場・餌・頭数を確認してください',!mateFor(a)||(!free&&inventory[feed]<2)||herd.length>=48);
      label(a.rest?'次の繁殖まで '+Math.ceil(a.rest)+'秒':'繁殖には4マス以内に同じ種類の飼育中の成体が2頭必要です。');
    }
    const status=label(message||(!free&&!inventory[feed]?'先に'+need+'を集めましょう。':''));status.setAttribute('role','status');
    button('finishCare','ゲームに戻る',()=>{back();}).className='primary';
  }
  refresh();
}
