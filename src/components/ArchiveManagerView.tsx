import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileCode2,
  FileText,
  FileUp,
  FolderTree,
  Link2,
  Lock,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import type { ArchiveDataset, LoreCategory, LoreEntry, QuickEntityRef } from '../types/world';
import { LORE_CATEGORY_META } from '../data/loreEntries';
import { IS_PUBLIC_SITE } from '../config/siteMode';
import { STANDARD_LORE_MD_TEMPLATE } from '../config/studioGuideData';
import { buildEntityLookup } from '../utils/entityLookup';
import { downloadTextFile } from '../utils/storage';
import { StudioInlineHint } from './studio/StudioInlineHint';

export interface ArchiveManagerViewProps {
  dataset: ArchiveDataset;
  onImportMarkdownAsLore: (entry: LoreEntry, filename: string) => void;
  onImportFullJson: (data: ArchiveDataset) => void;
  onResetToSource: () => void;
  onJumpToLore?: (loreId: string) => void;
  studioSpotlight?: string | null;
  onOpenStudioGuide?: (workflowId: string) => void;
}

interface MatchedEntityPreview {
  label: string;
  kind: QuickEntityRef['kind'];
}

interface PendingImportItem {
  tempId: string;
  filename: string;
  sizeBytes: number;
  title: string;
  category: LoreCategory;
  tags: string;
  summary: string;
  creatorSecret: boolean;
  content: string;
  matchedEntities: MatchedEntityPreview[];
  unresolvedLinks: string[];
}

interface ImportedNoticeItem {
  id: string;
  title: string;
  filename: string;
}

const KIND_LABEL_MAP: Record<QuickEntityRef['kind'], string> = {
  character: '人物',
  faction: '势力',
  marker: '地标',
  lore: '卷宗'
};

function scanEntitiesInMarkdown(
  markdown: string,
  entityLookup: Map<string, QuickEntityRef>
): { matched: MatchedEntityPreview[]; unresolved: string[] } {
  const matchedMap = new Map<string, MatchedEntityPreview>();
  const unresolvedSet = new Set<string>();

  // 1. 扫描显式 [[双向链接]]
  const wikiRegex = /\[\[([^[\]]+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = wikiRegex.exec(markdown)) !== null) {
    const label = m[1].trim();
    if (!label) continue;
    const ref = entityLookup.get(label);
    if (ref) {
      matchedMap.set(`${ref.kind}:${ref.id}`, { label, kind: ref.kind });
    } else {
      unresolvedSet.add(label);
    }
  }

  // 2. 扫描正文中自然出现的已收录中文实体名称（长度 >= 2 避免单字误命中）
  for (const [key, ref] of entityLookup.entries()) {
    if (key.length < 2) continue;
    // 跳过纯编号以免与普通代码数字误撞，仅优先识别实名
    if (/^[A-Z0-9-]+$/.test(key)) continue;
    if (markdown.includes(key)) {
      const uid = `${ref.kind}:${ref.id}`;
      if (!matchedMap.has(uid)) {
        matchedMap.set(uid, { label: key, kind: ref.kind });
      }
    }
  }

  return {
    matched: Array.from(matchedMap.values()),
    unresolved: Array.from(unresolvedSet)
  };
}

function extractSummaryFromMarkdown(text: string): string {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const firstPara =
    lines.find(
      (l) =>
        l &&
        !l.startsWith('#') &&
        !l.startsWith('---') &&
        !l.startsWith('|') &&
        !l.startsWith('```')
    ) ?? '来自本地导入的文学创作设定文档。';

  return firstPara
    .replace(/^>\s?/, '')
    .replace(/[*`[\]]/g, '')
    .trim()
    .slice(0, 140);
}

const ArchiveManagerStudioInner: React.FC<ArchiveManagerViewProps> = ({
  dataset,
  onImportMarkdownAsLore,
  onImportFullJson,
  onResetToSource,
  onJumpToLore,
  studioSpotlight,
  onOpenStudioGuide
}) => {
  const [importCategory, setImportCategory] = useState<LoreCategory>('cosmology');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<'info' | 'warn'>('info');
  const [importedItems, setImportedItems] = useState<ImportedNoticeItem[]>([]);
  const [pendingQueue, setPendingQueue] = useState<PendingImportItem[]>([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const mdInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const entityLookup = useMemo(() => buildEntityLookup(dataset), [dataset]);

  useEffect(() => {
    if (studioSpotlight === 'md-import') {
      const el = document.querySelector('[data-studio-target="md-import"]');
      if (el instanceof HTMLElement) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [studioSpotlight]);

  const queueFilesForPreview = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (!files.length) return;

    const accepted: File[] = [];
    const rejectedNames: string[] = [];

    for (const f of files) {
      if (/\.(md|markdown|txt)$/i.test(f.name)) {
        accepted.push(f);
      } else {
        rejectedNames.push(f.name);
      }
    }

    if (rejectedNames.length > 0) {
      setStatusTone('warn');
      setStatusMessage(
        `已忽略非 Markdown/文本格式文件：${rejectedNames.join('、')}（仅支持 .md / .markdown / .txt）。`
      );
    }

    if (!accepted.length) return;

    const nextItems: PendingImportItem[] = [];
    for (let idx = 0; idx < accepted.length; idx += 1) {
      const file = accepted[idx];
      const text = await file.text();
      const firstHeading = /^#\s+(.+)$/m.exec(text)?.[1]?.trim();
      const baseTitle = firstHeading || file.name.replace(/\.(md|markdown|txt)$/i, '');
      const summary = extractSummaryFromMarkdown(text);
      const { matched, unresolved } = scanEntitiesInMarkdown(text, entityLookup);

      nextItems.push({
        tempId: `pending-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        filename: file.name,
        sizeBytes: file.size,
        title: baseTitle,
        category: importCategory,
        tags: `本地导入, ${LORE_CATEGORY_META[importCategory].label}`,
        summary,
        creatorSecret: false,
        content: text,
        matchedEntities: matched,
        unresolvedLinks: unresolved
      });
    }

    setPendingQueue((prev) => [...prev, ...nextItems]);
    setImportedItems([]);
    if (rejectedNames.length === 0) {
      setStatusTone('info');
      setStatusMessage(
        `已解析 ${nextItems.length} 份文稿进入导入预览面板，请核对元数据后确认写入档案库。`
      );
    }
  };

  const handleMdFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      await queueFilesForPreview(e.target.files);
    }
    e.target.value = '';
  };

  const handleDropFiles = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer.files?.length) {
      await queueFilesForPreview(e.dataTransfer.files);
    }
  };

  const updatePendingItem = (
    tempId: string,
    patch: Partial<Omit<PendingImportItem, 'tempId' | 'filename' | 'sizeBytes' | 'content'>>
  ) => {
    setPendingQueue((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, ...patch } : item))
    );
  };

  const removePendingItem = (tempId: string) => {
    setPendingQueue((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  const commitPendingImports = () => {
    if (!pendingQueue.length) return;
    const baseTime = Date.now();
    const created: ImportedNoticeItem[] = [];

    pendingQueue.forEach((item, idx) => {
      const id = `lore-custom-${baseTime}-${idx}`;
      const code = `ARC-IMP-${String(dataset.loreEntries.length + idx + 1).padStart(3, '0')}`;
      const parsedTags = item.tags
        .split(/[,，、\s]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      const entry: LoreEntry = {
        id,
        code,
        title: item.title.trim() || item.filename.replace(/\.(md|markdown|txt)$/i, ''),
        subtitle: `本地导入文件 · ${item.filename}`,
        category: item.category,
        tags: parsedTags.length ? parsedTags : ['本地导入'],
        summary: item.summary.trim() || '来自本地导入的文学创作设定文档。',
        sourceFile: item.filename,
        updatedAt: new Date().toLocaleDateString('zh-CN'),
        status: 'draft',
        creatorSecret: item.creatorSecret,
        content: item.content
      };

      onImportMarkdownAsLore(entry, item.filename);
      created.push({ id, title: entry.title, filename: item.filename });
    });

    setPendingQueue([]);
    setImportedItems(created);
    setStatusTone('info');
    setStatusMessage(
      `已成功将 ${created.length} 份文稿写入「文本设定集」，可立即打开查阅排版与双向链接！`
    );
  };

  const handleJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ArchiveDataset;
      if (
        !Array.isArray(parsed.loreEntries) ||
        !Array.isArray(parsed.characters) ||
        !Array.isArray(parsed.maps) ||
        parsed.maps.length === 0
      ) {
        setStatusTone('warn');
        setStatusMessage(
          '导入失败：JSON 需包含 loreEntries、characters 字段以及至少 1 个 maps 地图图层。'
        );
        return;
      }
      onImportFullJson(parsed);
      setImportedItems([]);
      setStatusTone('info');
      setStatusMessage(`已从 ${file.name} 恢复完整档案库！`);
    } catch {
      setStatusTone('warn');
      setStatusMessage('导入失败：无法解析所选 JSON 文件。');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="page-container">
      <style>{`
        .archive-studio-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 20px;
        }
        .archive-preview-meta-grid {
          display: grid;
          grid-template-columns: 1.4fr 1fr;
          gap: 10px;
        }
        .archive-dropzone {
          border: 1.5px dashed var(--border-medium);
          background: var(--bg-app);
          padding: 20px 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 10px;
          cursor: pointer;
          transition: border-color 0.16s ease, background 0.16s ease;
        }
        .archive-dropzone:hover,
        .archive-dropzone.is-dragover {
          border-color: var(--accent-signal);
          background: var(--accent-signal-soft);
        }
        @media (max-width: 820px) {
          .archive-studio-grid,
          .archive-preview-meta-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <StudioInlineHint workflowId="wf-01-md-import" onOpenGuide={onOpenStudioGuide} />

      <div className="section-header">
        <div>
          <div className="section-eyebrow">工作台 06 // 档案编目与导入</div>
          <h1 className="section-title">档案工坊与后续文件接入中心</h1>
          <p className="section-desc">
            支持拖拽或选择本地 Markdown / 文本设定进行导入前解析预览与实体探测，导出全量 JSON 备份，并展示清晰的模块化目录架构。
          </p>
        </div>
      </div>

      {statusMessage && (
        <div
          style={{
            marginBottom: 18,
            padding: '12px 16px',
            background:
              statusTone === 'warn' ? 'var(--accent-signal-soft)' : 'var(--accent-phase-soft)',
            border:
              statusTone === 'warn'
                ? '1px solid var(--accent-signal)'
                : '1px solid color-mix(in srgb, var(--accent-phase) 48%, transparent)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            color: statusTone === 'warn' ? 'var(--accent-signal)' : 'var(--accent-phase)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {statusTone === 'warn' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
            <span style={{ color: 'var(--text-primary)', fontSize: 13 }}>{statusMessage}</span>
          </div>

          {importedItems.length > 0 && onJumpToLore && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {importedItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onJumpToLore(item.id)}
                >
                  <span>在文本设定集中立即打开《{item.title}》</span>
                  <ArrowUpRight size={13} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="archive-studio-grid">
        {/* 快捷导入本地 .md / .txt */}
        <div
          data-studio-target="md-import"
          className={`panel panel-pad ${
            studioSpotlight === 'md-import' ? 'studio-spotlight-ring' : ''
          }`}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileUp size={18} color="var(--accent-gold)" />
              <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 18 }}>
                即时导入本地 Markdown / 文本设定
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                downloadTextFile(
                  'somniterra-lore-template.md',
                  STANDARD_LORE_MD_TEMPLATE,
                  'text/markdown;charset=utf-8'
                )
              }
            >
              <Download size={13} /> 下载标准设定 .md 模板
            </button>
          </div>

          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            拖拽或选择本地 `.md` / `.txt` 文档（支持多选），系统将先解析标题、摘要与文内命中的已收录实体，确认后再写入「文本设定集」。
          </p>

          <label className="form-label">
            默认导入归入分类（可在预览中逐篇调整）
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
            onChange={handleMdFilesChange}
          />

          <div
            role="button"
            tabIndex={0}
            className={`archive-dropzone ${isDraggingOver ? 'is-dragover' : ''}`}
            onClick={() => mdInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                mdInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!isDraggingOver) setIsDraggingOver(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDraggingOver(false);
            }}
            onDrop={handleDropFiles}
          >
            <Upload size={22} color="var(--accent-signal)" />
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
              {isDraggingOver ? '松开鼠标即可解析预览' : '拖拽 .md / .txt 文件到此处，或点击选择文件'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              自动识别文首 # 标题、首段摘要与 [[双向链接]] 命中实体
            </div>
          </div>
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
              style={{
                color: 'var(--accent-signal)',
                borderColor: 'var(--accent-signal)'
              }}
              onClick={() => setConfirmResetOpen(true)}
            >
              <RotateCcw size={14} /> 恢复源码默认数据
            </button>
          </div>

          {confirmResetOpen && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                border: '1px solid var(--accent-signal)',
                borderLeft: '3px solid var(--accent-signal)',
                background: 'var(--accent-signal-soft)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                fontSize: 12.5
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={14} color="var(--accent-signal)" />
                <span>
                  确认清除本地浏览器草稿缓存并恢复源码基线吗？未导出的新增/修改内容将被覆盖。
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    onResetToSource();
                    setConfirmResetOpen(false);
                    setImportedItems([]);
                    setStatusTone('info');
                    setStatusMessage('已清除本地草稿缓存，恢复为源码最新归档数据。');
                  }}
                >
                  确认恢复
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setConfirmResetOpen(false)}
                >
                  取消
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 导入前解析预览面板 */}
      {pendingQueue.length > 0 && (
        <div
          className="panel panel-pad"
          style={{
            marginBottom: 20,
            borderTop: '3px solid var(--accent-signal)'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              paddingBottom: 12,
              marginBottom: 16,
              borderBottom: '1px solid var(--border-medium)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={17} color="var(--accent-signal)" />
              <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 18 }}>
                导入前解析预览与元数据校准（待写入 {pendingQueue.length} 篇）
              </h2>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={commitPendingImports}
              >
                <CheckCircle2 size={14} /> 确认写入档案库 ({pendingQueue.length})
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setPendingQueue([])}
              >
                <X size={14} /> 清空队列
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {pendingQueue.map((item) => (
              <div
                key={item.tempId}
                style={{
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface-2)',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={14} color="var(--accent-signal)" />
                    <code style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                      {item.filename}
                    </code>
                    <span className="chip">
                      {(item.sizeBytes / 1024).toFixed(1)} KB
                    </span>
                    <span className="chip chip-phase">
                      <Link2 size={11} /> 命中已收录实体 {item.matchedEntities.length} 个
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: 'var(--accent-signal)' }}
                    onClick={() => removePendingItem(item.tempId)}
                    title="从导入队列移除"
                  >
                    <Trash2 size={13} /> 移除
                  </button>
                </div>

                <div className="archive-preview-meta-grid">
                  <label className="form-label">
                    解析标题（可微调）
                    <input
                      className="input"
                      value={item.title}
                      onChange={(e) => updatePendingItem(item.tempId, { title: e.target.value })}
                    />
                  </label>
                  <label className="form-label">
                    归入分类
                    <select
                      className="select"
                      value={item.category}
                      onChange={(e) =>
                        updatePendingItem(item.tempId, {
                          category: e.target.value as LoreCategory
                        })
                      }
                    >
                      {(Object.keys(LORE_CATEGORY_META) as LoreCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {LORE_CATEGORY_META[cat].label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="archive-preview-meta-grid">
                  <label className="form-label">
                    标签（逗号或空格分隔）
                    <input
                      className="input"
                      value={item.tags}
                      onChange={(e) => updatePendingItem(item.tempId, { tags: e.target.value })}
                    />
                  </label>
                  <label className="form-label">
                    创作者密级设置
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        minHeight: 37,
                        padding: '0 10px',
                        border: '1px solid var(--border-medium)',
                        background: 'var(--bg-app)'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={item.creatorSecret}
                        onChange={(e) =>
                          updatePendingItem(item.tempId, { creatorSecret: e.target.checked })
                        }
                      />
                      <Lock size={13} color="var(--accent-abyss)" />
                      <span style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                        标记为创作者密级（Public 站不公开）
                      </span>
                    </div>
                  </label>
                </div>

                <label className="form-label">
                  自动提取摘要（可微调）
                  <input
                    className="input"
                    value={item.summary}
                    onChange={(e) => updatePendingItem(item.tempId, { summary: e.target.value })}
                  />
                </label>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                    alignItems: 'center',
                    fontSize: 12
                  }}
                >
                  <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    实体探测：
                  </span>
                  {item.matchedEntities.length === 0 ? (
                    <span style={{ color: 'var(--text-muted)' }}>
                      暂未探测到已收录词条（可在设定集内通过 [[插入双链]] 补充）
                    </span>
                  ) : (
                    item.matchedEntities.slice(0, 10).map((ent) => (
                      <span key={`${ent.kind}-${ent.label}`} className="chip chip-phase">
                        {KIND_LABEL_MAP[ent.kind]} · {ent.label}
                      </span>
                    ))
                  )}
                  {item.matchedEntities.length > 10 && (
                    <span className="chip">
                      +{item.matchedEntities.length - 10} 个实体
                    </span>
                  )}
                  {item.unresolvedLinks.length > 0 && (
                    <span className="chip chip-rust">
                      待建档双链 {item.unresolvedLinks.length} 处（{item.unresolvedLinks.slice(0, 3).join('、')}）
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 源码模块化目录结构说明（方便后续持续喂文件给 AI 编入） */}
      <div className="panel panel-pad">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <FolderTree size={18} color="var(--accent-gold)" />
          <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, fontSize: 18 }}>
            后续多文件协同录入规范（源码模块化架构）
          </h2>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
          后续你把更多本地文件编入源码时，可按以下职责将设定分别写入对应数据模块，并自动建立{' '}
          <code>[[词条双向链接]]</code>、人物关系边和地图地标：
        </p>

        <div className="md-table-wrap" style={{ margin: 0 }}>
          <table className="md-table">
            <thead>
              <tr>
                <th>源码文件路径</th>
                <th>承载的创作内容</th>
                <th>适合编入的文件类型</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>content/*.md</code>
                </td>
                <td>原始 Markdown 创作源文档归档</td>
                <td>每一份原始设定稿、大纲稿均原样留存归档</td>
              </tr>
              <tr>
                <td>
                  <code>src/data/loreEntries.ts</code>
                </td>
                <td>文本设定集条目（分类、标签、正文、双链）</td>
                <td>世界观细纲、力量体系详解、风土民俗、章节剧情梗概、道具器物志</td>
              </tr>
              <tr>
                <td>
                  <code>src/data/characters.ts</code>
                </td>
                <td>人物档案卡与有向/无向关系图谱连线</td>
                <td>人物小传、角色设定表、派系谱系、情感/阵营/宿敌关系网</td>
              </tr>
              <tr>
                <td>
                  <code>src/data/worldviewModules.ts</code>
                </td>
                <td>五相法、科技树、十强势力、编年史、自定义积木</td>
                <td>势力详解、历史年表、修炼境界细分、货币/政治/游戏数值系统</td>
              </tr>
              <tr>
                <td>
                  <code>src/data/maps.ts</code>
                </td>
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

export const ArchiveManagerView: React.FC<ArchiveManagerViewProps> = (props) => {
  if (IS_PUBLIC_SITE) {
    return null;
  }
  return <ArchiveManagerStudioInner {...props} />;
};
