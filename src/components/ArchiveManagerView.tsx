import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCode2,
  FileUp,
  FolderTree,
  RotateCcw,
  Upload
} from 'lucide-react';
import type { ArchiveDataset, LoreCategory, LoreEntry } from '../types/world';
import { LORE_CATEGORY_META } from '../data/loreEntries';
import { downloadTextFile } from '../utils/storage';

interface ArchiveManagerViewProps {
  dataset: ArchiveDataset;
  onImportMarkdownAsLore: (entry: LoreEntry, filename: string) => void;
  onImportFullJson: (data: ArchiveDataset) => void;
  onResetToSource: () => void;
}

export const ArchiveManagerView: React.FC<ArchiveManagerViewProps> = ({
  dataset,
  onImportMarkdownAsLore,
  onImportFullJson,
  onResetToSource
}) => {
  const [importCategory, setImportCategory] = useState<LoreCategory>('cosmology');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const mdInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const handleMdFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    let count = 0;

    for (const file of Array.from(files)) {
      const text = await file.text();
      const firstHeading = /^#\s+(.+)$/m.exec(text)?.[1]?.trim();
      const baseTitle = firstHeading || file.name.replace(/\.(md|txt)$/i, '');
      const firstPara =
        text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .find((l) => l && !l.startsWith('#') && !l.startsWith('---')) ??
        '来自本地导入的文学创作设定文档。';

      const id = `lore-custom-${Date.now()}-${count}`;
      const code = `ARC-IMP-${String(dataset.loreEntries.length + count + 1).padStart(3, '0')}`;
      onImportMarkdownAsLore(
        {
          id,
          code,
          title: baseTitle,
          subtitle: `本地导入文件 · ${file.name}`,
          category: importCategory,
          tags: ['本地导入', LORE_CATEGORY_META[importCategory].label.slice(0, 4)],
          summary: firstPara.replace(/[*>`[\]]/g, '').slice(0, 120),
          sourceFile: file.name,
          updatedAt: new Date().toLocaleDateString('zh-CN'),
          status: 'draft',
          content: text
        },
        file.name
      );
      count += 1;
    }

    setStatusMessage(`已成功导入 ${count} 份本地文档到「文本设定集」！`);
    e.target.value = '';
  };

  const handleJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ArchiveDataset;
      if (!Array.isArray(parsed.loreEntries) || !Array.isArray(parsed.characters)) {
        setStatusMessage('导入失败：JSON 格式缺少 loreEntries 或 characters 字段。');
        return;
      }
      onImportFullJson(parsed);
      setStatusMessage(`已从 ${file.name} 恢复完整档案库！`);
    } catch {
      setStatusMessage('导入失败：无法解析所选 JSON 文件。');
    }
    e.target.value = '';
  };

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <div className="section-eyebrow">ARCHIVE STUDIO &amp; PIPELINE</div>
          <h1 className="section-title">档案工坊与后续文件接入中心</h1>
          <p className="section-desc">
            支持一键导入本地 Markdown / 文本设定、导出全量 JSON 备份，并展示清晰的模块化目录架构，方便后续把多份创作文件无缝编入源码。
          </p>
        </div>
      </div>

      {statusMessage && (
        <div
          style={{
            marginBottom: 18,
            padding: '12px 16px',
            borderRadius: 10,
            background: 'var(--accent-phase-soft)',
            border: '1px solid rgba(76, 195, 200, 0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: 'var(--accent-phase)'
          }}
        >
          <CheckCircle2 size={16} />
          <span>{statusMessage}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 20 }}>
        {/* 快捷导入本地 .md / .txt */}
        <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileUp size={18} color="var(--accent-gold)" />
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 18 }}>
              即时导入本地 Markdown / 文本设定
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            选择你电脑里的 `.md` 或 `.txt` 创作文档（支持多选），系统会自动提取标题与摘要并立即渲染到「文本设定集」中预览与检索。
          </p>

          <label className="form-label">
            导入归入分类
            <select
              className="select"
              value={importCategory}
              onChange={(e) => setImportCategory(e.target.value as LoreCategory)}
            >
              {(Object.keys(LORE_CATEGORY_META) as LoreCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {LORE_CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </label>

          <input
            ref={mdInputRef}
            type="file"
            multiple
            accept=".md,.markdown,.txt"
            style={{ display: 'none' }}
            onChange={handleMdFiles}
          />
          <button
            type="button"
            className="btn btn-primary"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => mdInputRef.current?.click()}
          >
            <Upload size={14} /> 选择本地 .md / .txt 文件导入
          </button>
        </div>

        {/* 备份导出与恢复 */}
        <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileCode2 size={18} color="var(--accent-phase)" />
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 18 }}>
              全量数据导出与版本同步
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            你在页面中拖拽调整的地图坐标、新增的人物连线、编辑的设定正文均自动保存在浏览器本地。你可以随时导出完整 JSON 备份或恢复到源码基线。
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 'auto' }}>
            <button
              type="button"
              className="btn btn-phase"
              onClick={() =>
                downloadTextFile(
                  `somniterra-archive-${new Date().toISOString().slice(0, 10)}.json`,
                  JSON.stringify(dataset, null, 2),
                  'application/json;charset=utf-8'
                )
              }
            >
              <Download size={14} /> 导出全量 JSON 备份
            </button>

            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleJsonImport}
            />
            <button
              type="button"
              className="btn"
              onClick={() => jsonInputRef.current?.click()}
            >
              <Upload size={14} /> 导入 JSON 备份
            </button>

            <button
              type="button"
              className="btn"
              style={{ color: '#E06C75' }}
              onClick={() => {
                onResetToSource();
                setStatusMessage('已清除本地草稿缓存，恢复为源码最新归档数据。');
              }}
            >
              <RotateCcw size={14} /> 恢复源码默认数据
            </button>
          </div>
        </div>
      </div>

      {/* 源码模块化目录结构说明（方便后续持续喂文件给 AI 编入） */}
      <div className="panel panel-pad">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <FolderTree size={18} color="var(--accent-gold)" />
          <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 18 }}>
            后续多文件协同录入规范（源码模块化架构）
          </h2>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
          后续你把更多本地文件发给我时，我会按以下职责把你的设定分别编入对应数据模块，并自动建立 <code>[[词条双向链接]]</code>、人物关系边和地图地标：
        </p>

        <div className="md-table-wrap" style={{ margin: 0 }}>
          <table className="md-table">
            <thead>
              <tr>
                <th>源码文件路径</th>
                <th>承载的创作内容</th>
                <th>后续你发来哪类文件时更新这里</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>content/*.md</code></td>
                <td>原始 Markdown 创作源文档归档</td>
                <td>每一份原始设定稿、大纲稿都会原样留存归档</td>
              </tr>
              <tr>
                <td><code>src/data/loreEntries.ts</code></td>
                <td>文本设定集条目（分类、标签、正文、双链）</td>
                <td>世界观细纲、力量体系详解、风土民俗、章节剧情梗概、道具器物志</td>
              </tr>
              <tr>
                <td><code>src/data/characters.ts</code></td>
                <td>人物档案卡与有向/无向关系图谱连线</td>
                <td>人物小传、角色设定表、派系谱系、情感/阵营/宿敌关系网</td>
              </tr>
              <tr>
                <td><code>src/data/worldviewModules.ts</code></td>
                <td>五相法、科技树、十强势力、编年史、自定义积木</td>
                <td>势力详解、历史年表、修炼境界细分、货币/政治/游戏数值系统</td>
              </tr>
              <tr>
                <td><code>src/data/maps.ts</code></td>
                <td>世界/背面/生朝漠/城邦多层沙盘、地标与路线</td>
                <td>国家疆域、城邦详情、商路秘径、角色行军路线或手绘地图底图</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
