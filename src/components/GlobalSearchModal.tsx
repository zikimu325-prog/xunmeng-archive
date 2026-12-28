import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, MapPin, Search, Shield, Users, X } from 'lucide-react';
import type { ArchiveDataset, QuickEntityRef } from '../types/world';
import { useDreamEggs } from './DreamEggsContext';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  dataset: ArchiveDataset;
  onNavigateEntity: (ref: QuickEntityRef) => void;
}

interface SearchHit {
  key: string;
  ref: QuickEntityRef;
  kindLabel: string;
  title: string;
  subtitle: string;
}

const QUICK_SUGGESTIONS = [
  '林希',
  '肖芸',
  '游沙城',
  '暗阶',
  '远构之门',
  '戒律空庭',
  '维嘉尔罗',
  '安娜 ca003'
];

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  dataset,
  onNavigateEntity
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { dreamLevel, triggerSearchCodeWord } = useDreamEggs();

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [open, onClose]);

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const results: SearchHit[] = [];

    for (const lore of dataset.loreEntries) {
      const hay = `${lore.code} ${lore.title} ${lore.subtitle ?? ''} ${lore.summary} ${lore.tags.join(' ')} ${lore.content}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          key: `lore-${lore.id}`,
          ref: { kind: 'lore', id: lore.id },
          kindLabel: '设定卷宗',
          title: lore.title,
          subtitle: `${lore.code} · ${lore.summary}`
        });
      }
    }

    for (const char of dataset.characters) {
      const hay = `${char.name} ${char.title} ${char.factionName} ${char.region} ${char.summary} ${char.tags.join(' ')}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          key: `char-${char.id}`,
          ref: { kind: 'character', id: char.id },
          kindLabel: '人物档案',
          title: `${char.name} — ${char.title}`,
          subtitle: `${char.factionName} · ${char.summary}`
        });
      }
    }

    for (const fac of dataset.factions) {
      const hay = `${fac.name} ${fac.region} ${fac.stance} ${fac.summary} ${fac.tags.join(' ')}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          key: `fac-${fac.id}`,
          ref: { kind: 'faction', id: fac.id },
          kindLabel: '势力组织',
          title: fac.name,
          subtitle: `${fac.stance} · ${fac.region}`
        });
      }
    }

    for (const worldMap of dataset.maps) {
      for (const mk of worldMap.markers) {
        const hay = `${mk.name} ${mk.subtitle ?? ''} ${mk.summary} ${mk.tags.join(' ')} ${worldMap.name}`.toLowerCase();
        if (!q || hay.includes(q)) {
          results.push({
            key: `mk-${worldMap.id}-${mk.id}`,
            ref: { kind: 'marker', id: mk.id, mapId: worldMap.id },
            kindLabel: '地图地标',
            title: mk.name,
            subtitle: `${worldMap.name} · ${mk.summary}`
          });
        }
      }
    }

    return results.slice(0, 28);
  }, [dataset, query]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-hit-index="${selectedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [open, selectedIndex, hits.length]);

  if (!open) return null;

  const iconForKind = (kind: QuickEntityRef['kind']) => {
    switch (kind) {
      case 'lore':
        return <BookOpen size={15} color="var(--accent-phase)" />;
      case 'character':
        return <Users size={15} color="var(--accent-gold)" />;
      case 'faction':
        return <Shield size={15} color="var(--accent-rust)" />;
      case 'marker':
        return <MapPin size={15} color="var(--accent-abyss)" />;
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '14px 16px',
            borderBottom: '1px solid var(--border-subtle)'
          }}
        >
          <Search size={17} color="var(--accent-gold)" />
          <input
            ref={inputRef}
            className="input"
            style={{ border: 'none', background: 'transparent', padding: 0, fontSize: 15 }}
            placeholder={
              dreamLevel >= 2
                ? '搜索并不存在的东西……'
                : dreamLevel === 1
                ? '搜索你记得的东西……'
                : '搜索设定词条、人物（如 林希 / 爱德琳）、势力或地标（如 游沙城 / 暗阶）...'
            }
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (triggerSearchCodeWord(val)) {
                onClose();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose();
                return;
              }
              if (e.key === 'ArrowDown' && hits.length > 0) {
                e.preventDefault();
                setSelectedIndex((prev) => (prev + 1) % hits.length);
                return;
              }
              if (e.key === 'ArrowUp' && hits.length > 0) {
                e.preventDefault();
                setSelectedIndex((prev) => (prev - 1 + hits.length) % hits.length);
                return;
              }
              if (e.key === 'Enter' && hits.length > 0) {
                e.preventDefault();
                const target = hits[selectedIndex] ?? hits[0];
                if (target) {
                  onNavigateEntity(target.ref);
                  onClose();
                }
              }
            }}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="关闭全局搜索"
          >
            <X size={16} />
          </button>
        </div>

        {!query.trim() && (
          <div
            style={{
              padding: '8px 16px',
              borderBottom: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface-2)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap'
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10.5,
                color: 'var(--text-muted)',
                marginRight: 4
              }}
            >
              快捷直达：
            </span>
            {QUICK_SUGGESTIONS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="cat-pill"
                onClick={() => setQuery(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        <div
          ref={listRef}
          style={{ overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}
        >
          {hits.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
              未检索到匹配“{query}”的档案，可在设定集或工坊中新增此条目。
            </div>
          ) : (
            hits.map((hit, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={hit.key}
                  type="button"
                  data-hit-index={idx}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onNavigateEntity(hit.ref);
                    onClose();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 11,
                    padding: '10px 12px',
                    borderRadius: 4,
                    border: `1px solid ${isSelected ? 'var(--accent-signal)' : 'transparent'}`,
                    background: isSelected ? 'var(--bg-hover)' : 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ marginTop: 2 }}>{iconForKind(hit.ref.kind)}</span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{hit.title}</span>
                      <span className="chip" style={{ fontSize: 10.5 }}>
                        {hit.kindLabel}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--text-muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        marginTop: 2
                      }}
                    >
                      {hit.subtitle}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div
          style={{
            padding: '7px 16px',
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface-2)',
            fontFamily: 'var(--font-mono)',
            fontSize: 10.5,
            color: 'var(--text-muted)',
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <span>↑ ↓ 选择条目 · Enter 打开档案 · Esc 关闭</span>
          <span>共 {hits.length} 条命中</span>
        </div>
      </div>
    </div>
  );
};
