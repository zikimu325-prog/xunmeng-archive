import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  MapPin,
  Search,
  Shield,
  Tag,
  Trash2,
  Users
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

interface LoreCodexViewProps {
  dataset: ArchiveDataset;
  selectedLoreId: string;
  onSelectLoreId: (id: string) => void;
  onSelectEntity: (ref: QuickEntityRef) => void;
  onUpsertLore: (entry: LoreEntry) => void;
  onDeleteLore: (id: string) => void;
}

export const LoreCodexView: React.FC<LoreCodexViewProps> = ({
  dataset,
  selectedLoreId,
  onSelectLoreId,
  onSelectEntity,
  onUpsertLore,
  onDeleteLore
}) => {
  const [categoryFilter, setCategoryFilter] = useState<LoreCategory | 'all'>('all');
  const [searchText, setSearchText] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // 编辑草稿状态
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [draftCategory, setDraftCategory] = useState<LoreCategory>('cosmology');
  const [draftTags, setDraftTags] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [draftContent, setDraftContent] = useState('');

  const entityLookup = useMemo(() => buildEntityLookup(dataset), [dataset]);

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
    () => (activeEntry ? extractMarkdownToc(activeEntry.content) : []),
    [activeEntry]
  );

  const startEditCurrent = () => {
    if (!activeEntry) return;
    setDraftTitle(activeEntry.title);
    setDraftSubtitle(activeEntry.subtitle ?? '');
    setDraftCategory(activeEntry.category);
    setDraftTags(activeEntry.tags.join(', '));
    setDraftSummary(activeEntry.summary);
    setDraftContent(activeEntry.content);
    setIsEditing(true);
  };

  const createNewEntry = () => {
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
      content: `# 未命名设定卷宗\n\n在这里编写设定正文，支持标准 Markdown 语法与双向链接，例如 [[林希]]、[[学院城]] 或 [[生朝漠]]。\n\n## 核心要素\n* 要点一\n* 要点二\n`
    };
    onUpsertLore(newEntry);
    onSelectLoreId(id);
    setDraftTitle(newEntry.title);
    setDraftSubtitle(newEntry.subtitle ?? '');
    setDraftCategory(newEntry.category);
    setDraftTags(newEntry.tags.join(', '));
    setDraftSummary(newEntry.summary);
    setDraftContent(newEntry.content);
    setIsEditing(true);
  };

  const saveEdit = () => {
    if (!activeEntry) return;
    onUpsertLore({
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
      updatedAt: '本地已修改'
    });
    setIsEditing(false);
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

  return (
    <div className="codex-layout">
      {/* 左侧目录与检索栏 */}
      <aside className="codex-list-pane">
        <div className="codex-list-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>文本设定集</strong>
            {!IS_PUBLIC_SITE && (
              <button type="button" className="btn btn-primary btn-sm" onClick={createNewEntry}>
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
              style={{ paddingLeft: 30 }}
              placeholder="筛选设定标题、标签或正文..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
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
                  {LORE_CATEGORY_META[cat].label.slice(0, 4)} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="codex-entry-scroll">
          {filteredEntries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={`codex-entry-card ${activeEntry?.id === entry.id ? 'active' : ''}`}
              onClick={() => {
                setIsEditing(false);
                onSelectLoreId(entry.id);
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="codex-code">{entry.code}</span>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  {LORE_CATEGORY_META[entry.category].label.slice(0, 4)}
                </span>
              </div>
              <div className="codex-card-title">{entry.title}</div>
              <div className="codex-card-summary">{entry.summary}</div>
            </button>
          ))}
        </div>
      </aside>

      {/* 中间阅读/编辑区 */}
      <main className="codex-reader-pane">
        {activeEntry ? (
          <div className="codex-reader-inner">
            <span className="codex-vertical-stamp" aria-hidden="true">
              {activeEntry.code} · {activeEntry.status === 'draft' ? 'DRAFT // 草案参考' : 'CANONICAL // 正史档案'}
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

              <div style={{ display: 'flex', gap: 8 }}>
                {isEditing ? (
                  <>
                    <button type="button" className="btn btn-primary btn-sm" onClick={saveEdit}>
                      <Check size={14} /> 保存修改
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setIsEditing(false)}
                    >
                      <Eye size={14} /> 取消
                    </button>
                  </>
                ) : (
                  <>
                    {!IS_PUBLIC_SITE && (
                      <button type="button" className="btn btn-sm" onClick={startEditCurrent}>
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
                    {activeEntry.id.startsWith('lore-custom-') && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ color: '#E06C75' }}
                        onClick={() => {
                          onDeleteLore(activeEntry.id);
                          setIsEditing(false);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {isEditing ? (
              <div className="form-grid">
                <label className="form-label">
                  卷宗标题
                  <input
                    className="input"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                  />
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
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
                <label className="form-label">
                  标签（逗号或空格分隔）
                  <input
                    className="input"
                    value={draftTags}
                    onChange={(e) => setDraftTags(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  一句话摘要
                  <input
                    className="input"
                    value={draftSummary}
                    onChange={(e) => setDraftSummary(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  Markdown 正文（支持 [[人物/势力/地标/设定名]] 双向链接）
                  <textarea
                    className="textarea"
                    style={{ minHeight: 380, fontFamily: 'var(--font-mono)', fontSize: 13 }}
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                  />
                </label>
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
      <aside className="codex-aside-pane">
        <div>
          <h4 className="aside-block-title">本文大纲 TOC</h4>
          {toc.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>无章节标题</div>
          ) : (
            <div className="toc-list">
              {toc.map((h) => (
                <a key={h.id} href={`#${h.id}`} className={`toc-link lvl-${h.level}`}>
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
                  onClick={() => onSelectEntity({ kind: 'character', id: c.id })}
                >
                  <Users size={13} color="var(--accent-gold)" />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.name} · {c.title.slice(0, 10)}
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
                  onClick={() => onSelectEntity({ kind: 'faction', id: f.id })}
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
                  onClick={() =>
                    onSelectEntity({ kind: 'marker', id: mk.id, mapId: mk.mapId })
                  }
                >
                  <MapPin size={13} color="var(--accent-abyss)" />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{mk.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
