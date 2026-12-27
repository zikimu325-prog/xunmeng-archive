# 《寻梦大地》（xunmeng-archive）联网上线与两阶段演进指南

本项目天生支持 **“前期团队私密云端工作台 → 后期一键转对外公开官方站”** 的平滑演进，并且内置了**构建期物理防剧透剥离机制**（公开版编译产物 `dist/` 中不会残留任何创作者绝密剧透文本）。

---

## 阶段一（前期）：团队云端工作台（推荐：GitHub 私有仓库 + Cloudflare Pages）

> **为什么前期不建议直接用免费 GitHub Pages？**
> 因为 GitHub 免费账号开启 GitHub Pages 通常要求仓库公开（Public），如果把含《3.1.0》《3.1.2》绝密总纲的源码放到公开仓库，路人可以直接看源码。
> **最佳实践**：源码放在 **GitHub 私有仓库（Private）**，再用 **Cloudflare Pages**（免费、无限流量、国内访问稳）自动拉取私有仓库部署！

### 4 步完成团队工作台上线
1. **在 GitHub 新建私有仓库**（例如 `xunmeng-archive`，可见性选 **Private**）。
2. **推送本地代码到 GitHub**（本项目已为你初始化好本地 Git 仓库，只需关联远程地址并推送）：
   ```powershell
   cd C:\Users\Donkiuli\.gemini\antigravity\scratch\xunmeng-archive
   git remote add origin https://github.com/<你的GitHub用户名>/xunmeng-archive.git
   git branch -M main
   git push -u origin main
   ```
3. **在 Cloudflare Pages 一键绑定私有仓库**：
   - 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**，授权并选中私有仓库 `xunmeng-archive`。
   - 构建配置填写：
     - **Framework preset**：`Vite`
     - **Build command**：`npm run build:studio`
     - **Build output directory**：`dist`
   - 环境变量（Environment variables）配置：
     - `VITE_SITE_MODE` = `studio`
     - `VITE_TEAM_PASSCODE` = `<你给团队设置的访问口令，可选>`
     - `VITE_BASE_PATH` = `/`
4. **（可选 · 强保密门禁）开启 Cloudflare Zero Trust Access**：
   - 免费支持最多 50 位团队成员，仅需填入团队成员的邮箱白名单；访问网址时输入邮箱一次性验证码即可进入，外人彻底进不去。

### 团队日常协作流
- 团队成员在云端工作台里修改正文、加人物连线、标绘地图坐标后，可点 **「06 档案工坊 → 导出全量 JSON 备份」** 同步给负责人，或把新 `.md` 文档发给 AI 统一合入 `src/data/` 并 `git push` —— 每次推送后 Cloudflare 约 30 秒全自动更新线上站点！

---

## 阶段二（后期）：1 分钟切换为「对外公开官方档案站」

当项目准备正式面向小说读者与游戏玩家公开宣发时，**完全不需要重写一行代码**：

### 方式 A：继续使用 Cloudflare Pages / Vercel（推荐，甚至可同时开两个网址！）
- **公开站项目**（绑定你的官方域名如 `somniterra.com`）：
  - **Build command** 改为：`npm run build:public`
  - **Environment variables**：`VITE_SITE_MODE` = `public`（删掉 `VITE_TEAM_PASSCODE`，关闭 Zero Trust 门禁）
- **团队内部工作台**（保留在原内部域名如 `studio.somniterra.com`）：
  - 继续使用 `npm run build:studio` + 门禁！**同一份 Git 仓库，同时自动产出一个「公开防剧透官网」和一个「内部全密级工作台」！**

### 方式 B：使用内置 GitHub Pages 自动流水线
仓库已内置 `.github/workflows/deploy-pages.yml`：
- 当仓库准备公开或开通 GitHub Pages 后，进入仓库 **Settings → Pages → Source 选择 `GitHub Actions`**；
- 默认自动执行 `npm run build:public`（构建期自动物理剥离全部 `creatorSecret` 剧透内容并通过防剧透关键词扫描门禁！），推送即自动发布。

---

## 本地验证两个版本

```powershell
# 1. 构建团队工作台版（含上帝密级与编辑工具）
npm.cmd run build:studio

# 2. 构建对外公开防剧透版（自动物理剥离绝密数据 + 防泄密扫描断言）
npm.cmd run build:public
```
