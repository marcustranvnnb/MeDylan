'use client';

export type SoundEffect =
  | 'click'
  | 'clear'
  | 'combo'
  | 'bounce'
  | 'break'
  | 'hint'
  | 'win'
  | 'lose'
  | 'upgrade'
  | 'error';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(next: boolean) {
    this.enabled = next;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    slideToFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(effect: SoundEffect) {
    if (!this.enabled) return;

    switch (effect) {
      case 'click':
        this.playTone(540, 0.06, 'triangle', 0.06);
        break;
      case 'bounce':
        this.playTone(420, 0.07, 'sine', 0.07, 0, 580);
        break;
      case 'break':
        this.playTone(320, 0.09, 'square', 0.05, 0, 180);
        break;
      case 'clear':
        this.playTone(523.25, 0.12, 'triangle', 0.08, 0);
        this.playTone(659.25, 0.14, 'triangle', 0.08, 0.06);
        break;
      case 'combo':
        this.playTone(523.25, 0.1, 'triangle', 0.08, 0);
        this.playTone(659.25, 0.1, 'triangle', 0.08, 0.06);
        this.playTone(783.99, 0.16, 'triangle', 0.09, 0.12);
        this.playTone(1046.5, 0.22, 'sine', 0.08, 0.18);
        break;
      case 'hint':
        this.playTone(587.33, 0.12, 'sine', 0.07, 0);
        this.playTone(880, 0.18, 'sine', 0.07, 0.08);
        break;
      case 'upgrade':
        this.playTone(440, 0.1, 'triangle', 0.08, 0);
        this.playTone(554.37, 0.1, 'triangle', 0.08, 0.07);
        this.playTone(659.25, 0.12, 'triangle', 0.09, 0.14);
        this.playTone(880, 0.22, 'sine', 0.1, 0.21);
        break;
      case 'win':
        this.playTone(523.25, 0.12, 'triangle', 0.09, 0);
        this.playTone(659.25, 0.12, 'triangle', 0.09, 0.09);
        this.playTone(783.99, 0.14, 'triangle', 0.09, 0.18);
        this.playTone(1046.5, 0.3, 'triangle', 0.1, 0.28);
        break;
      case 'lose':
        this.playTone(340, 0.18, 'sawtooth', 0.06, 0, 260);
        this.playTone(250, 0.26, 'sawtooth', 0.06, 0.16, 160);
        break;
      case 'error':
        this.playTone(200, 0.14, 'sawtooth', 0.06, 0, 150);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();

export function playSound(effect: SoundEffect) {
  soundEngine.play(effect);
}
