import type { RealmId } from '../data/realms';

interface RealmVoice {
  gain: GainNode;
  filter: BiquadFilterNode;
  baseGain: number;
  baseCutoff: number;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private voices: Partial<Record<RealmId, RealmVoice>> = {};
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;
  private volume = 0.45;
  private currentRealm: RealmId = 'ace';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0;

    // Gentle master low-shelf warmth and soft ceiling
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    master.connect(comp);
    comp.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;
    this.noiseBuffer = this.createNoiseBuffer(ctx);
    this.buildRealmVoices(ctx, master);
    return ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Pinkish soft spectrum for parchment and hall air
      data[i] = (last + 0.03 * white) / 1.03;
      last = data[i];
      data[i] *= 3.2;
    }
    return buffer;
  }

  private createDroneVoice(
    ctx: AudioContext,
    master: GainNode,
    freqs: number[],
    wave: OscillatorType,
    cutoff: number,
    q: number,
    baseGain: number,
    lfoRate: number,
  ): RealmVoice {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : wave;
      osc.frequency.value = freq;
      osc.detune.value = (idx - (freqs.length - 1) / 2) * 5.5;
      const oscGain = ctx.createGain();
      oscGain.gain.value = idx === 0 ? 0.45 : 0.22 / freqs.length;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
    });

    if (this.noiseBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuffer;
      air.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.value = cutoff * 1.4;
      airFilter.Q.value = 1.6;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.14;
      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(filter);
      air.start();
    }

    const lfo = ctx.createOscillator();
    lfo.frequency.value = lfoRate;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = cutoff * 0.22;
    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);
    lfo.start();

    filter.connect(gain);
    gain.connect(master);

    return { gain, filter, baseGain, baseCutoff: cutoff };
  }

  private buildRealmVoices(ctx: AudioContext, master: GainNode): void {
    // Deep gothic C-minor/D-minor modal voicings per chamber
    this.voices.ace = this.createDroneVoice(ctx, master, [48.99, 73.42, 98.0, 146.83], 'triangle', 260, 2.2, 0.28, 0.08);
    this.voices.hearts = this.createDroneVoice(ctx, master, [55.0, 82.41, 130.81, 164.81, 196.0], 'sawtooth', 340, 2.6, 0.24, 0.12);
    this.voices.spades = this.createDroneVoice(ctx, master, [41.2, 61.74, 123.47, 185.0], 'sawtooth', 420, 3.8, 0.22, 0.06);
    this.voices.diamonds = this.createDroneVoice(ctx, master, [73.42, 146.83, 220.0, 329.63, 440.0], 'sine', 960, 1.4, 0.19, 0.11);
    this.voices.clubs = this.createDroneVoice(ctx, master, [43.65, 65.41, 87.31, 103.83], 'triangle', 220, 1.8, 0.27, 0.07);
  }

  public async toggle(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    this.enabled = !this.enabled;
    if (ctx.state === 'suspended') {
      // Do not block UI state toggle if browser autoplay suspends audio in headless contexts
      Promise.race([ctx.resume(), new Promise((resolve) => setTimeout(resolve, 180))]).catch(() => {});
    }
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume : 0.0001, now, this.enabled ? 0.45 : 0.25);
    if (this.enabled) {
      this.setRealm(this.currentRealm);
      this.playParchmentCue(0.4);
    }
    return this.enabled;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume), now, 0.12);
  }

  public getVolume(): number {
    return this.volume;
  }

  public playDiscovery(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.09 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 1.25);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 1.3);
    });
  }

  public playPuzzleClick(pitch = 1): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(88 * pitch, now + 0.08);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playErrorThud(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(128, now);
    osc.frequency.exponentialRampToValueAtTime(54, now + 0.24);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playUnlockSwell(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const chord = [146.83, 220, 293.66, 369.99, 440];
    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
      gain.gain.linearRampToValueAtTime(0.075, now + idx * 0.06 + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + 3.4);
    });
  }

  public playEndingChord(ending: 'reunion' | 'severance' | 'vault'): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const chords: Record<'reunion' | 'severance' | 'vault', number[]> = {
      reunion: [146.83, 220, 293.66, 369.99, 440, 587.33],
      severance: [110, 164.81, 207.65, 246.94, 329.63],
      vault: [82.41, 123.47, 164.81, 246.94],
    };
    const now = this.ctx.currentTime;
    chords[ending].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.linearRampToValueAtTime(0.08, now + i * 0.14 + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.14);
      osc.stop(now + 4.6);
    });
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setRealm(realm: RealmId): void {
    const changed = this.currentRealm !== realm;
    this.currentRealm = realm;
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    (Object.keys(this.voices) as RealmId[]).forEach((key) => {
      const voice = this.voices[key];
      if (!voice) return;
      const target = key === realm ? voice.baseGain : 0.0001;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(target, now, 0.9);
    });
    if (changed) {
      this.playSuitChime(realm);
    }
  }

  public updateScrollEnergy(absVelocity: number): void {
    if (!this.ctx || !this.enabled) return;
    const voice = this.voices[this.currentRealm];
    if (!voice) return;
    const lift = Math.min(absVelocity * 180, 420);
    voice.filter.frequency.setTargetAtTime(voice.baseCutoff + lift, this.ctx.currentTime, 0.12);
  }

  public playParchmentCue(volume = 0.55): void {
    if (!this.ctx || !this.masterGain || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.28);
    filter.Q.value = 1.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22 * volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.36);
  }

  public playSuitChime(realm: RealmId): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const pitchMap: Record<RealmId, number> = {
      ace: 293.66,
      hearts: 329.63,
      spades: 246.94,
      diamonds: 440.0,
      clubs: 261.63,
    };
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchMap[realm], now);

    const overtone = this.ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(pitchMap[realm] * 2.002, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 2.5);
    overtone.stop(now + 2.5);
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.voices = {};
      this.enabled = false;
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
