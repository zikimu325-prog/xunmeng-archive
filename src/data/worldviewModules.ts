import type {
  BrainRuleItem,
  CustomWorldModule,
  Faction,
  FusionSchool,
  GameFeatureCard,
  PhaseTier,
  TechComparisonItem,
  TimelineEvent
} from '../types/world';

export const PHASE_TIERS: PhaseTier[] = [
  {
    rank: 0,
    name: '无相',
    enName: 'PHASELESS',
    stageLabel: '常规碳基凡人',
    metaphor: '常规碳基生命',
    manifestation: '无超凡显相',
    lifespanScale: '10 命数（基准：100年凡人生命）',
    powerIndex: '—',
    representatives: '刘远等普通平民 / 人类互助团',
    mechanism: '未以引导法接入相力循环的普通智慧生命；在相力贫困的生朝漠，可依托沙铁火器与内燃科技抗衡大意的中低阶相师。',
    risk: '极易受高浓度相污染区、坠梦者暴乱与暗域辐射威胁。',
    color: '#7C8599'
  },
  {
    rank: 1,
    name: '残相',
    enName: 'FRACTURED PHASE',
    stageLabel: '器官移植排异期',
    metaphor: '刚把外来器官缝入经脉的排异期',
    manifestation: '无完整梦相，仅稀薄灰暗低饱和混沌雾气',
    lifespanScale: '~50 命数',
    powerIndex: '—',
    representatives: '北林区低阶相师（全城不足十人）',
    mechanism: '约 95% 新人完成引导仪式后的初始阶位。人体免疫与气血仍排异相力，存量稀薄损耗快，仅可施展基础强化与初级相术。',
    risk: '长期催动伴随低烧、经脉灼痛或精神萎靡，常需依赖安神熏香（岩檀）缓和。',
    color: '#6E8EA8'
  },
  {
    rank: 2,
    name: '满相',
    enName: 'SATURATED PHASE',
    stageLabel: '零排异稳态循环泵',
    metaphor: '第二套线粒体满功率并网运行',
    manifestation: '周身翻涌高活性浓郁混沌能量态（外区常误认高阶具象为此境）',
    lifespanScale: '~100 命数',
    powerIndex: '20',
    representatives: '越阶初入满相的林希、肖芸；各大势力常规外勤',
    mechanism: '彻底攻克排异反应，建立自循环稳态泵，消耗相力可通过气血代谢与微弱虹吸自动补满。顶级相体配型度可一步越阶直达此境。',
    risk: '过度透支稳态回环会加速神经疲劳；对多数普通相师已是常规修行的圆满终点。',
    color: '#4CC3C8'
  },
  {
    rank: 3,
    name: '清相',
    enName: 'LUCID PHASE',
    stageLabel: '细胞赋能 & 分子架构师',
    metaphor: '相力浸透全身细胞，自建专属分子折叠结构',
    manifestation: '混沌坍缩凝实为具备个人特质的具象实体梦相（古树/巨鼎/星刃等）',
    lifespanScale: '~150 命数（拟）',
    powerIndex: '100',
    representatives: '中央王国分封贵族骨干、空庭中高层、学院城核心讲师',
    mechanism: '相力穿透经脉赋能全身细胞，单凭肉体即可硬撼常规内燃火器；须亲手重构体内相力键搭建专属立体折叠体系，具象梦相可直接外放干涉现实。',
    risk: '专属折叠体系极具个人印记无法抄袭，构建失误易伤及根基。',
    color: '#66C795'
  },
  {
    rank: 4,
    name: '易相',
    enName: 'MUTABLE PHASE',
    stageLabel: '代码编程 & 哲学公理锚定',
    metaphor: '把相力键当作代码指令编写自洽程序',
    manifestation: '具象梦相千变万化，高频运转自创“稳定闭环相术”',
    lifespanScale: '~200 命数',
    powerIndex: '240',
    representatives: '锻造大师南门、肖老头（本源手术线）',
    mechanism: '将相术起手、运算、输出与余能回收咬合为无内存泄漏的稳定闭环；须对自我与世界产生哲学顿悟确立个人“相学公理”，靠苦修绝对无法硬跨。',
    risk: '自创相术若存在逻辑死循环或漏洞，会触发剧烈“编译报错”逻辑反噬撕裂经脉与脑皮层。',
    color: '#D4A853'
  },
  {
    rank: 5,
    name: '恒相',
    enName: 'CONSTANT PHASE',
    stageLabel: '完整逻辑链 & 梦相延展',
    metaphor: '在现实硬件上强行挂载个人独立操作系统',
    manifestation: '施展“梦相延展”覆写局域公理；死后不朽留存为“遗相”',
    lifespanScale: '~500 命数（恒态长生）',
    powerIndex: '480',
    representatives: '昂、参、切亚、维迦尔罗、厄尼德、后期林希与肖芸',
    mechanism: '近乎打破相力外溢衰老律、寿元数倍延长；以首尾相接的完整逻辑链覆写局部物理常识与因果，双恒相对决即残酷的哲学“逻辑驳斥”。',
    risk: '1306 年后在人类聚居地极少公开现身；后人继承恒相遗相若心智不稳，会遭“祖相的回响”逻辑同化失去自我。',
    color: '#D97B54'
  },
  {
    rank: 6,
    name: '恒相之上',
    enName: 'TRANSCENDENT PHASE',
    stageLabel: '宇宙底层代码读写权限',
    metaphor: '宇宙 Root 权限持有者',
    manifestation: '彻底脱离五相法常规标尺，举手投足牵动本源、轮回与时间线',
    lifespanScale: '~1000 命数',
    powerIndex: '破格',
    representatives: '长生者芙莱菈、终战破境紫黎、宇宙核心“初”',
    mechanism: '对“相”的本质洞若观火，彻底免疫常规梦质化侵蚀与局部生态反噬，是世俗古籍中的神话级传说境。',
    risk: '其意志与冲突直接关乎整枚残壳世界蛋的存亡与轮回重启。',
    color: '#9B87D8'
  }
];

export const FUSION_SCHOOLS: FusionSchool[] = [
  {
    id: 'fs-human',
    name: '人类之法（主流引导法）',
    region: '中央王国 / 学院城 / 戒律空庭',
    mechanism: '以棱痕爻木、空域晶打造容器诱捕自然相，服“相基”软化经脉，配《引导书》（醒神咒、曲维级引导咒组、白书生咒）导相入脉。',
    riskAndLimit: '最成熟且风险可控，但 95% 起步于残相排异期。'
  },
  {
    id: 'fs-ancestor',
    name: '先祖之法（原始强融）',
    region: '绝境特例 / 远古传承',
    mechanism: '摒弃现代辅助，纯以精神意志硬闯自然相核心夺权（如肖芸强融远构之门）。',
    riskAndLimit: '九死一生，一旦成功契合度恐怖，常可直接越阶步入满相。'
  },
  {
    id: 'fs-saint-dark',
    name: '圣 / 暗法（相种捕食）',
    region: '生朝漠 / 光落白地',
    mechanism: '借“寻相仪式”结合契合基质体种下“相种”，靠不断吞噬外界自然梦相壮大。',
    riskAndLimit: '在相力贫困的生朝漠常异化为血腥违禁的“剥相”掠夺之术。'
  },
  {
    id: 'fs-tropic',
    name: '回归线法（本源铭刻）',
    region: '南海 / 最西回归线领地',
    mechanism: '绕过常规经脉引导，以极端本源化手段将自然相直接铭刻融入血肉与灵魂底层。',
    riskAndLimit: '底层逻辑疑似与浊海部分异域相通，代价神秘且不可逆。'
  },
  {
    id: 'fs-artificial',
    name: '人工相技术',
    region: '学院城近代工业实验室',
    mechanism: '人工拼装低复杂度相力键，大幅降低入门融合门槛。',
    riskAndLimit: '安全性高，但成长上限极低、毫无规则级潜能。'
  },
  {
    id: 'fs-outer',
    name: '异域之法',
    region: '浊海 / 大地背面暗域',
    mechanism: '主大陆之外演化出的独立本源力量体系（如命宕生链生物本源、红伶族戏面情绪锚点）。',
    riskAndLimit: '无法套用常规五相法刻度，常伴随非人异化。'
  }
];

export const BRAIN_RULES: BrainRuleItem[] = [
  {
    id: 'br-materialize',
    name: '化物成真',
    tagline: '微观信息重构',
    description: '以极致清晰无破绽的想象力令虚幻相力投影转化为具备真实理化性质的实体（低阶木片幻银币，高阶凭空造物）。'
  },
  {
    id: 'br-edict',
    name: '出口成真（言灵律令）',
    tagline: '声带共振最高指令',
    description: '精神波长借声带振动与外界无序相绝对共振，赋予话语直接扭曲现实的强制执行力。'
  },
  {
    id: 'br-modeling',
    name: '大脑建模',
    tagline: '全息高并发推演',
    description: '将人脑化作立体扫描引擎，刹那解析敌人相力键分布与逻辑链，精准锁死“最小脆弱点”。'
  },
  {
    id: 'br-anomaly',
    name: '规则怪谈（扭曲逻辑场）',
    tagline: '执念凝固的局部死律',
    description: '强烈执念或恐惧与高浓度相力纠缠，在局部区域凝固出违背常理却必须绝对遵守的诡异规则。'
  }
];

export const TECH_COMPARISONS: TechComparisonItem[] = [
  {
    id: 'cmp-energy',
    dimension: '核心能源机制',
    phaseSide: '无序相经相力键如蛋白质折叠成梦相，与梦境量子级映射，面临朊相错折风险',
    techSide: '煤炭、石油（墨城双黑金）、沙铁火药，乃至从相力压缩逆推的核子物理',
    clashNote: '旧能源依赖天赋且伴随梦质化诅咒；新能源绝对稳定可量产，打破血脉垄断'
  },
  {
    id: 'cmp-logistics',
    dimension: '交通与基础设施',
    phaseSide: '坏了便无人能修的古老空间传送阵、票价高昂的相力火车',
    techSide: '燃煤车、重型内燃履带车（苍铁商联）、灰海蒸汽铁甲船、刺破穹顶的化学火箭',
    clashNote: '基础设施衰变撕裂地域联系，内燃交通与商会联合会正在重缝破碎大陆'
  },
  {
    id: 'cmp-combat',
    dimension: '博弈与战争形态',
    phaseSide: '易相闭环代码破解、恒相哲学公理驳斥、相器合一硬件加速、大脑意识规则',
    techSide: '标准化沙铁火铳、据点炮台、蚀相墨金抗相重甲、机械飞升武装',
    clashNote: '高阶相师虽强却日益隐退稀缺，工业火器让无相凡人在荒漠握有了反杀筹码'
  },
  {
    id: 'cmp-society',
    dimension: '社会生态与思潮',
    phaseSide: '白日梦惨祸、相者歧视与禁令、长生种敬畏仪轨、先王遗相祖相回响',
    techSide: '学院城百年文明之辩、阿罗城绿洲五城金融化、知识外传瞬间改写城邦生死',
    clashNote: '旧神权与王权法统动摇，理性主义与草根求生欲共同撬开新时代铁门'
  }
];

export const INITIAL_FACTIONS: Faction[] = [
  {
    id: 'fac-central',
    name: '中央王国',
    englishName: 'THE MIDREALM',
    westernProperName: 'Regnum Medium / Zentralreich',
    region: '主大陆偏东南（内/中/外三区）',
    stance: '人类主权帝国 · 法统维系',
    orientation: 'hybrid',
    summary: '初代人皇一统城邦建立的人类核心政权。内区白河王城藏先王遗相，中区诸侯割据且相者歧视森严，外区（北林区等）封闭自治。',
    coreTension: '内部政治倾轧 × 内外区/相者歧视（五十六年动荡余波、1306 闭关锁国与白日梦惨案隐患）。',
    underlyingStance: '曾经的秩序缔造者，在内耗与恐惧中艰难维系凡人基本盘，既怕超凡失控又离不开祖相庇护。',
    creatorSecretNote: '长期遭回归线以底层互助会与上层延寿残术双向渗透（1368 秋雁惨案露出冰山一角）；1426–1428 将爆发端木咺起义，1430 第六代人皇切亚中兴。',
    tags: ['三层行政', '白河王城', '先王遗相', '相者歧视'],
    color: '#C89B54',
    relatedLoreIds: ['lore-ten-factions', 'lore-creator-bible-1'],
    relatedMarkerIds: ['mk-central-capital', 'mk-beilin']
  },
  {
    id: 'fac-discipline',
    name: '戒律空庭',
    englishName: 'THE PRECEPT SKYCOURT',
    westernProperName: 'Curia Disciplinae / Aethercourt',
    region: '主大陆西北部',
    stance: '天使后裔神权 · 教改阵痛',
    orientation: 'faith',
    summary: '体表生有天然几何条纹、四肢修长的空庭人类建立。教会与世俗共治，以圣戒律军团镇守浊海防线，发行“光金”货币（100 光金 = 50 中央金币）。',
    coreTension: '宗教改革阵痛 × 血脉溯源危机（纯血天使神话动摇，教皇维迦尔罗暗推务实教改遭保守派反扑）。',
    underlyingStance: '看似高傲排外，实则正被自身“神圣纯血论”的巨大历史谎言从内部反噬。',
    creatorSecretNote: '与学院城月天使卡洛琳同源；且世代清剿的暗墟“新暗族”竟是当年封堵暗阶被冷酷遗弃的远古天使圣卫亲兄弟！',
    tags: ['几何条纹', '光金', '宗教改革', '圣戒律军团'],
    color: '#D67C65',
    relatedLoreIds: ['lore-ten-factions', 'lore-creator-bible-1'],
    relatedMarkerIds: ['mk-discipline', 'mk-turbid-sea']
  },
  {
    id: 'fac-academy',
    name: '学院城',
    englishName: 'THE FREE COLLEGIUM',
    westernProperName: 'Scholaria / Academeia',
    region: '中央王国正北 · 山间平原枢纽',
    stance: '多种族学术民主理想国',
    orientation: 'tech',
    summary: '月天使卡洛琳救下百万遗孤所建、奥利弗确立四大立城基石的独立城邦。“三大院长”共治，坐拥昂大学、南城大学与数十平方公里自然实验田。',
    coreTension: '多种族灭族血仇共存（洛亚之痛）× 相力派与科技派百年文明之辩 × 1306 闭关后的贸易寒冬。',
    underlyingStance: '明知理想国像装着火药桶的玻璃花房，仍擦干眼泪执拗地以知识为全大陆寻找不再流血的出路。',
    creatorSecretNote: '与圣族签有绝密《十项协议》；实为除失调镜界面外恒相强者比例最高的隐藏重镇！',
    tags: ['三大院长', '百年之辩', '洛亚之痛', '真理宴席'],
    color: '#4CC3C8',
    relatedLoreIds: ['lore-academy-city', 'lore-creator-bible-1'],
    relatedMarkerIds: ['mk-academy', 'mk-ac-ang']
  },
  {
    id: 'fac-tropic',
    name: '回归线',
    englishName: 'THE LINE OF RETURN',
    westernProperName: 'Tropicus / Regressia',
    region: '主大陆西南部 & 生朝漠最西草原',
    stance: '南海长生种真理教团',
    orientation: 'phase',
    summary: '信仰“宇宙本身之神”的古老多种族组织，由恒相之上最高神使芙莱菈与“六星”统御，掌握极端本源化铭刻技法，草原领地遍布沙漏方尖碑与无限竖眼。',
    coreTension: '深知宇宙奥秘引发的极致畏惧 × 因漫长寿元脱离凡人同理心滋生的极端轮回仪轨。',
    underlyingStance: '本质与学院城完全一致——同为世界真理追寻者！只是漫长寿元让他们走向宗教敬畏之路。',
    creatorSecretNote: '长期渗透中央王国（北林区肖老头亦为六星之一）；但终战面对窃取轮回权的恶神“初”，六星之首闫阑率众死战到底、悲壮正名！',
    tags: ['最高神使芙莱菈', '六星', '本源铭刻', '无限竖眼'],
    color: '#6CA6CD',
    relatedLoreIds: ['lore-ten-factions', 'lore-eosara-geo-2', 'lore-creator-bible-1'],
    relatedMarkerIds: ['mk-tropic', 'mk-west-tropic']
  },
  {
    id: 'fac-saint',
    name: '圣族',
    englishName: 'THE HALLOWED',
    westernProperName: 'Sancti · Turris Caeli',
    region: '主大陆中心偏北（通天塔）',
    stance: '隐世秘史操盘者',
    orientation: 'phase',
    summary: '双耳狭长、圣暗时期曾极度强盛的古老大族，如今绝大多数族人隐居宏伟通天塔中，掌握全大陆最接近世界本质与灭世断层的古史档案。',
    coreTension: '族群存续危机 × 掌握过多灭世秘史的沉重负担。',
    underlyingStance: '表面缩在通天塔自我封闭，实则从未退场，始终在幕后精明博弈只为在下个文明断层保住火种。',
    creatorSecretNote: '与学院城秘密签署至今生效的《十项协议》（含十年古卷互阅、禁区红线、危难救援与终末敲钟律）。',
    tags: ['通天塔', '十项协议', '灭世秘史'],
    color: '#E5C78B',
    relatedLoreIds: ['lore-ten-factions', 'lore-creator-bible-1'],
    relatedMarkerIds: ['mk-babel-tower']
  },
  {
    id: 'fac-guild',
    name: '商会联合会',
    englishName: 'FEDERATED GUILDS OF COMMERCE',
    westernProperName: 'Consortium Mercatorum',
    region: '跨大陆自由港 / 西北隘口 / 白河水运',
    stance: '跨国商业与情报润滑剂',
    orientation: 'trade',
    summary: '整合白河水运大行、生朝漠西北超远航线大商会（苍铁商联/云帆远行社）、空庭光金票号与中立贸易署的超级商业外交同盟。',
    coreTension: '绝对中立的逐利天性 × 1306 年后各国闭关锁国的生存挤压。',
    underlyingStance: '大国博弈中不可或缺的灰色中间人，靠走私、信贷、情报与密使业务维系随时崩断的世界神经。',
    creatorSecretNote: '在各国断交封锁期间暗中调度特效药、煤炭与墨城黑金；部分亡命大亨甚至暗中利用浊徒秘密传送门走私。',
    tags: ['苍铁商联', '云帆远行社', '灰色中间人'],
    color: '#D8A24A',
    relatedLoreIds: ['lore-creator-bible-1', 'lore-eosara-geo-1'],
    relatedMarkerIds: ['mk-nw-trade', 'mk-aluo']
  },
  {
    id: 'fac-new-dark',
    name: '暗墟（新暗族）与往日城',
    englishName: 'NEW UMBRAL KIN / TERR. OBSCURA',
    westernProperName: 'Cinerumbra & Civitas Pristina',
    region: '东南暗墟交界 & 大地背面暗域',
    stance: '被围攻的边缘孤族 & 永夜众生',
    orientation: 'abyss',
    summary: '正面东南泥泞暗墟徘徊着被各国世代围攻的“新暗族”；穿过垂直暗阶则是域主统御的大地背面“往日城”（旧暗族残党、红伶族、人类互助团、战败巨擘）。',
    coreTension: '世代被正面世界围攻的绝境生存 × 手握随时撬动暗阶与 001 号异变之法的禁忌筹码。',
    underlyingStance: '绝非脸谱化邪恶巢穴，大多数背面与暗墟生灵只想在酷烈无光绝境中“好好活下去”。',
    creatorSecretNote: '【顶级反转】正面新暗族体内流淌的竟是远古天使圣卫血脉！而背面域主掘出的“001号完美生命体”实为恶神“初”植入同化暗门的致命假救赎。',
    tags: ['新暗族', '天使之血', '往日城', '红伶族', '001号'],
    color: '#8E7CC3',
    relatedLoreIds: ['lore-creator-bible-1', 'lore-creator-bible-2'],
    relatedMarkerIds: ['mk-dark-ruins', 'mk-dark-stairs', 'mk-past-city']
  },
  {
    id: 'fac-turbid',
    name: '浊海 · 浊徒',
    englishName: 'TURBID DEVOTEES',
    westernProperName: 'Mare Turbidum · Secta Turbida',
    region: '浊海东部边缘与内陆暗点',
    stance: '狂热边缘拓荒教派',
    orientation: 'abyss',
    summary: '盘踞浊海东部边缘的狂热异端组织，信奉浊海本身，对浊海深处不可名状的“命宕生链”怀揣既敬畏又企图弑杀取而代之的疯狂悖论。',
    coreTension: '偏安浊海边角的不甘 × 妄图弑神“命宕生链”所需的海量陆地资源缺口。',
    underlyingStance: '游走于疯狂边缘的异端拓荒者，不断向主大陆渗透资源与诡异孢子。',
    creatorSecretNote: '数十年前便凭浊海空间折皱在生朝漠（墨城黑市/曲水地）与中央王国暗设秘密传送门，构成随时失控的“内陆浊潮”隐患！',
    tags: ['命宕生链', '秘密传送门', '内陆浊潮'],
    color: '#A95C68',
    relatedLoreIds: ['lore-outer-realms', 'lore-creator-bible-1'],
    relatedMarkerIds: ['mk-turbid-sea']
  },
  {
    id: 'fac-watchers',
    name: '失调境界面值守者',
    englishName: 'DISSONANCE WATCHERS',
    westernProperName: 'Custodes Speculi Dissonantiae',
    region: '独立高维时空 · 失调镜界面',
    stance: '直面域外虚空的孤独修士',
    orientation: 'hybrid',
    summary: '栖居于抽干色彩的独立高维时空，须通过剥离种族私心与直面多元宇宙浩瀚冲击的严酷理性试炼（如第六位值守者紫黎）。',
    coreTension: '近乎非人的严酷选拔 × 洞悉自身渺如微尘却须独抗域外虚空的极致孤独。',
    underlyingStance: '不理会陆地王朝更迭，唯一永恒使命是修补泡膜裂隙、监控域外变量与防止世界彻底失调。',
    creatorSecretNote: '密切监控自世界之外坠入蛋内的端木玖（涅芒），终战紫黎破境恒相之上直面恶神“初”。',
    tags: ['高维时空', '理性试炼', '紫黎', '抵御界外'],
    color: '#6FB1A0',
    relatedLoreIds: ['lore-outer-realms', 'lore-creator-bible-1'],
    relatedMarkerIds: ['mk-mirror-rift']
  },
  {
    id: 'fac-eosara',
    name: '生朝漠诸邦',
    englishName: 'THE DAWNWASTES POLITIES',
    westernProperName: 'Eosara',
    region: '南方次大陆 · 九大地理板块',
    stance: '数千城邦割据 · 法外荒漠',
    orientation: 'trade',
    summary: '相力贫困与火药横行的次大陆舞台：汇集游沙城（刑弼）、阿罗城与绿洲五城、双黑金墨城、灰海双港、水星城水人族、曲水地蕈族与行医会。',
    coreTension: '三千年前地脉枯竭后的极端生存竞争 × 剥相暗潮、金融绞杀与沙铁火器博弈。',
    underlyingStance: '没有空泛口号，质朴残酷只为“先活下去”，却在血与沙中守望最滚烫的凡人微光。',
    creatorSecretNote: '中南无人区埋藏 64,000 年前的珐埃超古文明断层铁证；游沙城传奇城主失踪正酝酿全漠级金融与契约风暴。',
    tags: ['游沙城', '绿洲五城', '行医会', '墨城', '珐埃古文明'],
    color: '#C97A4A',
    relatedLoreIds: ['lore-eosara-atlas', 'lore-eosara-geo-1', 'lore-eosara-geo-2'],
    relatedMarkerIds: ['mk-eosara-gate', 'mk-yousha', 'mk-aluo', 'mk-ink-city', 'mk-waterstar']
  }
];

export const INITIAL_TIMELINE: TimelineEvent[] = [
  {
    id: 'tl-64000',
    era: '史前文明断层',
    yearLabel: '约 64,000 年前',
    title: '“珐埃文明”鼎盛与骤然覆灭',
    scope: 'world',
    summary: '比第二文明起点还早出整整两万余年的超古文明遗迹现世于生朝漠中南无人区裂隙，彻底刷新近代人类文明史认知边界。',
    tags: ['珐埃文明', '文明断层'],
    relatedLoreIds: ['lore-eosara-atlas']
  },
  {
    id: 'tl-42087',
    era: '第二文明肇始',
    yearLabel: '新历前 42,087 年（文明历 1337）',
    title: '喀泰文明最早有据可查的相力利用',
    scope: 'world',
    summary: '人类先民走出无序相采集期的惨痛脑死亡与畸变，踏上仿生引导法漫长演进史。',
    tags: ['喀泰文明', '引导法起源'],
    relatedLoreIds: ['lore-power-phase']
  },
  {
    id: 'tl-30000',
    era: '第二文明中期',
    yearLabel: '约 30,000 年前',
    title: '黄金“生朝地（Eosaria）”万物竞发',
    scope: 'game',
    summary: '南方疆域河网密布、相力充盈，孕育萨达文明等璀璨古国，却也埋下多种族惨烈混战火种。',
    tags: ['生朝地', '萨达文明'],
    relatedLoreIds: ['lore-eosara-atlas']
  },
  {
    id: 'tl-3000',
    era: '地脉大枯竭',
    yearLabel: '约 3,000 年前',
    title: '多种族大战抽干地脉，“生朝漠”诞生',
    scope: 'game',
    summary: '无止境战争与禁忌相术对冲抽干南方水系与游离相力，黄金沃土化为数千城邦割据的法外荒漠。',
    tags: ['大枯竭', '生朝漠诞生'],
    relatedLoreIds: ['lore-eosara-atlas']
  },
  {
    id: 'tl-b1300',
    era: '末世灭绝大战',
    yearLabel: '约新历前 1300—前 500 年',
    title: '月天使卡洛琳八百年救赎，创立学院城',
    scope: 'world',
    summary: '月天使族唯一幸存者卡洛琳救下超百万各族遗孤并保留亡国校名；随后门生奥利弗确立独立自治、中立贸易、有教无类与自卫军四大基石。',
    tags: ['卡洛琳', '奥利弗', '学院城建城'],
    relatedLoreIds: ['lore-academy-city']
  },
  {
    id: 'tl-947',
    era: '科学相学启蒙',
    yearLabel: '新历 947—1229 年',
    title: '四大相力定律确立（守恒 / 周期 / 外溢 / 第二线粒体）',
    scope: 'world',
    summary: '希伯莱·史密斯（947）、荷俄斐德（1015）、石教授（1027）与柯莱塔（1229）相继奠定现代硬核相力物理学与生物学基石；980 年学院城获第四代人皇划拨大片科研领地。',
    tags: ['四大定律', '黄金合作期'],
    relatedLoreIds: ['lore-power-phase', 'lore-academy-city']
  },
  {
    id: 'tl-1068',
    era: '地理大发现纪元',
    yearLabel: '新历 1068—1153 年',
    title: '浮岛理论、引力实证与大地背面“暗域/暗阶”探明',
    scope: 'world',
    summary: '1068 富田与莫迪丝提出浮岛理论与扁球体多系统假说；1114 罗伯特证实引力与散乱星球轨道；1153 划定正面边境并发现东南角贯通背面的“暗阶”。',
    tags: ['富田', '罗伯特', '暗域暗阶'],
    relatedLoreIds: ['lore-cosmology-egg']
  },
  {
    id: 'tl-1170',
    era: '地理大发现巅峰与落幕',
    yearLabel: '新历 1170—1200 年',
    title: '厄尼德护航绘出精确全图；1182 古史惊变与探险陨落潮',
    scope: 'world',
    summary: '1170 恒相厄尼德护航成图并命名三大外域；1182 借《十项协议》古籍比对惊觉“古人比今人更懂世界”，引发惨烈边境探险陨落潮，1200 年后全面转向案头考据。',
    tags: ['厄尼德', '精确全图', '古史惊变'],
    relatedLoreIds: ['lore-cosmology-egg', 'lore-creator-bible-1']
  },
  {
    id: 'tl-1250',
    era: '乱世脱钩期',
    yearLabel: '新历 1250—1306 年',
    title: '中央王国五十六年无政府大动荡',
    scope: 'world',
    summary: '第四代人皇陨落后中土陷入长达五十六年混战，古老空间传送阵大多损毁无人能修；学院城凭奥利弗自卫军艰难自保，催生独立“学院城人”认同。',
    tags: ['五十六年动荡', '传送阵损毁'],
    relatedLoreIds: ['lore-academy-city']
  },
  {
    id: 'tl-1306',
    era: '时代范式拐点',
    yearLabel: '新历 1306—1320s',
    title: '第五代人皇闭关、高阶相师隐退、内燃崛起与百年之辩',
    scope: 'world',
    summary: '中央王国排斥学院城并收紧外交，白日梦惨祸与坠梦者引爆民间相者歧视；化石内能借万年工程直觉强势迈入内燃初期，学院城爆发“相力 vs 科技百年文明之辩”。',
    tags: ['新历1306', '内燃崛起', '百年之辩'],
    relatedLoreIds: ['lore-era-tech', 'lore-academy-city']
  },
  {
    id: 'tl-1368',
    era: '暗流渗透节点',
    yearLabel: '新历 1368 年',
    title: '秋雁惨案与辉城石碑弥鲸双目失踪',
    scope: 'novel',
    summary: '箭矢同时带有王庭秘卫工艺与回归线手法，暴露回归线常年向中央王国高层与底层双向宗教渗透的冰山一角。',
    tags: ['秋雁惨案', '宗教渗透'],
    creatorSecret: true,
    relatedLoreIds: ['lore-creator-bible-1']
  },
  {
    id: 'tl-1424',
    era: '公共历史锚点 1',
    yearLabel: '新历 1424 年',
    title: '北林区“远构之门”现世，长篇史诗启幕',
    scope: 'novel',
    summary: '偏远外区北林区现世《永相录》第七位多元梦相“远构之门”。肖芸以先祖之法强融，白亭发现引荐，林希与肖芸卷入学院城与回归线暗流。',
    tags: ['新历1424', '北林区', '远构之门'],
    relatedLoreIds: ['lore-novel-structure']
  },
  {
    id: 'tl-1426',
    era: '公共历史锚点 2',
    yearLabel: '约新历 1426—1428 年',
    title: '“白日梦”黑幕泄露、坠梦者暴乱与端木咺起义',
    scope: 'novel',
    summary: '禁忌强制致梦实验丑闻彻底引爆中区相者大清洗、端木咺起义与学院城两大学派剧烈决裂。',
    tags: ['白日梦黑幕', '端木咺起义'],
    creatorSecret: true,
    relatedLoreIds: ['lore-dual-architecture']
  },
  {
    id: 'tl-1430',
    era: '公共历史锚点 3',
    yearLabel: '约新历 1430 年前后',
    title: '第五代人皇崩逝，第六代人皇切亚扛旗中兴',
    scope: 'novel',
    summary: '王城内乱后切亚以恒相之姿登基中兴，所有散落各处的群像支线被迫因时代巨变汇聚，直面终局大劫。',
    tags: ['切亚登基', '群像汇聚'],
    creatorSecret: true,
    relatedLoreIds: ['lore-dual-architecture']
  }
];

export const GAME_FEATURES: GameFeatureCard[] = [
  {
    id: 'gf-1',
    index: '01',
    title: '三层嵌套地图 · 一图三用',
    tagline: '《骑砍》山川走廊 × 《群星》耗时行军 × 《文明6》三层战争迷雾',
    highlights: [
      '高大红岩山脊与曲水毒瘴实打实遮挡战略视线',
      '强行踏入迷雾踩出永久虚线秘径，图纸可高价卖给游沙城暴富',
      '同一张 2D 城内地图打通逛街踩点、网格拍建筑经营与原地攻守城战'
    ]
  },
  {
    id: 'gf-2',
    index: '02',
    title: '活体 NPC 社会与高压谈判桌',
    tagline: '你走过的路，就是主线',
    highlights: [
      'NPC 职业、性格与当下行动初始隐藏于信息迷雾',
      '核心 NPC 拥有独立命运演化与实时情报传播网',
      '政商交锋切入逻辑推理、情报筹码与人文情商博弈桌'
    ]
  },
  {
    id: 'gf-3',
    index: '03',
    title: '原创“可见挂饰”博弈系统',
    tagline: '真正的“财不露白”与钓鱼执法',
    highlights: [
      '2–3 个外部挂饰栏：金块、行医会铜铃、勋章与古奇物肉眼可见',
      'NPC 结合眼力、情报网与你方威慑力实时决定巴结、求购或尾随明抢',
      '可刻意“装穷”过关，或孤身挂满金块设局反杀'
    ]
  },
  {
    id: 'gf-4',
    index: '04',
    title: '双线成长 × 政治双树 × 知识外传',
    tagline: '把你的技术交出去，亲眼看它改写绿洲五城与阿罗城盘口',
    highlights: [
      '沙铁火器/内燃科技树 vs 伴随梦质化风险的梦相相力树',
      '政策树与文化树：打造高文化引力据点或随游沙城纯游牧',
      '出售/赠予/泄露带毒图纸：净水技术逆转阿罗城盘口，卖枪武装未来沙匪'
    ]
  },
  {
    id: 'gf-5',
    index: '05',
    title: '“一核多态”2D 即时带暂停战场',
    tagline: '外交周旋失败后的五种高张力战术形态',
    highlights: [
      '大地图遭遇可先规避或进入立绘跑团多分支交涉',
      '野外掩体遭遇、己方塔防、反攻城暗道奇袭、多纵道守夜与 1v1 心理单挑',
      '生朝漠相力自然恢复暴跌 70%，倒逼火铳与相力精算配合'
    ]
  },
  {
    id: 'gf-6',
    index: '06',
    title: '死亡碎梦残卷与专属《荒漠行纪》',
    tagline: '绝境救援网、双栖跨卷暗线彩蛋与网状复合多结局',
    highlights: [
      '陨落触发厚涂版画风死亡碎片 CG，窥见小说正传与背面往日城蛛丝马迹',
      '南极城/墨城深井埋藏《编号001草稿》《残破朱红戏面》等高能彩蛋',
      '通关动态回放全流程足迹，生成独一无二的个人编年史《荒漠行纪》'
    ]
  }
];

export const DEFAULT_CUSTOM_MODULES: CustomWorldModule[] = [
  {
    id: 'mod-multiverse-rules',
    title: '多元宇宙外规则四要素与“内内规则”破局铁律',
    category: '至高宇宙法则',
    badge: '上帝密级',
    summary: '命数 ⇌ 熵 ⇌ 维数 ⇌ 存在性四大元要素编织外规则；守外不守内解释端木玖与命宕生链，编程语言套娃逻辑完美闭环终局斩“初”。',
    bullets: [
      '世界蛋五大生命周期：胚泡期 → 全壳期 → 残壳/破窗期（寻梦大地）→ 孵化/裂变期 → 死壳化石期',
      '三级泡域：高位泡（理线者/世界线梭）→ 中位泡（中层缸/穹破坠落）→ 低位泡（灵梦世界/失调镜界面贴壁）',
      '芙莱菈“恒相之上”黄金判据：不看相力总量，唯看能否在内规则约束下洞察并撬动外规则',
      '林希经“无限推演”在内规则中编译出更高自由度的“内内规则”；紫黎借涅芒直视外规则重铸新内规则投影“另一条世界线”',
      '全项目视觉铁律：天使一族为极度皙白皮肤 + 背部天生华美双翼状纹式（严禁画成鸟人肉翼！）'
    ],
    accentColor: '#E63928',
    sourceFile: '2026-12/多元宇宙设定全案 & 卷四终卷.md',
    creatorSecret: true
  },
  {
    id: 'mod-ten-protocols',
    title: '圣族与学院城《十项协议》核心条款',
    category: '创作者绝密制约网',
    badge: '上帝密级',
    summary: '解释圣族为何表面封闭通天塔、却始终与学院城维持跨纪元绝密默契的五项关键条款。',
    bullets: [
      '第一项（古卷有限互阅权）：每十年互换远古秘史抄本与当代物理成果（直接引发 1182 古史惊变）',
      '第三项（学派禁区红线）：严禁活体强制致梦与私启暗阶，违者切断支持并武力清剿',
      '第五项（中立通道与庇护）：学院城庇护圣族流亡幼裔，危难时通天塔开启古老空间屏障救援',
      '第八项（共同缄默）：严密封锁近古战争末期“天使族与暗族血脉纠葛”原始档案',
      '第十项（终末敲钟律）：蛋核现异端孵化波动或守恒崩溃时，双方无条件合流共赴终战'
    ],
    accentColor: '#E5C78B',
    sourceFile: '寻梦大地A/3.1.0.创作者文件md.md',
    creatorSecret: true
  },
  {
    id: 'mod-001-perfect',
    title: '“001 号完美生命体”五大奇迹与同化真相',
    category: '创作者终局核心',
    badge: '上帝密级',
    summary: '源自暗阶最深处不朽尸体与恶神“初”灵魂印记的相力异变之法——以“零副作用救赎”包装的灵魂同化陷阱。',
    bullets: [
      '表面根治五大绝症：零排异、不再梦质化、打破外溢衰老并免疫暗域辐射、无编译报错、近乎永生',
      '底层偷梁换柱：用“初”的标准化灵魂印记替换宿主自我梦境模块，剥夺“做自己的梦”的权利',
      '终局暗门：一旦“初”苏醒，所有完美异变者（含域主与叛徒天才玄）瞬间沦为同化兵锋与传感器',
      '战力克制闭环：因全员照抄 001 号统一标准化代码，被隐世恒相参的“大袪言术”精准归零瘫痪'
    ],
    accentColor: '#C29DFF',
    sourceFile: '寻梦大地A/3.1.2创作者文件md.md',
    creatorSecret: true
  },
  {
    id: 'mod-pastcity-five',
    title: '大地背面“往日城”五大居民生态群像',
    category: '大地背面风土',
    badge: '上帝密级',
    summary: '摒弃脸谱化妖魔巢穴：永夜苦寒之地中五类来历迥异、只求“好好活下去”的破碎灵魂。',
    bullets: [
      '正面逃亡者：攥着正面铜币与干枯麦穗，靠卖正面手艺与情报在棚户区求生',
      '旧暗族残党：近古战败原生暗族正统，老派长老执着复仇而新生代疲于征战',
      '红伶族：体覆暗红瓷釉纹理戴微笑戏面，以不息戏剧锚定神智，朱红戏楼亦作记忆交易',
      '孤立人类互助团：不知如何坠落的脆弱凡人，凭老式破挂钟硬划昼夜，教孩子写“太阳/麦田/春天”',
      '第二文明战败者：鹰族等灭绝霸主末代易相/恒相巨擘隐居深渊，连域主亦须礼让三分'
    ],
    accentColor: '#9B87D8',
    sourceFile: '寻梦大地A/3.1.2创作者文件md.md',
    creatorSecret: true
  },
  {
    id: 'mod-eosara-climate',
    title: '生朝漠“气候悖论”与绿洲五城霸权网络',
    category: '生朝漠地理机制',
    badge: '硬核地缘',
    summary: '以富田三大环流硬核自洽西南酷热雨林与东南阴冷灰海并存的奇观，并勾勒阿罗城控股五城的金融帝国。',
    bullets: [
      '西南“赤浊暖流”释放废热与水汽 → 催生炽热红树林、水人族水星城与曲水毒沼雨林',
      '东南“灰潮寒流”来自暗墟衰变寒潮 → 强行镇压冷却浊海，造就阴冷铅灰却最适宜铁甲船航行的黄金海区',
      '阿罗城绿洲五城分工：沃穗（粮仓做空）、彩帷（销金洗钱）、铜炉（墨金兵工）、砾转（破产赌徒苦役）、碑林（信用审计）',
      '东北白镜泽规则恐怖：水深不足 1m + 浓雾导致天地白化、足迹归零与罗盘失灵'
    ],
    accentColor: '#D97B54',
    sourceFile: '寻梦大地A/1.2.3.1 & 1.2.3.2.md'
  },
  {
    id: 'mod-plural-ranks',
    title: '《永相录》多元梦相已知排位 & 虚空星海奇观库',
    category: '彩蛋与星海档案',
    badge: '冰山原则 1%',
    summary: '记录《永相录》已揭晓的三尊自然演化巅峰梦相，以及遵循“宇宙很大，但绝不会无趣”的虚空巨兽与巨构彩蛋库。',
    bullets: [
      '多元梦相第 4 位：浊海之心（Cor Maris Turbidi）—— 偷师命宕生链进化机制的浊海风暴源头',
      '多元梦相第 7 位：远构之门（Porta-VII / Janua）—— 肖芸先祖之法强融，终战穿梭瞥见世界蛋外',
      '多元梦相第 8 位：刑弼（Khembir, Pactum）—— 绝对契约活体巨兽，背负生朝漠游沙城环行沙海',
      '虚空巨兽与巨构：贯生衔尾蛇（引发中层缸穹破）、拾光水母、牧泡鲸群、千蛋回廊、维幕钟摆、倒流瀑布星云'
    ],
    accentColor: '#2CC4CB',
    sourceFile: '2026-12/多元宇宙设定全案 & 卷四终卷.md'
  },
  {
    id: 'mod-visual-palettes',
    title: '五大文明区域视觉美学色板与声音符号',
    category: '双栖美术指导',
    badge: '小说 × 游戏',
    summary: '统一长篇小说画面感与独立游戏美术概念设计的感官锚点词库。',
    bullets: [
      '中央王国：青灰砖石、白河水雾、黑烟煤灰、黄铜钢笔、红牡丹屏风与老式油灯',
      '戒律空庭：高饱和洁白织物、体表几何条纹、冷冽光金与哥特律法秩序感',
      '学院城：暖黄铜精密仪器、玻璃培养皿、翡翠实验林地、铁灰蒸汽管道与彩绘玻璃',
      '生朝漠：厚涂油画赭红大漠、游沙城素白长袍、阿罗城彩绸汇牌、墨城油烟与素月斋药箱铜铃',
      '光落白地 / 暗域：高曝光惨白巨构废墟 / 荧光渊液、红伶族朱红灯火与破挂钟滴答声'
    ],
    accentColor: '#4CC3C8',
    sourceFile: '寻梦大地A/exa-架构.md'
  }
];
