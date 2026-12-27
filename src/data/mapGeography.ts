/**
 * 四层舆图专属地理手绘要素蓝图（山脉脊线、河流干支、森林、沙丘、毒沼、红树林、巨构遗址、海域波纹与古图铭牌）
 * 所有坐标严格对齐 1200 × 780 标准地图坐标系，不含任何创作者密级剧透词条。
 */

export type Pt = [number, number];

export interface LandPolygonSpec {
  id: string;
  points: Pt[];
  /** 分形迭代轮数（越大海岸线越曲折） */
  subdivisions?: number;
  /** 海岸线粗糙度（0.08–0.28） */
  roughness?: number;
  /** 羊皮古卷水彩填充 */
  parchmentFill: string;
  /** 星穹铜版暗夜水彩填充 */
  copperFill: string;
  /** 是否绘制沿岸多层平行铜版海浪纹 */
  waterline?: boolean;
  /** 是否为海域/暗渊洼地（无外圈海浪） */
  isWaterOrVoid?: boolean;
  /** 是否为中世纪城邦石垣（绘制双线城墙与微缩菱堡） */
  isCityWall?: boolean;
}

export interface SeaWashSpec {
  cx: number;
  cy: number;
  r: number;
  parchmentColor: string;
  copperColor: string;
}

export interface MountainChainSpec {
  points: Pt[];
  /** 峰群尺度 0.7–1.6 */
  scale?: number;
  /** 密度 0.7–1.4 */
  density?: number;
  /** 是否带雪顶/寒峰或冷峻岩石质感 */
  variant?: 'alpine' | 'dry' | 'crag' | 'ice';
}

export interface RiverSpec {
  points: Pt[];
  widthStart?: number;
  widthEnd?: number;
  glow?: boolean;
}

export interface BiomeClusterSpec {
  kind:
    | 'forest-deciduous'
    | 'forest-pine'
    | 'dunes'
    | 'marsh'
    | 'mangrove'
    | 'steppe'
    | 'ruins'
    | 'mist-basin'
    | 'city-blocks'
    | 'farm-plots'
    | 'fissure';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  density?: number;
  angle?: number;
}

export interface CurvedRegionLabelSpec {
  text: string;
  sub?: string;
  points: Pt[];
  size?: number;
  italic?: boolean;
}

export interface MythicGarnishSpec {
  kind: 'leviathan' | 'planets' | 'ship' | 'obelisk-ring' | 'sky-oculus' | 'abyss-spiral';
  x: number;
  y: number;
  scale?: number;
}

export interface MapGeographyBlueprint {
  mapId: string;
  seed: number;
  /** 海洋/底面类型，影响水彩底调 */
  backdropKind: 'ocean' | 'abyss' | 'continental' | 'valley';
  cartouche: {
    x: number;
    y: number;
    title: string;
    latin: string;
    credit: string;
    seal: string;
    scaleText: string;
  };
  compass: { x: number; y: number; radius: number };
  rhumbOrigins: Pt[];
  seaWashes?: SeaWashSpec[];
  landmasses: LandPolygonSpec[];
  mountains: MountainChainSpec[];
  rivers: RiverSpec[];
  biomes: BiomeClusterSpec[];
  regionLabels: CurvedRegionLabelSpec[];
  garnishes: MythicGarnishSpec[];
}

export const MAP_GEOGRAPHY_BLUEPRINTS: Record<string, MapGeographyBlueprint> = {
  // =========================================================================
  // 地图一：残壳世界蛋 · 表世界全图（1170 厄尼德展开式投影 · 坤舆 × 布劳古图风）
  // =========================================================================
  'map-world-front': {
    mapId: 'map-world-front',
    seed: 11701,
    backdropKind: 'ocean',
    cartouche: {
      x: 56,
      y: 54,
      title: '寻梦大地 · 表世界全图',
      latin: 'SOMNITERRA · HEMISPHAERIUM OBVERSUM',
      credit: '新历一一七〇年 · 厄尼德护航展开投影',
      seal: '厄尼德绘',
      scaleText: '0 —— 1000 —— 2500 里'
    },
    compass: { x: 1110, y: 690, radius: 44 },
    rhumbOrigins: [
      [1110, 690],
      [148, 560],
      [600, 232]
    ],
    seaWashes: [
      // 西南至正南升空浊海：琥珀朱红与紫岚星云气晕
      {
        cx: 460,
        cy: 715,
        r: 360,
        parchmentColor: 'rgba(164, 78, 86, 0.22)',
        copperColor: 'rgba(182, 78, 96, 0.24)'
      },
      // 远曳渊西北冷青深渊气晕
      {
        cx: 120,
        cy: 295,
        r: 220,
        parchmentColor: 'rgba(72, 134, 140, 0.16)',
        copperColor: 'rgba(64, 178, 186, 0.16)'
      }
    ],
    landmasses: [
      // 极北冰原
      {
        id: 'land-north-ice',
        points: [
          [320, 66],
          [480, 48],
          [685, 44],
          [880, 56],
          [1048, 92],
          [1020, 152],
          [875, 162],
          [720, 148],
          [545, 142],
          [380, 158],
          [325, 118]
        ],
        subdivisions: 3,
        roughness: 0.2,
        parchmentFill: 'rgba(182, 206, 214, 0.28)',
        copperFill: 'rgba(126, 178, 210, 0.14)',
        waterline: true
      },
      // 远曳渊外域浮岛与裂海
      {
        id: 'land-far-abyss-1',
        points: [
          [68, 178],
          [135, 148],
          [182, 188],
          [158, 255],
          [94, 262],
          [58, 224]
        ],
        subdivisions: 3,
        roughness: 0.26,
        parchmentFill: 'rgba(130, 168, 172, 0.2)',
        copperFill: 'rgba(76, 195, 200, 0.12)',
        waterline: true
      },
      {
        id: 'land-far-abyss-2',
        points: [
          [92, 315],
          [155, 298],
          [192, 355],
          [148, 412],
          [84, 388]
        ],
        subdivisions: 3,
        roughness: 0.25,
        parchmentFill: 'rgba(130, 168, 172, 0.18)',
        copperFill: 'rgba(76, 195, 200, 0.11)',
        waterline: true
      },
      // 寻梦主大陆（扁球体正面主体）
      {
        id: 'land-main-continent',
        points: [
          [232, 194],
          [320, 172],
          [440, 166],
          [565, 168],
          [695, 166],
          [815, 180],
          [918, 214],
          [954, 285],
          [948, 372],
          [912, 446],
          [862, 502],
          [782, 534],
          [685, 536],
          [575, 532],
          [462, 538],
          [358, 558],
          [272, 514],
          [228, 426],
          [214, 326],
          [212, 244]
        ],
        subdivisions: 3,
        roughness: 0.19,
        parchmentFill: 'rgba(218, 196, 152, 0.34)',
        copperFill: 'rgba(186, 150, 96, 0.14)',
        waterline: true
      },
      // 生朝漠次大陆
      {
        id: 'land-eosara',
        points: [
          [454, 524],
          [555, 512],
          [672, 514],
          [766, 540],
          [786, 594],
          [742, 646],
          [646, 662],
          [536, 658],
          [446, 628],
          [420, 578]
        ],
        subdivisions: 3,
        roughness: 0.18,
        parchmentFill: 'rgba(204, 146, 92, 0.32)',
        copperFill: 'rgba(209, 126, 72, 0.2)',
        waterline: true
      },
      // 东南暗墟（正背交界黑泥裂陆）
      {
        id: 'land-dark-ruins',
        points: [
          [922, 418],
          [1024, 426],
          [1098, 488],
          [1112, 566],
          [1054, 624],
          [954, 634],
          [894, 572],
          [892, 484]
        ],
        subdivisions: 3,
        roughness: 0.24,
        parchmentFill: 'rgba(128, 108, 148, 0.25)',
        copperFill: 'rgba(138, 108, 202, 0.19)',
        waterline: true
      }
    ],
    mountains: [
      // 北境寒山冰脊
      {
        points: [
          [388, 122],
          [505, 106],
          [635, 98],
          [775, 104],
          [935, 124]
        ],
        scale: 1.05,
        density: 1.05,
        variant: 'ice'
      },
      // 戒律空庭与圣族通天塔北岭
      {
        points: [
          [365, 224],
          [445, 214],
          [520, 218],
          [595, 204]
        ],
        scale: 0.92,
        density: 1.0,
        variant: 'alpine'
      },
      // 学院城环山
      {
        points: [
          [636, 206],
          [712, 198],
          [795, 224],
          [846, 272]
        ],
        scale: 0.95,
        density: 1.0,
        variant: 'alpine'
      },
      // 光落白地北缘断层山
      {
        points: [
          [340, 355],
          [412, 368],
          [490, 380],
          [566, 405]
        ],
        scale: 0.85,
        density: 0.9,
        variant: 'crag'
      },
      // 生朝漠北部寂静荒山
      {
        points: [
          [476, 514],
          [570, 502],
          [668, 506],
          [748, 524]
        ],
        scale: 0.82,
        density: 1.1,
        variant: 'dry'
      },
      // 东南暗墟交界黑岩壁
      {
        points: [
          [878, 412],
          [905, 472],
          [904, 542]
        ],
        scale: 0.9,
        density: 1.0,
        variant: 'crag'
      }
    ],
    rivers: [
      // 白河（流经北林区与白河王城入海）
      {
        points: [
          [665, 248],
          [692, 294],
          [720, 342],
          [774, 386],
          [836, 415],
          [906, 424]
        ],
        widthStart: 0.8,
        widthEnd: 2.8
      },
      // 戒律空庭西流圣河
      {
        points: [
          [458, 228],
          [392, 266],
          [332, 298],
          [268, 336],
          [214, 352]
        ],
        widthStart: 0.7,
        widthEnd: 2.3
      },
      // 回归线西南长河
      {
        points: [
          [420, 424],
          [372, 466],
          [326, 516],
          [282, 545]
        ],
        widthStart: 0.7,
        widthEnd: 2.1
      },
      // 生朝漠中东内流河
      {
        points: [
          [690, 535],
          [682, 574],
          [652, 608],
          [616, 636]
        ],
        widthStart: 0.6,
        widthEnd: 1.8
      }
    ],
    biomes: [
      { kind: 'forest-pine', cx: 266, cy: 222, rx: 46, ry: 34, density: 1.1 },
      { kind: 'forest-deciduous', cx: 702, cy: 318, rx: 58, ry: 38, density: 1.0 },
      { kind: 'forest-deciduous', cx: 834, cy: 332, rx: 52, ry: 44, density: 0.9 },
      { kind: 'ruins', cx: 432, cy: 422, rx: 64, ry: 38, density: 1.0 },
      { kind: 'dunes', cx: 600, cy: 590, rx: 128, ry: 52, density: 1.1 },
      { kind: 'marsh', cx: 992, cy: 530, rx: 68, ry: 56, density: 1.0 },
      { kind: 'steppe', cx: 325, cy: 488, rx: 58, ry: 42, density: 0.9 }
    ],
    regionLabels: [
      {
        text: '极 北 冰 原',
        sub: 'HYPERBOREA',
        points: [
          [530, 88],
          [690, 76],
          [850, 92]
        ],
        size: 16
      },
      {
        text: '寻 梦 主 大 陆',
        sub: 'CONTINENS SOMNITERRA',
        points: [
          [460, 326],
          [595, 314],
          [735, 330]
        ],
        size: 19
      },
      {
        text: '生 朝 漠',
        sub: 'EOSARA',
        points: [
          [520, 616],
          [602, 622],
          [688, 614]
        ],
        size: 15
      },
      {
        text: '升 空 浊 海',
        sub: 'MARE TURBIDUM',
        points: [
          [265, 682],
          [495, 728],
          [745, 706]
        ],
        size: 17,
        italic: true
      },
      {
        text: '远 曳 渊',
        sub: 'CHASMA APEIRON',
        points: [
          [74, 294],
          [124, 286],
          [178, 296]
        ],
        size: 14,
        italic: true
      }
    ],
    garnishes: [
      { kind: 'sky-oculus', x: 595, y: 235, scale: 1.0 },
      { kind: 'leviathan', x: 118, y: 455, scale: 1.0 },
      { kind: 'planets', x: 465, y: 716, scale: 1.0 },
      { kind: 'ship', x: 878, y: 662, scale: 0.95 }
    ]
  },

  // =========================================================================
  // 地图二：大地背面 · 暗域与往日城（中世纪深渊秘图 × 地热裂谷手绘版）
  // =========================================================================
  'map-world-back': {
    mapId: 'map-world-back',
    seed: 11532,
    backdropKind: 'abyss',
    cartouche: {
      x: 56,
      y: 54,
      title: '大地背面 · 往日城暗域图',
      latin: 'TERRA OBSCURA · CIVITAS PRISTINA',
      credit: '暗阶垂降测绘 · 永夜地壳反面拓扑',
      seal: '暗阶录',
      scaleText: '0 —— 300 —— 800 里'
    },
    compass: { x: 1108, y: 688, radius: 42 },
    rhumbOrigins: [
      [1108, 688],
      [495, 345]
    ],
    landmasses: [
      // 永夜主陆地壳
      {
        id: 'back-main-crust',
        points: [
          [208, 178],
          [345, 134],
          [535, 122],
          [735, 136],
          [922, 198],
          [985, 315],
          [964, 468],
          [862, 598],
          [672, 654],
          [442, 646],
          [268, 578],
          [176, 442],
          [164, 296]
        ],
        subdivisions: 3,
        roughness: 0.22,
        parchmentFill: 'rgba(164, 152, 176, 0.26)',
        copperFill: 'rgba(98, 82, 158, 0.18)',
        waterline: true
      },
      // 古史深渊荧光裂谷（内部洼地）
      {
        id: 'back-abyss-chasm',
        points: [
          [716, 242],
          [824, 272],
          [888, 376],
          [892, 488],
          [808, 558],
          [704, 526],
          [676, 412],
          [684, 304]
        ],
        subdivisions: 3,
        roughness: 0.26,
        parchmentFill: 'rgba(78, 118, 132, 0.22)',
        copperFill: 'rgba(34, 42, 74, 0.56)',
        waterline: false,
        isWaterOrVoid: true
      }
    ],
    mountains: [
      // 倒悬北崖
      {
        points: [
          [270, 176],
          [420, 158],
          [580, 162],
          [720, 185]
        ],
        scale: 1.0,
        density: 1.05,
        variant: 'crag'
      },
      // 战败古巨擘隐居裂壁
      {
        points: [
          [885, 312],
          [918, 410],
          [896, 515],
          [828, 578]
        ],
        scale: 1.15,
        density: 1.15,
        variant: 'crag'
      },
      // 西南断壳岩脊
      {
        points: [
          [214, 445],
          [294, 526],
          [402, 588]
        ],
        scale: 0.92,
        density: 1.0,
        variant: 'crag'
      }
    ],
    rivers: [
      // 荧光渊液暗渠
      {
        points: [
          [742, 224],
          [768, 312],
          [792, 396],
          [764, 492],
          [712, 578]
        ],
        widthStart: 1.4,
        widthEnd: 3.0,
        glow: true
      },
      // 地热暖流暗溪（经往日城与人类互助团）
      {
        points: [
          [385, 290],
          [478, 368],
          [556, 456],
          [626, 536],
          [705, 558]
        ],
        widthStart: 0.8,
        widthEnd: 1.8,
        glow: true
      }
    ],
    biomes: [
      { kind: 'city-blocks', cx: 495, cy: 350, rx: 72, ry: 52, density: 1.0 },
      { kind: 'city-blocks', cx: 416, cy: 474, rx: 46, ry: 34, density: 0.9 },
      { kind: 'fissure', cx: 615, cy: 525, rx: 64, ry: 40, density: 1.0 },
      { kind: 'ruins', cx: 292, cy: 365, rx: 56, ry: 44, density: 0.9 },
      { kind: 'ruins', cx: 836, cy: 462, rx: 48, ry: 42, density: 1.0 }
    ],
    regionLabels: [
      {
        text: '往 日 城 永 夜 聚 落',
        sub: 'CIVITAS PRISTINA',
        points: [
          [365, 238],
          [520, 222],
          [668, 240]
        ],
        size: 17
      },
      {
        text: '古 史 深 渊 裂 谷',
        sub: 'FOSSA HISTORIAE',
        points: [
          [725, 422],
          [792, 412],
          [855, 426]
        ],
        size: 14,
        italic: true
      }
    ],
    garnishes: [
      { kind: 'abyss-spiral', x: 1054, y: 204, scale: 1.0 },
      { kind: 'obelisk-ring', x: 145, y: 585, scale: 0.9 }
    ]
  },

  // =========================================================================
  // 地图三：生朝漠（Eosara）· 九大板块全境战略手绘沙盘（皇冠级区域古图！）
  // =========================================================================
  'map-eosara': {
    mapId: 'map-eosara',
    seed: 14243,
    backdropKind: 'continental',
    cartouche: {
      x: 36,
      y: 36,
      title: '生朝漠 · 九大板块图',
      latin: 'EOSARA · DESERTUM AURORAE',
      credit: '气候悖论 · 赤浊暖流与灰潮寒流',
      seal: '行医会藏',
      scaleText: '0 —— 200 —— 500 里'
    },
    compass: { x: 1112, y: 696, radius: 44 },
    rhumbOrigins: [
      [1112, 696],
      [938, 695],
      [212, 692]
    ],
    seaWashes: [
      // 西南赤浊暖流温湿海气
      {
        cx: 230,
        cy: 705,
        r: 250,
        parchmentColor: 'rgba(178, 76, 68, 0.22)',
        copperColor: 'rgba(208, 92, 82, 0.24)'
      },
      // 东南阴冷灰海衰变寒流
      {
        cx: 950,
        cy: 695,
        r: 290,
        parchmentColor: 'rgba(76, 102, 118, 0.24)',
        copperColor: 'rgba(84, 128, 152, 0.26)'
      }
    ],
    landmasses: [
      // 整块生朝漠次大陆岸线（西起大草原、北抵荒山、东至绿洲、南临红树林与灰海）
      {
        id: 'eo-continental-body',
        points: [
          [42, 192],
          [165, 108],
          [320, 62],
          [520, 52],
          [755, 68],
          [960, 88],
          [1108, 168],
          [1132, 315],
          [1126, 476],
          [1092, 548],
          [995, 566],
          [856, 588],
          [725, 616],
          [635, 646],
          [508, 650],
          [420, 632],
          [342, 678],
          [222, 694],
          [124, 642],
          [82, 558],
          [36, 450],
          [32, 305]
        ],
        subdivisions: 3,
        roughness: 0.18,
        parchmentFill: 'rgba(222, 196, 146, 0.34)',
        copperFill: 'rgba(182, 134, 82, 0.14)',
        waterline: true
      },
      // 西北群山大森林（绿意晕染）
      {
        id: 'eo-nw-forest',
        points: [
          [194, 88],
          [312, 68],
          [430, 96],
          [444, 168],
          [345, 212],
          [222, 194]
        ],
        subdivisions: 2,
        roughness: 0.16,
        parchmentFill: 'rgba(104, 148, 108, 0.22)',
        copperFill: 'rgba(68, 138, 96, 0.18)',
        waterline: false
      },
      // 东北白镜泽浅水石漠
      {
        id: 'eo-white-mirror',
        points: [
          [888, 184],
          [1028, 174],
          [1096, 232],
          [1054, 294],
          [928, 292],
          [866, 242]
        ],
        subdivisions: 3,
        roughness: 0.2,
        parchmentFill: 'rgba(202, 218, 224, 0.42)',
        copperFill: 'rgba(205, 224, 232, 0.18)',
        waterline: false
      },
      // 中部与中南大荒漠水彩暖赭晕染
      {
        id: 'eo-desert-wash',
        points: [
          [442, 188],
          [622, 168],
          [788, 220],
          [812, 378],
          [766, 538],
          [644, 624],
          [492, 616],
          [420, 492],
          [414, 312]
        ],
        subdivisions: 2,
        roughness: 0.15,
        parchmentFill: 'rgba(208, 148, 86, 0.26)',
        copperFill: 'rgba(198, 134, 72, 0.16)',
        waterline: false
      },
      // 西部曲水毒沼与热带雨林
      {
        id: 'eo-qushui-wash',
        points: [
          [210, 272],
          [340, 260],
          [398, 355],
          [388, 492],
          [282, 534],
          [194, 466],
          [184, 344]
        ],
        subdivisions: 2,
        roughness: 0.18,
        parchmentFill: 'rgba(116, 154, 110, 0.26)',
        copperFill: 'rgba(98, 158, 102, 0.18)',
        waterline: false
      },
      // 最西无垠大草原
      {
        id: 'eo-steppe-wash',
        points: [
          [46, 212],
          [156, 206],
          [178, 336],
          [168, 498],
          [66, 514],
          [42, 366]
        ],
        subdivisions: 2,
        roughness: 0.14,
        parchmentFill: 'rgba(138, 168, 152, 0.22)',
        copperFill: 'rgba(108, 166, 205, 0.15)',
        waterline: false
      }
    ],
    mountains: [
      // 北部寂静荒山（横贯北缘）
      {
        points: [
          [448, 104],
          [538, 86],
          [626, 82],
          [716, 94],
          [798, 112]
        ],
        scale: 1.12,
        density: 1.2,
        variant: 'dry'
      },
      // 东北雪岭与栖云绝壁
      {
        points: [
          [824, 118],
          [905, 112],
          [988, 126],
          [1055, 162]
        ],
        scale: 1.18,
        density: 1.15,
        variant: 'alpine'
      },
      // 西北隘口群山
      {
        points: [
          [196, 146],
          [268, 108],
          [356, 98],
          [418, 134]
        ],
        scale: 0.92,
        density: 1.0,
        variant: 'alpine'
      },
      // 黑砾石戈壁断层山脉（封死中南无人区西侧）
      {
        points: [
          [416, 448],
          [432, 520],
          [454, 588],
          [476, 632]
        ],
        scale: 0.98,
        density: 1.15,
        variant: 'crag'
      }
    ],
    rivers: [
      // 中东内流河主干（经总部走廊流向绿洲五城）
      {
        points: [
          [758, 178],
          [796, 268],
          [836, 358],
          [892, 404],
          [972, 422],
          [1048, 448]
        ],
        widthStart: 0.9,
        widthEnd: 2.8
      },
      // 内流河支流（向东南汇水）
      {
        points: [
          [836, 358],
          [872, 456],
          [924, 514]
        ],
        widthStart: 1.4,
        widthEnd: 1.0
      },
      // 曲水毒沼盘曲支流
      {
        points: [
          [312, 232],
          [285, 318],
          [322, 396],
          [268, 464],
          [288, 542],
          [272, 628]
        ],
        widthStart: 0.8,
        widthEnd: 2.4
      }
    ],
    biomes: [
      { kind: 'forest-deciduous', cx: 318, cy: 148, rx: 102, ry: 52, density: 1.15 },
      { kind: 'forest-pine', cx: 242, cy: 112, rx: 52, ry: 34, density: 1.0 },
      { kind: 'mist-basin', cx: 992, cy: 236, rx: 88, ry: 48, density: 1.1 },
      { kind: 'ruins', cx: 846, cy: 174, rx: 54, ry: 36, density: 1.0 },
      { kind: 'dunes', cx: 598, cy: 365, rx: 165, ry: 120, density: 1.15 },
      { kind: 'dunes', cx: 586, cy: 556, rx: 112, ry: 58, density: 1.0 },
      { kind: 'ruins', cx: 548, cy: 586, rx: 52, ry: 32, density: 1.0 },
      { kind: 'forest-deciduous', cx: 956, cy: 422, rx: 92, ry: 48, density: 0.72 },
      { kind: 'marsh', cx: 294, cy: 402, rx: 82, ry: 92, density: 1.15 },
      { kind: 'mangrove', cx: 274, cy: 632, rx: 98, ry: 56, density: 1.15 },
      { kind: 'steppe', cx: 108, cy: 365, rx: 58, ry: 122, density: 1.15 }
    ],
    regionLabels: [
      {
        text: '中 部 大 荒 漠',
        sub: 'DESERTUM EOSARA',
        points: [
          [480, 294],
          [595, 282],
          [715, 298]
        ],
        size: 18
      },
      {
        text: '中 南 无 人 区',
        sub: 'TERRA INCOGNITA',
        points: [
          [512, 540],
          [602, 548],
          [694, 536]
        ],
        size: 15,
        italic: true
      },
      {
        text: '阴 冷 灰 海',
        sub: 'MARE CINEREUM',
        points: [
          [782, 694],
          [928, 704],
          [1066, 686]
        ],
        size: 16,
        italic: true
      },
      {
        text: '曲 水 毒 沼',
        sub: 'PALUS MEANDRA',
        points: [
          [232, 345],
          [295, 338],
          [358, 346]
        ],
        size: 13
      },
      {
        text: '东 部 绿 洲 五 城',
        sub: 'PENTAPOLIS',
        points: [
          [888, 348],
          [985, 342],
          [1078, 356]
        ],
        size: 14
      }
    ],
    garnishes: [
      { kind: 'ship', x: 912, y: 696, scale: 1.05 },
      { kind: 'obelisk-ring', x: 104, y: 295, scale: 0.85 },
      { kind: 'planets', x: 148, y: 716, scale: 0.78 }
    ]
  },

  // =========================================================================
  // 地图四：学院城（Scholaria）· 16 世纪名城图鉴鸟瞰校区与实验疆域图
  // =========================================================================
  'map-academy': {
    mapId: 'map-academy',
    seed: 9804,
    backdropKind: 'valley',
    cartouche: {
      x: 54,
      y: 52,
      title: '学院城 · 校区与实验疆域',
      latin: 'SCHOLARIA · URBS ET SYLVA EXPERIMENTALIS',
      credit: '新历九八〇年划界 · 三大院长学术自治邦',
      seal: '昂院印',
      scaleText: '0 —— 2 —— 5 公里'
    },
    compass: { x: 1110, y: 692, radius: 40 },
    rhumbOrigins: [[1110, 692]],
    landmasses: [
      // 学院城老城垣与主城区
      {
        id: 'ac-city-wall',
        points: [
          [326, 224],
          [460, 188],
          [635, 184],
          [782, 224],
          [852, 304],
          [854, 428],
          [788, 522],
          [648, 566],
          [468, 562],
          [332, 494],
          [282, 396],
          [284, 294]
        ],
        subdivisions: 2,
        roughness: 0.08,
        parchmentFill: 'rgba(222, 206, 172, 0.42)',
        copperFill: 'rgba(76, 195, 200, 0.13)',
        waterline: false,
        isCityWall: true
      },
      // 东郊数十平方公里自然实验林地
      {
        id: 'ac-east-fields',
        points: [
          [862, 152],
          [1028, 156],
          [1126, 254],
          [1138, 434],
          [1092, 586],
          [956, 636],
          [848, 594],
          [856, 424],
          [864, 272]
        ],
        subdivisions: 3,
        roughness: 0.16,
        parchmentFill: 'rgba(118, 162, 122, 0.25)',
        copperFill: 'rgba(72, 162, 112, 0.18)',
        waterline: false
      },
      // 西南中立商贸自由港驿
      {
        id: 'ac-sw-trade',
        points: [
          [94, 456],
          [214, 426],
          [304, 492],
          [310, 604],
          [216, 666],
          [108, 632],
          [76, 536]
        ],
        subdivisions: 2,
        roughness: 0.12,
        parchmentFill: 'rgba(212, 174, 108, 0.28)',
        copperFill: 'rgba(212, 168, 83, 0.16)',
        waterline: false
      }
    ],
    mountains: [
      // 北缘防御山岭
      {
        points: [
          [292, 108],
          [432, 92],
          [588, 84],
          [748, 96],
          [888, 114]
        ],
        scale: 1.0,
        density: 1.05,
        variant: 'alpine'
      },
      // 南方低丘
      {
        points: [
          [388, 646],
          [536, 662],
          [694, 654],
          [812, 636]
        ],
        scale: 0.78,
        density: 0.85,
        variant: 'dry'
      }
    ],
    rivers: [
      // 学院城环城清溪
      {
        points: [
          [792, 118],
          [774, 212],
          [712, 272],
          [595, 344],
          [495, 398],
          [378, 502],
          [286, 588],
          [184, 678]
        ],
        widthStart: 1.0,
        widthEnd: 3.1
      },
      // 东郊实验林溪流
      {
        points: [
          [985, 164],
          [964, 294],
          [995, 434],
          [945, 578]
        ],
        widthStart: 0.7,
        widthEnd: 1.9
      }
    ],
    biomes: [
      { kind: 'city-blocks', cx: 528, cy: 295, rx: 95, ry: 58, density: 1.1 },
      { kind: 'city-blocks', cx: 425, cy: 448, rx: 82, ry: 54, density: 1.0 },
      { kind: 'city-blocks', cx: 642, cy: 422, rx: 92, ry: 62, density: 1.05 },
      { kind: 'city-blocks', cx: 735, cy: 332, rx: 68, ry: 48, density: 1.0 },
      { kind: 'city-blocks', cx: 196, cy: 556, rx: 74, ry: 52, density: 0.9 },
      { kind: 'forest-deciduous', cx: 1018, cy: 295, rx: 98, ry: 95, density: 1.1 },
      { kind: 'farm-plots', cx: 992, cy: 495, rx: 96, ry: 74, density: 1.1 },
      { kind: 'forest-pine', cx: 185, cy: 295, rx: 62, ry: 72, density: 0.9 }
    ],
    regionLabels: [
      {
        text: '学 院 城 核 心 校 区',
        sub: 'SCHOLARIA CENTRUM',
        points: [
          [432, 224],
          [578, 212],
          [725, 226]
        ],
        size: 16
      },
      {
        text: '东 郊 自 然 实 验 林 地',
        sub: 'SYLVA EXPERIMENTALIS (980)',
        points: [
          [904, 212],
          [1008, 206],
          [1102, 224]
        ],
        size: 13
      },
      {
        text: '中 立 商 贸 自 由 港 驿',
        sub: 'PORTUS LIBER',
        points: [
          [114, 494],
          [198, 486],
          [282, 496]
        ],
        size: 12
      }
    ],
    garnishes: []
  }
};
