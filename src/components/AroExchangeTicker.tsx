import React, { useEffect, useState } from 'react';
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
}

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

  const [rows, setRows] = useState<TickerRowState[]>(() =>
    ARO_EXCHANGE_ITEMS.map((item) => {
      const history: number[] = [];
      let cur = item.base;
      for (let i = 0; i < 16; i++) {
        cur = Math.max(1, cur * (1 + (Math.random() - 0.49) * item.vol * 0.45));
        history.push(Number(cur.toFixed(2)));
      }
      const deltaPct = ((cur - item.base) / item.base) * 100;
      return { ...item, history, deltaPct };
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
          return { ...row, history: nextHist, deltaPct };
        })
      );
    }, 2200);
    return () => window.clearInterval(timer);
  }, []);

  const triggerCrisis = () => {
    const triggeredCrashEgg = reportCrisisClick();
    setRows((prev) =>
      prev.map((row) => {
        const last = row.history[row.history.length - 1] ?? row.base;
        const shock = triggeredCrashEgg
          ? 0.52 + Math.random() * 0.14
          : 0.72 + Math.random() * 0.55;
        const nextVal = Math.max(0.4, last * shock);
        const nextHist = [...row.history.slice(-17), Number(nextVal.toFixed(2))];
        const deltaPct = ((nextVal - row.base) / row.base) * 100;
        return { ...row, history: nextHist, deltaPct };
      })
    );
    if (triggeredCrashEgg) {
      setCrashFlash(true);
      window.setTimeout(() => setCrashFlash(false), 2600);
    }
  };

  return (
    <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-signal)', letterSpacing: '0.14em' }}>
            ARO EXCHANGE // 彩绸汇牌 · 实时汇率博弈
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

      <div style={{ borderTop: '2px solid var(--text-primary)' }}>
        {rows.map((row) => {
          const cur = row.history[row.history.length - 1] ?? row.base;
          const up = row.deltaPct >= 0;
          return (
            <div key={row.city} className={`ticker-row ${crashFlash ? 'is-crash' : ''}`}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{row.city}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                  {row.pair}
                </div>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13 }}>
                {cur.toFixed(1)}
              </div>
              <SparklineSvg data={row.history} up={up} />
              <div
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
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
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
