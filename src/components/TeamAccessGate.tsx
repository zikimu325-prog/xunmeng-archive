import React, { useState } from 'react';
import { ArrowRight, Lock, ShieldAlert } from 'lucide-react';
import { unlockTeamGate } from '../config/siteMode';

interface TeamAccessGateProps {
  onUnlocked: () => void;
}

export const TeamAccessGate: React.FC<TeamAccessGateProps> = ({ onUnlocked }) => {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockTeamGate(passcode)) {
      setError(false);
      onUnlocked();
    } else {
      setError(true);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        backgroundColor: 'var(--bg-app)',
        backgroundImage:
          'linear-gradient(to right, rgba(128,134,148,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(128,134,148,0.06) 1px, transparent 1px)',
        backgroundSize: '48px 48px'
      }}
    >
      <div
        style={{
          width: 'min(480px, 100%)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-medium)',
          borderTop: '4px solid var(--accent-signal)',
          padding: '32px 34px'
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 10.5,
            letterSpacing: '0.2em',
            color: 'var(--accent-signal)',
            marginBottom: 10
          }}
        >
          SOMNITERRA // RESTRICTED WORKSPACE
        </div>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 32,
            fontWeight: 900,
            letterSpacing: '-0.03em',
            margin: '0 0 6px'
          }}
        >
          寻梦大地 · 团队工作台
        </h1>
        <p style={{ margin: '0 0 22px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
          当前站点处于内部创作工作台模式（含创作者上帝密级设定）。请输入团队访问口令进入档案中枢。
        </p>

        <form onSubmit={handleSubmit} className="form-grid">
          <label className="form-label">
            TEAM PASSCODE // 访问口令
            <div style={{ position: 'relative' }}>
              <Lock
                size={14}
                color="var(--text-muted)"
                style={{ position: 'absolute', left: 10, top: 11 }}
              />
              <input
                className="input"
                type="password"
                autoFocus
                style={{ paddingLeft: 32 }}
                placeholder="输入团队口令..."
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  setError(false);
                }}
              />
            </div>
          </label>

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                color: 'var(--accent-signal)',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <ShieldAlert size={14} /> 口令不正确，请向项目负责人确认。
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ marginTop: 6 }}>
            解锁进入档案中枢 <ArrowRight size={14} />
          </button>
        </form>

        <div
          style={{
            marginTop: 22,
            paddingTop: 14,
            borderTop: '1px solid var(--border-subtle)',
            fontFamily: 'var(--font-mono)',
            fontSize: 10.5,
            color: 'var(--text-muted)',
            display: 'flex',
            justifyContent: 'space-between'
          }}
        >
          <span>MODE: TEAM STUDIO</span>
          <span>SOMNITERRA ARCHIVE</span>
        </div>
      </div>
    </div>
  );
};
