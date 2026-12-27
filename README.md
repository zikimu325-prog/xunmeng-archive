# 《寻梦大地》（SOMNITERRA）现代主义文学世界观与档案中枢 (`xunmeng-archive`)

一套专为原创双栖幻想宇宙 **《寻梦大地》** 打造的现代主义无衬线结构主义可视化档案平台（当前版本 `v0.3.0`，累计结构化同步 **19 份**本地核心设定文档，覆盖 **20 篇卷宗、56 位四卷群像人物、61 条关系脉络、4 张交互沙盘地图与译名/起名器**）。

支持 **「前期团队私密云端工作台（`studio`）」** → **「后期对外公开官方站（`public`）」** 一键双模式切换，并在公开版构建期自动**物理剥离全部创作者绝密剧透内容**。

## 核心模式

- **团队云端工作台模式（`VITE_SITE_MODE=studio`）**：完整保留在线编辑、加人加线、地图标绘、档案工坊导入导出、「上帝密级」剧透开关，以及可选的团队访问口令门禁（`VITE_TEAM_PASSCODE`）。
- **对外公开官方站模式（`VITE_SITE_MODE=public`）**：只读纯净展示，隐藏后台编辑工具，并在构建期通过 `scripts/generate-public-data.mjs` 与防泄密扫描门禁 `scripts/build-public.mjs` 彻底物理删除全部创作者密级内容。

## 本地运行与双模式构建

```powershell
# 启动本地开发预览（PowerShell 若禁用 npm.ps1 请用 npm.cmd）
npm.cmd run dev

# 构建前期「团队云端工作台」版本
npm.cmd run build:studio

# 构建后期「对外公开防剧透」版本（含自动防泄密扫描）
npm.cmd run build:public
```

## 联网上线与团队协作部署

完整步骤请参阅 [DEPLOY.md](./DEPLOY.md)：
- **前期团队阶段（推荐）**：推送到 **GitHub 私有仓库（Private）** + 免费绑定 **Cloudflare Pages**（可选开启 Cloudflare Zero Trust Access 邮箱白名单门禁）。
- **后期公开阶段**：同一份 Git 仓库，只需将构建命令改为 `npm run build:public`、环境变量 `VITE_SITE_MODE=public`，1 分钟即可同时或切换发布为纯净公开官网！
