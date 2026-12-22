(() => {
  'use strict';

  /* ───────────── Helpers ───────────── */

  const root = document.documentElement;
  root.classList.add('js');

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const TAU = Math.PI * 2;

  // 元旦以北京时间 2027-01-01 00:00 为准
  const TARGET = Date.parse('2027-01-01T00:00:00+08:00');
  const YEAR_END = Date.parse('2028-01-01T00:00:00+08:00');

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReduced = motionQuery.matches;

  const pad = (value, length = 2) => String(Math.max(0, value)).padStart(length, '0');
  const randomItem = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const storage = (() => {
    let available = false;
    try {
      const probe = '__ny2027_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      available = true;
    } catch (error) {
      available = false;
    }
    return {
      available,
      get(key) {
        try {
          return window.localStorage.getItem(key);
        } catch (error) {
          return null;
        }
      },
      set(key, value) {
        if (!available) return false;
        try {
          window.localStorage.setItem(key, value);
          return true;
        } catch (error) {
          return false;
        }
      },
    };
  })();

  /* ───────────── Toast ───────────── */

  const toastEl = $('#toast');
  let toastTimer = 0;

  function showToast(message, duration = 3000) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), duration);
  }

  function createSvgIcon(id, className = 'icon') {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', `#${id}`);
    svg.appendChild(use);
    return svg;
  }

  /* ───────────── Celebration music score (original, generated in-browser) ───────────── */

  const NOTE_TO_SEMITONE = {
    C: 0,
    'C#': 1,
    D: 2,
    'D#': 3,
    E: 4,
    F: 5,
    'F#': 6,
    G: 7,
    'G#': 8,
    A: 9,
    'A#': 10,
    B: 11,
  };

  function noteToFrequency(note) {
    const match = /^([A-G]#?)(\d)$/.exec(note);
    if (!match) return 440;
    const midi = (Number(match[2]) + 1) * 12 + NOTE_TO_SEMITONE[match[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // D 大调五声音阶的原创节庆小调：A 段 8 小节 + B 段 8 小节，112 BPM，约 34 秒一循环。
  const CELEBRATION_MUSIC = {
    bpm: 112,
    chordsA: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'Em', 'A'],
    chordsB: ['G', 'A', 'D', 'Bm', 'G', 'A', 'D', 'A'],
    chords: {
      D: { bass: 'D3', tones: ['D4', 'F#4', 'A4'] },
      Bm: { bass: 'B2', tones: ['B3', 'D4', 'F#4'] },
      G: { bass: 'G2', tones: ['G3', 'B3', 'D4'] },
      A: { bass: 'A2', tones: ['A3', 'C#4', 'E4'] },
      Em: { bass: 'E3', tones: ['E4', 'G4', 'B4'] },
    },
    melodyA: [
      [['F#5', 0.5], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['E5', 0.5], ['D5', 0.5], ['E5', 0.5]],
      [['F#5', 0.5], ['E5', 0.5], ['D5', 1], ['B4', 0.5], ['D5', 0.5], ['E5', 0.5], ['F#5', 0.5]],
      [['A5', 0.5], ['B5', 0.5], ['D6', 0.5], ['B5', 0.5], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5]],
      [['E5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['E5', 1], ['A4', 0.5], ['B4', 0.5]],
      [['D5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['E5', 0.5], ['F#5', 0.5]],
      [['D5', 0.5], ['E5', 0.5], ['F#5', 0.5], ['E5', 0.5], ['D5', 0.5], ['B4', 0.5], ['A4', 0.5], ['B4', 0.5]],
      [['E5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['E5', 1]],
      [['A4', 0.5], ['B4', 0.5], ['D5', 1], ['E5', 0.5], ['F#5', 0.5], ['A5', 1]],
    ],
    melodyB: [
      [['B5', 0.5], ['D6', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['B5', 1]],
      [['A5', 0.5], ['F#5', 0.5], ['E5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['B5', 0.5], ['A5', 1]],
      [['F#5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['E5', 0.5], ['D5', 0.5], ['E5', 0.5], ['F#5', 1]],
      [['B4', 0.5], ['D5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['F#5', 1], ['D5', 0.5], ['E5', 0.5]],
      [['B5', 0.5], ['D6', 0.5], ['B5', 0.5], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['E5', 0.5]],
      [['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['E5', 1], ['A4', 0.5], ['B4', 0.5]],
      [['D5', 0.5], ['E5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 1]],
      [['D5', 0.5], ['E5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['E5', 1]],
    ],
  };

  // Real firework recording: five separate detonations cut from one CC0 field recording.
  // Each clip starts just before a bang and fades inside its own tail; `duration` is in
  // recording seconds, while `rate` adds a little natural variation between bursts.
  const REAL_FIREWORK_CLIPS = [
    { offset: 0.02, duration: 0.56, gain: 0.9, rate: 1.03 },
    { offset: 0.59, duration: 1.25, gain: 0.95, rate: 0.98 },
    { offset: 2.02, duration: 0.92, gain: 0.9, rate: 1.01 },
    { offset: 3.22, duration: 0.76, gain: 0.86, rate: 1.04 },
    { offset: 3.98, duration: 1.48, gain: 0.95, rate: 0.97 },
  ];

  /* ───────────── Optional festive audio (Web Audio, no external files) ───────────── */

  class NewYearAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.echoIn = null;
      this.noiseBuffer = null;
      this.whiteBuffer = null;
      this.crackleBuffer = null;
      this.fireworksBuffer = null;
      this.fireworksLoading = null;
      this.on = false;
      this.musicGain = null;
      this.musicTimer = 0;
      this.musicNodes = new Set();
      this.musicBar = 0;
      this.nextBarTime = 0;
      this.duckTimer = 0;
      this.duckUntil = 0;
      this.musicLevel = 1;
      this.duckLevel = 0.38;
      this.beatDuration = 60 / CELEBRATION_MUSIC.bpm;
      this.barDuration = this.beatDuration * 4;
    }

    get supported() {
      return Boolean(window.AudioContext || window.webkitAudioContext);
    }

    init() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0;
      this.master = master;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 24;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.25;
      master.connect(compressor);
      compressor.connect(ctx.destination);

      // 给钟声一点轻柔的回响
      const echoIn = ctx.createGain();
      echoIn.gain.value = 0.8;
      this.echoIn = echoIn;
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.34;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.26;
      const echoTone = ctx.createBiquadFilter();
      echoTone.type = 'lowpass';
      echoTone.frequency.value = 1900;
      const wet = ctx.createGain();
      wet.gain.value = 0.28;
      echoIn.connect(delay);
      delay.connect(echoTone);
      echoTone.connect(feedback);
      feedback.connect(delay);
      echoTone.connect(wet);
      wet.connect(master);

      // 烟花爆裂声用的衰减噪声
      const noiseLength = Math.floor(ctx.sampleRate * 1.2);
      const noise = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
      const noiseData = noise.getChannelData(0);
      for (let i = 0; i < noiseLength; i += 1) {
        noiseData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / noiseLength, 1.2);
      }
      this.noiseBuffer = noise;

      // 打击乐、呼啸声与礼花声用的白噪声
      const whiteLength = Math.floor(ctx.sampleRate * 1.8);
      const white = ctx.createBuffer(1, whiteLength, ctx.sampleRate);
      const whiteData = white.getChannelData(0);
      for (let i = 0; i < whiteLength; i += 1) {
        whiteData[i] = Math.random() * 2 - 1;
      }
      this.whiteBuffer = white;

      // 烟花散开时的噼啪声：稀疏、渐弱的噪声脉冲
      const crackleLength = Math.floor(ctx.sampleRate * 1.0);
      const crackle = ctx.createBuffer(1, crackleLength, ctx.sampleRate);
      const crackleData = crackle.getChannelData(0);
      for (let pop = 0; pop < 32; pop += 1) {
        const popStart = Math.floor(Math.pow(Math.random(), 1.5) * ctx.sampleRate * 0.74);
        const popLength = Math.floor((0.004 + Math.random() * 0.012) * ctx.sampleRate);
        const strength = (0.25 + Math.random() * 0.75) * (1 - popStart / (ctx.sampleRate * 1.15));
        for (let i = 0; i < popLength && popStart + i < crackleLength; i += 1) {
          crackleData[popStart + i] +=
            (Math.random() * 2 - 1) * strength * Math.pow(1 - i / popLength, 2.4);
        }
      }
      this.crackleBuffer = crackle;

      // 背景音乐专用推子：烟花响起时压低，安静时自动推回
      const musicGain = ctx.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(master);
      this.musicGain = musicGain;
    }

    async enable() {
      if (!this.supported) return false;
      if (!this.ctx) this.init();
      if (this.ctx.state === 'suspended') {
        try {
          await this.ctx.resume();
        } catch (error) {
          return false;
        }
      }
      this.on = true;
      this.duckUntil = 0;
      window.clearTimeout(this.duckTimer);
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.8, now, 0.18);
      if (!this.fireworksBuffer) {
        await Promise.race([
          this._loadRealFireworks().catch(() => null),
          new Promise((resolve) => window.setTimeout(resolve, 1400)),
        ]);
      }
      this.startMusic();
      return true;
    }

    disable() {
      if (!this.ctx) return;
      this.on = false;
      this.stopMusic();
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0, now, 0.08);
    }

    async _loadRealFireworks() {
      if (this.fireworksBuffer) return;
      if (this.fireworksLoading) return this.fireworksLoading;
      const samples = window.NEW_YEAR_FIREWORK_SAMPLES;
      if (!samples || !samples.finale) return;
      this.fireworksLoading = (async () => {
        const binary = window.atob(samples.finale);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        this.fireworksBuffer = await new Promise((resolve, reject) => {
          this.ctx.decodeAudioData(bytes.buffer, resolve, reject);
        });
      })();
      try {
        await this.fireworksLoading;
      } finally {
        this.fireworksLoading = null;
      }
    }

    _playRealFirework(strength = 0.7) {
      const ctx = this.ctx;
      const now = ctx.currentTime + 0.01;
      const clip = randomItem(REAL_FIREWORK_CLIPS);
      const source = ctx.createBufferSource();
      source.buffer = this.fireworksBuffer;
      const rate = clip.rate * (0.95 + Math.random() * 0.1);
      source.playbackRate.value = rate;
      const realDuration = clip.duration / rate;
      const level = Math.min(1, clip.gain * (0.68 + strength * 0.32));

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.008);
      gain.gain.setValueAtTime(level, now + Math.max(0.05, realDuration - 0.24));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + realDuration);

      let tail = gain;
      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.random() * 0.7 - 0.35;
        gain.connect(panner);
        tail = panner;
      }
      tail.connect(this.master);
      source.connect(gain);
      source.start(now, clip.offset, clip.duration);
      source.stop(now + realDuration + 0.05);
    }

    _hold(param, now) {
      if (typeof param.cancelAndHoldAtTime === 'function') {
        param.cancelAndHoldAtTime(now);
      } else {
        param.cancelScheduledValues(now);
        param.setValueAtTime(param.value, now);
      }
    }

    _musicOut(node, pan = 0, bus = this.musicGain) {
      let tail = node;
      if (pan && typeof this.ctx.createStereoPanner === 'function') {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = clamp(pan, -1, 1);
        node.connect(panner);
        tail = panner;
      }
      tail.connect(bus || this.master);
    }

    _registerSource(node, stopTime, bus = this.musicGain) {
      if (bus === this.musicGain) {
        this.musicNodes.add(node);
        node.addEventListener('ended', () => this.musicNodes.delete(node));
      }
      node.stop(stopTime);
    }

    startMusic() {
      if (!this.ctx || !this.musicGain || this.musicTimer) return;
      const now = this.ctx.currentTime;
      this.duckUntil = 0;
      window.clearTimeout(this.duckTimer);
      this._hold(this.musicGain.gain, now);
      this.musicGain.gain.setTargetAtTime(this.musicLevel, now, 0.3);
      this.musicBar = 0;
      this.nextBarTime = now + 0.1;
      this.musicTimer = window.setInterval(() => this._scheduleMusic(), 200);
      this._scheduleMusic();
    }

    stopMusic() {
      window.clearInterval(this.musicTimer);
      this.musicTimer = 0;
      window.clearTimeout(this.duckTimer);
      this.duckUntil = 0;
      this.musicBar = 0;
      this.nextBarTime = 0;
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.musicGain) {
        this._hold(this.musicGain.gain, now);
        this.musicGain.gain.setTargetAtTime(0, now, 0.06);
      }
      this.musicNodes.forEach((node) => {
        try {
          node.stop(now + 0.08);
        } catch (error) {
          /* 节点可能已经自然结束 */
        }
      });
      this.musicNodes.clear();
    }

    duckMusic(seconds, level = this.duckLevel) {
      if (!this.ctx || !this.on || !this.musicGain || !this.musicTimer) return;
      const now = this.ctx.currentTime;
      this.duckUntil = Math.max(this.duckUntil, now + seconds);
      this._hold(this.musicGain.gain, now);
      this.musicGain.gain.setTargetAtTime(level, now, 0.12);
      window.clearTimeout(this.duckTimer);
      this.duckTimer = window.setTimeout(
        () => this._restoreMusic(),
        Math.max(0, (this.duckUntil - now) * 1000) + 40
      );
    }

    _restoreMusic() {
      if (!this.ctx || !this.on || !this.musicGain || !this.musicTimer) return;
      const now = this.ctx.currentTime;
      if (now < this.duckUntil - 0.05) {
        this.duckTimer = window.setTimeout(
          () => this._restoreMusic(),
          Math.max(40, (this.duckUntil - now) * 1000 + 20)
        );
        return;
      }
      this._hold(this.musicGain.gain, now);
      this.musicGain.gain.setTargetAtTime(this.musicLevel, now, 0.38);
    }

    _scheduleMusic() {
      if (!this.on || !this.ctx || !this.musicTimer) return;
      const now = this.ctx.currentTime;
      let scheduled = 0;
      while (this.nextBarTime && this.nextBarTime < now + 1.15 && scheduled < 4) {
        this._scheduleMusicBar(this.musicBar, this.nextBarTime);
        this.musicBar = (this.musicBar + 1) % 16;
        this.nextBarTime += this.barDuration;
        scheduled += 1;
      }
    }

    _scheduleMusicBar(index, startTime) {
      const beat = this.beatDuration;
      const isB = index >= 8;
      const sectionIndex = isB ? index - 8 : index;
      const chordName = (isB ? CELEBRATION_MUSIC.chordsB : CELEBRATION_MUSIC.chordsA)[sectionIndex];
      const chord = CELEBRATION_MUSIC.chords[chordName];
      const melody = (isB ? CELEBRATION_MUSIC.melodyB : CELEBRATION_MUSIC.melodyA)[sectionIndex];

      // 主旋律：带一点古筝 / 琵琶质感的拨弦音色
      let cursor = 0;
      melody.forEach(([note, beats], noteIndex) => {
        const freq = noteToFrequency(note);
        const held = beats * beat;
        const noteTime = startTime + cursor * beat;
        const accented = noteIndex === 0 || Math.abs(cursor - Math.round(cursor)) < 0.001;
        this._pluck(
          freq,
          noteTime,
          Math.max(0.3, Math.min(1.15, held * 1.65 + 0.14)),
          accented ? 0.105 : 0.085,
          ((noteIndex % 4) - 1.5) * 0.08
        );
        cursor += beats;
      });

      // 钟琴点缀：乐句开头与后半句各一颗轻盈的高音铃
      if (index % 4 === 0) {
        this._bell(noteToFrequency(melody[0][0]) * 2, startTime, 0.026, 1.9, 0.25);
      } else if (index % 4 === 2) {
        this._bell(noteToFrequency(chord.tones[2]) * 2, startTime + beat * 2, 0.018, 1.4, -0.25);
      }

      // 和声铺底与低音
      chord.tones.forEach((note, toneIndex) => {
        this._pad(noteToFrequency(note), startTime, this.barDuration * 0.94, 0.021, (toneIndex - 1) * 0.35);
      });
      const bassFreq = noteToFrequency(chord.bass);
      this._bass(bassFreq, startTime, beat * 1.35, 0.085);
      this._bass(bassFreq, startTime + beat * 2, beat * 0.95, 0.072);
      if (isB) {
        this._bass(bassFreq * 1.5, startTime + beat * 3.5, beat * 0.42, 0.052);
      }

      this._schedulePercussion(index, startTime, isB);
    }

    _schedulePercussion(index, start, isB) {
      const beat = this.beatDuration;
      const odd = index % 2 === 1;

      this._kick(start, 0.11);
      this._kick(start + beat * 2, 0.075);
      if (odd) this._kick(start + beat * 3.5, 0.052);

      this._snare(start + beat, 0.045);
      this._snare(start + beat * 3, 0.05);

      for (let i = 0; i < 4; i += 1) {
        this._woodblock(start + beat * (0.5 + i), i % 2 === 0 ? 1280 : 1560, 0.021);
      }
      for (let i = 0; i < 8; i += 1) {
        this._shaker(start + beat * i * 0.5, i % 2 === 1 ? 0.017 : 0.011);
      }

      if (index % 4 === 0) this._cymbal(start, 0.032, 1.05);
      if (index === 0 || index === 8) this._gong(start, 0.052);
      if (index === 7 || index === 15) {
        for (let i = 0; i < 3; i += 1) {
          this._snare(start + beat * (3.25 + i * 0.25), 0.022 + i * 0.007);
        }
      }
      if (isB && index === 15) {
        this._shaker(start + beat * 3.75, 0.022);
      }
    }

    _pluck(freq, start, duration, volume = 0.09, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, start);
      out.gain.linearRampToValueAtTime(volume, start + 0.007);
      out.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, volume * 0.36),
        start + Math.min(0.2, duration * 0.42)
      );
      out.gain.exponentialRampToValueAtTime(0.0001, start + duration + 0.12);
      this._musicOut(out, pan, bus);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.9;
      filter.frequency.setValueAtTime(Math.min(6800, Math.max(1900, freq * 5.8)), start);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(760, freq * 2.2),
        start + Math.min(0.42, duration)
      );
      filter.connect(out);

      const end = start + duration + 0.2;
      const triangle = ctx.createOscillator();
      triangle.type = 'triangle';
      triangle.frequency.value = freq;
      const saw = ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.value = freq;
      saw.detune.value = 4;
      const sawGain = ctx.createGain();
      sawGain.gain.value = 0.2;
      triangle.connect(filter);
      saw.connect(sawGain);
      sawGain.connect(filter);
      triangle.start(start);
      saw.start(start);
      this._registerSource(triangle, end, bus);
      this._registerSource(saw, end, bus);

      if (duration > 0.46) {
        const shimmer = ctx.createOscillator();
        shimmer.type = 'sine';
        shimmer.frequency.value = freq * 2;
        const shimmerGain = ctx.createGain();
        shimmerGain.gain.value = 0.11;
        shimmer.connect(shimmerGain);
        shimmerGain.connect(filter);
        shimmer.start(start);
        this._registerSource(shimmer, end, bus);
      }

      if (duration > 0.55) {
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 5.2;
        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(0, start);
        lfoGain.gain.linearRampToValueAtTime(freq * 0.0028, start + Math.min(0.25, duration * 0.6));
        lfo.connect(lfoGain);
        lfoGain.connect(triangle.frequency);
        lfoGain.connect(saw.frequency);
        lfo.start(start);
        this._registerSource(lfo, end, bus);
      }
    }

    _bell(freq, start, volume = 0.03, duration = 1.8, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, start);
      out.gain.linearRampToValueAtTime(volume, start + 0.012);
      out.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      this._musicOut(out, pan, bus);
      const partials = [
        [1, 0.8],
        [2.005, 0.2],
        [3.01, 0.08],
        [4.18, 0.035],
      ];
      partials.forEach(([multiplier, level]) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq * multiplier;
        const gain = ctx.createGain();
        gain.gain.value = level;
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        this._registerSource(osc, start + duration + 0.1, bus);
      });
    }

    _pad(freq, start, duration, volume = 0.021, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, start);
      out.gain.linearRampToValueAtTime(volume, start + 0.26);
      out.gain.setValueAtTime(volume, start + Math.max(0.3, duration - 0.28));
      out.gain.exponentialRampToValueAtTime(0.0001, start + duration + 0.42);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1450;
      filter.Q.value = 0.4;
      filter.connect(out);
      this._musicOut(out, pan, bus);

      const a = ctx.createOscillator();
      a.type = 'triangle';
      a.frequency.value = freq;
      a.detune.value = -3;
      const b = ctx.createOscillator();
      b.type = 'sine';
      b.frequency.value = freq;
      b.detune.value = 5;
      a.connect(filter);
      b.connect(filter);
      a.start(start);
      b.start(start);
      this._registerSource(a, start + duration + 0.5, bus);
      this._registerSource(b, start + duration + 0.5, bus);
    }

    _bass(freq, start, duration, volume = 0.08, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, start);
      out.gain.linearRampToValueAtTime(volume, start + 0.016);
      out.gain.exponentialRampToValueAtTime(0.0001, start + duration + 0.18);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 430;
      filter.Q.value = 0.6;
      filter.connect(out);
      this._musicOut(out, pan, bus);

      const triangle = ctx.createOscillator();
      triangle.type = 'triangle';
      triangle.frequency.value = freq;
      const sine = ctx.createOscillator();
      sine.type = 'sine';
      sine.frequency.value = freq;
      triangle.connect(filter);
      sine.connect(filter);
      triangle.start(start);
      sine.start(start);
      this._registerSource(triangle, start + duration + 0.24, bus);
      this._registerSource(sine, start + duration + 0.24, bus);
    }

    _kick(start, volume = 0.1, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, start);
      osc.frequency.exponentialRampToValueAtTime(46, start + 0.17);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
      osc.connect(gain);
      this._musicOut(gain, pan, bus);
      osc.start(start);
      this._registerSource(osc, start + 0.36, bus);
    }

    _snare(start, volume = 0.04, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const noise = ctx.createBufferSource();
      noise.buffer = this.whiteBuffer;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1750;
      band.Q.value = 0.75;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, start);
      noiseGain.gain.linearRampToValueAtTime(volume, start + 0.004);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      noise.connect(band);
      band.connect(noiseGain);
      this._musicOut(noiseGain, pan, bus);
      noise.start(start, Math.random() * 0.25);
      this._registerSource(noise, start + 0.2, bus);

      const body = ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(190, start);
      body.frequency.exponentialRampToValueAtTime(130, start + 0.08);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, start);
      bodyGain.gain.linearRampToValueAtTime(volume * 0.42, start + 0.003);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.1);
      body.connect(bodyGain);
      this._musicOut(bodyGain, pan, bus);
      body.start(start);
      this._registerSource(body, start + 0.13, bus);
    }

    _woodblock(start, freq = 1320, volume = 0.022, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.86, start + 0.035);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);
      osc.connect(gain);
      this._musicOut(gain, pan, bus);
      osc.start(start);
      this._registerSource(osc, start + 0.09, bus);
    }

    _shaker(start, volume = 0.014, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const noise = ctx.createBufferSource();
      noise.buffer = this.whiteBuffer;
      const high = ctx.createBiquadFilter();
      high.type = 'highpass';
      high.frequency.value = 6200;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
      noise.connect(high);
      high.connect(gain);
      this._musicOut(gain, pan, bus);
      noise.start(start, Math.random() * 0.3);
      this._registerSource(noise, start + 0.075, bus);
    }

    _cymbal(start, volume = 0.03, duration = 1.05, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const noise = ctx.createBufferSource();
      noise.buffer = this.whiteBuffer;
      noise.loop = true;
      const high = ctx.createBiquadFilter();
      high.type = 'highpass';
      high.frequency.value = 4200;
      high.Q.value = 0.7;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      noise.connect(high);
      high.connect(gain);
      this._musicOut(gain, pan, bus);
      noise.start(start, Math.random() * 0.3);
      this._registerSource(noise, start + duration + 0.06, bus);
    }

    _gong(start, volume = 0.045, pan = 0, bus = this.musicGain) {
      const ctx = this.ctx;
      const out = ctx.createGain();
      out.gain.value = 1;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1700;
      filter.Q.value = 0.4;
      filter.connect(out);
      this._musicOut(out, pan, bus);
      const partials = [
        [98, 0.45, 3.1],
        [147, 0.3, 2.7],
        [196, 0.2, 2.2],
        [262, 0.12, 1.8],
        [330, 0.08, 1.4],
        [415, 0.05, 1.1],
      ];
      partials.forEach(([freq, amp, life]) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.985, start);
        osc.frequency.exponentialRampToValueAtTime(freq, start + 0.12);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(volume * amp, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + life);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(start);
        this._registerSource(osc, start + life + 0.08, bus);
      });
    }

    chime(freq, delay = 0, volume = 0.055, ring = 1.8) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const start = ctx.currentTime + delay;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + ring);
      gain.connect(this.master);
      gain.connect(this.echoIn);

      const fundamental = ctx.createOscillator();
      fundamental.type = 'sine';
      fundamental.frequency.value = freq;
      fundamental.connect(gain);
      fundamental.start(start);
      fundamental.stop(start + ring + 0.1);

      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.value = freq * 2.001;
      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.18;
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      overtone.start(start);
      overtone.stop(start + Math.min(ring, 1.25));
    }

    successChime() {
      if (!this.on || !this.ctx) return;
      this.duckMusic(1.1, 0.46);
      const now = this.ctx.currentTime;
      this._kick(now, 0.055, 0, this.master);
      this._woodblock(now, 1450, 0.024, 0.15, this.master);
      [
        ['D5', 0, 0.042],
        ['F#5', 0.085, 0.04],
        ['A5', 0.17, 0.042],
        ['D6', 0.275, 0.048],
      ].forEach(([note, delay, volume]) => {
        this.chime(noteToFrequency(note), delay, volume, 1.5);
      });
      this._snare(now + 0.275, 0.022, 0, this.master);
    }

    countdownTick(seconds = 10) {
      if (!this.on || !this.ctx) return;
      const now = this.ctx.currentTime;
      const isFinal = seconds <= 1;
      this._woodblock(now, isFinal ? 990 : 1320, isFinal ? 0.034 : 0.024, 0, this.master);
      if (seconds <= 3) {
        this.chime(noteToFrequency(seconds === 1 ? 'A5' : 'D5'), 0.012, isFinal ? 0.05 : 0.034, 1.5);
      }
    }

    fanfare() {
      if (!this.on || !this.ctx) return;
      this.duckMusic(2.6, 0.2);
      const now = this.ctx.currentTime;

      // 一小段锣鼓前奏
      this._kick(now, 0.1, 0, this.master);
      this._kick(now + 0.13, 0.07, 0, this.master);
      this._snare(now + 0.26, 0.034, 0.1, this.master);
      this._snare(now + 0.4, 0.038, -0.1, this.master);
      this._cymbal(now + 0.4, 0.03, 0.9, 0.15, this.master);

      // 上行五声音阶的钟声
      [
        ['D5', 0.34, 0.038],
        ['F#5', 0.48, 0.038],
        ['A5', 0.62, 0.04],
        ['B5', 0.76, 0.04],
        ['D6', 0.92, 0.048],
      ].forEach(([note, delay, volume]) => {
        this.chime(noteToFrequency(note), delay, volume, 1.7);
      });
      this._bell(noteToFrequency('D6'), now + 1.14, 0.022, 1.6, 0.2, this.master);
    }

    fireworkLaunch(strength = 0.55) {
      if (!this.on || !this.ctx) return;
      this.duckMusic(0.8, 0.44);
      const ctx = this.ctx;
      const now = ctx.currentTime;

      // 升空时的“咻”
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = this.whiteBuffer;
      const sweep = ctx.createBiquadFilter();
      sweep.type = 'bandpass';
      sweep.Q.value = 1.1;
      sweep.frequency.setValueAtTime(380 + Math.random() * 140, now);
      sweep.frequency.exponentialRampToValueAtTime(1700 + Math.random() * 450, now + 0.46);
      const whooshGain = ctx.createGain();
      whooshGain.gain.setValueAtTime(0.0001, now);
      whooshGain.gain.exponentialRampToValueAtTime(0.03 * strength, now + 0.06);
      whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
      whoosh.connect(sweep);
      sweep.connect(whooshGain);
      whooshGain.connect(this.master);
      whoosh.start(now, Math.random() * 0.3);
      whoosh.stop(now + 0.56);

      const whistle = ctx.createOscillator();
      whistle.type = 'sine';
      whistle.frequency.setValueAtTime(1100 + Math.random() * 200, now);
      whistle.frequency.exponentialRampToValueAtTime(2200 + Math.random() * 280, now + 0.4);
      const whistleGain = ctx.createGain();
      whistleGain.gain.setValueAtTime(0.0001, now);
      whistleGain.gain.exponentialRampToValueAtTime(0.012 * strength, now + 0.1);
      whistleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
      whistle.connect(whistleGain);
      whistleGain.connect(this.master);
      whistle.start(now);
      whistle.stop(now + 0.48);
    }

    firework(strength = 0.7) {
      if (!this.on || !this.ctx) return;
      this.duckMusic(1.85, 0.38);
      const ctx = this.ctx;
      const now = ctx.currentTime;

      // 优先播放真实烟花录音；只有录音文件尚未解码完成时，才回退到合成音效。
      if (this.fireworksBuffer) {
        this._playRealFirework(strength);
        return;
      }

      // 低沉有力的“咚”
      const boom = ctx.createOscillator();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(145 + Math.random() * 25, now);
      boom.frequency.exponentialRampToValueAtTime(42, now + 0.3);
      const boomGain = ctx.createGain();
      boomGain.gain.setValueAtTime(0.0001, now);
      boomGain.gain.exponentialRampToValueAtTime(0.12 * strength, now + 0.012);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      boom.connect(boomGain);
      boomGain.connect(this.master);
      boom.start(now);
      boom.stop(now + 0.46);

      // 明亮利落的爆裂声
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffer;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 650 + Math.random() * 500;
      band.Q.value = 0.55;
      const burstGain = ctx.createGain();
      burstGain.gain.setValueAtTime(0.0001, now);
      burstGain.gain.exponentialRampToValueAtTime(0.1 * strength, now + 0.014);
      burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
      burst.connect(band);
      band.connect(burstGain);
      burstGain.connect(this.master);
      burst.start(now);
      burst.stop(now + 0.7);

      // 礼花散开的“噼里啪啦”
      const crackle = ctx.createBufferSource();
      crackle.buffer = this.crackleBuffer;
      const crackleHigh = ctx.createBiquadFilter();
      crackleHigh.type = 'highpass';
      crackleHigh.frequency.value = 1400;
      const crackleGain = ctx.createGain();
      crackleGain.gain.value = 0.11 * strength;
      let crackleTail = crackleGain;
      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.random() * 1.4 - 0.7;
        crackleGain.connect(panner);
        crackleTail = panner;
      }
      crackle.connect(crackleHigh);
      crackleHigh.connect(crackleGain);
      crackleTail.connect(this.master);
      crackle.start(now + 0.03);
      crackle.stop(now + 1.05);

      // 火花里藏着一颗清脆的星铃
      const sparkleNotes = ['D6', 'E6', 'A5', 'B5'];
      const sparkle = noteToFrequency(randomItem(sparkleNotes));
      this._bell(sparkle, now + 0.04, 0.015, 0.85, Math.random() * 0.7 - 0.35, this.master);
    }
  }

  /* ───────────── Canvas fireworks ───────────── */

  class Fireworks {
    constructor(canvas, hero, options = {}) {
      this.canvas = canvas;
      this.hero = hero;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.onBurst = options.onBurst || null;
      this.onLaunch = options.onLaunch || null;
      this.reduced = Boolean(options.reduced);

      this.palettes = [
        ['#fbe7bd', '#e8bd73', '#fff3d5', '#d69c51'],
        ['#ffb37a', '#ef6d4b', '#ffd6a1', '#c74335'],
        ['#f7ebd2', '#b7d0b8', '#7cb4a3', '#e8bd73'],
        ['#ffd27a', '#f4a85e', '#fff0c4', '#d45a42'],
        ['#f0c5cf', '#f4a7a1', '#fbe6d4', '#be6968'],
      ];

      this.w = 0;
      this.h = 0;
      this.dpr = 1;
      this.particles = [];
      this.rockets = [];
      this.flashes = [];
      this.timeouts = new Set();
      this.staticBursts = [];
      this.visible = true;
      this.nextAuto = 0;
      this.autoCount = 0;
      this.last = performance.now();

      this.tick = this.tick.bind(this);
      this.resize = this.resize.bind(this);
      this.resize();

      if ('ResizeObserver' in window) {
        this.resizeObserver = new ResizeObserver(this.resize);
        this.resizeObserver.observe(hero);
      } else {
        window.addEventListener('resize', this.resize);
      }

      if ('IntersectionObserver' in window) {
        this.intersectionObserver = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            this.visible = entry.isIntersecting;
            if (this.visible) this.last = performance.now();
          },
          { threshold: 0.01 }
        );
        this.intersectionObserver.observe(hero);
      }

      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) this.last = performance.now();
      });

      if (this.reduced) {
        this.drawStatic();
      } else {
        this.nextAuto = performance.now() + 560;
      }

      this.raf = window.requestAnimationFrame(this.tick);
    }

    resize() {
      const rect = this.hero.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      this.w = rect.width;
      this.h = rect.height;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (this.reduced) this.drawStatic();
    }

    hexToRgb(hex) {
      const value = parseInt(hex.slice(1), 16);
      return `${(value >> 16) & 255},${(value >> 8) & 255},${value & 255}`;
    }

    later(fn, delay) {
      let id = 0;
      id = window.setTimeout(() => {
        this.timeouts.delete(id);
        fn();
      }, delay);
      this.timeouts.add(id);
      return id;
    }

    clearAll() {
      this.particles.length = 0;
      this.rockets.length = 0;
      this.flashes.length = 0;
      this.timeouts.forEach((id) => window.clearTimeout(id));
      this.timeouts.clear();
      this.ctx.clearRect(0, 0, this.w, this.h);
    }

    setReducedMotion(value) {
      this.reduced = Boolean(value);
      this.clearAll();
      if (this.reduced) {
        this.drawStatic();
      } else {
        this.autoCount = 0;
        this.nextAuto = performance.now() + 700;
        this.last = performance.now();
      }
    }

    launchRocket(tx, ty, paletteIndex, options = {}) {
      const targetX = clamp(tx, 24, this.w - 24);
      const targetY = clamp(ty, 46, this.h - 80);
      const palette = paletteIndex ?? Math.floor(Math.random() * this.palettes.length);
      const startX = targetX + (Math.random() - 0.5) * Math.min(this.w * 0.1, 100);
      const types = ['peony', 'peony', 'ring', 'willow', 'double', 'sparkle'];
      const rocket = {
        sx: startX,
        sy: this.h + 8,
        tx: targetX,
        ty: targetY,
        start: performance.now(),
        duration: options.duration ?? 560 + Math.random() * 260,
        palette,
        color: this.palettes[palette][0],
        prevX: startX,
        prevY: this.h + 8,
        type: options.type || randomItem(types),
        scale: options.scale || 1,
        count: options.count || 0,
      };
      this.rockets.push(rocket);
      if (typeof this.onLaunch === 'function') {
        this.onLaunch(palette, rocket.scale);
      }
    }

    launchAuto() {
      const mobile = this.w < 600;
      const referenceHeight = Math.min(this.h, 900);
      const x = this.w * (mobile ? 0.18 + Math.random() * 0.64 : 0.15 + Math.random() * 0.72);
      const y = referenceHeight * (mobile ? 0.1 + Math.random() * 0.22 : 0.12 + Math.random() * 0.28);
      this.launchRocket(x, y);
    }

    launchAt(x, y) {
      if (this.reduced) {
        this.staticBursts.push({
          x: x / this.w,
          y: y / this.h,
          r: 0.085,
          pIdx: Math.floor(Math.random() * this.palettes.length),
          type: 'peony',
          relativeY: true,
        });
        this.staticBursts = this.staticBursts.slice(-5);
        this.drawStatic();
        return;
      }
      this.launchRocket(x, y, undefined, {
        duration: 420 + Math.random() * 170,
        count: 64,
      });
    }

    grandFinale() {
      if (this.reduced) {
        const mobile = this.w < 600;
        const extra = mobile
          ? [
              [0.28, 0.2, 0, 0.1, 'peony'],
              [0.72, 0.24, 1, 0.08, 'peony'],
            ]
          : [
              [0.22, 0.24, 0, 0.1, 'peony'],
              [0.5, 0.16, 1, 0.075, 'ring'],
              [0.79, 0.25, 2, 0.09, 'peony'],
            ];
        extra.forEach(([x, y, pIdx, r, type]) => {
          this.staticBursts.push({ x, y, r, pIdx, type, relativeY: false });
        });
        this.staticBursts = this.staticBursts.slice(-6);
        this.drawStatic();
        return;
      }

      const mobile = this.w < 600;
      const volley = mobile
        ? [
            [0.26, 0.17, 'ring'],
            [0.74, 0.15, 'peony'],
            [0.5, 0.26, 'willow'],
            [0.2, 0.3, 'double'],
            [0.82, 0.28, 'peony'],
          ]
        : [
            [0.2, 0.26, 'ring'],
            [0.5, 0.16, 'peony'],
            [0.8, 0.22, 'willow'],
            [0.34, 0.36, 'double'],
            [0.67, 0.36, 'peony'],
            [0.52, 0.28, 'sparkle'],
          ];
      const referenceHeight = Math.min(this.h, 900);

      volley.forEach(([fx, fy, type], index) => {
        this.later(() => {
          this.launchRocket(fx * this.w, fy * referenceHeight, index % this.palettes.length, {
            duration: 440 + index * 28,
            type,
            scale: 1.06,
          });
        }, index * 130);
      });
    }

    autoPulse(now) {
      if (this.reduced || now < this.nextAuto) return;
      this.launchAuto();
      this.autoCount += 1;
      this.nextAuto =
        now + (this.autoCount < 3 ? 430 + Math.random() * 250 : 2200 + Math.random() * 2200);
    }

    explode(rocket) {
      const x = rocket.tx;
      const y = rocket.ty;
      const palette = this.palettes[rocket.palette];
      const type = rocket.type;
      const mobile = this.w < 600;
      const cap = mobile ? 700 : 1500;
      const budget = Math.max(0, cap - this.particles.length);
      if (budget < 24) return;

      const baseSpeed = (type === 'willow' ? 4.15 : 4.75) * (mobile ? 0.8 : 1) * rocket.scale;

      const emit = (color, angle, speed, options = {}) => {
        if (this.particles.length >= cap) return;
        const life = options.life ?? 62 + Math.random() * 28;
        const lifeRatio = options.lifeRatio ?? 1;
        this.particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          size: options.size ?? 1.5 + Math.random(),
          color,
          gravity: options.gravity ?? 0.035,
          drag: options.drag ?? 0.975,
          twinkle: options.twinkle ?? false,
          glitter: options.glitter ?? false,
          seed: Math.random() * 10,
          alpha: lifeRatio,
        });
      };

      if (type === 'ring') {
        const count = Math.min(rocket.count || 78, budget);
        for (let i = 0; i < count; i += 1) {
          const angle = (i / count) * TAU + (Math.random() - 0.5) * 0.028;
          const speed = baseSpeed * (0.9 + Math.random() * 0.12);
          emit(palette[i % 4 === 0 ? 1 : 0], angle, speed, {
            life: 66 + Math.random() * 20,
            gravity: 0.026,
            drag: 0.976,
            twinkle: i % 4 === 0,
            size: 1.5 + Math.random() * 0.7,
          });
        }
        const inner = Math.min(Math.floor(count * 0.34), Math.max(0, budget - count));
        for (let i = 0; i < inner; i += 1) {
          emit(palette[2 + (i % 2)], Math.random() * TAU, baseSpeed * (0.2 + Math.random() * 0.28), {
            life: 36 + Math.random() * 18,
            gravity: 0.03,
            drag: 0.97,
            twinkle: true,
            size: 1.1 + Math.random() * 0.7,
          });
        }
      } else if (type === 'willow') {
        const count = Math.min(rocket.count || 72, budget);
        for (let i = 0; i < count; i += 1) {
          const angle = Math.random() * TAU;
          const speed = baseSpeed * (0.42 + 0.68 * Math.sqrt(Math.random()));
          emit(Math.random() < 0.72 ? palette[0] : palette[1], angle, speed, {
            life: 100 + Math.random() * 38,
            gravity: 0.052,
            drag: 0.982,
            twinkle: Math.random() < 0.35,
            size: 1.6 + Math.random() * 0.8,
          });
        }
      } else if (type === 'double') {
        const outer = Math.min(Math.floor((rocket.count || 54) * 0.72), budget);
        for (let i = 0; i < outer; i += 1) {
          const angle = Math.random() * TAU;
          const speed = baseSpeed * (0.35 + 0.62 * Math.sqrt(Math.random()));
          emit(i % 3 === 0 ? palette[1] : palette[0], angle, speed, {
            life: 60 + Math.random() * 26,
            gravity: 0.036,
            drag: 0.973,
            twinkle: Math.random() < 0.18,
            glitter: Math.random() < 0.15,
            size: 1.4 + Math.random() * 1.1,
          });
        }
        const inner = Math.min(Math.floor((rocket.count || 54) * 0.34), Math.max(0, budget - outer));
        for (let i = 0; i < inner; i += 1) {
          const angle = Math.random() * TAU;
          const speed = baseSpeed * (0.18 + 0.34 * Math.sqrt(Math.random()));
          emit(palette[2], angle, speed, {
            life: 42 + Math.random() * 20,
            gravity: 0.03,
            drag: 0.972,
            twinkle: true,
            size: 1.2 + Math.random() * 0.8,
          });
        }
      } else if (type === 'sparkle') {
        const count = Math.min(rocket.count || 48, budget);
        for (let i = 0; i < count; i += 1) {
          const angle = Math.random() * TAU;
          const speed = baseSpeed * (0.22 + 0.72 * Math.sqrt(Math.random()));
          emit(palette[i % 3], angle, speed, {
            life: 42 + Math.random() * 36,
            gravity: 0.028,
            drag: 0.97,
            twinkle: Math.random() < 0.62,
            glitter: Math.random() < 0.42,
            size: 1.3 + Math.random() * 0.9,
          });
        }
      } else {
        // peony
        const count = Math.min(rocket.count || 62, budget);
        for (let i = 0; i < count; i += 1) {
          const angle = Math.random() * TAU;
          const speed = baseSpeed * (0.28 + 0.74 * Math.sqrt(Math.random()));
          emit(i % 4 === 0 ? palette[1] : palette[0], angle, speed, {
            life: 58 + Math.random() * 32,
            gravity: 0.035,
            drag: 0.972,
            twinkle: Math.random() < 0.18,
            glitter: Math.random() < 0.18,
            size: 1.5 + Math.random() * 1.1,
          });
        }
      }

      this.flashes.push({
        x,
        y,
        life: 18,
        maxLife: 18,
        size: (mobile ? 82 : 150) * rocket.scale,
        rgb: this.hexToRgb(palette[0]),
      });
      if (this.flashes.length > 8) this.flashes.splice(0, this.flashes.length - 8);

      if (typeof this.onBurst === 'function') {
        this.onBurst(x / Math.max(1, this.w), 1);
      }
    }

    tick(now) {
      this.raf = window.requestAnimationFrame(this.tick);
      if (!this.visible || document.hidden) {
        this.last = now;
        return;
      }

      let dt = (now - this.last) / 16.667;
      this.last = now;
      if (!Number.isFinite(dt) || dt <= 0) dt = 1;
      dt = Math.min(dt, 2.2);

      if (this.reduced) return;

      this.autoPulse(now);

      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;

      // 让上一帧的尾迹逐渐淡出，同时保持画布透明
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.76, dt)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 上升的烟花弹
      for (let i = this.rockets.length - 1; i >= 0; i -= 1) {
        const rocket = this.rockets[i];
        const progress = (now - rocket.start) / rocket.duration;
        if (progress >= 1) {
          this.explode(rocket);
          this.rockets.splice(i, 1);
          continue;
        }

        const eased = 1 - Math.pow(1 - progress, 2.4);
        const x =
          rocket.sx +
          (rocket.tx - rocket.sx) * eased +
          Math.sin(progress * Math.PI) * (rocket.sx - rocket.tx) * 0.08;
        const y = rocket.sy + (rocket.ty - rocket.sy) * eased;

        ctx.globalAlpha = 0.7;
        ctx.strokeStyle = rocket.color;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rocket.prevX, rocket.prevY);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.globalAlpha = 0.62;
        ctx.fillStyle = '#fff3d5';
        ctx.beginPath();
        ctx.arc(x, y, 1.9, 0, TAU);
        ctx.fill();

        if (Math.random() < 0.75) {
          this.particles.push({
            x: x + (Math.random() - 0.5) * 2,
            y: y + Math.random() * 3,
            px: x,
            py: y,
            vx: (Math.random() - 0.5) * 0.7,
            vy: 0.6 + Math.random() * 0.9,
            life: 14 + Math.random() * 16,
            maxLife: 30,
            size: 1.1 + Math.random() * 0.8,
            color: Math.random() < 0.5 ? rocket.color : '#e8bd73',
            gravity: 0.035,
            drag: 0.97,
            twinkle: true,
            glitter: false,
            seed: Math.random() * 10,
            alpha: 1,
          });
        }

        rocket.prevX = x;
        rocket.prevY = y;
      }

      // 爆裂时的柔光
      for (let i = this.flashes.length - 1; i >= 0; i -= 1) {
        const flash = this.flashes[i];
        flash.life -= dt;
        if (flash.life <= 0) {
          this.flashes.splice(i, 1);
          continue;
        }
        const ratio = flash.life / flash.maxLife;
        const size = flash.size * (1.12 - 0.25 * ratio);
        const gradient = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, size);
        gradient.addColorStop(0, `rgba(${flash.rgb},${0.24 * ratio})`);
        gradient.addColorStop(0.42, `rgba(${flash.rgb},${0.09 * ratio})`);
        gradient.addColorStop(1, `rgba(${flash.rgb},0)`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(flash.x, flash.y, size, 0, TAU);
        ctx.fill();
      }

      // 星火粒子
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const particle = this.particles[i];
        particle.px = particle.x;
        particle.py = particle.y;
        particle.vx *= Math.pow(particle.drag, dt);
        particle.vy = particle.vy * Math.pow(particle.drag, dt) + particle.gravity * dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.life -= dt;

        if (
          particle.life <= 0 ||
          particle.x < -40 ||
          particle.x > w + 40 ||
          particle.y > h + 60
        ) {
          this.particles.splice(i, 1);
          continue;
        }

        const lifeRatio = particle.life / particle.maxLife;
        let alpha = lifeRatio < 0.35 ? lifeRatio / 0.35 : 1;
        if (particle.twinkle) {
          alpha *= 0.55 + 0.45 * Math.sin(particle.life * 0.75 + particle.seed * 10);
        }
        alpha *= particle.alpha ?? 1;
        alpha = clamp(alpha, 0, 1);

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = particle.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(particle.px, particle.py);
        ctx.lineTo(particle.x, particle.y);
        ctx.stroke();

        if (particle.glitter && lifeRatio < 0.72) {
          ctx.globalAlpha = alpha * 0.82;
          ctx.fillStyle = '#fff7e6';
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * 0.62, 0, TAU);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    drawStatic() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      const base = [
        { x: 0.74, y: 0.3, r: 0.145, pIdx: 0, type: 'peony', relativeY: false },
        { x: 0.25, y: 0.23, r: 0.082, pIdx: 1, type: 'ring', relativeY: false },
        { x: 0.86, y: 0.54, r: 0.06, pIdx: 2, type: 'peony', relativeY: false },
      ];
      const bursts = [...base, ...this.staticBursts];
      const referenceHeight = Math.min(this.h, 950);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      bursts.forEach((burst) => {
        const cx = burst.x * this.w;
        const cy = burst.y * (burst.relativeY ? this.h : referenceHeight);
        const radius = burst.r * Math.min(this.w, 1480);
        const palette = this.palettes[burst.pIdx % this.palettes.length];
        const ring = burst.type === 'ring';
        const count = ring ? 66 : 54;

        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.55);
        glow.addColorStop(0, `rgba(${this.hexToRgb(palette[0])},0.18)`);
        glow.addColorStop(0.45, `rgba(${this.hexToRgb(palette[1])},0.07)`);
        glow.addColorStop(1, `rgba(${this.hexToRgb(palette[1])},0)`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.55, 0, TAU);
        ctx.fill();

        for (let i = 0; i < count; i += 1) {
          const angle = ring
            ? (i / count) * TAU + Math.sin(i * 1.7) * 0.035
            : i * 2.399963 + Math.sin(i * 2.1 + burst.pIdx) * 0.05;
          const variation = 0.58 + 0.42 * (0.5 + 0.5 * Math.sin(i * 3.17 + burst.pIdx));
          const length = radius * (ring ? 1 : variation);
          const inner = radius * (ring ? 0.86 : 0.63);
          ctx.strokeStyle = palette[i % palette.length];
          ctx.globalAlpha = 0.55 + 0.35 * Math.abs(Math.sin(i * 1.31 + burst.pIdx));
          ctx.lineWidth = 1.25 + (i % 3) * 0.35;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
          ctx.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
          ctx.stroke();
        }

        for (let i = 0; i < 20; i += 1) {
          const angle = (i / 20) * TAU + 0.1;
          const distance = radius * (0.1 + 0.08 * (i % 3));
          ctx.globalAlpha = 0.8;
          ctx.fillStyle = palette[i % 2];
          ctx.beginPath();
          ctx.arc(cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance, 1.5, 0, TAU);
          ctx.fill();
        }
      });

      ctx.restore();
    }
  }

  /* ───────────── Shared audio + fireworks instances ───────────── */

  let audio = null;
  let fireworks = null;

  const hero = $('#countdown');
  const canvas = $('#fireworksCanvas');

  if (hero && canvas) {
    fireworks = new Fireworks(canvas, hero, {
      reduced: prefersReduced,
      onBurst: (xRatio) => {
        if (audio && audio.on) audio.firework(0.78 + (xRatio || 0) * 0.22);
      },
      onLaunch: (paletteIndex, scale) => {
        if (audio && audio.on) audio.fireworkLaunch(Math.min(1, 0.62 + (scale || 1) * 0.18));
      },
    });
  }

  /* ───────────── Header · scroll state & active nav ───────────── */

  const header = $('#siteHeader');
  const navLinks = $$('.main-nav a');
  const sectionIds = ['countdown', 'fortune', 'wishes'];
  const navSections = sectionIds
    .map((id) => ({ id, el: document.getElementById(id), link: $(`[data-nav="${id}"]`) }))
    .filter((item) => item.el);

  let headerScrolled = false;
  let navFrame = 0;

  function updateHeaderState() {
    if (!header) return;
    const scrolled = window.scrollY > 26;
    if (scrolled !== headerScrolled) {
      headerScrolled = scrolled;
      header.classList.toggle('is-scrolled', scrolled);
    }

    const probe = window.innerHeight * 0.38;
    let activeId = null;
    let lastPassedId = null;
    navSections.forEach(({ id, el }) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= probe) lastPassedId = id;
      if (rect.top <= probe && rect.bottom > probe) activeId = id;
    });
    if (!activeId) activeId = lastPassedId || navSections[0]?.id || null;
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.nav === activeId);
    });
  }

  function onScroll() {
    if (navFrame) return;
    navFrame = window.requestAnimationFrame(() => {
      navFrame = 0;
      updateHeaderState();
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateHeaderState();

  /* ───────────── Countdown ───────────── */

  if (Date.now() >= TARGET) root.classList.remove('countdown-mode');

  const stageEls = {
    stage: $('#countdownStage'),
    canvas: $('#starTrailsCanvas'),
    caption: $('.countdown-stage__caption'),
    captionCn: $('#stageCaptionCn'),
    captionEn: $('#stageCaptionEn'),
    dots: $$('#stageDots i'),
    days: $('#stageDays'),
    hours: $('#stageHours'),
    minutes: $('#stageMinutes'),
    seconds: $('#stageSeconds'),
    timer: $('#stageCountdown'),
    final: $('#finalCountdown'),
    finalNumber: $('#finalCountdownNumber'),
  };
  const stageSoundBtn = $('#stageSoundBtn');
  const stageSoundText = $('#stageSoundText');
  const STAGE_CAPTIONS = [
    ['烟花向星辰，所愿皆成真。', 'Let every wish rise with the fireworks.'],
    ['走过遥远的路，我们又在今夜相逢。', "What a long way we've come — to meet again tonight."],
    ['所有等待，都将在钟声里有了回音。', 'Every wait will find its answer in the midnight bells.'],
    ['愿新岁胜旧岁，所求皆如愿。', 'May the new year outshine the old, and every wish come true.'],
  ];
  let stageCaptionIndex = 0;
  let stageCaptionTimer = 0;
  let stageCaptionSwapTimer = 0;
  let stageFinalLast = '';
  let starTrails = null;

  // Star-trail time-lapse background: long-exposure arcs turning around a night-sky pole.
  class StarTrails {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.host = canvas.parentElement;
      this.w = 0;
      this.h = 0;
      this.dpr = 1;
      this.stars = [];
      this.pole = { x: 0, y: 0 };
      this.active = true;
      this.lowMotion = prefersReduced;
      this.raf = 0;
      this.last = performance.now();
      this.tick = this.tick.bind(this);
      this.resize = this.resize.bind(this);
      this.resize();
      if ('ResizeObserver' in window) {
        this.observer = new ResizeObserver(this.resize);
        this.observer.observe(this.host);
      } else {
        window.addEventListener('resize', this.resize);
        this.resizeFallback = true;
      }
      if (this.lowMotion) this.drawStatic();
      else this.raf = window.requestAnimationFrame(this.tick);
    }

    resize() {
      if (!this.host) return;
      const rect = this.host.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      this.w = rect.width;
      this.h = rect.height;
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.buildStars();
      if (this.lowMotion) this.drawStatic();
      else this.ctx.clearRect(0, 0, this.w, this.h);
    }

    buildStars() {
      let seed = 20270101;
      const rng = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      const narrow = this.w < 700;
      const count = clamp(Math.round((this.w * this.h) / 12000), narrow ? 52 : 82, 138);
      this.pole = { x: this.w * (narrow ? 0.8 : 0.76), y: this.h * (narrow ? 0.27 : 0.31) };
      const span = Math.hypot(
        Math.max(this.pole.x, this.w - this.pole.x),
        Math.max(this.pole.y, this.h - this.pole.y)
      );
      const colors = [
        ['244, 232, 210', 0.34],
        ['232, 189, 115', 0.23],
        ['173, 207, 198', 0.24],
        ['255, 244, 224', 0.19],
      ];
      this.stars = Array.from({ length: count }, () => {
        let pick = rng();
        let color = colors[0][0];
        for (const [value, weight] of colors) {
          if (pick < weight) {
            color = value;
            break;
          }
          pick -= weight;
        }
        return {
          angle: rng() * TAU,
          radius: (0.08 + Math.pow(rng(), 0.72) * 0.86) * span * 0.92,
          speed: 0.032 + rng() * 0.036,
          trail: 0.18 + rng() * 0.48,
          width: 0.62 + rng() * 1.25,
          alpha: 0.19 + rng() * 0.48,
          color,
        };
      });
    }

    drawArc(star) {
      const ctx = this.ctx;
      const segments = 7;
      for (let s = 0; s < segments; s += 1) {
        const from = star.angle - star.trail * (1 - s / segments);
        const to = star.angle - star.trail * (1 - (s + 1) / segments);
        const progress = (s + 1) / segments;
        ctx.globalAlpha = star.alpha * Math.pow(progress, 1.7);
        ctx.strokeStyle = `rgb(${star.color})`;
        ctx.lineWidth = star.width * (0.55 + 0.45 * progress);
        ctx.beginPath();
        ctx.arc(this.pole.x, this.pole.y, star.radius, from, to);
        ctx.stroke();
      }
      const hx = this.pole.x + Math.cos(star.angle) * star.radius;
      const hy = this.pole.y + Math.sin(star.angle) * star.radius;
      ctx.globalAlpha = Math.min(1, star.alpha * 1.7);
      ctx.fillStyle = 'rgb(255, 247, 228)';
      ctx.beginPath();
      ctx.arc(hx, hy, Math.max(0.65, star.width * 0.72), 0, TAU);
      ctx.fill();
    }

    drawStatic() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      this.stars.forEach((star) => this.drawArc(star));
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    tick(now) {
      if (!this.active) return;
      const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      if (!this.w || !this.h) {
        this.raf = window.requestAnimationFrame(this.tick);
        return;
      }
      if (!document.hidden) {
        this.ctx.clearRect(0, 0, this.w, this.h);
        this.ctx.save();
        this.ctx.globalCompositeOperation = 'lighter';
        this.stars.forEach((star) => {
          star.angle = (star.angle + star.speed * dt) % (TAU * 4);
          this.drawArc(star);
        });
        this.ctx.restore();
        this.ctx.globalAlpha = 1;
      }
      this.raf = window.requestAnimationFrame(this.tick);
    }

    setLowMotion(value) {
      this.lowMotion = Boolean(value);
      if (this.lowMotion) {
        if (this.raf) window.cancelAnimationFrame(this.raf);
        this.raf = 0;
        this.drawStatic();
      } else if (this.active) {
        this.last = performance.now();
        this.raf = window.requestAnimationFrame(this.tick);
      }
    }

    stop() {
      this.active = false;
      if (this.raf) window.cancelAnimationFrame(this.raf);
      if (this.observer) this.observer.disconnect();
      if (this.resizeFallback) window.removeEventListener('resize', this.resize);
    }
  }

  function setStageDots(index) {
    stageEls.dots.forEach((dot, dotIndex) => dot.classList.toggle('is-active', dotIndex === index));
  }

  function rotateStageCaption(nextIndex) {
    if (!stageEls.caption || !stageEls.captionCn || !stageEls.captionEn) return;
    stageEls.caption.classList.add('is-changing');
    window.clearTimeout(stageCaptionSwapTimer);
    stageCaptionSwapTimer = window.setTimeout(
      () => {
        stageCaptionIndex = (nextIndex + STAGE_CAPTIONS.length) % STAGE_CAPTIONS.length;
        const [cn, en] = STAGE_CAPTIONS[stageCaptionIndex];
        stageEls.captionCn.textContent = cn;
        stageEls.captionEn.textContent = en;
        setStageDots(stageCaptionIndex);
        stageEls.caption.classList.remove('is-changing');
      },
      prefersReduced ? 0 : 300
    );
  }

  function startStageRotation() {
    window.clearInterval(stageCaptionTimer);
    stageCaptionTimer = window.setInterval(() => {
      if (!root.classList.contains('countdown-mode') || document.hidden) return;
      if (stageEls.final && !stageEls.final.hidden) return;
      rotateStageCaption(stageCaptionIndex + 1);
    }, 5400);
  }

  function hideFinalCountdown() {
    if (stageEls.final) stageEls.final.hidden = true;
    stageFinalLast = '';
    if (stageEls.finalNumber) stageEls.finalNumber.classList.remove('is-beat');
  }

  function updateStageCountdown(remaining) {
    const totalSeconds = Math.max(0, Math.ceil(remaining / 1000));
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    setText(stageEls.days, 'stageDays', pad(days));
    setText(stageEls.hours, 'stageHours', pad(hours));
    setText(stageEls.minutes, 'stageMinutes', pad(minutes));
    setText(stageEls.seconds, 'stageSeconds', pad(seconds));
    if (stageEls.timer) {
      stageEls.timer.setAttribute(
        'aria-label',
        `距离 2027 年元旦还有 ${days} 天 ${hours} 小时 ${minutes} 分 ${seconds} 秒`
      );
    }

    if (remaining > 0 && remaining <= 10000) {
      if (stageEls.final) stageEls.final.hidden = false;
      const number = String(Math.max(1, Math.ceil(remaining / 1000)));
      if (number !== stageFinalLast) {
        stageFinalLast = number;
        if (stageEls.finalNumber) {
          stageEls.finalNumber.textContent = number;
          stageEls.finalNumber.classList.remove('is-beat');
          void stageEls.finalNumber.offsetWidth;
          stageEls.finalNumber.classList.add('is-beat');
        }
        if (audio && audio.on && root.classList.contains('countdown-mode')) {
          audio.countdownTick(Number(number));
        }
      }
    } else if (stageEls.final && !stageEls.final.hidden) {
      hideFinalCountdown();
    }
  }

  function stopCountdownStage() {
    window.clearInterval(stageCaptionTimer);
    window.clearTimeout(stageCaptionSwapTimer);
    hideFinalCountdown();
    if (starTrails) {
      starTrails.stop();
      starTrails = null;
    }
  }

  if (stageEls.canvas && root.classList.contains('countdown-mode')) {
    starTrails = new StarTrails(stageEls.canvas);
    startStageRotation();
  }

  const countdown = {
    bar: $('#countdownBar'),
    kicker: $('#countdownKicker'),
    label: $('#countdownLabel'),
    sub: $('#countdownSub'),
    clock: $('#countdownClock'),
    days: $('#cdDays'),
    hours: $('#cdHours'),
    minutes: $('#cdMinutes'),
    seconds: $('#cdSeconds'),
    lastText: {},
    phase: null,
  };

  function setText(el, key, value) {
    if (!el) return;
    if (countdown.lastText[key] === value) return;
    countdown.lastText[key] = value;
    el.textContent = value;
  }

  function updateCountdown() {
    const now = Date.now();
    let phase = 'before';
    let label = '距离 2027 年元旦还有';
    let kicker = '跨年倒计时';
    let sub = '2027.01.01 00:00 · 北京时间';
    let values = [0, 0, 0, 0];
    let a11y = '';

    if (now < TARGET) {
      const totalSeconds = Math.ceil((TARGET - now) / 1000);
      values = [
        Math.floor(totalSeconds / 86400),
        Math.floor((totalSeconds % 86400) / 3600),
        Math.floor((totalSeconds % 3600) / 60),
        totalSeconds % 60,
      ];
      a11y = `距离 2027 年元旦还有 ${values[0]} 天 ${values[1]} 小时 ${values[2]} 分 ${values[3]} 秒`;
    } else if (now < YEAR_END) {
      phase = 'during';
      const totalSeconds = Math.floor((now - TARGET) / 1000);
      values = [
        Math.floor(totalSeconds / 86400),
        Math.floor((totalSeconds % 86400) / 3600),
        Math.floor((totalSeconds % 3600) / 60),
        totalSeconds % 60,
      ];
      label = '2027 已开启 · 新岁快乐';
      kicker = 'HAPPY NEW YEAR';
      sub = '2027.01.01 · 欢庆进行时';
      a11y = `2027 年已开启 ${values[0]} 天 ${values[1]} 小时 ${values[2]} 分 ${values[3]} 秒`;
    } else {
      phase = 'after';
      label = '2027 · 新岁快乐';
      kicker = 'HAPPY NEW YEAR';
      sub = '新岁序开 · 共赴新程';
      a11y = '2027 新年快乐，新岁序开，共赴新程';
    }

    setText(countdown.kicker, 'kicker', kicker);
    setText(countdown.label, 'label', label);
    setText(countdown.sub, 'sub', sub);
    setText(countdown.days, 'days', pad(values[0]));
    setText(countdown.hours, 'hours', pad(values[1]));
    setText(countdown.minutes, 'minutes', pad(values[2]));
    setText(countdown.seconds, 'seconds', pad(values[3]));

    if (countdown.lastText.a11y !== a11y) {
      countdown.lastText.a11y = a11y;
      if (countdown.clock) countdown.clock.setAttribute('aria-label', a11y);
    }

    if (countdown.clock) {
      countdown.clock.classList.toggle('has-wide-days', values[0] > 99);
    }

    if (countdown.bar) {
      countdown.bar.classList.toggle('is-newyear', phase !== 'before');
    }

    if (root.classList.contains('countdown-mode')) {
      updateStageCountdown(now < TARGET ? TARGET - now : 0);
    }

    const previous = countdown.phase;
    countdown.phase = phase;

    if (previous === 'before' && phase === 'during') {
      handleMidnightArrival();
    }
  }

  updateCountdown();
  window.setInterval(updateCountdown, 250);

  /* ───────────── Hero interactions ───────────── */

  const fireworksBtn = $('#fireworksBtn');
  const fireworksBtnText = $('#fireworksBtnText');
  let fireworksLabelTimer = 0;

  function markFireworksButton() {
    if (!fireworksBtnText) return;
    fireworksBtnText.textContent = '新岁焰火已点亮';
    window.clearTimeout(fireworksLabelTimer);
    fireworksLabelTimer = window.setTimeout(() => {
      fireworksBtnText.textContent = '点燃新岁烟花';
    }, 2200);
  }

  if (fireworksBtn && fireworks) {
    fireworksBtn.addEventListener('click', () => {
      fireworks.grandFinale();
      markFireworksButton();
      if (audio && audio.on) audio.fanfare();
    });
  }

  let voiceFinaleTimer = 0;
  const footerFireworksBtn = $('#footerFireworksBtn');
  if (footerFireworksBtn && fireworks) {
    footerFireworksBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
      const delay = prefersReduced ? 50 : 720;
      window.setTimeout(() => {
        fireworks.grandFinale();
        markFireworksButton();
        if (audio && audio.on) audio.fanfare();
        window.clearTimeout(voiceFinaleTimer);
        voiceFinaleTimer = window.setTimeout(
          () => {
            playVoiceGreeting(false);
          },
          prefersReduced ? 1400 : 3300
        );
      }, delay);
    });
  }

  if (hero && fireworks) {
    hero.addEventListener('click', (event) => {
      if (event.target.closest('a, button, input, textarea, select, label')) return;
      const rect = hero.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      fireworks.launchAt(x, y);
    });

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    hero.addEventListener(
      'pointermove',
      (event) => {
        if (!finePointer.matches) return;
        const rect = hero.getBoundingClientRect();
        hero.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        hero.style.setProperty('--my', `${event.clientY - rect.top}px`);
      },
      { passive: true }
    );
  }

  /* ───────────── Sound toggle ───────────── */

  const soundToggle = $('#soundToggle');
  const soundText = $('#soundText');

  function syncSoundButton(isOn) {
    if (!soundToggle) return;
    soundToggle.classList.toggle('is-on', isOn);
    soundToggle.setAttribute('aria-pressed', String(isOn));
    soundToggle.setAttribute('aria-label', isOn ? '关闭新岁音乐与音效' : '开启新岁音乐与音效');
    if (soundText) soundText.textContent = isOn ? '关闭音乐' : '开启音乐';
    if (stageSoundBtn) {
      stageSoundBtn.classList.toggle('is-on', isOn);
      stageSoundBtn.setAttribute('aria-pressed', String(isOn));
      stageSoundBtn.setAttribute('aria-label', isOn ? '关闭声音' : '开启声音，静候零点钟声');
    }
    if (stageSoundText) {
      stageSoundText.textContent = isOn ? '声音已开启 · 零点钟声将如约响起' : '开启声音，静候零点钟声';
    }
  }

  if (soundToggle) {
    const candidate = new NewYearAudio();
    if (!candidate.supported) {
      soundToggle.classList.add('is-unavailable');
      soundToggle.disabled = true;
      if (stageSoundBtn) {
        stageSoundBtn.disabled = true;
        if (stageSoundText) stageSoundText.textContent = '当前浏览器不支持声音';
      }
    } else {
      audio = candidate;
      soundToggle.addEventListener('click', async () => {
        if (soundToggle.dataset.busy === '1') return;
        soundToggle.dataset.busy = '1';
        if (audio.on) {
          audio.disable();
          syncSoundButton(false);
        } else {
          const ok = await audio.enable();
          syncSoundButton(ok);
          if (ok) {
            showToast(
              root.classList.contains('countdown-mode')
                ? '声音已开启，零点的钟声与新年祝福会如约响起。'
                : '新岁音乐已开启，愿欢快的旋律与烟花陪你跨年。',
              3000
            );
          } else {
            showToast('浏览器暂时无法播放声音，请再试一次。', 2800);
          }
        }
        delete soundToggle.dataset.busy;
      });
      document.addEventListener('visibilitychange', () => {
        if (!audio) return;
        if (document.hidden) {
          audio.stopMusic();
        } else if (audio.on) {
          audio.startMusic();
        }
      });
      if (stageSoundBtn) {
        stageSoundBtn.addEventListener('click', () => {
          if (!soundToggle.disabled) soundToggle.click();
        });
      }
    }
  }

  /* ───────────── Emotional voice greeting ───────────── */

  const voiceGreetingBtn = $('#voiceGreetingBtn');
  const voiceGreetingAudio = $('#voiceGreetingAudio');
  const voiceGreetingAnnounce = $('#voiceGreetingAnnounce');

  function setVoicePlaying(isPlaying) {
    if (!voiceGreetingBtn) return;
    voiceGreetingBtn.classList.toggle('is-playing', isPlaying);
    voiceGreetingBtn.setAttribute(
      'aria-label',
      isPlaying
        ? '正在播放来自春晚的语音祝福：新春快乐，点击可重新播放'
        : '播放来自春晚的语音祝福：新春快乐'
    );
  }

  function playVoiceGreeting(showError = true) {
    if (!voiceGreetingAudio || !voiceGreetingBtn) return;
    try {
      voiceGreetingAudio.pause();
    } catch (error) {
      /* noop */
    }
    try {
      voiceGreetingAudio.currentTime = 0;
    } catch (error) {
      /* noop */
    }
    setVoicePlaying(true);
    if (voiceGreetingAnnounce) voiceGreetingAnnounce.textContent = '正在播放来自春晚的语音祝福：新春快乐。';

    const clipLength =
      Number.isFinite(voiceGreetingAudio.duration) && voiceGreetingAudio.duration > 0
        ? voiceGreetingAudio.duration
        : 1.8;
    if (audio && audio.on) audio.duckMusic(clipLength + 0.25, 0.24);

    let playResult;
    try {
      playResult = voiceGreetingAudio.play();
    } catch (error) {
      playResult = Promise.reject(error);
    }
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(() => {
        setVoicePlaying(false);
        if (voiceGreetingAnnounce) voiceGreetingAnnounce.textContent = '';
        if (showError) showToast('浏览器暂时无法播放语音祝福，请再点一次试试。', 3200);
      });
    }
  }

  if (voiceGreetingBtn && voiceGreetingAudio) {
    voiceGreetingBtn.addEventListener('click', () => {
      window.clearTimeout(voiceFinaleTimer);
      playVoiceGreeting(true);
    });
    voiceGreetingAudio.addEventListener('ended', () => {
      setVoicePlaying(false);
      if (voiceGreetingAnnounce) voiceGreetingAnnounce.textContent = '语音祝福播放完毕。';
    });
    voiceGreetingAudio.addEventListener('error', () => {
      setVoicePlaying(false);
      if (voiceGreetingAnnounce) voiceGreetingAnnounce.textContent = '';
      showToast('语音祝福加载失败，请刷新页面后再试。', 3200);
    });
  }

  /* ───────────── Midnight arrival · bells, greeting & unlock ───────────── */

  const midnightAudio = $('#midnightAudio');
  const midnightWelcome = $('#midnightWelcome');
  const midnightListenBtn = $('#midnightListenBtn');
  const midnightListenText = $('#midnightListenText');
  const midnightEnterBtn = $('#midnightEnterBtn');
  const midnightStatus = $('#midnightStatus');
  const MIDNIGHT_IDLE_LABEL = '再听一次钟声与祝福';
  const MIDNIGHT_BLOCKED_LABEL = '点击敲响零点钟声';
  let midnightHideTimer = 0;
  let midnightArrived = false;
  let midnightCloseTimer = 0;

  function setMidnightListenBusy(busy) {
    if (!midnightListenBtn) return;
    midnightListenBtn.disabled = busy;
    midnightListenBtn.classList.toggle('is-ringing', busy);
    if (busy) midnightListenBtn.setAttribute('aria-busy', 'true');
    else midnightListenBtn.removeAttribute('aria-busy');
  }

  function setMidnightListenLabel(text) {
    if (midnightListenText) midnightListenText.textContent = text;
  }

  function scheduleMidnightAutoClose(delay = 7000) {
    window.clearTimeout(midnightHideTimer);
    if (!midnightWelcome || midnightWelcome.hidden) return;
    midnightHideTimer = window.setTimeout(() => closeMidnightWelcome(), delay);
  }

  function openMidnightWelcome() {
    if (!midnightWelcome) return;
    window.clearTimeout(midnightHideTimer);
    window.clearTimeout(midnightCloseTimer);
    midnightWelcome.hidden = false;
    void midnightWelcome.offsetWidth;
    midnightWelcome.classList.add('is-open');
    document.body.classList.add('has-midnight-welcome');
    setMidnightListenLabel(MIDNIGHT_IDLE_LABEL);
    setMidnightListenBusy(false);
    if (midnightStatus) midnightStatus.textContent = '';
    window.setTimeout(() => {
      if (!midnightWelcome.classList.contains('is-open')) return;
      try {
        (midnightEnterBtn || midnightListenBtn)?.focus({ preventScroll: true });
      } catch (error) {
        /* noop */
      }
    }, 120);
  }

  function closeMidnightWelcome() {
    if (!midnightWelcome || midnightWelcome.hidden) return;
    window.clearTimeout(midnightHideTimer);
    midnightWelcome.classList.remove('is-open');
    midnightWelcome.classList.remove('is-ringing');
    document.body.classList.remove('has-midnight-welcome');
    window.clearTimeout(midnightCloseTimer);
    midnightCloseTimer = window.setTimeout(
      () => {
        if (!midnightWelcome.classList.contains('is-open')) midnightWelcome.hidden = true;
      },
      prefersReduced ? 0 : 360
    );
    const target = $('#fireworksBtn') || $('#main');
    if (target) {
      try {
        target.focus({ preventScroll: true });
      } catch (error) {
        /* noop */
      }
    }
  }

  async function playMidnightSequence({ auto = false } = {}) {
    if (!midnightAudio) return false;
    window.clearTimeout(midnightHideTimer);
    try {
      midnightAudio.pause();
    } catch (error) {
      /* noop */
    }
    try {
      midnightAudio.currentTime = 0;
    } catch (error) {
      /* noop */
    }
    const clipLength =
      Number.isFinite(midnightAudio.duration) && midnightAudio.duration > 0 ? midnightAudio.duration : 8.55;
    if (audio && audio.on) audio.duckMusic(clipLength + 0.5, 0.16);
    if (midnightWelcome) midnightWelcome.classList.add('is-ringing');
    setMidnightListenBusy(true);
    if (document.activeElement === midnightListenBtn && midnightEnterBtn) {
      try {
        midnightEnterBtn.focus({ preventScroll: true });
      } catch (focusError) {
        /* noop */
      }
    }
    setMidnightListenLabel('钟声正在响起…');
    if (midnightStatus) midnightStatus.textContent = '正在敲响新岁钟声，送上新年祝福…';

    let playResult;
    try {
      playResult = midnightAudio.play();
    } catch (error) {
      playResult = Promise.reject(error);
    }
    try {
      await playResult;
    } catch (error) {
      if (midnightWelcome) midnightWelcome.classList.remove('is-ringing');
      setMidnightListenBusy(false);
      setMidnightListenLabel(MIDNIGHT_BLOCKED_LABEL);
      if (midnightStatus) midnightStatus.textContent = '浏览器拦截了自动播放，点击按钮即可听见零点钟声与新年祝福。';
      window.clearTimeout(midnightHideTimer);
      if (midnightListenBtn) {
        try {
          midnightListenBtn.focus({ preventScroll: true });
        } catch (focusError) {
          /* noop */
        }
      }
      return false;
    }
    if (midnightStatus) midnightStatus.textContent = '钟声已响，愿新岁平安喜乐，万事顺遂。';
    if (auto) scheduleMidnightAutoClose(Math.max(4500, Math.round(clipLength * 1000) + 1800));
    return true;
  }

  if (midnightAudio) {
    midnightAudio.addEventListener('ended', () => {
      if (midnightWelcome) midnightWelcome.classList.remove('is-ringing');
      setMidnightListenBusy(false);
      setMidnightListenLabel(MIDNIGHT_IDLE_LABEL);
      if (midnightStatus) midnightStatus.textContent = '钟声与祝福播放完毕。新年快乐！';
    });
    midnightAudio.addEventListener('error', () => {
      if (midnightWelcome) midnightWelcome.classList.remove('is-ringing');
      setMidnightListenBusy(false);
      setMidnightListenLabel('重新播放钟声与祝福');
      if (midnightStatus) midnightStatus.textContent = '钟声与祝福加载失败，请检查网络或刷新页面后再试。';
      window.clearTimeout(midnightHideTimer);
    });
  }

  if (midnightListenBtn) {
    midnightListenBtn.addEventListener('click', () => {
      playMidnightSequence();
    });
  }
  if (midnightEnterBtn) {
    midnightEnterBtn.addEventListener('click', closeMidnightWelcome);
  }
  if (midnightWelcome) {
    midnightWelcome.addEventListener('click', (event) => {
      if (event.target.closest('[data-midnight-close]')) closeMidnightWelcome();
    });
    midnightWelcome.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMidnightWelcome();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusables = $$('button:not([disabled])', midnightWelcome).filter(
        (button) => button.offsetParent !== null
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  function handleMidnightArrival() {
    if (midnightArrived || !root.classList.contains('countdown-mode')) return;
    midnightArrived = true;
    stopCountdownStage();
    root.classList.remove('countdown-mode');
    root.classList.add('celebrating');
    window.scrollTo(0, 0);
    if (fireworks) {
      fireworks.visible = true;
      fireworks.last = performance.now();
      fireworks.resize();
    }
    openMidnightWelcome();
    window.setTimeout(() => {
      if (fireworks) fireworks.grandFinale();
      if (audio && audio.on) audio.fanfare();
    }, 320);
    window.setTimeout(() => {
      playMidnightSequence({ auto: true });
    }, 560);
  }

  /* ───────────── Fortune card ───────────── */

  const FORTUNES = [
    {
      rank: '上上签',
      title: '云程发轫',
      poem: ['云程发轫风正举', '万里可期日日新'],
      note: '旧页轻轻合上，新的路已在脚下。大胆迈出第一步，好消息会在途中与你相逢。',
      colorName: '朱砂红',
      color: '#c94a37',
      keyword: '启程',
    },
    {
      rank: '上上签',
      title: '向阳而生',
      poem: ['心有暖阳春不老', '一路生花步步新'],
      note: '不必追赶别人的时区。朝着有光的方向生长，属于你的花期正在路上。',
      colorName: '鎏金',
      color: '#d4a24d',
      keyword: '生长',
    },
    {
      rank: '上签',
      title: '顺遂无虞',
      poem: ['轻舟已过万重山', '前路漫漫亦灿灿'],
      note: '那些曾让你皱眉的事，终会化作轻描淡写。新一年，愿你松弛且坚定。',
      colorName: '青瓷绿',
      color: '#6f9f90',
      keyword: '从容',
    },
    {
      rank: '上签',
      title: '久久为功',
      poem: ['涓滴不息成江海', '日拱一卒万里行'],
      note: '别小看每一天的一点点坚持。时间会把你的认真，悄悄酿成惊喜。',
      colorName: '松烟墨',
      color: '#4a5553',
      keyword: '坚持',
    },
    {
      rank: '上签',
      title: '乘风破浪',
      poem: ['长风破浪会有时', '直挂云帆济沧海'],
      note: '机会偏爱有准备的人。把勇气装进行囊，2027，去奔赴更辽阔的海。',
      colorName: '海天蓝',
      color: '#547a95',
      keyword: '勇气',
    },
    {
      rank: '上签',
      title: '渐入佳境',
      poem: ['山重水复疑无路', '柳暗花明又一村'],
      note: '此刻的停顿不是终点，而是转弯。再向前一步，风景会慢慢明朗。',
      colorName: '杏子黄',
      color: '#d7a25c',
      keyword: '转折',
    },
    {
      rank: '上上签',
      title: '万物可期',
      poem: ['春有百花秋有月', '夏有凉风冬有雪'],
      note: '把平凡的日子过得有滋有味，就是了不起的本事。愿你的 2027，四季皆可爱。',
      colorName: '柿橘',
      color: '#d57143',
      keyword: '热爱',
    },
    {
      rank: '上签',
      title: '心有繁花',
      poem: ['心有繁花似锦时', '眼有星辰大海阔'],
      note: '先好好爱自己，再去拥抱世界。你本就闪闪发光，不必借谁的光。',
      colorName: '玫瑰绛',
      color: '#a44b5c',
      keyword: '自洽',
    },
  ];

  const fortuneCard = $('#fortuneCard');
  const fortuneBtn = $('#fortuneBtn');
  const fortuneBtnText = $('#fortuneBtnText');
  const fortuneAnnounce = $('#fortuneAnnounce');
  const fortuneFrontPrompt = $('#fortuneFrontPrompt');
  const fortuneEls = {
    no: $('#fNo'),
    rank: $('#fRank'),
    title: $('#fTitle'),
    poem: $('#fPoem'),
    note: $('#fNote'),
    swatch: $('#fSwatch'),
    color: $('#fColor'),
    keyword: $('#fKeyword'),
  };

  let currentFortune = 0;
  let lastDrawnFortune = -1;
  let pendingFortune = -1;
  let fortuneBusy = false;
  let fortunePhase = 'idle';

  const FORTUNE_PROMPTS = {
    idle: '请轻触卡面 · 抽取签文',
    drawing: '正在洗牌 · 好运即将揭晓',
    drawn: '已抽中 · 点击翻开签面',
    revealing: '正在翻开签面…',
    revealed: '请轻触卡面 · 再抽一支',
  };

  function renderFortune(index) {
    const fortune = FORTUNES[index];
    if (!fortune) return;
    if (fortuneEls.no) fortuneEls.no.textContent = `NO. ${pad(index + 1)}`;
    if (fortuneEls.rank) fortuneEls.rank.textContent = fortune.rank;
    if (fortuneEls.title) fortuneEls.title.textContent = fortune.title;
    if (fortuneEls.poem) fortuneEls.poem.textContent = fortune.poem.join('\n');
    if (fortuneEls.note) fortuneEls.note.textContent = fortune.note;
    if (fortuneEls.swatch) fortuneEls.swatch.style.setProperty('--swatch', fortune.color);
    if (fortuneEls.color) fortuneEls.color.textContent = fortune.colorName;
    if (fortuneEls.keyword) fortuneEls.keyword.textContent = fortune.keyword;
  }

  function setFortuneBusy(busy) {
    fortuneBusy = busy;
    if (fortuneBtn) {
      fortuneBtn.classList.toggle('is-busy', busy);
      if (busy) fortuneBtn.setAttribute('aria-disabled', 'true');
      else fortuneBtn.removeAttribute('aria-disabled');
    }
    if (fortuneCard) {
      fortuneCard.classList.toggle('is-busy', busy);
      fortuneCard.setAttribute('aria-busy', busy ? 'true' : 'false');
    }
  }

  function setFortunePrompt(text) {
    if (fortuneFrontPrompt) fortuneFrontPrompt.textContent = text;
  }

  function updateFortuneControls(phase) {
    fortunePhase = phase;
    let buttonLabel = '抽取我的新年签';
    let cardLabel = '抽取新年签';
    if (phase === 'drawing') {
      buttonLabel = '正在抽签…';
      cardLabel = '正在抽取新年签';
    } else if (phase === 'drawn') {
      buttonLabel = '翻开签面';
      cardLabel = '翻开刚抽到的新年签';
    } else if (phase === 'revealing') {
      buttonLabel = '正在翻开…';
      cardLabel = '正在翻开新年签';
    } else if (phase === 'revealed') {
      buttonLabel = '再抽一支新年签';
      cardLabel = '再抽一支新年签';
    }
    if (fortuneBtnText) fortuneBtnText.textContent = buttonLabel;
    if (fortuneBtn) fortuneBtn.setAttribute('aria-label', buttonLabel);
    if (fortuneCard) {
      fortuneCard.setAttribute('aria-label', cardLabel);
      fortuneCard.classList.toggle('is-awaiting-reveal', phase === 'drawn');
    }
    setFortunePrompt(FORTUNE_PROMPTS[phase] || '');
  }

  function chooseNextFortune() {
    if (FORTUNES.length <= 1) return 0;
    let index = lastDrawnFortune;
    while (index === lastDrawnFortune) {
      index = Math.floor(Math.random() * FORTUNES.length);
    }
    return index;
  }

  function finishFortuneDraw() {
    if (!fortuneCard) return;
    fortuneCard.classList.remove('is-shuffling');
    setFortuneBusy(false);
    updateFortuneControls('drawn');
    if (fortuneAnnounce) {
      fortuneAnnounce.textContent =
        '新年签已经抽好，签面先不翻开。点击“翻开签面”，看看 2027 为你准备了哪一句祝福。';
    }
  }

  function beginFortuneDraw() {
    if (!fortuneCard || fortuneBusy) return;
    setFortuneBusy(true);
    pendingFortune = chooseNextFortune();
    lastDrawnFortune = pendingFortune;
    const wasFlipped = fortuneCard.classList.contains('is-flipped');
    updateFortuneControls('drawing');

    const shuffle = () => {
      if (!fortuneCard) return;
      fortuneCard.classList.add('is-shuffling');
      window.setTimeout(finishFortuneDraw, prefersReduced ? 0 : 560);
    };

    if (wasFlipped) {
      fortuneCard.classList.remove('is-flipped');
      fortuneCard.classList.add('is-returning');
      window.setTimeout(
        () => {
          if (!fortuneCard) return;
          fortuneCard.classList.remove('is-returning');
          shuffle();
        },
        prefersReduced ? 0 : 430
      );
    } else {
      shuffle();
    }
  }

  function revealFortune() {
    if (!fortuneCard || fortuneBusy || fortunePhase !== 'drawn' || pendingFortune < 0) return;
    setFortuneBusy(true);
    const index = pendingFortune;
    updateFortuneControls('revealing');
    fortuneCard.classList.remove('is-awaiting-reveal');
    renderFortune(index);
    currentFortune = index;
    fortuneCard.classList.add('is-flipped');

    window.setTimeout(
      () => {
        if (!fortuneCard) return;
        pendingFortune = -1;
        setFortuneBusy(false);
        updateFortuneControls('revealed');
        const fortune = FORTUNES[index];
        if (fortuneAnnounce && fortune) {
          fortuneAnnounce.textContent = `你的 2027 新年签：${fortune.rank}，${fortune.title}。${fortune.poem.join('，')}。${fortune.note} 幸运色${fortune.colorName}，关键词${fortune.keyword}。`;
        }
        if (audio && audio.on) audio.successChime();
      },
      prefersReduced ? 0 : 880
    );
  }

  function handleFortuneAction() {
    if (fortunePhase === 'drawn') revealFortune();
    else if (fortunePhase === 'idle' || fortunePhase === 'revealed') beginFortuneDraw();
  }

  if (fortuneCard) {
    renderFortune(0);
    fortuneCard.classList.remove('is-flipped', 'is-shuffling', 'is-returning');
    updateFortuneControls('idle');
    fortuneCard.addEventListener('click', handleFortuneAction);
    if (fortuneBtn) fortuneBtn.addEventListener('click', handleFortuneAction);
  }

  /* ───────────── Random New Year blessing ───────────── */

  const BLESSINGS = [
    '愿你眼里有光，心中有暖，所行皆坦途，所愿皆成真。',
    '愿新岁的每一天，都有小小的期待，也有稳稳的幸福。',
    '愿你此去，一路有繁花相送，回首有温暖可依。',
    '愿你的努力都有回响，你的等待都不被辜负。',
    '愿你在 2027，有梦可追，有光可循，有人可念。',
    '愿日子清透，世事温柔，三餐四季，皆是欢喜。',
    '愿你心怀热爱，奔赴山海，所到之处，皆是花开。',
    '愿你平安喜乐，万事顺遂，岁岁常欢愉，年年皆胜意。',
    '愿你在新的一年里，向阳而生，逐光而行，所得皆所期。',
    '愿好运常伴左右，惊喜不期而遇，温柔如约而至。',
    '愿你历遍山河，仍觉人间值得；愿你眼里有星辰，心中有繁花。',
    '愿新岁胜旧年，愿将来胜过往；愿你岁岁平安，常乐常安。',
    '愿你的 2027，晨有清逸，暮有悠闲，梦有所归，心有所安。',
    '愿所有美好如期而至，愿所有幸运不期而遇。',
    '愿你三冬暖，愿你春不寒，愿你天黑有灯，下雨有伞。',
    '愿你眼里长着太阳，笑里全是坦荡，余生尽是温柔。',
    '愿你能做自己的太阳，无需借谁的光，温暖而明亮。',
    '愿你在平凡的日子里，也能把生活过得闪闪发光。',
    '愿你所有的坚持，都能换来繁花似锦；所有的奔赴，都有意义。',
    '愿健康常伴左右，家人闲坐，灯火可亲，日日皆是好时节。',
    '愿新岁有新的故事，旧梦有新的回响，每一天都值得期待。',
    '愿你带着热爱出发，带着收获回家，一路有风，也有光。',
    '愿你的每一份认真都不被辜负，每一个心愿都悄悄开花。',
    '愿新一年，吃得香、睡得好，烦恼绕道走，好运来报到。',
    '愿你在 2027，如愿以偿，闪闪发光，平安喜乐，万事顺遂。',
    '愿你不慌不忙，内有山海，眼有星辰，日子自在又明亮。',
  ];

  const blessingEl = $('#blessing');
  const blessingText = $('#blessingText');
  const blessingBtn = $('#blessingBtn');
  let currentBlessing = -1;
  let blessingAnimTimer = 0;

  function pickBlessingIndex() {
    if (BLESSINGS.length < 2) return 0;
    let index = currentBlessing;
    while (index === currentBlessing) {
      index = Math.floor(Math.random() * BLESSINGS.length);
    }
    return index;
  }

  function setBlessing(index, animate = true) {
    if (!blessingText) return;
    blessingText.textContent = BLESSINGS[index] || BLESSINGS[0];
    if (animate && !prefersReduced && typeof blessingText.animate === 'function') {
      blessingText.animate(
        [
          { opacity: 0.15, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
    }
  }

  function nextBlessing() {
    if (!blessingEl || !blessingBtn) return;
    currentBlessing = pickBlessingIndex();
    setBlessing(currentBlessing, true);

    if (!prefersReduced) {
      blessingEl.classList.remove('is-refreshing');
      void blessingEl.offsetWidth;
      blessingEl.classList.add('is-refreshing');
      window.clearTimeout(blessingAnimTimer);
      blessingAnimTimer = window.setTimeout(() => {
        blessingEl.classList.remove('is-refreshing');
      }, 900);
    }

    if (audio && audio.on) {
      audio.chime(880, 0, 0.04);
      audio.chime(1174.66, 0.09, 0.035);
    }
  }

  if (blessingText) {
    currentBlessing = Math.floor(Math.random() * BLESSINGS.length);
    setBlessing(currentBlessing, false);
    if (blessingBtn) blessingBtn.addEventListener('click', nextBlessing);
  }

  /* ───────────── Shared wish wall ───────────── */

  const WISH_STORAGE_KEY = 'newyear2027.wishes.v1';
  const WISH_TOKEN_KEY = 'newyear2027.wishTokens.v1';
  const WISH_API_URL = '/api/wishes';
  const WISH_REQUEST_TIMEOUT = 4000;
  const WISH_POLL_INTERVAL = 7000;
  const MAX_USER_WISHES = 24;
  const MAX_SHARED_WISHES = 300;
  const WISH_LIMIT = 60;
  const WISH_THEMES = ['cream', 'red', 'gold'];
  const SEED_WISHES = [
    {
      id: 'seed-1',
      name: '一位追光的人',
      text: '愿新的一年，家人平安喜乐，日子温柔闪光。',
      date: '示例心愿',
      seed: true,
      theme: 'cream',
    },
    {
      id: 'seed-2',
      name: '远方的旅人',
      text: '把想去的地方，一个个变成走过的路。',
      date: '示例心愿',
      seed: true,
      theme: 'red',
    },
    {
      id: 'seed-3',
      name: '正在出发的小林',
      text: '少一点内耗，多一点行动。2027，去成为更好的自己。',
      date: '示例心愿',
      seed: true,
      theme: 'gold',
    },
    {
      id: 'seed-4',
      name: '匿名的朋友',
      text: '愿所有努力都有回响，所有等待都不被辜负。',
      date: '示例心愿',
      seed: true,
      theme: 'cream',
    },
  ];

  const wishForm = $('#wishForm');
  const wishName = $('#wishName');
  const wishText = $('#wishText');
  const wishCount = $('#wishCount');
  const wishError = $('#wishError');
  const wishField = wishText ? wishText.closest('.field') : null;
  const wishSubmit = $('#wishSubmit');
  const wishWall = $('#wishWall');
  const wishCountBadge = $('#wishCountBadge');
  const wishPrivacyText = $('#wishPrivacyText');
  const wishWallMode = $('#wishWallMode');

  let userWishes = loadStoredWishes();
  let wishTokens = loadWishTokens();
  let sharedWishes = [];
  let wallMode = 'loading';
  let wishFetchBusy = false;
  let wishSubmitBusy = false;
  let wishPollTimer = 0;

  function makeWishId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `wish-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function normalizeWishText(value) {
    if (typeof value !== 'string') return '';
    return value
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeWishName(value) {
    return normalizeWishText(value).slice(0, 12) || '匿名旅人';
  }

  function hashString(value) {
    let hash = 0;
    const source = String(value);
    for (let i = 0; i < source.length; i += 1) {
      hash = (hash * 31 + source.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  function normalizeStoredWish(item) {
    if (!item || typeof item !== 'object') return null;
    if (typeof item.id !== 'string' || !item.id) return null;
    if (typeof item.text !== 'string') return null;
    const text = normalizeWishText(item.text);
    if (!text) return null;
    return {
      id: item.id,
      name: normalizeWishName(item.name),
      text: text.slice(0, WISH_LIMIT),
      date: typeof item.date === 'string' && item.date ? item.date.slice(0, 12) : formatWishDate(new Date()),
      seed: false,
      theme: WISH_THEMES.includes(item.theme) ? item.theme : 'cream',
    };
  }

  function normalizeSharedWish(item) {
    if (!item || typeof item !== 'object') return null;
    if (typeof item.id !== 'string' || !item.id || typeof item.text !== 'string') return null;
    const text = normalizeWishText(item.text);
    if (!text) return null;
    return {
      id: item.id,
      name: normalizeWishName(item.name),
      text: text.slice(0, WISH_LIMIT),
      date: typeof item.date === 'string' && item.date ? item.date.slice(0, 12) : formatWishDate(new Date()),
      seed: false,
      theme: WISH_THEMES[hashString(item.id) % WISH_THEMES.length],
    };
  }

  function loadStoredWishes() {
    const raw = storage.get(WISH_STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const seen = new Set();
      const output = [];
      parsed.forEach((item) => {
        const normalized = normalizeStoredWish(item);
        if (!normalized || seen.has(normalized.id)) return;
        seen.add(normalized.id);
        output.push(normalized);
      });
      return output.slice(0, MAX_USER_WISHES);
    } catch (error) {
      return [];
    }
  }

  function saveLocalWishes() {
    return storage.set(WISH_STORAGE_KEY, JSON.stringify(userWishes));
  }

  function loadWishTokens() {
    const raw = storage.get(WISH_TOKEN_KEY);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      const clean = {};
      Object.keys(parsed).forEach((key) => {
        if (typeof parsed[key] === 'string' && parsed[key]) clean[key] = parsed[key];
      });
      return clean;
    } catch (error) {
      return {};
    }
  }

  function saveWishTokens() {
    return storage.set(WISH_TOKEN_KEY, JSON.stringify(wishTokens));
  }

  function pruneWishTokens() {
    const ids = new Set(sharedWishes.map((wish) => wish.id));
    let changed = false;
    Object.keys(wishTokens).forEach((id) => {
      if (!ids.has(id)) {
        delete wishTokens[id];
        changed = true;
      }
    });
    if (changed) saveWishTokens();
  }

  function formatWishDate(date) {
    return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
  }

  function tiltForWish(id) {
    const tilts = [-1.4, 1.1, -0.6, 1.5, 0.8, -1.1, 1.3, -0.8];
    return tilts[hashString(id) % tilts.length];
  }

  function sharedSignature() {
    return JSON.stringify(sharedWishes.map((wish) => [wish.id, wish.name, wish.text, wish.date]));
  }

  async function requestWishApi(suffix = '', options = {}, timeout = WISH_REQUEST_TIMEOUT) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeout);
    try {
      return await fetch(`${WISH_API_URL}${suffix}`, {
        ...options,
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json', ...(options.headers || {}) },
      });
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function fetchSharedWishes() {
    if (wishFetchBusy) return false;
    wishFetchBusy = true;
    try {
      const response = await requestWishApi();
      if (!response.ok) return false;
      const data = await response.json();
      if (!data || !Array.isArray(data.wishes)) return false;
      sharedWishes = data.wishes.map(normalizeSharedWish).filter(Boolean).slice(0, MAX_SHARED_WISHES);
      pruneWishTokens();
      return true;
    } catch (error) {
      return false;
    } finally {
      wishFetchBusy = false;
    }
  }

  async function refreshSharedWishes(renderOnChange = true) {
    if (wallMode !== 'shared' || wishFetchBusy) return false;
    const before = sharedSignature();
    const ok = await fetchSharedWishes();
    if (!ok) return false;
    if (renderOnChange && sharedSignature() !== before) renderWishWall();
    return true;
  }

  function startWishPolling() {
    window.clearInterval(wishPollTimer);
    wishPollTimer = window.setInterval(() => {
      if (document.hidden || wallMode !== 'shared' || wishFetchBusy || wishSubmitBusy) return;
      refreshSharedWishes(true);
    }, WISH_POLL_INTERVAL);
  }

  function setWishControlsLoading(isLoading) {
    if (wishForm) wishForm.setAttribute('aria-busy', isLoading ? 'true' : 'false');
    if (wishSubmit) wishSubmit.disabled = isLoading;
  }

  function setWishSubmitting(isSubmitting) {
    wishSubmitBusy = isSubmitting;
    if (!wishSubmit) return;
    wishSubmit.disabled = isSubmitting || wallMode === 'loading';
    if (isSubmitting) wishSubmit.setAttribute('aria-busy', 'true');
    else wishSubmit.removeAttribute('aria-busy');
  }

  function updateWallModeUi() {
    if (wishWallMode) {
      wishWallMode.classList.toggle('is-local', wallMode === 'local');
      if (wallMode === 'shared') {
        wishWallMode.textContent = '共享心愿墙已连接 · 这里能看到所有人写下的心愿';
      } else if (wallMode === 'local') {
        wishWallMode.textContent =
          '本地演示模式 · 目前只能看到本机心愿；启动共享服务并刷新页面后，所有人都会看到彼此的心愿';
      } else {
        wishWallMode.textContent = '正在打开心愿墙…';
      }
    }
    if (wishPrivacyText) {
      if (wallMode === 'shared') {
        wishPrivacyText.textContent = '心愿会公开展示给所有来访者，请勿填写真实姓名、联系方式等隐私信息。';
      } else if (wallMode === 'local') {
        wishPrivacyText.textContent = storage.available
          ? '当前为本地演示模式：心愿只保存在本机，不会公开展示。'
          : '当前浏览器无法保存本地心愿，刷新后会消失；启动共享服务后可公开发布。';
      } else {
        wishPrivacyText.textContent = '正在连接心愿墙…';
      }
    }
  }

  function buildWishCard(wish, index, isNew = false) {
    const card = document.createElement('article');
    const theme = WISH_THEMES.includes(wish.theme)
      ? wish.theme
      : WISH_THEMES[hashString(wish.id) % WISH_THEMES.length];
    card.className = `wish-card wish-card--${theme}`;
    card.setAttribute('role', 'listitem');
    card.dataset.id = wish.id;
    card.style.setProperty('--tilt', `${tiltForWish(wish.id)}deg`);

    const top = document.createElement('div');
    top.className = 'wish-card__top';

    const tag = document.createElement('span');
    tag.className = 'wish-card__tag';
    tag.textContent = 'TO · 2027';
    if (wish.seed) {
      const example = document.createElement('small');
      example.textContent = '示例';
      tag.append(' ', example);
    }
    top.appendChild(tag);

    const canDelete = wallMode === 'shared' ? Boolean(wishTokens[wish.id]) : !wish.seed;
    if (canDelete) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'wish-card__delete';
      remove.dataset.deleteWish = wish.id;
      remove.title = '删除这条心愿';
      remove.setAttribute(
        'aria-label',
        `删除心愿：${wish.text.length > 16 ? `${wish.text.slice(0, 16)}…` : wish.text}`
      );
      remove.appendChild(createSvgIcon('icon-close'));
      top.appendChild(remove);
    } else {
      const stamp = document.createElement('span');
      stamp.className = 'wish-card__stamp';
      stamp.setAttribute('aria-hidden', 'true');
      stamp.textContent = index % 2 === 0 ? '愿' : '喜';
      top.appendChild(stamp);
    }

    const text = document.createElement('p');
    text.className = 'wish-card__text';
    text.textContent = wish.text;

    const footer = document.createElement('div');
    footer.className = 'wish-card__footer';
    const author = document.createElement('span');
    author.className = 'wish-card__author';
    author.textContent = wish.name;
    const date = document.createElement('span');
    date.className = 'wish-card__date';
    date.textContent = wish.date;
    footer.append(author, date);

    card.append(top, text, footer);
    if (isNew) card.classList.add('is-new');
    return card;
  }

  function renderWishWall(newId = null) {
    if (!wishWall) return;
    const allWishes =
      wallMode === 'shared' ? sharedWishes : wallMode === 'local' ? [...userWishes, ...SEED_WISHES] : [];
    const fragment = document.createDocumentFragment();
    if (wallMode !== 'loading' && allWishes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'wish-empty';
      empty.setAttribute('role', 'listitem');
      const title = document.createElement('strong');
      title.textContent = '心愿墙还空着';
      const copy = document.createElement('span');
      copy.textContent = '写下第一句想对未来说的话吧，让后来的人也能看见你的心愿。';
      empty.append(title, copy);
      fragment.appendChild(empty);
    } else {
      allWishes.forEach((wish, index) => {
        fragment.appendChild(buildWishCard(wish, index, wish.id === newId));
      });
    }
    wishWall.replaceChildren(fragment);
    wishWall.classList.toggle('is-empty', wallMode !== 'loading' && allWishes.length === 0);
    if (wishCountBadge) {
      wishCountBadge.textContent = wallMode === 'loading' ? '正在连接…' : `${allWishes.length} 个心愿在发光`;
    }
  }

  function updateWishCounter() {
    if (!wishText || !wishCount) return;
    wishCount.textContent = `${wishText.value.length} / ${WISH_LIMIT}`;
  }

  function setWishError(message) {
    if (wishError) wishError.textContent = message || '';
    if (wishField) wishField.classList.toggle('is-invalid', Boolean(message));
    if (wishText) wishText.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function burstSparkles(x, y) {
    if (prefersReduced) return;
    const burst = document.createElement('div');
    burst.className = 'spark-burst';
    burst.style.left = `${x}px`;
    burst.style.top = `${y}px`;
    const count = 12;
    for (let i = 0; i < count; i += 1) {
      const spark = document.createElement('i');
      const angle = (i / count) * TAU + Math.random() * 0.35;
      const distance = 46 + Math.random() * 58;
      spark.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      spark.style.setProperty('--dy', `${Math.sin(angle) * distance - 18}px`);
      spark.style.animationDelay = `${Math.random() * 70}ms`;
      burst.appendChild(spark);
    }
    document.body.appendChild(burst);
    window.setTimeout(() => burst.remove(), 1050);
  }

  updateWishCounter();

  if (wishText) {
    wishText.addEventListener('input', () => {
      updateWishCounter();
      if (wishError && wishError.textContent && wishText.value.trim()) setWishError('');
    });
  }

  if (wishForm && wishText) {
    wishForm.addEventListener('submit', (event) => {
      event.preventDefault();
      submitWish();
    });
  }

  async function submitWish() {
    if (!wishForm || !wishText || wishSubmitBusy) return;
    if (wallMode === 'loading') {
      showToast('心愿墙正在连接，请稍候再试。', 2200);
      return;
    }

    const text = normalizeWishText(wishText.value);
    if (!text) {
      setWishError('先写下一句心愿，再把它挂上墙吧。');
      wishText.focus();
      return;
    }
    if (text.length > WISH_LIMIT) {
      setWishError(`心愿最多 ${WISH_LIMIT} 个字，再精简一点点吧。`);
      wishText.focus();
      return;
    }
    setWishError('');

    const name = normalizeWishName(wishName ? wishName.value : '');
    setWishSubmitting(true);

    let postedWish = null;
    let savedLocally = true;

    if (wallMode === 'shared') {
      try {
        const response = await requestWishApi(
          '',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, text }),
          },
          6000
        );
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          setWishError((data && data.error) || '心愿暂时没有挂上，请稍后再试。');
          setWishSubmitting(false);
          wishText.focus();
          return;
        }
        postedWish = normalizeSharedWish(data && data.wish);
        if (!postedWish) throw new Error('Invalid wish response');
        if (data.deleteToken) {
          wishTokens[postedWish.id] = data.deleteToken;
          saveWishTokens();
        }
        sharedWishes = [postedWish, ...sharedWishes.filter((wish) => wish.id !== postedWish.id)];
      } catch (error) {
        setWishError('网络开小差了，心愿暂时没有挂上，请稍后再试。');
        setWishSubmitting(false);
        wishText.focus();
        return;
      }
    } else {
      postedWish = {
        id: makeWishId(),
        name,
        text,
        date: formatWishDate(new Date()),
        seed: false,
        theme: WISH_THEMES[userWishes.length % WISH_THEMES.length],
      };
      userWishes.unshift(postedWish);
      if (userWishes.length > MAX_USER_WISHES) userWishes.length = MAX_USER_WISHES;
      savedLocally = saveLocalWishes();
      if (!savedLocally && wishPrivacyText) {
        wishPrivacyText.textContent = '当前浏览器无法保存本地心愿，刷新后会消失；启动共享服务后可公开发布。';
      }
    }

    wishForm.reset();
    updateWishCounter();
    setWishSubmitting(false);
    renderWishWall(postedWish.id);

    showToast(
      wallMode === 'shared'
        ? '心愿已发布到共享心愿墙，所有人都能看到它了。'
        : savedLocally
          ? '心愿已挂上本地心愿墙，愿它在 2027 开花结果。'
          : '心愿已挂上墙；但当前浏览器无法保存，刷新后会消失。',
      wallMode === 'shared' ? 3400 : savedLocally ? 3200 : 4600
    );
    if (audio && audio.on) audio.successChime();

    if (wishSubmit) {
      const rect = wishSubmit.getBoundingClientRect();
      burstSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }

    const newCard = wishWall ? wishWall.querySelector('.wish-card.is-new') : null;
    if (newCard) {
      window.requestAnimationFrame(() => {
        const rect = newCard.getBoundingClientRect();
        if (rect.top < 72 || rect.bottom > window.innerHeight - 24) {
          newCard.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
        }
      });
    }
  }

  async function removeWish(id, button) {
    if (wallMode === 'shared') {
      const token = wishTokens[id];
      if (!token || !button || button.dataset.busy === '1') return;
      button.dataset.busy = '1';
      try {
        const response = await requestWishApi(`/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        const data = await response.json().catch(() => null);
        if (!response.ok && response.status !== 404) {
          showToast((data && data.error) || '暂时无法删除这张心愿，请稍后再试。', 3000);
          delete button.dataset.busy;
          return;
        }
        sharedWishes = sharedWishes.filter((wish) => wish.id !== id);
        delete wishTokens[id];
        saveWishTokens();
        renderWishWall();
        showToast(response.ok ? '已从共享心愿墙取下这条心愿。' : '这条心愿已经不在墙上了。', 2400);
      } catch (error) {
        delete button.dataset.busy;
        showToast('网络开小差了，心愿暂时没有取下，请稍后再试。', 3000);
      }
      return;
    }

    userWishes = userWishes.filter((wish) => wish.id !== id);
    saveLocalWishes();
    renderWishWall();
    showToast('已从本地心愿墙取下这条心愿。', 2200);
  }

  if (wishWall) {
    wishWall.addEventListener('click', (event) => {
      const button = event.target.closest('[data-delete-wish]');
      if (!button) return;
      removeWish(button.dataset.deleteWish, button);
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key === WISH_STORAGE_KEY || event.key === null) {
      userWishes = loadStoredWishes();
      if (wallMode === 'local') renderWishWall();
    }
    if (event.key === WISH_TOKEN_KEY || event.key === null) {
      wishTokens = loadWishTokens();
      if (wallMode === 'shared') renderWishWall();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && wallMode === 'shared' && !wishFetchBusy) {
      refreshSharedWishes(true);
    }
  });
  window.addEventListener('online', () => {
    if (wallMode === 'shared') refreshSharedWishes(true);
  });

  async function initWishWall() {
    wallMode = 'loading';
    setWishControlsLoading(true);
    updateWallModeUi();
    renderWishWall();

    // GitHub Pages / file:// are static-only hosts: skip the shared API so visitors
    // go straight to the clearly labelled local demo wall without a failed request.
    const staticOnlyHost = location.protocol === 'file:' || /\.github\.io$/i.test(location.hostname);
    const sharedOk = staticOnlyHost ? false : await fetchSharedWishes();
    wallMode = sharedOk ? 'shared' : 'local';
    setWishControlsLoading(false);
    updateWallModeUi();
    renderWishWall();

    if (sharedOk) {
      startWishPolling();
    }
  }

  initWishWall();

  /* ───────────── Reveal on scroll ───────────── */

  const revealEls = $$('[data-reveal]');
  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -7% 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ───────────── Preference changes ───────────── */

  const handleMotionChange = (event) => {
    prefersReduced = event.matches;
    if (fireworks) fireworks.setReducedMotion(prefersReduced);
    if (starTrails) starTrails.setLowMotion(prefersReduced);
    if (prefersReduced) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  };

  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', handleMotionChange);
  } else if (typeof motionQuery.addListener === 'function') {
    motionQuery.addListener(handleMotionChange);
  }
})();
