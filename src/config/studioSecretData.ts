export interface StudioBackCard {
  title: string;
  markerId: string;
  text: string;
}

/**
 * 大地背面创作者密级卡片数据（Public 构建期经 vite.config.ts 物理替换为空数组，零剧透残留）
 */
export const STUDIO_BACK_CARDS: ReadonlyArray<StudioBackCard> = [
  {
    title: '【密级】红伶族 · 朱红戏楼',
    markerId: 'mk-back-redopera',
    text: '体覆暗红瓷釉纹理戴微笑戏面的暗夜异族，通过日夜排演古废墟情绪戏剧锚定神智，亦可拿童年记忆交易暗阶地图。'
  },
  {
    title: '【密级】第二文明战败巨擘',
    markerId: 'mk-back-ancients',
    text: '鹰族等灭绝霸主末代易相/恒相强者隐居荧光渊液裂谷，连域主皆须礼让三分，是后期终战可争取的惊天暗手。'
  },
  {
    title: '【密级】001 号实验室遗址',
    markerId: 'mk-back-001lab',
    text: '域主于暗阶最深处掘出蕴含恶神“初”灵魂印记的不朽尸体，以此衍生看似零副作用、实则剥夺做梦权的完美生命体异变之法。'
  }
];
