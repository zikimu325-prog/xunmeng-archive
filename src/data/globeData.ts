export interface GlobePin {
  id: string;
  name: string;
  kind: 'main' | 'outer' | 'edge' | 'back' | 'beyond' | 'yousha';
  face: 'front' | 'back' | 'beyond';
  lon: number;
  lat: number;
  tag: string;
  summary: string;
  body: string;
  flatMapId?: string;
  loreId?: string;
}

export interface GlobeEra {
  year: number;
  label: string;
  short: string;
  note: string;
  reveal: string[];
}

export interface GlobeLayerDef {
  id: 'route' | 'portal' | 'aether' | 'threat' | 'yousha';
  name: string;
  group: '通行' | '环境';
  defaultOn: boolean;
  desc: string;
}

export interface GlobeRoute {
  a: string;
  b: string;
  kind: 'land' | 'sea' | 'under';
  name: string;
  note: string;
}

export interface GlobePortal {
  id: string;
  name: string;
  lon: number;
  lat: number;
  state: 'ok' | 'broken';
  note: string;
}

export interface GlobeAetherSource {
  lon: number;
  lat: number;
  r: number;
  v: number;
  name: string;
  note: string;
}

export interface GlobeThreat {
  id: string;
  name: string;
  kind: 'seep' | 'front' | 'rift';
  lon: number;
  lat: number;
  r: number;
  note: string;
}

export interface YoushaStop {
  name: string;
  season: string;
  at: number;
  note: string;
}

export interface GlobeDataset {
  title: string;
  projectionNote: string;
  note: string;
  items: GlobePin[];
  eras: GlobeEra[];
  layers: GlobeLayerDef[];
  routes: GlobeRoute[];
  portals: GlobePortal[];
  aether: GlobeAetherSource[];
  threats: GlobeThreat[];
  yousha: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    rot: number;
    stops: YoushaStop[];
    rules: string[];
  };
  travel: {
    unit: string;
    kmPerDeg: number;
    liPerKm: number;
    speeds: Array<{ k: string; v: number; note: string }>;
    waterPerDay: number;
    foodPerDay: number;
    aetherPenalty: number;
    portalCost: string;
  };
}

export const WORLD_GLOBE_DATA: GlobeDataset = {
  title: '扁球体世界蛋 · 3D 交互舆图',
  projectionNote: '新历 1170 年 · 昂学院副院长厄尼德护航测绘 · 人类第一份精确大地全图',
  note: '主大陆是悬浮于高维能量海中的巨型扁球体：正面为主大陆八大核心区，外缘环绕三大外域，背面是永恒晦暗的暗域与往日城。拖动球面旋转观察正背面，或切换年代轴与测距模式。',
  items: [
    {
      id: 'zhongyang',
      name: '中央王国',
      kind: 'main',
      face: 'front',
      lon: 28,
      lat: -6,
      tag: '人类核心政权',
      summary: '人类最核心、人口最庞大的聚居政权，内区／中区／外区三层行政格局。',
      body: '内区由王庭直接管控，含王城（圣城）、古代城市传送机制与历代先王「恒相遗相」；中区实行王侯分封；外区管控薄弱、高度自治。受坠梦者暴乱影响，部分中区领地滋生了严酷的「相者歧视」。',
      flatMapId: 'map-world-front',
      loreId: 'lore-world-topology-upper'
    },
    {
      id: 'jielv',
      name: '戒律空庭',
      kind: 'main',
      face: 'front',
      lon: -52,
      lat: 32,
      tag: '教会与世俗共治',
      summary: '由空庭人类建立的政教合一政权，等级森严、法令严密，镇守浊海前线。',
      body: '空庭人类肤色苍白、背部生有天生双翼花纹，四肢修长。拥有圣戒律军团与荣耀戒律圣卫队，通用货币为「光金」（100 光金 ≈ 50 中央王国金币）。',
      flatMapId: 'map-world-front',
      loreId: 'lore-world-topology-upper'
    },
    {
      id: 'xueyuan',
      name: '学院城',
      kind: 'main',
      face: 'front',
      lon: 20,
      lat: 40,
      tag: '独立自治学术城邦',
      summary: '串联中央王国与戒律空庭的商贸咽喉，多族共存，全大陆最顶级的科研心脏。',
      body: '由昂大学、南城大学等多所院校自治，实行学术民主共治与「三大院长」体制。约 50% 人口为师生，城外 980 平方公里为永久科研实验森林。',
      flatMapId: 'map-academy',
      loreId: 'lore-academy-city'
    },
    {
      id: 'shengzu',
      name: '圣族',
      kind: 'main',
      face: 'front',
      lon: -6,
      lat: 26,
      tag: '极北圣塔 · 古老种族',
      summary: '历史极其古老的神秘种族，人形而双耳狭长，如今绝大多数深居于通天圣塔之中。',
      body: '曾于「圣暗时期」极度强盛，现高度自我封闭。保存着全大陆最完整、最接近真相的关于世界本质与古文明兴衰的记载。',
      flatMapId: 'map-world-front',
      loreId: 'lore-world-topology-lower'
    },
    {
      id: 'huiguixian',
      name: '回归线',
      kind: 'main',
      face: 'front',
      lon: -42,
      lat: -26,
      tag: '神秘跨种族组织',
      summary: '创立年代极其久远、成员涵盖多种族，信仰「宇宙本身之神」。',
      body: '由最高神使芙莱菈统御，其下设有执掌核心权柄的「六星」。掌握绕过常规引导、将自然相直接本源化融入体内的独特技法。',
      flatMapId: 'map-world-front',
      loreId: 'lore-factions-matrix'
    },
    {
      id: 'shengchaomo',
      name: '生朝漠',
      kind: 'main',
      face: 'front',
      lon: 2,
      lat: -42,
      tag: '法外之地 · 数千城邦',
      summary: '三万年前的「生朝地」，三千年前沦为荒漠乱世。相力极度稀缺，沙铁火器崛起。',
      body: '荒漠、戈壁、原始丛林与废墟交错并存；地下暗道网络密布，令外部强权极难清剿。南缘直面浊海，是危险与暴利并存之地，也是独立游戏《生朝漠》核心舞台。',
      flatMapId: 'map-eosara',
      loreId: 'lore-eosara-geography'
    },
    {
      id: 'guangluo',
      name: '光落白地',
      kind: 'main',
      face: 'front',
      lon: -24,
      lat: 4,
      tag: '古战场 · 试炼圣地',
      summary: '远古第一文明与多个失落纪元的繁荣腹地，亦是数次灭世级大战的主战场。',
      body: '空间结构脆弱、异象频发、险境密布，残留古老相力如狂潮般汹涌澎湃，亦存有能逆向消解相力的特殊「祛言」地带。',
      flatMapId: 'map-world-front',
      loreId: 'lore-world-topology-upper'
    },
    {
      id: 'lenghen',
      name: '棱痕爻岸',
      kind: 'main',
      face: 'front',
      lon: -86,
      lat: 52,
      tag: '极边秘境 · 混沌防线',
      summary: '人迹罕至的极边秘境，世代镇守北境与西部远曳渊的混沌防线。',
      body: '居住着形态与习俗迥异于人类的神奇种族，盛产蕴含丰沛「梦爻」、韧性极强的顶级相构材料——棱痕爻木。',
      flatMapId: 'map-world-front',
      loreId: 'lore-world-topology-lower'
    },
    {
      id: 'beijing',
      name: '北境',
      kind: 'outer',
      face: 'front',
      lon: 55,
      lat: 68,
      tag: '外域 · 冰原与条堕',
      summary: '正北至东北的广袤冻土，盘踞奇异生灵、荒原鬼物与强大自然梦相（如暗十字）。',
      body: '不断滋生出名为「条堕」的诡异侵染之物并向南渗透；极北时空紊乱带深处蛰伏着令恒相强者也望而却步的未知威压。',
      flatMapId: 'map-world-front',
      loreId: 'lore-world-topology-lower'
    },
    {
      id: 'zhuohai',
      name: '浊海',
      kind: 'outer',
      face: 'front',
      lon: -25,
      lat: -72,
      tag: '外域 · 混沌星海',
      summary: '由液态能量、游离元素、破碎大陆块与散乱小星球共同构成的混沌星海。',
      body: '深处盘踞着「命宕生链」——它们驾驭着不逊色于相力的本源力量，既是亿万独立个体，又在底层串联为一整条活体生命链。浊徒盘踞其东部边缘。',
      flatMapId: 'map-world-front',
      loreId: 'lore-world-topology-lower'
    },
    {
      id: 'yuanyeyuan',
      name: '远曳渊',
      kind: 'outer',
      face: 'front',
      lon: -100,
      lat: 62,
      tag: '外域 · 认知空白禁区',
      summary: '扁球体西北侧最幽深的边境，自 1170 年成图以来人类认知最为空白的终极禁区。',
      body: '本质牵涉宇宙底层运转机制与时间异象，仅有极少数幸存者的只言片语与圣族残卷留下警示。',
      flatMapId: 'map-world-front',
      loreId: 'lore-world-topology-lower'
    },
    {
      id: 'anxu',
      name: '暗墟',
      kind: 'edge',
      face: 'front',
      lon: 74,
      lat: -34,
      tag: '正背交界 · 禁忌废墟',
      summary: '原为古老强族「暗族」的繁荣领地，近古战争中遭重创并被暗域吞噬异化。',
      body: '半死半生的禁忌废墟，深埋古史残骸，亦是中央王国曾派遣远征军征伐之地。',
      flatMapId: 'map-world-front',
      loreId: 'lore-world-topology-lower'
    },
    {
      id: 'anjie',
      name: '暗阶',
      kind: 'edge',
      face: 'front',
      lon: 66,
      lat: -48,
      tag: '贯穿正背的禁忌通道',
      summary: '无视厚重地壳与引力反转、直接贯穿大地直抵背面暗域的诡异通路。',
      body: '遍布于东南交界与暗域深处，是正面生灵跨越引力界面进入大地背面的险峻通道。',
      flatMapId: 'map-world-back',
      loreId: 'lore-world-topology-lower'
    },
    {
      id: 'anyu',
      name: '暗域',
      kind: 'back',
      face: 'back',
      lon: 150,
      lat: -15,
      tag: '大地背面 · Terra Obscura',
      summary: '扁球体主大陆的背阴面，笼罩在永恒晦暗与压抑法则之中的庞大领域。',
      body: '无外阳直射，以冷幽发光菌群与暗相结晶照明；背面统治枢纽为往日城，由域主铁腕统御。',
      flatMapId: 'map-world-back',
      loreId: 'lore-world-topology-lower'
    },
    {
      id: 'wangricheng',
      name: '往日城',
      kind: 'back',
      face: 'back',
      lon: -155,
      lat: 12,
      tag: '暗域统治枢纽',
      summary: '暗域背面生灵与五大城团的统治中心，由神秘而强大的域主执掌。',
      body: '往日城以严酷秩序维系着大地背面的文明火种，也长期向外派遣暗面探查者与收集部队。',
      flatMapId: 'map-world-back',
      loreId: 'lore-world-topology-lower'
    },
    {
      id: 'tiaoshi',
      name: '失调镜界面',
      kind: 'beyond',
      face: 'beyond',
      lon: 0,
      lat: 0,
      tag: '界外 · 独立高维时空',
      summary: '完全游离于扁球体主大陆与常规外域之外的独立高维时空，空旷、渺远、寂静。',
      body: '栖居于此的「值守者」（如第六位值守者紫黎）人数极少，世代监控世界核心运转、防止世界蛋滑向失调崩塌。',
      loreId: 'lore-multiverse-cosmogony'
    }
  ],
  eras: [
    {
      year: 1068,
      label: '浮岛理论',
      short: '1068',
      note: '富田与莫迪丝提出「浮岛理论」：主大陆是悬浮于高维能量海中的有限陆块。此时人类只知道正面腹地，四周边缘全是未知。',
      reveal: ['zhongyang', 'jielv', 'xueyuan', 'shengzu', 'huiguixian', 'shengchaomo', 'guangluo', 'lenghen']
    },
    {
      year: 1114,
      label: '引力证实',
      short: '1114',
      note: '莫迪丝之孙罗伯特证明引力效应并测出散乱星球轨道，「扁球体世界系统」从假说升为基石，边缘轮廓开始可信。',
      reveal: ['zhongyang', 'jielv', 'xueyuan', 'shengzu', 'huiguixian', 'shengchaomo', 'guangluo', 'lenghen']
    },
    {
      year: 1153,
      label: '背面探明',
      short: '1153',
      note: '划定大地边境，确认扁球体「背面」（暗域）的存在，并在正面东南角发现贯穿两面的诡异通路——暗阶。',
      reveal: ['zhongyang', 'jielv', 'xueyuan', 'shengzu', 'huiguixian', 'shengchaomo', 'guangluo', 'lenghen', 'anxu', 'anjie', 'anyu', 'wangricheng']
    },
    {
      year: 1170,
      label: '精确全图',
      short: '1170',
      note: '恒相强者厄尼德护航测绘，人类第一份精确大地全图问世，并首次突破混沌边境、接触三大外域。',
      reveal: ['zhongyang', 'jielv', 'xueyuan', 'shengzu', 'huiguixian', 'shengchaomo', 'guangluo', 'lenghen', 'anxu', 'anjie', 'anyu', 'wangricheng', 'beijing', 'zhuohai', 'yuanyeyuan']
    },
    {
      year: 1182,
      label: '陨落潮',
      short: '1182',
      note: '古史比对点燃边境探索狂潮，然而外域凶险远超想象，无数精锐探索队有去无回。',
      reveal: ['zhongyang', 'jielv', 'xueyuan', 'shengzu', 'huiguixian', 'shengchaomo', 'guangluo', 'lenghen', 'anxu', 'anjie', 'anyu', 'wangricheng', 'beijing', 'zhuohai', 'yuanyeyuan']
    },
    {
      year: 1306,
      label: '大探索落幕',
      short: '1306',
      note: '实地探索迅速衰落，地理学家转向案头考据；界外的失调镜界面始终不在人类常规舆图之上。',
      reveal: ['zhongyang', 'jielv', 'xueyuan', 'shengzu', 'huiguixian', 'shengchaomo', 'guangluo', 'lenghen', 'anxu', 'anjie', 'anyu', 'wangricheng', 'beijing', 'zhuohai', 'yuanyeyuan']
    }
  ],
  layers: [
    {
      id: 'route',
      name: '商路大圆弧',
      group: '通行',
      defaultOn: true,
      desc: '串联各大势力的陆路（实线）、海路（虚线）与暗道（点线）。'
    },
    {
      id: 'yousha',
      name: '游沙城轨迹',
      group: '通行',
      defaultOn: true,
      desc: '刑弼背负游沙城沿环形轨迹缓慢潜行，决定四季登城与补给时机。'
    },
    {
      id: 'portal',
      name: '古传送阵',
      group: '通行',
      defaultOn: false,
      desc: '实心菱形为可用古阵，虚线空心菱形为待修复残阵。'
    },
    {
      id: 'aether',
      name: '相力浓度场',
      group: '环境',
      defaultOn: false,
      desc: '游离无序相分布点阵：光落白地汹涌如潮，生朝漠极度枯竭。'
    },
    {
      id: 'threat',
      name: '威胁渗透带',
      group: '环境',
      defaultOn: false,
      desc: '浊海季风渗透、北境条堕南侵锋线与暗阶空间异常环。'
    }
  ],
  routes: [
    { a: 'zhongyang', b: 'xueyuan', kind: 'land', name: '中央—学院官道', note: '粮食与工业制品北上咽喉。' },
    { a: 'xueyuan', b: 'jielv', kind: 'land', name: '学院—空庭商道', note: '棱痕爻木由此流入戒律空庭。' },
    { a: 'xueyuan', b: 'shengzu', kind: 'land', name: '学院—圣族旧道', note: '学术与远古文献渊源通道。' },
    { a: 'zhongyang', b: 'shengchaomo', kind: 'land', name: '南疆驿道', note: '中央王国通往生朝漠外围商馆。' },
    { a: 'shengchaomo', b: 'huiguixian', kind: 'land', name: '西南荒道', note: '商队与地下走私线。' },
    { a: 'shengchaomo', b: 'zhuohai', kind: 'sea', name: '浊海南缘航线', note: '异界碎块与风暴奇珍打捞线。' },
    { a: 'jielv', b: 'lenghen', kind: 'land', name: '爻木北道', note: '顶级相构木材补给线。' },
    { a: 'jielv', b: 'zhuohai', kind: 'sea', name: '圣戒律军团海线', note: '常年镇守浊海前线的军用航道。' },
    { a: 'anxu', b: 'anjie', kind: 'under', name: '暗墟—暗阶', note: '正面进入暗阶的唯一废墟走廊。' },
    { a: 'anjie', b: 'anyu', kind: 'under', name: '暗阶贯穿通路', note: '无视引力反转贯穿正背两面。' },
    { a: 'anyu', b: 'wangricheng', kind: 'under', name: '暗域腹地通路', note: '直达域主统御的往日城。' }
  ],
  portals: [
    { id: 'p-wangcheng', name: '王城古传送阵', lon: 31, lat: -3, state: 'ok', note: '中央王国内区直管古阵。' },
    { id: 'p-xueyuan', name: '学院城遗址阵', lon: 23, lat: 37, state: 'broken', note: '修复后可与王城古阵对接。' },
    { id: 'p-jielv', name: '空庭圣座阵', lon: -48, lat: 30, state: 'ok', note: '由圣戒律军团严密看守。' },
    { id: 'p-alo', name: '生朝漠残阵', lon: 6, lat: -38, state: 'broken', note: '为城主或地下组织修复将导向不同阵营结局。' },
    { id: 'p-anjie', name: '暗阶裂隙', lon: 62, lat: -45, state: 'broken', note: '空间异常导致无法稳定维持。' }
  ],
  aether: [
    { lon: 2, lat: -42, r: 26, v: 0.08, name: '生朝漠', note: '相力自然恢复速率暴跌 70%。' },
    { lon: -24, lat: 4, r: 24, v: 0.95, name: '光落白地', note: '残留古老相力如狂潮汹涌。' },
    { lon: -25, lat: -72, r: 34, v: 0.72, name: '浊海', note: '高危混沌液态能量星海。' },
    { lon: 55, lat: 68, r: 28, v: 0.62, name: '北境', note: '盘踞强大自然梦相。' },
    { lon: 28, lat: -6, r: 30, v: 0.48, name: '中央王国', note: '内区相力充盈。' },
    { lon: -52, lat: 32, r: 22, v: 0.55, name: '戒律空庭', note: '家族血脉相力传承密集。' },
    { lon: 20, lat: 40, r: 16, v: 0.66, name: '学院城', note: '恒相学者比例最高。' },
    { lon: -86, lat: 52, r: 18, v: 0.58, name: '棱痕爻岸', note: '梦爻丰沛的边界森林。' },
    { lon: -100, lat: 62, r: 26, v: 0.12, name: '远曳渊', note: '认知空白禁区。' },
    { lon: 74, lat: -34, r: 16, v: 0.22, name: '暗墟', note: '空间脆弱废墟。' },
    { lon: 150, lat: -15, r: 30, v: 0.4, name: '暗域', note: '晦暗压抑的背面场域。' }
  ],
  threats: [
    { id: 't-zhuohai', name: '浊海渗透带', kind: 'seep', lon: -25, lat: -72, r: 44, note: '液态能量风暴与畸变孢子沿季风北侵。' },
    { id: 't-tiaoduo', name: '条堕南侵锋线', kind: 'front', lon: 55, lat: 68, r: 36, note: '北境滋生的条堕持续向南压迫。' },
    { id: 't-anjie', name: '暗阶空间异常区', kind: 'rift', lon: 66, lat: -48, r: 16, note: '正背交界引力翻转与异象高发区。' },
    { id: 't-yuanye', name: '远曳渊认知盲区', kind: 'rift', lon: -100, lat: 62, r: 30, note: '一切测绘仪器在边缘失效。' }
  ],
  yousha: {
    cx: 4,
    cy: -46,
    rx: 22,
    ry: 14,
    rot: -16,
    stops: [
      { name: '红沙腹地', season: '春', at: 0.0, note: '赭红沙海，风沙最烈，商队最难抵达' },
      { name: '风蚀峡谷', season: '夏', at: 0.25, note: '雅丹地貌与暗道入口密集，情报交易活跃' },
      { name: '微凉高原', season: '秋', at: 0.5, note: '游沙城最舒适的季节，房租与物价达到峰值' },
      { name: '绿洲边缘', season: '冬', at: 0.75, note: '补给最充足，与阿罗城汇票联动最紧密' }
    ],
    rules: [
      '城内正式契约受巨兽「刑弼」隐形法则约束，蓄意撕毁者会被直接甩出城外。',
      '寸土寸金：居高不下的地租与水价正把底层游民挤出白墙之外。',
      '传奇城主悄然失踪，下一个契约续签节点将决定游沙城归属。'
    ]
  },
  travel: {
    unit: '里',
    kmPerDeg: 18,
    liPerKm: 2,
    speeds: [
      { k: '步行', v: 60, note: '单人徒步，日行约 60 里' },
      { k: '驼队', v: 110, note: '商队驼运，载货但目标明显' },
      { k: '轻骑', v: 190, note: '需补给马匹与净水，耗水翻倍' }
    ],
    waterPerDay: 3,
    foodPerDay: 1.6,
    aetherPenalty: 0.7,
    portalCost: '修复古传送阵可瞬时抵达，但为谁修复决定了阵营后果'
  }
};

export interface AroTickerItem {
  city: string;
  pair: string;
  base: number;
  vol: number;
  rumor: string;
}

export const ARO_EXCHANGE_ITEMS: AroTickerItem[] = [
  { city: '游沙城', pair: '白契', base: 100, vol: 0.06, rumor: '城主失踪传闻发酵' },
  { city: '赤沙镇', pair: '铜贝', base: 12, vol: 0.18, rumor: '沙匪劫道与武装护送涨价' },
  { city: '曲水地', pair: '净水', base: 340, vol: 0.12, rumor: '瘴气南移导致滤水紧缺' },
  { city: '莫边驿', pair: '银砂', base: 45, vol: 0.09, rumor: '北线商路临时断航' },
  { city: '北裂谷', pair: '铅印', base: 8, vol: 0.25, rumor: '古沙铁矿脉传出枯竭警告' }
];
