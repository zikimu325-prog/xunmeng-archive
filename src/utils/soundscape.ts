/**
 * 程序化极轻微声景引擎（Pure Web Audio API · 零外部音频文件）
 * - 默认完全静音，仅在用户主动开启声景后运行
 * - 包含：生朝漠带通滤波微风环境声、黄铜/陶瓷星盘微响、梦质化低频微共振
 */

class SomniterraSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private dreamOsc: OscillatorNode | null = null;
  private dreamGain: GainNode | null = null;
  private enabled = false;
  private dreamLevel = 0;

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private setupAmbient(ctx: AudioContext) {
    if (this.masterGain) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);
    this.masterGain = master;

    // 1. 柔和粉红/棕噪带通滤波：模拟荒漠远风呼吸
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.025 * white) / 1.025;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, ctx.currentTime);
    filter.Q.setValueAtTime(0.9, ctx.currentTime);

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.042, ctx.currentTime);

    noise.connect(filter);
    filter.connect(wGain);
    wGain.connect(master);
    noise.start();

    // 缓慢风频漂移 LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(0.09, ctx.currentTime);
    lfoGain.gain.setValueAtTime(65, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.windFilter = filter;
    this.windGain = wGain;

    // 2. 梦质化极轻低频共振（默认 0，进入梦质 1–2 级时微弱浮现）
    const dOsc = ctx.createOscillator();
    dOsc.type = 'sine';
    dOsc.frequency.setValueAtTime(118, ctx.currentTime);
    const dGain = ctx.createGain();
    dGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    dOsc.connect(dGain);
    dGain.connect(master);
    dOsc.start();
    this.dreamOsc = dOsc;
    this.dreamGain = dGain;
  }

  public async toggle(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (!this.enabled) {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      this.setupAmbient(ctx);
      this.enabled = true;
      if (this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.85, now, 0.35);
      }
      this.applyDreamResonance();
      this.playBrassTick(540);
      return true;
    }

    this.enabled = false;
    if (this.masterGain) {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.16);
    }
    return false;
  }

  public setDreamLevel(level: number) {
    this.dreamLevel = level;
    this.applyDreamResonance();
  }

  private applyDreamResonance() {
    if (!this.ctx || !this.dreamGain || !this.windFilter || !this.dreamOsc) return;
    const now = this.ctx.currentTime;
    const targetDream = this.enabled && this.dreamLevel >= 1 ? 0.012 * this.dreamLevel : 0.0001;
    this.dreamGain.gain.setTargetAtTime(targetDream, now, 0.45);
    this.dreamOsc.frequency.setTargetAtTime(this.dreamLevel >= 2 ? 96 : 122, now, 0.5);
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(this.dreamLevel >= 2 ? 0.06 : 0.042, now, 0.4);
    }
  }

  /** 黄铜/陶瓷精密刻度微响 */
  public playBrassTick(freq = 720) {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.48, now + 0.032);
    g.gain.setValueAtTime(0.022, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.042);
  }
}

export const soundscape = new SomniterraSoundscape();
