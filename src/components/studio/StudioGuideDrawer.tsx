import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookMarked,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  RotateCcw,
  Sparkles,
  X
} from 'lucide-react';
import type { ViewId } from '../../types/world';
import {
  STUDIO_WORKFLOWS,
  getWorkflowById,
  type StudioWorkflowGuide
} from '../../config/studioGuideData';
import {
  clearStudioGuideState,
  downloadTextFile,
  loadStudioGuideState,
  saveStudioGuideState
} from '../../utils/storage';
import '../../styles/studio-guide.css';

export interface StudioGuideDrawerProps {
  open: boolean;
  activeWorkflowId?: string | null;
  activeView: ViewId;
  onClose: () => void;
  onNavigateWorkflow: (workflowId: string) => void;
}

type GuideFilter = 'all' | 'current' | 'pending';

export const StudioGuideDrawer: React.FC<StudioGuideDrawerProps> = ({
  open,
  activeWorkflowId,
  activeView,
  onClose,
  onNavigateWorkflow
}) => {
  const [guideState, setGuideState] = useState(() => loadStudioGuideState());
  const [filter, setFilter] = useState<GuideFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(
    () => activeWorkflowId || guideState.lastWorkflowId || STUDIO_WORKFLOWS[0]?.id || ''
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setGuideState(loadStudioGuideState());
      if (activeWorkflowId && getWorkflowById(activeWorkflowId)) {
        setSelectedId(activeWorkflowId);
      } else {
        const currentViewWf = STUDIO_WORKFLOWS.find((w) => w.view === activeView);
        if (currentViewWf) setSelectedId(currentViewWf.id);
      }
    }
  }, [open, activeWorkflowId, activeView]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const completedSet = useMemo(
    () => new Set(guideState.completedWorkflows),
    [guideState.completedWorkflows]
  );

  const filteredWorkflows = useMemo<StudioWorkflowGuide[]>(() => {
    if (filter === 'current') {
      const current = STUDIO_WORKFLOWS.filter((w) => w.view === activeView);
      return current.length > 0 ? current : STUDIO_WORKFLOWS;
    }
    if (filter === 'pending') {
      return STUDIO_WORKFLOWS.filter((w) => !completedSet.has(w.id));
    }
    return STUDIO_WORKFLOWS;
  }, [filter, activeView, completedSet]);

  const activeWorkflow = useMemo(
    () =>
      getWorkflowById(selectedId) ??
      filteredWorkflows[0] ??
      STUDIO_WORKFLOWS[0],
    [selectedId, filteredWorkflows]
  );

  if (!open || !activeWorkflow) return null;

  const completedCount = STUDIO_WORKFLOWS.filter((w) => completedSet.has(w.id)).length;
  const progressPct = Math.round((completedCount / STUDIO_WORKFLOWS.length) * 100);
  const isCompleted = completedSet.has(activeWorkflow.id);

  const toggleCompleted = (id: string) => {
    const nextCompleted = completedSet.has(id)
      ? guideState.completedWorkflows.filter((item) => item !== id)
      : [...guideState.completedWorkflows, id];
    const nextState = {
      ...guideState,
      completedWorkflows: nextCompleted,
      lastWorkflowId: id
    };
    setGuideState(nextState);
    saveStudioGuideState(nextState);
    window.dispatchEvent(new Event('xunmeng-studio-guide-sync'));
  };

  const handleResetProgress = () => {
    clearStudioGuideState();
    setGuideState({ completedWorkflows: [], collapsedHints: [] });
    window.dispatchEvent(new Event('xunmeng-studio-guide-sync'));
  };

  const handleCopyTemplate = async (wf: StudioWorkflowGuide) => {
    if (!wf.mdTemplate) return;
    try {
      await navigator.clipboard.writeText(wf.mdTemplate);
      setCopiedId(wf.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      downloadTextFile(`${wf.id}-template.md`, wf.mdTemplate, 'text/markdown;charset=utf-8');
    }
  };

  return (
    <div className="studio-guide-backdrop" onClick={onClose}>
      <aside
        className="studio-guide-drawer"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="创作者工作台引导向导"
      >
        <div className="studio-guide-header">
          <div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                letterSpacing: '0.18em',
                color: 'var(--accent-signal)'
              }}
            >
              创作向导 // 仅团队创作工作台可见
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                margin: '4px 0 0',
                fontSize: 22,
                fontWeight: 800
              }}
            >
              寻梦大地 · 创作者编辑向导
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
              覆盖 Markdown 导入与 7 大核心编辑流程；点击直达工作台会自动聚焦高亮目标按钮。
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onClose}
            aria-label="关闭创作向导"
          >
            <X size={15} /> 关闭
          </button>
        </div>

        <div className="studio-guide-progress">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 260px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)' }}>
              已掌握 {completedCount} / {STUDIO_WORKFLOWS.length}
            </span>
            <div className="studio-guide-progress-track" aria-hidden="true">
              <div className="studio-guide-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`cat-pill ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              全部 8 项
            </button>
            <button
              type="button"
              className={`cat-pill ${filter === 'current' ? 'active' : ''}`}
              onClick={() => setFilter('current')}
            >
              当前工作台
            </button>
            <button
              type="button"
              className={`cat-pill ${filter === 'pending' ? 'active' : ''}`}
              onClick={() => setFilter('pending')}
            >
              待掌握
            </button>
            {completedCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleResetProgress}
                title="清空已掌握进度与折叠状态"
              >
                <RotateCcw size={12} /> 重置进度
              </button>
            )}
          </div>
        </div>

        <div className="studio-guide-body">
          <div className="studio-guide-list" role="tablist" aria-label="创作流程目录">
            {filteredWorkflows.length === 0 ? (
              <div style={{ padding: 18, fontSize: 12, color: 'var(--text-muted)' }}>
                全部 8 项创作流程均已标记为「已掌握」。
              </div>
            ) : (
              filteredWorkflows.map((wf) => {
                const done = completedSet.has(wf.id);
                const isSelected = wf.id === activeWorkflow.id;
                return (
                  <button
                    key={wf.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`studio-guide-item ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedId(wf.id)}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 10.5,
                          color: isSelected ? 'var(--accent-signal)' : 'var(--text-muted)'
                        }}
                      >
                        {wf.order}
                      </span>
                      <span
                        style={{
                          fontSize: 12.5,
                          fontWeight: isSelected ? 700 : 500,
                          color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {wf.shortTitle}
                      </span>
                    </span>
                    {done ? (
                      <CheckCircle2 size={14} color="var(--accent-emerald)" />
                    ) : (
                      <Circle size={13} color="var(--text-muted)" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="studio-guide-detail">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--accent-signal)', letterSpacing: '0.14em' }}>
                  创作流程 {activeWorkflow.order} // 目标控件 #{activeWorkflow.targetId}
                </div>
                <h3 style={{ margin: '4px 0 6px', fontSize: 20, fontFamily: 'var(--font-display)', fontWeight: 800 }}>
                  {activeWorkflow.title}
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                  {activeWorkflow.summary}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const nextState = { ...guideState, lastWorkflowId: activeWorkflow.id };
                  setGuideState(nextState);
                  saveStudioGuideState(nextState);
                  onNavigateWorkflow(activeWorkflow.id);
                  onClose();
                }}
              >
                <Sparkles size={14} /> 直达对应工作台并高亮目标 <ArrowUpRight size={14} />
              </button>

              <button
                type="button"
                className={`btn ${isCompleted ? 'btn-phase' : ''}`}
                onClick={() => toggleCompleted(activeWorkflow.id)}
              >
                {isCompleted ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                <span>{isCompleted ? '已掌握此流程' : '标记为已掌握'}</span>
              </button>
            </div>

            <div className="studio-guide-section">
              <h4>操作步骤</h4>
              <ol className="studio-guide-steps">
                {activeWorkflow.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="studio-guide-section">
              <h4>
                <BookMarked size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                正典规范与质量检查点
              </h4>
              <ul className="studio-guide-checks">
                {activeWorkflow.checkpoints.map((cp, i) => (
                  <li key={i}>{cp}</li>
                ))}
              </ul>
            </div>

            {activeWorkflow.mdTemplate && (
              <div className="studio-guide-section">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                  <h4 style={{ margin: 0 }}>标准设定 .md 模板参考</h4>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleCopyTemplate(activeWorkflow)}
                    >
                      {copiedId === activeWorkflow.id ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedId === activeWorkflow.id ? '已复制' : '复制模板'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        downloadTextFile(
                          '寻梦大地-标准设定模板.md',
                          activeWorkflow.mdTemplate!,
                          'text/markdown;charset=utf-8'
                        )
                      }
                    >
                      <Download size={12} /> 下载 .md
                    </button>
                  </div>
                </div>
                <pre className="studio-guide-template">{activeWorkflow.mdTemplate}</pre>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
