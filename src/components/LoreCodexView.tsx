import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Columns2,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  Link2,
  ListTree,
  Lock,
  MapPin,
  RotateCcw,
  Search,
  Shield,
  Tag,
  Trash2,
  Users,
  X
} from 'lucide-react';
import type {
  ArchiveDataset,
  LoreCategory,
  LoreEntry,
  QuickEntityRef
} from '../types/world';
import { LORE_CATEGORY_META } from '../data/loreEntries';
import { buildEntityLookup } from '../utils/entityLookup';
import { IS_PUBLIC_SITE } from '../config/siteMode';
import { extractMarkdownToc, MarkdownRenderer } from '../utils/markdown';
import { downloadTextFile } from '../utils/storage';
import { StudioInlineHint } from './studio/StudioInlineHint';

export interface LoreCodexViewProps {
  dataset: ArchiveDataset;
  selectedLoreId: string;
  onSelectLoreId: (id: string) => void;
  onSelectEntity: (ref: QuickEntityRef) => void;
  onUpsertLore: (entry: LoreEntry) => void;
  onDeleteLore: (id: string) => void;
  studioSpotlight?: string | null;
  onOpenStudioGuide?: (workflowId: string) => void;
}

interface DraftSnapshot {
  title: string;
  subtitle: string;
  category: LoreCategory;
  tags: string;
  summary: string;
  content: string;
  status: LoreEntry['status'];
  creatorSecret: boolean;
}

type EditPreviewMode = 'edit' | 'split' | 'preview';

type PendingLeaveAction =
  | { type: 'cancel' }
  | { type: 'select'; id: string }
  | { type: 'create' };

interface LinkableEntityOption {
  label: string;
  kindLabel: string;
  kind: QuickEntityRef['kind'];
  sub: string;
}

export const LoreCodexView: React.FC<LoreCodexViewProps> = ({
  dataset,
  selectedLoreId,
  onSelectLoreId,
  onSelectEntity,
  onUpsertLore,
  onDeleteLore,
  studioSpotlight,
  onOpenStudioGuide
}) => {
  const [categoryFilter, setCategoryFilter] = useState<LoreCategory | 'all'>('all');
  const [searchText, setSearchText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editViewMode, setEditViewMode] = useState<EditPreviewMode>('split');
  const [mobileAsideOpen, setMobileAsideOpen] = useState(false);

  // 编辑草稿状态
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [draftCategory, setDraftCategory] = useState<LoreCategory>('cosmology');
  const [draftTags, setDraftTags] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftStatus, setDraftStatus] = useState<LoreEntry['status']>('draft');
  const [draftCreatorSecret, setDraftCreatorSecret] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<DraftSnapshot | null>(null);

  // 未保存离开保护、删除二次确认与双向链接选择器
  const [pendingLeave, setPendingLeave] = useState<PendingLeaveAction | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [linkPickerOpen, setLinkPickerOpen] = useState(false);
  const [linkQuery, setLinkQuery] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const readerPaneRef = useRef<HTMLElement | null>(null);

  const entityLookup = useMemo(() => buildEntityLookup(dataset), [dataset]);

  const linkableEntities = useMemo<LinkableEntityOption[]>(() => {
    const items: LinkableEntityOption[] = [];
    const seen = new Set<string>();
    const pushItem = (item: LinkableEntityOption) => {
      const key = `${item.kind}:${item.label}`;
      if (seen.has(key)) return;
      seen.add(key);
      items.push(item);
    };

    for (const c of dataset.characters) {
      pushItem({
        label: c.name,
        kindLabel: '人物',
        kind: 'character',
        sub: c.factionName || c.title
      });
    }
    for (const f of dataset.factions) {
      pushItem({
        label: f.name,
        kindLabel: '势力',
        kind: 'faction',
        sub: f.region
      });
    }
    for (const wm of dataset.maps) {
      for (const mk of wm.markers) {
        pushItem({
          label: mk.name,
          kindLabel: '地标',
          kind: 'marker',
          sub: wm.name
        });
      }
    }
    for (const lore of dataset.loreEntries) {
      pushItem({
        label: lore.title,
        kindLabel: '卷宗',
        kind: 'lore',
        sub: lore.code
      });
    }
    return items;
  }, [dataset.characters, dataset.factions, dataset.maps, dataset.loreEntries]);

  const filteredLinkOptions = useMemo(() => {
    const q = linkQuery.trim().toLowerCase();
    if (!q) return linkableEntities.slice(0, 32);
    return linkableEntities
      .filter((item) =>
        `${item.label} ${item.kindLabel} ${item.sub}`.toLowerCase().includes(q)
      )
      .slice(0, 32);
  }, [linkableEntities, linkQuery]);

  const filteredEntries = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return dataset.loreEntries.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return `${entry.code} ${entry.title} ${entry.summary} ${entry.tags.join(' ')} ${entry.content}`
        .toLowerCase()
        .includes(q);
    });
  }, [dataset.loreEntries, categoryFilter, searchText]);

  const activeEntry =
    dataset.loreEntries.find((e) => e.id === selectedLoreId) ??
    filteredEntries[0] ??
    dataset.loreEntries[0];

  const toc = useMemo(
    () => (activeEntry ? extractMarkdownToc(isEditing ? draftContent : activeEntry.content) : []),
    [activeEntry, isEditing, draftContent]
  );

  const isDirty = useMemo(() => {
    if (!isEditing || !initialSnapshot) return false;
    return (
      draftTitle !== initialSnapshot.title ||
      draftSubtitle !== initialSnapshot.subtitle ||
      draftCategory !== initialSnapshot.category ||
      draftTags !== initialSnapshot.tags ||
      draftSummary !== initialSnapshot.summary ||
      draftContent !== initialSnapshot.content ||
      draftStatus !== initialSnapshot.status ||
      draftCreatorSecret !== initialSnapshot.creatorSecret
    );
  }, [
    isEditing,
    initialSnapshot,
    draftTitle,
    draftSubtitle,
    draftCategory,
    draftTags,
    draftSummary,
    draftContent,
    draftStatus,
    draftCreatorSecret
  ]);

  // Studio 引导聚光灯自动滚动定位
  useEffect(() => {
    if (IS_PUBLIC_SITE) return;
    if (studioSpotlight === 'lore-create' || studioSpotlight === 'lore-edit') {
      const target = document.querySelector(`[data-studio-target="${studioSpotlight}"]`);
      if (target instanceof HTMLElement) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [studioSpotlight]);

  // 未保存离开浏览器的保护
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  // 移动端大纲抽屉 Esc 关闭
  useEffect(() => {
    if (!mobileAsideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileAsideOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileAsideOpen]);

  // 切出或外部切换词条时重置二次确认与双链弹窗
  useEffect(() => {
    setConfirmDeleteId(null);
    setLinkPickerOpen(false);
  }, [selectedLoreId]);

  const applyEntryToDraft = (entry: LoreEntry) => {
    const snap: DraftSnapshot = {
      title: entry.title,
      subtitle: entry.subtitle ?? '',
      category: entry.category,
      tags: entry.tags.join(', '),
      summary: entry.summary,
      content: entry.content,
      status: entry.status,
      creatorSecret: Boolean(entry.creatorSecret)
    };
    setDraftTitle(snap.title);
    setDraftSubtitle(snap.subtitle);
    setDraftCategory(snap.category);
    setDraftTags(snap.tags);
    setDraftSummary(snap.summary);
    setDraftContent(snap.content);
    setDraftStatus(snap.status);
    setDraftCreatorSecret(snap.creatorSecret);
    setInitialSnapshot(snap);
    setPendingLeave(null);
    setConfirmDeleteId(null);
  };

  const startEditCurrent = () => {
    if (IS_PUBLIC_SITE || !activeEntry) return;
    applyEntryToDraft(activeEntry);
    setIsEditing(true);
  };

  const executeCreateNewEntry = () => {
    if (IS_PUBLIC_SITE) return;
    const id = `lore-custom-${Date.now()}`;
    const nextNum = String(dataset.loreEntries.length + 1).padStart(3, '0');
    const newEntry: LoreEntry = {
      id,
      code: `ARC-NEW-${nextNum}`,
      title: '未命名设定卷宗',
      subtitle: '新增草稿设定',
      category: categoryFilter === 'all' ? 'cosmology' : categoryFilter,
      tags: ['待整理'],
      summary: '在这里简述该设定卷宗的核心要点。',
      sourceFile: '本地在线编辑',
      updatedAt: '刚刚编辑',
      status: 'draft',
      creatorSecret: false,
      content: `# 未命名设定卷宗\n\n在这里编写设定正文，支持标准 Markdown 语法与双向链接，例如 [[林希]]、[[学院城]] 或 [[生朝漠]]。\n\n## 核心要素\n* 要点一\n* 要点二\n`
    };
    onUpsertLore(newEntry);
    onSelectLoreId(id);
    applyEntryToDraft(newEntry);
    setIsEditing(true);
  };

  const saveEdit = () => {
    if (IS_PUBLIC_SITE || !activeEntry) return;
    const updated: LoreEntry = {
      ...activeEntry,
      title: draftTitle.trim() || activeEntry.title,
      subtitle: draftSubtitle.trim() || undefined,
      category: draftCategory,
      tags: draftTags
        .split(/[,，、\s]+/)
        .map((t) => t.trim())
        .filter(Boolean),
      summary: draftSummary.trim() || activeEntry.summary,
      content: draftContent,
      status: draftStatus,
      creatorSecret: draftCreatorSecret,
      updatedAt: '本地已修改'
    };
    onUpsertLore(updated);
    setInitialSnapshot({
      title: updated.title,
      subtitle: updated.subtitle ?? '',
      category: updated.category,
      tags: updated.tags.join(', '),
      summary: updated.summary,
      content: updated.content,
      status: updated.status,
      creatorSecret: Boolean(updated.creatorSecret)
    });
    setIsEditing(false);
    setPendingLeave(null);
    setLinkPickerOpen(false);
  };

  const runPendingLeaveAction = (action: PendingLeaveAction) => {
    setPendingLeave(null);
    setLinkPickerOpen(false);
    if (action.type === 'cancel') {
      setIsEditing(false);
    } else if (action.type === 'select') {
      setIsEditing(false);
      onSelectLoreId(action.id);
    } else if (action.type === 'create') {
      executeCreateNewEntry();
    }
  };

  const requestLeaveOrProceed = (action: PendingLeaveAction) => {
    if (isEditing && isDirty) {
      setPendingLeave(action);
      return;
    }
    runPendingLeaveAction(action);
  };

  const insertWikiLinkAtCursor = (label: string) => {
    const token = `[[${label}]]`;
    const el = textareaRef.current;
    if (!el) {
      setDraftContent((prev) => `${prev}${prev.endsWith('\n') || !prev ? '' : ' '}${token}`);
      setLinkPickerOpen(false);
      return;
    }
    const start = el.selectionStart ?? draftContent.length;
    const end = el.selectionEnd ?? draftContent.length;
    const next = draftContent.slice(0, start) + token + draftContent.slice(end);
    setDraftContent(next);
    setLinkPickerOpen(false);
    window.requestAnimationFrame(() => {
      el.focus();
      const caret = start + token.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const relatedCharacters = useMemo(() => {
    if (!activeEntry?.relatedCharacterIds?.length) return [];
    return dataset.characters.filter((c) => activeEntry.relatedCharacterIds?.includes(c.id));
  }, [activeEntry, dataset.characters]);

  const relatedFactions = useMemo(() => {
    if (!activeEntry?.relatedFactionIds?.length) return [];
    return dataset.factions.filter((f) => activeEntry.relatedFactionIds?.includes(f.id));
  }, [activeEntry, dataset.factions]);

  const relatedMarkers = useMemo(() => {
    if (!activeEntry?.relatedMarkerIds?.length) return [];
    const list: Array<{ mapId: string; mapName: string; id: string; name: string }> = [];
    for (const m of dataset.maps) {
      for (const mk of m.markers) {
        if (activeEntry.relatedMarkerIds.includes(mk.id)) {
          list.push({ mapId: m.id, mapName: m.name, id: mk.id, name: mk.name });
        }
      }
    }
    return list;
  }, [activeEntry, dataset.maps]);

  const renderAsideContent = (onAfterJump?: () => void) => (
    <>
      <div>
        <h4 className="aside-block-title">本文大纲目录</h4>
        {toc.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>无章节标题</div>
        ) : (
          <div className="toc-list">
            {toc.map((h) => (
              <a
                key={h.id}
                href={`#${h.id}`}
                className={`toc-link lvl-${h.level}`}
                onClick={() => onAfterJump?.()}
              >
                {h.text}
              </a>
            ))}
          </div>
        )}
      </div>

      {relatedCharacters.length > 0 && (
        <div>
          <h4 className="aside-block-title">关联人物 ({relatedCharacters.length})</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {relatedCharacters.map((c) => (
              <button
                key={c.id}
                type="button"
                className="btn btn-sm"
                style={{ justifyContent: 'flex-start' }}
                onClick={() => {
                  onSelectEntity({ kind: 'character', id: c.id });
                  onAfterJump?.();
                }}
              >
                <Users size={13} color="var(--accent-gold)" />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {c.name} · {c.title.slice(0, 12)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {relatedFactions.length > 0 && (
        <div>
          <h4 className="aside-block-title">涉及势力 ({relatedFactions.length})</h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {relatedFactions.map((f) => (
              <button
                key={f.id}
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onSelectEntity({ kind: 'faction', id: f.id });
                  onAfterJump?.();
                }}
              >
                <Shield size={12} color={f.color} /> {f.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {relatedMarkers.length > 0 && (
        <div>
          <h4 className="aside-block-title">地图坐标 ({relatedMarkers.length})</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {relatedMarkers.map((mk) => (
              <button
                key={mk.id}
                type="button"
                className="btn btn-sm"
                style={{ justifyContent: 'flex-start' }}
                onClick={() => {
                  onSelectEntity({ kind: 'marker', id: mk.id, mapId: mk.mapId });
                  onAfterJump?.();
                }}
              >
                <MapPin size={13} color="var(--accent-abyss)" />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{mk.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );

  const resetFilters = () => {
    setSearchText('');
    setCategoryFilter('all');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <style>{`
        .codex-edit-two-col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }
        .codex-split-editor {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 14px;
          align-items: start;
        }
        .codex-preview-surface {
          border: 1px solid var(--border-medium);
          background: var(--bg-app);
          padding: 18px 20px;
          min-height: 420px;
          max-height: 62vh;
          overflow-y: auto;
        }
        .codex-mobile-aside-btn {
          display: none;
        }
        @media (max-width: 1180px) {
          .codex-mobile-aside-btn {
            display: inline-flex;
            position: fixed;
            right: 22px;
            bottom: 22px;
            z-index: 40;
            box-shadow: var(--shadow-modal);
          }
        }
        @media (max-width: 980px) {
          .codex-split-editor {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 720px) {
          .codex-edit-two-col {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {!IS_PUBLIC_SITE && (
        <StudioInlineHint
          workflowId="wf-02-lore-codex"
          onOpenGuide={onOpenStudioGuide}
          compact
        />
      )}

      <div className="codex-layout" style={{ flex: 1, minHeight: 0 }}>
        {/* 左侧目录与检索栏 */}
        <aside className="codex-list-pane">
          <div className="codex-list-header">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>文本设定集</strong>
              {!IS_PUBLIC_SITE && (
                <button
                  type="button"
                  data-studio-target="lore-create"
                  className={`btn btn-primary btn-sm ${
                    studioSpotlight === 'lore-create' ? 'studio-spotlight-ring' : ''
                  }`}
                  onClick={() => requestLeaveOrProceed({ type: 'create' })}
                >
                  <FilePlus2 size={13} /> 新建设定
                </button>
              )}
            </div>

            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                color="var(--text-muted)"
                style={{ position: 'absolute', left: 10, top: 10 }}
              />
              <input
                className="input"
                style={{ paddingLeft: 30, paddingRight: searchText ? 28 : 10 }}
                placeholder="筛选设定标题、标签或正文..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
              {searchText && (
                <button
                  type="button"
                  aria-label="清空搜索关键词"
                  onClick={() => setSearchText('')}
                  style={{
                    position: 'absolute',
                    right: 6,
                    top: 6,
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: 4
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="codex-cat-pills">
              <button
                type="button"
                className={`cat-pill ${categoryFilter === 'all' ? 'active' : ''}`}
                onClick={() => setCategoryFilter('all')}
              >
                全部 ({dataset.loreEntries.length})
              </button>
              {(Object.keys(LORE_CATEGORY_META) as LoreCategory[]).map((cat) => {
                const count = dataset.loreEntries.filter((e) => e.category === cat).length;
                if (count === 0 && categoryFilter !== cat) return null;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`cat-pill ${categoryFilter === cat ? 'active' : ''}`}
                    onClick={() => setCategoryFilter(cat)}
                  >
                    {LORE_CATEGORY_META[cat].label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="codex-entry-scroll">
            {filteredEntries.length === 0 ? (
              <div
                style={{
                  padding: '28px 18px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                  color: 'var(--text-muted)',
                  fontSize: 12.5
                }}
              >
                <div>未找到符合当前检索或分类条件的设定卷宗。</div>
                <button type="button" className="btn btn-sm" onClick={resetFilters}>
                  <RotateCcw size={13} /> 清空检索与筛选
                </button>
              </div>
            ) : (
              filteredEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={`codex-entry-card ${activeEntry?.id === entry.id ? 'active' : ''}`}
                  onClick={() => {
                    if (entry.id === activeEntry?.id) return;
                    requestLeaveOrProceed({ type: 'select', id: entry.id });
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span className="codex-code">{entry.code}</span>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)', textAlign: 'right' }}>
                      {LORE_CATEGORY_META[entry.category].label}
                    </span>
                  </div>
                  <div className="codex-card-title">{entry.title}</div>
                  <div className="codex-card-summary">{entry.summary}</div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* 中间阅读/编辑区 */}
        <main className="codex-reader-pane" ref={readerPaneRef}>
          {activeEntry ? (
            <div
              className="codex-reader-inner"
              style={isEditing && editViewMode === 'split' ? { maxWidth: 1120 } : undefined}
            >
              <span className="codex-vertical-stamp" aria-hidden="true">
                {activeEntry.code} ·{' '}
                {activeEntry.status === 'draft' ? '草案 // 参考稿' : '正史 // 核心归档'}
              </span>

              <div className="codex-meta-bar">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                    <span className="chip chip-gold">{activeEntry.code}</span>
                    <span className="chip">{LORE_CATEGORY_META[activeEntry.category].label}</span>
                    {activeEntry.status === 'draft' && (
                      <span className="chip chip-rust">早期草案 / 试读参考</span>
                    )}
                    {activeEntry.creatorSecret && (
                      <span className="chip chip-abyss">创作者密级</span>
                    )}
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      来源：{activeEntry.sourceFile} · {activeEntry.updatedAt}
                    </span>
                  </div>
                  {activeEntry.subtitle && !isEditing && (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{activeEntry.subtitle}</div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {!IS_PUBLIC_SITE && isEditing ? (
                    <>
                      <button type="button" className="btn btn-primary btn-sm" onClick={saveEdit}>
                        <Check size={14} /> 保存修改
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => requestLeaveOrProceed({ type: 'cancel' })}
                      >
                        <Eye size={14} /> 取消
                      </button>
                    </>
                  ) : (
                    <>
                      {!IS_PUBLIC_SITE && (
                        <button
                          type="button"
                          data-studio-target="lore-edit"
                          className={`btn btn-sm ${
                            studioSpotlight === 'lore-edit' ? 'studio-spotlight-ring' : ''
                          }`}
                          onClick={startEditCurrent}
                        >
                          <Edit3 size={14} /> 编辑正文
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() =>
                          downloadTextFile(
                            `${activeEntry.code}-${activeEntry.title}.md`,
                            activeEntry.content,
                            'text/markdown;charset=utf-8'
                          )
                        }
                      >
                        <Download size={14} /> 导出 .md
                      </button>
                      {!IS_PUBLIC_SITE && activeEntry.id.startsWith('lore-custom-') && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{
                            color: 'var(--accent-signal)',
                            borderColor: 'var(--accent-signal)'
                          }}
                          title="删除此自定义卷宗"
                          onClick={() => setConfirmDeleteId(activeEntry.id)}
                        >
                          <Trash2 size={14} /> 删除
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* 删除二次确认条 */}
              {!IS_PUBLIC_SITE && confirmDeleteId === activeEntry.id && (
                <div
                  role="alert"
                  style={{
                    marginBottom: 18,
                    padding: '12px 14px',
                    border: '1px solid var(--accent-signal)',
                    borderLeft: '3px solid var(--accent-signal)',
                    background: 'var(--accent-signal-soft)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                    <AlertTriangle size={15} color="var(--accent-signal)" />
                    <span>
                      确认永久删除自定义卷宗《<strong>{activeEntry.title}</strong>》吗？此操作不可撤销。
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        const deletingId = activeEntry.id;
                        const nextFallback = dataset.loreEntries.find((l) => l.id !== deletingId);
                        onDeleteLore(deletingId);
                        setConfirmDeleteId(null);
                        setIsEditing(false);
                        if (nextFallback) {
                          onSelectLoreId(nextFallback.id);
                        }
                      }}
                    >
                      确认删除
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      取消
                    </button>
                  </div>
                </div>
              )}

              {/* 未保存编辑离开保护提示条 */}
              {!IS_PUBLIC_SITE && isEditing && pendingLeave && (
                <div
                  role="alert"
                  style={{
                    marginBottom: 18,
                    padding: '12px 14px',
                    border: '1px solid var(--accent-rust)',
                    borderLeft: '3px solid var(--accent-rust)',
                    background: 'var(--accent-rust-soft)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                    <AlertTriangle size={15} color="var(--accent-rust)" />
                    <span>当前卷宗有尚未保存的改动，直接离开将会丢失草稿。</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        const targetAction = pendingLeave;
                        saveEdit();
                        runPendingLeaveAction(targetAction);
                      }}
                    >
                      保存并继续
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{
                        color: 'var(--accent-signal)',
                        borderColor: 'var(--accent-signal)'
                      }}
                      onClick={() => runPendingLeaveAction(pendingLeave)}
                    >
                      放弃未保存更改
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setPendingLeave(null)}
                    >
                      留在此页继续编辑
                    </button>
                  </div>
                </div>
              )}

              {!IS_PUBLIC_SITE && isEditing ? (
                <div className="form-grid">
                  <div className="codex-edit-two-col">
                    <label className="form-label">
                      卷宗标题
                      <input
                        className="input"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                      />
                    </label>
                    <label className="form-label">
                      归档状态
                      <select
                        className="select"
                        value={draftStatus}
                        onChange={(e) =>
                          setDraftStatus(e.target.value as LoreEntry['status'])
                        }
                      >
                        <option value="canonical">正史定稿</option>
                        <option value="draft">早期草案 / 试读参考</option>
                        <option value="expanding">持续扩写中</option>
                      </select>
                    </label>
                  </div>

                  <div className="codex-edit-two-col">
                    <label className="form-label">
                      副标题
                      <input
                        className="input"
                        value={draftSubtitle}
                        onChange={(e) => setDraftSubtitle(e.target.value)}
                      />
                    </label>
                    <label className="form-label">
                      所属分类
                      <select
                        className="select"
                        value={draftCategory}
                        onChange={(e) => setDraftCategory(e.target.value as LoreCategory)}
                      >
                        {(Object.keys(LORE_CATEGORY_META) as LoreCategory[]).map((cat) => (
                          <option key={cat} value={cat}>
                            {LORE_CATEGORY_META[cat].label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="codex-edit-two-col">
                    <label className="form-label">
                      标签（逗号或空格分隔）
                      <input
                        className="input"
                        value={draftTags}
                        onChange={(e) => setDraftTags(e.target.value)}
                      />
                    </label>
                    <label className="form-label">
                      可见密级控制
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
                          checked={draftCreatorSecret}
                          onChange={(e) => setDraftCreatorSecret(e.target.checked)}
                        />
                        <Lock size={13} color="var(--accent-abyss)" />
                        <span style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                          设为创作者密级（Public 站点不公开）
                        </span>
                      </div>
                    </label>
                  </div>

                  <label className="form-label">
                    一句话摘要
                    <input
                      className="input"
                      value={draftSummary}
                      onChange={(e) => setDraftSummary(e.target.value)}
                    />
                  </label>

                  {/* 编辑器工具栏：双链选择器 + 预览模式切换 */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                      padding: '8px 10px',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface-2)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', position: 'relative' }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setLinkPickerOpen((v) => !v)}
                      >
                        <Link2 size={13} /> [[插入双链]]
                      </button>
                      {isDirty && (
                        <span className="chip chip-rust">有未保存改动</span>
                      )}
                    </div>

                    <div style={{ display: 'inline-flex', border: '1px solid var(--border-medium)' }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${editViewMode === 'edit' ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ border: 'none' }}
                        onClick={() => setEditViewMode('edit')}
                      >
                        纯编辑
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${editViewMode === 'split' ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ border: 'none', borderLeft: '1px solid var(--border-subtle)' }}
                        onClick={() => setEditViewMode('split')}
                      >
                        <Columns2 size={13} /> 双栏对照
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${editViewMode === 'preview' ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ border: 'none', borderLeft: '1px solid var(--border-subtle)' }}
                        onClick={() => setEditViewMode('preview')}
                      >
                        <Eye size={13} /> 实时预览
                      </button>
                    </div>
                  </div>

                  {/* [[插入双链]] 实体选择面板 */}
                  {linkPickerOpen && (
                    <div
                      style={{
                        border: '1px solid var(--border-medium)',
                        borderLeft: '3px solid var(--accent-phase)',
                        background: 'var(--bg-surface-2)',
                        padding: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}>
                          选择已有实体插入 [[双向链接]]
                        </strong>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setLinkPickerOpen(false)}
                        >
                          <X size={13} />
                        </button>
                      </div>
                      <input
                        className="input"
                        placeholder="输入人物、势力、地标或设定名称筛选..."
                        value={linkQuery}
                        onChange={(e) => setLinkQuery(e.target.value)}
                      />
                      <div
                        style={{
                          maxHeight: 190,
                          overflowY: 'auto',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 6
                        }}
                      >
                        {filteredLinkOptions.length === 0 ? (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            无匹配词条，可直接在正文中手写 [[自定义词条]]。
                          </span>
                        ) : (
                          filteredLinkOptions.map((item) => (
                            <button
                              key={`${item.kind}-${item.label}`}
                              type="button"
                              className="btn btn-sm"
                              onClick={() => insertWikiLinkAtCursor(item.label)}
                              title={`${item.kindLabel} · ${item.sub}`}
                            >
                              <span
                                style={{
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: 10,
                                  color: 'var(--accent-phase)'
                                }}
                              >
                                {item.kindLabel}
                              </span>
                              <span>{item.label}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* 正文输入与实时预览 */}
                  <div className={editViewMode === 'split' ? 'codex-split-editor' : ''}>
                    {editViewMode !== 'preview' && (
                      <label className="form-label">
                        Markdown 正文（支持 [[人物/势力/地标/设定名]] 双向链接）
                        <textarea
                          ref={textareaRef}
                          className="textarea"
                          style={{
                            minHeight: 420,
                            fontFamily: 'var(--font-mono)',
                            fontSize: 13
                          }}
                          value={draftContent}
                          onChange={(e) => setDraftContent(e.target.value)}
                        />
                      </label>
                    )}

                    {editViewMode !== 'edit' && (
                      <div>
                        <div
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            marginBottom: 5
                          }}
                        >
                          实时渲染预览（含双链识别与首段排版）
                        </div>
                        <div className="codex-preview-surface">
                          <MarkdownRenderer
                            content={draftContent}
                            entityLookup={entityLookup}
                            onSelectEntity={onSelectEntity}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
                    {activeEntry.tags.map((tag) => (
                      <span key={tag} className="chip">
                        <Tag size={11} /> {tag}
                      </span>
                    ))}
                  </div>
                  <MarkdownRenderer
                    content={activeEntry.content}
                    entityLookup={entityLookup}
                    onSelectEntity={onSelectEntity}
                  />
                </>
              )}
            </div>
          ) : (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              暂无设定条目
            </div>
          )}
        </main>

        {/* 右侧大纲与跨模块关联 */}
        <aside className="codex-aside-pane">{renderAsideContent()}</aside>
      </div>

      {/* 中小屏（<=1180px）大纲与关联悬浮触发按钮 */}
      {activeEntry && (
        <button
          type="button"
          className="btn btn-primary btn-sm codex-mobile-aside-btn"
          onClick={() => setMobileAsideOpen(true)}
        >
          <ListTree size={14} /> 大纲与关联
        </button>
      )}

      {/* 中小屏大纲与关联侧边抽屉 */}
      {mobileAsideOpen && activeEntry && (
        <div className="drawer-backdrop" onClick={() => setMobileAsideOpen(false)}>
          <div
            className="entity-drawer"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="当前卷宗大纲与关联实体"
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 10,
                borderBottom: '1px solid var(--border-medium)'
              }}
            >
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>
                大纲与跨模块关联
              </strong>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMobileAsideOpen(false)}
                aria-label="关闭大纲抽屉"
              >
                <X size={15} />
              </button>
            </div>
            {renderAsideContent(() => setMobileAsideOpen(false))}
          </div>
        </div>
      )}
    </div>
  );
};
