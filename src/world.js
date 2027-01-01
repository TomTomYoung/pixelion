// Pixelion — one unit is one block. Y points up, north is -Z.
'use strict';
const N = 144, BAND = 72, H = BAND*2, CHUNK = 16, POND = 22;
// Keep the original altitude and save keys from the floating islands upward.
// Geological Y measures the same grid with the ocean surface at 63.
const SEA_SURFACE=63, ROCK_Y=-64, BOTTOM=ROCK_Y-SEA_SURFACE;
const geologicalY=altitude=>SEA_SURFACE+Math.floor(altitude);
const mineMouth={x:65.5,z:111.5,name:'潮見坑'};
const SPACE_Y=80;
const inSpace=y=>y>=SPACE_Y;
const AIR=0, GRASS=1, SOIL=2, ROCK=3, LOG=4, LEAF=5, BLOOM=6, SAND=7,
  ORE=8, WOOD=9, BRICK=10, TILE=11, WHITE=12, PANE=13, LIGHT=14, GOLD=15,
  MOSS=16, DARK=17, CYAN=18, WATER=19, HERB=20, DAISY=21, POPPY=22, BELL=23;
// Keep the original water and flower IDs intact for saves and terrain.
const IRON_ORE=24, COPPER_ORE=25, AZURE=26, IRON=27, COPPER=28, MARBLE=29,
  STAINED=30, SAKURA=31, BOOKS=32, CHEST=33, CLOCK=34, SPRING=35, DASH=36,
  GATE=37, BLUE_LAMP=38, LANTERN=39, ROAD=40, FIREPLACE=41;
const PARQUET=42, CLAY=43, CELADON=44, LATTICE=45, STARRY=46, BLOSSOM_LAMP=47;
const PICK=48, AXE=49, SPADE=50, HAMMER=51, SCOPE=52, COMPASS=53;
const FENCE=54, BOARD=55, WINDOW=56, BARS=57, SLIDER=58, OAK_WINDOW=59, STEEL_WINDOW=60,
  OAK_RAIL=61, STEEL_RAIL=62, OAK_PIN=63, STEEL_PIN=64, SWITCH=65;
// Existing item IDs are part of the save format.
const REEL=66,GEARS=67,COIL=68,LENS=69,GOLD_PAPER=70,GLOWSTONE=71,
  MOSS_ROAD=72,FLOWER_BOX=73,PAPER_LAMP=74,STAR_LAMP=75,SUSHI_BELL=76,CHILLER=77;
const materials = [
  ['空気','#ffffff'], ['草地','#8cc94c'], ['土','#a76e49'], ['岩','#808492'],
  ['原木','#995234'], ['若葉','#56af54'], ['桜','#f893ad'], ['砂','#f8d796'],
  ['星晶石','#35d6ce'], ['木板','#db924f'], ['石レンガ','#9494a2'],
  ['赤瓦','#e35839'], ['白壁','#fff0cd'], ['窓ガラス','#9de3e5'],
  ['星灯り','#ffcb52'], ['金葉','#ffad2e'], ['苔岩','#638355'], ['古木材','#6a3937'],
  ['青瓦','#308d9a'], ['水','#27c4d4'], ['草','#649832'], ['白花','#fff8db'],
  ['朱花','#ff5332'], ['鈴花','#a680f2'],
  ['鉄鉱石','#766c77'], ['銅鉱石','#7b6260'], ['藍晶石','#3a507c'],
  ['鉄板','#94a9b4'], ['銅板','#c87343'], ['大理石','#e6e4e5'],
  ['ステンドグラス','#258ea9'], ['桜の板','#da8d83'], ['本棚','#804837'],
  ['収納箱','#b46d35'], ['空時計','#225574'], ['跳躍台','#39626a'],
  ['加速床','#34516c'], ['帰還石','#484779'], ['青灯り','#2183ae'],
  ['角ランタン','#f09230'], ['石畳','#898897'], ['暖炉','#764c49'],
  ['寄せ木','#c47842'], ['焼きレンガ','#bc5241'], ['青磁タイル','#52b7a6'],
  ['格子ガラス','#6b999a'], ['星空タイル','#334589'], ['桜灯り','#ed89ae'],
  ['鉄つるはし','#91b6ce'], ['木こり斧','#df6948'], ['石のシャベル','#86b5c7'],
  ['橋かけ槌','#cd7840'], ['遠めがね','#20becc'], ['島のコンパス','#f5b645'],
  ['木柵','#cc7837'], ['羽目板','#bb653d'], ['格子窓','#64dfe2'],
  ['鉄格子','#667e97'], ['伸縮門','#287d81'], ['木枠の格子窓','#b67139'],
  ['鉄枠の格子窓','#99bacd'], ['木の線','#bd773c'], ['鉄の線','#7094ab'],
  ['木の留め具','#df913c'], ['鉄の留め具','#a1bfd2'], ['面スイッチ','#f27538'],
  ['銅線リール','#c47146'], ['歯車ユニット','#53677a'], ['ばねユニット','#667a8d'],
  ['レンズガラス','#65c9e6'], ['金葉紙','#f2cb77'], ['蓄光石','#45c4ab'],
  ['苔の石畳','#687e53'], ['桜の花壇','#af654c'], ['金葉の行灯','#ffc054'],
  ['星見灯','#51589b'], ['寿司の呼び鈴','#ffac34'], ['豆腐冷却器','#4dc5da']
];
const recipes = [
  [LIGHT,1,[[ORE,1],[LOG,1]]], [WOOD,4,[[LOG,1]]], [BRICK,4,[[ROCK,3]]],
  [PANE,4,[[SAND,2]]], [WHITE,6,[[SAND,2],[ROCK,1]]],
  [TILE,4,[[SOIL,2],[ROCK,1]]], [DARK,4,[[LOG,1],[SOIL,1]]],
  [CYAN,8,[[ORE,1],[ROCK,2]]],
  [COPPER,4,[[COPPER_ORE,2],[ROCK,1]]],
  [MARBLE,6,[[WHITE,2],[ROCK,2]]], [STAINED,4,[[PANE,2],[AZURE,1]]],
  [SAKURA,6,[[WOOD,2],[BLOOM,1]]], [BOOKS,2,[[WOOD,3],[LEAF,2]]],
  [CHEST,1,[[WOOD,4]]], [CLOCK,1,[[WOOD,2],[ORE,1]]],
  [SPRING,2,[[IRON,1],[LEAF,2]]], [DASH,3,[[COPPER,1],[ORE,1]]],
  [GATE,1,[[AZURE,1],[BRICK,2]]], [BLUE_LAMP,3,[[PANE,2],[AZURE,1]]],
  [LANTERN,3,[[COPPER,1],[PANE,1]]], [ROAD,8,[[ROCK,2],[SAND,1]]],
  [FIREPLACE,1,[[BRICK,4],[LOG,1]]],
  [PARQUET,8,[[WOOD,3],[DARK,1]]], [CLAY,6,[[SOIL,3],[SAND,1]]],
  [CELADON,6,[[WHITE,2],[CYAN,1]]], [LATTICE,4,[[PANE,2],[DARK,1]]],
  [STARRY,6,[[AZURE,1],[TILE,2]]], [BLOSSOM_LAMP,3,[[BLOOM,2],[PANE,1],[ORE,1]]],
  [HAMMER,1,[[WOOD,2],[BRICK,2]]], [SCOPE,1,[[PANE,2],[WOOD,2]]],
  [SPADE,1,[[ROCK,1],[WOOD,2]]], [AXE,1,[[ROCK,2],[WOOD,1]]],
  [PICK,1,[[IRON,1],[WOOD,2]]], [COMPASS,1,[[COPPER,1],[ORE,1]]],
  [FENCE,4,[[WOOD,2]]], [SLIDER,1,[[WOOD,3],[BRICK,1]]],
  [BOARD,4,[[WOOD,1]]], [WINDOW,3,[[PANE,1]]], [BARS,4,[[IRON,1]]],
  [OAK_RAIL,8,[[WOOD,1]]], [STEEL_RAIL,8,[[IRON,1]]],
  [OAK_PIN,8,[[OAK_RAIL,1]]], [STEEL_PIN,8,[[STEEL_RAIL,1]]],
  [OAK_WINDOW,1,[[WINDOW,1],[OAK_RAIL,4]]], [STEEL_WINDOW,1,[[WINDOW,1],[STEEL_RAIL,4]]],
  [SWITCH,2,[[WOOD,1],[PANE,1]]],
  [REEL,3,[[COPPER,1],[OAK_RAIL,2]]],
  [GEARS,2,[[COPPER,1],[OAK_PIN,2]]],
  [COIL,2,[[STEEL_RAIL,2],[WOOD,1]]],
  [LENS,2,[[PANE,2],[SAND,1]]],
  [GOLD_PAPER,4,[[GOLD,1],[LEAF,1]]],
  [GLOWSTONE,2,[[MOSS,1],[ORE,1],[PANE,1]]],
  [MOSS_ROAD,4,[[MOSS,1],[ROAD,2]]],
  [FLOWER_BOX,2,[[GRASS,1],[BLOOM,1],[BOARD,2]]],
  [PAPER_LAMP,2,[[GOLD_PAPER,2],[OAK_RAIL,4],[LIGHT,1]]],
  [STAR_LAMP,1,[[GLOWSTONE,1],[LENS,1],[REEL,1]]],
  [SUSHI_BELL,1,[[GEARS,1],[COIL,1],[WOOD,1]]],
  [CHILLER,1,[[GLOWSTONE,1],[REEL,1],[SWITCH,1]]]
];
// Append-only registry. The original 77 numbers and the uncollectible IDs stay intact.
// Each entry is a terrain resource, a placeable product, a hand tool or ammunition.
const age={},forms={},requires={},sources={},arrows={},hearths=[];
const categories=['石・骨','暮らし','火・炉','金属','弓矢','料理','農産加工','剣・槍','楯・鎧','衣服・履物','牧畜・動力','製鉄','陶器','ねじ・工作機械','銃・砲','宇宙船','電気・制御','物流・自動化','石油・化学','趣味・文化','地質・加工','採集素材','自然の恵み','魚介・海藻','漁業・養殖','水産加工','川と海の料理'];
const byCategory=Object.fromEntries(categories.map(s=>[s,[]]));
function register(key,label,color,form,category,output,cost,help='',gear=[]){
  const id=materials.length;
  if(id>=1023||age[key]||materials.some(([n])=>n===label))throw Error('Duplicate or full: '+label);
  age[key]=id;materials.push([label,'#'+color]);forms[id]=form;
  if(category){
    byCategory[category].push(id);
    recipes.push([id,output,cost]);
  }
  if(gear.length)requires[id]=gear;
  if(help)ageHelp[id]=help;
  return id;
}
const ageHelp={};
function resource(k,n,c,shape='ore'){
  const id=register(k,n,c,shape);
  sources[id]=null;return id;
}
const FLINT=resource('flint','火打石','384563','flint'),PYRITE=resource('pyrite','黄鉄鉱','d6aa51'),
  BONE=resource('bone','骨','ece0bf','bone'),ANTLER=resource('antler','鹿角','d9a779','antler'),
  FEATHER=resource('feather','羽根','f8ece0','feather'),HIDE=resource('hide','獣皮','b97040','hide'),
  SINEW=resource('sinew','腱','e1b098','rope'),TUSK=resource('tusk','牙','fff2d8','antler'),
  SHELL=resource('shell','貝殻','f9bc9a','shell'),MUD=resource('mud','粘土','b47c63','soil'),
  OBSIDIAN=resource('obsidian','黒曜石','403576','flint'),NATIVE=resource('native','自然銅','df8861'),
  TIN_ORE=resource('tinOre','錫鉱石','a9cdde'),DUST_GOLD=resource('dustGold','砂金','ffd13f'),
  SILVER_ORE=resource('silverOre','銀鉱石','e6eaff'),METEOR=resource('meteor','隕鉄','8455af'),
  IRON_SAND=resource('ironSand','砂鉄','4e5663'),HEMP=resource('hemp','麻','85b34b','fiber'),
  COTTON=resource('cotton','綿','fff8d4','fiber'),BAMBOO=resource('bamboo','竹','82ac41','bamboo'),
  FAT=resource('fat','動物脂','ffe4ac','hide'),FLEECE=resource('fleece','羊毛','f1ebe7','fiber'),
  HIVE=resource('hive','蜂の巣','eda733','honey'),COCOON=resource('cocoon','繭','e5e2bf','fiber'),
  WEB=resource('web','蜘蛛糸','b7cee1','rope'),FISH=resource('fish','魚','70becb','fish'),
  ZINC_ORE=resource('zincOre','亜鉛鉱石','8ab3b7'),LEAD_ORE=resource('leadOre','鉛鉱石','687893'),
  NICKEL_ORE=resource('nickelOre','ニッケル鉱石','83b796'),CHROME_ORE=resource('chromeOre','クロム鉱石','b6c278'),
  BAUXITE=resource('bauxite','ボーキサイト','d46039'),TITAN_ORE=resource('titanOre','チタン鉱石','8596bd'),
  CINNABAR=resource('cinnabar','辰砂','e63b35');
let family=categories[0];
function product(k,n,c,shape,count,cost,help='',gear=[]){
  return register(k,n,c,shape,family,count,cost,help,gear);
}
function implement(k,n,c,shape,cost,help,gear=[]){
  const id=product(k,n,c,'tool:'+shape,1,cost,help,gear);
  return id;
}
const CHOPPER=implement('chopper','打製石器','8094ac','chip',[[ROCK,1]],'葉・皮・骨の採取と加工に使う'),
  FLAKE=product('flake','石片','8b97ac','flint',4,[[ROCK,2]]),
  BLADE=product('blade','石刃','8298b1','blade',2,[[FLAKE,2]],'', [CHOPPER]),
  STICK=product('stick','木の棒','d08b44','stick',4,[[WOOD,1]]),
  CORD=product('cord','草紐','9dbe5e','rope',3,[[LEAF,1]]),
  STONE_PICK=implement('pick','石のつるはし','99a1ad','pick',[[ROCK,2],[STICK,1]],'岩や鉱石を奥へ2マス掘る'),
  STONE_AXE=implement('axe','石斧','949bb2','axe',[[ROCK,1],[STICK,1]],'原木を上へ3マス切る'),
  MALLET=implement('mallet','石槌','8e8494','hammer',[[ROCK,2],[STICK,1]],'岩を左右に3マス砕く。自然銅を加工できる'),
  HOE=implement('hoe','石の鍬','87899e','hoe',[[FLAKE,2],[STICK,1]],'草地を耕し、麻を収穫する'),
  POLISHED=implement('polished','磨製石斧','557e82','axe',[[STONE_AXE,1],[SAND,1]],'原木を上へ4マス切る。精密木工に使う'),
  NEEDLE=product('needle','骨針','fff5d2','pin',2,[[BONE,1]],'革や布を縫う。工作時はかばんに残る',[CHOPPER]),
  AWL=product('awl','骨錐','ead8ac','blade',1,[[BONE,1],[STICK,1]],'穴を開ける工具',[CHOPPER]),
  HOOK=product('hook','骨の釣り針','ece6c5','hook',3,[[BONE,1]],'釣り竿の先端',[CHOPPER]),
  SPEAR=implement('spear','骨槍','efe5d2','spear',[[BONE,1],[STICK,2],[CORD,1]],'近くの獲物を狙う。水辺では魚を獲る'),
  HORN_PICK=implement('hornPick','鹿角のつるはし','e5b486','pick',[[ANTLER,1],[STICK,1]],'土・砂・粘土を奥へ3マス掘る'),
  PRESS=product('press','鹿角の押圧具','dba979','antler',1,[[ANTLER,1],[STICK,1]],'黒曜石の精密加工に使う'),
  OBS_BLADE=product('obsBlade','黒曜石の刃','9577e9','blade',4,[[OBSIDIAN,1]],'黒曜石の矢に使う',[PRESS]),
  DAGGER=implement('dagger','牙の短剣','ffefc8','knife',[[TUSK,1],[CORD,1]],'獲物を近くで狙う。皮や腱の束も切れる'),
  SHELL_KNIFE=product('shellKnife','貝刃','f4cdad','blade',2,[[SHELL,1]]),
  POWDER=product('powder','骨粉','eddebc','soil',4,[[BONE,1]],'肥料に加工できる',[MALLET]),
  GLUE=product('glue','膠','da8b35','jar',4,[[BONE,1],[HIDE,1]],'合成弓や家具用の接着剤');
family=categories[1];
const ROPE=product('rope','ロープ','deae62','rope',2,[[CORD,3]]),
  BARK=product('bark','樹皮','a96542','wood',4,[[LOG,1]]),
  SAP=product('sap','樹脂','f1a02d','jar',2,[[BARK,2]]),
  THREAD=product('thread','縫い糸','fff0ca','rope',4,[[SINEW,1]]),
  LEATHER=product('leather','なめし革','af6532','hide',2,[[HIDE,1],[BARK,1]],'革袋やふいごに使う',[CHOPPER]),
  BAG=product('bag','革袋','bc7545','bag',1,[[LEATHER,1],[THREAD,1]],'送風用の革袋',[NEEDLE]),
  BELLOWS=product('bellows','ふいご','b5653d','bellows',1,[[BAG,1],[WOOD,2],[BAMBOO,1]],'製錬炉に取り付ける送風器'),
  LEATHER_COAT=product('coat','革鎧','b97040','coat',1,[[LEATHER,3],[THREAD,2]],'装備すると衝撃を半減',[NEEDLE]),
  HEMP_YARN=product('hempYarn','麻糸','c4bf89','rope',4,[[HEMP,1]]),
  LINEN=product('linen','麻布','cec18f','cloth',2,[[HEMP_YARN,3]]),
  COTTON_YARN=product('cottonYarn','綿糸','f7ebcb','rope',4,[[COTTON,1]]),
  CLOTH=product('cloth','綿布','eae8d6','cloth',2,[[COTTON_YARN,3]]),
  SILK=product('silk','絹糸','ffdfed','rope',3,[[COCOON,1]]),
  NET=product('net','麻糸の漁網','699bab','net',1,[[HEMP_YARN,2],[WEB,1]]),
  ROD=implement('rod','麻糸の釣り竿','76d6e0','rod',[[BAMBOO,1],[HOOK,1],[HEMP_YARN,1]]),
  BASKET=product('basket','竹籠','dfac6a','net',2,[[BAMBOO,1],[CORD,1]]),
  FISH_OIL=product('fishOil','魚油','daaa34','jar',2,[[FISH,1]],'', [SHELL_KNIFE]),
  HONEY=product('honey','蜂蜜','f8b730','jar',3,[[HIVE,1]]),
  WAX=product('wax','蜜蝋','e6a348','soil',3,[[HIVE,1]]),
  PAPER=product('paper','樹皮紙','efd7a3','cloth',4,[[BARK,2]]),
  TENT=product('tent','天幕生地','c17d58','cloth',4,[[LINEN,1],[LEATHER,1],[ROPE,1]],'革と麻を縫い合わせた天幕用の建材',[NEEDLE]),
  BLANKET=product('blanket','毛織物','c24c4b','cloth',3,[[FLEECE,1],[THREAD,1]],'赤い織り模様の内装材',[NEEDLE]),
  SOIL_RICH=product('soilRich','培養土','684132','soil',4,[[SOIL,2],[POWDER,1]]),
  LADDER=product('ladder','梯子足場','b98a55','ladder',4,[[STICK,4],[ROPE,1]],'隣で上昇操作を続けると登れる'),
  RAFT=product('raft','竹の足場','9ca947','bamboo',6,[[BAMBOO,2],[ROPE,1]]);
family=categories[2];
const IGNITER=implement('igniter','火打ち具','f5ae44','spark',[[FLINT,1],[PYRITE,1]],'炉や木材に点火。木材は延焼！ 再使用で消火'),
  FUEL=product('fuel','薪','bb7441','wood',4,[[LOG,1]],'燃料60秒分。設備を狙って燃料追加'),
  CAMP=product('camp','焚き火台','845036','camp',1,[[FUEL,2],[ROCK,2]],'設置して火打ち具で点火。4マス以内で調理・炭焼き',[IGNITER]),
  COAL=product('coal','木炭','404458','soil',4,[[FUEL,2]],'燃料180秒分。手に持って設備に燃料追加',[CAMP]),
  ASH=product('ash','灰','a7a2a1','soil',3,[[FUEL,1]],'石鹸の材料',[CAMP]),
  SOAP=product('soap','石鹸','f7dab0','bar',3,[[FAT,1],[ASH,1]],'乳白色の装飾ブロック',[CAMP]),
  ADOBE=product('adobe','日干しレンガ','c59564','brick',4,[[MUD,1],[CORD,1]]),
  KILN=product('kiln','焼成窯','ae6347','kiln',1,[[ADOBE,4],[ROCK,2]],'設置後に点火。土器・耐火レンガ・瓶を焼く',[IGNITER]),
  FIREBRICK=product('firebrick','耐火レンガ','8e493e','brick',6,[[MUD,2],[COAL,1]],'',[KILN]),
  POT=product('pot','土鍋','cc7852','pot',1,[[MUD,1],[COAL,1]],'焚き火で煮炊きする',[KILN]),
  VASE=product('vase','甕','468aa1','jar',2,[[MUD,2],[COAL,1]],'青い釉薬の壺',[KILN]),
  CRUCIBLE=product('crucible','るつぼ','665368','pot',1,[[MUD,1],[FIREBRICK,1]],'合金を作る容器',[KILN]),
  MOLD=product('mold','鋳型','776553','mold',1,[[MUD,1],[SAND,1]],'鋳物を作る型',[KILN]),
  BOTTLE=product('bottle','ガラス瓶','70cacc','jar',4,[[SAND,2],[COAL,1]],'液体の容器',[KILN]),
  PIPE=product('pipe','陶管','cb6b48','pipe',4,[[MUD,1],[COAL,1]],'水源とつないで通水。放水する側を狙い R で開閉。揚水ねじで上2マスまで送水',[KILN]),
  CHIMNEY=product('chimney','煙突','8a615a','pipe',2,[[PIPE,2],[FIREBRICK,1]]),
  FORGE=product('forge','製錬炉','4f5968','forge',1,[[FIREBRICK,4],[BELLOWS,1],[CHIMNEY,1]],'点火して鉄鉱石や鉧を鉄塊に。鋼と鉄板も連続加工できる',[IGNITER]),
  TORCH=product('torch','松明','ea8043','torch',4,[[STICK,2],[SAP,1]],'暖かい光の照明',[CAMP]),
  CANDLE=product('candle','蜜蝋灯','ffc151','candle',4,[[WAX,1],[COTTON_YARN,1]],'小さな炎が光る',[CAMP]),
  SOUP=product('soup','魚の煮込み','fd9254','pot',2,[[FISH,1],[HONEY,1]],'地上の移動速度1.4倍・20秒',[POT,CAMP]);
hearths.push(CAMP,KILN,FORGE);

family=categories[3];
const CU=product('cu','銅塊','d67c46','bar',3,[[NATIVE,1]],'自然銅を石槌で加工',[MALLET]),
  TIN=product('tin','錫','aed8e5','bar',4,[[TIN_ORE,1],[COAL,1]],'', [FORGE]),
  BRONZE=product('bronze','青銅','54ab8f','bar',4,[[CU,3],[TIN,1]],'', [CRUCIBLE,FORGE]),
  GOLD_BAR=product('goldBar','金塊','ffbf2d','bar',1,[[DUST_GOLD,2]],'砂金を集めて成形',[MALLET]),
  SILVER=product('silver','銀塊','e4ebff','bar',3,[[SILVER_ORE,1],[COAL,1]],'鏡・銀線・銀の矢に使う',[FORGE]),
  FE=product('fe','鉄塊','8591ab','bar',4,[[IRON_ORE,2],[COAL,1]],'鉄鉱石を製錬する。炉内では鉧からも作れる',[FORGE]),
  STEEL=product('steel','鋼','61799a','bar',4,[[FE,2],[COAL,1]],'鋼のつるはしやばね鋼に使う',[FORGE]),
  ZINC=product('zinc','亜鉛','9bbcb6','bar',3,[[ZINC_ORE,1],[COAL,1]],'真鍮の材料',[FORGE]),
  BRASS=product('brass','真鍮','d7a443','bar',4,[[CU,2],[ZINC,1]],'歯車や鏑矢の材料',[CRUCIBLE,FORGE]),
  LEAD=product('lead','鉛','5d6d7f','bar',3,[[LEAD_ORE,1],[COAL,1]],'重りや電池に使う',[FORGE]),
  NICKEL=product('nickel','ニッケル','9db9a6','bar',3,[[NICKEL_ORE,1],[COAL,1]],'電池用の金属',[FORGE]),
  CHROME=product('chrome','クロム','c8ccbd','bar',3,[[CHROME_ORE,1],[COAL,1]],'ステンレス鋼に使う',[FORGE]),
  STAINLESS=product('stainless','ステンレス鋼','ced9e1','bar',4,[[STEEL,2],[CHROME,1]],'光沢のある建材',[FORGE]),
  ELECTRUM=product('electrum','エレクトラム','f4d78a','bar',3,[[GOLD_BAR,1],[SILVER,1]],'金と銀の合金',[CRUCIBLE,FORGE]),
  MERCURY=product('mercury','水銀','9cbbde','jar',2,[[CINNABAR,1],[BOTTLE,1]],'空の温度計の材料',[FORGE]),
  NEEDLE_CU=product('needleCu','銅針','d47244','pin',6,[[CU,1]]),
  GOLD_FOIL=product('foil','金箔','efb741','cloth',8,[[GOLD_BAR,1]],'装飾用の薄い金',[MALLET]),
  MIRROR=product('mirror','銀鏡','b3e0f3','mirror',2,[[SILVER,1],[PANE,1]]),
  SILVER_WIRE=product('wire','銀線','dde6f1','rope',4,[[SILVER,1]]),
  CURRENCY=product('coin','金銀貨','ffda97','coin',6,[[ELECTRUM,1]],'星の刻印の貨幣',[MOLD]),
  BRONZE_BELL=product('bronzeBell','青銅の鐘','559781','bell',1,[[BRONZE,2],[ROPE,1]],'置いて鳴らすと寿司が集まる',[MOLD]),
  BRONZE_AXE=implement('bronzeAxe','青銅斧','57c1a1','axe',[[BRONZE,2],[STICK,1]],'上へ6マス伐採',[MOLD]),
  STEEL_PICK=implement('steelPick','鋼のつるはし','a5cee9','pick',[[STEEL,2],[STICK,1]],'岩と鉱石を奥へ5マス掘る'),
  NAIL=product('nail','鉄釘','98aabb','pin',8,[[IRON,1]]),
  SOLDER=product('solder','はんだ','b3b7b9','rope',4,[[TIN,1],[CU,1]],'電子部品の接合用',[FORGE]),
  SPRING_STEEL=product('springSteel','ばね鋼','55778a','coil',3,[[STEEL,1],[NICKEL,1]],'', [FORGE]),
  RAIL=product('rail','レール','a5adbc','track',6,[[IRON,2],[STICK,2],[NAIL,2]],'直線上を走ると加速'),
  GEARBOX=product('gearbox','真鍮の歯車箱','d49a51','gear',2,[[BRASS,1],[GEARS,1]],'動力機械の歯車',[MOLD]),
  WATERWHEEL=product('waterwheel','水車','aa6942','wheel',1,[[WOOD,4],[NAIL,2]],'水の隣に置くと回転して発電',[POLISHED]),
  WIND=product('wind','風力発電機','76aca9','wheel',1,[[CLOTH,2],[GEARBOX,1],[REEL,1]],'頭上が開けていれば発電'),
  STEAM=product('steam','蒸気機関','456071','engine',1,[[STEEL,2],[PIPE,2],[GEARBOX,1]],'点火して発電する',[FORGE]),
  BATTERY=product('battery','蓄電池','4f7185','cell',2,[[LEAD,1],[NICKEL,1],[REEL,1]]),
  ALU=product('aluminium','アルミニウム','b1ceda','bar',4,[[BAUXITE,1],[BATTERY,1]],'飛行装置の軽量部材',[FORGE]),
  TI=product('titanium','チタン','8995cc','bar',3,[[TITAN_ORE,1],[ALU,1]],'浮遊装置の軽量部材',[FORGE]),
  CIRCUIT=product('circuit','電子回路','207c6c','chip',2,[[SOLDER,1],[SILVER_WIRE,1],[GOLD_FOIL,1]]),
  SENSOR=product('sensor','感知灯','42bfc9','cell',2,[[CIRCUIT,1],[LENS,1]],'発電機と銅端子・銅の線で結ぶ。6マス未満で点灯'),
  WEATHER=product('weather','空の温度計','bb5e46','dial',1,[[MERCURY,1],[PANE,1]],'R で気温、風、日の出と日没、3時間ごとの予報を表示'),
  STAR_CORE=product('core','星晶核','3de9ec','core',1,[[METEOR,1],[ORE,2],[CIRCUIT,1]]),
  LIFT=product('lift','浮遊装置','8492de','core',1,[[STAR_CORE,1],[TI,1],[SPRING_STEEL,1]],'上に乗ると上空へ浮かび上がる'),
  TRANSFER=product('transfer','転送台','b176e5','core',2,[[STAR_CORE,1],[STAINLESS,1],[BATTERY,1]],'2台以上置いて使うと次の台へ転送');
hearths.push(STEAM);
family=categories[4];
const BOW=implement('bow','木の弓','e4a356','bow',[[WOOD,2],[CORD,1]],'右クリックで発射。Qで矢を選ぶ'),
  LAMINATED=implement('laminated','合成弓','7fe1d7','bow',[[BOW,1],[ANTLER,1],[GLUE,1],[SINEW,1]],'初速が上がり矢が遠くまで届く',[AWL]),
  TARGET=product('target','弓の的','c64133','target',2,[[WOOD,1],[PAPER,1]],'中心に近いほど高得点。的に当たった矢・弾は戻る'),
  SHAFT=product('shaft','矢柄','d69248','stick',8,[[STICK,2]]),
  FLETCH=product('fletch','羽根付きの矢柄','cc9957','feather',8,[[SHAFT,8],[FEATHER,1]]);
function arrow(k,n,c,num,cost,speed,damage,effect,desc){
  const id=product(k,n,c,'arrow',num,cost,desc);
  arrows[id]={speed,damage,effect};return id;
}
const WOOD_ARROW=arrow('woodArrow','木の矢','cca46e',8,[[SHAFT,8]],18,1,'plain','羽根なしで作れる練習用'),
  STONE_ARROW=arrow('stoneArrow','石の矢','95a0ad',8,[[FLETCH,8],[FLAKE,2]],21,2,'plain','石片を使う狩りの矢'),
  BONE_ARROW=arrow('boneArrow','骨の矢','f3e4bb',8,[[FLETCH,8],[BONE,1]],26,2,'plain','軽く、石よりも速い'),
  FLINT_ARROW=arrow('flintArrow','火打石の矢','6783b6',8,[[FLETCH,8],[FLINT,1]],24,3,'plain','火打石の鋭い矢じり。着火はしない'),
  BLACK_ARROW=arrow('blackArrow','黒曜石の矢','ab77e8',8,[[FLETCH,8],[OBS_BLADE,2]],27,5,'fragile','高威力。地面に当たると割れる'),
  COPPER_ARROW=arrow('cuArrow','銅の矢','e4814b',8,[[FLETCH,8],[CU,1]],24,2,'switch','面スイッチの中心を射ると作動'),
  BRONZE_ARROW=arrow('bronzeArrow','青銅の矢','63c19b',8,[[FLETCH,8],[BRONZE,1]],28,4,'plain','速さと威力に優れる'),
  IRON_ARROW=arrow('ironArrow','鉄の矢','bdcbd9',8,[[FLETCH,8],[IRON,1]],25,5,'plain','重く、威力が高い'),
  GOLD_ARROW=arrow('goldArrow','金の矢','ffca33',4,[[FLETCH,4],[GOLD_BAR,1]],20,3,'return','命中時に手元へ戻る'),
  SILVER_ARROW=arrow('silverArrow','銀の矢','daeafb',6,[[FLETCH,6],[SILVER,1]],34,4,'plain','最も速く、落下が小さい'),
  FIRE_ARROW=arrow('fireArrow','火矢','ff6526',4,[[WOOD_ARROW,4],[FISH_OIL,1],[CLOTH,1]],21,1,'fire','焚き火台や炉に点火。豆腐の導火線にも着火'),
  ICE_ARROW=arrow('iceArrow','氷の矢','48e4ff',4,[[STONE_ARROW,4],[GLOWSTONE,1]],22,1,'ice','火を消し、豆腐を12秒冷却'),
  LIGHT_ARROW=arrow('lightArrow','光の矢','fff27c',4,[[WOOD_ARROW,4],[ORE,1]],25,1,'light','着弾点を30秒照らす'),
  WHISTLE_ARROW=arrow('whistleArrow','鏑矢','f27899',4,[[BONE_ARROW,4],[BRASS,1]],23,0,'call','着弾点に近い寿司を10秒間呼ぶ');
// Attachments are stored on slots, not as volume blocks.
requires[FIRE_ARROW]=[IGNITER];
function fitting(k,n,color,form,count,cost,help){
  const id=register(k,n,color,form,null);
  recipes.push([id,count,cost]);ageHelp[id]=help;return id;
}
const CANVAS_FACE=fitting('tentFace','革の天幕','d28558','cover',4,[[TENT,1]],'人・水・矢を遮る革の面'),
  WEB_FACE=fitting('netFace','麻の網','ceb482','netFace',3,[[NET,1]],'人を止め、水と矢を通す'),
  BONE_FACE=fitting('boneFace','骨の柵','ebdec1','fence',3,[[BONE,2],[CORD,1]],'人を止め、水と矢を通す骨の柵'),
  MIRROR_FACE=fitting('mirrorFace','銀の鏡板','99d7ec','cover',2,[[MIRROR,1]],'遮蔽用の銀色の面'),
  ROPE_EDGE=fitting('ropeEdge','縄の線','d39f51','line',4,[[ROPE,1]],'辺に沿わせる縄'),
  BONE_EDGE=fitting('boneEdge','骨の線','e3d6b7','line',4,[[BONE,1]],'辺に取り付ける骨組み'),
  CU_EDGE=fitting('cuEdge','銅の線','e98953','line',8,[[REEL,1]],'銅端子を結んで送電。通電すると金色になる'),
  ROPE_PIN=fitting('ropePin','縄の結び目','c99e5f','pin',4,[[CORD,1]],'頂点の結び目'),
  BONE_PIN=fitting('bonePin','骨釘','e5dfce','pin',4,[[BONE,1]],'頂点の骨製の留め具'),
  CU_PIN=fitting('cuPin','銅端子','d77040','pin',4,[[NEEDLE_CU,1]],'発電機・感知灯の頂点に付けて銅の線と接続');
// Portable cookware and meals never occupy a grid cell. Keep the original clay pot and stew IDs.
const EGG=resource('egg','鳥の卵','ffebbe','egg'),MUSHROOM=resource('mushroom','キノコ','cc5339','mushroom');
family='料理';
const IRON_POT=product('ironPot','鉄鍋','435369','stockpot',1,[[IRON,2],[STICK,1]],'持って使うと料理を開く。煮込み用'),
  PAN=product('pan','フライパン','43566f','pan',1,[[IRON,1],[STICK,1]],'持って使うと料理を開く。炒め物と焼き物用');
const dishEffects={speed:'地上の移動速度1.4倍',jump:'ジャンプ強化',guard:'爆風の勢い半減',swim:'泳ぐ速さ2倍',glow:'周囲を照らす'};
const dishes={[SOUP]:{effect:'speed',seconds:20}};
function dish(k,n,c,form,count,cost,vessel,effect,seconds,station=CAMP){
  const id=product(k,n,c,form,count,cost,dishEffects[effect]+'・'+seconds+'秒',[vessel,station].filter(Boolean));
  dishes[id]={effect,seconds};return id;
}
const FRIED_EGG=dish('friedEgg','目玉焼き','ffc344','fried',1,[[EGG,1]],PAN,'jump',35),
  HOTPOT=dish('hotpot','キノコ鍋','d58447','stew',2,[[MUSHROOM,2],[FISH,1]],IRON_POT,'guard',60),
  BROTH=dish('broth','魚のあら汁','f9b14a','stew',2,[[FISH,1],[BONE,1]],IRON_POT,'swim',60),
  FRIED_FISH=dish('friedFish','魚のソテー','ff8852','fried',2,[[FISH,1],[FISH_OIL,1]],PAN,'speed',50),
  OMELET=dish('omelet','キノコオムレツ','ffe173','fried',2,[[EGG,2],[MUSHROOM,1]],PAN,'jump',75),
  PUDDING=dish('pudding','蜂蜜プリン','ffbe58','dessert',2,[[EGG,1],[HONEY,1]],POT,'glow',60);
const isDish=id=>!!dishes[id],isCookware=id=>id===PAN||id===IRON_POT;
// The same crop is seed and harvest. The soil remains the collision/raycast target.
const plant={};
function variety(key,name,color,shape,seconds,history,existing){
  const id=existing||resource(key,name,color,'crop');
  plant[id]={shape,seconds,history};
  ageHelp[id]='土の上面で植える・'+seconds+'秒　'+history;
  return id;
}
const RICE=variety('rice','米','efdc87','grain',50,'稲作と主食'),
  WHEAT=variety('wheat','小麦','ffbb45','grain',45,'製粉とパン食'),
  MAIZE=variety('maize','トウモロコシ','ffcf22','cob',50,'アメリカ大陸から世界へ'),
  POTATO=variety('potato','ジャガイモ','daa258','root',40,'アンデスから欧州へ'),
  YAM=variety('yam','サツマイモ','ac4459','root',35,'江戸の飢饉に備えた救荒作物'),
  SOY=variety('soy','大豆','e4be73','pod',45,'豆腐とみその原料'),
  CANE=variety('cane','サトウキビ','b1d853','cane',60,'砂糖と大西洋貿易'),
  TEA=variety('tea','茶葉','67ba48','bush',55,'東インド会社の茶貿易'),
  COFFEE=variety('coffee','コーヒーの実','e74738','bush',65,'世界に広がった嗜好品'),
  CACAO=variety('cacao','カカオ','b25631','tree',75,'豆はかつて通貨にもなった'),
  PEPPER=variety('pepper','コショウ','493d37','vine',55,'香辛料貿易と航路開拓'),
  RUBBER_TREE=variety('rubberTree','ゴムノキ','e0f5df','tree',90,'東南アジアの天然ゴム産業');
variety('cotton','綿',null,'bush',50,'機械紡績と産業革命',COTTON);
family='農産加工';
const FLOUR=product('flour','小麦粉','ffeec7','bag',3,[[WHEAT,2]],'薄焼きパンの材料',[MALLET]),
  MEAL=product('meal','トウモロコシ粉','ffd46c','bag',3,[[MAIZE,2]],'トルティーヤの材料',[MALLET]),
  SUGAR=product('sugar','砂糖','fff0d1','soil',3,[[CANE,2]],'紅茶とチョコの材料',[IRON_POT,CAMP]),
  COCOA=product('cocoa','カカオペースト','73412e','jar',2,[[CACAO,1]],'チョコの材料',[MALLET]),
  BEANS=product('beans','焙煎豆','693725','bag',3,[[COFFEE,2]],'コーヒーの材料',[PAN,CAMP]),
  MILK=product('soyMilk','豆乳','f4e1ab','jar',3,[[SOY,2]],'豆乳鍋の材料',[IRON_POT,CAMP]),
  SPICE=product('spice','挽きコショウ','605148','jar',4,[[PEPPER,1]],'魚の胡椒焼きの材料',[MALLET]),
  RUBBER=product('rubber','天然ゴム','9f8d67','bar',3,[[RUBBER_TREE,1]],'ゴム床に加工できる',[BLADE]),
  MAT=product('mat','ゴム床','467b83','rubber',4,[[RUBBER,2],[WOOD,1]],'乗ってジャンプすると高く跳べる。歩いても跳ねない');
family='料理';
dish('riceBall','おにぎり','fff5d9','ball',2,[[RICE,1]],POT,'speed',45);
dish('friedRice','卵チャーハン','ffd964','fried',2,[[RICE,1],[EGG,1]],PAN,'jump',70);
dish('bread','薄焼きパン','dd994a','bread',3,[[FLOUR,2]],PAN,'speed',55);
dish('tortilla','トルティーヤ','edcc7a','bread',3,[[MEAL,2]],PAN,'guard',55);
dish('fries','フライドポテト','ffbc46','fried',2,[[POTATO,1],[FISH_OIL,1]],PAN,'jump',65);
dish('bakedYam','焼き芋','c35362','yam',2,[[YAM,1]],null,'speed',35);
dish('soyStew','豆乳鍋','fff4d2','stew',2,[[MILK,1],[MUSHROOM,1]],IRON_POT,'guard',90);
dish('spicyFish','魚の胡椒焼き','ee7b41','fried',2,[[FISH,1],[SPICE,1]],PAN,'swim',95);
dish('teaCup','緑茶','8fce5b','cup',2,[[TEA,1]],POT,'swim',40);
dish('milkTea','豆乳紅茶','d39255','cup',2,[[TEA,1],[MILK,1],[SUGAR,1]],POT,'guard',100);
dish('coffeeCup','コーヒー','653926','cup',2,[[BEANS,1]],IRON_POT,'speed',100);
dish('chocolate','チョコレート','924226','choco',3,[[COCOA,1],[SUGAR,1]],POT,'glow',110);
// Equipment is append-only. Keep the old knife, spear and coat in their original recipe groups.
const equipment={},wearSlots={hand:'右手',shield:'楯',top:'上衣',bottom:'下衣',armor:'鎧',feet:'履物'};
function gearDescription(d){
  const traits=[];
  if(d.damage)traits.push('威力'+d.damage,d.range+'マス','間隔'+d.delay+'秒',d.style==='spear'?'突き・漁':'横斬り');
  if(d.resist)traits.push((d.slot==='shield'?'正面':'全方向')+'の衝撃 −'+d.resist+'%');
  for(const [k,s] of [['walk','歩速'],['swim','泳速'],['jump','跳躍初速']]){
    if(d[k])traits.push(s+(d[k]>0?' ＋':' −')+Math.abs(d[k])+'%');
  }
  return traits.join('　');
}
function describeKit(id,slot,era,style,stats){
  const d=equipment[id]={slot,era,style,...stats};
  ageHelp[id]=era+'　'+gearDescription(d)+(id===DAGGER?'　皮・腱も切れる':'');
}
describeKit(DAGGER,'hand','狩猟採集','sword',{damage:3,range:2,delay:.32});
describeKit(SPEAR,'hand','狩猟採集','spear',{damage:4,range:3.6,delay:.76});
describeKit(LEATHER_COAT,'armor','製革','leather',{resist:50});
function kit(slot,key,name,color,era,style,stats,cost,gear=[]){
  const id=product(key,name,color,(slot==='hand'?'tool:':'wear:')+style,1,cost,'',gear);
  describeKit(id,slot,era,style,stats);
  return id;
}
function bladeKit(key,name,color,era,style,damage,range,delay,cost,gear){
  return kit('hand',key,name,color,era,style,{damage,range,delay},cost,gear);
}
family='剣・槍';
bladeKit('woodSword','木剣','cb8141','木工','sword',2,2.3,.38,[[WOOD,2]]);
bladeKit('obsSword','黒曜石の刃剣','8354bb','石器','sword',4,2.4,.55,[[WOOD,1],[OBS_BLADE,3],[SAP,1]],[CHOPPER]);
bladeKit('copperSword','銅の短剣','db7948','銅加工','sword',3,2.1,.31,[[CU,2],[STICK,1]],[MALLET]);
bladeKit('bronzeSword','青銅の剣','49b78d','青銅器','sword',4,2.6,.47,[[BRONZE,2],[LEATHER,1]],[MOLD,FORGE]);
bladeKit('ironSword','鉄剣','90aaba','鉄器','sword',5,2.6,.52,[[FE,2],[WOOD,1]],[FORGE]);
bladeKit('steelSword','鋼の長剣','709fec','製鋼','sword',5,2.9,.44,[[STEEL,2],[LEATHER,1],[BRASS,1]],[FORGE]);
bladeKit('starSword','星晶剣','32efdf','星晶工学','sword',6,3.1,.38,[[STAR_CORE,1],[TI,2],[GOLD_BAR,1]],[FORGE]);
bladeKit('woodSpear','木槍','c48747','木工','spear',2,3.5,.56,[[STICK,3]]);
bladeKit('stoneSpear','石槍','959cb8','石器','spear',3,3.7,.58,[[BLADE,1],[STICK,2],[CORD,1]]);
bladeKit('copperSpear','銅の槍','df8655','銅加工','spear',3,3.9,.54,[[CU,1],[BAMBOO,1],[CORD,1]],[MALLET]);
bladeKit('bronzeSpear','青銅の槍','48b885','青銅器','spear',4,4.2,.63,[[BRONZE,1],[STICK,3],[CORD,1]],[MOLD,FORGE]);
bladeKit('ironSpear','鉄の長槍','b5c1c6','鉄器','spear',5,4.5,.77,[[FE,2],[STICK,4],[NAIL,1]],[FORGE]);
bladeKit('steelSpear','鋼の穂槍','729ceb','製鋼','spear',5,4.7,.62,[[STEEL,2],[BAMBOO,2],[BRASS,1]],[FORGE]);
bladeKit('starSpear','星晶槍','37e4e9','星晶工学','spear',6,5.2,.58,[[STAR_CORE,1],[TI,2],[SILVER_WIRE,1]],[FORGE]);
family='楯・鎧';
kit('shield','boardShield','木の楯','c97c40','木工','board',{resist:30},[[WOOD,3]]);
kit('shield','hideShield','獣皮の丸楯','a95d33','狩猟採集','round',{resist:38},[[HIDE,2],[CORD,1],[STICK,1]],[AWL]);
kit('shield','wickerShield','竹編みの楯','a3ac4a','農耕・編組','woven',{resist:34,walk:4},[[BAMBOO,3],[HEMP_YARN,1]]);
kit('shield','bronzeShield','青銅の丸楯','40a98e','青銅器','round',{resist:54},[[BRONZE,2],[WOOD,1],[LEATHER,1]],[MOLD,FORGE]);
kit('shield','towerShield','鉄張りの大楯','7a96a9','鉄器','tower',{resist:76,walk:-10},[[FE,3],[WOOD,3],[NAIL,2]],[FORGE]);
kit('shield','steelShield','鋼の騎士楯','577dcc','製鋼','kite',{resist:68,walk:-2},[[STEEL,2],[BRASS,1],[LEATHER,1]],[FORGE]);
kit('shield','starShield','星晶楯','41d6de','星晶工学','kite',{resist:84},[[TI,2],[STAR_CORE,1],[SILVER,1]],[FORGE]);
kit('armor','boneArmor','骨の胸当て','decaaa','狩猟採集','lamellar',{resist:34},[[BONE,3],[CORD,2]],[AWL]);
kit('armor','paddedArmor','綿入れの鎧','d9af78','織布','quilt',{resist:42,walk:3},[[CLOTH,2],[COTTON,2],[THREAD,1]],[NEEDLE]);
kit('armor','bronzeArmor','青銅の鱗鎧','46937e','青銅器','scale',{resist:58,walk:-5},[[BRONZE,3],[LEATHER,1],[CORD,2]],[MOLD,FORGE]);
kit('armor','ironArmor','鉄の鎖帷子','879bb0','鉄器','mail',{resist:63,walk:-6},[[FE,4],[LEATHER,1]],[FORGE]);
kit('armor','steelArmor','鋼の板金鎧','718bbe','製鋼','plate',{resist:75,walk:-12},[[STEEL,5],[LEATHER,1],[NAIL,2]],[FORGE]);
kit('armor','starArmor','星晶の軽鎧','2db8c2','星晶工学','star',{resist:78,jump:8},[[STAR_CORE,1],[TI,3],[SILK,2]],[FORGE]);
family='衣服・履物';
kit('top','hideVest','獣皮のベスト','bf7640','狩猟採集','vest',{resist:12},[[HIDE,1],[CORD,1]]);
kit('top','linenTunic','麻の貫頭衣','d8bd80','農耕・織布','tunic',{walk:6},[[LINEN,2],[HEMP_YARN,1]],[NEEDLE]);
kit('top','cottonShirt','木綿のシャツ','f8f2db','織布','shirt',{walk:4,jump:4,resist:4},[[CLOTH,2],[THREAD,1]],[NEEDLE]);
kit('top','woolJacket','毛織の上着','c8453d','牧畜・織布','coat',{resist:20,walk:-2},[[BLANKET,2],[THREAD,1]],[NEEDLE]);
kit('top','silkRobe','絹の小袖','b878ce','養蚕','robe',{jump:10},[[SILK,4],[THREAD,1]],[NEEDLE_CU]);
kit('top','diveShirt','ゴムの潜水着','147f8d','ゴム加工','wet',{swim:26},[[RUBBER,2],[CLOTH,1]],[NEEDLE_CU]);
kit('bottom','hideSkirt','獣皮の腰巻き','af6237','狩猟採集','wrap',{resist:10},[[HIDE,1],[CORD,1]]);
kit('bottom','linenPants','麻の短袴','a48956','農耕・織布','short',{walk:6},[[LINEN,1],[HEMP_YARN,1]],[NEEDLE]);
kit('bottom','cottonPants','木綿の作業ズボン','4966ab','織布','pants',{walk:4,resist:6},[[CLOTH,2],[THREAD,1]],[NEEDLE]);
kit('bottom','silkPants','絹の袴','663f96','養蚕','wide',{jump:9},[[SILK,3],[THREAD,1]],[NEEDLE_CU]);
kit('bottom','leatherPants','革の脚衣','995238','製革','chaps',{resist:22,walk:-2},[[LEATHER,2],[THREAD,1]],[NEEDLE]);
kit('bottom','divePants','潜水ズボン','226375','ゴム加工','wet',{swim:20},[[RUBBER,2],[CLOTH,1]],[NEEDLE_CU]);
kit('feet','sandals','草履','c3c75b','編組','sandal',{walk:8},[[LEAF,2],[CORD,1]]);
kit('feet','moccasins','獣皮の沓','ca814b','狩猟採集','hide',{resist:12,walk:4},[[HIDE,1],[SINEW,1]],[AWL]);
kit('feet','clogs','下駄','df974a','木工','geta',{jump:10},[[WOOD,1],[CORD,1]],[CHOPPER]);
kit('feet','clothShoes','布靴','5272b7','織布','shoe',{walk:13},[[CLOTH,1],[THREAD,1]],[NEEDLE]);
kit('feet','boots','革の長靴','844630','製革','boots',{walk:8,resist:16},[[LEATHER,2],[THREAD,1]],[NEEDLE]);
kit('feet','sabatons','鋼の鉄靴','859cbc','製鋼','plate',{resist:30,walk:-6},[[STEEL,2],[LEATHER,1]],[FORGE]);
kit('feet','flippers','ゴムの足ひれ','19bda5','ゴム加工','fins',{swim:45,walk:-14},[[RUBBER,2],[LEATHER,1]]);
kit('feet','springBoots','ばね靴','e65c35','機械工業','spring',{jump:28},[[SPRING_STEEL,2],[RUBBER,1],[LEATHER,1]]);
const weapon=id=>equipment[id]?.slot==='hand',wearable=id=>!!equipment[id]&&!weapon(id);
family='牧畜・動力';
const WHEEL=product('wagonWheel','車輪','cd8538','wheel',2,[[WOOD,2],[STICK,2]],'荷車の部材。設置後 R で20秒間手回しできる',[MALLET]),
  CART=product('handcart','荷車','cc7840','wagon',1,[[WHEEL,2],[WOOD,3],[ROPE,1]],'地面に置き、R で積み下ろし・手引き・馬や牛の牽引',[MALLET]);
const AXLE=product('axle','回転軸','be8048','axle',3,[[WOOD,2],[NAIL,2]],'同じ向きに並べ、車輪・風力発電機・水車・蒸気機関につなぐ',[POLISHED]);
const PINION=product('pinion','小歯車','cf773f','pinion',1,[[AXLE,1],[GEARS,1],[BRASS,1]],'12歯。横に並べた平行な大歯車へ逆転・半速で伝える',[MOLD]),
  BULL_GEAR=product('bullGear','大歯車','dbaa41','bullGear',1,[[AXLE,1],[GEARS,2],[BRASS,2]],'24歯。横に並べた平行な小歯車へ逆転・倍速で伝える',[MOLD]);
const MOTOR=product('motor','電動機','3d99ac','motor',1,[[REEL,2],[IRON,1],[AXLE,1],[GEARBOX,1]],'銅端子と銅の線で発電機につなぎ、60 rpmで回す',[MOLD]),
  MILL=product('mill','製粉機','909aa7','mill',1,[[ROCK,3],[AXLE,1],[WHEEL,1]],'小麦2 → 小麦粉4。低速向け。風力なら小歯車から大歯車へ減速',[MALLET]),
  SAWMILL=product('sawmill','製材機','bb7143','saw',1,[[STEEL,2],[AXLE,1],[PINION,1],[WOOD,2]],'原木1 → 木板6。高速向け。水車なら大歯車から小歯車へ増速',[FORGE]),
  SPINNER=product('spinner','紡績機','4c9b96','spinner',1,[[WHEEL,2],[AXLE,1],[STICK,2],[NEEDLE,1]],'綿1 → 綿糸5。織機の材料を連続生産',[POLISHED]),
  LOOM=product('loom','動力織機','ad5980','loom',1,[[WOOD,4],[AXLE,1],[PINION,1],[ROPE,2]],'綿糸3 → 綿布3。綿布は衣服と風力発電機に使える',[POLISHED]);
const processing={
  [MILL]:{raw:WHEAT,need:2,out:FLOUR,give:4,min:15,max:45,turns:3},
  [SAWMILL]:{raw:LOG,need:1,out:WOOD,give:6,min:60,max:180,turns:6},
  [SPINNER]:{raw:COTTON,need:1,out:COTTON_YARN,give:5,min:30,max:120,turns:4},
  [LOOM]:{raw:COTTON_YARN,need:3,out:CLOTH,give:3,min:20,max:60,turns:4}
};
family='製鉄';
const TATARA=product('tatara','たたら炉','ae5539','tatara',1,[[MUD,4],[FIREBRICK,2],[BELLOWS,1]],'砂鉄と木炭で鉧を作る。R で連続製鉄と送風',[IGNITER]),
  KERA=product('bloom','鉧（けら）','68534c','ore',2,[[IRON_SAND,2],[COAL,1]],'たたら炉で作る鉄の塊。玉鋼の素材',[TATARA]),
  TAMA=product('tamahagane','玉鋼','8da1c7','bar',2,[[KERA,2],[COAL,1]],'鉧を選別して鍛えた鋼',[TATARA,MALLET]);
// Preserve all legacy IDs. The bloom is the metal fitting for a new forge.
recipes.find(r=>r[0]===FORGE)[2].push([KERA,1]);
recipes.push([IRON,4,[[FE,2]]]);
requires[IRON]=[FORGE,MALLET];
ageHelp[IRON]='点火した製錬炉から4マス以内で鉄塊を石槌で打つ';
const LIME=product('lime','石灰','ebdfc6','bag',3,[[SHELL,2]],'貝殻を焼成窯で焼く。製鉄の副原料や釉薬に使う',[KILN]),
  BLAST=product('blastFurnace','高炉','92584b','blast',1,[[FIREBRICK,8],[STEEL,2],[BELLOWS,2],[CHIMNEY,2]],'鉄鉱石を木炭と石灰で銑鉄に。連続操業には送風が必要',[IGNITER]),
  PIG_IRON=product('pigIron','銑鉄','574c59','bar',4,[[IRON_ORE,3],[COAL,2],[LIME,1]],'高炉で作る炭素の多い鉄。転炉で精錬する',[BLAST]);
const SCRAP=product('scrap','鉄くず','6a737f','scrap',2,[[IRON,1]],'鉄板を石槌で細かくした転炉・電気炉の原料',[MALLET]),
  CONVERTER=product('converter','転炉','577684','converter',1,[[PIG_IRON,3],[FIREBRICK,4],[GEARBOX,1],[PIPE,2]],'銑鉄に鉄くずと石灰を加え、送風して転炉鋼塊を作る',[IGNITER]),
  BILLET=product('billet','転炉鋼塊','7c94a6','bar',3,[[PIG_IRON,3],[SCRAP,1],[LIME,1]],'製錬炉で鋼に加工できる半製品',[CONVERTER]);
const EAF=product('arcFurnace','電気炉','3f7694','arc',1,[[BILLET,2],[FIREBRICK,6],[REEL,3],[CU_PIN,2]],'銅端子で電源につなぎ、鉄くずを鋼に再生。薪や木炭は不要',[MOLD]);
family='牧畜・動力';
const BLOWER=product('powerBellows','動力ふいご','ba7449','blower',1,[[BELLOWS,1],[AXLE,1],[WHEEL,1],[GEARBOX,1]],'20〜120 rpm。面を接する製鉄用の炉に自動で送風する',[POLISHED]),
  POWER_HAMMER=product('powerHammer','鍛造ハンマー','617790','powerHammer',1,[[TAMA,2],[AXLE,1],[GEARBOX,1],[STEEL,2]],'点火した製錬炉と隣り合わせで使う。鉄板または鋼を鍛造',[FORGE]);
processing[POWER_HAMMER]={raw:FE,need:2,out:IRON,give:6,min:30,max:90,turns:5};
const steelPress={raw:BILLET,need:2,out:STEEL,give:6,min:30,max:90,turns:6};
hearths.push(TATARA,BLAST,CONVERTER);
family='陶器';
const POTTER_WHEEL=product('potterWheel','動力ろくろ','975639','potter',1,[[WHEEL,1],[AXLE,1],[WOOD,2]],'粘土1個で生素地4個。30〜90 rpm、3回転ごとに成形',[POLISHED]),
  GREENWARE=product('greenware','生素地','b67957','greenware',2,[[MUD,1]],'粘土を手びねりで成形。動力ろくろなら同じ粘土から4個'),
  BISQUE=product('bisque','素焼きの器','da9363','bisque',2,[[GREENWARE,2]],'焼成窯で素焼きし、釉薬をかけて本焼きする',[KILN]),
  GLAZE=product('glaze','灰釉','77a98a','jar',6,[[ASH,1],[SAND,1],[LIME,1]],'灰・砂・石灰を混ぜた陶器用の釉薬'),
  BOWL=product('riceBowl','白釉の飯碗','f5e0b3','riceBowl',1,[[BISQUE,1],[GLAZE,1]],'2.5マス以内で食べる米料理・汁物・鍋の効果が1.5倍長持ち',[KILN]),
  PLATE=product('plate','青磁の大皿','63b5ab','plate',1,[[BISQUE,1],[GLAZE,1],[CU,1]],'2.5マス以内で食べる米料理・汁物・鍋・飲み物以外の効果が1.5倍長持ち',[KILN]),
  TEACUP=product('yunomi','飴釉の湯呑み','ba6633','yunomi',1,[[BISQUE,1],[GLAZE,1],[IRON_SAND,1]],'2.5マス以内で飲むお茶やコーヒーの効果が1.5倍長持ち',[KILN]),
  STORAGE_JAR=product('crock','絵付けの保存壺','7397c4','crock',1,[[BISQUE,2],[GLAZE,2],[AZURE,1]],'R で出し入れするふた付きの壺。中身も保存される',[KILN]);
const pottery=id=>id>=GREENWARE&&id<=STORAGE_JAR&&id!==GLAZE;
processing[POTTER_WHEEL]={raw:MUD,need:1,out:GREENWARE,give:4,min:30,max:90,turns:3};
// Fasteners are attachments, with stable item IDs and the same shared ownership as other parts.
family='ねじ・工作機械';
const WOOD_THREAD=product('woodThread','木製ねじ','c68b53','thread',2,[[WOOD,2],[STICK,1]],'木製万力や圧搾機の主軸',[POLISHED]),
  WOOD_VISE=product('woodVise','木製万力','aa693b','vise',1,[[WOOD_THREAD,1],[WOOD,2]],'携帯して棒材や刃物を固定する'),
  OIL_PRESS=product('oilPress','ねじ式圧搾機','b46635','oilPress',1,[[WOOD_THREAD,1],[WOOD,3],[WHEEL,1]],'手絞りは携帯。設置して軸をつなぐと大豆油の収量が倍になる',[POLISHED]),
  SOY_OIL=product('soyOil','大豆油','ffc658','jar',2,[[SOY,2]],'料理や工作機械に使う植物油',[OIL_PRESS]),
  IRON_ROD=product('ironRod','鉄棒','91abbc','stock',3,[[FE,1]],'ボルトや座金を作る棒材',[FORGE,MALLET]),
  STEEL_ROD=product('steelRod','鋼棒','6082a1','stock',3,[[STEEL,1]],'送りねじと工具の材料',[FORGE,MALLET]),
  FILE_TOOL=product('steelFile','鋼やすり','a4b7be','file',1,[[STEEL_ROD,1],[STICK,1]],'万力と一緒に携帯。棒材の仕上げに使う',[WOOD_VISE]),
  THREAD_TAP=product('tap','タップ','96bec6','tap',1,[[STEEL_ROD,1],[IRON_ROD,1]],'携帯してナットのめねじを切る',[FILE_TOOL,WOOD_VISE]),
  THREAD_DIE=product('die','ダイス','8494a8','die',1,[[STEEL,1]],'携帯して棒材におねじを切る',[FILE_TOOL,WOOD_VISE]),
  WOOD_SCREW=product('woodScrew','木ねじ','d99854','pin',6,[[IRON_ROD,1]],'頂点に装着。木材用の締結部品',[THREAD_DIE]),
  BOLT=product('bolt','ボルト','85b4ce','pin',4,[[IRON_ROD,1]],'頂点に装着。最後の取り付け先を外すと回収',[THREAD_DIE]),
  NUT=product('nut','ナット','dae4e8','nut',4,[[IRON_ROD,1]],'ボルトと対で機械を固定する',[THREAD_TAP]),
  WASHER=product('washer','座金','b5c8cf','washer',8,[[IRON,1]],'締結部の荷重を分散。ボール盤で量産',[FILE_TOOL]),
  THREADED_BAR=product('threadedBar','ねじ棒','7594bf','line',2,[[STEEL_ROD,1]],'直線の辺に装着。旋盤で量産できる',[THREAD_DIE]),
  METAL_VISE=product('vise','金属製万力','457f91','vise',1,[[THREADED_BAR,1],[IRON,2],[NUT,1]],'携帯して精密な工作に使う',[FILE_TOOL]),
  LEAD_SCREW=product('leadScrew','送りねじ','74abca','leadScrew',1,[[THREADED_BAR,1],[NUT,1],[AXLE,1]],'1回転で1・5・10 mm。R で送り量と向きを変更',[METAL_VISE]),
  JACK=product('jack','ねじジャッキ','db9734','jack',1,[[LEAD_SCREW,1],[IRON,2],[WASHER,1]],'手に持ち R で対角2点を指定して一体移動。設置後は軸動力で上の建材を昇降',[METAL_VISE]),
  LATHE=product('lathe','旋盤','3d9186','lathe',1,[[LEAD_SCREW,1],[METAL_VISE,1],[BOLT,2],[SOY_OIL,1]],'鋼棒からねじ棒を量産。30〜120 rpm',[THREAD_DIE]),
  DRILL_PRESS=product('drillPress','ボール盤','4880a8','drillPress',1,[[THREADED_BAR,1],[AXLE,1],[PINION,1],[BOLT,2]],'鉄板から座金を量産。45〜180 rpm',[METAL_VISE]),
  MILLING=product('milling','フライス盤','367d79','milling',1,[[LEAD_SCREW,1],[PINION,1],[WASHER,2],[BOLT,2]],'真鍮から精密歯車を量産。30〜90 rpm',[METAL_VISE]),
  FINE_GEAR=product('fineGear','精密歯車','ffc24e','precision',2,[[BRASS,1]],'ウォームの伝動部品。フライス盤で量産できる',[FILE_TOOL,METAL_VISE]),
  WORM=product('worm','ウォーム','b38c49','worm',1,[[THREADED_BAR,1],[FINE_GEAR,1],[AXLE,1]],'直交する小歯車で1/12、大歯車で1/24に減速。軸間も直交させる',[METAL_VISE]),
  SCREW_PUMP=product('screwPump','アルキメデスのねじ','438da9','pump',1,[[WOOD_THREAD,2],[AXLE,1],[PIPE,2],[WOOD_SCREW,2]],'水に接して回すと上の畑を灌漑。20〜120 rpm',[POLISHED]);
const OIL_FRY=dish('oilFry','大豆油の揚げいも','edbc69','fried',3,[[SOY_OIL,1],[POTATO,2]],PAN,'speed',85);
const screwParts={[WOOD_SCREW]:'screw',[BOLT]:'bolt',[THREADED_BAR]:'thread'};
const screwMotion=id=>id===JACK||id===LEAD_SCREW;
processing[OIL_PRESS]={raw:SOY,need:2,out:SOY_OIL,give:4,min:15,max:60,turns:3};
processing[LATHE]={raw:STEEL_ROD,need:1,out:THREADED_BAR,give:4,min:30,max:120,turns:5};
processing[DRILL_PRESS]={raw:IRON,need:1,out:WASHER,give:12,min:45,max:180,turns:4};
processing[MILLING]={raw:BRASS,need:1,out:FINE_GEAR,give:4,min:30,max:90,turns:6};
family='銃・砲';
const SPARK_SHOT=product('sparkShot','星晶弾','ffcd5e','shot',12,[[ORE,1],[IRON,1]],'銃の標準弾。的に当てると弾が戻る'),
  FROST_SHOT=product('frostShot','冷気弾','62e2ff','shot',8,[[AZURE,1],[SILVER,1]],'豆腐を冷やし、着弾点の火を消す'),
  MATCH_GUN=implement('matchGun','火縄銃','bd673b','matchGun',[[WOOD,2],[IRON_ROD,2],[WOOD_SCREW,2],[IGNITER,1]],'単発。威力8。自動装填1.8秒。Q で弾を切替',[METAL_VISE]),
  REPEATER=implement('repeater','星晶連発銃','338f95','repeater',[[STEEL_ROD,1],[FINE_GEAR,2],[BOLT,2],[STAR_CORE,1]],'威力5。0.25秒ごとに5連射、以降は自動装填2秒',[METAL_VISE]);
const CANNON_BALL=product('cannonBall','衝撃砲弾','f9943e','ballShot',4,[[PIG_IRON,1],[ORE,1]],'命中地点の周囲に衝撃。地形を壊さない'),
  QUARRY_BALL=product('quarryBall','採掘砲弾','64eaca','ballShot',3,[[TAMA,1],[AZURE,1]],'天然の岩や鉱石を最大7マス回収。建築と設備は保護'),
  FIELD_GUN=product('fieldGun','鋳鉄砲','617487','fieldGun',1,[[PIG_IRON,2],[BOLT,2],[WHEEL,2],[WASHER,2]],'R で照準。低い弾道で直線に近い射撃。再装填3秒',[METAL_VISE]),
  MORTAR=product('mortar','星晶臼砲','377d82','mortar',1,[[BILLET,2],[FINE_GEAR,2],[NUT,2],[STAR_CORE,1]],'R で照準。高い弾道で障害物の向こうへ。再装填4秒',[METAL_VISE]);
// Append only: older saves store numeric IDs.
family='陶器';
const SETTLER=product('settler','沈殿槽','b97148','settler',1,[[WOOD,4],[ROCK,2]],'水の横か真上に置き、R で土2個を入れる。6秒で粘土1個。軸動力で加速');
processing[SETTLER]={raw:SOIL,need:2,out:MUD,give:1,min:0,max:120,turns:3};
ageHelp[MUD]='水辺で採取。沈殿槽なら土2個から粘土1個を繰り返し作れる';
family='宇宙船';
const SHIP_CELL=product('shipCell','船内電源','25658b','shipCell',1,[[BATTERY,2],[REEL,1],[CIRCUIT,1]],'発電機と銅線・端子で結び、H で充電と切り離しを確認');
const AIR_UNIT=product('airUnit','空気循環器','278e8e','airUnit',1,[[MOTOR,1],[PIPE,1],[RUBBER,1],[BOTTLE,1]],'船室の内側に面して設置し、船内電源と銅配線でつなぐ');
const HELM=product('helm','操縦盤','3b578a','helm',1,[[CIRCUIT,1],[SWITCH,1],[LENS,1]],'船室の隣に設置し、H で操縦開始。V で視点を切り替え'),
  THRUSTER=product('thruster','星晶推進器','49579c','thruster',1,[[LIFT,1],[STEEL,4],[FINE_GEAR,1]],'船内電源・空気循環器・操縦盤と同じ銅配線に接続。ロケット燃料を64個まで装填可能');
// Append to the original furniture group without renumbering prior items.
byCategory['家具・仕掛け']=[];
family='家具・仕掛け';
const CHAIR=product('chair','木の椅子','b76e39','chair',1,[[WOOD,2]],'隣から R で腰掛ける。移動か R で立つ'),
  TABLE=product('table','食卓','b25437','table',1,[[WOOD,3]],'料理を持って R で食べる。食卓の近くでは効果時間が1.25倍'),
  BED=product('bed','寝台','298e93','bed',1,[[WOOD,2],[COTTON,1]],'R で朝7時まで休む。前後に2台並べると長いベッドになる'),
  DRESSER=product('dresser','箪笥','884336','dresser',1,[[WOOD,4]],'R で収納を開く。引き出しに品物を保管'),
  SHELF=product('shelf','飾り棚','bf7943','shelf',1,[[WOOD,3]],'R で品物を出し入れ。保管した品のうち3種類を棚に表示');
const furnitureGroup=byCategory[family];
// New parts are appended so every saved item and terrain key keeps its ID.
family='牧畜・動力';
const PULLEY=product('pulley','滑車','de9c3e','pulley',1,[[WHEEL,1],[AXLE,1],[IRON,1]],'平行な滑車の間に伝動ベルトを並べる。R で径を大小切替',[MALLET]),
  DRIVE_BELT=product('driveBelt','伝動ベルト','977250','driveBelt',4,[[LEATHER,2],[CORD,1]],'軸と直角に1〜8個を直線に並べ、両端を同じ向きの滑車で挟む'),
  CRANK=product('crank','クランク','dd764a','crank',1,[[AXLE,1],[IRON_ROD,1],[BOLT,2]],'回転軸の横にピストンを置くと1回転で1往復',[METAL_VISE]),
  PISTON=product('piston','ピストン','599caa','piston',1,[[PIPE,1],[IRON_ROD,1],[IRON,1]],'クランクから離れる方向に、自分で置いた木板や石を1マス押して戻す',[MALLET]),
  CLUTCH=product('clutch','クラッチ','59b9a0','clutch',1,[[AXLE,1],[IRON,2],[LEATHER,1]],'軸の間に設置。R で動力をつなぐ・切る',[MALLET]),
  MAINSPRING=product('mainspring','動力ばね','7597c6','mainspring',1,[[SPRING_STEEL,2],[AXLE,1],[COIL,1]],'軸で最大12回転分を蓄え、R で30 rpmの動力を取り出す',[METAL_VISE]);
family='電気・制御';
const LEVER=product('lever','信号レバー','ed9940','lever',1,[[SWITCH,1],[IRON_ROD,1]],'R でオン・オフ。緑の端子が出力。面のスイッチとは別に使う'),
  PROXIMITY=product('proximity','人感センサー','35b8be','proximity',1,[[CIRCUIT,1],[LENS,1],[CU_PIN,1]],'プレイヤーが半径内に入るとオン。R で距離を変更'),
  PHOTO=product('photo','日照センサー','e5b142','photo',1,[[CIRCUIT,1],[LENS,2],[PANE,1]],'地上で日の出から日没まで、頭上が開けているとオン'),
  WATER_PROBE=product('waterProbe','水位センサー','438eda','waterProbe',1,[[CIRCUIT,1],[CU_PIN,2],[PIPE,1]],'水の通る面を挟んで、上下左右前後に水があるとオン'),
  VOLT_PROBE=product('voltProbe','通電センサー','be7d48','voltProbe',1,[[CIRCUIT,1],[CU_PIN,2],[REEL,1]],'銅端子と銅の線で発電機につなぐと、送電中だけオン'),
  SIGNAL_BUS=product('signalBus','信号線','39baa0','signalBus',6,[[SILVER_WIRE,2],[REEL,1]],'面同士を接して自由に分岐。どれかの入力がオンなら全体がオン。電力は流さない'),
  RELAY=product('relay','リレー','987bd6','relay',1,[[COIL,1],[IRON,1],[CU_PIN,2]],'信号を中継。電動機・感知灯の給電や物流設備の運転を切り替える'),
  LOGIC=product('logic','論理回路','478c8b','logic',1,[[CIRCUIT,2],[CU_PIN,3]],'R で AND・OR・XOR・NOT を選択。水色の入力端子を確認'),
  TIMER=product('timer','タイマー','5282c7','timer',1,[[CIRCUIT,1],[GEARS,1],[CU_PIN,2]],'入力が続くと遅れてオン、または一定間隔でオン・オフを反復'),
  MAG_CLUTCH=product('magClutch','電磁クラッチ','ce7348','magClutch',1,[[CLUTCH,1],[RELAY,1],[COIL,1]],'信号がオンの間だけ回転を伝える。動力源が別に必要',[METAL_VISE]);
family='物流・自動化';
const CONVEYOR=product('conveyor','ベルトコンベア','e19436','conveyor',4,[[DRIVE_BELT,1],[AXLE,2],[IRON,1]],'出力方向に並べ、横に風力発電機か回転軸を接続。R で荷物を載せる',[MALLET]);
const HOPPER=product('hopper','ホッパー','598da9','hopper',1,[[IRON,3],[CHEST,1],[BOLT,2]],'真上の収納から1個ずつ取り出す。重力で下または横へ搬送',[MALLET]);
const SORTER=product('sorter','仕分け機','42bab0','sorter',1,[[CONVEYOR,1],[CIRCUIT,1],[SWITCH,1]],'指定した品を横へ分岐。ほかの品は直進。R で品目と方向を設定');
const HANDLER=product('handler','搬送アーム','da7444','handler',1,[[AXLE,1],[PINION,1],[IRON_ROD,1],[BOLT,2]],'背面の収納か加工機から1個取り、正面へ渡す。回転軸などで駆動',[METAL_VISE]);
const ASSEMBLER=product('assembler','自動工作機','4f99ae','assembler',1,[[HANDLER,1],[LOGIC,1],[GEARBOX,1],[IRON,2]],'R で工作を選び、材料と工具を補充。動力で2秒ごとに工作し、完成品はアームで取り出せる',[METAL_VISE]);
const MINER=product('miner','自動採掘機','e99536','miner',1,[[STEEL_PICK,1],[GEARBOX,1],[THREADED_BAR,2],[HOPPER,1]],'真下の自然地層を掘削。R で深さと搬出方向を選んで始動。横に動力と収納箱かコンベアを接続',[METAL_VISE]);
const LOGGER=product('logger','自動伐採機','bc5941','logger',1,[[BRONZE_AXE,1],[AXLE,1],[GEARBOX,1],[STEEL,2]],'搬出口の反対側にある天然木を上から伐採。切り株と葉を残して再生を待つ。R で始動',[METAL_VISE]);
const FARM=product('farm','自動農耕機','60ac65','farm',1,[[HOE,1],[HANDLER,1],[HOPPER,1],[GEARS,1]],'搬出口の反対側の3×3マスに種まき。収穫時に1個を植え直し、余りを搬出。R で作物を選択',[METAL_VISE]);
family='石油・化学';
const processes=new Map();
function industrial(key,name,color,station,seconds,output,inputs,help,form='canister'){
  // These are physical parcels, not recipes available at the workbench.
  const id=register(key,name,color,form,null,0,null,help);
  byCategory[family].push(id);
  processes.set(id,{id,station,seconds,output,inputs});
  return id;
}
const OIL_RIG=product('oilRig','採油機','ee9b39','oilRig',1,[[PISTON,1],[PIPE,2],[GEARBOX,1],[STEEL,2]],'Rで油田の位置を調べ、自然の地面に設置。横に動力と搬送先を接続',[METAL_VISE]);
const CRUDE=industrial('crude','原油','554660',OIL_RIG,4,1,[],'油田に設置した採油機が4秒で1個くみ上げます。');
const REFINERY=product('refinery','石油精製塔','d0a552','refinery',1,[[STEEL,3],[PIPE,4],[IRON,2],[CHIMNEY,1]],'動力を接続し、Rで精製油かナフサを選択。原油を入れ、搬送アームで取り出します',[METAL_VISE]);
const REFINED=industrial('refined','精製油','b87126',REFINERY,6,2,[[CRUDE,2]],'石油精製塔で原油2個から2個。燃料専用の搬送口から送ると1個で240秒。');
const NAPHTHA=industrial('naphtha','ナフサ','55baba',REFINERY,6,3,[[CRUDE,2]],'石油精製塔で原油2個から3個。化学工業の原料。');
const CHEM_PLANT=product('chemPlant','化学反応槽','40baa6','chemPlant',1,[[MOTOR,1],[PIPE,3],[STEEL,2],[PANE,2]],'動力でナフサから合成樹脂や合成ゴムを作ります。R で加工品を選び、材料を入れます',[METAL_VISE]);
const RESIN=industrial('resin','合成樹脂','46b0db',CHEM_PLANT,5,3,[[NAPHTHA,2]],'化学反応槽で生産。樹脂窓の材料。');
const SYNTH_RUBBER=industrial('synthRubber','合成ゴム','544877',CHEM_PLANT,5,2,[[NAPHTHA,1],[COAL,1]],'化学反応槽で生産。制動マットの材料。');
const ACRYLIC=industrial('acrylic','樹脂窓','64c9d7',CHEM_PLANT,3,4,[[RESIN,2],[IRON,1]],'金属枠付きの透明な窓。船室の壁として気密を保つ。','acrylic');
const BRAKE_MAT=industrial('brakeMat','制動マット','405472',CHEM_PLANT,3,4,[[SYNTH_RUBBER,1],[WOOD,1]],'加速床やレールによる加速を止めます。足場の端や乗降口に。','brakeMat');
const FUEL_PLANT=product('fuelPlant','ロケット燃料充填機','d87d54','fuelPlant',1,[[STEEL,3],[PISTON,1],[CIRCUIT,1],[PIPE,3]],'精製油と化学製品、星晶石を使って星晶推進器の補助燃料を作ります',[METAL_VISE]);
const PROPELLANT=industrial('propellant','ロケット燃料','e66745',FUEL_PLANT,8,8,[[REFINED,2],[RESIN,1],[SYNTH_RUBBER,1],[ORE,1]],'星晶推進器に搬入するか、船室で装填。往路1マスに1個使い、往復の推進電力を2に抑えます。');
family='趣味・文化';
const TEA_TRAY=product('teaTray','喫茶盆','a34132','teaTray',1,[[WOOD,2],[TEACUP,1],[PLATE,1]],'R で飲み物と菓子を一つずつ選ぶ。二つの効果を同時に楽しめる');
const ROAST_TEA=dish('roastTea','ほうじ茶','ac562a','cup',2,[[TEA,2]],PAN,'jump',70),
  HONEY_LATTE=dish('honeyLatte','蜂蜜ラテ','ecb872','cup',2,[[BEANS,1],[MILK,1],[HONEY,1]],IRON_POT,'speed',115),
  SOY_COCOA=dish('soyCocoa','豆乳ココア','9c5038','cup',2,[[COCOA,1],[MILK,1]],POT,'glow',95),
  CASTELLA=dish('castella','蜂蜜カステラ','ffc451','sponge',3,[[FLOUR,1],[EGG,1],[HONEY,1]],PAN,'jump',85),
  COOKIE=dish('cookie','チョコクッキー','dc8e49','cookie',3,[[FLOUR,1],[age.chocolate,1]],PAN,'speed',80),
  DANGO=dish('dango','黒蜜団子','fff0d1','dango',2,[[RICE,1],[SUGAR,1]],POT,'guard',75);
const PLAY_BOARD=product('playBoard','星遊び盤','34467e','playBoard',1,[[WOOD,2],[ROCK,2],[SAND,1]],'R で星灯りパズルか石取り。1人で遊ぶか、石取りで2人対戦');
const DRESS_MIRROR=product('dressMirror','姿見','92daec','dressMirror',1,[[WOOD,3],[MIRROR,1]],'R で上衣・下衣・履物を試着。好きな組み合わせを3組まで登録');
kit('top','sailor','白波の水兵服','f3f1db','織布','sailor',{swim:12,walk:3},[[CLOTH,2],[THREAD,1],[AZURE,1]],[NEEDLE]);
kit('bottom','navy','紺のマリンパンツ','355b97','織布','navy',{swim:10},[[CLOTH,2],[AZURE,1]],[NEEDLE]);
kit('feet','deck','帆布のデッキ靴','bb4335','製革・織布','deck',{walk:9,swim:5},[[LINEN,1],[LEATHER,1],[THREAD,1]],[NEEDLE]);
kit('top','happi','朱の祭り半纏','ce3930','養蚕・染織','happi',{jump:7,walk:3},[[CLOTH,2],[SILK,1],[BLOOM,2]],[NEEDLE_CU]);
kit('bottom','festival','縞の祭り股引','382f60','染織','festival',{walk:8},[[CLOTH,1],[THREAD,2],[AZURE,1]],[NEEDLE]);
kit('feet','tabi','白足袋の草履','ffefcf','編組・織布','tabi',{jump:6,walk:5},[[CLOTH,1],[CORD,2],[SILK,1]],[NEEDLE]);
kit('top','pilotJacket','星間飛行ジャケット','26415b','星晶工学','pilot',{resist:13,jump:5},[[RESIN,1],[CLOTH,2],[ORE,1]],[NEEDLE_CU]);
kit('bottom','pilotLeg','星間飛行パンツ','223550','化学工業','cargo',{resist:10,walk:4},[[RESIN,1],[CLOTH,2],[THREAD,1]],[NEEDLE_CU]);
kit('feet','orbit','星間飛行ブーツ','39405e','星晶工学','orbit',{jump:14,resist:8},[[SYNTH_RUBBER,1],[LEATHER,1],[ORE,1]],[NEEDLE_CU]);
const ART_FRAME=product('artFrame','絵画額','c27739','artFrame',1,[[WOOD,2],[PAPER,1],[COAL,1]],'R で12×12の絵を描く。作品帳に6枚まで保存し、別の額にも飾れる');
const hobbyStations=[TEA_TRAY,PLAY_BOARD,DRESS_MIRROR,ART_FRAME];
const furnishings=[...furnitureGroup,...hobbyStations],isFurniture=id=>furnishings.includes(id);
family='地質・加工';
function stone(k,n,c,style,cost,help='大陸で採掘できる。工作でも再現可能'){
  return product(k,n,c,style,1,cost,help);
}
const SANDSTONE=stone('sandstone','砂岩','c38e59','strata',[[SAND,2],[MUD,1]]),
  SHALE=stone('shale','頁岩','665e72','strata',[[MUD,2],[ROCK,1]]),
  LIMESTONE=stone('limestone','石灰岩','d4cbb1','strata',[[SHELL,2],[ROCK,1]]),
  GRANITE=stone('granite','花崗岩','a17872','speckle',[[ROCK,2],[FLINT,1]]);
product('ashlar','砂岩の切石','e0b684','ashlar',3,[[SANDSTONE,2]],'砂岩を切り出した外壁材',[CHOPPER]);
product('counter','磨き花崗岩','ad807a','polish',2,[[GRANITE,1]],'カウンターや床に使う磨き石',[MALLET]);
product('slateRoof','頁岩の屋根瓦','414766','ashlar',3,[[SHALE,1]],'薄く割った屋根の仕上げ材',[CHOPPER]);
const BRECCIA=stone('breccia','角礫岩','867773','speckle',[[ROCK,2],[SHALE,1]]);
product('rubbleWall','野面石積み','968877','ashlar',4,[[BRECCIA,2],[MUD,1]],'角礫岩で積む擁壁');
const COBBLES=stone('cobbles','玉石','8c9599','speckle',[[ROCK,1],[SAND,1]]);
product('riverPath','川原の石畳','9c9890','ashlar',4,[[COBBLES,2],[SAND,1]],'川原の丸石を敷いた舗装');
const CALCITE=stone('calcite','鍾乳石','eadfc7','speckle',[[LIMESTONE,2]]);
product('calcitePillar','鍾乳石の柱','f1e4c3','polish',2,[[CALCITE,1],[LIMESTONE,1]],'洞窟の方解石で磨いた柱');
const BASALT=stone('basalt','玄武岩','383647','speckle',[[ROCK,2],[OBSIDIAN,1]]),
  VENT=stone('thermalVent','熱水噴出口','cf5324','vent',[[BASALT,1],[GLOWSTONE,1]],'天然の噴出口だけが熱源になる。採取後は装飾用'),
  GEO_GEN=stone('geoGen','地熱発電機','b97940','turbine',[[BASALT,2],[PIPE,2],[REEL,1],[GEARBOX,1]],'天然の熱水噴出口の真上に設置。銅配線と回転軸で出力');
product('basaltBrick','玄武岩レンガ','474557','ashlar',4,[[BASALT,2]],'火山の黒い外壁材',[MALLET]);
const GOLD_ORE=stone('goldOre','金鉱石','cb9938','speckle',[[DUST_GOLD,1],[ROCK,1]]);
product('giltTile','金象嵌タイル','ddab47','polish',4,[[GOLD_ORE,1],[BASALT,1]],'金の模様が入る床材',[MALLET]);
const OIL_SAND=stone('oilSand','含油砂岩','59433b','strata',[[SANDSTONE,1],[CRUDE,1]],'油田の目印。原油の採取には採油機を使う');
const SURVEYOR=stone('geoSurvey','地層探査器','569691','turbine',[[CIRCUIT,1],[LENS,1],[BRECCIA,1],[COPPER,1]],'かばんに入れて大陸地図を開き、調べたい場所を選ぶ');
product('bitumenRoad','瀝青舗装','38404e','ashlar',6,[[OIL_SAND,1],[COBBLES,2]],'含油砂岩と玉石を固めた舗装');
const GLACIER=stone('glacier','氷河氷','97dcf4','ice',[[PANE,1],[AZURE,1]]),
  RED_SAND=stone('redSand','赤砂','cf7146','speckle',[[SAND,1],[IRON_SAND,1]]);
product('iceTile','氷のタイル','75c9e7','polish',4,[[GLACIER,1],[PANE,1]],'白い縁のある青い床');
product('rustBrick','赤砂レンガ','b35d35','ashlar',4,[[RED_SAND,2],[MUD,1]],'砂丘の赤砂を焼いたレンガ',[KILN]);
const REGOLITH=stone('regolith','月砂','9998a7','speckle',[[SAND,1],[METEOR,1]]),
  SULPHUR=stone('sulphur','硫黄結晶','eecb36','speckle',[[PYRITE,2]]),
  HALITE=stone('halite','岩塩','f4d4d1','strata',[[SHELL,1],[SAND,1]]);
product('moonWall','月砂の焼結材','a1a6bb','ashlar',6,[[REGOLITH,2]],'灰月の地表材で造る船の外壁',[KILN]);
const SALT_LAMP=stone('saltLight','岩塩ランプ','ff986f','polish',[[HALITE,1],[GLOWSTONE,1]],'桃色の岩塩と発光石の照明');
product('goldenGlaze','黄釉タイル','e5ac35','polish',4,[[SULPHUR,1],[GLAZE,1],[CLAY,1]],'硫黄色の内装タイル');
// Gathered materials have environmental sources. They never enter the
// buried-vein list or shift the layout of existing islands.
const wildSources={};
function forageItem(k,n,color,where,shape='wild'){
  const id=register(k,n,color,shape,null,0,null,where);
  wildSources[id]=where;byCategory['採集素材'].push(id);return id;
}
const RAIN_JAR=forageItem('rainJar','雨水','49a9da','露天の集水鉢で雨や嵐を受ける','jar'),
  FRESH_SNOW=forageItem('freshSnow','新雪','ddf5ff','降雪時に露天の集水鉢を調べる','ice'),
  DEW=forageItem('dew','朝露','8bedd8','晴れか霧の朝5時〜9時に集水鉢で集める','jar'),
  REED=forageItem('reed','ヨシ','cbac54','水辺の草地や砂浜の株。土に植えられる','crop'),
  BERRY=forageItem('berry','野いちご','e64452','夏・秋の赤い実。土に植えられる','crop'),
  INDIGO=forageItem('indigo','藍の葉','448aba','春〜秋の青い草。土に植えられる','crop'),
  EVENING=forageItem('evening','月見草','ffdd74','夜に開く黄色の花。土に植えられる','crop'),
  TREE_SAP=forageItem('treeSap','樹液','bb7941','天然の原木の幹を調べる','jar'),
  LITTER=forageItem('litter','落ち葉','c07836','秋の天然の樹冠や冬の草むらで拾う'),
  POLLEN=forageItem('pollen','花粉','f9b82a','春の野いちごの花か養蜂箱から採取'),
  GLOW_DUST=forageItem('glowDust','蛍光粉','b4fc66','夜のヨシ原に集まる蛍から採取'),
  DROPPINGS=forageItem('droppings','草食獣のふん','856142','草食獣が食べた後の草地で拾う');
for(const [id,shape,seconds] of [[REED,'cane',34],[BERRY,'bush',46],[INDIGO,'bush',39],[EVENING,'pod',48]]){
  plant[id]={shape,seconds,history:wildSources[id]};
  ageHelp[id]+=' ・ '+seconds+'秒';
}
family='自然の恵み';
const CATCHER=product('catcher','集水鉢','619bb2','basin',1,[[MUD,2],[ROCK,1]],'屋外に置き、雨水・朝露・新雪を R で回収'),
  APIARY=product('apiary','養蜂箱','cd8733','beeBox',1,[[WOOD,3],[HIVE,1],[LEAF,2]],'晴天か曇天の昼に花を訪れる。R で採蜜'),
  HUMUS=product('humus','堆肥','654930','soil',3,[[LITTER,2],[DROPPINGS,1]],'手に持ち R で土を培養土に改良'),
  VARNISH=product('varnish','樹脂塗料','955022','jar',3,[[TREE_SAP,2],[WAX,1]],'持って R で木板を防水板に改修'),
  SEAL_BOARD=product('sealBoard','防水板','984c31','grainBoard',4,[[WOOD,4],[VARNISH,2]],'樹脂で仕上げた赤褐色の板'),
  REED_ROOF=product('reedRoof','茅葺き屋根','d7a551','thatch',4,[[REED,3],[ROPE,1]],'作物を雪や寒さから守る屋根'),
  BLUE_MAT=product('blueMat','藍染めの敷物','2d638c','weave',3,[[INDIGO,1],[REED,2]],'風合いを残した藍染めの床'),
  FIREFLY_LAMP=product('fireflyLamp','蛍の吊り灯','9dd961','glowJar',2,[[GLOW_DUST,1],[PANE,1],[STICK,1]],'緑の灯りで夜の作物を照らす'),
  ICE_GLASS=product('iceGlass','雪明かりのガラス','92c9df','ice',3,[[FRESH_SNOW,2],[PANE,1]],'冷たい色の飾りガラス'),
  HERBAL_SOIL=product('herbalSoil','花の培養床','70482e','petalBed',3,[[SOIL,2],[POLLEN,1],[DEW,1]],'土の2倍の速さ。水分が長持ちする'),
  BERRY_JAM=dish('berryJam','野いちごジャム','ac324e','dessert',2,[[BERRY,2],[SUGAR,1]],POT,'speed',70),
  NIGHT_TEA=dish('nightTea','月見草のお茶','f8d14c','cup',2,[[EVENING,1],[DEW,1]],POT,'glow',105),
  BERRY_ICE=dish('berryIce','野いちごのかき氷','fc6170','dessert',2,[[FRESH_SNOW,2],[BERRY,1]],BOWL,'jump',65,0),
  FIELD_STEW=dish('fieldStew','野山のスープ','cf7846','stew',2,[[MUSHROOM,1],[RAIN_JAR,1],[POTATO,1]],IRON_POT,'guard',85),
  POLLEN_CAKE=dish('pollenCake','花粉と蜂蜜の焼き菓子','ffc64e','sponge',3,[[POLLEN,1],[FLOUR,1],[HONEY,1]],PAN,'speed',95),
  RAIN_CLAY=product('rainClay','練り土','ad7254','soil',4,[[RAIN_JAR,1],[MUD,2]],'雨水で練った土壁用の素材'),
  MUD_WALL=product('mudWall','葦入り土壁','ce9668','plaster',5,[[RAIN_CLAY,2],[REED,1]],'ヨシの繊維を混ぜた土壁');
const fauna={
  trout:['ヤマメ','#82b7cb','run'],ayu:['アユ','#8cb385','run pool'],
  carp:['コイ','#e38a42','pool run'],eel:['ウナギ','#525678','pool mouth run'],
  bass:['スズキ','#74c8d4','mouth reef'],sardine:['イワシ','#4999dd','reef mouth sea'],
  bream:['マダイ','#f97569','reef'],mackerel:['サバ','#3eb2ad','sea reef'],
  tuna:['マグロ','#30558d','sea'],squid:['イカ','#de9ac0','sea reef'],
  crab:['サワガニ','#eb7133','run pool'],clam:['アサリ','#d5aa82','reef mouth'],
  oyster:['カキ','#8a94a2','reef mouth'],shrimp:['エビ','#ff967f','reef mouth'],
  urchin:['ウニ','#6a407a','reef'],green:['カワノリ','#579f38','run pool'],
  laver:['海苔','#604064','mouth reef'],wakame:['ワカメ','#349867','reef'],
  kelp:['昆布','#789332','reef sea']
};

const catchIds={},catchKinds={};
const schoolFish=['trout','ayu','carp','eel','bass','sardine','bream','mackerel','tuna','squid'];
const seaGreens=['green','laver','wakame','kelp'];
const habitatNames={sea:'沖合',reef:'沿岸',mouth:'河口',run:'川',pool:'池・湖'};
for(const [kind,[name,tone,zones]] of Object.entries(fauna)){
  const shape=schoolFish.includes(kind)?'shoal':seaGreens.includes(kind)?'algae':'seabed';
  const source=zones.split(' ').map(v=>habitatNames[v]).join('・')+(shape==='shoal'?'で釣るか槍で突く':'の水底で採集');
  const id=register('water_'+kind,name,tone.slice(1),shape,null,0,null,source);
  byCategory['魚介・海藻'].push(id);wildSources[id]=source;catchIds[kind]=id;catchKinds[id]=kind;
}
family='漁業・養殖';
const TRAP_NET=product('trapNet','定置網','38769a','netPen',1,[[NET,2],[BAMBOO,3],[ROPE,1]],'自然の水面に置く。20秒ごとに1尾、最大6尾'),
  FISH_PEN=product('fishPen','魚の生け簀','3eaaa5','netPen',1,[[WOOD,4],[NET,2],[ROPE,1]],'魚と養魚飼料を入れる。水深2以上の適した水域で育つ'),
  SHELL_BED=product('shellBed','貝と甲殻類の養殖棚','d59a65','rack',1,[[BAMBOO,4],[ROPE,2],[SHELL,1]],'アサリ・カキ・ウニ・エビ・サワガニを養殖'),
  ALGA_LINE=product('algaLine','海藻の養殖縄','579057','rack',2,[[ROPE,2],[BAMBOO,2]],'自然の水面に置き、藻を1個付けて日中に育てる'),
  FISH_FEED=product('fishFeed','養魚飼料','bd8d44','grainFeed',6,[[WHEAT,2],[FISH,1]],'魚の生け簀の1回分。魚を入れてから補給');
const fishWorks=id=>[TRAP_NET,FISH_PEN,SHELL_BED,ALGA_LINE].includes(id);
family='水産加工';
const FISH_BOARD=product('fishBoard','魚の下処理台','b67d4b','grainBoard',1,[[WOOD,2],[SHELL_KNIFE,1]],'魚・イカか貝を手に持って R で魚や貝殻に戻す'),
  SEA_SALT=product('seaSalt','調理塩','f8f2e4','soil',6,[[HALITE,1]],'川魚の塩焼きや干物に使う',[MALLET]),
  BROTH_BASE=product('seaStock','昆布だし','d2b96d','jar',4,[[catchIds.kelp,1],[RAIN_JAR,1]],'汁物や炊き込みご飯に使う',[POT,CAMP]),
  MISO_PASTE=product('misoPaste','みそ','b07141','jar',4,[[SOY,2],[SEA_SALT,1]],'みそ汁とみそ煮に使う',[POT]),
  NORI_SHEET=product('noriSheet','焼き海苔','273e3a','weave',4,[[catchIds.laver,1]],'巻き物や丼に使う',[PAN,CAMP]),
  SQUID_INK=product('squidInk','イカ墨','2f3153','jar',3,[[catchIds.squid,1]],'料理と染め物に使う',[SHELL_KNIFE]),
  BLACK_SAIL=product('blackSail','墨染めの帆布','35475a','weave',4,[[SQUID_INK,1],[CLOTH,2]],'白い縫い目が入った濃紺の布'),
  NACRE=product('nacre','螺鈿片','9fe3de','ice',4,[[catchIds.oyster,1],[SHELL,1]],'カキと貝殻から作る装飾材',[SHELL_KNIFE]),
  NACRE_TILE=product('nacreTile','螺鈿の壁板','69bfc5','inlay',4,[[NACRE,2],[DARK,2]],'貝の光沢を生かした壁板'),
  NACRE_LAMP=product('nacreLamp','潮騒の灯り','6cded7','glowJar',2,[[NACRE,2],[GLOW_DUST,1],[PANE,1]],'淡い青緑の光で夜の畑を照らす'),
  FISH_MANURE=product('fishManure','魚かす肥料','766749','soil',4,[[catchIds.sardine,1],[LITTER,1]],'持って R で土を培養土へ改良',[MALLET]),
  FISH_FLAKE=product('fishFlake','サバ節','9e533d','grainBoard',3,[[catchIds.mackerel,1],[SEA_SALT,1]],'汁物に使う燻製の魚',[CAMP]);
family='川と海の料理';
const aquaticMeals=[];
function catchDish(key,name,tone,shape,cost,ware,effect,time,output=2){
  aquaticMeals.push(dish(key,name,tone,shape,output,cost,ware,effect,time));
}
catchDish('saltAyu','アユの塩焼き','ddb454','grill',[[catchIds.ayu,1],[SEA_SALT,1]],PAN,'speed',80);
catchDish('smokeTrout','ヤマメの燻製','ae6641','grill',[[catchIds.trout,1],[SEA_SALT,1],[FUEL,1]],PAN,'guard',100);
catchDish('carpSoup','鯉こく','ba7041','stew',[[catchIds.carp,1],[MISO_PASTE,1]],IRON_POT,'swim',110);
catchDish('eelRice','うな丼','97442c','riceSea',[[catchIds.eel,1],[RICE,1],[SUGAR,1]],PAN,'jump',125);
catchDish('bassRoast','スズキの香草焼き','e6ba79','grill',[[catchIds.bass,1],[SPICE,1]],PAN,'speed',95);
catchDish('sardineSoup','イワシのつみれ汁','ceb58c','stew',[[catchIds.sardine,1],[BROTH_BASE,1],[FLOUR,1]],POT,'guard',115,3);
catchDish('riceBream','鯛めし','f49773','riceSea',[[catchIds.bream,1],[RICE,2],[BROTH_BASE,1]],POT,'glow',130,3);
catchDish('misoSaba','サバのみそ煮','a26336','grill',[[catchIds.mackerel,1],[MISO_PASTE,1]],IRON_POT,'swim',135);
catchDish('tunaRoll','鉄火巻き','c8444c','roll',[[catchIds.tuna,1],[RICE,1],[NORI_SHEET,1]],POT,'speed',115,3);
catchDish('inkRice','イカ墨ご飯','434465','riceSea',[[SQUID_INK,1],[RICE,1],[catchIds.squid,1]],POT,'glow',145);
catchDish('crabFry','サワガニの唐揚げ','e3723d','fried',[[catchIds.crab,1],[SOY_OIL,1]],PAN,'jump',90);
catchDish('clamMiso','アサリのみそ汁','a87b42','stew',[[catchIds.clam,1],[MISO_PASTE,1],[catchIds.wakame,1]],POT,'swim',120,3);
catchDish('oysterFry','カキフライ','d49833','fried',[[catchIds.oyster,1],[FLOUR,1],[SOY_OIL,1]],PAN,'guard',105);
catchDish('prawnRice','エビ天丼','ef9d47','riceSea',[[catchIds.shrimp,1],[RICE,1],[FLOUR,1],[SOY_OIL,1]],PAN,'jump',135);
catchDish('urchinRice','ウニ丼','ffa529','riceSea',[[catchIds.urchin,1],[RICE,1],[NORI_SHEET,1]],POT,'glow',120);
catchDish('greenSoup','カワノリのお吸い物','689447','stew',[[catchIds.green,1],[FISH_FLAKE,1],[RAIN_JAR,1]],IRON_POT,'speed',100,3);
// Append only. Earlier inventories and building blueprints use numeric IDs.
const PIT_COAL=forageItem('pitCoal','石炭','292634','大局＋局所の炭鉱の黒い鉱層。炉や蒸気機関で1個240秒','speckle');
// Never insert IDs in the older catalogues. Save data and blueprints store these numbers.
const nature=(typeof natureCatalog==='function'?natureCatalog:require('./nature-catalog.js'))({
  register,groups:byCategory,wildSources,STICK,CORD,SAWMILL,processing
});
categories.push(...nature.titles);
const isTrunk=id=>id===LOG||!!nature.timber[id];
const isPlank=id=>id===WOOD||!!nature.lumber[id];
const woodType=id=>nature.timber[id]||nature.lumber[id];
const treeIds=nature.species.map(t=>t.log),boardIds=nature.species.map(t=>t.board);
const rockIds=nature.rocks.map(t=>t.id);
const hardGrade=id=>woodType(id)?.hard||nature.stone[id]?.hard||1;
const deepFish={angler:['チョウチンアンコウ','#6d639f','trench'],oarfish:['リュウグウノツカイ','#bbd7eb','trench']};
habitatNames.trench='海溝';
for(const [kind,[name,color]] of Object.entries(deepFish)){
  const id=register('water_'+kind,name,color.slice(1),'shoal',null,0,null,'東の海溝で釣る');
  byCategory['魚介・海藻'].push(id);wildSources[id]=ageHelp[id];catchIds[kind]=id;catchKinds[id]=kind;
  fauna[kind]=deepFish[kind];schoolFish.push(kind);
}
catchDish('anglerStew','深海魚の味噌鍋','bf864d','stew',[[catchIds.angler,1],[MISO_PASTE,1],[BROTH_BASE,1]],IRON_POT,'swim',160);
catchDish('ribbonRice','銀帯魚の海苔巻き','a8c4c2','riceSea',[[catchIds.oarfish,1],[NORI_SHEET,1],[RICE,1]],PAN,'glow',120);
// The seven existing items stay at their original IDs, with their
// recipes intact. Append only missing heads, so saved stacks stay valid.
const toolHeads=[
  {key:'wood',  name:'木',  part:WOOD,  edge:1,color:'d49348'},
  {key:'stone', name:'石',  part:ROCK,  edge:2,color:'9696a7'},
  {key:'copper',name:'銅',  part:CU,    edge:3,color:'ee854b'},
  {key:'bronze',name:'青銅',part:BRONZE,edge:4,color:'52b89c'},
  {key:'iron',  name:'鉄',  part:IRON,  edge:4,color:'d1d8dd'},
  {key:'steel', name:'鋼',  part:STEEL, edge:5,color:'75bcf0'}
];
// Rows follow toolHeads. Each entry specifies an existing ID (0 = new),
// speed multiplier, maximum condition and maximum cells per use.
const toolSets={
  axe:{label:'斧',kind:'wood',units:2,rows:[
    [0,1.6,32,2],[STONE_AXE,2.4,64,3],[0,3.1,108,4],
    [BRONZE_AXE,4.5,208,6],[0,5,272,6],[0,6,420,7]]},
  pick:{label:'つるはし',kind:'stone',units:2,rows:[
    [0,1.5,28,1],[STONE_PICK,2.5,72,2],[0,3,108,2],
    [0,3.6,168,3],[PICK,4,224,3],[STEEL_PICK,5.6,384,5]]},
  spade:{label:'シャベル',kind:'earth',units:1,rows:[
    [0,2.1,44,1],[SPADE,4,104,3],[0,4.5,144,3],
    [0,5.1,216,3],[0,5.8,296,5],[0,6.5,448,5]]},
  hoe:{label:'鍬',kind:'green',units:1,rows:[
    [0,1.8,40,1],[HOE,3,88,1],[0,3.5,128,1],
    [0,4,192,3],[0,4.8,264,3],[0,5.7,400,5]]}
};
const standardTools={};
byCategory['道具']=[];
for(const [shape,set] of Object.entries(toolSets)){
  const action={axe:'原木・木板を上へ',pick:'岩・鉱石を奥へ',spade:'土砂を横に',hoe:'草地を耕して麻を採取　横に'}[shape];
  set.ids=set.rows.map(([old,speed,life,range],tier)=>{
    const head=toolHeads[tier],key=head.key+shape[0].toUpperCase()+shape.slice(1);
    const id=old||register(key,head.name+'の'+set.label,head.color,'tool:'+shape,'道具',1,
      [[head.part,set.units],[STICK,1]],'',head.part===BRONZE?[MOLD]:[]);
    standardTools[id]={shape,kind:set.kind,tier,speed,life,range,edge:head.edge,repair:head.part};
    ageHelp[id]=action+'最大'+range+'マス';
    materials[id][1]='#'+head.color;
    return id;
  });
}
// Fill the gaps in the six material sets after all legacy IDs.
family='剣・槍';
bladeKit('stoneSword','石の剣','9696a7','石器','sword',3,2.4,.49,[[ROCK,2],[STICK,1]]);
family='楯・鎧';
kit('shield','stoneShield','石の楯','90919e','石器','board',{resist:40,walk:-8},[[ROCK,3],[CORD,1]]);
kit('shield','copperShield','銅の楯','e78250','銅加工','round',{resist:46,walk:-2},[[CU,2],[WOOD,1]],[MALLET]);
kit('armor','woodArmor','木の鎧','c88b48','木工','lamellar',{resist:25},[[WOOD,4],[CORD,1]]);
kit('armor','stoneArmor','石の鎧','989aaa','石器','scale',{resist:39,walk:-10},[[ROCK,4],[CORD,2]]);
kit('armor','copperArmor','銅の鎧','e48954','銅加工','lamellar',{resist:48,walk:-3},[[CU,3],[CORD,2]],[MALLET]);

// IDs and maximum condition follow the same material order as toolHeads.
// Equipment uses the metal tokens from its own recipes (鉄塊 for iron).
const gearSets={
  sword:[age.woodSword,age.stoneSword,age.copperSword,age.bronzeSword,age.ironSword,age.steelSword],
  spear:[age.woodSpear,age.stoneSpear,age.copperSpear,age.bronzeSpear,age.ironSpear,age.steelSpear],
  shield:[age.boardShield,age.stoneShield,age.copperShield,age.bronzeShield,age.towerShield,age.steelShield],
  armor:[age.woodArmor,age.stoneArmor,age.copperArmor,age.bronzeArmor,age.ironArmor,age.steelArmor]
};
const gearLife={
  sword:[32,64,100,160,240,360],spear:[36,72,112,176,256,384],
  shield:[24,48,80,128,192,288],armor:[40,80,120,200,300,450]
};
for(const [kind,ids] of Object.entries(gearSets)){
  ids.forEach((id,tier)=>{
    const head=toolHeads[tier];
    Object.assign(equipment[id],{tier,life:gearLife[kind][tier],repair:head.key==='iron'?FE:head.part});
  });
}
for(const [id,life,repair] of [
  [DAGGER,52,TUSK],[age.obsSword,56,OBSIDIAN],[SPEAR,60,BONE],
  [age.hideShield,64,HIDE],[age.wickerShield,52,BAMBOO],
  [LEATHER_COAT,108,LEATHER],[age.boneArmor,68,BONE],[age.paddedArmor,92,CLOTH],
  [age.starSword,512,STAR_CORE],[age.starSpear,544,STAR_CORE],
  [age.starShield,416,STAR_CORE],[age.starArmor,640,STAR_CORE]
])Object.assign(equipment[id],{life,repair});
// Complete the seven fabric sets without renumbering existing clothes.
family='衣服・履物';
kit('top','leatherJacket','革のジャケット','874028','製革','jacket',{resist:25,walk:-3},[[LEATHER,3],[THREAD,1]],[NEEDLE]);
kit('bottom','woolPants','毛織のズボン','914050','牧畜・織布','wool',{resist:16,walk:-1},[[BLANKET,2],[THREAD,1]],[NEEDLE]);
kit('feet','linenShoes','麻の編み靴','cdac68','農耕・織布','braid',{walk:15},[[LINEN,1],[HEMP_YARN,1]],[NEEDLE]);
kit('feet','woolShoes','毛織の短靴','b54c45','牧畜・織布','felt',{resist:14,walk:3},[[BLANKET,1],[THREAD,1]],[NEEDLE]);
kit('feet','silkShoes','絹の沓','a067bd','養蚕','silk',{jump:16,walk:4},[[SILK,2],[THREAD,1]],[NEEDLE_CU]);

// Each row pairs the three slots with their own condition limits.
const apparelSets=[
  ['獣皮',HIDE,   [age.hideVest,age.hideSkirt,age.moccasins],       [88,80,96]],
  ['麻',LINEN,    [age.linenTunic,age.linenPants,age.linenShoes], [72,64,60]],
  ['木綿',CLOTH,  [age.cottonShirt,age.cottonPants,age.clothShoes],[96,104,84]],
  ['毛織',BLANKET,[age.woolJacket,age.woolPants,age.woolShoes],   [144,128,124]],
  ['絹',SILK,     [age.silkRobe,age.silkPants,age.silkShoes],      [64,56,72]],
  ['革',LEATHER,  [age.leatherJacket,age.leatherPants,age.boots], [208,192,240]],
  ['天然ゴム',RUBBER,[age.diveShirt,age.divePants,age.flippers],  [152,136,112]]
];
apparelSets.forEach(([fabric,repair,ids,limits],order)=>{
  ids.forEach((id,i)=>Object.assign(equipment[id],{fabric,order,repair,life:limits[i]}));
});
for(const [id,fabric,repair,life] of [
  [age.sandals,'若葉',LEAF,32],[age.clogs,'木',WOOD,108],
  [age.sabatons,'鋼',STEEL,360],[age.springBoots,'ばね鋼',SPRING_STEEL,224],
  [age.sailor,'木綿',CLOTH,112],[age.navy,'木綿',CLOTH,100],[age.deck,'麻',LINEN,144],
  [age.happi,'絹',SILK,92],[age.festival,'木綿',CLOTH,88],[age.tabi,'木綿',CLOTH,80],
  [age.pilotJacket,'合成樹脂',RESIN,260],[age.pilotLeg,'合成樹脂',RESIN,232],
  [age.orbit,'合成ゴム',SYNTH_RUBBER,288]
])Object.assign(equipment[id],{fabric,repair,life});
// Preserve the original three IDs and their recipe dependencies. The
// other variants share the same fibre order for crafting and comparison.
family='石油・化学';
const SYNTH_LINE=product('synthLine','合成糸','49c7ec','rope',4,[[RESIN,1]],'合成樹脂を糸に加工。漁具と虫取り網の工作・修理に使う');
const catchFibres=[
  ['grass',CORD,'a3c55d'],['hemp',HEMP_YARN,'dfae60'],['cotton',COTTON_YARN,'f7eee0'],
  ['silk',SILK,'f082bd'],['web',WEB,'b59af7'],['synth',SYNTH_LINE,'42dcf5']
];
const catchSets={
  rod:{label:'釣り竿',group:'漁業・養殖',legacy:ROD,tier:1,
    // life, cast range, capacity, earliest/latest bite, retrieval window (seconds)
    rows:[[24,10,1,2.4,4.6,2],[56,16,2,1.8,4,2.5],[80,14,2,1.6,3.4,3.5],
      [112,22,2,1,2.4,3],[148,19,3,1.4,3,4],[224,26,3,.9,2,3.8]],
    stats:([life,range,limit,min,max,window])=>({life,range,limit,min,max,window}),
    cost:part=>[[part===CORD?STICK:BAMBOO,1],[HOOK,1],[part,1]]},
  fishNet:{label:'漁網',group:'漁業・養殖',legacy:NET,tier:1,
    // life, reach, capacity, recovery (seconds)
    rows:[[20,2.8,2,4],[48,3.5,3,4],[72,4,3,3],[96,5.5,4,2.5],[144,4.5,5,3.5],[208,6,6,2]],
    stats:([life,range,limit,recovery])=>({life,range,limit,recovery}),
    cost:part=>[[part,3]]},
  bugNet:{label:'虫取り網',group:'林床と昆虫',legacy:nature.net,tier:0,
    // life, reach, capture radius (blocks)
    rows:[[32,4.5,.74],[60,5,.8],[84,4.8,.95],[120,6,.9],[156,5.5,1.2],[240,6.5,1.1]],
    stats:([life,range,radius])=>({life,range,radius}),
    cost:part=>[[STICK,2],[part,2]]}
};
const catchTools={};
for(const [shape,set] of Object.entries(catchSets)){
  family=set.group;
  set.ids=catchFibres.map(([key,part,color],i)=>{
    const name=materials[part][0]+'の'+set.label;
    const id=i===set.tier?set.legacy:implement(key+shape[0].toUpperCase()+shape.slice(1),name,color,shape,set.cost(part));
    materials[id][1]='#'+color;
    const d=catchTools[id]={shape,repair:part,...set.stats(set.rows[i])};
    const range=d.range+'マス';
    ageHelp[id]=shape==='bugNet'?range+'　捕獲半径 '+d.radius+'マス':
      range+'　最大'+d.limit+'尾　'+(shape==='rod'?'当たり '+d.min+'〜'+d.max+'秒　引き上げ '+d.window+'秒':'次の漁まで '+d.recovery+'秒');
    return id;
  });
}
const isFishNet=id=>catchTools[id]?.shape==='fishNet';
const isBugNet=id=>catchTools[id]?.shape==='bugNet';
const isRod=id=>catchTools[id]?.shape==='rod';
// Keep both existing items in each family. A variant inherits its base's
// game actions and sprite, with its own cooldown, condition and colour.
const rangedSets={
  bow:{label:'弓',group:'弓矢',bases:[BOW,LAMINATED],repair:[WOOD,ANTLER],
    life:[48,84,152,192,264,416],delay:[.32,.22,.28,.32,.18,.24]},
  gun:{label:'銃',group:'銃・砲',bases:[MATCH_GUN,REPEATER],repair:[IRON,STAR_CORE],
    life:[72,116,200,240,320,512],delay:[1.8,1.15,1.5,2,1.25,1.65]},
  cannon:{label:'砲',group:'銃・砲',bases:[FIELD_GUN,MORTAR],repair:[PIG_IRON,STAR_CORE],
    life:[96,144,240,288,384,600],delay:[3,2,2.6,4,2.5,3.3]}
};
const rangedInlays=[
  null,['glow','蓄光',GLOWSTONE,'a3df53'],['nacre','螺鈿',NACRE,'ff96bc'],
  null,['lunar','月砂',REGOLITH,'d5deff'],['meteor','隕鉄',METEOR,'a57afb']
];
const rangedItems={};
for(const [shape,set] of Object.entries(rangedSets)){
  set.ids=rangedInlays.map((inlay,i)=>{
    const tier=Math.floor(i/3),base=set.bases[tier],delay=set.delay[i];
    let id=base,repair=set.repair[tier];
    if(inlay){
      const [key,prefix,part,color]=inlay;
      const suffix=tier?({bow:'合成弓',gun:'連発銃',cannon:'臼砲'})[shape]:set.label;
      id=register(key+shape[0].toUpperCase()+shape.slice(1),prefix+'の'+suffix,color,
        forms[base],set.group,1,[[base,1],[part,2]]);
      repair=part;
    }
    rangedItems[id]={shape,base,life:set.life[i],delay,repair};
    if(shape==='bow')ageHelp[id]=(tier?'合成弓':'弓')+'　間隔 '+delay+'秒';
    if(shape==='gun')ageHelp[id]=(tier?'5連発後 ':'単発　間隔 ')+delay+'秒';
    if(shape==='cannon')ageHelp[id]=(tier?'臼砲':'砲')+'　間隔 '+delay+'秒';
    return id;
  });
}
const rangedBase=id=>rangedItems[id]?.base;
// Append-only. Each row describes a spell in game units. The three
// columns are for the bow, hand tool and mounted device respectively.
const fieldAmmo={},gunAmmoIds=[SPARK_SHOT,FROST_SHOT],shellAmmoIds=[CANNON_BALL,QUARRY_BALL];
const spellRows=[
  ['pollen','花粉',POLLEN,'ffbd39',[2,3,5],r=>'半径'+r+'マスの開花作物に受粉　収量＋1'],
  ['rain','潮雨',NACRE,'59dcfa',[2,4,6],r=>'半径'+r+'マスの畑に水やり・延焼を消火'],
  ['moon','月砂',REGOLITH,'c2acff',[10,18,32],(s,r)=>'半径'+r+'マスの作物と切り株を'+s+'秒育てる'],
  ['silk','絹糸',SILK,'ff8bb3',[1.5,2.5,4],r=>'半径'+r+'マスの実った作物をかばんへ'],
  ['firefly','蛍灯',GLOW_DUST,'a6fc5f',[45,75,120],s=>'着弾点に蛍の灯りを'+s+'秒ともす'],
  ['kelp','昆布',catchIds.kelp,'3fc995',[1,2,4],n=>'自然の水面で魚群を最大'+n+'尾回復'],
  ['echo','藍晶',AZURE,'798dff',[4,6,9],r=>'半径'+r+'マスの最寄りの鉱石を30秒案内'],
  ['web','蜘蛛糸',WEB,'e7efff',[5,8,12],r=>'半径'+r+'マスの落ちた矢を回収']
];
for(const [spell,name,material,color,values,describe] of spellRows){
  for(const [i,kind] of ['Arrow','Shot','Shell'].entries()){
    const key=spell+kind,label=name+['の矢','弾','砲弾'][i],value=values[i];
    const radius=spell==='moon'?[2,3,5][i]:value;
    const help=describe(value,radius);
    let id;
    if(i===0){
      family='弓矢';
      id=arrow(key,label,color,4,[[WOOD_ARROW,4],[material,1]],arrows[WOOD_ARROW].speed,0,spell,help);
    }else{
      family='銃・砲';
      id=product(key,label,color,i===1?'shot':'ballShot',i===1?4:2,[[ORE,1],[material,i]],help);
      (i===1?gunAmmoIds:shellAmmoIds).push(id);
    }
    fieldAmmo[id]={spell,material,value,radius};
  }
}
const richBed=id=>id===SOIL_RICH||id===HERBAL_SOIL;
const sowable=id=>id===SOIL||richBed(id);
const isPlant=id=>id===REFINERY||id===CHEM_PLANT||id===FUEL_PLANT;
const isWorkshop=id=>id===ASSEMBLER||isPlant(id);
const isGatherer=id=>id===OIL_RIG||id===MINER||id===LOGGER||id===FARM;
const isFreight=id=>id>=CONVEYOR&&id<=ASSEMBLER||isGatherer(id)||isPlant(id);
const isControl=id=>id>=LEVER&&id<=MAG_CLUTCH;
const isMotion=id=>id>=PULLEY&&id<=MAINSPRING;
const isShipDevice=id=>id===SHIP_CELL||id===AIR_UNIT||id===HELM||id===THRUSTER;
const isCannon=id=>rangedItems[id]?.shape==='cannon';
const shellRound=id=>shellAmmoIds.includes(id);
const gunRound=id=>gunAmmoIds.includes(id);
const isGun=id=>rangedItems[id]?.shape==='gun';
const isFurnace=id=>id===KILN||id===EAF||id===TATARA||id===FORGE||id===BLAST||id===CONVERTER;
const gearTeeth=id=>id===PINION?12:id===BULL_GEAR?24:0;
const rotary=id=>id===MAG_CLUTCH||id===PULLEY||id===CRANK||id===CLUTCH||id===MAINSPRING||screwMotion(id)||id===WORM||id===SCREW_PUMP||id===BLOWER||!!processing[id]||id===MOTOR||id===AXLE||id===WHEEL||!!gearTeeth(id);
const mobileModel=id=>isFreight(id)||isControl(id)||id===PISTON||id===DRIVE_BELT||id===PIPE||isFurniture(id)||isCannon(id)||pottery(id)||isFurnace(id)||id===CART||rotary(id);
const isBox=id=>id===village.barn||id===DRESSER||id===SHELF||id===CHEST||id===CART||id===STORAGE_JAR;
const ammoIds=Object.keys(arrows).map(Number);
const isArrow=id=>!!arrows[id],isBow=id=>rangedItems[id]?.shape==='bow';
const isGear=id=>forms[id]?.startsWith('tool:')||false;
const resourceIds=Object.keys(sources).map(Number);
// Groups added after the legacy categories. Preserve numerical IDs across saves.

const packedGoods=id=>forms[id]==='canister';
const solid = id => !packedGoods(id)&&((id>0 && id<WATER) || (id>=IRON_ORE && id<=BLOSSOM_LAMP) || (id>=REEL && id<=STAR_LAMP)||!!(!screwParts[id]&&!gunRound(id)&&!shellRound(id)&&(id<CANVAS_FACE||id>CU_PIN&&!isDish(id)&&!isCookware(id)&&(!wearable(id)||id===LEATHER_COAT))&&forms[id]&&!isGear(id)&&!isArrow(id)));
// A fishing net in an old save can still exist in the world and be picked up.
const isTool = id => id===NET||(id>=PICK && id<=COMPASS)||id===SUSHI_BELL||id===CHILLER||isGear(id);
const isPart = id => !!screwParts[id]||(id>=FENCE && id<=SWITCH)||(id>=CANVAS_FACE&&id<=CU_PIN);
const collectible = id => forms[id]==='canister'||processes.has(id)||shellRound(id)||gunRound(id)||wearable(id)||isDish(id)||isCookware(id)||solid(id)||isTool(id)||isPart(id)||isArrow(id);
const grassOrFlower = id => id>=HERB && id<=BELL;
const opaque = id => solid(id) && !mobileModel(id) && id!==PANE && id!==ICE_GLASS && id!==ACRYLIC && id!==STAINED && id!==LATTICE && id!==LENS;
const lightSource = id => id===village.lamp||id===magitech.lamp||id===magitech.motor||id===magitech.gate||(civilItem(id)?.block&&[13,28,35].includes(civilItem(id).slot))||id===nature.leaves[11]||id===NACRE_LAMP||id===FIREFLY_LAMP||id===SALT_LAMP||id===LIGHT||id===BLUE_LAMP||id===LANTERN||id===FIREPLACE||id===BLOSSOM_LAMP||id===GLOWSTONE||id===PAPER_LAMP||id===STAR_LAMP||id===TORCH||id===CANDLE;
const usable = id => isBox(id)||id===CLOCK||id===GATE;
const itemGroups=[
  ['天然素材',[GRASS,SOIL,ROCK,LOG,LEAF,BLOOM,SAND,ORE,GOLD,MOSS,IRON_ORE,COPPER_ORE,AZURE]],
  ['建材',[WOOD,BRICK,TILE,WHITE,PANE,DARK,CYAN,IRON,COPPER,MARBLE,STAINED,SAKURA,ROAD,PARQUET,CLAY,CELADON,LATTICE,STARRY,MOSS_ROAD,FLOWER_BOX]],
  ['加工品',[REEL,GEARS,COIL,LENS,GOLD_PAPER,GLOWSTONE]],
  ['道具',[HAMMER,SCOPE,SPADE,AXE,PICK,COMPASS,SUSHI_BELL,CHILLER,...byCategory['道具']]],
  ['部品',[FENCE,SLIDER,BOARD,WINDOW,BARS,OAK_RAIL,STEEL_RAIL,OAK_PIN,STEEL_PIN,OAK_WINDOW,STEEL_WINDOW,SWITCH,CANVAS_FACE,WEB_FACE,BONE_FACE,MIRROR_FACE,ROPE_EDGE,BONE_EDGE,CU_EDGE,ROPE_PIN,BONE_PIN,CU_PIN]],
  ['家具・仕掛け',[...furnitureGroup,LIGHT,BOOKS,CHEST,CLOCK,SPRING,DASH,GATE,BLUE_LAMP,LANTERN,FIREPLACE,BLOSSOM_LAMP,PAPER_LAMP,STAR_LAMP]]
];
itemGroups[0][1].push(...resourceIds);
for(const label of categories)itemGroups.push([label,byCategory[label]]);
const itemIds=materials.map((m,id)=>id).filter(collectible);
const itemHelp={...ageHelp,
  [REEL]:'星見灯と豆腐冷却器の配線に使う', [GEARS]:'寿司の呼び鈴の歯車',
  [COIL]:'寿司の呼び鈴や動力ばねの部品', [LENS]:'星見灯のレンズ。窓にも使える',
  [GOLD_PAPER]:'行灯の金色の紙。壁にも使える', [GLOWSTONE]:'緑色に光る。星見灯や豆腐冷却器の材料',
  [MOSS_ROAD]:'石の間に苔がのぞく道', [FLOWER_BOX]:'桜を植えた木の花壇',
  [PAPER_LAMP]:'木枠と金葉紙の暖かな照明', [STAR_LAMP]:'周囲を青紫に照らす星形の照明',
  [SUSHI_BELL]:'12マス以内の寿司を10秒間呼び寄せる',
  [CHILLER]:'6マス以内の豆腐を12秒間冷やし、点火を止める',
  [FENCE]:'人を止め、水と銃弾を通す木の柵',
  [SLIDER]:'面全体を狙って開閉できる門',
  [BOARD]:'境界に張る薄い木の板', [WINDOW]:'格子ガラスより薄い窓の面',
  [BARS]:'人を止め、水と銃弾を通す鉄の柵',
  [OAK_WINDOW]:'四辺に木の線を持つ窓', [STEEL_WINDOW]:'四辺に鉄の線を持つ窓',
  [OAK_RAIL]:'最も近い辺に木の線を付ける', [STEEL_RAIL]:'最も近い辺に鉄の線を付ける',
  [OAK_PIN]:'最も近い頂点に木の留め具を付ける', [STEEL_PIN]:'最も近い頂点に鉄の留め具を付ける',
  [SWITCH]:'面に付けて人の通過を切り替える',
  [PARQUET]:'木目を交互に組み合わせた床材', [CLAY]:'白い目地の赤いレンガ',
  [CELADON]:'淡い青緑のタイル', [LATTICE]:'木の格子越しに外が見える窓',
  [STARRY]:'金の星をあしらった紺色のタイル', [BLOSSOM_LAMP]:'周囲を桜色に照らす',
  [HAMMER]:'足場の端から前に木板を最大5枚敷く',
  [SCOPE]:'遠くの景色を3倍に拡大。もう一度で解除',
  [AXE]:'狙った原木から上へ最大5本切る',
  [COMPASS]:'出発地点・西の洞窟・風車へ案内',
  [IRON_ORE]:'洞窟や地下の銀色の鉱脈。製錬炉で鉄塊にする',
  [COPPER_ORE]:'洞窟や地下の橙色の鉱脈。銅板の材料',
  [AZURE]:'青い鉱脈。帰還石・青灯り・ステンドグラスの材料',
  [IRON]:'跳躍台の材料', [COPPER]:'加速床・角ランタンの材料',
  [CHEST]:'アイテムを箱ごとに保管',
  [CLOCK]:'使うたびに朝・昼・夕・夜を切り替える',
  [GATE]:'使うと持ち物を保って出発地点へ戻る',
  [SPRING]:'上に乗ると約5段分跳ねる。C で停止',
  [DASH]:'踏むと2秒間、地上での移動速度が1.65倍',
  [LIGHT]:'周囲を暖かく照らす星晶石の照明', [BLUE_LAMP]:'周囲を青く照らす',
  [LANTERN]:'周囲を金色に照らす', [FIREPLACE]:'周囲を赤く照らす',
  [STAINED]:'色ガラスの飾り窓', [BOOKS]:'色とりどりの背表紙が並ぶ本棚',
  [SAKURA]:'桜を練り込んだ桃色の板', [ROAD]:'敷き詰めて道を作る', [MARBLE]:'灰色の石目が入った白い石材'
};
// Keep base IDs, legacy recipe groups and v1–14 world keys unchanged.
const civilizations=(typeof civilizationCatalog==='function'?civilizationCatalog:require('./civilizations.js'))(materials,forms,itemHelp);
const civilItem=id=>civilizations.byId[id];
const magitech=(typeof magitechCatalog==='function'?magitechCatalog:require('./magitech.js'))(
  materials,forms,itemHelp,civilizations.worlds,{SWITCH,REEL,GEARS,BOARD,LENS,CLOCK,BRICK,PANE,WOOD});
const magItem=id=>magitech.byId[id];
// Home-world expansion. Append after both off-world registries so existing
// worlds, drawings and hotbars retain all their old numeric IDs.
const village=(()=>{
  const groups=[],ids=[],byId=[],stations=new Set(),v={groups,ids,byId,stations};
  function group(name){groups.push([name,[]]);}
  function add(key,name,color,shape,n,cost,info,gear=[],meal=null){
    if(materials.some(([s])=>s===name)||Object.hasOwn(v,key))throw Error('Duplicate village item '+name);
    const id=materials.length;
    materials.push([name,'#'+color]);forms[id]=shape;
    ids.push(id);v[key]=id;groups.at(-1)[1].push(id);
    byId[id]={key,group:groups.length-1,meal};
    if(n){
      if([...cost.flatMap(([k])=>k),...gear].some(k=>!materials[k]))throw Error('Unknown input '+name);
      recipes.push([id,n,cost]);
      if(gear.length)requires[id]=gear;
    }else wildSources[id]=info;
    itemHelp[id]=info;
    if(meal){
      dishes[id]={effect:meal.effect,seconds:meal.seconds};
      itemHelp[id]+='　'+dishEffects[meal.effect]+'・'+meal.seconds+'秒';
    }
    return id;
  }
  function block(k,n,c,count,cost,info,gear){return add(k,n,c,'village',count,cost,info,gear);}
  function station(k,n,c,cost,info){
    const id=block(k,n,c,1,cost,info);stations.add(id);return id;
  }
  function food(k,n,c,count,cost,gear,food,water,effect,seconds,info){
    add(k,n,c,'bread',count,cost,info,gear,{food,water,effect,seconds});
  }
  group('井戸と酪農');
  block('pail','木の手桶','b77544',1,[[WOOD,2],[CORD,1]],'携帯して井戸で水汲み、飼育中の牛から搾乳。手桶は何度でも使える。');
  station('well','石組み井戸','6598a1',[[ROCK,4],[WOOD,2],[ROPE,1]],'設置して調べると直接飲める。手桶を携帯すると水を3個汲める。');
  add('water','井戸水','65cce3','canister',0,null,'石組み井戸と手桶で3個。補給画面で飲むか、パン・染色・湯屋に使う。');
  add('milk','牛乳','f7edcc','canister',0,null,'木の手桶を携帯し、若葉で飼いならした牛から2個ずつ搾乳。次は45秒後。');
  station('press','乳加工台','b88b5a',[[WOOD,3],[STICK,2],[ROPE,1],[ROCK,1]],'牛乳をチーズやバターに加工。4マス以内で工作。');
  food('cheese','白チーズ','f1b949',2,[[v.milk,1]],[v.press],24,3,'jump',32,'そのまま食べるかチーズパンに。');
  block('butter','発酵バター','f6d864',3,[[v.milk,1]],'包み焼きと果実パイの材料。',[v.press]);
  food('porridge','牛乳がゆ','efe2b4',2,[[v.milk,1],[RICE,1]],[POT,CAMP],32,25,'speed',65,'朝の腹ごしらえ。');
  group('パン屋と保存食');
  station('oven','石焼きパン窯','c57850',[[ADOBE,3],[ROCK,2],[MUD,1]],'4マス以内でパンを焼く。焼くたびに薪1個を使う。事前点火は不要。');
  block('dough','パン生地','dec28a',3,[[FLOUR,2],[v.water,1]],'小麦を石槌か製粉機で挽き、井戸水でこねる。');
  food('loaf','窯焼き丸パン','d88432',4,[[v.dough,2],[FUEL,1]],[v.oven],36,0,'speed',60,'食卓と村の配給用。');
  food('cheeseBread','チーズパン','eead32',3,[[v.dough,1],[v.cheese,1],[FUEL,1]],[v.oven],44,4,'jump',90,'パン屋と牧場の共同生産。');
  food('pie','野いちごのパイ','bd4c58',3,[[v.dough,1],[v.butter,1],[BERRY,1],[FUEL,1]],[v.oven],38,8,'glow',100,'夜の探検とお祭りに。');
  food('pasty','キノコの包み焼き','bd753a',3,[[v.dough,1],[v.butter,1],[MUSHROOM,1],[FUEL,1]],[v.oven],42,6,'speed',105,'長い街道を歩く人のお弁当。');
  food('saltfish','魚の塩漬け','718fa1',3,[[FISH,2],[SEA_SALT,1]],[],26,0,'swim',65,'魚と調理塩で作る保存食。');
  food('ration','隊商の糧食','946138',2,[[v.loaf,1],[v.saltfish,1],[v.water,1]],[v.pail],50,35,'speed',120,'水と食事を同時に補給。');
  group('染織と写本');
  station('vat','藍染めの槽','4366a2',[[WOOD,3],[MUD,2],[CORD,2]],'4マス以内で藍を仕込んで布を染める。');
  block('dye','藍の染料','28396f',4,[[INDIGO,1],[v.water,1]],'藍染めの槽で麻布と合わせる。',[v.vat]);
  block('linen','紺染めの麻布','425eac',3,[[LINEN,2],[v.dye,1]],'市の天幕と町旗に使う織物。',[v.vat]);
  block('banner','織り紋の町旗','3667a7',3,[[v.linen,1],[BLANKET,1],[THREAD,1]],'紺地に金色の星の織り紋。商館の目印。',[NEEDLE]);
  station('desk','写字台','945433',[[WOOD,3],[STICK,2],[CANDLE,1]],'4マス以内で写本と取引台帳を製作。');
  block('ink','羽根ペンと墨','4f4060',4,[[FEATHER,1],[COAL,1],[v.water,1]],'写字台で文書を作る。');
  block('ledger','取引台帳','88412d',2,[[PAPER,2],[v.ink,1],[HEMP_YARN,1]],'商人組合の記録用。',[v.desk]);
  block('book','金箔の彩飾写本','ab3b45',1,[[v.ledger,1],[GOLD_FOIL,1],[v.dye,1],[LEATHER,1]],'町の年代記。大市の開設や書籍の注文に。',[v.desk]);
  group('中世の街並み');
  block('beam','梁材','71432c',8,[[LOG,2]],'木組みの家の柱・横梁。',[STONE_AXE]);
  block('plaster','木組みの漆喰壁','f1deae',10,[[v.beam,1],[WHITE,2],[MUD,1]],'白い壁を濃色の筋交いで支えた外壁。');
  block('shingle','木片葺き屋根','87503c',12,[[WOOD,3],[BARK,1]],'薄板を重ねた赤褐色の屋根。');
  block('slate','石板葺き屋根','51657a',12,[[ROCK,3],[MUD,1]],'石造りの商館向けの青灰色の屋根。',[MALLET]);
  block('arch','石のアーチ窓','758fa3',4,[[BRICK,2],[PANE,1]],'石枠にガラスをはめた半円窓。');
  block('masonry','切石壁','90949c',10,[[ROCK,4],[LIME,1]],'石灰で目地を埋めた商館の壁。',[MALLET]);
  block('path','街道の敷石','a69078',12,[[ROCK,2],[SAND,1]],'市や工房を結ぶ道。上を歩くと1.2倍速。');
  block('lamp','街路の灯火','f4b751',3,[[CANDLE,1],[PANE,1],[v.beam,1]],'夜の街道や市を照らす。');
  group('村の公共施設');
  station('board','村の掲示板','b78b55',[[WOOD,3],[STICK,2]],'村の目標と注文を確認。近くで納品して村を育てる。');
  station('stall','市の露店','ae5050',[[WOOD,4],[LINEN,1],[STICK,2]],'市場の開設後、金銀貨で仕入れ。注文の納品もできる。');
  block('barn','共同穀倉','b9893f',1,[[CHEST,1],[v.beam,2],[v.shingle,1]],'収穫物などを保管する収納箱。中身を出すまで回収できない。');
  station('bath','湯屋の釜','5e9091',[[POT,1],[ROCK,3],[PIPE,1]],'井戸水・薪・石鹸を1個ずつ使ってHPを40回復。');
  station('inn','旅籠の看板','924d34',[[v.beam,2],[BLANKET,1],[STICK,1]],'湯屋と宿場が完成すると金銀貨で食事と休息。');
  station('guild','商人組合の窓口','735043',[[v.ledger,1],[v.beam,2],[NAIL,2]],'商人組合の設立後は工芸品の注文も引き受けられる。');
  block('awning','紺と生成りの天幕','416298',6,[[v.linen,1],[LINEN,1],[ROPE,1]],'露店のひさしと市の装飾。');
  block('seal','市の公印','963746',1,[[BRONZE,1],[WAX,1],[v.ledger,1]],'市を開く権利を刻んだ印章。大市の開設に必要。',[v.desk]);
  itemHelp[CURRENCY]='村の注文の報酬。市の露店や旅籠で使える。';
  itemGroups.push(...groups);itemIds.push(...ids);
  return v;
})();


// Append after the village so existing hotbars and world edits keep their IDs.
const staffStats={};
function makeStaff(key,name,color,cost,bonus,life,repair){
  const id=materials.length;
  materials.push([name,color]);forms[id]='tool:staff';age[key]=id;
  recipes.push([id,1,cost]);itemIds.push(id);
  staffStats[id]={bonus,life,repair,damage:bonus+1,range:2.6,delay:.58,style:'magic'};
  itemHelp[id]='右側で最初の魔法を詠唱。魔法がなければ杖で打つ。魔法の強さ ＋'+bonus+'。';
  return id;
}
const staffIds=[
  makeStaff('willowStaff','若木の杖','#7ed897',[[WOOD,3],[LEAF,1]],1,96,WOOD),
  makeStaff('starStaff','星晶の杖','#d39eff',[[STICK,2],[ORE,2],[GLOWSTONE,1]],3,256,ORE)
];
itemGroups.push(['魔法の杖',staffIds]);
const isStaff=id=>!!staffStats[id];
const baseGroupCount=itemGroups.length,baseItemCount=itemIds.length;
function enableCivilizations(on){
  itemGroups.length=baseGroupCount;itemIds.length=baseItemCount;
  if(!on)return;
  for(const w of Object.values(civilizations.worlds)){
    itemGroups.push([w.name,w.ids]);itemIds.push(...w.ids);
  }
  itemGroups.push(['三文明工房',magitech.ids]);itemIds.push(...magitech.ids);
}
const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
const mix = (a,b,t) => a+(b-a)*t;
const sq = x => x*x;
const TAU = Math.PI*2;
let terrainSalt=0;
function hash(x,z,y=0) {
  let h = terrainSalt ^ Math.imul(x,374761393) ^ Math.imul(z,668265263) ^ Math.imul(y,1640531513);
  h = Math.imul(h ^ h>>>13,1274126177);
  return ((h ^ h>>>16)>>>0)/4294967296;
}
function noise(x,z) {
  const a=Math.floor(x), b=Math.floor(z);
  x-=a; z-=b;
  x=x*x*(3-2*x); z=z*z*(3-2*z);
  return mix(mix(hash(a,b),hash(a+1,b),x),mix(hash(a,b+1),hash(a+1,b+1),x),z);
}
let planet=null;
const inside=(x,y,z)=>y>=BOTTOM&&y<H&&(planet?planet.contains(x,z):x>=0&&x<N&&z>=0&&z<N);
const mapWidth=()=>planet?planet.span:N;
const outer=(x,z)=>x>=N||z>=N;
const farHeight=H-BOTTOM;
let farWidth=8192;
// The lower slab retains every original save key, including those in device
// records. Keep both slabs in a single array and cross the seam by position.
const slabSize=N*N*BAND;
const oceanBase=2*slabSize,depth=-BOTTOM;
const index=(x,y,z)=>planet&&outer(x,z)?blocks.length+(z*farWidth+x)*farHeight+y-BOTTOM:y<0?oceanBase+(z*N+x)*depth+y-BOTTOM:
  (z*N+x)*BAND+y+(y>=BAND?slabSize-BAND:0);
function cellAt(key){
  if(key>=blocks.length){
    const n=key-blocks.length;
    return [Math.floor(n/farHeight)%farWidth,BOTTOM+n%farHeight,Math.floor(n/(farWidth*farHeight))];
  }
  if(key>=oceanBase){
    const n=key-oceanBase;
    return [Math.floor(n/depth)%N,BOTTOM+n%depth,Math.floor(n/(depth*N))];
  }
  const lower=key%slabSize;
  return [Math.floor(lower/BAND)%N,lower%BAND+(key>=slabSize?BAND:0),Math.floor(lower/(BAND*N))];
}
const blocks = new Uint16Array(N*N*(H-BOTTOM));
const get=(x,y,z)=>!inside(x,y,z)?AIR:outer(x,z)?planet.read(x,y,z):blocks[index(x,y,z)];
function validKey(key){
  if(!Number.isSafeInteger(key)||key<0)return false;
  if(key<blocks.length)return true;
  const p=cellAt(key);
  return !!planet&&inside(...p)&&index(...p)===key;
}
const blockAt=key=>key<blocks.length?blocks[key]:validKey(key)?get(...cellAt(key)):AIR;
function put(x,y,z,id){
  if(!inside(x,y,z))return;
  if(outer(x,z))planet.write(x,y,z,id);else blocks[index(x,y,z)]=id;
}
const surfaceSolid=Uint8Array.from(materials,(_,id)=>+solid(id));
// Map, spawn and terrestrial weather see the islands, not the asteroid above.
function surface(x,z,withWater=false,ceiling=BAND) {
  let y=ceiling;
  while(y){
    const id=get(x,y-1,z);
    if(surfaceSolid[id]||withWater&&id===WATER)break;
    --y;
  }
  return y;
}
function box(x,y,z,w,h,d,id) {
  for(let i=x;i<x+w;i++) for(let k=z;k<z+d;k++) for(let j=y;j<y+h;j++) put(i,j,k,id);
}
const spawn = {x:64.5,y:26,z:88.5,yaw:0,pitch:-0.115};
const mill = {x:78,y:24,z:59};
const fixedIslands = [
  // centre, radii, elevation, foliage
  [65,75,32,30,23,LEAF], [39,26,15,13,37,BLOOM], [87,15,14,12,23,LEAF],
  [123,46,14,14,29,GOLD], [115,91,12,14,22,BLOOM], [90,125,17,11,27,GOLD],
  [30,119,13,13,22,LEAF], [12,79,9,13,29,GOLD], [18,51,6,7,21,LEAF],
  [64,29,5,5,34,LEAF], [110,19,4,5,36,BLOOM], [32,94,4,4,19,BLOOM],
  [109,68,5,5,34,LEAF], [60,120,7,7,32,BLOOM]
];
let islands=fixedIslands;
const standardWorld=12,newestWorld=15;
function terrainOptions(w){
  return {span:w.span??128,density:w.density??50};
}
function validWorld(w){
  return Number.isInteger(w?.version)&&w.version>=1&&w.version<=newestWorld&&
    Number.isInteger(w.seed)&&w.seed>=0&&w.seed<=4294967295&&
    (w.version>=13?
      (w.span===undefined||[0,32,64,128,256,512].includes(w.span))&&
      (w.density===undefined||Number.isInteger(w.density)&&w.density>=0&&w.density<=100):
      w.span===undefined&&w.density===undefined);
}
// Place larger islands first, then fit smaller ones into the gaps. Leave the
// windmill, pond and first landing in known places for the initial tutorial.
function archipelago(){
  const list=[fixedIslands[0]],goal=11+Math.floor(hash(17,59)*6);
  for(let i=0;i<1200&&list.length<goal;i++){
    const r=i<90?10:i<300?7:5;
    const rx=r+Math.floor(hash(i,11)*6),rz=r+Math.floor(hash(i,13)*6);
    const x=rx+3+Math.floor(hash(i,23)*(N-2*rx-6));
    const z=rz+3+Math.floor(hash(i,41)*(N-2*rz-6));
    if(list.some(([a,b,w,h])=>Math.hypot((x-a)/(rx+w+4),(z-b)/(rz+h+4))<1))continue;
    const level=16+Math.floor(hash(i,67)*25),leaf=[LEAF,BLOOM,GOLD][Math.floor(hash(i,83)*3)];
    list.push([x,z,rx,rz,level,leaf]);
  }
  return list;
}
// Version 2 gives each island a habitat. Keep the unmodified version 1
// generator available: its saves contain terrain deltas rather than snapshots.
const habitats={
  meadow:{name:'風車の草原',color:'#8bd26b',focus:[WHEAT,SOY,FLINT],note:'風車の南に出発地点。池の岸で粘土を補給。'},
  cherry:{name:'桜林',color:'#fa9bae',focus:[TEA,BAMBOO,COCOON],animal:4,note:'桜の林と茶畑。野鳥に小麦を与えられる。'},
  dune:{name:'砂丘',color:'#f5ca71',focus:[BAUXITE,NATIVE,DUST_GOLD],animal:7,note:'砂の尾根にアルミニウムの原料が露出。馬が暮らす。'},
  marsh:{name:'湿原',color:'#47ccbf',focus:[MUD,RICE,RUBBER_TREE],animal:5,note:'池の縁に粘土と米。ゴムノキと亀を探せる。'},
  taiga:{name:'針葉樹林',color:'#4d9d76',focus:[HIVE,HEMP,POTATO],animal:6,note:'高い針葉樹の森。狼に魚を与えられる。'},
  ridge:{name:'鉱山高地',color:'#b0bdce',focus:[IRON_ORE,NICKEL_ORE,TITAN_ORE],animal:2,note:'斜面に金属の鉱脈。岩棚に羊がいる。'},
  crystal:{name:'星晶台地',color:'#ba98fb',focus:[ORE,METEOR,OBSIDIAN],animal:0,note:'青く光る星晶石の柱。星晶核に使う隕鉄を採れる。'}
};
const landIndex=new Int16Array(N*N);
let regions=[],habitatHomes=[];
function islandAt(x,z){
  return x<0||z<0||x>=N||z>=N?-1:landIndex[Math.floor(x)+Math.floor(z)*N];
}
function assignRegions(enhanced){
  landIndex.fill(-1);regions=[];habitatHomes=[];
  if(!enhanced)return;
  const kinds=Object.keys(habitats).slice(1);
  // Guarantee every ecological niche once before allowing repetitions.
  for(let i=kinds.length-1;i>0;i--){
    const j=Math.floor(hash(433,i)*(i+1));
    [kinds[i],kinds[j]]=[kinds[j],kinds[i]];
  }
  regions=islands.map((isle,i)=>i===0?'meadow':kinds[i-1]||kinds[Math.floor(hash(i,763)*kinds.length)]);
}
function regionSurface(kind,x,z,r,h,level){
  const n=noise(x/4,z/4);
  switch(kind){
    case 'dune':return Math.round(level+1+1.7*Math.sin(x*.55+z*.24+n*1.2)+n);
    case 'marsh':return level+(r<.46+(n-.5)*.41?-1:0);
    case 'ridge':return Math.round(h+Math.max(0,(1-r)*10)+n*3);
    case 'taiga':return Math.round(h+2.5*n);
    case 'crystal':return level+(r<.53?3:r<.8?1:0);
    default:return Math.round(h);
  }
}
function regionForest(i){
  const [cx,cz,rx,rz]=islands[i],kind=regions[i];
  const trees=Math.min(Math.max(1,Math.floor(rx*rz/21)),kind==='taiga'?11:kind==='cherry'?6:kind==='marsh'?3:0);
  const roots=[];
  for(let j=0;j<trees*5&&roots.length<trees;j++){
    const a=j*2.4+hash(i,103)*TAU,r=.29+hash(i,j,74)*.51;
    const x=cx+Math.round(rx*r*Math.cos(a)),z=cz+Math.round(rz*r*Math.sin(a));
    const y=surface(x,z);
    if((kind!=='marsh'&&Math.max(Math.abs(x-cx),Math.abs(z-cz))<=2)||islandAt(x,z)!==i||get(x,y-1,z)!==GRASS||get(x,y,z)!==AIR||roots.some(p=>Math.hypot(p[0]-x,p[1]-z)<4))continue;
    roots.push([x,z]);
    if(kind==='taiga')pine(x,z);else tree(x,z,kind==='cherry'?BLOOM:LEAF,4+j%3);
  }
  // Even the smallest densely forested islands need clear ground for
  // the regional crop, animal and player to stand on.
  if(kind==='taiga'||kind==='cherry'){
    for(let x=cx-2;x<=cx+2;x++)for(let z=cz-2;z<=cz+2;z++){
      if(islandAt(x,z)!==i)continue;
      let y=surface(x,z);
      while(y>0&&get(x,y-1,z)!==GRASS){
        if([LOG,LEAF,BLOOM].includes(get(x,y-1,z)))put(x,y-1,z,AIR);
        y--;
      }
    }
  }
  if(kind==='crystal'||kind==='ridge'||kind==='dune'){
    for(let j=0;j<5;j++){
      const x=cx+Math.round(Math.cos(j*2.4)*rx*.47),z=cz+Math.round(Math.sin(j*2.4)*rz*.47),y=surface(x,z);
      const high=2+Math.floor(hash(x,z,43)*5);
      if(kind==='crystal'){
        box(x,y,z,1,high,1,ORE);
        box(x+1,surface(x+1,z),z,1,Math.ceil(high*.5),1,OBSIDIAN);
      }else if(kind==='dune'){
        box(x,y,z,1,Math.ceil(high/2),1,ROCK);
        put(x,y+Math.ceil(high/2),z,SAND);
      }else box(x,y,z,1,high,1,ROCK);
    }
  }
}
// Place deposits on real exposed columns. Do not replace planted trees,
// the starting island, or the guaranteed tutorial caches.
function regionalResources(){
  if(!regions.length)return;
  const sites=regions.map(()=>[]);
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){
    const i=islandAt(x,z);if(i<1)continue;
    const y=surface(x,z);
    if(y<=0||y>=H-2||get(x,y,z)===WATER||![GRASS,ROCK,MOSS,SAND,OBSIDIAN].includes(get(x,y-1,z)))continue;
    sites[i].push({x,y,z,score:hash(x,z,793)});
  }
  for(let i=1;i<sites.length;i++){
    const type=regions[i],h=habitats[type],open=sites[i];
    open.sort((a,b)=>a.score-b.score);
    const home=open.pop();
    if(!home)continue;
    habitatHomes.push([home.x,home.y,home.z,h.animal]);
    const count=Math.min(Math.floor(open.length/h.focus.length),clamp(Math.floor(open.length/24),2,12));
    for(const id of h.focus){
      const pivot=open[0];if(!pivot)break;
      // Grow the deposit from its seed, with a broken edge.
      const rank=p=>Math.hypot(p.x-pivot.x,p.z-pivot.z)+p.score*3;
      open.sort((a,b)=>rank(a)-rank(b));
      for(const p of open.splice(0,count)){
        put(p.x,p.y-1,p.z,id);
        if(grassOrFlower(get(p.x,p.y,p.z)))put(p.x,p.y,p.z,AIR);
      }
      open.sort((a,b)=>b.score-a.score);
    }
  }
}
const pathX = z => z>71 ? 64+14*clamp((87-z)/19,0,1) : 76+2*clamp((71-z)/6,0,1);
const meadow = (x,z) => Math.hypot((x-64)/9,(z-88)/6);
const lake = (x,z) => Math.hypot((x-61)/12,(z-70)/8);
function terrain() {
  for(const [i,[cx,cz,rx,rz,level]] of islands.entries()) {
    const kind=regions[i];
    const main=cx===65&&cz===75;
    for(let x=cx-rx-4;x<=cx+rx+4;x++) for(let z=cz-rz-4;z<=cz+rz+4;z++) {
      if (!inside(x,0,z)) continue;
      const r=Math.hypot((x-cx)/rx,(z-cz)/rz);
      const edge=r+(noise(x/5,z/5)-.5)*.24+(hash(x,z)-.5)*.055;
      if(edge>1) continue;
      landIndex[x+z*N]=i;
      const hill = noise(x/12,z/12)*4+noise(x/5,z/5)*1.6-2;
      let h=level+hill+(1-r)*2;
      let water=false, beach=false, trail=false;
      if(main) {
        h += 5*Math.exp(-sq((x-48)/10)-sq((z-57)/10));
        h = mix(h,26,clamp(1.8-meadow(x,z),0,1));
        const d=lake(x,z)+(noise(x/4,z/4)-.5)*.19;
        h=mix(h,20.4+Math.min(2.6,d*d*2),clamp((1.55-d)*3,0,1));
        h=mix(h,24,clamp((13-Math.hypot(x-78,z-59))/5,0,1));
        const road=Math.abs(x-pathX(z));
        if(z>=64 && z<91 && road<5) {
          const grade = z>=77 ? 23+clamp(Math.floor((z-76)/3),0,3) : z>=70 ? 23 : 24;
          h=mix(h,grade,clamp((5-road)*.45,0,1));
          trail = road<1.5+hash(x,z)*.75;
        }
        h=Math.round(h);
        water=h<POND && d<1.16;
        beach=d<1.21 && h<=POND+1 && !trail;
      } else h=regionSurface(kind,x,z,r,h,level);
      const bottom=Math.max(1,Math.min(h-3,Math.floor(level-3-(1-edge)*Math.min(17,rx*1.15)-noise(x/3,z/3)*4)));
      for(let y=bottom;y<h;y++) {
        let t=y>=h-3 ? SOIL : hash(x,y,z)>.97 ? ORE : ROCK;
        if(y===h-1) t=beach ? SAND : trail ? (hash(z,x)>.28 ? SAND : SOIL) : GRASS;
        if(y===h-1){
          if(kind==='dune')t=SAND;
          if(kind==='ridge')t=hash(x,z,134)<.2?MOSS:ROCK;
          if(kind==='crystal')t=hash(x,z,512)<.3?OBSIDIAN:ROCK;
          if(kind==='marsh'&&h<level)t=MUD;
        }
        if(y<h-2 && y===bottom && hash(x,z)>.68) t=MOSS;
        put(x,y,z,t);
      }
      if(kind==='marsh'&&h<level)put(x,h,z,WATER);
      if(water) for(let y=h;y<POND;y++) put(x,y,z,WATER);
    }
  }
}
function tree(x,z,type,h=5) {
  const y=surface(x,z);
  if(!y || get(x,y,z)===WATER) return;
  box(x,y,z,1,h,1,LOG);
  const breadth=type===BLOOM?1.17:1;
  for (const [ox,oy,oz,size] of [[0,1,0,2.55],[-2,-.35,.4,2.1],[1.8,0,-1,2.25],[1,-.5,1.8,1.95],[-1,.1,-1.8,1.85]]) {
    const a=x+Math.round(ox), b=z+Math.round(oz);
    if(ox) put(x+Math.sign(ox),y+h-2,z+Math.trunc(oz*.6),LOG);
    for(let dx=-3;dx<=3;dx++) for(let dz=-3;dz<=3;dz++) for(let dy=-2;dy<=2;dy++) {
      if(Math.hypot(dx/breadth,dy*1.36,dz/breadth) < size+(hash(a+dx,b+dz,dy)-.45)*.95)
        put(a+dx,y+h+Math.round(oy)+dy,b+dz,type);
    }
  }
}
function pine(x,z) {
  const y=surface(x,z), h=6+Math.floor(hash(x,z)*4);
  box(x,y,z,1,h,1,LOG);
  for(let i=2;i<=h;i++){
    const r=Math.floor((h-i)*.3+(i%2)*.85);
    for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++)
      if(Math.abs(a)+Math.abs(b)<=r+1) put(x+a,y+i,z+b,LEAF);
  }
}
function forest() {
  for(let i=1;i<islands.length;i++){
    if(regions[i]){regionForest(i);continue;}
    const [x,z,rx,rz,,type]=islands[i];
    if(rx<7) {tree(x,z,type,4);continue;}
    for(let i=0;i<7;i++){
      const a=x+Math.round(Math.cos(i*2.4)*rx*.69),b=z+Math.round(Math.sin(i*2.4)*rz*.68);
      if(i%3===0) pine(a,b);
      else tree(a,b,i%3===2?type:LEAF,4+i%3);
    }
    const y=surface(x,z);
    box(x-1,y,z,3,1,1,ORE);
    box(x,y+1,z,1,2,1,ORE);
    if(type===BLOOM || x===123) {
      let end=z;
      while(surface(x,end)>0 && end<N) end++;
      for(let j=-1;j<=1;j++) {
        const h=surface(x+j,end-1);
        if(h>0) box(x+j,0,end,1,h,1,WATER);
      }
    }
  }
  for(const args of [
    [55,84,BLOOM,6],[52,71,BLOOM,5],[46,68,LEAF],[48,82,LEAF],[46,61,GOLD],
    [82,74,BLOOM,5],[75,85,LEAF,6],[86,68,LEAF],[59,56,LEAF],[64,59,GOLD,4],
    [85,56,LEAF],[80,49,BLOOM],[69,49,LEAF],[39,72,GOLD],[41,81,BLOOM],
    [61,97,GOLD],[47,93,LEAF],[72,97,BLOOM],[87,83,GOLD],[86,90,LEAF]
  ]) tree(...args);
  for(const pos of [[40,64],[44,56],[49,53],[52,55],[55,55],[60,49],[66,53],[91,72],[90,65],[85,79],[70,101],[49,88],[52,95],[37,78]]) pine(...pos);
}
function windmill() {
  const {x,y,z}=mill;
  // Enter through the open arch on the south side.
  box(x-3,y-1,z-3,7,1,7,WOOD);
  for(let j=0;j<10;j++){
    const r=j<5 ? 3 : 2;
    for(let i=-r;i<=r;i++) for(let k=-r;k<=r;k++){
      if(Math.max(Math.abs(i),Math.abs(k))!==r) continue;
      if(k===3 && j<3 && Math.abs(i)<=(j===2?0:1)) continue;
      let t=j<2 ? BRICK : WHITE;
      if(j===4 || j===9 || Math.min(Math.abs(i),Math.abs(k))===r) t=DARK;
      else if([2,3,6,7].includes(j) && (k!==3 || j>4) && (i===0 || k===0)) t=PANE;
      put(x+i,y+j,z+k,t);
    }
  }
  for(let j=0;j<4;j++){
    const r=3-j;
    for(let i=-r;i<=r;i++) for(let k=-r;k<=r;k++)
      if(Math.max(Math.abs(i),Math.abs(k))===r) put(x+i,y+10+j,z+k,TILE);
  }
  box(x-4,y+4,z-4,9,1,9,TILE);
  box(x-2,y+4,z-2,5,1,5,WOOD);
  box(x,y+8,z+3,1,1,2,DARK);
  box(x,y+14,z,1,3,1,DARK);
  box(x+1,y+15,z,3,1,1,TILE);
  box(x+1,y+16,z,2,1,1,TILE);
  box(x-2,y,z-2,1,1,5,WOOD);
  box(x+1,y,z-2,2,1,1,BRICK);
  put(x-2,y+1,z-2,ORE);
  for(const dx of [-2,2]) put(x+dx,y+1,z+4,BLOOM);
}
function cavern() {
  // A tunnel open on two sides beneath the western ridge.
  for(let z=48;z<=78;z++) {
    const x=Math.round(46+2*Math.cos(z*.27)), y=22+Math.floor(Math.abs(z-60)/5);
    for(let i=-2;i<=2;i++){
      const hi= z>72 || z<51 ? 35 : y+4-(Math.abs(i)===2?1:0);
      if(get(x+i,y-2,z)) {
        box(x+i,y,z,1,hi-y,1,AIR);
        put(x+i,y-1,z,hash(x+i,z)>.7?MOSS:ROCK);
        if(hash(x+i,z)>.9) put(x+i,y-1,z,ORE);
      }
    }
  }
  for(const [x,z] of [[61,83],[68,81],[70,67],[59,93],[83,68],[48,77],[67,94],[57,61],[87,76],[51,89]]) {
    const y=surface(x,z);
    if(!y || y>=30) continue;
    put(x,y,z,ORE);
    put(x,y-1,z,ROCK);
    put(x-1,surface(x-1,z),z,MOSS);
    put(x,surface(x,z-1),z-1,ROCK);
    if(hash(x,z)>.45) put(x,y+1,z,ORE);
  }
}
function flowers() {
  for(let z=0;z<N;z++) for(let x=0;x<N;x++){
    const y=surface(x,z);
    if(get(x,y-1,z)!==GRASS || get(x,y,z)!==AIR) continue;
    const n=hash(x,z,79);
    if(n<.46) put(x,y,z,n<.25?HERB:n<.33?DAISY:n<.39?POPPY:BELL);
  }
}
// Replace only existing rock, preserving the old surface, caves and save indices.
function oreVeins(){
  for(let z=0;z<N;z++)for(let x=0;x<N;x++)for(let y=1;y<42;y++){
    if(get(x,y,z)!==ROCK)continue;
    const n=hash(x>>1,z>>1,(y>>1)+461);
    if(n<.15)put(x,y,z,n<.065?IRON_ORE:n<.118?COPPER_ORE:AZURE);
  }
  // Exposed seams on the floor of the western tunnel.
  for(const [z,id] of [[73,IRON_ORE],[69,COPPER_ORE],[65,AZURE]]){
    const x=Math.round(46+2*Math.cos(z*.27)),y=21+Math.floor(Math.abs(z-60)/5);
    for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){
      const t=get(x+i,y-j,z);
      if(t===ROCK||t===MOSS||t===SOIL||t>=IRON_ORE)put(x+i,y-j,z,id);
    }
  }
}
// Cache the choice of exposed cells. Keep their height and all original landmarks.
// A surface cache gives a first route to every material, independent of hunting.
let veins=null;
function scatterResources(){
  if(!veins){
    veins=[];
    const keep=new Set(['64,88','65,86','67,93','71,96','71,86','59,85','64,87','61,83','61,93','66,94','47,78','59,92','48,65']);
    const open=[];
    for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
      const y=surface(x,z)-1;
      if(regions.length&&islandAt(x,z)!==0)continue;
      if(![GRASS,SAND].includes(get(x,y,z))||get(x,y+1,z)!==AIR||keep.has(x+','+z))continue;
      if(Math.hypot(x-78,z-59)<9||Math.hypot(x-64,z-88)<5)continue;
      open.push([x,y,z]);
    }
    const origins=[[59,82],[68,82],[57,87],[57,91],[70,87],[70,93],[54,90],[50,90],[58,77],[67,77],[50,75],[49,78],
      [51,82],[69,74],[49,69],[83,79],[54,75],[65,96],[60,98],[75,86],[51,93],[72,98],[53,85],[54,95],[76,92],[60,78]];
    // Preserve all previous source coordinates. Distribute the new plants around the island.
    for(let i=0;i<14;i++)origins[35+i]=[[58,76],[74,89],[57,94],[72,90],[67,97],[61,80],[76,74],[53,82],[76,85],[69,98],[45,90],[73,95],[84,79],[55,97]][i];
    const used=new Set();
    for(let i=0;i<resourceIds.length;i++){
      const id=resourceIds[i],[cx,cz]=origins[i]||[48+i-26,62];
      const score=([x,y,z])=>Math.hypot(x-cx,z-cz)+(Math.abs(y-25)*.3);
      const ranked=open.filter(p=>!used.has(p)).sort((a,b)=>score(a)-score(b));
      const [x,y,z]=ranked[0];
      sources[id]=[(z<79?'池・洞窟側':z>92?'南の草原':x<64?'西の草原':'東の草原'),x,y,z];
      for(const p of ranked.slice(0,4)){used.add(p);veins.push([...p,id]);}
    }
    for(const p of open)if(!used.has(p)&&hash(p[0],p[2],73)<.12)
      veins.push([...p,resourceIds[Math.floor(hash(p[0],p[2],872)*resourceIds.length)]]);
  }
  for(const cell of veins)put(...cell);
  // Additional ore underground, without changing the exposed cave or its seams.
  for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++)for(let y=4;y<19;y++){
    if(get(x,y,z)!==ROCK||hash(x,z,y+451)>.043)continue;
    const ores=[FLINT,PYRITE,NATIVE,TIN_ORE,OBSIDIAN,DUST_GOLD,SILVER_ORE,IRON_SAND,ZINC_ORE,LEAD_ORE,NICKEL_ORE,CHROME_ORE,BAUXITE,TITAN_ORE,CINNABAR];
    put(x,y,z,ores[Math.floor(hash(x,z,y+762)*ores.length)]);
  }
}
let terrainKey='';
// A low cluster to the north of launch and four higher outcrops. Their
// interiors and silhouettes vary with the same terrain seed as the islands.
const asteroids=[
  {name:'青灯岩',pos:[55,86,65],r:[5,4,6],ore:ORE},
  {name:'紫鉄岩',pos:[96,96,76],r:[7,5,6],ore:METEOR},
  {name:'銀の冠',pos:[43,103,108],r:[7,5,5],ore:SILVER_ORE},
  {name:'黒い双子',pos:[102,118,38],r:[9,6,5],ore:OBSIDIAN},
  {name:'天頂岩',pos:[31,128,39],r:[6,4,8],ore:AZURE}
];
function buildOrbit(){
  function rock([x,y,z],[rx,ry,rz],ore){
    for(let i=-rx;i<=rx;i++)for(let j=-ry;j<=ry;j++)for(let k=-rz;k<=rz;k++){
      const a=x+i,b=y+j,c=z+k;
      const d=sq((i-.22*j)/rx)+sq(j/ry)+sq((k+.17*i)/rz);
      if(d>.73+.38*noise(a*.36+b*.19,c*.36)+.16*hash(a,c,b))continue;
      const t=hash(a+31,c-49,b);
      put(a,b,c,t<.14?ore:t<.19?METEOR:t<.33?OBSIDIAN:ROCK);
    }
    put(x,y,z,ore);
  }
  for(const {pos,r,ore} of asteroids){
    rock(pos,r,ore);
    for(let i=0;i<4;i++){
      const [x,y,z]=pos;
      const a=TAU*(i+.6*hash(x+i,z))/4;
      rock([x+Math.round(11*Math.cos(a)),y+Math.floor(hash(x,z,i)*6),z+Math.round(10*Math.sin(a))],
        i===0?[2,2,2]:[1,1,1],ore);
    }
  }
}
// Ocean, dry switchbacks and connected caverns share the editable block array.
// Fill contiguous columns, then cut passages. No flood fill touches the islands.
const mineLights=[];
const underseaOre=[
  [PYRITE,IRON_ORE,COPPER_ORE,TIN_ORE,FLINT],
  [IRON_ORE,COPPER_ORE,ZINC_ORE,SILVER_ORE,NICKEL_ORE],
  [SILVER_ORE,TITAN_ORE,CHROME_ORE,AZURE,ORE,OBSIDIAN]
];
function buildOcean(){
  mineLights.length=0;
  const salt=(x,z,k)=>hash(x,z,3001+k);
  const lamp=(x,y,z,id)=>{
    put(x,y,z,id);
    mineLights.push([x+.5,y+.5,z+.5]);
  };
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){
    const start=index(x,BOTTOM,z);
    const shelf=noise(x/26,z/26),ridge=noise(x/7,z/7);
    const trench=1-clamp(Math.abs(x-99-15*Math.sin(z*.067))/10,0,1);
    const shoal=Math.max(Math.abs(x-67)-9,Math.abs(z-119)-13,0);
    const h=-Math.round(Math.min(4+15*shelf+5*ridge+11*trench,1+shoal*(.8+ridge)));
    const cut=start+h-BOTTOM;
    blocks.fill(ROCK,start,cut);
    blocks.fill(WATER,cut,start+depth);
    const r=salt(x,z,0);
    if(h===-1){
      put(x,h,z,r<.12?MOSS:SAND);
    }else{
      put(x,h,z,r<.028?SHELL:r<.06?IRON_SAND:ridge<.38?MUD:shelf<.56?SAND:ROCK);
      if(h<-4&&r>.946){
        const n=1+Math.floor(salt(x,z,1)*3);
        for(let t=1;t<=n;t++)put(x,h+t,z,t===n&&r>.984?ORE:MOSS);
      }
    }
  }
  // Small, branching veins at distinct depths. Never replace water or the floor.
  for(let i=0;i<6300;i++){
    let x=Math.floor(salt(i,1,2)*N),z=Math.floor(salt(i,2,2)*N),y=-5-Math.floor(121*salt(i,3,2));
    const pool=underseaOre[y>-42?0:y>-85?1:2];
    const ore=pool[Math.floor(salt(i,4,2)*pool.length)];
    for(let t=0;t<8;t++){
      if(y>BOTTOM&&get(x,y,z)===ROCK)put(x,y,z,ore);
      const d=Math.floor(salt(i,t,3)*6);
      if(d<2)x+=d?1:-1;else if(d<4)z+=d===2?1:-1;else y+=d===4?1:-1;
    }
  }
  // Air pockets, and a flooded grotto connected to the deep trench.
  function hollow(x,y,z,rx,ry,rz,fill=AIR){
    for(let i=-rx;i<=rx;i++)for(let k=-rz;k<=rz;k++){
      const f=1-sq(i/rx)-sq(k/rz);
      if(f<0)continue;
      const span=Math.round(ry*Math.sqrt(f)*(.88+.22*salt(x+i,z+k,y)));
      for(let h=Math.max(BOTTOM+1,y-span);h<=Math.min(-1,y+span);h++)put(x+i,h,z+k,fill);
    }
  }
  for(let j=0;j<4;j++){
    const z=22+j*21,x=Math.round(99+15*Math.sin(z*.067));
    hollow(x,-32,z,10,8,9,WATER);
    hollow(x,-21,z,4,14,4,WATER);
  }
  // Each crosscut joins a walkable gallery to another two halls. Keep the
  // corridor floor intact even where elevations and natural roofs vary.
  for(let n=2;n<=9;n++){
    const y=-14*n, z=n%2?127:111;
    for(const dir of [-1,1]){
      const x=67+dir*(26+Math.floor(6*salt(n,dir,5)));
      const wet=n===3||n===6;
      const floors=[];
      let prev=x;
      for(let j=0;j<3;j++){
        const cx=x+Math.floor(20*salt(n+j*50,dir,6))-10,cz=z-j*37;
        const rx=10+Math.floor(salt(n+j*50,dir,7)*6),rz=10+Math.floor(salt(n+j*50,dir,8)*6);
        const high=5+Math.floor(salt(n+j*50,dir,9)*6);
        for(let a=-rx;a<=rx;a++)for(let b=-rz;b<=rz;b++){
          const f=1-sq(a/rx)-sq(b/rz),u=cx+a,v=cz+b;
          if(f<.045)continue;
          const cap=1+Math.floor(high*Math.sqrt(f)*(.7+.3*noise(u/3,v/3)));
          const lake=wet&&a>2&&b>1&&f>.35;
          for(let h=0;h<cap;h++)put(u,y+h,v,AIR);
          if(lake){put(u,y-1,v,WATER);put(u,y-2,v,WATER);}
          else if(n<9)put(u,y-1,v,n===2&&noise(u/5,v/5)<.55?MOSS:n===8?OBSIDIAN:ROCK);
          if(Math.abs(a)<3||Math.abs(b)<3||lake||cap<3)continue;
          const q=salt(u,v,n);
          if(q<.05){
            const tip=n>6?ORE:n>3?AZURE:MOSS;
            const height=1+Math.floor(q*60);
            for(let t=0;t<height;t++)put(u,y+t,v,t===height-1?tip:n>6?OBSIDIAN:ROCK);
          }else if(q>.94){
            for(let t=1;t<=Math.floor((q-.94)*45);t++)put(u,y+cap-t,v,ROCK);
          }
        }
        if(j)for(let a=0;a<=37;a++){
          const mid=Math.round(mix(prev,cx,a/37)+Math.sin(Math.PI*a/37)*6*dir);
          floors.push([mid,cz+37-a]);
        }
        prev=cx;
        if(!j)for(let u=67;u!==cx;u+=dir)floors.push([u,z]);
        // A raised deposit in the side of each hall, visible from the gallery.
        const ore=[COPPER_ORE,IRON_ORE,TIN_ORE,NICKEL_ORE,SILVER_ORE,CHROME_ORE,TITAN_ORE,ORE][n-2];
        for(let a=-2;a<=2;a++)for(let b=0;b<=2-Math.abs(a);b++)put(cx+dir*6,y+b,cz+a,ore);
        lamp(cx+dir*6,y+3,cz,n>5?GLOWSTONE:LANTERN);
      }
      for(const [a,b] of floors){
        box(a-1,y,b-1,3,4,3,AIR);
        if(n<9)box(a-1,y-1,b-1,3,1,3,ROCK);
      }
    }
  }
  // One safe, continuous route independent of the seed. Both flights have
  // three blocks of width, seven blocks of headroom and level turning bays.
  for(let n=0;n<=9;n++){
    const y=-14*n,z=n%2?127:111;
    if(n)box(62,y,z-1,12,6,3,AIR);
    if(n<9)box(62,y-1,z-1,12,1,3,ROAD);
    if(!n){
      for(const x of [62,68])for(let a=107;a<=111;a++)put(x,-1,a,a%2?GLOWSTONE:BRICK);
      box(64,-1,106,3,1,5,ROAD);
    }
    if(n)for(const x of [63,71]){
      const u=z+(n%2?2:-2);
      lamp(x,y+2,u,n===9?GLOWSTONE:BLUE_LAMP);
    }
    if(n===9)break;
    const x=n%2?68:64;
    for(let i=1;i<=14;i++){
      const h=y-i,b=n%2?126-i:112+i;
      box(x,h,b,3,Math.min(-h,7),1,AIR);
      if(h>BOTTOM+1)box(x,h-1,b,3,1,1,i%4?BRICK:ROAD);
      if(i%4===1)lamp(x+(n%2?3:-1),Math.min(-1,h+1),b,LANTERN);
    }
  }
}

// Reservoirs are a subsurface layer. Survey once, before loading player edits.
// Leave the terrain and the random sequence of existing saves intact.
const oilFields=new Map(),oilGround=id=>[GRASS,SOIL,SAND,ROCK,MOSS].includes(id);
const fieldKey=(x,z)=>outer(x,z)?1000+Math.floor(z/16)*(farWidth/16)+Math.floor(x/16):Math.floor(z/16)*9+Math.floor(x/16);
function surveyFields(){
  oilFields.clear();
  for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
    if(x%16<2||x%16>13||z%16<2||z%16>13)continue;
    const key=fieldKey(x,z),score=(!terrainSalt&&x===66&&z===86)?2:hash(x,z,491);
    if(score<=(oilFields.get(key)?.score??-1))continue;
    const y=surface(x,z);
    if(!y||!oilGround(get(x,y-1,z))||get(x,y,z)!==AIR)continue;
    const capacity=64+16*Math.floor(hash(x,z,492)*5);
    oilFields.set(key,{key,x,y,z,score,capacity,left:capacity});
  }
}
function generate(world=null) {
  if(world!==null&&!validWorld(world))throw Error('このワールドの生成方式には対応していません');
  planet=null;
  const extended=world?.version>=15;
  farWidth=extended?10240:8192;enableCivilizations(extended);
  const key=world?world.version+':'+world.seed:'fixed';
  if(key!==terrainKey){veins=null;terrainKey=key;}
  // Use a non-zero generation salt even for seed zero. The original hash
  // remains unchanged outside generation (icons, animals, and gameplay).
  terrainSalt=world?(Math.imul(world.seed,0x9e3779b1)^0x517cc1b7)||0x28372a53:0;
  try{
    islands=world?archipelago():fixedIslands;
    assignRegions(world?.version>=2);
    buildTerrain();
    regionalResources();
    buildOrbit();
    buildOcean();surveyFields();
    if(world?.version>=3){
      const create=typeof makeGeology==='function'?makeGeology:require('./geology.js');
      const ids={civilizations,nature,ROCK,WATER,AIR,SAND,SOIL,GRASS,BOTTOM,H,age,LOG,LEAF,GOLD,BLOOM,COPPER_ORE,IRON_ORE,GOLD_ORE,
        WOOD,BRICK,TILE,WHITE,PANE,ORE,LIGHT,MOSS,DARK,CYAN,AZURE,MARBLE,STAINED,SAKURA,BOOKS,CHEST,BLUE_LAMP,
        LANTERN,ROAD,CLAY,CELADON,STARRY,PIT_COAL,BONE,HIVE,EGG,FEATHER,ROPE,COMPASS,SILK,HONEY,FLINT};
      const build=world.version>=13?(typeof planExploration==='function'?planExploration:require('./locations.js')):null;
      const woods=world.version>=14?(typeof createBiomes==='function'?createBiomes:require('./biomes.js')):null;
      planet=create(world.seed,world.version,ids,terrainOptions(world),build,woods);
      for(const {x,z,capacity} of planet.wells){
        const key=fieldKey(x,z),y=planet.profile(x,z).h+1;
        oilFields.set(key,{key,x,y,z,capacity,left:capacity});
      }
    }
  }finally{terrainSalt=0;}
}
function buildTerrain(){
  blocks.fill(0);
  terrain(); cavern(); forest(); windmill(); flowers(); oreVeins();
  box(63,25,88,3,1,2,GRASS);
  box(64,26,88,1,3,1,AIR);
  scatterResources();
}
if(typeof module!=='undefined') module.exports={village,civilizations,fieldAmmo,ammoIds,gunAmmoIds,shellAmmoIds,rangedSets,rangedItems,catchFibres,catchSets,catchTools,apparelSets,gearSets,toolHeads,toolSets,standardTools,nature,aquaticMeals,catchIds,fauna,get planet(){return planet;},wildSources,processes,oilFields,index,cellAt,geologicalY,BOTTOM,SEA_SURFACE,ROCK_Y,mineMouth,oceanBase,asteroids,SPACE_Y,BAND,islandAt,habitats,get regions(){return regions},get habitatHomes(){return habitatHomes},validWorld,newestWorld,get islands(){return islands},steelPress,processing,equipment,wearSlots,gearDescription,plant,dishes,dishEffects,generate,get,put,surface,inside,spawn,materials,blocks,recipes,itemGroups,itemIds,itemHelp,forms,age,arrows,requires,hearths,resourceIds,sources,solid,isTool,isPart,isArrow,N,H};
