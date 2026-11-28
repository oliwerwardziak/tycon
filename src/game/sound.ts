class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  public init(): void {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore Web Audio errors in headless environments
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    vol = 0.11,
    slideFreq: number | null = null
  ): void {
    if (this.muted) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      if (slideFreq) {
        osc.frequency.exponentialRampToValueAtTime(slideFreq, this.ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Ignore
    }
  }

  public click(): void {
    this.playTone(540, 'square', 0.045, 0.07);
  }
  public build(): void {
    this.playTone(190, 'square', 0.11, 0.12, 360);
  }
  public demolish(): void {
    this.playTone(210, 'sawtooth', 0.16, 0.11, 75);
  }
  public craft(): void {
    this.playTone(460, 'triangle', 0.13, 0.08, 680);
  }
  public cash(): void {
    this.playTone(987.77, 'square', 0.08, 0.1);
    window.setTimeout(() => this.playTone(1318.51, 'square', 0.2, 0.1), 75);
  }
  public wheelTick(): void {
    this.playTone(760, 'triangle', 0.03, 0.07);
  }
  public win(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      window.setTimeout(() => this.playTone(f, 'square', 0.15, 0.1), i * 85);
    });
  }
  public alarm(): void {
    this.playTone(210, 'sawtooth', 0.24, 0.12, 150);
  }
}

export const sfx = new SoundFX();
