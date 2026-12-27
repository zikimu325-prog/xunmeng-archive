import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { soundscape } from '../utils/soundscape';

export type EggId = 'sand' | 'idle' | 'code' | 'mirror' | 'poke' | 'crash' | 'fate';

export interface EggDef {
  id: EggId;
  name: string;
  hint: string;
  desc: string;
}

export const EGG_DEFS: EggDef[] = [
  {
    id: 'sand',
    name: '落沙',
    hint: '在空白的背景处连点两下。',
    desc: '双击空白处，生朝漠的赭金沙粒会从指尖倾泻而下。'
  },
  {
    id: 'idle',
    name: '走神',
    hint: '什么都不做，静置等待一分钟。',
    desc: '静置一分钟后，梦质化会自己渗入感知界面。'
  },
  {
    id: 'code',
    name: '暗号',
    hint: '在 Ctrl+K 全局搜索框里说出这片土地的名字。',
    desc: '搜索「寻梦」或「寻梦大地」，隐藏梦质批注会短暂显形 6 秒。'
  },
  {
    id: 'mirror',
    name: '镜相',
    hint: '老游戏玩家的肌肉记忆（方向键秘籍）。',
    desc: '输入 ↑ ↑ ↓ ↓ ← → ← →，整个档案馆会翻转到世界的背面。'
  },
  {
    id: 'poke',
    name: '别点了',
    hint: '人物档案里，有人不喜欢被反复戳。',
    desc: '在人物关系图或人物档案卡上快速连点同一角色五次。'
  },
  {
    id: 'crash',
    name: '崩盘',
    hint: '阿罗城的彩绸汇牌经不起太多次金融危机。',
    desc: '在「模块化世界观 → 生朝漠架构」中连点五次「制造危机」。'
  },
  {
    id: 'fate',
    name: '命数溢出',
    hint: '在五相法同一格境界刻度上反复试探。',
    desc: '在「模块化世界观 → 五相法」中连点同一格境界五次。'
  }
];

export const DREAM_LEVEL_TEXT: Record<0 | 1 | 2 | 3, string> = {
  0: '',
  1: '异感态 · 相术共鸣增强，你开始看见隐藏墙壁与记忆回响（已显形「梦质批注」）。',
  2: '坠梦临界 · 界面信息不再可靠：标题发生赭青色散，部分标签正被他人逻辑链改写。',
  3: '彻底梦质化 · 失控事件已触发。'
};

const EGGS_STORAGE_KEY = 'xunmeng.eggs.v1';
const SAND_COLORS = ['#d8a544', '#c08a2e', '#b4472b', '#e9dfcc', '#8e8375', '#d9793f'];
const MIRROR_SEQ = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight'
];

interface SandParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  d: number;
  size: number;
  col: string;
}

interface CounterState {
  key: string | null;
  n: number;
  t: number;
}

interface DreamEggsContextValue {
  dream: number;
  dreamLevel: 0 | 1 | 2 | 3;
  setDream: (value: number) => void;
  foundEggs: Partial<Record<EggId, number>>;
  foundCount: number;
  eggsOpen: boolean;
  setEggsOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  unlockEgg: (id: EggId, extra?: string) => boolean;
  resetEggs: () => void;
  reportCharacterPoke: (charId: string, charName: string) => void;
  reportCrisisClick: () => boolean;
  reportPhaseTickClick: (rank: number) => void;
  jitterPhaseRank: number | null;
  triggerSearchCodeWord: (raw: string) => boolean;
  sandCanvasRef: React.RefObject<HTMLCanvasElement | null>;
}

const DreamEggsContext = createContext<DreamEggsContextValue | null>(null);

function computeDreamLevel(v: number): 0 | 1 | 2 | 3 {
  if (v <= 30) return 0;
  if (v <= 70) return 1;
  if (v <= 99) return 2;
  return 3;
}

function loadFoundEggs(): Partial<Record<EggId, number>> {
  try {
    const raw = localStorage.getItem(EGGS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Record<EggId, number>>;
  } catch {
    return {};
  }
}

export const DreamEggsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dream, setDreamState] = useState<number>(0);
  const [foundEggs, setFoundEggs] = useState<Partial<Record<EggId, number>>>(() =>
    loadFoundEggs()
  );
  const [eggsOpen, setEggsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [jitterPhaseRank, setJitterPhaseRank] = useState<number | null>(null);

  const dreamRef = useRef(0);
  const foundRef = useRef<Partial<Record<EggId, number>>>(foundEggs);
  const toastTimerRef = useRef<number | null>(null);
  const sandCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sandPartsRef = useRef<SandParticle[]>([]);
  const sandRafRef = useRef<number>(0);

  const pokeRef = useRef<CounterState>({ key: null, n: 0, t: 0 });
  const crisisRef = useRef<CounterState>({ key: null, n: 0, t: 0 });
  const fateRef = useRef<CounterState>({ key: null, n: 0, t: 0 });

  const dreamLevel = computeDreamLevel(dream);

  useEffect(() => {
    dreamRef.current = dream;
    document.documentElement.style.setProperty('--dream', (dream / 100).toFixed(3));
    document.documentElement.setAttribute('data-dream-level', String(dreamLevel));
    soundscape.setDreamLevel(dreamLevel);
  }, [dream, dreamLevel]);

  useEffect(() => {
    foundRef.current = foundEggs;
    try {
      localStorage.setItem(EGGS_STORAGE_KEY, JSON.stringify(foundEggs));
    } catch {
      // ignore
    }
  }, [foundEggs]);

  const setDream = useCallback((value: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
    setDreamState(clamped);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  const unlockEgg = useCallback(
    (id: EggId, extra?: string) => {
      if (foundRef.current[id]) return false;
      const def = EGG_DEFS.find((d) => d.id === id);
      if (!def) return false;
      const next = { ...foundRef.current, [id]: Date.now() };
      foundRef.current = next;
      setFoundEggs(next);
      const total = EGG_DEFS.filter((d) => Boolean(next[d.id])).length;
      showToast(
        `✦ 拾遗「${def.name}」${extra ? ` · ${extra}` : ''}（${total} / ${EGG_DEFS.length}）`
      );
      return true;
    },
    [showToast]
  );

  const resetEggs = useCallback(() => {
    foundRef.current = {};
    setFoundEggs({});
    showToast('拾遗图鉴进度已重置。');
  }, [showToast]);

  // 1. 落沙粒子系统（双击空白处）
  const spawnSand = useCallback((x: number, y: number) => {
    const cv = sandCanvasRef.current;
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (let i = 0; i < 220; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const sp = 2.4 + Math.random() * 8.5;
      sandPartsRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2,
        g: 0.16 + Math.random() * 0.13,
        life: 1,
        d: 0.006 + Math.random() * 0.009,
        size: 1.5 + Math.random() * 3.1,
        col: SAND_COLORS[(Math.random() * SAND_COLORS.length) | 0]
      });
    }

    if (!sandRafRef.current) {
      const tick = () => {
        const canvas = sandCanvasRef.current;
        if (!canvas) {
          sandRafRef.current = 0;
          return;
        }
        const c = canvas.getContext('2d');
        if (!c) {
          sandRafRef.current = 0;
          return;
        }
        const iw = window.innerWidth;
        const ih = window.innerHeight;
        c.clearRect(0, 0, iw, ih);
        const parts = sandPartsRef.current;
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.vy += p.g;
          p.vx *= 0.992;
          p.x += p.vx;
          p.y += p.vy;
          p.life -= p.d;
          if (p.life <= 0 || p.y > ih + 24) {
            parts.splice(i, 1);
            continue;
          }
          c.globalAlpha = Math.max(0, Math.min(1, p.life));
          c.fillStyle = p.col;
          c.fillRect(p.x, p.y, p.size, p.size);
        }
        c.globalAlpha = 1;
        if (parts.length > 0) {
          sandRafRef.current = requestAnimationFrame(tick);
        } else {
          sandRafRef.current = 0;
          c.clearRect(0, 0, iw, ih);
        }
      };
      sandRafRef.current = requestAnimationFrame(tick);
    }
  }, []);

  useEffect(() => {
    const onDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest) return;
      if (
        target.closest(
          'a,button,input,textarea,select,label,canvas,svg,.modal-backdrop,.drawer-backdrop,.dream-takeover'
        )
      ) {
        return;
      }
      spawnSand(e.clientX, e.clientY);
      unlockEgg('sand');
    };
    document.addEventListener('dblclick', onDblClick);
    return () => {
      document.removeEventListener('dblclick', onDblClick);
      if (sandRafRef.current) cancelAnimationFrame(sandRafRef.current);
    };
  }, [spawnSand, unlockEgg]);

  // 2. 走神（静置 60s 梦质缓渗）
  useEffect(() => {
    let idleTimer = 0;
    let seepInterval = 0;
    let idleSeeping = false;

    const stopIdle = () => {
      if (!idleSeeping) return;
      idleSeeping = false;
      window.clearInterval(seepInterval);
      seepInterval = 0;
      if (dreamRef.current <= 31) {
        setDream(0);
      }
    };

    const startIdle = () => {
      if (document.hidden || dreamRef.current > 5) {
        resetIdle();
        return;
      }
      idleSeeping = true;
      let v = dreamRef.current;
      seepInterval = window.setInterval(() => {
        v += 1;
        setDream(v);
        if (v >= 30) {
          window.clearInterval(seepInterval);
          seepInterval = 0;
          unlockEgg('idle', '你走神了，梦质开始渗入');
        }
      }, 220);
    };

    const resetIdle = () => {
      window.clearTimeout(idleTimer);
      if (idleSeeping) stopIdle();
      idleTimer = window.setTimeout(startIdle, 60000);
    };

    const events = [
      'pointerdown',
      'keydown',
      'wheel',
      'touchstart',
      'input',
      'click'
    ] as const;
    events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));
    resetIdle();

    return () => {
      window.clearTimeout(idleTimer);
      window.clearInterval(seepInterval);
      events.forEach((ev) => window.removeEventListener(ev, resetIdle));
    };
  }, [setDream, unlockEgg]);

  // 3. 镜相（↑ ↑ ↓ ↓ ← → ← →） & 梦质 100% 净化快捷键（Esc / D）
  useEffect(() => {
    let ki = 0;
    let kTimer = 0;
    let mirrorTimer = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (dreamRef.current >= 100 && (e.key === 'Escape' || e.key.toLowerCase() === 'd')) {
        setDream(0);
        showToast('已净化梦质 · 回到清醒态。');
        return;
      }

      if (e.key === MIRROR_SEQ[ki]) {
        ki += 1;
      } else {
        ki = e.key === MIRROR_SEQ[0] ? 1 : 0;
      }
      window.clearTimeout(kTimer);
      kTimer = window.setTimeout(() => {
        ki = 0;
      }, 2600);

      if (ki === MIRROR_SEQ.length) {
        ki = 0;
        document.documentElement.classList.add('is-mirror');
        const first = unlockEgg('mirror');
        if (!first) showToast('镜相——你看到的是世界的背面（5 秒后复原）。');
        window.clearTimeout(mirrorTimer);
        mirrorTimer = window.setTimeout(() => {
          document.documentElement.classList.remove('is-mirror');
        }, 5000);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(kTimer);
      window.clearTimeout(mirrorTimer);
    };
  }, [setDream, showToast, unlockEgg]);

  // 4. 暗号（全局搜索「寻梦」显形 6 秒）
  const triggerSearchCodeWord = useCallback(
    (raw: string) => {
      const v = raw.trim();
      if (v !== '寻梦' && v !== '寻梦大地' && v.toLowerCase() !== 'xunmeng') {
        return false;
      }
      const prev = dreamRef.current;
      const first = unlockEgg('code');
      setDream(85);
      if (!first) {
        showToast('暗号正确——梦质隐秘批注显形 6 秒。');
      }
      window.setTimeout(() => {
        setDream(prev);
      }, 6000);
      return true;
    },
    [setDream, showToast, unlockEgg]
  );

  const bumpCounter = (state: CounterState, key: string, windowMs: number) => {
    const now = Date.now();
    if (state.key !== key || now - state.t > windowMs) {
      state.key = key;
      state.n = 0;
    }
    state.n += 1;
    state.t = now;
    return state.n;
  };

  // 5. 别点了（连点同一角色 5 次）
  const reportCharacterPoke = useCallback(
    (charId: string, charName: string) => {
      const n = bumpCounter(pokeRef.current, charId, 2800);
      if (n === 5) {
        unlockEgg('poke');
        showToast(`${charName}：别点了。`);
      } else if (n === 10) {
        showToast(`${charName}：……你还在点。`);
      } else if (n === 15) {
        showToast(`${charName}：我记住你了。`);
      }
    },
    [showToast, unlockEgg]
  );

  // 6. 崩盘（阿罗城汇牌连点 5 次制造危机）
  const reportCrisisClick = useCallback(() => {
    const n = bumpCounter(crisisRef.current, 'crisis', 4800);
    if (n === 5) {
      unlockEgg('crash');
      showToast('阿罗城交易所：今天第五次了，清算所已经在门口排队。');
      return true;
    }
    return false;
  }, [showToast, unlockEgg]);

  // 7. 命数溢出（同一境界刻度连点 5 次）
  const reportPhaseTickClick = useCallback(
    (rank: number) => {
      const n = bumpCounter(fateRef.current, String(rank), 3200);
      if (n === 5) {
        unlockEgg('fate');
        showToast('命数溢出：这一格境界已经被你翻烂了。');
        setJitterPhaseRank(rank);
        window.setTimeout(() => setJitterPhaseRank(null), 950);
      }
    },
    [showToast, unlockEgg]
  );

  const foundCount = useMemo(
    () => EGG_DEFS.filter((d) => Boolean(foundEggs[d.id])).length,
    [foundEggs]
  );

  const value = useMemo<DreamEggsContextValue>(
    () => ({
      dream,
      dreamLevel,
      setDream,
      foundEggs,
      foundCount,
      eggsOpen,
      setEggsOpen,
      toastMessage,
      showToast,
      unlockEgg,
      resetEggs,
      reportCharacterPoke,
      reportCrisisClick,
      reportPhaseTickClick,
      jitterPhaseRank,
      triggerSearchCodeWord,
      sandCanvasRef
    }),
    [
      dream,
      dreamLevel,
      setDream,
      foundEggs,
      foundCount,
      eggsOpen,
      toastMessage,
      showToast,
      unlockEgg,
      resetEggs,
      reportCharacterPoke,
      reportCrisisClick,
      reportPhaseTickClick,
      jitterPhaseRank,
      triggerSearchCodeWord
    ]
  );

  return <DreamEggsContext.Provider value={value}>{children}</DreamEggsContext.Provider>;
};

export function useDreamEggs(): DreamEggsContextValue {
  const ctx = useContext(DreamEggsContext);
  if (!ctx) throw new Error('useDreamEggs must be used inside DreamEggsProvider');
  return ctx;
}
