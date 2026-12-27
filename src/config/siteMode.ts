export type SiteMode = 'studio' | 'public';

const rawMode = (import.meta.env.VITE_SITE_MODE as string | undefined)?.trim().toLowerCase();

/**
 * 站点运行模式：
 * - 'studio'（默认）：团队云端创作工作台（保留编辑、导入导出与上帝密级切换）
 * - 'public'：对外公开官方档案站（只读浏览、构建期物理剔除全部创作者绝密剧透）
 */
export const SITE_MODE: SiteMode = rawMode === 'public' ? 'public' : 'studio';

export const IS_PUBLIC_SITE = SITE_MODE === 'public';
export const IS_STUDIO_SITE = SITE_MODE === 'studio';

/**
 * 可选团队访问口令（仅在 studio 模式下生效；留空则免口令直接进入）
 * 注：前端口令适合轻量防路人误入；强保密请配合 GitHub 私有仓库 + Cloudflare Access / Vercel 登录保护。
 */
export const TEAM_PASSCODE =
  (import.meta.env.VITE_TEAM_PASSCODE as string | undefined)?.trim() || '';

const GATE_SESSION_KEY = 'xunmeng-team-gate-unlocked-v1';

export function isTeamGateUnlocked(): boolean {
  if (!IS_STUDIO_SITE || !TEAM_PASSCODE) return true;
  try {
    return sessionStorage.getItem(GATE_SESSION_KEY) === TEAM_PASSCODE;
  } catch {
    return false;
  }
}

export function unlockTeamGate(input: string): boolean {
  if (!TEAM_PASSCODE) return true;
  if (input.trim() === TEAM_PASSCODE) {
    try {
      sessionStorage.setItem(GATE_SESSION_KEY, TEAM_PASSCODE);
    } catch {
      // ignore
    }
    return true;
  }
  return false;
}
