/**
 * 《潜川引》 Procedural Web Audio API Original Chinese Ambient Score
 * Synthesizes Guqin (古琴泛音与吟猱), Yefu Temple Bronze Bell (冶父山钟声),
 * Warm Jianghuai Pad Harmonies (宫商角徵羽五声调式), and Evolving Nature Soundscapes.
 */

export class LujiangAudioScore {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.streamDest = null;
    this.reverbNode = null;
    this.noiseFilter = null;
    this.noiseGain = null;

    this.isEnabled = false;
    this.isPlaying = false;
    this.chapterIndex = 0;
    this.stepCounter = 0;
    this.timerId = null;

    // D Major Pentatonic (宫商角徵羽: D, E, F#, A, B) across registers in Hz
    this.scale = [
      146.83, // D3
      164.81, // E3
      185.00, // F#3
      220.00, // A3
      246.94, // B3
      293.66, // D4
      329.63, // E4
      369.99, // F#4
      440.00, // A4
      493.88, // B4
      587.33, // D5
      659.25  // E5
    ];

    // Five chapter motifs (indices into this.scale, -1 = breath rest)
    this.motifs = [
      // 0: 潜川破晓 (Vast mirror-calm Chaohu water intervals)
      { tempoMs: 1150, notes: [0, 3, 5, -1, 7, 5, 3, -1, 4, 6, 8, -1, 5, -1], noiseHz: 340, noiseVol: 0.045 },
      // 1: 剑火琴心 (Heroic Zhou Yu & Ou Yezi fourths/fifths)
      { tempoMs: 820, notes: [0, 5, 7, 8, -1, 10, 8, 7, 5, -1, 3, 5, 0, -1], noiseHz: 520, noiseVol: 0.032 },
      // 2: 汉汤氤氲 (Warm gentle Tangchi mineral spring)
      { tempoMs: 1280, notes: [2, 5, 7, -1, 9, 7, 5, -1, 3, 6, 5, -1], noiseHz: 680, noiseVol: 0.052 },
      // 3: 翠岭春毫 (Bright spring breeze over Shili Changchong tea hills)
      { tempoMs: 920, notes: [5, 7, 8, 10, -1, 11, 10, 8, 7, -1, 6, 8, 5, -1], noiseHz: 950, noiseVol: 0.038 },
      // 4: 红窑人间 (Warm hearth nostalgia & homecoming cadence)
      { tempoMs: 1080, notes: [5, 3, 2, 0, -1, 3, 5, 7, -1, 8, 7, 5, -1], noiseHz: 420, noiseVol: 0.035 }
    ];
  }

  async init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.65;

    // Dynamics compressor for clean headroom
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;

    // Stream destination for in-browser promo video recording
    this.streamDest = ctx.createMediaStreamDestination();

    this.masterGain.connect(comp);
    comp.connect(ctx.destination);
    comp.connect(this.streamDest);

    // Procedural canyon / ancient temple stereo impulse reverb (2.8 seconds)
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this._buildImpulseBuffer(ctx, 2.8, 2.4);
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.46;
    this.reverbNode.connect(reverbGain);
    reverbGain.connect(this.masterGain);

    // Procedural pink-noise nature bed (water / mountain breeze / steaming spring)
    this._startNatureAmbience(ctx);
  }

  _buildImpulseBuffer(ctx, seconds, decay) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    return buf;
  }

  _startNatureAmbience(ctx) {
    const rate = ctx.sampleRate;
    const len = rate * 4;
    const buf = ctx.createBuffer(1, len, rate);
    const out = buf.getChannelData(0);

    // Paul Kellet pink noise filter
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 360;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.0;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.noiseFilter = filter;
    this.noiseGain = gain;
  }

  async toggleSound(forceState) {
    await this.init();
    if (!this.ctx) return false;

    this.isEnabled = typeof forceState === 'boolean' ? forceState : !this.isEnabled;

    const now = this.ctx.currentTime;
    if (this.isEnabled) {
      await this.ctx.resume();
      const motif = this.motifs[this.chapterIndex];
      this.noiseGain.gain.setTargetAtTime(motif.noiseVol, now, 0.6);
      this.playTempleChime(this.scale[5] * 0.5, 0.22);
      if (this.isPlaying) this._scheduleLoop();
    } else {
      this.noiseGain.gain.setTargetAtTime(0.0, now, 0.25);
      this._clearLoop();
    }
    return this.isEnabled;
  }

  setPlayback(playing) {
    this.isPlaying = playing;
    if (this.isEnabled && playing) {
      this._scheduleLoop();
    } else {
      this._clearLoop();
    }
  }

  setChapter(index) {
    this.chapterIndex = Math.max(0, Math.min(this.motifs.length - 1, index));
    this.stepCounter = 0;

    if (!this.ctx || !this.isEnabled) return;
    const now = this.ctx.currentTime;
    const motif = this.motifs[this.chapterIndex];
    this.noiseFilter.frequency.setTargetAtTime(motif.noiseHz, now, 0.9);
    this.noiseGain.gain.setTargetAtTime(motif.noiseVol, now, 0.9);

    // Soft Yefu Mountain temple bell accent on chapter shift
    this.playTempleChime(this.scale[this.chapterIndex === 1 ? 0 : 5], 0.18);

    if (this.isPlaying) {
      this._scheduleLoop();
    }
  }

  _clearLoop() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  _scheduleLoop() {
    this._clearLoop();
    if (!this.isEnabled || !this.isPlaying || !this.ctx) return;

    const tick = () => {
      if (!this.isEnabled || !this.isPlaying || !this.ctx) return;
      const motif = this.motifs[this.chapterIndex];
      const noteIdx = motif.notes[this.stepCounter % motif.notes.length];

      if (noteIdx >= 0) {
        const freq = this.scale[noteIdx];
        // Subtle Guqin pitch-bend inflection on accented steps
        const slide = this.stepCounter % 4 === 2 ? 1.035 : 1.0;
        this.playGuqinNote(freq, 0.22, slide);
      }

      // Warm drone pad every 6 steps
      if (this.stepCounter % 6 === 0) {
        const root = this.chapterIndex === 3 ? this.scale[2] : this.scale[0];
        this.playSilkPad(root, root * 1.5, 4.2);
      }

      this.stepCounter++;
      this.timerId = setTimeout(tick, motif.tempoMs);
    };

    tick();
  }

  // Guqin plucked silk string with body resonance & subtle 吟猱 glide
  playGuqinNote(freq, velocity = 0.24, glideRatio = 1.0, pan = 0) {
    if (!this.ctx || !this.isEnabled) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';

    osc1.frequency.setValueAtTime(freq * glideRatio, now);
    if (glideRatio !== 1.0) {
      osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.22);
    }
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    // Wood body lowpass envelope (bright pluck decaying to warm fundamental)
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(Math.min(3400, freq * 6.5), now);
    bodyFilter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.6), now + 1.8);
    bodyFilter.Q.value = 1.6;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + 0.014);
    env.gain.exponentialRampToValueAtTime(velocity * 0.35, now + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.9);

    const mix2 = ctx.createGain();
    mix2.gain.value = 0.28;

    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panner) panner.pan.value = Math.max(-0.7, Math.min(0.7, pan));

    osc1.connect(bodyFilter);
    osc2.connect(mix2);
    mix2.connect(bodyFilter);
    bodyFilter.connect(env);

    if (panner) {
      env.connect(panner);
      panner.connect(this.masterGain);
      panner.connect(this.reverbNode);
    } else {
      env.connect(this.masterGain);
      env.connect(this.reverbNode);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 3.0);
    osc2.stop(now + 3.0);
  }

  // Interactive cursor string pluck callback
  pluckInteractiveString(stringIndex, normX = 0.5) {
    if (!this.ctx || !this.isEnabled) return;
    const scaleMap = [3, 4, 5, 6, 7, 8, 10];
    const freq = this.scale[scaleMap[stringIndex % scaleMap.length]];
    this.playGuqinNote(freq, 0.2, 1.02, (normX - 0.5) * 1.1);
  }

  // Yefu Mountain bronze temple chime (冶父山钟声)
  playTempleChime(baseFreq = 220, volume = 0.18) {
    if (!this.ctx || !this.isEnabled) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const partials = [1.0, 2.0, 2.98, 4.16];

    partials.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);

      const g = ctx.createGain();
      const amp = (volume / (idx + 1.2)) * 0.55;
      const decay = 3.8 / (idx * 0.7 + 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(g);
      g.connect(this.reverbNode);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + decay + 0.1);
    });
  }

  // Warm lush fifth harmonic drone pad
  playSilkPad(f1, f2, duration = 4.0) {
    if (!this.ctx || !this.isEnabled) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    [f1, f2].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.5, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(g);
      g.connect(this.reverbNode);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  getAudioStream() {
    return this.streamDest ? this.streamDest.stream : null;
  }
}
