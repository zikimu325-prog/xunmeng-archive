import React, { useEffect } from 'react';
import { ArrowUpRight, BookOpen, MapPin, Shield, Users, X } from 'lucide-react';
import type { ArchiveDataset, QuickEntityRef } from '../types/world';
import { CHARACTER_GROUP_META } from '../data/characters';

interface EntityQuickDrawerProps {
  entity: QuickEntityRef | null;
  dataset: ArchiveDataset;
  onClose: () => void;
  onJumpToView: (ref: QuickEntityRef) => void;
}

export const EntityQuickDrawer: React.FC<EntityQuickDrawerProps> = ({
  entity,
  dataset,
  onClose,
  onJumpToView
}) => {
  useEffect(() => {
    if (!entity) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entity, onClose]);

  if (!entity) return null;

  const renderBody = () => {
    if (entity.kind === 'lore') {
      const lore = dataset.loreEntries.find((l) => l.id === entity.id);
      if (!lore) return null;
      return (
        <>
          <div className="chip chip-phase" style={{ alignSelf: 'flex-start' }}>
            <BookOpen size={12} /> {lore.code} · 设定卷宗
          </div>
          <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0 }}>{lore.title}</h2>
          {lore.subtitle && (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{lore.subtitle}</div>
          )}
          <p style={{ color: 'var(--text-secondary)', margin: 0, lineHeight: 1.8 }}>
            {lore.summary}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {lore.tags.map((t) => (
              <span key={t} className="chip">
                #{t}
              </span>
            ))}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            来源文档：<code>{lore.sourceFile}</code>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onJumpToView(entity);
              onClose();
            }}
          >
            在文本设定集中展开全文 <ArrowUpRight size={15} />
          </button>
        </>
      );
    }

    if (entity.kind === 'character') {
      const char = dataset.characters.find((c) => c.id === entity.id);
      if (!char) return null;
      const groupMeta = CHARACTER_GROUP_META[char.group];
      const rels = dataset.relations.filter(
        (r) => r.source === char.id || r.target === char.id
      );

      return (
        <>
          <div className="chip chip-gold" style={{ alignSelf: 'flex-start' }}>
            <Users size={12} /> {groupMeta.label}
          </div>
          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0 }}>{char.name}</h2>
            <div style={{ color: 'var(--accent-gold)', fontSize: 13, marginTop: 2 }}>
              {char.title}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 8,
              padding: 12,
              borderRadius: 0,
              background: 'var(--bg-surface-2)',
              border: '1px solid var(--border-subtle)',
              fontSize: 12
            }}
          >
            <div>
              <span style={{ color: 'var(--text-muted)' }}>所属 / 阵营：</span>
              <div style={{ fontWeight: 600 }}>{char.factionName}</div>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>活跃地域：</span>
              <div style={{ fontWeight: 600 }}>{char.region}</div>
            </div>
            {char.powerTag && (
              <div style={{ gridColumn: '1 / -1' }}>
                <span style={{ color: 'var(--text-muted)' }}>核心能力 / 相位：</span>
                <div style={{ color: 'var(--accent-phase)', fontWeight: 600 }}>{char.powerTag}</div>
              </div>
            )}
          </div>

          <p style={{ color: 'var(--text-secondary)', margin: 0, lineHeight: 1.8 }}>
            {char.details}
          </p>

          {rels.length > 0 && (
            <div>
              <div className="aside-block-title">已知人物连线（{rels.length}）</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {rels.map((r) => {
                  const otherId = r.source === char.id ? r.target : r.source;
                  const other = dataset.characters.find((c) => c.id === otherId);
                  if (!other) return null;
                  return (
                    <div
                      key={r.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 0,
                        background: 'var(--bg-surface-2)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: 12
                      }}
                    >
                      <strong>{other.name}</strong> ·{' '}
                      <span style={{ color: 'var(--accent-gold)' }}>{r.label}</span>
                      <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{r.description}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onJumpToView(entity);
              onClose();
            }}
          >
            在人物关系图中定位 <ArrowUpRight size={15} />
          </button>
        </>
      );
    }

    if (entity.kind === 'faction') {
      const fac = dataset.factions.find((f) => f.id === entity.id);
      if (!fac) return null;
      return (
        <>
          <div className="chip chip-rust" style={{ alignSelf: 'flex-start' }}>
            <Shield size={12} /> 十强势力棋局
          </div>
          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0 }}>{fac.name}</h2>
            <div style={{ color: 'var(--text-muted)', fontSize: 12.5, marginTop: 2 }}>
              {fac.stance} · {fac.region}
            </div>
          </div>
          <p style={{ color: 'var(--text-secondary)', margin: 0, lineHeight: 1.8 }}>
            {fac.summary}
          </p>
          <div
            style={{
              padding: 12,
              borderRadius: 0,
              background: 'var(--bg-surface-2)',
              borderLeft: `3px solid ${fac.color}`
            }}
          >
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 4 }}>
              核心时代矛盾
            </div>
            <div style={{ fontSize: 13 }}>{fac.coreTension}</div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {fac.tags.map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onJumpToView(entity);
              onClose();
            }}
          >
            前往模块化世界观查看棋局 <ArrowUpRight size={15} />
          </button>
        </>
      );
    }

    const mapObj = dataset.maps.find((m) => m.id === entity.mapId);
    const marker = mapObj?.markers.find((mk) => mk.id === entity.id);
    if (!mapObj || !marker) return null;
    return (
      <>
        <div className="chip chip-abyss" style={{ alignSelf: 'flex-start' }}>
          <MapPin size={12} /> {mapObj.name}
        </div>
        <div>
          <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0 }}>{marker.name}</h2>
          {marker.subtitle && (
            <div style={{ color: 'var(--accent-gold)', fontSize: 13, marginTop: 2 }}>
              {marker.subtitle}
            </div>
          )}
        </div>
        <p style={{ color: 'var(--text-secondary)', margin: 0, lineHeight: 1.8 }}>
          {marker.details}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {marker.tags.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            onJumpToView(entity);
            onClose();
          }}
        >
          在多层交互地图中定位 <ArrowUpRight size={15} />
        </button>
      </>
    );
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="entity-drawer" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)', letterSpacing: '0.12em' }}>
            跨档案快速查阅
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="关闭快速查阅抽屉"
          >
            <X size={16} />
          </button>
        </div>
        <div className="divider" />
        {renderBody()}
      </aside>
    </div>
  );
};
