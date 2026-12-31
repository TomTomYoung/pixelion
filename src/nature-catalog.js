'use strict';
// Append-only catalogue. The four values are gameplay parameters, not engineering data.
// H = cutting resistance, SG = relative mass, D = fire endurance, W = workability.
function natureCatalog({register,groups,wildSources,STICK,CORD,SAWMILL,processing}){
  const timber={},lumber={},stone={},species=[],leaves=[],rocks=[],bugs=[],mill={};
  const titles=['樹種別の原木','樹種別の木板','樹冠','岩塊','林床と昆虫'];
  for(const name of titles)groups[name]=[];
  function wild(group,key,label,tone,form,note){
    const id=register(key,label,tone,form,null,0,null,note);
    groups[titles[group]].push(id);wildSources[id]=note;return id;
  }
  for(const [i,entry] of [
    '深緑 28654b','芽吹き 88b84b','青針 297476','銀葉 7bb1a1','紅葉 c24431','桜霞 f697af',
    '黄金 e5aa37','常夏 268749','陰樹 435e35','孔雀 2f9a89','藤紫 9465ba','夜光 64dbc7'
  ].entries()){
    const [name,tone]=entry.split(' ');
    leaves.push(wild(2,'crown'+i,name+'の葉',tone,'canopy','樹冠から採取。葉の材料にも使える'));
  }
  // name, biome, architecture, height, spread, branching count, foliage, bark, board, H, SG %, D, W
  const rows=[
    'スギ 山地 spire 15 3 6 0 794532 dc996a 2 38 3 5',
    'ヒノキ 山地 spire 12 2 5 2 95613a f4d590 3 44 5 5',
    'モミ 山地 tier 12 4 4 0 664739 eace9c 2 41 2 4',
    'アカマツ 丘陵 wind 8 4 3 8 a94f34 e6ac67 3 54 3 4',
    'クロマツ 海岸 wind 7 4 4 0 4a3833 c7844b 4 59 4 3',
    'カラマツ 寒帯 tier 11 3 5 6 754535 c68149 4 52 4 3',
    'トウヒ 寒帯 spire 13 3 5 2 644638 ebcf98 2 43 2 4',
    'シラカバ 寒帯 fork 8 2 3 1 e2dec3 f1dab2 3 59 2 4',
    'ダケカンバ 山地 wind 6 3 3 6 ca9673 dc9a72 3 68 3 4',
    'イチョウ 丘陵 fan 10 4 6 6 77614a e4c575 2 48 3 5',
    'ソメイヨシノ 桜林 umbrella 6 4 5 5 623c3b e69c8c 3 58 3 4',
    'ヤマザクラ 桜林 fork 9 3 4 5 774146 c06d54 4 65 4 4',
    'シダレザクラ 桜林 veil 8 4 5 5 874548 f1ad9d 3 56 3 4',
    'イロハモミジ 丘陵 fork 6 3 6 4 8b5640 e39863 4 64 3 4',
    'サトウカエデ 温帯 dome 10 4 5 4 715040 f5dca8 5 72 3 3',
    'ブナ 温帯 dome 10 4 4 1 897766 e8b783 4 66 2 4',
    'ミズナラ 温帯 fork 11 4 6 0 634631 b8874f 5 70 4 3',
    'クヌギ 丘陵 fork 8 3 5 8 5d4639 b77942 5 85 4 2',
    'ケヤキ 温帯 fan 10 4 7 1 845a45 cf7e41 5 69 5 3',
    'クリ 丘陵 dome 7 3 5 8 78503c b28a51 4 60 5 4',
    'クルミ 温帯 umbrella 8 4 4 0 5c483a 865134 4 62 4 4',
    'キリ 草原 pillar 7 3 3 10 b8986f f8e2bc 1 28 2 5',
    'ニレ 温帯 fan 9 4 5 0 675039 d1a070 4 61 3 3',
    'ポプラ 草原 pillar 13 2 5 1 899078 ebd895 2 39 2 5',
    'シダレヤナギ 河畔 veil 7 4 6 1 6d6141 cead74 2 41 2 5',
    'ハンノキ 河畔 fork 8 3 4 8 604935 e6a17a 3 49 3 5',
    'メタセコイア 河畔 knees 11 3 4 4 844432 d38659 3 51 5 4',
    'ヌマスギ 湿地 knees 13 4 5 0 66382d bc6948 3 50 5 4',
    'ガジュマル 湿地 roots 7 4 5 7 91816a d4955a 3 56 3 3',
    'オヒルギ 汽水林 prop 6 3 5 8 713434 b4583b 5 89 5 2',
    'メヒルギ 汽水林 prop 5 2 4 1 906449 dd9367 4 76 4 3',
    'ヤエヤマヒルギ 汽水林 prop 8 4 7 0 683a31 a34d37 5 93 5 2',
    'マヤプシキ 汽水林 knees 7 3 6 9 695643 d6a076 4 62 4 3',
    'ヤシ 海岸 palm 9 4 6 7 986332 d8a04f 3 60 3 2',
    'タコノキ 海岸 prop 5 3 3 9 835431 e9b454 2 42 3 4',
    'バオバブ 乾燥地 bottle 8 4 6 8 967357 e1bb8d 1 31 2 3',
    'アカシア 乾燥地 umbrella 6 4 4 8 7c522d d97132 5 77 5 3',
    'リュウケツジュ 乾燥地 fan 6 4 8 9 7c6058 b94936 3 53 4 3',
    'オリーブ 乾燥地 wind 5 3 4 3 6a5641 d0a03e 5 88 5 2',
    'ユーカリ 草原 pillar 14 3 4 3 b4a18b d99471 4 75 4 2',
    'チーク 雨林 dome 11 4 5 7 785236 ae723c 4 68 5 4',
    'マホガニー 雨林 fork 12 4 6 0 653331 a84532 4 63 5 4',
    'バルサ 雨林 umbrella 10 4 3 1 c0ad91 f9e9bb 1 16 1 5',
    'コクタン 雨林 pillar 9 2 5 8 382d2b 39272d 5 112 5 1',
    'ベンガルボダイジュ 雨林 roots 9 4 7 9 73533c c79866 3 57 3 3',
    'セコイア 山地 giant 20 4 6 0 8e412b ba5b3c 3 44 5 4',
    '銀灯樹 地底 glow 6 2 4 11 476c77 90ccc6 2 46 3 4',
    '石根樹 地底 fork 5 2 3 10 524363 866994 5 96 5 1',
    '逆さ鐘樹 地底 pendant 5 2 5 9 405479 768cb9 3 48 4 4',
    '燠の木 火山 bottle 6 3 4 4 382932 99473d 5 82 5 2'
  ];
  for(const [i,row] of rows.entries()){
    const [name,zone,form,h,r,b,c,bark,board,H,G,D,W]=row.split(' ');
    const t={name,zone,form,h:+h,r:+r,b:+b,crown:leaves[c],hard:+H,sg:G/100,life:+D,work:+W};
    const stats='硬さ'+H+'　比重'+t.sg+'　耐久'+D+'　加工'+W;
    t.log=wild(0,'bole'+i,name+'の原木',bark,'bole',zone+' ・ '+stats);
    t.yield=2+Math.ceil(t.work/2);
    t.board=register('plank'+i,name+'の木板',board,'plank',titles[1],t.yield,[[t.log,1]],stats+'　製材機で'+(t.yield+2)+'枚');
    timber[t.log]=lumber[t.board]=t;
    mill[t.log]={...processing[SAWMILL],raw:t.log,out:t.board,give:t.yield+2,turns:10-t.work};
    species.push(t);
  }
  const terrain=[
    '安山岩 火山 column 696371 4','流紋岩 火山 flow c18175 4','軽石 火山 froth ccc9b2 1',
    '凝灰岩 火山 shelf c28a59 2','火山弾岩 火山 ball 593736 4','斑れい岩 山地 crag 435451 5',
    '閃緑岩 山地 stack 84908b 5','片麻岩 山地 fold 85787f 4','結晶片岩 寒帯 blade 577785 3',
    '珪岩 寒帯 tooth c4d7dd 5','蛇紋岩 丘陵 crag 408267 3','チャート 丘陵 blade 974740 5',
    '泥岩 湿地 shelf 645153 1','礫岩 河畔 ball 956d50 3','トラバーチン 河畔 steps edc28e 2',
    '白亜岩 海岸 arch eee8cf 1','サンゴ石灰岩 汽水林 froth e0bd99 2','赤色砂岩 乾燥地 arch bb5e37 2',
    '鉄鉱皮殻 乾燥地 table 914325 4','黒色粘板岩 温帯 shelf 42495a 3','緑色岩 雨林 stack 527844 4',
    '晶洞石 地底 geode 957bb9 4','海底熱水岩 海溝 chimney 284c53 4','枕状溶岩 海溝 pillow 3e455a 3',
    '月面角礫岩 灰月 ball 716d89 3','風食砂岩 赤土星 table c67651 2','氷晶岩 氷殻星 tooth 87e3ee 2',
    '硫化岩 硫黄星 chimney a79a38 3','蒸発岩 塩原星 steps f5cdc4 2','縞状鉄鉱層 草原 fold 985841 4',
    '桜花石 桜林 geode d49093 4','白雲岩 草原 column bcb6a4 3'
  ];
  for(const [i,row] of terrain.entries()){
    const [name,zone,form,color,H]=row.split(' ');
    const id=wild(3,'outcrop'+i,name,color,['shelf','fold','steps','table','flow'].includes(form)?'strata':'speckle',zone+' ・ 硬さ'+H+'　岩の材料にも使える');
    rocks.push(stone[id]={id,name,zone,form,hard:+H});
  }
  const flora=[
    ['林床の花','ff918e','花粉'],['森の果実','fa6a40','野いちご'],['垂れ蔦','659435','草紐'],
    ['低木の枝','829b48','木の棒'],['絨毯苔','729b43','培養土'],['光苔','56edcd','蛍光粉']
  ].map(([name,c,use],i)=>wild(4,'flora'+i,name,c,'wild','野外で調べて採集。'+use+'に加工できる'));
  for(const [i,row] of ['モンシロチョウ fcf3c3','アゲハチョウ ffbc34','オニヤンマ 53b9bf','ゲンジボタル 84ff9a','カブトムシ 813c27','クワガタムシ 543029','ナナホシテントウ ee413b','ミツバチ f3b83c','ハナムグリ 429c57','シジミチョウ 7caff1','洞窟コオロギ b99aca','ヒトダマガ f9beff'].entries()){
    const [name,c]=row.split(' ');
    bugs.push(wild(4,'bug'+i,name,c,'insect','飛ぶ姿に虫取り網を使う。採集記録は大陸地図から'));
  }
  const net=register('bugNet','草紐の虫取り網','80edd4','tool:bugNet',titles[4],1,[[STICK,2],[CORD,2]],'虫に近づき、照準を合わせて右クリックか「使う」');
  return {timber,lumber,stone,species,leaves,rocks,flora,bugs,net,mill,titles};
}
if(typeof module!=='undefined')module.exports=natureCatalog;
