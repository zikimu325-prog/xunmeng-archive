import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { ARO_EXCHANGE_ITEMS } from '../data/globeData';
import { useDreamEggs } from './DreamEggsContext';

interface TickerRowState {
  city: string;
  pair: string;
  base: number;
  vol: number;
  rumor: string;
  history: number[];
  deltaPct: number;
  lastStepDir: 'up' | 'down' | 'flat';
  flashTick: number;
}

interface CrisisBriefing {
  id: number;
  city: string;
  reason: string;
  shockPct: string;
  isCrash: boolean;
}

const CRISIS_REASONS = [
  '沙匪夜袭绿洲补给线，商队武装护送费翻倍',
  '阿罗城「投资人」提前发起连环债权清算',
  '黑沙暴封锁南疆主道，净水与铅印配额骤紧',
  '游沙城主失踪流言升级，白契贴水率剧烈震荡',
  '北裂谷古沙铁矿脉传出塌方与走私断供',
  '浊海季风携带畸变孢子北侵，滤水车队全线绕道'
];

function SparklineSvg({ data, up }: { data: number[]; up: boolean }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * 102 + 2;
      const y = 22 - ((v - min) / span) * 18;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const lastY = 22 - ((data[data.length - 1] - min) / span) * 18;
  const col = up ? '#c0392b' : '#1f7a5a';

  return (
    <svg width="108" height="26" viewBox="0 0 108 26" aria-hidden="true">
      <polyline fill="none" stroke={col} strokeWidth="1.5" points={pts} />
      <circle cx="104" cy={lastY} r="2.2" fill={col} />
    </svg>
  );
}

export const AroExchangeTicker: React.FC = () => {
  const { reportCrisisClick } = useDreamEggs();
  const [crashFlash, setCrashFlash] = useState(false);
  const [briefing, setBriefing] = useState<CrisisBriefing | null>(null);
  const crisisSeqRef = useRef(0);

  const [rows, setRows] = useState<TickerRowState[]>(() =>
    ARO_EXCHANGE_ITEMS.map((item) => {
      const history: number[] = [];
      let cur = item.base;
      for (let i = 0; i < 16; i++) {
        cur = Math.max(1, cur * (1 + (Math.random() - 0.49) * item.vol * 0.45));
        history.push(Number(cur.toFixed(2)));
      }
      const deltaPct = ((cur - item.base) / item.base) * 100;
      return {
        ...item,
        history,
        deltaPct,
        lastStepDir: 'flat',
        flashTick: 0
      };
    })
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRows((prev) =>
        prev.map((row) => {
          const last = row.history[row.history.length - 1] ?? row.base;
          const nextVal = Math.max(
            0.5,
            last * (1 + (Math.random() - 0.5) * row.vol * 0.35)
          );
          const nextHist = [...row.history.slice(-17), Number(nextVal.toFixed(2))];
          const deltaPct = ((nextVal - row.base) / row.base) * 100;
          const stepDiff = nextVal - last;
          return {
            ...row,
            history: nextHist,
            deltaPct,
            lastStepDir: Math.abs(stepDiff) < 0.01 ? 'flat' : stepDiff > 0 ? 'up' : 'down',
            flashTick: row.flashTick + 1
          };
        })
      );
    }, 2200);
    return () => window.clearInterval(timer);
  }, []);

  const triggerCrisis = () => {
    const triggeredCrashEgg = reportCrisisClick();
    crisisSeqRef.current += 1;
    const seq = crisisSeqRef.current;

    const targetRowIdx = Math.floor(Math.random() * rows.length);
    const reason = CRISIS_REASONS[(seq - 1 + Math.floor(Math.random() * 2)) % CRISIS_REASONS.length];

    let pickedCity = rows[targetRowIdx]?.city ?? '游沙城';
    let pickedShockStr = '-18.0%';

    const nextRows = rows.map((row, idx) => {
      const last = row.history[row.history.length - 1] ?? row.base;
      const shock = triggeredCrashEgg
        ? 0.52 + Math.random() * 0.14
        : idx === targetRowIdx
        ? 0.64 + Math.random() * 0.22
        : 0.78 + Math.random() * 0.44;
      const nextVal = Math.max(0.4, last * shock);
      const nextHist = [...row.history.slice(-17), Number(nextVal.toFixed(2))];
      const deltaPct = ((nextVal - row.base) / row.base) * 100;
      const stepPct = ((nextVal - last) / Math.max(0.1, last)) * 100;
      if (idx === targetRowIdx) {
        pickedCity = row.city;
        pickedShockStr = `${stepPct >= 0 ? '+' : ''}${stepPct.toFixed(1)}%`;
      }
      return {
        ...row,
        history: nextHist,
        deltaPct,
        lastStepDir: nextVal >= last ? ('up' as const) : ('down' as const),
        flashTick: row.flashTick + 1
      };
    });

    setRows(nextRows);
    setBriefing({
      id: seq,
      city: pickedCity,
      reason,
      shockPct: pickedShockStr,
      isCrash: triggeredCrashEgg
    });

    if (triggeredCrashEgg) {
      setCrashFlash(true);
      window.setTimeout(() => setCrashFlash(false), 2600);
    }
  };

  return (
    <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-signal)', letterSpacing: '0.14em' }}>
            阿罗城汇牌 // 彩绸实时汇率博弈
          </div>
          <h3 style={{ fontFamily: 'var(--font-display)', margin: '3px 0 0', fontSize: 17 }}>
            阿罗城 · 城邦信用与清算汇牌
          </h3>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={triggerCrisis}
          title="向生朝漠市场注入一轮流言或商路断供冲击"
        >
          <AlertTriangle size={12} /> 制造危机
        </button>
      </div>

      {briefing && (
        <div
          key={briefing.id}
          className={`aro-crisis-alert ${briefing.isCrash ? 'is-crash' : ''}`}
          role="status"
        >
          <span className="aro-crisis-badge">
            {briefing.isCrash ? '连锁挤兑警报' : `突发异动 #${briefing.id}`}
          </span>
          <span className="aro-crisis-body">
            <strong>{briefing.city}</strong> 信用指数瞬时波动{' '}
            <strong style={{ fontFamily: 'var(--font-mono)' }}>{briefing.shockPct}</strong>：{briefing.reason}
          </span>
        </div>
      )}

      <div style={{ borderTop: '2px solid var(--text-primary)' }}>
        {rows.map((row) => {
          const cur = row.history[row.history.length - 1] ?? row.base;
          const up = row.deltaPct >= 0;
          const flashClass =
            row.lastStepDir === 'up'
              ? 'is-tick-up'
              : row.lastStepDir === 'down'
              ? 'is-tick-down'
              : '';
          return (
            <div
              key={row.city}
              className={`ticker-row ${crashFlash ? 'is-crash' : ''}`}
            >
              <div className="ticker-cell-city">
                <div style={{ fontWeight: 700, fontSize: 13 }}>{row.city}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                  {row.pair}
                </div>
              </div>

              <div
                key={`val-${row.city}-${row.flashTick}`}
                className={`ticker-cell-val ticker-val-flash ${flashClass}`}
                style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13 }}
              >
                {cur.toFixed(1)}
              </div>

              <div className="ticker-cell-spark">
                <SparklineSvg data={row.history} up={up} />
              </div>

              <div
                key={`pct-${row.city}-${row.flashTick}`}
                className={`ticker-cell-delta ticker-val-flash ${flashClass}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  fontWeight: 700,
                  color: up ? '#c0392b' : '#1f7a5a'
                }}
              >
                {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {up ? '+' : ''}
                {row.deltaPct.toFixed(1)}%
              </div>

              <div className="ticker-cell-rumor">
                {row.rumor}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
        「投资人」是阿罗城的武装清算队伍：某座城邦或商号一旦违约破产，他们便会悄然出动将其拆分变卖。年轻赌徒每天挤在彩绸汇牌下，押注哪座小城下个月会崩盘。
      </div>
    </div>
  );
};
