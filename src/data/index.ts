import type { ArchiveDataset, QuickEntityRef } from '../types/world';
import { INITIAL_LORE_ENTRIES } from './loreEntries';
import { INITIAL_CHARACTERS, INITIAL_RELATIONS } from './characters';
import {
  DEFAULT_CUSTOM_MODULES,
  INITIAL_FACTIONS,
  INITIAL_TIMELINE
} from './worldviewModules';
import { INITIAL_MAPS } from './maps';

export const ARCHIVE_SCHEMA_VERSION = '0.4.0';

export const DEFAULT_ARCHIVE_DATASET: ArchiveDataset = {
  version: ARCHIVE_SCHEMA_VERSION,
  loreEntries: INITIAL_LORE_ENTRIES,
  characters: INITIAL_CHARACTERS,
  relations: INITIAL_RELATIONS,
  factions: INITIAL_FACTIONS,
  timeline: INITIAL_TIMELINE,
  customModules: DEFAULT_CUSTOM_MODULES,
  maps: INITIAL_MAPS,
  sourceFiles: [
    {
      filename: 'Desktop/ip介绍.md',
      importedAt: '初始建档',
      note: 'IP 全景介绍与双栖定位基线、多平台宣发文案包。'
    },
    {
      filename: '寻梦大地A/1.1.1.md',
      importedAt: '批次 01',
      note: '核心力量体系（上）：蛋白质折叠、朊相假说、四大定律、六大融合流派与五相初阶。'
    },
    {
      filename: '寻梦大地A/1.1.2.md',
      importedAt: '批次 01',
      note: '核心力量体系（下）：易相编程、恒相延展与遗相、恒相之上、命数刻度与大脑黑箱四大规则。'
    },
    {
      filename: '寻梦大地A/1.2.0.md',
      importedAt: '批次 01',
      note: '地理格局与势力分布：1068–1200 地理大发现、主大陆八大区域、大地背面与三大外域、失调镜界面。'
    },
    {
      filename: '寻梦大地A/1..2.2.md',
      importedAt: '批次 01',
      note: '学院城设定全案：卡洛琳与奥利弗建城史、三大院长、洛亚之痛、昂与后台恒相密度，新增学院城专属地图。'
    },
    {
      filename: '寻梦大地A/1.2.3.md',
      importedAt: '批次 01',
      note: '生朝漠设定全案：三万年兴衰、剥相与沙铁火器、游沙城刑弼（VIII）、阿罗城、行医会、蕈族与 64,000 年珐埃古文明。'
    },
    {
      filename: '寻梦大地A/1.2.3.1（NEW）.md',
      importedAt: '批次 01',
      note: '生朝漠全境详志（上）：双轨人文命名法、赤浊暖流 vs 灰潮寒流气候悖论、北疆商路、栖云圣城、白镜泽与双黑金墨城。'
    },
    {
      filename: '寻梦大地A/1.2.3.2.md',
      importedAt: '批次 01',
      note: '生朝漠全境详志（下）：内流河四大总部、绿洲五城、灰海双港、红树林水星城、最西回归线草原与 T1–T4 探索梯度。'
    },
    {
      filename: '寻梦大地A/3.1.0.创作者文件md.md',
      importedAt: '批次 01 · 密级',
      note: '【创作者上帝密级】幕后总纲（上）：十强矛盾矩阵、学院 vs 回归线镜像、《十项协议》、新暗族天使血脉与浊徒秘密传送门。'
    },
    {
      filename: '寻梦大地A/3.1.2创作者文件md.md',
      importedAt: '批次 01 · 密级',
      note: '【创作者上帝密级】幕后总纲（下）：往日城五大居民群像（红伶族、人类互助团、战败巨擘）与 001 号完美生命体深渊真相。'
    },
    {
      filename: '寻梦大地A/命名规范.md',
      importedAt: '批次 01',
      note: '全境西方语系双轨译名词典（拉丁/古希腊/德语/古诺斯/意大利语），已内置为独立检索词典模块。'
    },
    {
      filename: '寻梦大地A/exa-架构.md',
      importedAt: '批次 01 · 指导',
      note: '双栖创作指导原则：小说去数值化、游戏垂直切片、三大公共历史锚点与五大区域视觉色板。'
    },
    {
      filename: '2026-12/多元宇宙设定全案（第一版）.md',
      importedAt: '批次 02 · 密级',
      note: '至高后台宇宙学：99%贫瘠 vs 1%密集、世界蛋五大生命周期、三级泡域与虚空巨兽/巨构。'
    },
    {
      filename: '2026-12/世界拓扑与宇宙学全案（上）.md',
      importedAt: '批次 02',
      note: '拓扑升级（上）：残壳世界蛋剖面、双态浊海、三大天空美学奇观、天顶悖论与蛋外巨阳假说。'
    },
    {
      filename: '2026-12/世界拓扑与宇宙学全案（下）.md',
      importedAt: '批次 02',
      note: '拓扑升级（下）：北境高维抛射、暗墟沉渊泥沼零成功率、远曳渊海—渊双极环流与往日城泛指真相。'
    },
    {
      filename: '2026-12/群像人物全档案（卷一）.md',
      importedAt: '批次 02',
      note: '卷一 17 组人物：北林三锚点、学院城群星（赫尔法尔/时柠/茶雅/宗希艾唯）、卜庭/书生诺里、商会三巨头与紫粒。'
    },
    {
      filename: '2026-12/群像人物全档案（卷二）.md',
      importedAt: '批次 02',
      note: '卷二 12 组人物：陆隐、空庭四杰、北境舞者希拉兹、圣族暗晟、织梦女、水月镜贝琳达、青叶与双血东山白（黑白分割之箭）。'
    },
    {
      filename: '2026-12/群像人物全档案（卷三）.md',
      importedAt: '批次 02',
      note: '卷三 14 组人物：观者森古利维、往日城六焦点、炽天使参/泠/相力智械伶伝/苌、核子安娜ca003、逐星爱德琳与上官解方（含公开版安全分层）。'
    },
    {
      filename: '2026-12/群像人物全档案（卷四·终卷）.md',
      importedAt: '批次 02',
      note: '卷四 6 组异神高维（命宕生链/负荷神躯/浊海之心/怀/非人完美紫黎/行迹者xxx）+ 外规则四要素、恒相之上判据与天使背纹铁律。'
    },
    {
      filename: 'DOCX/寻梦大地世界观设定（粗略版）.docx',
      importedAt: '批次 03 · 草案',
      note: '【早期草案参考】五大势力语言与书写文字考、中央王国三环风物志/五军编制/20亿年早期纪年表与回归线起源补述（慎用，标注 draft）。'
    },
    {
      filename: 'DOCX/《寻梦大地》开篇试读原稿（001–005章）.docx',
      importedAt: '批次 03 · 试读',
      note: '【试读原稿】北林区启程、南门铸杖、远构之门激战、索菲娅回忆、白亭驾驶隧空船 SU-700 登场与道破「昂繁宿」真名。'
    },
    {
      filename: 'DOCX/主线脉络、白日梦计划与终极战力金字塔.docx',
      importedAt: '批次 03 · 密级草案',
      note: '【创作者密级草案】早期主线 1–13 脉络、梦质化「白日梦计划」起源、十六恒相终战简纲、六层战力金字塔与紫黎三大无变相术（仅团队版可见）。'
    }
  ]
};

/**
 * 构建全局双向链接 [[词条名]] 解析索引
 * 支持中文全称、括号简称、别名与西方语系专名跳转
 */
export function buildEntityLookup(
  dataset: ArchiveDataset
): Map<string, QuickEntityRef> {
  const map = new Map<string, QuickEntityRef>();

  for (const lore of dataset.loreEntries) {
    map.set(lore.title, { kind: 'lore', id: lore.id });
    map.set(lore.code, { kind: 'lore', id: lore.id });
  }

  for (const fac of dataset.factions) {
    map.set(fac.name, { kind: 'faction', id: fac.id });
    if (fac.westernProperName) {
      map.set(fac.westernProperName, { kind: 'faction', id: fac.id });
    }
  }

  for (const worldMap of dataset.maps) {
    for (const marker of worldMap.markers) {
      map.set(marker.name, { kind: 'marker', id: marker.id, mapId: worldMap.id });
      const shortName = marker.name.split(/[（(·]/)[0].trim();
      if (shortName && !map.has(shortName)) {
        map.set(shortName, { kind: 'marker', id: marker.id, mapId: worldMap.id });
      }
      if (marker.westernName) {
        map.set(marker.westernName, { kind: 'marker', id: marker.id, mapId: worldMap.id });
      }
    }
  }

  for (const char of dataset.characters) {
    map.set(char.name, { kind: 'character', id: char.id });
    if (char.alias) {
      map.set(char.alias, { kind: 'character', id: char.id });
    }
    if (char.symbolName) {
      map.set(char.symbolName, { kind: 'character', id: char.id });
    }
    if (char.archiveCode) {
      map.set(char.archiveCode, { kind: 'character', id: char.id });
    }
  }

  return map;
}
