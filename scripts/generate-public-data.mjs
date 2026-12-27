import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const entryFile = path.join(rootDir, 'src', 'data', 'index.ts');
const tempMjs = path.join(rootDir, 'node_modules', '.tmp-somniterra-dataset.mjs');
const outJson = path.join(rootDir, 'src', 'data', 'publicDataset.generated.json');

/**
 * 构建期物理防剧透剥离脚本：
 * 将完整 TypeScript 数据源编译加载后，彻底删除所有 creatorSecret、secretNote、creatorSecretNote
 * 以及标注密级的 sourceFiles，生成纯净公开版 JSON，确保对外发布产物中不残留任何剧透文本。
 */
async function main() {
  await esbuild.build({
    entryPoints: [entryFile],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: tempMjs,
    logLevel: 'silent'
  });

  const mod = await import(pathToFileURL(tempMjs).href + `?t=${Date.now()}`);
  const full = mod.DEFAULT_ARCHIVE_DATASET;

  const publicChars = full.characters
    .filter((c) => !c.creatorSecret)
    .map(({ secretNote: _removed, creatorSecret: _cs, ...rest }) => rest);

  const allowedCharIds = new Set(publicChars.map((c) => c.id));

  const publicDataset = {
    version: `${full.version}-public`,
    loreEntries: full.loreEntries
      .filter((l) => !l.creatorSecret)
      .map(({ creatorSecret: _cs, ...rest }) => ({
        ...rest,
        relatedCharacterIds: (rest.relatedCharacterIds || []).filter((id) =>
          allowedCharIds.has(id)
        )
      })),
    characters: publicChars,
    relations: full.relations
      .filter(
        (r) =>
          !r.creatorSecret &&
          allowedCharIds.has(r.source) &&
          allowedCharIds.has(r.target)
      )
      .map(({ creatorSecret: _cs, ...rest }) => rest),
    factions: full.factions.map(({ creatorSecretNote: _removed, ...rest }) => rest),
    timeline: full.timeline
      .filter((t) => !t.creatorSecret)
      .map(({ creatorSecret: _cs, ...rest }) => rest),
    customModules: full.customModules
      .filter((m) => !m.creatorSecret)
      .map(({ creatorSecret: _cs, ...rest }) => rest),
    maps: full.maps.map((m) => ({
      ...m,
      markers: m.markers
        .filter((mk) => !mk.creatorSecret)
        .map(({ creatorSecret: _cs, ...rest }) => ({
          ...rest,
          relatedCharacterIds: (rest.relatedCharacterIds || []).filter((id) =>
            allowedCharIds.has(id)
          )
        })),
      routes: m.routes
        .filter((rt) => !rt.creatorSecret)
        .map(({ creatorSecret: _cs, ...rest }) => rest)
    })),
    sourceFiles: full.sourceFiles.filter(
      (sf) => !sf.importedAt.includes('密级') && !sf.filename.includes('3.1.')
    )
  };

  fs.writeFileSync(outJson, JSON.stringify(publicDataset, null, 2), 'utf8');
  fs.rmSync(tempMjs, { force: true });

  console.log(
    `[public-sanitizer] 生成公开版纯净数据成功：` +
      `${publicDataset.loreEntries.length} 篇卷宗、` +
      `${publicDataset.characters.length} 位人物、` +
      `${publicDataset.relations.length} 条关系、` +
      `${publicDataset.maps.length} 张地图（已物理剔除全部创作者密级内容）。`
  );
}

main().catch((err) => {
  console.error('[public-sanitizer] 构建失败:', err);
  process.exit(1);
});
