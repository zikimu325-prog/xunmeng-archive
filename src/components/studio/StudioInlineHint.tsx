import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { IS_PUBLIC_SITE } from '../../config/siteMode';
import { getWorkflowById } from '../../config/studioGuideData';
import { loadStudioGuideState, saveStudioGuideState } from '../../utils/storage';
import '../../styles/studio-guide.css';

export interface StudioInlineHintProps {
  workflowId: string;
  secondaryWorkflowIds?: string[];
  onOpenGuide?: (workflowId: string) => void;
  compact?: boolean;
}

export const StudioInlineHint: React.FC<StudioInlineHintProps> = ({
  workflowId,
  secondaryWorkflowIds,
  onOpenGuide,
  compact = false
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    const st = loadStudioGuideState();
    return st.collapsedHints.includes(workflowId);
  });

  useEffect(() => {
    const syncState = () => {
      const st = loadStudioGuideState();
      setCollapsed(st.collapsedHints.includes(workflowId));
    };
    syncState();
    window.addEventListener('xunmeng-studio-guide-sync', syncState);
    return () => window.removeEventListener('xunmeng-studio-guide-sync', syncState);
  }, [workflowId]);

  if (IS_PUBLIC_SITE) return null;

  const wf = getWorkflowById(workflowId);
  if (!wf) return null;

  const secondaryWfs = (secondaryWorkflowIds ?? [])
    .map((id) => getWorkflowById(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const toggleCollapsed = (next: boolean) => {
    setCollapsed(next);
    const prev = loadStudioGuideState();
    const nextHints = next
      ? Array.from(new Set([...prev.collapsedHints, workflowId]))
      : prev.collapsedHints.filter((id) => id !== workflowId);
    saveStudioGuideState({ ...prev, collapsedHints: nextHints });
  };

  if (collapsed) {
    return (
      <div
        className={`studio-inline-hint-collapsed ${
          compact ? 'studio-inline-hint-collapsed--compact' : ''
        }`}
      >
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => toggleCollapsed(false)}
          title="展开当前工作台创作快捷引导"
        >
          <ChevronDown size={13} />
          <span>展开创作提示 · {wf.shortTitle}</span>
        </button>
        {onOpenGuide && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onOpenGuide(wf.id)}
          >
            <BookOpen size={13} />
            <span>完整向导</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`studio-inline-hint ${compact ? 'studio-inline-hint--compact' : ''}`}
      role="note"
      aria-label={`${wf.title}情境提示`}
    >
      <div className="studio-inline-hint-main">
        <span className="studio-inline-hint-badge">引导 {wf.order}</span>
        <div className="studio-inline-hint-text">
          <strong>{wf.title}：</strong>
          <span>{wf.quickTip}</span>
        </div>
      </div>

      <div className="studio-inline-hint-actions">
        {onOpenGuide && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onOpenGuide(wf.id)}
          >
            <Sparkles size={12} />
            <span>打开{wf.shortTitle}向导</span>
          </button>
        )}
        {onOpenGuide &&
          secondaryWfs.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className="btn btn-sm"
              onClick={() => onOpenGuide(sec.id)}
            >
              <span>{sec.shortTitle}向导</span>
            </button>
          ))}
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => toggleCollapsed(true)}
          title="收起本工作台提示"
        >
          <ChevronUp size={13} />
          <span>收起</span>
        </button>
      </div>
    </div>
  );
};
