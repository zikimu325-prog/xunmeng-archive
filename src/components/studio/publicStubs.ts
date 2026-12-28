import type React from 'react';
import type { ViewId } from '../../types/world';

export type StudioTargetId =
  | 'md-import'
  | 'lore-create'
  | 'lore-edit'
  | 'char-add'
  | 'rel-add'
  | 'marker-place'
  | 'map-layer-add'
  | 'timeline-add'
  | 'module-add';

export type WorldviewGuideTab =
  | 'cosmology'
  | 'power'
  | 'factions'
  | 'timeline'
  | 'naming'
  | 'game'
  | 'modules';

export interface StudioWorkflowGuide {
  id: string;
  order: string;
  title: string;
  shortTitle: string;
  view: ViewId;
  worldviewTab?: WorldviewGuideTab;
  targetId: StudioTargetId;
  summary: string;
  quickTip: string;
  steps: string[];
  checkpoints: string[];
  mdTemplate?: string;
}

export interface StudioGuideDrawerProps {
  open: boolean;
  activeWorkflowId?: string | null;
  activeView: ViewId;
  onClose: () => void;
  onNavigateWorkflow: (workflowId: string) => void;
}

export interface StudioInlineHintProps {
  workflowId: string;
  secondaryWorkflowIds?: string[];
  onOpenGuide?: (workflowId: string) => void;
  compact?: boolean;
}

export interface StudioBackCard {
  title: string;
  markerId: string;
  text: string;
}

export const STUDIO_BACK_CARDS: ReadonlyArray<StudioBackCard> = [];

export const STANDARD_LORE_MD_TEMPLATE = '';
export const STUDIO_WORKFLOWS: StudioWorkflowGuide[] = [];

export function getWorkflowById(_id: string): StudioWorkflowGuide | undefined {
  return undefined;
}

export function getWorkflowByView(
  _view: ViewId,
  _worldviewTab?: WorldviewGuideTab
): StudioWorkflowGuide | undefined {
  return undefined;
}

export function getWorkflowsByView(_view: ViewId): StudioWorkflowGuide[] {
  return [];
}

const EmptyComponent: React.FC<Record<string, unknown>> = () => null;

export const StudioGuideDrawer = EmptyComponent;
export const StudioInlineHint = EmptyComponent;
export const ArchiveManagerView = EmptyComponent;
