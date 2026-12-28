import type { ViewId } from '../types/world';

export type StudioTargetId =
  | 'md-import'
  | 'lore-create'
  | 'lore-edit'
  | 'char-add'
  | 'rel-add'
  | 'marker-place'
  | 'map-layer-add'
  | 'timeline-add'
  | 'module-add';

export type WorldviewGuideTab =
  | 'cosmology'
  | 'power'
  | 'factions'
  | 'timeline'
  | 'naming'
  | 'game'
  | 'modules';

export interface StudioWorkflowGuide {
  id: string;
  order: string;
  title: string;
  shortTitle: string;
  view: ViewId;
  worldviewTab?: WorldviewGuideTab;
  targetId: StudioTargetId;
  summary: string;
  quickTip: string;
  steps: string[];
  checkpoints: string[];
  mdTemplate?: string;
}

export const STANDARD_LORE_MD_TEMPLATE = `# 设定卷宗标题（导入时自动识别为卷宗名称）

> 一句话提炼本篇设定的核心张力与时代定位（导入时自动提取为摘要，可手动微调）。

## 1. 核心概念与背景脉络
* 在此撰写世界观设定正文；使用 \`[[林希]]\`、\`[[学院城]]\` 或 \`[[游沙城（活体巨兽“刑弼”）]]\` 即可自动生成跨模块双向链接。
* 若涉及天使或戒律空庭成员，请严格遵循“苍白/冷玉皙白皮肤 + 背部天生双翼纹样”正典规范，严禁出现羽毛翅膀描写。

## 2. 关键地理、势力或人物关联
| 关联维度 | 设定说明 | 备注 |
| :--- | :--- | :--- |
| **所属地域** | 例如：中央王国 / 生朝漠 / 学院城 | 对应交互地图图层坐标 |
| **公开密级** | 公开正典 / 创作者绝密 | 涉剧透内容务必勾选创作者密级 |
`;

export const STUDIO_WORKFLOWS: StudioWorkflowGuide[] = [
  {
    id: 'wf-01-md-import',
    order: '01',
    title: 'Markdown 文件导入与接入',
    shortTitle: 'Markdown 导入',
    view: 'studio',
    targetId: 'md-import',
    summary:
      '将本地撰写的 .md / .txt 设定文稿快速导入档案库，支持导入前解析预览、元数据微调、自动实体识别与模板下载。',
    quickTip:
      '支持直接拖拽 .md / .txt 文件到上传区；文首 `# 标题` 会自动识别为卷宗名，正文中的 `[[词条]]` 会自动统计已收录实体数。',
    steps: [
      '前往「06 档案工坊」，选择预设归档分类（如宇宙学、势力棋局、小说脉络等）。',
      '点击或拖拽本地 .md / .txt 文件至 Markdown 导入区（也可先下载标准空白模板作为起草底稿）。',
      '在导入前解析预览面板核对标题、首段摘要、标签与是否勾选「创作者密级」，确认无误后提交归档。',
      '导入完成后点击「前往文本设定集阅读」，即可立即检查双向链接与排版效果。'
    ],
    checkpoints: [
      '首行建议保留 `# 卷宗标题` 与简洁首段摘要，方便自动抽取索引。',
      '涉及未公开剧透或幕后反转的稿件，导入前务必勾选 `creatorSecret`（创作者密级）。',
      '建议定期在档案工坊导出整库 JSON 备份，防止浏览器缓存清理丢失本地草稿。'
    ],
    mdTemplate: STANDARD_LORE_MD_TEMPLATE
  },
  {
    id: 'wf-02-lore-codex',
    order: '02',
    title: '设定词条创建与编辑',
    shortTitle: '设定词条',
    view: 'lore',
    targetId: 'lore-create',
    summary:
      '在文本设定集中新建或修订百科卷宗，支持实时双栏 Markdown 预览、`[[插入双链]]` 实体选择器与未保存修改离开保护。',
    quickTip:
      '编辑态可使用工具栏「[[插入双链]]」快速检索人物/势力/地标并插入双链语法；切换到阅读态或切换词条前系统会自动保护未保存内容。',
    steps: [
      '前往「02 文本设定集」，点击右上角「新建设定」创建新卷宗，或选中已有词条点击「编辑正文」。',
      '在表单顶部填写标题、副标题、分类、标签与一句话摘要，按需开启创作者密级标记。',
      '在正文编辑区使用「[[插入双链]]」选择器插入已有实体，并借助实时双栏预览检查表格、引用块与双链着色。',
      '点击「保存归档」即时写入本地数据集；自定义词条支持二次确认删除。'
    ],
    checkpoints: [
      '人名与势力译名请保持全站统一（例如统一使用「维嘉尔罗」）。',
      '公开可见词条中不得提前暴露核心底层悬念与密级代号。',
      '修改较长卷宗时请善用实时预览检查列表与表格分隔符是否完整。'
    ],
    mdTemplate: STANDARD_LORE_MD_TEMPLATE
  },
  {
    id: 'wf-03-character-create',
    order: '03',
    title: '人物创建与档案编辑',
    shortTitle: '人物创建/编辑',
    view: 'characters',
    targetId: 'char-add',
    summary:
      '在人物关系星图中新增群像人物或修订已有角色档案，支持分卷归属、五相境界、梦相能力、器物与密级配置。',
    quickTip:
      '新增或编辑涉及「天使」「戒律空庭」标签的角色时，请确保外观描述为“苍白/冷玉皙白皮肤 + 天生双翼背纹”，严禁出现羽毛翅膀。',
    steps: [
      '前往「03 人物关系图」，点击顶部工具栏「加人物」打开新建抽屉，或选中星图中任一人物点击右侧详情面板的「编辑档案」。',
      '填写姓名、西文正名、观测代号、所属分卷（卷一至卷四/先贤）与阵营星区。',
      '补充五相境界、梦相/核心能力、代表器物、简述与详细背景；涉及未公开剧透可勾选创作者密级。',
      '保存后可在星图中直接拖拽微调人物节点坐标（仅 Studio 模式生效），删除自定义人物会同步清理关联连线。'
    ],
    checkpoints: [
      '天使与戒律空庭正典视觉铁律：极度皙白皮肤 + 背部天生双翼状纹式，绝不出现鸟翼或羽毛翅膀。',
      '高维或涉密角色请准确设置 `creatorSecret`，避免对外公开版提前泄底。',
      '新建人物后建议顺手添加至少一条关系连线，避免成为星图孤立节点。'
    ]
  },
  {
    id: 'wf-04-relation-create',
    order: '04',
    title: '人物关系创建与编辑',
    shortTitle: '人物关系',
    view: 'characters',
    targetId: 'rel-add',
    summary:
      '构建或修订人物之间的羁绊、师承、冲突、同行、回响或隐秘连线，支持有向箭头、强度等级与实锤状态校验。',
    quickTip:
      '系统会自动阻断「起点与终点为同一人物」的自环连接并提示报错；若选中一条连线，可在侧边栏直接修改其类别、强度与描述。',
    steps: [
      '在「03 人物关系图」点击顶部「加连线」打开关系创建面板，或在选中人物后于右侧关系列表点击某条连线的「编辑」。',
      '选择源人物与目标人物（不可为同一人），指定关系类别（羁绊/师承/阵营/冲突/同行/回响/隐秘）。',
      '填写简短关系标签与详细因果描述，并设置是否有向箭头、关联强度（1–3 级）以及是否「原文已实锤」。',
      '保存后星图将立即重绘因果连线；如关系含重大剧透，请勾选创作者密级。'
    ],
    checkpoints: [
      '起点与终点不可选择同一人物，避免产生无意义自环边。',
      '未在已成文正文中正式登场的伏笔关系，建议取消勾选「原文已实锤」以便区分。',
      '高密级因果线（如真假身份反转）须开启创作者密级保护。'
    ]
  },
  {
    id: 'wf-05-map-marker',
    order: '05',
    title: '地图标记创建与编辑',
    shortTitle: '地图标记',
    view: 'maps',
    targetId: 'marker-place',
    summary:
      '在任意舆图图层上通过标绘落点创建新地标，或对已有地标进行名称、类别、配色、详述、标签编辑与坐标微调。',
    quickTip:
      '开启「标绘新地标」后移动鼠标可实时查看精确地图坐标，按 `Esc` 键可随时取消标绘模式；Studio 下选中地标还可直接拖拽微调位置。',
    steps: [
      '前往「05 多层交互地图」，先在左侧切换目标地图图层（如正面大陆、大地背面、生朝漠等）。',
      '点击工具栏「标绘新地标」进入落点模式，观察实时坐标读数后在画布目标位置单击落点（按 `Esc` 可取消）。',
      '在弹窗中填写地标名称、西文专名、副标题、类别、标记色与详述，或对已选中地标点击右侧「编辑地标」。',
      '保存后可直接在舆图上拖拽该地标微调坐标（仅 Studio 模式支持）。'
    ],
    checkpoints: [
      '新地标建议同步遵循全境西方语系双轨命名规范（英文意译 / 拉丁或希腊专名）。',
      '生朝漠等公开地图地标的公开详述中不要夹带未公开的核心剧透代号。',
      '标记颜色建议与所属势力主色保持协调，便于制图图例识别。'
    ]
  },
  {
    id: 'wf-06-map-layer',
    order: '06',
    title: '地图图层创建与编辑',
    shortTitle: '地图图层',
    view: 'maps',
    targetId: 'map-layer-add',
    summary:
      '新建自定义地理图层或编辑已有图层的名称、副标题、比例尺、简介与自绘手稿底图，支持自定义图层安全删除。',
    quickTip:
      '可随时上传手绘 PNG/JPG 底图叠加至矢量网格；若自定义底图体积过大占用本地存储，建议压缩至 1MB 以内。',
    steps: [
      '在「05 多层交互地图」工具栏点击「新建地图层」，配置图层名称、副标题、比例尺标签与主题风格。',
      '如需替换或清除当前图层的手绘底图，点击「导入底图」上传图片或使用图层编辑面板的清除按钮。',
      '点击工具栏「编辑图层」可随时修订当前地图的元数据与说明文字。',
      '对于不再需要的自定义图层，可在编辑面板执行二级确认删除，系统会自动切换回可用首张地图。'
    ],
    checkpoints: [
      '建议在图层比例尺标签中写明探索梯度或尺度范围（如 `T1–T4 区域梯度` 或 `主大陆正投影`）。',
      '上传大型图片会占用浏览器 localStorage 配额，若出现空间已满提示请及时压缩底图并导出 JSON 备份。'
    ]
  },
  {
    id: 'wf-07-timeline-event',
    order: '07',
    title: '时间线事件创建与编辑',
    shortTitle: '时间线事件',
    view: 'worldview',
    worldviewTab: 'timeline',
    targetId: 'timeline-add',
    summary:
      '在模块化世界观的「历史纪年轴」中增补或修订世界纪元、小说主线与游戏支线关键历史节点。',
    quickTip:
      '年份标签建议统一格式，例如「新历 1424 年」或「新历前 1300 年」，便于跨卷宗检索与阅读对齐。',
    steps: [
      '前往「04 模块化世界观」，切换至「历史纪年轴」标签页。',
      '点击「新增纪元事件」展开表单，填写纪元名称、年份标签（如 `新历 1425 年`）、事件标题与归属范围（世界/小说/游戏）。',
      '填写摘要、标签及密级标记后提交；对于已有的纪年卡片，可点击卡片右上角「编辑」或「删除」进行修订。'
    ],
    checkpoints: [
      '三大公共历史锚点（1424 北林区、1426–1428 动荡、1430 切亚中兴）请勿随意偏离正史年份。',
      '年份标签保持「新历 XXXX 年」或「新历前 XXXX 年」格式一致性。',
      '涉及幕后真相的时间节点请务必标记为创作者密级。'
    ]
  },
  {
    id: 'wf-08-custom-module',
    order: '08',
    title: '自定义世界观模块创建与编辑',
    shortTitle: '自定义模块',
    view: 'worldview',
    worldviewTab: 'modules',
    targetId: 'module-add',
    summary:
      '在「自定义新模块」标签页沉淀风土民俗、器物图鉴、法典规则或草案灵感模块，支持每行一条要点结构化录入与编辑。',
    quickTip:
      '「条目要点」输入框采用“每行一条”自动分段，无需手写 Markdown 列表符号；已有自定义模块支持随时编辑与二级确认删除。',
    steps: [
      '前往「04 模块化世界观」，切换至「自定义新模块」标签页。',
      '点击「新建世界观模块」，填写模块标题、分类归属、强调色与一句话概括。',
      '在多行要点框中按“每行一条规则或风物细节”的格式录入核心条目，按需勾选创作者密级。',
      '点击「保存模块」后将即时呈现为带强调色边框的结构化展板，后续可随时编辑或删除自定义模块。'
    ],
    checkpoints: [
      '条理化要点建议每条控制在 1–2 句话内，每行一条自动生成项目符号。',
      '公开展示的模块卡片不可泄漏未公开的底层剧透名词。'
    ]
  }
];

export function getWorkflowById(id: string): StudioWorkflowGuide | undefined {
  return STUDIO_WORKFLOWS.find((wf) => wf.id === id);
}

export function getWorkflowByView(
  view: ViewId,
  worldviewTab?: WorldviewGuideTab
): StudioWorkflowGuide | undefined {
  if (view === 'worldview' && worldviewTab) {
    const exact = STUDIO_WORKFLOWS.find(
      (wf) => wf.view === 'worldview' && wf.worldviewTab === worldviewTab
    );
    if (exact) return exact;
  }
  return STUDIO_WORKFLOWS.find((wf) => wf.view === view);
}

export function getWorkflowsByView(view: ViewId): StudioWorkflowGuide[] {
  return STUDIO_WORKFLOWS.filter((wf) => wf.view === view);
}
