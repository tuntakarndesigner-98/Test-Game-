/**
 * Procedural Sci-Fi x Pink Floyd Web Audio Engine.
 * Synthesizes warm vintage analog synth pads (Em -> Cmaj7 -> D6 -> Am9),
 * slow heartbeat cosmic bass, soaring Gilmour-inspired electric lead swells
 * through dotted-eighth stereo delay and lush convolution reverb,
 * glass sci-fi arpeggios, and reactive thruster jet flames.
 * Zero external audio files required (100% offline/Android compatible).
 */
export class CosmicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private delayLeft: DelayNode | null = null;
  private delayRight: DelayNode | null = null;

  // Continuous thruster jet noise node
  private jetSource: AudioBufferSourceNode | null = null;
  private jetFilter: BiquadFilterNode | null = null;
  private jetGain: GainNode | null = null;
  private jetSubOsc: OscillatorNode | null = null;
  private jetSubGain: GainNode | null = null;

  private initialized = false;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private musicVol = 0.55;
  private sfxVol = 0.72;
  private muted = false;
  private currentBoostIntensity = 0;
  private isPlayingState = false;

  // Pink Floyd inspired slow cosmic progression in E minor (Hz)
  private readonly chords: number[][] = [
    [164.81, 196.0, 246.94, 293.66], // Em7
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
    [146.83, 185.0, 220.0, 246.94], // D6
    [110.0, 164.81, 196.0, 246.94], // Am9
  ];

  // Expressive pentatonic/dorian lead phrases (Gilmour-esque slow bends)
  private readonly leadScale = [
    329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 739.99, 783.99, 987.77,
  ];

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.initialized && this.ctx) {
      this.setupGraph();
      this.initialized = true;
      this.startMusicLoop();
    }
  }

  public setVolumes(music: number, sfx: number, muted: boolean): void {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.muted = muted;
    this.applyGains();
  }

  public setGameActive(active: boolean): void {
    this.isPlayingState = active;
    if (!active) {
      this.setJetIntensity(0, 0);
    }
  }

  public setJetIntensity(boostRatio: number, speedNorm: number): void {
    this.currentBoostIntensity = boostRatio;
    if (!this.ctx || !this.jetGain || !this.jetFilter || !this.jetSubGain || !this.jetSubOsc) return;
    const now = this.ctx.currentTime;
    const base = this.isPlayingState ? 0.03 + speedNorm * 0.04 : 0.01;
    const targetVol = this.muted ? 0 : (base + boostRatio * 0.16) * this.sfxVol;
    const targetFreq = 190 + speedNorm * 220 + boostRatio * 680;
    const subVol = this.muted ? 0 : (base * 0.4 + boostRatio * 0.09) * this.sfxVol;

    this.jetGain.gain.setTargetAtTime(targetVol, now, 0.08);
    this.jetFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.jetSubGain.gain.setTargetAtTime(subVol, now, 0.08);
    this.jetSubOsc.frequency.setTargetAtTime(52 + speedNorm * 22 + boostRatio * 38, now, 0.09);

    if (this.padFilter) {
      const padFreq = 620 + boostRatio * 980;
      this.padFilter.frequency.setTargetAtTime(padFreq, now, 0.35);
    }
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, now, 0.05);
    this.musicGain.gain.setTargetAtTime(this.musicVol * 0.72, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, now, 0.08);
  }

  private setupGraph(): void {
    const ctx = this.ctx!;
    this.masterGain = ctx.createGain();
    this.musicGain = ctx.createGain();
    this.sfxGain = ctx.createGain();

    // Gentle glue compressor for clean mobile speaker output
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.02;
    comp.release.value = 0.25;

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(comp);
    comp.connect(ctx.destination);

    // Pad lowpass filter
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 680;
    this.padFilter.Q.value = 1.4;
    this.padFilter.connect(this.musicGain);

    //Lush synthetic space reverb impulse response (2.8s tail)
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this.createSpaceImpulse(ctx, 2.8, 2.2);
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.42;
    this.reverbNode.connect(reverbGain);
    reverbGain.connect(this.musicGain);

    // Dotted-eighth stereo ping-pong delay (classic Pink Floyd echo!)
    this.delayLeft = ctx.createDelay(1.0);
    this.delayRight = ctx.createDelay(1.0);
    this.delayLeft.delayTime.value = 0.46;
    this.delayRight.delayTime.value = 0.69;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.36;
    fbR.gain.value = 0.32;

    const delayTone = ctx.createBiquadFilter();
    delayTone.type = 'lowpass';
    delayTone.frequency.value = 1600;

    this.delayLeft.connect(fbL);
    fbL.connect(this.delayRight);
    this.delayRight.connect(fbR);
    fbR.connect(delayTone);
    delayTone.connect(this.delayLeft);

    const delayMix = ctx.createGain();
    delayMix.gain.value = 0.34;
    this.delayLeft.connect(delayMix);
    this.delayRight.connect(delayMix);
    delayMix.connect(this.reverbNode);
    delayMix.connect(this.musicGain);

    // Continuous filtered noise for hover-disc thruster flame (ไฟพ่น)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.5;
    }

    this.jetSource = ctx.createBufferSource();
    this.jetSource.buffer = noiseBuf;
    this.jetSource.loop = true;

    this.jetFilter = ctx.createBiquadFilter();
    this.jetFilter.type = 'bandpass';
    this.jetFilter.frequency.value = 260;
    this.jetFilter.Q.value = 0.85;

    this.jetGain = ctx.createGain();
    this.jetGain.gain.value = 0;

    this.jetSource.connect(this.jetFilter);
    this.jetFilter.connect(this.jetGain);
    this.jetGain.connect(this.sfxGain);
    this.jetSource.start();

    this.jetSubOsc = ctx.createOscillator();
    this.jetSubOsc.type = 'triangle';
    this.jetSubOsc.frequency.value = 55;
    this.jetSubGain = ctx.createGain();
    this.jetSubGain.gain.value = 0;
    this.jetSubOsc.connect(this.jetSubGain);
    this.jetSubGain.connect(this.sfxGain);
    this.jetSubOsc.start();

    this.applyGains();
  }

  private createSpaceImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channelData = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        channelData[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
    }
    return impulse;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    // Trigger immediately on start, then every 0.83s (72 BPM eighth-pulse feel)
    this.playMusicBeat();
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      this.playMusicBeat();
    }, 833);
  }

  private playMusicBeat(): void {
    if (!this.ctx || this.muted) return;
    const chordIdx = Math.floor(this.stepIndex / 8) % this.chords.length;
    const beatInChord = this.stepIndex % 8;
    const chord = this.chords[chordIdx];

    // Warm analog pad swell on start of every 8-beat bar
    if (beatInChord === 0) {
      this.triggerPadChord(chord, 7.2);
    }

    // Gentle pulsing cosmic heartbeat bass (echoes Pink Floyd's Breathe / Time)
    if (beatInChord % 2 === 0) {
      this.triggerBassPulse(chord[0] * 0.5, beatInChord === 0 ? 0.34 : 0.22);
    }

    // Shimmering sci-fi arpeggio chimes
    const arpFreq = chord[beatInChord % chord.length] * (beatInChord >= 4 ? 2 : 1);
    this.triggerSciFiArp(arpFreq, this.currentBoostIntensity > 0.2 ? 0.09 : 0.055);

    // Soaring Gilmour-inspired electric guitar synth swell
    if (beatInChord === 2 || (beatInChord === 6 && chordIdx % 2 === 0)) {
      const note =
        this.leadScale[(chordIdx * 2 + (beatInChord === 2 ? 1 : 3)) % this.leadScale.length];
      this.triggerSpaceGuitarLead(note, 2.6);
    }

    this.stepIndex++;
  }

  private triggerPadChord(freqs: number[], duration: number): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    for (const freq of freqs) {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'triangle';
      oscA.frequency.value = freq;
      oscB.frequency.value = freq * 1.004; // warm analog chorus detune

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.042, now + 1.8);
      g.gain.exponentialRampToValueAtTime(0.032, now + duration * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      oscA.connect(g);
      oscB.connect(g);
      g.connect(this.padFilter!);
      g.connect(this.reverbNode!);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + duration + 0.1);
      oscB.stop(now + duration + 0.1);
    }
  }

  private triggerBassPulse(freq: number, volume: number): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.99, now + 0.6);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);

    osc.connect(g);
    g.connect(this.musicGain!);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  private triggerSciFiArp(freq: number, volume: number): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    osc.connect(g);
    g.connect(this.delayLeft!);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  private triggerSpaceGuitarLead(targetFreq: number, duration: number): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'triangle';

    // Expressive slow upward pitch bend like a Stratocaster lead
    const startFreq = targetFreq * 0.945;
    oscA.frequency.setValueAtTime(startFreq, now);
    oscA.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.42);
    oscB.frequency.setValueAtTime(startFreq * 1.002, now);
    oscB.frequency.exponentialRampToValueAtTime(targetFreq * 1.002, now + 0.42);

    const tone = ctx.createBiquadFilter();
    tone.type = 'bandpass';
    tone.frequency.setValueAtTime(920, now);
    tone.frequency.linearRampToValueAtTime(1480, now + 0.8);
    tone.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.068, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.04, now + duration * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscA.connect(tone);
    oscB.connect(tone);
    tone.connect(g);
    g.connect(this.delayLeft!);
    g.connect(this.reverbNode!);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.12);
    oscB.stop(now + duration + 0.12);
  }

  public playPickup(combo: number): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 987.77, 1046.5, 1174.66];
    const freq = scale[Math.min(combo, scale.length - 1)];

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.08);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playBoostStart(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.45);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.4);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playDoubleJump(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [340, 520, 780].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = idx === 2 ? 'triangle' : 'sine';
      const t = now + idx * 0.035;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.42, t + 0.18);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(idx === 2 ? 0.1 : 0.13, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbNode) g.connect(this.reverbNode);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playShieldHit(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.3);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 950;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playCrash(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.6);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.68);
  }

  public playStageClear(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [329.63, 493.88, 659.25, 783.99, 987.77];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = this.ctx!.createGain();
      const t = now + idx * 0.11;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      osc.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbNode) g.connect(this.reverbNode);
      osc.start(t);
      osc.stop(t + 1.25);
    });
  }

  public playZoneShift(): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Soft Pink Floyd ethereal swell when transitioning into a new cosmic world
    const notes = [196.0, 293.66, 392.0, 493.88];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = this.ctx!.createGain();
      const t = now + idx * 0.12;
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.65);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 2.6);
      osc.connect(g);
      g.connect(this.musicGain!);
      if (this.reverbNode) g.connect(this.reverbNode);
      osc.start(t);
      osc.stop(t + 2.7);
    });
  }

  public playUiClick(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.05);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playUpgrade(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = this.ctx!.createGain();
      const t = now + i * 0.06;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playWeaponShot(category: 'short' | 'long' | 'flame' | 'rapid' | 'explosive'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (category === 'flame') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140 + Math.random() * 60, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else if (category === 'long') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.16);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else if (category === 'explosive') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    } else if (category === 'rapid') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(640 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.05);
      g.gain.setValueAtTime(0.048, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(560, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.09);
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    }
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playExplosion(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.36);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.34);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playLizardKill(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [420, 660, 880].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.18, t + 0.08);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playBossIntro(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [110, 82.4, 73.4].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      const t = now + i * 0.22;
      osc.frequency.setValueAtTime(f, t);
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbNode) g.connect(this.reverbNode);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playRocketFall(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Descending whistling missile scream
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.98);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.98);
    filter.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.02);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    if (this.reverbNode) g.connect(this.reverbNode);
    osc.start(now);
    osc.stop(now + 1.05);
  }

  public playRocketImpact(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Massive sub-bass impact thud
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.65);
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.42, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.75);

    // Trigger full explosion noise tail
    this.playExplosion();
  }

  public playBossDefeat(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.value = f;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      osc.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbNode) g.connect(this.reverbNode);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    try {
      this.jetSource?.stop();
      this.jetSubOsc?.stop();
      this.ctx?.close();
    } catch {
      // Ignore already closed
    }
    this.ctx = null;
    this.initialized = false;
  }
}
