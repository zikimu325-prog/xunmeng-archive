import type { PlaceNameEntry } from '../types/world';

export const PLACE_NAME_DICTIONARY: PlaceNameEntry[] = [
  // 全局与核心概念
  {
    id: 'nm-somniterra',
    regionGroup: 'global',
    zhName: '寻梦大地',
    englishGloss: 'The Dreamseeking Lands / Realm of Dreams',
    westernProper: 'Somniterra / Terra Somnia',
    etymology: '拉丁语 Somnium（梦）+ Terra（大地），简短霸气，适合作为 IP 与游戏英文主标题。'
  },
  {
    id: 'nm-oneiria',
    regionGroup: 'global',
    zhName: '灵梦世界（高维视角）',
    englishGloss: 'The Oneiric Sphere',
    westernProper: 'Oneiria / Aether-Somnium',
    etymology: '古希腊语 Oneiros（梦境之神/梦域），体现高维观测者的抽离视角。'
  },
  {
    id: 'nm-phasma',
    regionGroup: 'global',
    zhName: '相 / 梦相',
    englishGloss: 'Phasma / Dream-Aspect',
    westernProper: 'Phasma / Eidolon',
    etymology: '古希腊语 Phasma（显象/幽影）或 Eidolon（意象/具象虚影）。'
  },

  // 生朝漠全境
  {
    id: 'nm-eosaria',
    regionGroup: 'eosara',
    zhName: '生朝地（三万年前古称）',
    englishGloss: 'The Dawnlife Cradle',
    westernProper: 'Eosaria / Sol-Vita',
    etymology: '古希腊语 Eos（朝阳）+ 丰饶地名后缀 -aria，意为生命与朝阳升起之土。'
  },
  {
    id: 'nm-eosara',
    regionGroup: 'eosara',
    zhName: '生朝漠（无边荒漠）',
    englishGloss: 'The Dawnwastes',
    westernProper: 'Eosara',
    etymology: '古希腊语 Eos（朝阳）+ Sahara（无边大漠），仅凭一音之变承接古称 Eosaria 的沧桑演变。'
  },
  {
    id: 'nm-alba-vaga',
    regionGroup: 'eosara',
    zhName: '游沙城',
    englishGloss: 'Driftsand / The Wandering Whitecity',
    westernProper: 'Alba Vaga',
    etymology: '拉丁语 Alba（素白，呼应白衣游商）+ Vaga（漫游/漂泊），副标可印 ALBA VAGA · VIII。'
  },
  {
    id: 'nm-khembir',
    regionGroup: 'eosara',
    zhName: '刑弼（多元梦相第八位）',
    englishGloss: 'The Covenant Leviathan',
    westernProper: 'Khembir / Xinbi, Pactum',
    etymology: '西域/波斯感硬朗辅音转写 + 拉丁语 Pactum（神圣契约）。'
  },
  {
    id: 'nm-aloro',
    regionGroup: 'eosara',
    zhName: '阿罗城',
    englishGloss: 'City of Aloro',
    westernProper: 'Aloro / Alorio',
    etymology: '贴合中文发音，且在意大利/西班牙语中暗嵌 Oro（黄金），宛如荒漠威尼斯金融帝国。'
  },
  {
    id: 'nm-pentapolis',
    regionGroup: 'eosara',
    zhName: '绿洲五城（统称）',
    englishGloss: 'The Five Oasis-Polis / The Pentapolis',
    westernProper: "Pentapolis d'Aloro",
    etymology: '古希腊/拉丁史学词 Pentapolis（五城同盟），涵盖沃穗、彩帷、铜炉、砾转、碑林五城。'
  },
  {
    id: 'nm-inkhold',
    regionGroup: 'eosara',
    zhName: '墨城（黑金之城）',
    englishGloss: 'Inkhold / The Blackgold Citadel',
    westernProper: 'Atrum-Aurum / Moru-Nox',
    etymology: '拉丁语 Atrum（漆黑墨色）+ Aurum（黄金），直击工业石油与超凡蚀相墨金双黑金意象。'
  },
  {
    id: 'nm-mons-silens',
    regionGroup: 'eosara',
    zhName: '栖云圣城（东北高山城）',
    englishGloss: 'Cloudrest Sanctum / Highspire',
    westernProper: 'Nubecula / Mons Silens',
    etymology: '拉丁语 Mons Silens（静默圣山），呼应静光教派远眺光落白地巨构、登高避浊的清苦神圣感。'
  },
  {
    id: 'nm-white-mirror',
    regionGroup: 'eosara',
    zhName: '白镜泽（迷雾浅水石漠）',
    englishGloss: 'The Pale Mirrorflats / Fogshallows',
    westernProper: 'Speculum Caliginis / Alba-Stagnum',
    etymology: '拉丁语“迷雾之镜 / 苍白浅泽”，凸显水深不足 1m、水天一色白化迷失的诡谲。'
  },
  {
    id: 'nm-polus-australis',
    regionGroup: 'eosara',
    zhName: '南极城',
    englishGloss: 'Southpole Bastion / Australis Hold',
    westernProper: 'Polus Australis / Nantyr',
    etymology: '拉丁天文学经典词 Polus Australis，搭配阴冷灰海极具大航海边疆堡垒质感。'
  },
  {
    id: 'nm-portus-ferreus',
    regionGroup: 'eosara',
    zhName: '西铁港',
    englishGloss: 'Westiron Harbor / Ironanchor Port',
    westernProper: 'Portus Ferreus / Ferrum-West',
    etymology: '拉丁语“铁锚之港”，厚重、生锈、充满蒸汽铁甲打捞船与高炉轰鸣感。'
  },
  {
    id: 'nm-palus-meandra',
    regionGroup: 'eosara',
    zhName: '曲水地 & 蕈族',
    englishGloss: 'Meandermire & The Mycelians',
    westernProper: 'Palus Meandra & Mycelii',
    etymology: '古希腊语 Maiandros（曲流河）+ 拉丁 Palus（毒沼）；Mycelii 源自菌丝生物学词根。'
  },
  {
    id: 'nm-aquastella',
    regionGroup: 'eosara',
    zhName: '水星城 & 水人族',
    englishGloss: 'Waterstar & The Tideborn',
    westernProper: 'Aquastella & Pelagii / Aquarii',
    etymology: '拉丁语 Aqua（水）+ Stella（星辰），还原红树林浅海夜间发光微藻星海奇观。'
  },
  {
    id: 'nm-medici',
    regionGroup: 'eosara',
    zhName: '行医会',
    englishGloss: 'The Itinerant Healers / Order of the Brass Bell',
    westernProper: 'Medici Errantes',
    etymology: '拉丁语“漫游医者”，呼应素月斋药箱行走时清脆平稳的铜铃声。'
  },
  {
    id: 'nm-phaea',
    regionGroup: 'eosara',
    zhName: '萨达 / 奎呋陀 / 珐埃（古文明）',
    englishGloss: 'Sadaean / Ruins of Qufutho / The Phaëan Rift',
    westernProper: "Saddah / Qufutho / Phaëa (Pha'ei)",
    etymology: 'Saddah 具纳巴泰石窟古韵；Phaëa 源自古希腊 Phaos（太初之光），带分音符凸显 64,000 年前文明断层异质感。'
  },

  // 主大陆七大势力与城邦
  {
    id: 'nm-midrealm',
    regionGroup: 'mainland',
    zhName: '中央王国',
    englishGloss: 'The Central Kingdom / The Midrealm',
    westernProper: 'Regnum Medium / Zentralreich',
    etymology: '外交文书用拉丁 Regnum Medium，日常可用厚重的日耳曼/古英语风 The Midrealm。'
  },
  {
    id: 'nm-nordwald',
    regionGroup: 'mainland',
    zhName: '北林区 / 王城 / 白河',
    englishGloss: 'Northwood / Sanctum City / The White River',
    westernProper: 'Nordwald / Alba-Riva (Sanctograd) / Albafluss',
    etymology: '德语与拉丁混搭，兼具老旧红木、煤烟工业感与帝国大河厚重味。'
  },
  {
    id: 'nm-curia',
    regionGroup: 'mainland',
    zhName: '戒律空庭 & 光金',
    englishGloss: 'The Precept Skycourt & Lumen-Gold',
    westernProper: 'Curia Disciplinae & Luxaur',
    etymology: '教会拉丁语“教廷戒律之庭”与光金 Luxaur（Lux 光 + Aurum 黄金）。'
  },
  {
    id: 'nm-scholaria',
    regionGroup: 'mainland',
    zhName: '学院城（昂大学 / 南城大学）',
    englishGloss: 'Academy City / The Free Collegium',
    westernProper: 'Scholaria (Universitas Ang / Universitas Australis)',
    etymology: '拉丁学术城邦后缀，典雅独立，充满精密实验室与文献气息。'
  },
  {
    id: 'nm-sancti',
    regionGroup: 'mainland',
    zhName: '圣族 & 通天塔',
    englishGloss: 'The Hallowed & The Sky-Spire',
    westernProper: 'Sancti & Turris Caeli',
    etymology: '古典拉丁语，象征古老、封闭与直指苍穹的文明傲骨。'
  },
  {
    id: 'nm-tropicus',
    regionGroup: 'mainland',
    zhName: '回归线',
    englishGloss: 'The Tropic / The Line of Return',
    westernProper: 'Tropicus / Regressia',
    etymology: '绝妙双关：既指地理回归线，又暗喻拉丁语 Regressus（宇宙轮回回归）。'
  },
  {
    id: 'nm-luxcadia',
    regionGroup: 'mainland',
    zhName: '光落白地',
    englishGloss: 'The Lightfall Wastes',
    westernProper: 'Luxcadia',
    etymology: '拉丁语 Lux（光）+ Cadere（坠落）+ 地域后缀 -ia，充满古战场废土史诗感。'
  },
  {
    id: 'nm-skarstrand',
    regionGroup: 'mainland',
    zhName: '棱痕爻岸',
    englishGloss: 'The Runescarred Coast',
    westernProper: 'Skarstrand / Litus Prismatis',
    etymology: '古诺斯语 Skar（棱痕/裂口）+ Strand（海岸），冷冽苍茫。'
  },

  // 大地背面、三大外域与高维时空
  {
    id: 'nm-terra-obscura',
    regionGroup: 'outer',
    zhName: '暗域 / 暗墟 / 往日城 / 暗阶',
    englishGloss: 'The Underside / Umbral Ruins / Yesterhold / Abyssal Stairs',
    westernProper: 'Terra Obscura / Cinerumbra / Civitas Pristina / Scalae Obscurae',
    etymology: '冷峻天文学拉丁术语，直指扁球体背阴面与贯通地壳的禁忌阶梯。'
  },
  {
    id: 'nm-mare-turbidum',
    regionGroup: 'outer',
    zhName: '浊海 / 散乱星球 / 命宕生链',
    englishGloss: 'The Turbid Sea / Drifting Shards / Abysmal Bio-Chain',
    westernProper: 'Mare Turbidum / Astra Errantia / Catena Vitae',
    etymology: 'Mare（古典星海称谓）+ Astra Errantia（流浪星辰）+ Catena Vitae（生物恐怖锁链）。'
  },
  {
    id: 'nm-hyperborea',
    regionGroup: 'outer',
    zhName: '北境（极北冰原）',
    englishGloss: 'The Northreach / Far Frost',
    westernProper: 'Hyperborea / Borealis',
    etymology: '古希腊神话中的极北极寒尽头，呼应时空紊乱带与大恐怖。'
  },
  {
    id: 'nm-chasma-apeiron',
    regionGroup: 'outer',
    zhName: '远曳渊',
    englishGloss: 'The Far-Wake Abyss',
    westernProper: 'Chasma Apeiron',
    etymology: '古希腊语 Chasma（裂渊）+ Apeiron（阿那克西曼德“无定/宇宙本源”）。'
  },
  {
    id: 'nm-speculum',
    regionGroup: 'outer',
    zhName: '失调镜界面',
    englishGloss: 'The Dissonant Mirrorplane',
    westernProper: 'Speculum Dissonantia',
    etymology: '拉丁语 Speculum（镜面）+ Dissonantia（不协和/失调），极简纯理性的高维意境。'
  }
];

export const EOSARA_NAMING_POOLS = {
  /** 体系甲：希腊 / 埃及风情（古生朝遗民系） */
  systemA: {
    male: [
      { zh: '阿蒙涅斯', en: 'Amunnes', role: '阿罗城大投资人 / 长老' },
      { zh: '赫拉克', en: 'Herak', role: '老练沙匪首领' },
      { zh: '赛特昂', en: 'Seton', role: '游沙城白衣契约执事' },
      { zh: '卡拉米斯', en: 'Karamis', role: '古遗址守望者' },
      { zh: '托勒弥', en: 'Ptolemi', role: '绿洲五城大账房' },
      { zh: '奥西尔', en: 'Osir', role: '绿洲商队领队' },
      { zh: '尼罗恩', en: 'Niron', role: '内流河水闸承包商' },
      { zh: '帕里斯', en: 'Parris', role: '黑市古董贩子' },
      { zh: '梅涅斯', en: 'Menes', role: '火铳赏金猎人' },
      { zh: '达米安', en: 'Damian', role: '红岩走廊斥候' }
    ],
    female: [
      { zh: '赫利俄娜', en: 'Heliona', role: '游沙城白衣情报商' },
      { zh: '奈菲尔', en: 'Nefer', role: '行医会女药师' },
      { zh: '卡珊德', en: 'Kassand', role: '栖云圣城静光祭司' },
      { zh: '伊希娅', en: 'Isia', role: '水星城珍珠贸易使' },
      { zh: '阿斯特拉', en: 'Astra', role: '碑林城首席审计官' },
      { zh: '塞赫美', en: 'Sekhmet', role: '阿罗城武装清算队长' },
      { zh: '忒弥娅', en: 'Themia', role: '绿洲女城主' },
      { zh: '佩特拉', en: 'Petra', role: '红岩峡谷向导' },
      { zh: '蕾拉妮', en: 'Leilani', role: '彩帷城谍报花魁' },
      { zh: '萨菲娅', en: 'Saphia', role: '沙铁工坊女枪匠' }
    ],
    origins: ['阿罗的', '游沙城的', '墨城的', '赤沙镇的', '西铁港的', '碑林城的', '白镜泽边缘的']
  },
  /** 体系乙：中/日架空复姓 + 英伦短名（流亡世家与商贸新贵系） */
  systemB: {
    surnamesHan: [
      '端木', '司空', '南宫', '长孙', '宇文', '拓跋', '素月', '沧溟', '青岚',
      '墨羽', '玄戈', '听风', '白露', '闻人', '公冶', '沉沙', '晏明'
    ],
    surnamesWa: [
      '上杉', '月见', '雾岛', '风间', '神崎', '白石', '浅仓', '星野',
      '久远寺', '御影', '苍井', '黑羽', '时雨', '西园寺', '东云'
    ],
    givenMale: [
      '亚瑟', '奥利弗', '埃德温', '亨利', '休伯特', '科林',
      '迈尔斯', '加文', '菲利普', '温斯顿', '罗宾', '诺亚'
    ],
    givenFemale: [
      '夏洛特', '克莱尔', '艾莉丝', '薇薇安', '艾米丽', '诺拉',
      '海伦', '格蕾丝', '莉莉安', '奥黛丽', '露西', '伊芙琳'
    ],
    featuredExamples: [
      { name: '墨羽·温斯顿', en: 'Moyu Winston', desc: '墨城臭名昭著的地下黑金掮客，穿着沾满机油的毛呢马甲，袖口藏着古东方袖箭。' },
      { name: '月见·夏洛特', en: 'Tsukimi Charlotte', desc: '西北超远航线大商会年轻女执事，举止如伦敦淑女，谈军火利润冷血如刀。' },
      { name: '司空·奥利弗', en: 'Sikong Oliver', desc: '隐居东北高山神殿的流亡学者，痴迷测绘迷雾浅水石漠边界。' },
      { name: '久远寺·克莱尔', en: 'Kuonji Claire', desc: '南极城驻港海事工程师，终年顶着阴冷灰海寒风调试蒸汽铁甲船。' },
      { name: '苍岚·迈尔斯', en: 'Canglan Miles', desc: '混迹中东部内流河畔的自由赏金猎人，腰悬玄钢短刀与自制转轮沙铁铳。' }
    ]
  }
};

export interface LanguageSystemEntry {
  id: string;
  polity: string;
  spoken: string;
  script: string;
  dialects: string;
  highlights: string;
}

/**
 * 五大势力语言体系与书写文字谱系（整理自补充 DOCX《世界观设定粗略版》，标注为早期草案参考）
 */
export const LANGUAGE_SYSTEMS_DRAFT: LanguageSystemEntry[] = [
  {
    id: 'lang-central',
    polity: '中央王国',
    spoken: '王国语（融合古人类语与圣族语，动词体现尊卑）',
    script: '辉纹字（100+单结构复杂会意文，高阶官书用金相墨）',
    dialects: '北境缄默语（喉音极简，“烬”=相力）/ 东南海疆双关语（“船”暗喻逃离命运）',
    highlights: '笔画本身蕴含相力流动轨迹，方言与地域民俗高度绑定。'
  },
  {
    id: 'lang-discipline',
    polity: '戒律空庭',
    spoken: '圣律语（双音节敬语“云恩/冰怒”，严格神-人-物语序）',
    script: '32 符冰凌文字（尖锐交错，刻于特制冰石板）',
    dialects: '宗教典籍专用“云相墨水”书写，月光下浮现隐藏祷文',
    highlights: '高度森严的礼制与神权秩序直接内嵌在语法与书写媒介里。'
  },
  {
    id: 'lang-academy',
    polity: '学院城',
    spoken: '理言（源自数理术语如“熵变/弦跃”，否定情感修饰）',
    script: '万识码（二进制-象形混合字）+ 思维速记晶片',
    dialects: '东部流云港“数据密语”（以学术论文摘要加密黑市代号）',
    highlights: '理言已在试读稿第 005 章实装（白亭腕式仪紧急汇报昂繁宿）。'
  },
  {
    id: 'lang-tropic',
    polity: '回归线',
    spoken: '碎片化口语 + 手势比划（反抗组织暗学王国语）',
    script: '坍缩文（13 种核心符号，组词呈宇宙爆炸状辐射变形）',
    dialects: '底层平民常用简化替代体，高阶教义晦涩难辨',
    highlights: '符号形态直观呼应组织“轮回坍缩与宇宙重创”的深层信仰。'
  },
  {
    id: 'lang-eosara',
    polity: '生朝漠',
    spoken: '卡泰语系 & 新城语系（沙喉语 / 潮音语 / 蕈语）',
    script: '傩相城 28 字母圆润“灼沙文” / 灿金地楔形象形文与简化体',
    dialects: '傩相城通用王国语与圣律语；灿金地知识分子随旅游兴起兼通王国语',
    highlights: '凸显数千城邦语言混杂、商贸驱动双语并存的乱世荒漠肌理。'
  }
];
