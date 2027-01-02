/* 採集、合成和可以擺放的物品。想調整配方或採集量，改這裡就好。 */
const CRAFT = (() => {
'use strict';
const { sprite, R, blob, ball, line, planks, foliage, BARK, PLANK, GREEN } = ART.tools, INK = '#2a1a1f', MIN = 60e3;
const ROCK = ['#4f4b5e', '#77717f', '#a29ca3', '#cfcac8'], SAND = ['#b98b4a', '#dcb468', '#f3d58e', '#fff0bd'], STEEL = ['#3f5268', '#6a8199', '#9fb6c8', '#e2eef5'];

/* ---------- 可以採的資源：secs 要花幾秒, hand 空手採到幾個, tool 有工具時採到幾個, back 多久長回來 ---------- */
const RES = {
  wood:  { name: L('木頭'), from: L('樹木、仙人掌、樹樁、漂流木和草叢'), hand: 2, tool: 5, with: 'axe', secs: 3, back: 60 * MIN },
  stone: { name: L('石頭'), from: L('灰色的石頭'), hand: 2, tool: 5, with: 'pick', secs: 5, back: 60 * MIN },
  sand:  { name: L('沙'), from: L('海灘上的沙堆'), hand: 2, tool: 5, with: 'shovel', secs: .5, back: 20 * MIN },
  metal: { name: L('金屬'), from: L('有亮點的礦石，要先做十字鎬'), hand: 0, tool: 3, with: 'pick', secs: 5, back: 90 * MIN },
  icecrystal: { name: L('冰晶'), from: L('雪地高原上的冰晶'), hand: 1, tool: 3, with: 'pick', secs: 5, back: 90 * MIN },
  sapphire: { name: L('藍寶石'), from: L('沙漠裡的藍寶石礦，數量稀少，要先做十字鎬'), hand: 0, tool: 1, with: 'pick', secs: 8, back: 12 * 60 * MIN },
};
/* 比較好的工具，只能在店裡買。at 哪間店（light 燈塔、stone 石爺爺），base 代替哪一種基本工具，speed 採集快幾倍，more 每次多拿幾個 */
const better = (base, name, from, more) => ({ name, base, ...more, note: L`採集速度是${from}的 ${more.speed} 倍，可以用的次數是 ${more.uses / 40} 倍` + (more.more ? L`，每次多拿 ${more.more} 個` : '') });
const IRON = { at: 'light', shop: 2000, cost: { metal: 12 }, odd: ['silver'], uses: 80, speed: 1.8 }, ALLOY = { at: 'stone', shop: 6000, cost: { metal: 20, sapphire: 1 }, odd: ['ice', 'gold'], uses: 80, speed: 2.5, more: 1 };
/* ---------- 配方。uses 工具可以用幾次，用完就壞掉。odd 要交出的突變作物（garden.js 的 TRAITS）。max 每人最多幾個。place 是可以擺在島上的東西：w 寬幾格, flat 可以踩過去, light 晚上會亮 ---------- */
const RECIPES = {
  tool: { label: L('工具'), items: {
    axe:    { name: L('石斧'), cost: { wood: 10, stone: 6 }, uses: 40, note: L('砍樹一次拿 5 個木頭') },
    pick:   { name: L('十字鎬'), cost: { wood: 10, stone: 12 }, uses: 40, note: L('敲石頭一次拿 5 個，還能採金屬') },
    shovel: { name: L('鏟子'), cost: { wood: 8, stone: 4 }, uses: 40, note: L('挖沙一次拿 5 個') },
    rod:    { name: L('釣竿'), cost: { wood: 10, rope: 2 }, uses: 30, note: L('點河、湖或海就能釣魚') },
    rod2:   { name: L('高級釣竿'), cost: { wood: 20, rope: 4, ingot: 2 }, uses: 60, note: L('可以用的次數是釣竿的 2 倍') },
    rod3:   { name: L('超級釣竿'), cost: { plank: 8, rope: 6, ingot: 6, icecrystal: 4, sapphire: 1 }, odd: ['gold'], uses: 120, rare: 3, note: L('可以用的次數是釣竿的 4 倍，釣到稀有魚的機率變 3 倍') },
    ironpick: better('pick', L('鐵鎬'), L('十字鎬'), IRON), ironaxe: better('axe', L('鐵斧'), L('石斧'), IRON), ironshovel: better('shovel', L('鐵鏟'), L('鏟子'), IRON),
    alloypick: better('pick', L('合金鎬'), L('十字鎬'), { ...ALLOY, shop: 60000, cost: { ingot: 10, sapphire: 4 }, uses: 120 }), alloyaxe: better('axe', L('合金斧'), L('石斧'), ALLOY), alloyshovel: better('shovel', L('合金鏟'), L('鏟子'), ALLOY),
  } },
  part: { label: L('加工材料'), items: {
    plank: { name: L('木板'), cost: { wood: 6 } }, glass: { name: L('玻璃'), cost: { sand: 6, wood: 2 } }, ingot: { name: L('金屬錠'), cost: { metal: 4, wood: 2 } },
    rope: { name: L('繩子'), cost: { wool: 2 }, note: L('做釣竿一定要有') },
  } },
  charm: { label: L('花盆和突變道具'), items: { // 突變道具只影響周圍 1 格（charm: true），蜜蜂箱是 3 格，效果在 garden.js 的 FACTORS。coins 是製作時另外要付的島幣
    pot:       { name: L('培育花盆'), cost: { sand: 12, stone: 8, wood: 6 }, max: 20, note: L('可以種 1 株作物，草地、沙灘、沙漠和雪地都能放。也能把田裡的作物挖進來，帶到別的地形') },
    twinpot:   { name: L('配種盆栽'), cost: {}, w: 2, max: 5, shop: 30000, note: L('可以種 2 株。兩株是一樣的突變作物時，突變種子機率 3 倍。每人最多 5 組') },
    smelter:   { name: L('肥料熔煉爐'), cost: { ingot: 5, sapphire: 2, sunflower: 1 }, odd: Array(5).fill('fire'), w: 2, max: 1, shop: 30000, light: 1.8, safe: true, note: L('可以用中型魚做高級肥料。只有自己能用，每人限 1 座') },
    sprinkler: { name: L('灑水器'), cost: { ingot: 2, glass: 1 }, water: 2, note: L('周圍 2 格碰到的農田和盆栽，會自動澆水，整塊田的土都一直是濕的。每人限 1 個'), max: 1 },
    prism:     { name: L('彩虹稜鏡'), coins: 20000, cost: { glass: 12, ingot: 6, nautilus: 2, oarfish: 1, glowshroom: 1, icecrystal: 6, sapphire: 3 }, charm: true, note: L('周圍 1 格的作物容易變成彩虹，也容易變色') },
    icebox:    { name: L('冰晶座'), coins: 4000, cost: { stone: 40, glass: 8, squid: 3, kingcrab: 1, watermelon: 1, icecrystal: 10 }, charm: true, note: L('周圍 1 格的作物容易變成寒冰') },
    brazier:   { name: L('小火盆'), coins: 4000, cost: { stone: 40, ingot: 4, lionfish: 2, sunfish: 1, goldcactus: 1 }, charm: true, light: 1.5, note: L('周圍 1 格的作物容易變成烈焰') },
    pinwheel:  { name: L('造型風車'), coins: 2000, cost: { plank: 10, rope: 3, puffer: 2, marlin: 1, bamboo: 1 }, charm: true, note: L('周圍 1 格的作物容易變形、變大或變小') },
    moonmirror: { name: L('月光鏡'), coins: 8000, cost: { ingot: 10, glass: 5, eleceel: 2, bluefin: 1, mushroom: 1, sapphire: 2 }, charm: true, note: L('周圍 1 格的作物容易變成銀或金') },
    starlamp:  { name: L('星光燈'), coins: 20000, cost: { glass: 10, ingot: 8, angler: 3, giantsquid: 1, sunflower: 3, sapphire: 4 }, charm: true, light: 2.2, note: L('周圍 1 格的作物可能變成聖光') },
    boltrod:   { name: L('避雷針'), coins: 6000, cost: { ingot: 10, rope: 4, eleceel: 3, sturgeon: 1, bamboo: 2, sapphire: 1 }, charm: true, note: L('打雷時，雷會打中周圍 1 格的作物，變成轟雷') },
    hive:      { name: L('蜜蜂箱'), coins: 10000, cost: { plank: 14, rope: 4, redrose: 3, kiwifruit: 3 }, charm: 3, note: L('周圍 3 格的作物，配種成功的機率變成 4 倍') },
  } },
  place: { label: L('擺設'), items: {
    stall:    { name: L('攤位'), cost: { plank: 6, rope: 2, ingot: 1 }, w: 3, note: L('擺在島上賣自己的東西，家人會來買。每人限 1 攤'), max: 1 },
    path:     { name: L('石板'), cost: { stone: 2 }, flat: true },
    sign:     { name: L('告示牌'), cost: { wood: 8 }, note: L('插在地上，可以寫 20 個字') },
    fence:    { name: L('木柵欄'), cost: { wood: 4 } },
    wall:     { name: L('石牆'), cost: { stone: 10 }, note: L('一格一格排在一起，會連成一整面牆') },
    rosebed:  { name: L('玫瑰花圃'), cost: { stone: 8, sand: 8, wood: 4 }, w: 2 },
    tulipbed: { name: L('鬱金香花圃'), cost: { stone: 8, sand: 8, wood: 4 }, w: 2 },
    lavenderbed: { name: L('薰衣草花圃'), cost: { stone: 8, sand: 8, wood: 4 }, w: 2 },
    planter:  { name: L('裝飾花盆'), cost: { wood: 6, sand: 4 } },
    sandcastle: { name: L('沙堡'), cost: { sand: 16 } },
    bench:    { name: L('長椅'), cost: { plank: 3 }, w: 2, seat: true },
    chair:    { name: L('木椅'), cost: { plank: 2 }, seat: true },
    campfire: { name: L('營火'), cost: { wood: 12, stone: 8 }, light: 3.2, note: L('可以做料理、調配肥料。放在田旁邊，作物可能變成烈焰') },
    lantern:  { name: L('玻璃燈'), cost: { glass: 1, ingot: 1 }, light: 2.8 },
    well:     { name: L('水井'), cost: { stone: 24, plank: 3 }, w: 2 },
    chime:    { name: L('金屬風鈴架'), cost: { ingot: 2, plank: 1, icecrystal: 2 } },
    romestand: { name: L('羅馬柱展示台'), cost: { stone: 30, sand: 10 }, stand: true, note: L('可以放 1 顆作物或小型魚缸，走近會顯示名字和是誰種的') },
    totemstand: { name: L('圖騰柱展示台'), cost: { wood: 40, plank: 3 }, stand: true, note: L('可以放 1 顆作物或小型魚缸，走近會顯示名字和是誰種的') },
    eaststand: { name: L('東洋風展示台'), cost: { plank: 7, wool: 2 }, stand: true, note: L('可以放 1 顆作物或小型魚缸，走近會顯示名字和是誰種的') },
    statue:   { name: L('石像'), cost: { stone: 40, ingot: 1 } },
  } },
  garden: { label: L('庭園擺設'), items: { // open：可以走過去的格子；seats：可以坐的格子；n：做一次有幾塊。白色的要冰晶，有鐵的要藍寶石
    // 魚缸：可以擺在島上，也可以擺在家裡。at 是在哪裡買，中型和大型還沒有開始賣（later）
    tankS:    { name: ROOM.ITEMS.tankS.name, tank: true, at: 'sea', shop: 10000, max: 8, cost: { glass: 20, ingot: 10, icecrystal: 10, sapphire: 3 }, odd: ['fire', 'fire'], note: L('可以養小型魚，還有小龍蝦、蝦子和梭子蟹，最多 9 隻') },
    tankM:    { name: ROOM.ITEMS.tankM.name, tank: true, at: 'stone', later: true, shop: 100000, max: 2, w: 2, cost: { glass: 60, ingot: 30, icecrystal: 30, sapphire: 8 }, odd: ['bolt', 'bolt', 'fire', 'fire', 'fire', 'fire', 'holy'], note: L('可以養石斑魚和黃金鯉以下的魚，最多 12 隻') },
    tankL:    { name: ROOM.ITEMS.tankL.name, tank: true, at: 'stone', later: true, shop: 500000, max: 1, w: 5, cost: { glass: 150, ingot: 80, icecrystal: 60, sapphire: 15 }, odd: [...Array(4).fill('bolt'), ...Array(8).fill('fire'), 'holy', 'holy', 'rainbow'], note: L('什麼魚都能養，最多 20 隻，20 公斤以上的大型魚最多 5 隻') },
    rail:     { name: L('白石欄杆'), cost: { stone: 24, sand: 8, icecrystal: 1 }, n: 4, note: L('一格一格排在一起，會連成一整排') },
    mstone:   { name: L('白石牆面'), cost: { stone: 12, sand: 4, icecrystal: 1 }, n: 4, note: L('一格一格排在一起，會連成一整面牆') },
    pillar:   { name: L('白石柱'), cost: { stone: 16, sand: 6, icecrystal: 1 }, note: L('放在鐵門或欄杆的兩邊') },
    irongate: { name: L('雕花鐵門'), cost: { ingot: 4, sapphire: 1 }, w: 2, open: [0, 1], note: L('放在兩根白石柱中間，可以走過去') },
    twinlamp: { name: L('雙頭鐵燈'), cost: { ingot: 2, glass: 2, sapphire: 1 }, light: 3 },
    yew:      { name: L('尖錐樹箱'), cost: { wood: 12, sand: 4 } },
    topiary:  { name: L('修剪樹球'), cost: { wood: 12, stone: 4 } },
    urn:      { name: L('石雕花甕'), cost: { stone: 14, sand: 4, icecrystal: 1 } },
    parterre: { name: L('幾何花壇'), cost: { stone: 16, sand: 12, wood: 8, icecrystal: 1 }, w: 3 },
    rosearch: { name: L('玫瑰拱門'), coins: 1000, cost: { wood: 20, stone: 20 }, w: 3, open: [1], note: L('可以從中間走過去') },
    fountain: { name: L('噴水池'), coins: 5000, cost: { stone: 60, glass: 2, ingot: 2, icecrystal: 2, sapphire: 1 }, w: 3 },
    gazebo:   { name: L('圓頂涼亭'), coins: 8000, cost: { stone: 60, plank: 10, ingot: 4, icecrystal: 2, sapphire: 1 }, w: 4, seat: true, seats: [1, 2], note: L('裡面可以坐兩個人') },
  } },
  bali: { label: L('峇里島'), items: { // 圖在 bali.js
    bale:     { name: L('茅草涼亭'), coins: 6000, cost: { wood: 80, plank: 12, stone: 30, rope: 4 }, w: 4, seat: true, seats: [1, 2], note: L('裡面可以坐兩個人') },
    lumbung:  { name: L('高腳穀倉'), coins: 4000, cost: { wood: 80, plank: 10, stone: 20, rope: 4 }, w: 3 },
    baligate: { name: L('峇里石門'), coins: 3000, cost: { stone: 70, sand: 20 }, w: 3, open: [1], note: L('可以從中間走過去') },
    baliwall: { name: L('紅磚石雕牆'), cost: { stone: 24, sand: 12 }, n: 4, note: L('一格一格排在一起，會連成一整面牆') },
    bamboofence: { name: L('竹圍籬'), cost: { wood: 16, rope: 1 }, n: 4, note: L('一格一格排在一起，會連成一整排') },
    rattan:   { name: L('竹編沙發'), cost: { wood: 20, wool: 4 }, w: 2, seat: true },
    parasol:  { name: L('茅草陽傘'), cost: { wood: 20, rope: 2 } },
    lotus:    { name: L('荷花池'), cost: { stone: 40, sand: 20, glass: 1 }, w: 3 },
    balilamp: { name: L('石雕燈'), cost: { stone: 24, glass: 1 }, light: 2.6 },
    tikitorch: { name: L('竹火把'), cost: { wood: 14, rope: 1 }, light: 2.4 },
    frangipani: { name: L('緬梔花樹'), cost: { wood: 14, stone: 8, sand: 6 } },
    plantain: { name: L('芭蕉盆栽'), cost: { wood: 12, stone: 8, sand: 6 } },
    penjor:   { name: L('迎賓竹飾'), cost: { wood: 16, rope: 2 } },
    stonefrog: { name: L('青蛙石像'), cost: { stone: 30 } },
  } },
  floor: { label: L('地板'), items: {
    deckfloor:   { name: L('木棧板'), cost: { wood: 12 }, n: 4, flat: true },
    brickfloor:  { name: L('紅磚地'), cost: { stone: 6, sand: 6 }, n: 4, flat: true },
    cobblefloor: { name: L('鵝卵石地'), cost: { stone: 10 }, n: 4, flat: true },
    marblefloor: { name: L('白石地磚'), cost: { stone: 12, sand: 4 }, n: 4, flat: true },
    bluefloor:   { name: L('藍白花磚'), cost: { stone: 8, sand: 8 }, n: 4, flat: true },
    checkfloor:  { name: L('黑白格磚'), cost: { stone: 12, sand: 4 }, n: 4, flat: true },
    balifloor:   { name: L('峇里踏石'), cost: { stone: 10 }, n: 4, flat: true, note: L('石頭中間會長出一點草') },
  } },
  block: { label: L('以前的建材'), items: { // old：現在改成房子外觀的零件（house.js），不能再做；以前做好的還可以擺
    mwin:    { name: L('白石窗'), old: true, cost: { stone: 8, glass: 1, icecrystal: 1 }, n: 2 },
    mdoor:   { name: L('白石大門'), old: true, cost: { stone: 8, plank: 4, icecrystal: 1 } },
    meave:   { name: L('石雕屋簷'), old: true, cost: { stone: 8, sand: 2, icecrystal: 1 }, n: 4, note: L('放在牆的最上面、屋頂的下面') },
    mroof:   { name: L('石板屋頂'), old: true, cost: { stone: 8, wood: 4 }, n: 4, note: L('旁邊沒有接屋頂時，會自動變成斜的') },
    mdormer: { name: L('雕花天窗'), old: true, cost: { stone: 8, glass: 1, icecrystal: 1 }, note: L('放在石板屋頂中間') },
    mchim:   { name: L('煙囪'), old: true, cost: { stone: 8 }, note: L('放在屋頂的最上面') },
    rwall:   { name: L('圓塔牆面'), old: true, cost: { stone: 16, sand: 6, icecrystal: 1 }, w: 3, n: 2, note: L('從下往上排，就會變成一座圓塔') },
    rwin:    { name: L('圓塔窗'), old: true, cost: { stone: 12, glass: 1, icecrystal: 1 }, w: 3 },
    reave:   { name: L('圓塔屋簷'), old: true, cost: { stone: 12, sand: 4, icecrystal: 1 }, w: 3, note: L('放在圓塔的最上面、塔頂的下面') },
    rcone:   { name: L('圓塔尖頂'), old: true, cost: { stone: 14, wood: 10, ingot: 1, sapphire: 1 }, w: 3 },
  } },
};
/* ---------- 「建造」裡的分類。房子、農田和樹苗是另外的一頁（island.js 的 tilesOf） ---------- */
const SHELVES = {
  charm: [L('花盆和道具'), Object.keys(RECIPES.charm.items)],
  floor: [L('地板'), ['path', ...Object.keys(RECIPES.floor.items)]],
  fence: [L('圍牆和門'), ['fence', 'wall', 'rail', 'mstone', 'pillar', 'irongate', 'rosearch']],
  green: [L('花草'), ['rosebed', 'tulipbed', 'lavenderbed', 'parterre', 'planter', 'urn', 'yew', 'topiary']],
  rest:  [L('桌椅和燈'), ['chair', 'bench', 'gazebo', 'campfire', 'lantern', 'twinlamp']],
  view:  [L('造景'), ['stall', 'sign', 'well', 'fountain', 'statue', 'chime', 'sandcastle', 'romestand', 'totemstand', 'eaststand', 'tankS', 'tankM', 'tankL']],
  bali:  [L('峇里島'), Object.keys(RECIPES.bali.items)],
  old:   [L('以前的建材'), Object.keys(RECIPES.block.items)],
};
/* ---------- 在營火旁邊調配的肥料和生長劑：一份用在一整塊田。效果在 garden.js 的 FACTORS、FAST、TONIC ---------- */
const BREW = {
  grow:  { name: L('快長肥料'), cost: { anyfish: 1, sand: 4, wood: 2 }, note: L('剩下的生長時間減少 35%，也比較容易變大') },
  dye:   { name: L('彩色肥料'), cost: { strawberry: 2, lettuce: 1, sand: 2 }, note: L('容易變色') },
  frost: { name: L('冰霜肥料'), cost: { milk: 1, glass: 1, sand: 4, icecrystal: 2 }, note: L('容易變成寒冰') },
  ember: { name: L('火炭肥料'), cost: { wood: 8, metal: 2 }, note: L('容易變成烈焰') },
  shine: { name: L('閃亮肥料'), cost: { ingot: 2, glass: 1 }, note: L('容易變成銀或金') },
  tonic: { name: L('突變生長劑'), cost: { egg: 2, milk: 1, strawberry: 2, glass: 1 }, note: L('所有突變的機率變成 3 倍，可以和肥料一起用'), tonic: true },
  puff:  { name: L('鼓鼓肥料'), cost: { puffer: 1, milk: 1, sand: 2 }, note: L('河豚會膨脹，作物也容易變大、變形') },
  spiral: { name: L('螺旋肥料'), cost: { nautilus: 1, sand: 4 }, note: L('鸚鵡螺的螺旋，讓作物很容易變形，也可能變色') },
  coral: { name: L('珊瑚肥料'), cost: { clown: 1, parrot: 1, sand: 2 }, note: L('礁岩魚的鮮豔顏色，容易變色，偶爾變成彩虹') },
  spike: { name: L('火刺肥料'), cost: { lionfish: 1, wood: 4 }, note: L('獅子魚的毒刺像火焰，很容易變成烈焰') },
  volt:  { name: L('雷電肥料'), cost: { eleceel: 1, metal: 2, sand: 2 }, note: L('電鰻的電力像打雷，容易變成銀、金，偶爾變成聖光') },
  deep:  { name: L('深海燈油'), cost: { angler: 1, glass: 1, icecrystal: 1 }, note: L('安康魚的燈光，可能變成聖光或寒冰') },
  elder: { name: L('遠古生長劑'), cost: { coelacanth: 1, egg: 2, glass: 1, sapphire: 1 }, note: L('腔棘魚活了四億年的力量，所有突變的機率變成 6 倍，可以和肥料一起用'), tonic: 2 },
  // 高級肥料：只能在自己的肥料熔煉爐裡做。每種用一種指定的中型魚，好釣的 2 條，難釣的 1 條
  swift: { name: L('高級快長肥料'), cost: { octopus: 2, grow: 2, egg: 2, milk: 1, sand: 6, sapphire: 1 }, forge: true, note: L('剩下的生長時間減少 60%，也很容易變大、變色') },
  golden: { name: L('高級黃金肥料'), cost: { gold: 1, shine: 2, egg: 3, corn: 3, ingot: 2, sapphire: 1 }, forge: true, note: L('很容易變成金或銀') },
  prismatic: { name: L('高級彩虹肥料'), cost: { parrot: 2, dye: 2, milk: 3, strawberry: 3, blueberry: 3, glass: 3, sapphire: 1 }, forge: true, note: L('容易變成彩虹，也很容易變色') },
  sacred: { name: L('高級聖光肥料'), cost: { kingcrab: 1, tonic: 1, egg: 3, milk: 3, wool: 4, sunflower: 1, icecrystal: 3, sapphire: 1 }, forge: true, note: L('容易變成聖光，偶爾變成彩虹') },
  inferno: { name: L('高級烈焰肥料'), cost: { lionfish: 2, ember: 2, egg: 2, pepper: 3, ingot: 2, sapphire: 1 }, forge: true, note: L('非常容易變成烈焰，偶爾變色') },
  glacier: { name: L('高級寒冰肥料'), cost: { lobster: 1, frost: 2, milk: 3, blueberry: 3, icecrystal: 5, sapphire: 1 }, forge: true, note: L('非常容易變成寒冰，偶爾變成銀') },
  wonder: { name: L('高級變形肥料'), cost: { nautilus: 1, puff: 2, egg: 3, wool: 2, pumpkin: 1, sapphire: 1 }, forge: true, note: L('非常容易變大、變小或變形，也容易變色') },
};
const EXTRA = { wool: { name: L('羊毛'), from: L('綿羊牧場') } }; // 不是用採的材料
const ALL = { ...RES, ...EXTRA }; Object.assign(ALL, BREW); Object.values(RECIPES).forEach(g => Object.assign(ALL, g.items));
const has = (group, k) => Object.prototype.hasOwnProperty.call(RECIPES[group].items, k) || (group === 'place' && ['charm', 'garden', 'bali', 'floor', 'block'].some(g => has(g, k))); // 花盆、突變道具、庭園擺設和建材也是可以擺在島上的東西
const isMat = k => Object.prototype.hasOwnProperty.call(RES, k) || Object.prototype.hasOwnProperty.call(EXTRA, k) || has('part', k);

/* ---------- 圖 ---------- */
const handle = () => line(4, 13, 11, 4, BARK[2], 2);
const flowerbed = (seed, flower) => sprite(32, 24, () => { // 花圃：石頭圍邊，裡面種滿花。flower(x, y, i) 畫一朵
  R(1, 9, 30, 13, '#5a3420'); for (let x = 2; x < 30; x += 4) R(x, 10 + x % 3, 2, 1, '#7d4a2c');
  for (let x = 1; x < 30; x += 5) { R(x, 8, 4, 2, ROCK[2]); R(x, 8, 4, 1, ROCK[3]); }
  for (let y = 0; y < 3; y++) for (let i = 0; i < 6; i++) flower(3 + i * 5 + (y % 2 ? 2 : 0) - (i === 5 && y % 2 ? 1 : 0), 4 + y * 5 + Math.floor(ART.hash(i, y, seed) * 2), i + y);
  for (let x = 1; x < 30; x += 5) { R(x, 19, 4, 4, ROCK[2]); R(x, 19, 4, 1, ROCK[3]); R(x, 22, 4, 1, ROCK[0]); R(x + 4, 20, 1, 3, ROCK[0]); }
}, INK);
const toolPics = (id, wood, head, shine, trim) => ({ // 斧、鎬、鏟：木柄、金屬、亮面，trim 是比較好的工具才有的滾邊
  [id + 'axe']: sprite(16, 16, () => { line(4, 13, 11, 4, wood, 2); R(8, 2, 5, 6, head); R(12, 3, 2, 4, shine); if (trim) { R(7, 3, 2, 4, trim); R(13, 2, 1, 6, shine); } }, INK),
  [id + 'pick']: sprite(16, 16, () => { line(4, 13, 11, 4, wood, 2); line(5, 3, 13, 9, head, 2); R(4, 4, 2, 2, shine); R(13, 10, 1, 2, shine); if (trim) { R(9, 5, 3, 3, trim); R(6, 3, 2, 1, shine); } }, INK),
  [id + 'shovel']: sprite(16, 16, () => { line(11, 3, 7, 8, wood, 2); R(3, 8, 6, 5, head); R(3, 8, 2, 5, shine); if (trim) { R(5, 7, 4, 2, trim); R(10, 2, 3, 2, trim); } }, INK),
});
const PICS = {
  ...MANOR.PICS, ...BALI.PICS,
  ...Object.fromEntries(['romestand', 'totemstand', 'eaststand', 'tankS', 'tankM', 'tankL'].map(k => [k, ROOM.pic({ k, r: 0 })])),
  wall: sprite(16, 24, () => { // 左右不描邊，排在一起才會連起來
    R(0, 1, 16, 23, ROCK[0]); R(0, 0, 16, 1, INK); R(0, 23, 16, 1, INK); R(0, 1, 16, 5, ROCK[2]); R(0, 1, 16, 2, ROCK[3]); R(7, 1, 1, 5, ROCK[1]); R(15, 1, 1, 5, ROCK[1]);
    for (const [y, xs] of [[7, [[0, 7], [8, 7]]], [12, [[0, 3], [4, 7], [12, 4]]], [17, [[0, 7], [8, 7]]]]) for (const [x, w] of xs) { R(x, y, w, 4, ROCK[2]); R(x, y, w, 1, ROCK[3]); R(x, y + 3, w, 1, ROCK[1]); }
    R(10, 14, 2, 1, '#6fae4a'); R(2, 21, 3, 1, '#6fae4a'); R(3, 20, 1, 1, '#8fcb5c');
  }),
  rosebed: flowerbed(3, (x, y, i) => { const p = [['#8f1a34', '#e0364e', '#ff9aa6'], ['#b8486e', '#ff8fb4', '#ffe0ec'], ['#b8a888', '#fff4e2', '#ffffff']][i % 3]; R(x, y + 3, 4, 3, GREEN[1]); R(x + 1, y + 3, 1, 2, GREEN[2]); R(x, y, 4, 4, p[1]); R(x, y + 3, 4, 1, p[0]); R(x + 2, y + 1, 1, 2, p[0]); R(x, y, 2, 1, p[2]); }),
  tulipbed: flowerbed(5, (x, y, i) => { const p = [['#c8381f', '#ff6a3a'], ['#d89a1a', '#ffd84a'], ['#a83a9a', '#ee86d8']][i % 3]; R(x + 1, y + 3, 1, 4, GREEN[2]); R(x, y + 4, 1, 2, GREEN[1]); R(x + 2, y + 5, 1, 2, GREEN[1]); R(x, y, 1, 3, p[1]); R(x + 2, y, 1, 3, p[1]); R(x, y + 1, 3, 3, p[1]); R(x + 2, y + 1, 1, 3, p[0]); }),
  lavenderbed: flowerbed(7, (x, y, i) => { R(x + 1, y + 4, 1, 3, GREEN[2]); R(x, y + 5, 3, 1, GREEN[1]); R(x + 1, y - 1, 1, 1, '#d8c2ff'); R(x, y, 3, 2, '#a884ea'); R(x + 1, y + 2, 2, 1, '#7a54c0'); R(x, y + 3, 3, 1, i % 2 ? '#8f68d6' : '#a884ea'); R(x, y, 1, 1, '#d8c2ff'); }),
  wood: sprite(18, 16, () => { for (const [x, y] of [[2, 8], [5, 3]]) { R(x + 1, y, 11, 5, BARK[1]); R(x + 1, y, 11, 1, BARK[3]); R(x + 1, y + 4, 11, 1, BARK[0]); blob(x + 1, y + 2, 1.6, 2.2, '#e8b065'); } }, INK),
  stone: sprite(18, 16, () => { ball(6, 10, 5, 4, ROCK); ball(12, 8, 4, 4, ROCK); }, INK),
  sand: sprite(18, 16, () => { for (let y = 3; y < 14; y++) { const w = (y - 2) * .65; R(9 - w, y, w * 2, 1, SAND[y < 7 ? 3 : 2]); R(9 + w * .3, y, w * .7, 1, SAND[1]); } }, '#7a5426'),
  metal: sprite(18, 16, () => { ball(9, 9, 7, 5, ROCK); for (const [x, y] of [[5, 7], [10, 6], [8, 10], [13, 10]]) { R(x, y, 3, 2, STEEL[2]); R(x, y, 1, 1, '#fff'); } }, INK),
  icecrystal: sprite(18, 18, () => { for (const [x, top, w] of [[3, 8, 3], [7, 2, 4], [12, 6, 3]]) { R(x + 1, top, w - 2, 1, '#f2fcff'); R(x, top + 1, w, 15 - top, '#8fd0f0'); R(x, top + 1, 1, 15 - top, '#f2fcff'); R(x + w - 1, top + 2, 1, 14 - top, '#4f8fc8'); } }, '#2a4f80'),
  sapphire: sprite(18, 16, () => { for (let y = 0; y < 12; y++) { const w = y < 4 ? 4 + y : 7 - (y - 4) * .9; R(9 - w, 2 + y, w * 2, 1, '#2f6fe0'); R(9 - w, 2 + y, w * .6, 1, '#7fb4ff'); R(9 + w * .4, 2 + y, w * .6, 1, '#1a3f9a'); } R(6, 2, 6, 2, '#b8dcff'); R(5, 5, 8, 1, '#a0c8ff'); R(5, 3, 1, 1, '#ffffff'); }, '#10204f'),
  plank: sprite(18, 16, () => { planks(2, 2, 14, 12, PLANK); }, INK),
  glass: sprite(16, 16, () => { R(2, 2, 12, 12, '#8fd6ea'); R(2, 2, 12, 2, '#e4fbff'); line(4, 10, 10, 4, '#e4fbff', 2); R(12, 4, 2, 10, '#5aa9c8'); }, '#2b5a78'),
  ingot: sprite(18, 14, () => { R(3, 4, 12, 8, STEEL[1]); R(4, 3, 10, 3, STEEL[3]); R(3, 10, 12, 2, STEEL[0]); }, INK),
  ...toolPics('', BARK[2], ROCK[2], ROCK[3]), ...toolPics('iron', BARK[1], STEEL[2], STEEL[3], STEEL[0]), ...toolPics('alloy', '#4a3a78', '#3f9fd8', '#c8f4ff', '#f0b92e'),
  sprinkler: sprite(18, 20, () => { R(8, 9, 2, 9, STEEL[1]); R(4, 17, 10, 2, STEEL[0]); R(4, 7, 10, 3, STEEL[2]); R(7, 5, 4, 2, STEEL[3]); for (const [x, y] of [[2, 4], [5, 2], [12, 2], [15, 4]]) R(x, y, 1, 2, '#7fd0f0'); }, INK),
  path: sprite(16, 16, () => { for (const [x, y, w, h] of [[0, 0, 9, 7], [10, 0, 6, 9], [0, 8, 6, 8], [7, 8, 2, 8], [7, 10, 9, 6]]) { R(x, y, w, h, '#a89a8c'); R(x, y, w, 1, '#cfc3b2'); R(x, y + h - 1, w, 1, '#75685f'); } }),
  sign: sprite(26, 26, () => { R(12, 14, 3, 11, BARK[1]); R(12, 14, 1, 11, BARK[3]); planks(2, 3, 22, 12, PLANK); R(2, 3, 22, 1, PLANK[3]); for (const [y, w] of [[6, 14], [9, 16], [12, 9]]) R(5, y, w, 1, '#5a2f1a'); }, INK),
  stall: sprite(52, 46, () => {
    for (const x of [3, 46]) { R(x, 10, 3, 33, PLANK[1]); R(x, 10, 1, 33, PLANK[3]); } R(6, 14, 40, 13, '#5a3a2a'); R(6, 14, 40, 3, '#43281e');
    for (let i = 0; i < 8; i++) { const x = 2 + i * 6, col = i % 2 ? ['#fff6dc', '#e2cfa4'] : ['#e2583f', '#a83528']; R(x, 3, 6, 9, col[0]); R(x, 10, 6, 2, col[1]); R(x + 1, 12, 4, 2, col[1]); } R(2, 2, 48, 2, '#fffaf0');
    R(1, 27, 50, 4, PLANK[3]); R(1, 30, 50, 1, PLANK[1]); planks(3, 31, 46, 12, PLANK); R(3, 31, 46, 1, PLANK[0]); R(20, 33, 12, 8, '#fff0c8'); ball(26, 37, 3, 3, ['#a8741c', '#f0b83a', '#ffe89a']);
  }, INK),
  fence: ART.props.fenceH,
  planter: sprite(18, 24, () => { foliage([[9, 9, 7, 6]], GREEN, 12); for (const [x, y, col] of [[4, 6, '#ff86ab'], [9, 4, '#ffe04f'], [12, 8, '#fff'], [7, 10, '#ff86ab']]) R(x, y, 3, 3, col); planks(3, 14, 12, 8, PLANK); }, INK),
  sandcastle: sprite(24, 24, () => { R(3, 12, 18, 10, SAND[2]); R(3, 20, 18, 2, SAND[1]); for (const x of [2, 9, 16]) { R(x, 8, 6, 13, SAND[2]); R(x + 4, 8, 2, 13, SAND[1]); for (let i = 0; i < 3; i++) R(x + i * 2, 7, 1, 1, SAND[3]); R(x, 8, 6, 1, SAND[3]); } R(11, 2, 1, 6, BARK[1]); R(12, 2, 4, 3, '#e2433b'); R(10, 16, 4, 6, '#7a5426'); }, '#7a5426'),
  bench: sprite(34, 22, () => { R(2, 4, 30, 4, PLANK[2]); R(2, 4, 30, 1, PLANK[3]); R(2, 12, 30, 4, PLANK[2]); R(2, 15, 30, 1, PLANK[0]); for (const x of [4, 27]) R(x, 3, 3, 18, PLANK[0]); }, INK),
  campfire: sprite(20, 24, () => { for (const x of [2, 6, 11, 15]) ball(x + 1, 20, 2, 2, ROCK); line(4, 18, 15, 14, BARK[1], 2); line(4, 14, 15, 18, BARK[2], 2); blob(10, 11, 4, 6, '#e8602c'); blob(10, 12, 3, 4, '#ffa83a'); blob(10, 14, 1.6, 2.4, '#fff0a0'); R(9, 3, 2, 3, '#e8602c'); }, INK),
  lantern: sprite(14, 32, () => { R(6, 14, 2, 15, STEEL[0]); R(3, 28, 8, 2, STEEL[0]); R(3, 5, 8, 9, '#ffe89a'); R(4, 6, 2, 6, '#fffbd6'); R(2, 3, 10, 2, STEEL[1]); R(5, 1, 4, 2, STEEL[0]); R(2, 13, 10, 2, STEEL[1]); }, INK),
  well: sprite(34, 38, () => { for (let y = 3; y < 13; y++) R(17 - y - 2, y, y * 2 + 4, 1, y % 4 === 0 ? '#7d2a2a' : '#b8402f'); R(4, 12, 3, 14, BARK[1]); R(27, 12, 3, 14, BARK[1]); blob(17, 25, 14, 4, ROCK[1]); blob(17, 25, 10, 2.5, '#2a6fa8'); R(3, 26, 28, 10, ROCK[2]); for (let y = 26; y < 36; y += 4) for (let x = 3 + y % 3 * 3; x < 31; x += 8) R(x, y, 1, 4, ROCK[0]); R(3, 29, 28, 1, ROCK[1]); R(3, 33, 28, 1, ROCK[1]); R(17, 12, 1, 8, '#d8c39a'); }, INK),
  chime: sprite(20, 32, () => { R(3, 4, 2, 26, PLANK[1]); R(15, 4, 2, 26, PLANK[1]); R(1, 3, 18, 3, PLANK[2]); for (const [x, h] of [[6, 10], [9, 13], [12, 8]]) { R(x, 7, 2, h, STEEL[2]); R(x, 7, 1, h, STEEL[3]); } }, INK),
  statue: sprite(24, 38, () => { R(3, 29, 18, 7, ROCK[1]); R(3, 29, 18, 1, ROCK[3]); ball(12, 21, 7, 8, ROCK); ball(12, 10, 6, 6, ROCK); R(6, 1, 3, 6, ROCK[2]); R(15, 1, 3, 6, ROCK[2]); R(9, 9, 2, 2, INK); R(14, 9, 2, 2, INK); R(11, 12, 3, 1, INK); }, INK),
};
Object.assign(PICS, {
  smelter: sprite(32, 36, () => { // 石磚砌的爐子，中間有火，上面有煙囪和一鍋肥料
    R(22, 1, 6, 12, ROCK[1]); R(22, 1, 2, 12, ROCK[2]); R(21, 1, 8, 2, ROCK[3]); for (let y = 11; y < 34; y++) { const n = y < 15 ? 15 - y : 0; for (let x = 2 + n; x < 30 - n; x++) { const row = Math.floor(y / 4), edge = y % 4 === 0 || (x + (row % 2) * 4) % 8 === 0; R(x, y, 1, 1, edge ? '#7a3d2a' : x < 7 ? '#d98a5c' : x > 24 ? '#96492f' : '#b9633f'); } }
    R(1, 32, 30, 3, ROCK[1]); R(1, 32, 30, 1, ROCK[3]); blob(16, 25, 7, 7, '#3a1c1a'); R(9, 25, 14, 7, '#3a1c1a'); blob(16, 28, 5, 3.4, '#e8602c'); R(12, 23, 2, 4, '#e8602c'); R(18, 22, 2, 5, '#e8602c'); blob(16, 29, 3.4, 2.8, '#ffa83a'); blob(16, 30, 1.8, 1.6, '#fff0a0');
    R(5, 7, 14, 5, STEEL[1]); R(5, 7, 3, 5, STEEL[2]); R(4, 6, 16, 2, STEEL[3]); R(6, 6, 12, 1, '#7ee07a'); R(8, 4, 2, 2, '#b6f5a0'); R(13, 3, 3, 3, '#7ee07a'); R(13, 3, 1, 1, '#eaffdc');
  }, INK),
  twinpot: sprite(32, 14, () => { R(1, 1, 30, 4, '#8a6cc0'); R(1, 1, 30, 1, '#c8a8f0'); R(3, 2, 12, 2, '#5a3420'); R(17, 2, 12, 2, '#5a3420'); for (let y = 5; y < 13; y++) { const n = Math.floor((y - 5) / 3); R(2 + n, y, 28 - n * 2, 1, '#6a4aa0'); R(2 + n, y, 2, 1, '#a884dc'); R(28 - n, y, 2, 1, '#452c70'); } R(4, 9, 24, 1, '#ffd35c'); R(14, 7, 2, 2, '#ff8ab4'); R(17, 7, 2, 2, '#ff8ab4'); R(14, 8, 5, 2, '#ff8ab4'); R(15, 10, 3, 1, '#ff8ab4'); R(16, 11, 1, 1, '#ff8ab4'); }, INK),
  pot: sprite(16, 14, () => { R(1, 1, 14, 4, '#d9794a'); R(1, 1, 14, 1, '#f3a676'); R(3, 2, 10, 2, '#5a3420'); for (let y = 5; y < 13; y++) { const n = Math.floor((y - 5) / 3); R(2 + n, y, 12 - n * 2, 1, '#c4623a'); R(2 + n, y, 2, 1, '#e8935f'); R(12 - n, y, 2, 1, '#8f4226'); } R(5, 8, 6, 1, '#f3c08a'); }, INK),
  prism: sprite(20, 26, () => { R(4, 21, 12, 4, STEEL[1]); R(4, 21, 12, 1, STEEL[3]); for (let y = 2; y < 20; y++) { const w = (y - 1) * .45; R(10 - w, y, w * 2, 1, '#bfeaf6'); R(10 - w, y, w * .7, 1, '#f4fdff'); } ['#ef4f4f', '#f8a33a', '#f6e04a', '#5cc45a', '#4a90e0', '#9a5ad0'].forEach((col, i) => R(9, 11 + i, 2 + i * .8, 1, col)); }, INK),
  icebox: sprite(20, 26, () => { R(3, 20, 14, 5, ROCK[1]); R(3, 20, 14, 1, ROCK[3]); for (const [x, top, w] of [[8, 2, 5], [4, 9, 4], [13, 7, 4]]) { R(x, top + 2, w, 20 - top - 2, '#8fd6f2'); R(x + 1, top, w - 2, 2, '#c8f2ff'); R(x, top + 2, 1, 18 - top, '#ffffff'); R(x + w - 1, top + 3, 1, 17 - top, '#4a9fd0'); } }, INK),
  brazier: sprite(20, 26, () => { line(6, 17, 3, 24, STEEL[0], 2); line(13, 17, 16, 24, STEEL[0], 2); R(9, 17, 2, 7, STEEL[0]); R(3, 13, 14, 5, STEEL[1]); R(2, 12, 16, 2, STEEL[2]); blob(10, 9, 5, 5, '#e8602c'); R(7, 2, 2, 5, '#e8602c'); R(12, 3, 2, 4, '#e8602c'); blob(10, 10, 3.4, 3.4, '#ffa83a'); blob(10, 11, 1.8, 2, '#fff0a0'); }, INK),
  pinwheel: sprite(22, 30, () => { R(10, 12, 2, 17, PLANK[1]); R(10, 12, 1, 17, PLANK[3]); for (const [x, y, a, b, col, lit] of [[4, 3, 7, 7, '#ef5a6a', '#ffb0b8'], [12, 3, 6, 7, '#f6c63a', '#fff0a0'], [12, 11, 7, 6, '#4aa0e0', '#b8e4ff'], [4, 11, 7, 6, '#62bf52', '#c8f2a8']]) { R(x, y, a, b, col); R(x, y, a, 1, lit); } R(10, 9, 3, 3, '#fff8e0'); }, INK),
  moonmirror: sprite(20, 28, () => { R(9, 19, 2, 6, STEEL[1]); R(5, 25, 10, 2, STEEL[0]); blob(10, 10, 8.5, 8.5, STEEL[1]); blob(10, 10, 6.8, 6.8, '#3a4a86'); blob(10, 10, 4.6, 4.6, '#fff3b8'); blob(12, 8.6, 4, 4, '#3a4a86'); R(5, 6, 1, 1, '#fff'); R(14, 13, 1, 1, '#fff'); R(4, 4, 3, 1, STEEL[3]); }, INK),
  starlamp: sprite(20, 32, () => { R(9, 17, 2, 12, STEEL[0]); R(5, 28, 10, 3, STEEL[1]); R(5, 28, 10, 1, STEEL[3]); R(9, 1, 2, 3, '#ffe27a'); R(7, 4, 6, 3, '#ffe27a'); R(1, 7, 18, 4, '#ffe27a'); R(4, 11, 12, 3, '#f8c83a'); R(3, 14, 5, 3, '#f8c83a'); R(12, 14, 5, 3, '#f8c83a'); R(8, 6, 3, 5, '#fffbd6'); }, INK),
  boltrod: sprite(16, 40, () => { R(3, 34, 10, 5, ROCK[1]); R(3, 34, 10, 1, ROCK[3]); R(7, 5, 2, 29, STEEL[2]); R(7, 5, 1, 29, STEEL[3]); R(7, 1, 2, 4, '#f7c62f'); R(4, 9, 8, 2, STEEL[1]); R(5, 15, 6, 2, '#c98a12'); R(5, 21, 6, 2, '#c98a12'); }, INK),
  hive: sprite(22, 26, () => { R(3, 22, 3, 3, PLANK[0]); R(16, 22, 3, 3, PLANK[0]); planks(2, 7, 18, 15, PLANK); R(1, 4, 20, 3, '#c98a12'); R(1, 4, 20, 1, '#ffd76a'); R(8, 16, 6, 2, INK); for (const [x, y] of [[5, 11], [15, 13], [12, 9]]) { R(x, y, 3, 2, '#ffd23a'); R(x + 1, y, 1, 2, INK); R(x + 1, y - 1, 2, 1, '#ffffff'); } }, INK),
});
const sack = (col, mark) => sprite(18, 20, () => { R(3, 6, 12, 12, '#d9c39a'); R(3, 6, 2, 12, '#f6e6c4'); R(13, 6, 2, 12, '#a98c5c'); R(5, 2, 8, 4, '#c4aa78'); R(4, 6, 10, 1, '#7d5a30'); R(5, 9, 8, 7, col); mark(); }, INK);
Object.assign(PICS, {
  grow: sack('#4f9a38', () => { R(8, 10, 2, 5, '#eaffc8'); R(7, 11, 4, 1, '#eaffc8'); }), dye: sack('#e8639a', () => { R(6, 10, 2, 2, '#ffe04f'); R(10, 10, 2, 2, '#7fc0f8'); R(8, 13, 2, 2, '#b8f07a'); }),
  frost: sack('#4f9bd8', () => { R(8, 10, 2, 5, '#fff'); R(6, 12, 6, 1, '#fff'); }), ember: sack('#c8421f', () => { R(8, 10, 2, 5, '#ffc94a'); R(7, 12, 4, 3, '#ff9a3a'); }), shine: sack('#7a6a9a', () => { R(8, 10, 2, 5, '#fff3a0'); R(7, 11, 4, 3, '#f7c62f'); }),
  puff: sack('#c8a83c', () => { ball(9, 12, 3, 3, ['#a8741c', '#ffe89a', '#fff']); }), spiral: sack('#b06a3c', () => { R(6, 10, 6, 1, '#ffe8c8'); R(11, 10, 1, 5, '#ffe8c8'); R(7, 14, 5, 1, '#ffe8c8'); R(7, 12, 1, 3, '#ffe8c8'); R(7, 12, 3, 1, '#ffe8c8'); }),
  coral: sack('#2f9aa8', () => { R(8, 10, 1, 6, '#ff8fae'); R(6, 11, 1, 3, '#ff8fae'); R(11, 10, 1, 4, '#ffc27a'); R(6, 13, 6, 1, '#ff8fae'); }), spike: sack('#8f2430', () => { for (const x of [6, 8, 10]) { R(x, 10, 1, 6, '#ffb04a'); R(x, 10, 1, 2, '#fff0a0'); } }),
  volt: sack('#3a4a8a', () => { R(9, 9, 2, 3, '#ffe04f'); R(7, 11, 4, 2, '#ffe04f'); R(7, 13, 2, 3, '#ffe04f'); }), deep: sprite(16, 20, () => { ball(8, 13, 6, 6, ['#0c1f48', '#1c3f7a', '#2f68a8', '#8fd0ea']); R(6, 3, 4, 6, '#d8f0ff'); R(5, 1, 6, 3, '#a4622f'); ball(8, 13, 2, 2, ['#f7c62f', '#fff3a0']); }, INK),
  swift: sack('#3a9a5c', () => { for (let i = 0; i < 2; i++) { line(6, 11 + i * 4, 9, 8 + i * 4, '#ffd35c', 2); line(9, 8 + i * 4, 12, 11 + i * 4, '#ffd35c', 2); } }), golden: sack('#d8a01c', () => { ball(9, 12, 3, 3, ['#a8641a', '#ffe27a', '#ffffff']); }),
  prismatic: sack('#5a4a9a', () => { ['#ff5a5a', '#ffb03a', '#fff06a', '#6ae08a', '#6ab4ff'].forEach((q, i) => R(5, 8 + i * 1.6, 8, 2, q)); }), sacred: sack('#e0d8c0', () => { R(8, 8, 2, 8, '#e8b830'); R(5, 11, 8, 2, '#e8b830'); R(8, 11, 2, 2, '#ffffff'); }),
  inferno: sack('#a8201c', () => { R(7, 12, 5, 4, '#ff7a2a'); R(8, 9, 2, 4, '#ff7a2a'); R(6, 11, 1, 3, '#ff7a2a'); R(11, 10, 1, 3, '#ff7a2a'); R(8, 12, 3, 4, '#ffd04a'); R(9, 13, 1, 3, '#fff6c0'); }),
  glacier: sack('#2f78c0', () => { R(8, 9, 2, 7, '#e8fbff'); R(5, 12, 8, 1, '#e8fbff'); [[6, 10], [11, 10], [6, 14], [11, 14]].forEach(([x, y]) => R(x, y, 1, 1, '#a8e4ff')); R(7, 11, 1, 3, '#a8e4ff'); R(10, 11, 1, 3, '#a8e4ff'); }),
  wonder: sack('#7a4aa8', () => { R(6, 10, 4, 4, '#ffd6f0'); R(6, 10, 4, 1, '#ffffff'); R(10, 13, 2, 2, '#8ff0c8'); R(10, 9, 2, 2, '#ffe04f'); R(7, 15, 1, 1, '#8ff0c8'); }),
  elder: sprite(16, 20, () => { ball(8, 13, 6, 6, ['#1c4a3a', '#2f8a5c', '#6cc890', '#d8ffe4']); R(6, 3, 4, 6, '#d8f0ff'); R(5, 1, 6, 3, '#c98a12'); R(5, 12, 6, 1, '#fff3a0'); R(7, 10, 2, 5, '#fff3a0'); }, INK),
  tonic: sprite(16, 20, () => { ball(8, 13, 6, 6, ['#4a1f80', '#7d3fc0', '#b07aec', '#ecd4ff']); R(6, 3, 4, 6, '#d8f0ff'); R(5, 1, 6, 3, '#a4622f'); R(9, 12, 2, 2, '#fff'); R(6, 15, 1, 1, '#fff'); }, INK),
});
// 村民正在做的事，畫在他們旁邊
const ACTS = {
  fish: sprite(26, 28, () => { line(3, 26, 20, 5, BARK[2], 2); line(20, 5, 23, 24, '#e8f4f8'); R(22, 22, 3, 3, '#e2433b'); }),
  read: sprite(14, 12, () => { R(1, 2, 6, 8, '#fff6dc'); R(7, 2, 6, 8, '#f0dcb0'); R(2, 4, 4, 1, '#a0805a'); R(2, 6, 4, 1, '#a0805a'); R(8, 4, 4, 1, '#a0805a'); R(8, 6, 4, 1, '#a0805a'); }, '#7d2f3a'),
  paint: sprite(22, 30, () => { line(4, 28, 10, 3, BARK[2], 2); line(17, 28, 11, 3, BARK[2], 2); R(3, 7, 16, 12, '#fff8e6'); R(3, 13, 16, 6, '#5a9fd8'); R(3, 11, 16, 2, '#8fd0ea'); R(12, 8, 3, 3, '#f4bd3f'); R(6, 9, 2, 6, '#e2433b'); }, INK),
  chop: sprite(24, 22, () => { R(5, 11, 14, 9, BARK[1]); blob(12, 11, 7, 3, '#e8b065'); line(12, 10, 19, 2, PLANK[2], 2); R(9, 6, 5, 5, ROCK[2]); }, INK),
  star: sprite(24, 26, () => { line(12, 14, 5, 25, BARK[2], 2); line(12, 14, 19, 25, BARK[2], 2); line(5, 14, 18, 5, '#c08420', 4); R(17, 2, 4, 5, '#ffe07a'); }, INK),
  mail: sprite(16, 14, () => { R(2, 3, 12, 9, '#fff6dc'); line(2, 3, 8, 8, '#c9a06a'); line(13, 3, 8, 8, '#c9a06a'); R(7, 6, 2, 3, '#e2433b'); }, INK),
  fix: sprite(16, 18, () => { line(4, 16, 9, 6, BARK[2], 2); R(5, 3, 9, 4, STEEL[1]); R(5, 3, 9, 1, STEEL[3]); }, INK),
  basket: sprite(18, 16, () => { R(2, 7, 14, 7, '#c98544'); for (let x = 2; x < 16; x += 3) R(x, 7, 1, 7, '#8a4f24'); ball(6, 6, 2.5, 2.5, ['#7d1626', '#b92430', '#e2433b', '#ff8a6b']); ball(11, 6, 2.5, 2.5, ['#6d3a10', '#a4622f', '#c98544', '#ffd067']); }, INK),
};
function tower(lit, dark) { // 燈塔：還沒修好時只剩下半截。dark：建好了，還沒點燈
  return sprite(56, 118, () => {
    const top = lit ? 32 : 66;
    for (let y = top; y < 110; y++) {
      const half = 13 + (y - 32) * .11, band = Math.floor((y - 32) / 13) % 2, jag = lit ? 0 : Math.round(ART.hash(y, 3, 7) * 2);
      for (let x = Math.ceil(28 - half); x <= 28 + half; x++) {
        if (!lit && y < 66 + ART.hash(x >> 2, 1, 9) * 14) continue;
        const u = (x - 28) / half, k = u < -.55 ? 1 : u < .15 ? 0 : u < .65 ? 1 : 2, col = lit ? (band ? ['#ef5a4a', '#c93f38', '#8f2a30'] : ['#fffaf0', '#e6dccb', '#b5a699']) : (band ? ['#b98078', '#99625f', '#6f4650'] : ['#cfc6bd', '#aaa09c', '#7d7580']);
        R(x, y, 1, 1, col[Math.min(2, k + (jag > 1 && x % 5 === 0 ? 1 : 0))]);
      }
    }
    R(23, 92, 11, 18, '#5a2f1a'); R(24, 94, 9, 16, lit ? '#3c7fc4' : '#3b2a2a'); for (const y of lit ? [48, 72] : [84]) { R(25, y, 6, 8, INK); R(26, y + 1, 4, 6, lit && !dark ? '#ffe28a' : '#4a4456'); }
    R(8, 109, 40, 5, ROCK[1]); R(8, 109, 40, 1, ROCK[3]);
    if (lit) { R(12, 29, 32, 4, STEEL[0]); R(12, 28, 32, 1, STEEL[2]); R(18, 13, 20, 15, dark ? '#5a6478' : '#ffe89a'); R(20, 15, 5, 11, dark ? '#8a98ac' : '#fffde0'); for (const x of [18, 27, 37]) R(x, 13, 1, 15, STEEL[0]); for (let y = 3; y < 13; y++) R(28 - y - 1, y, y * 2 + 2, 1, y > 10 ? '#8f2a30' : '#d9483e'); R(27, 0, 2, 4, STEEL[0]); }
    else for (const [x, y] of [[6, 111], [45, 108], [50, 113], [13, 114]]) ball(x, y, 4, 3, ROCK);
  }, INK);
}
const LIGHT = { off: tower(false), on: tower(true), built: tower(true, true) };
return { RES, EXTRA, BREW, RECIPES, SHELVES, ALL, PICS, ACTS, LIGHT, has, isMat };
})();
