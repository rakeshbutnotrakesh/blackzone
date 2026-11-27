import { GameSettings, WeaponCategory } from '../types/game';

class MilitaryAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private radioGain: GainNode | null = null;

  private ambientActive = false;
  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  private heliTimer = 0;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private inCombat = false;
  private isBossFight = false;

  private settings: GameSettings = {
    masterVolume: 0.7,
    sfxVolume: 0.85,
    musicVolume: 0.45,
    radioVolume: 0.75,
    mouseSensitivity: 1,
    adsSensitivity: 0.75,
    invertY: false,
    weatherEffects: true,
    dayNightSpeed: 1,
  };

  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.radioGain = this.ctx.createGain();

    this.sfxGain.connect(this.masterGain);
    this.musicGain.connect(this.masterGain);
    this.radioGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // 2-second white noise buffer for gunshots, explosions, wind, rain, radio static
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.applySettings(this.settings);
  }

  public applySettings(settings: GameSettings): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain || !this.radioGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(settings.masterVolume, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, now, 0.05);
    this.radioGain.gain.setTargetAtTime(settings.radioVolume, now, 0.05);
  }

  private createSpatialOut(pan: number, distanceAtten = 1): AudioNode | null {
    if (!this.ctx || !this.sfxGain) return null;
    const gain = this.ctx.createGain();
    gain.gain.value = Math.max(0.05, Math.min(1, distanceAtten));
    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      gain.connect(panner);
      panner.connect(this.sfxGain);
    } else {
      gain.connect(this.sfxGain);
    }
    return gain;
  }

  public playGunshot(category: WeaponCategory, suppressed = false, pan = 0, distance = 0): void {
    this.init();
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0.12, 1 / (1 + distance * 0.045));
    const dest = this.createSpatialOut(pan, atten);
    if (!dest) return;

    // Noise burst (muzzle blast)
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    let duration = 0.16;
    let freq = 1800;
    let q = 0.9;
    let bodyFreq = 135;

    if (suppressed) {
      duration = 0.08;
      freq = 950;
      bodyFreq = 190;
    } else if (category === WeaponCategory.SNIPER_RIFLE) {
      duration = 0.34;
      freq = 2200;
      bodyFreq = 90;
    } else if (category === WeaponCategory.SHOTGUN) {
      duration = 0.28;
      freq = 1400;
      bodyFreq = 100;
    } else if (category === WeaponCategory.SMG) {
      duration = 0.09;
      freq = 2400;
      bodyFreq = 165;
    } else if (category === WeaponCategory.LMG) {
      duration = 0.19;
      freq = 1600;
      bodyFreq = 115;
    } else if (category === WeaponCategory.GRENADE_LAUNCHER) {
      duration = 0.24;
      freq = 550;
      bodyFreq = 75;
    } else if (category === WeaponCategory.PISTOL) {
      duration = 0.11;
      freq = 2100;
      bodyFreq = 155;
    }

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + duration);
    filter.Q.value = q;

    const peak = suppressed ? 0.38 : category === WeaponCategory.SNIPER_RIFLE ? 0.95 : 0.72;
    env.gain.setValueAtTime(peak, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(env);
    env.connect(dest);
    noise.start(now);
    noise.stop(now + duration + 0.02);

    // Low-end punch oscillator
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = category === WeaponCategory.GRENADE_LAUNCHER ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(bodyFreq * 1.4, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + duration * 0.7);

    oscGain.gain.setValueAtTime(suppressed ? 0.18 : 0.55, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.75);

    osc.connect(oscGain);
    oscGain.connect(dest);
    osc.start(now);
    osc.stop(now + duration * 0.8);
  }

  public playReload(stage: 'start' | 'complete'): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    if (stage === 'start') {
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.setValueAtTime(280, now + 0.04);
    } else {
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.setValueAtTime(620, now + 0.05);
    }
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playImpact(kind: 'metal' | 'concrete' | 'hit' | 'headshot', pan = 0, distance = 0): void {
    this.init();
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0.15, 1 / (1 + distance * 0.05));
    const dest = this.createSpatialOut(pan, atten);
    if (!dest) return;

    if (kind === 'headshot') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1450, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = kind === 'metal' ? 'highpass' : 'bandpass';
    filter.frequency.value = kind === 'metal' ? 2400 : kind === 'hit' ? 750 : 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(kind === 'hit' ? 0.25 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + 0.09);
  }

  public playExplosion(pan = 0, distance = 0): void {
    this.init();
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0.2, 1 / (1 + distance * 0.028));
    const dest = this.createSpatialOut(pan, atten);
    if (!dest) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(85, now + 0.9);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.95, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + 1.05);

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.6);
    subGain.gain.setValueAtTime(0.7, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.7);
  }

  public playFootstep(sprint = false): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = sprint ? 520 : 380;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(sprint ? 0.14 : 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.08);
  }

  public playRadioChatter(): void {
    this.init();
    if (!this.ctx || !this.noiseBuffer || !this.radioGain) return;
    const now = this.ctx.currentTime;

    // Radio squelch beep + static + voice modulation burst
    const squelch = this.ctx.createOscillator();
    const sqGain = this.ctx.createGain();
    squelch.type = 'sine';
    squelch.frequency.setValueAtTime(1650, now);
    squelch.frequency.setValueAtTime(1320, now + 0.06);
    sqGain.gain.setValueAtTime(0.12, now);
    sqGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    squelch.connect(sqGain);
    sqGain.connect(this.radioGain);
    squelch.start(now);
    squelch.stop(now + 0.12);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1350;
    bp.Q.value = 2.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now + 0.08);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.14);
    gain.gain.setValueAtTime(0.05, now + 0.28);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.36);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.radioGain);
    src.start(now + 0.08);
    src.stop(now + 0.65);
  }

  public playWarningSiren(): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(460, now);
    osc.frequency.linearRampToValueAtTime(780, now + 0.45);
    osc.frequency.linearRampToValueAtTime(440, now + 0.9);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.98);
  }

  public playHelicopterPulse(pan = 0, distance = 35): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0.05, Math.min(0.28, 12 / Math.max(12, distance)));
    const dest = this.createSpatialOut(pan, atten);
    if (!dest) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + 0.1);
  }

  public playVehicleRumble(pan = 0, distance = 25): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0.03, Math.min(0.18, 8 / Math.max(8, distance)));
    const dest = this.createSpatialOut(pan, atten);
    if (!dest) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 46;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playAbilityActivate(): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public startAmbience(isRaining: boolean): void {
    this.init();
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.ambientActive) return;
    this.ambientActive = true;

    this.windSource = this.ctx.createBufferSource();
    this.windSource.buffer = this.noiseBuffer;
    this.windSource.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 1.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.04;
    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.sfxGain);
    this.windSource.start();

    this.rainSource = this.ctx.createBufferSource();
    this.rainSource.buffer = this.noiseBuffer;
    this.rainSource.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1900;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = isRaining ? 0.055 : 0;
    this.rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.sfxGain);
    this.rainSource.start();

    this.startMusicLoop();
  }

  public setWeatherAmbience(isRaining: boolean): void {
    if (!this.ctx || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime(isRaining ? 0.055 : 0, this.ctx.currentTime, 0.3);
  }

  public setCombatState(inCombat: boolean, isBossFight: boolean): void {
    this.inCombat = inCombat;
    this.isBossFight = isBossFight;
  }

  public updateAmbienceFrame(dt: number, heliPan: number, heliDist: number): void {
    if (!this.ambientActive || !this.ctx) return;
    this.heliTimer += dt;
    if (this.heliTimer >= 0.135) {
      this.heliTimer = 0;
      this.playHelicopterPulse(heliPan, heliDist);
    }
    if (Math.random() < dt * 0.18) {
      // Distant gunfire echo
      const pan = (Math.random() - 0.5) * 1.8;
      this.playGunshot(WeaponCategory.ASSAULT_RIFLE, false, pan, 48 + Math.random() * 40);
    }
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    const bassScale = [55, 55, 65.4, 58.3, 55, 55, 73.4, 65.4];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (this.settings.musicVolume <= 0.01) return;

      const now = this.ctx.currentTime;
      const step = this.musicStep % 16;
      this.musicStep += 1;

      const freq = bassScale[Math.floor(step / 2) % bassScale.length];
      if (step % 2 === 0 || this.inCombat) {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = this.isBossFight ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(this.isBossFight ? freq * 0.92 : freq, now);
        lp.type = 'lowpass';
        lp.frequency.value = this.inCombat ? 380 : 190;
        const amp = this.inCombat ? 0.18 : 0.08;
        gain.gain.setValueAtTime(amp, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      if (this.inCombat && (step % 4 === 0 || (this.isBossFight && step % 2 === 1)) && this.noiseBuffer) {
        const perc = this.ctx.createBufferSource();
        perc.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = step % 4 === 0 ? 180 : 3200;
        const pg = this.ctx.createGain();
        pg.gain.setValueAtTime(step % 4 === 0 ? 0.15 : 0.05, now);
        pg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        perc.connect(hp);
        hp.connect(pg);
        pg.connect(this.musicGain);
        perc.start(now);
        perc.stop(now + 0.09);
      }
    }, 240);
  }

  public stopAmbience(): void {
    this.ambientActive = false;
    try {
      this.windSource?.stop();
      this.rainSource?.stop();
    } catch {
      // Ignore already stopped
    }
    this.windSource = null;
    this.rainSource = null;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const militaryAudio = new MilitaryAudioEngine();
