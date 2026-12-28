import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

/**
 * 跨平台执行公开版构建（兼容 Windows PowerShell 与 Linux GitHub Actions）
 * 并在构建完成后自动扫描 dist/assets/*.js 断言不包含创作者密级剧透字符串！
 */
const result = spawnSync(
  process.execPath,
  [path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js'), 'build'],
  {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_SITE_MODE: 'public'
    }
  }
);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

// 剧透泄漏终极门禁扫描
const assetsDir = path.join(rootDir, 'dist', 'assets');
const jsFiles = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
const forbiddenSecrets = [
  'Exuvia Primordialis',
  '初的蝉蜕',
  'ARC-BIB-001',
  'ARC-BIB-002',
  'ARC-BIB-003',
  'CORE-APEX-000',
  'SPECIMEN-001',
  '001 号实验室遗址',
  '【密级】红伶族 · 朱红戏楼',
  '【密级】第二文明战败巨擘'
];

const forbiddenStudioTokens = [
  'xunmeng-studio-guide-v1',
  '档案工坊与后续文件接入中心',
  'StudioGuideDrawer'
];

let leaked = false;
for (const file of jsFiles) {
  const content = fs.readFileSync(path.join(assetsDir, file), 'utf8');
  for (const token of forbiddenSecrets) {
    if (content.includes(token)) {
      console.error(`[public-guard] 检测到密级关键词泄露于 ${file}: ${token}`);
      leaked = true;
    }
  }
  for (const token of forbiddenStudioTokens) {
    if (content.includes(token)) {
      console.error(`[public-guard] 检测到 Studio 引导/工坊代码泄露于 ${file}: ${token}`);
      leaked = true;
    }
  }
}

if (leaked) {
  process.exit(1);
}

console.log('[public-guard] 防剧透扫描通过：公开版 dist/ 产物零密级残留！');
