'use strict';
// Each row defines a district, a specialization, a capstone and six native
// substances. Each substance has a second, distinct associated deposit.
function civilizationCatalog(materials,forms,help){
  const lists=[
`星詠 星見の原 天球儀 5484bc 星砂 月晶 夜露 燐草 銀葉 天青石
樹霊 千年樹海 世界樹の苗 418963 精霊樹 翡翠苔 樹蜜 夢茸 香根 木霊石
泉術 虹の湖畔 不老の泉 308aa8 水晶蓮 泉雲母 夜光貝 碧砂 露藻 雨滴石
炎紋 火竜の尾根 不滅の聖火 bb503c 紅炎石 火蜥蜴の鱗 灰桜 焦土 溶岩珊瑚 炭花
風歌 鳴笛の高原 天翔の風琴 5aab9d 風鳴竹 羽根草 霞石 空綿 鈴藤 雲母岩
氷鏡 冬至の庭 永久氷室 6b99ce 霜花 青氷 白水晶 雪蛍石 氷柱草 氷銀
錬金 琥珀の丘 賢者の坩堝 c98946 琥珀 竜胆 黄金砂 白鉛 月硫黄 柘榴晶
月影 宵闇の森 半月の鏡 6553a1 黒蓮 影杉 月光蛾の繭 紫煙晶 幻菫 蝕石
雷祈 雷鳴の谷 雲上の雷鼓 9073c6 雷雲石 蒼雷樹 磁砂 稲光苔 球電晶 鳴鉄
花精 蜜色の花園 百花の大杯 d87795 蜜星花 虹繭 透蝶石 桃色土 薔薇晶 霊香草
夢織 眠りの砂海 夢渡りの寝台 9874ae 眠砂 白夜花 夢糸草 幻樹脂 紫雲英 眠珊瑚
結界 白銀の城壁 七重の守護陣 859bbb 白銀鉱 護符竹 星亀甲 衛晶 清塩 聖樫
時紋 砂時計の盆地 刻戻しの日時計 ac794b 時砂 年輪樹 化石花 宵鐘石 砂金苔 琥珀貝
竜語 竜骨の台地 古竜の石碑 916256 竜骨晶 黒角岩 火竜蘭 飛竜石 紅玉 竜血樹
音律 残響の峡谷 星々の大鐘 4a779d 音叉石 水琴竹 鈴蘭貝 響珊瑚 共鳴晶 鼓膜草
重力 浮島の群れ 天空の羅針盤 61538d 空石 浮遊根 隕晶 星鉛 飛砂 虚空蘭
創世 暁の聖域 星を結ぶ大門 b07b93 創世粘土 暁の真珠 始原樹 光脈石 朝星花 祈りの化石`,
`精工 鋼鉄の段丘 自律製作所 657d96 格子鋼 導電砂 白磁鉱 歯状石 研磨晶 形状記憶鉱
循環 再生プラント 複合再生槽 448b79 再生樹脂 藻鉄 緑素鉱 多孔岩 濾過繊維 炭素殻
水理 蒸気運河 大気凝縮塔 367b9a 毛管鉱 凝縮塩 水圧石 浸透膜礁 脱塩砂 冷媒晶
熱工 放熱峡谷 地熱交換炉 ad6044 蓄熱鉱 赤銅岩 耐熱雲母 焼結砂 黒鉛層 熱電石
空力 風洞高地 超音速浮上路 538da4 気泡石 翼型晶 剪断繊維 圧力砂 蜂巣鋼 軽金属鉱
低温 零度保管区 超伝導冷却槽 7199b6 極低温塩 超流動晶 凍結ゲル 氷膜石 霜鋼 真空殻
成形 積層工場群 物質造形機 a88966 粉末鋼 積層岩 造形粘土 発泡鉱 焼結灰 硬化樹脂
光学 光路迷宮 光子転写盤 4567a2 光学石 散乱膜岩 偏光晶 黒色ガラス 導光糸 青鏡鉱
送電 蓄電平野 軌道集電塔 bb8344 陽極鉱 陰極鉱 絶縁雲母 誘電晶 蓄電泥 電解塩
培養 緑化実験区 合成食料培養器 629958 栄養塩 触媒藻 無菌床土 光合成膜 糖質結晶 胞子珊瑚
情報 記憶回廊 分散演算中枢 7671ac 記憶珪砂 演算結晶 強誘電鉱 光磁気層 導波砂 格子基板
保全 防壁都市 自己修復ドック 7d8998 亜鉛層 保護樹脂 高張力鉱 耐震ゲル 防蝕塩 弾性岩
量子 確率盆地 量子同期時計 538992 量子井戸石 超格子晶 位相殻 透過砂 励起塩 干渉鉱
採掘 掘削環状路 自動採鉱設備 866455 超硬鉱 炭化砂 重晶岩 探査磁鉄 硬質粘土 結晶砥石
通信 共振アンテナ群 深宇宙通信局 577ba5 通信珪石 圧電晶 振動板岩 受光塩 共振鉱 波形ガラス
慣性 磁気軌道区 慣性制御機 565c89 磁束鉱 反重力晶 高密度塊 浮上砂 渦電石 慣性膜
転送 特異点都市 恒星間転送環 965c82 時空結晶 座標石 事象膜 真空鉱 星間砂 輝線結晶`
  ];
  const byId=[],worlds={},first=materials.length,names=new Set(materials.map(m=>m[0]));
  const products=[
    'の粉 の霊糸 の香油 の触媒 の羊皮紙 の石版 の祭壇 の敷石 の香木 の煉瓦 の飾り柱 の花窓 の紋章壁 の結晶灯 の魔墨 の宝珠 の古文書 の魔法陣 の雫 の果実酒 の疾風符 の泉 の跳躍陣 の風道 の書架 の天蓋 の彫像 の結界石 の霊脈炉 の礼拝堂 の星門 の詠唱譜 の秘石 の契約書 の聖櫃',
    '粉末 繊維 潤滑剤 焼結材 回路箔 基板 組立台 床板 梁 外装板 支柱 観測窓 遮蔽壁 作業灯 配線束 制御弁 演算素子 制御回路 電池 栄養パック 加速パック 給水機 昇降床 搬送床 記録棚 天井板 端末筐体 保護壁 充電器 管制室 連絡路 設計データ 位相素子 制御プログラム 中枢装置'
  ].map(s=>s.split(' '));
  const pattern=[0,1,2,3,4,5,6,7,8,9,10,11];
  for(const [which,text] of lists.entries()){
    const magic=!which,body=6+which;
    const w=worlds[body]={body,magic,name:magic?'魔法星ルミナ':'機械星ギアス',energy:magic?'魔力':'電力',ids:[],raw:[],recipes:[],schools:[],blocks:[],common:[]};
    const add=(name,color,school,slot,block,raw=false)=>{
      const id=materials.length;
      if(names.has(name))throw Error('重複 '+name);
      names.add(name);
      const icon=raw?slot:slot+13;
      const shade=[.93,1.08,.72,.84,1.16,.64,1.01,1.15,.8,.95,1.23,.86][icon%12];
      const hex=color.match(/../g).map((v,i)=>Math.min(244,Math.round(parseInt(v,16)*shade+(i===(icon%3)?12:0))).toString(16).padStart(2,'0')).join('');
      materials.push([name,'#'+hex]);forms[id]=block?'civilBlock':'canister';
      const d=byId[id]={id,name,body,magic,school,slot,raw,block,icon,depth:0};
      w.ids.push(id);if(block)w.blocks.push(id);if(raw)w.raw.push(id);
      help[id]=w.name+' ・ '+(school<0?'全域の地下':w.schools[school].zone)+'　'+(raw?'天然資源':'文明開発で用途を確認');
      return id;
    };
    for(const [i,name] of (magic?['霊脈岩','妖精の結晶']:['基礎合金','蓄電結晶']).entries())
      w.common.push(add(name,magic?['6b628a','59d3cb'][i]:['596579','f59a45'][i],-1,i,true,true));
    text.split('\n').forEach((line,i)=>{
      const [name,zone,cap,color,...native]=line.split(' ');
      const s={name,zone,cap,color,index:i,raw:[],made:[]};w.schools.push(s);
      const extra=magic?['の原石','の精髄','の結晶','の化石','の欠片','の凝晶']:['母岩','複合鉱','結晶体','薄層','凝集体','鉱床'];
      for(const n of pattern)s.raw.push(add(n<6?native[n]:native[n-6]+extra[n-6],color,i,n,true,true));
      for(let n=0;n<36;n++){
        const block=n===5&&i<13||n>=6&&n<=13||n>=21&&n<=30||n>=34;
        s.made.push(add(n===35?cap:name+products[which][n],color,i,n,block));
      }
    });
    // Orders always point backwards. Magic shares discoveries with a related
    // school. Engineering branches fan in at the controllers and at integration.
    for(const s of w.schools){
      const {raw:r,made:m,index:i}=s,[a,b]=w.common;
      const prev=w.schools[Math.max(0,i-1)],pair=w.schools[Math.floor((i-1)/2)]||s;
      const cost=magic?[
        [r[0]],[r[1]],[r[2]],[r[3],m[0]],[r[4],m[1]],[r[5],m[0]],
        [m[0],m[1]],[r[0],a],[r[1],m[1]],[r[3],m[2]],[m[7],m[8]],[r[4],m[2]],[m[9],m[4]],[r[2],m[0]],
        [m[2],r[6]],[m[3],r[7]],[m[4],m[14]],[m[16],m[15]],[b],[r[1],r[2]],[r[0],r[3]],
        [m[7],m[2]],[m[8],r[8]],[r[9],m[5]],[m[16],m[8]],[m[11],m[1]],[m[10],m[15]],[m[12],r[10]],
        [m[13],m[17]],[m[25],m[24]],[m[23],m[27]],[m[17],r[11]],[m[31],m[15]],[m[32],m[16]],[m[33],m[5]],[m[34],m[28]]
      ]:[
        [r[0]],[r[1]],[r[2]],[r[3],a],[m[0],r[4]],[m[4],r[5]],
        [m[0],m[1]],[r[0],m[3]],[r[1],m[0]],[r[3],m[1]],[m[8],m[9]],[r[4],m[3]],[m[7],m[9]],[r[2],m[1]],
        [m[4],m[1]],[m[3],r[6]],[m[5],r[7]],[m[14],m[16]],[b],[r[1],r[2]],[r[0],r[3]],
        [m[15],m[2]],[m[9],r[8]],[m[7],m[2]],[m[14],m[8]],[m[11],m[9]],[m[12],m[16]],[m[10],r[9]],
        [m[17],m[13]],[m[26],m[24]],[m[23],m[22]],[m[17],r[10]],[r[11],m[31]],[m[32],m[14]],[m[33],m[15]],[m[28],m[34]]
      ];
      m.forEach((id,n)=>{
        const d=byId[id];
        d.cost=cost[n].map(t=>[t,1]);
        // Split shared intermediates across branches, and keep one generator
        // for the work site when the other is spent on the final build.
        const paired=(n>=14&&n<=16)||n===19||(n>=21&&n<=28)||n===30;
        d.output=n<6?3:n>=7&&n<=13?4:paired?2:1;
        d.station=(n>=14&&n<=17||n>=24)?m[6]:null;
        const tier=Math.floor(i/4);
        d.power=n===35?12+2*tier:n>=28?4+tier:d.station?2:0;
        d.requires=[];
        if(i&&n===31)d.requires.push((magic?prev:pair).made[17]);
        if(n===35&&i>=4)d.requires.push(w.schools[i-(magic?4:3)].made[34]);
        if(n===35&&i===16)d.requires.push(...w.schools.slice(0,16).filter((_,k)=>k!==i-(magic?4:3)).map(t=>t.made[34]));
        if(n===34&&i>0&&i<11)d.requires.push(prev.made[34]);
        d.depth=1+Math.max(...cost[n].concat(d.requires,d.station||a).map(v=>byId[v].depth));
        w.recipes.push(d);
      });
    }
  }
  return {worlds,byId,first};
}
if(typeof module!=='undefined')module.exports=civilizationCatalog;
