/* ===========================================================
   全民制作人：两年半模拟器 3D — Web Audio 合成音效 & 8-bit BGM 引擎
   100% Procedural Original Synth (zero external audio files,
   zero copyrighted melody transcription)
   =========================================================== */
window.CXK_AUDIO = (function () {
  let ctx = null;
  let bgmGain = null;
  let enabled = true;

  // BGM state
  // track: 'groove' (原创8-bit街球律动) | 'stage' (原创8-bit热血舞台) | 'off'
  let bgmTrack = 'groove';
  let bgmPlaying = false;
  let bgmDucked = false;
  let bgmTimer = null;
  let bgmStep = 0;
  let nextStepTime = 0;

  // Note frequency helper (MIDI note number -> Hz)
  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  // Two original 64-step (4-bar x 16th-note) chiptune tracks
  const TRACKS = {
    groove: {
      name: '街球',
      bpm: 114,
      // Bouncy A-minor pentatonic streetball-idol original hook (0 = rest)
      lead: [
        69, 0, 72, 0, 74, 0, 72, 69,  0, 67, 69, 0, 72, 0, 0, 0,
        74, 0, 76, 0, 79, 0, 76, 74,  0, 72, 74, 0, 69, 0, 0, 0,
        76, 0, 79, 0, 81, 0, 79, 76,  74, 0, 72, 0, 74, 0, 76, 0,
        72, 0, 69, 0, 67, 0, 69, 0,   72, 74, 72, 0, 69, 0, 0, 0
      ],
      // Deep triangle funk/bounce bassline (Am - F - G - Em/Am)
      bass: [
        45, 0, 0, 45, 0, 0, 48, 0,  45, 0, 0, 45, 52, 0, 0, 0,
        41, 0, 0, 41, 0, 0, 45, 0,  41, 0, 41, 0, 48, 0, 0, 0,
        43, 0, 0, 43, 0, 0, 47, 0,  43, 0, 0, 43, 50, 0, 0, 0,
        40, 0, 0, 40, 43, 0, 47, 0, 45, 0, 48, 0, 52, 0, 45, 0
      ],
      // Retro arcade fast chord arps (one chord per bar of 16 steps)
      chords: [
        [57, 60, 64, 67], // Am7
        [53, 57, 60, 64], // Fmaj7
        [55, 59, 62, 67], // G
        [52, 55, 59, 64]  // Em7
      ],
      kick:  [1,0,0,0, 0,0,1,0, 1,0,0,1, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      hat:   [1,0,1,1, 1,0,1,0, 1,1,1,0, 1,0,1,1]
    },
    stage: {
      name: '舞台',
      bpm: 126,
      // Upbeat C-major neon concert chiptune original melody
      lead: [
        72, 0, 76, 79, 0, 76, 72, 0,  74, 0, 79, 76, 0, 74, 72, 0,
        79, 0, 83, 81, 0, 79, 76, 0,  77, 0, 76, 74, 0, 72, 0, 0,
        81, 0, 84, 81, 0, 79, 76, 0,  79, 0, 81, 79, 0, 74, 0, 0,
        76, 77, 79, 0, 84, 0, 83, 79, 76, 0, 74, 0, 72, 0, 0, 0
      ],
      bass: [
        48, 0, 48, 0, 52, 0, 55, 0,  48, 0, 48, 0, 55, 0, 52, 0,
        43, 0, 43, 0, 47, 0, 50, 0,  43, 0, 43, 0, 50, 0, 47, 0,
        45, 0, 45, 0, 48, 0, 52, 0,  45, 0, 45, 0, 52, 0, 48, 0,
        41, 0, 45, 0, 48, 0, 43, 0,  43, 0, 47, 0, 48, 0, 0, 0
      ],
      chords: [
        [60, 64, 67, 72], // C
        [55, 59, 62, 67], // G
        [57, 60, 64, 69], // Am
        [53, 57, 60, 65]  // F
      ],
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,0],
      hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1]
    }
  };

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      bgmGain = ctx.createGain();
      bgmGain.gain.setValueAtTime(bgmDucked ? 0.0 : 0.42, ctx.currentTime);
      bgmGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function updateBgmGain() {
    if (!ctx || !bgmGain) return;
    const target = (!enabled || bgmTrack === 'off' || bgmDucked) ? 0.0 : 0.42;
    bgmGain.gain.setTargetAtTime(target, ctx.currentTime, 0.05);
  }

  function toneAt(c, dest, freq, t0, dur, type, vol, slideTo = null, lowpass = null) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    if (lowpass) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(lowpass, t0);
      osc.connect(f);
      f.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseAt(c, dest, t0, dur, vol, cutoff) {
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(cutoff, t0);
    filt.Q.setValueAtTime(1.4, t0);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(dest);
    src.start(t0);
  }

  function scheduleBgmStep(stepIdx, t0, stepDur, tr) {
    if (!ctx || !bgmGain || !enabled || bgmTrack === 'off' || bgmDucked) return;

    const leadNote = tr.lead[stepIdx];
    if (leadNote > 0) {
      // Classic NES square lead softened slightly by lowpass so it's warm & catchy
      toneAt(ctx, bgmGain, midi(leadNote), t0, stepDur * 1.45, 'square', 0.14, null, 2400);
    }

    const bassNote = tr.bass[stepIdx];
    if (bassNote > 0) {
      // Fat 8-bit triangle bass
      toneAt(ctx, bgmGain, midi(bassNote), t0, stepDur * 1.9, 'triangle', 0.34, null, null);
    }

    // Sparkling 16th-note chord arpeggio on alternating steps
    const bar = Math.floor(stepIdx / 16) % tr.chords.length;
    const arpNote = tr.chords[bar][stepIdx % 4];
    if (stepIdx % 2 === 0 || tr.bpm > 120) {
      toneAt(ctx, bgmGain, midi(arpNote), t0, stepDur * 0.85, 'square', 0.048, null, 1900);
    }

    // Retro 8-bit percussion
    const patIdx = stepIdx % 16;
    if (tr.kick[patIdx]) {
      toneAt(ctx, bgmGain, 155, t0, 0.12, 'sine', 0.42, 42, null);
    }
    if (tr.snare[patIdx]) {
      noiseAt(ctx, bgmGain, t0, 0.095, 0.17, 2100);
      toneAt(ctx, bgmGain, 210, t0, 0.06, 'triangle', 0.12, 115, null);
    }
    if (tr.hat[patIdx]) {
      noiseAt(ctx, bgmGain, t0, 0.032, patIdx % 2 === 0 ? 0.065 : 0.04, 7200);
    }
  }

  function bgmTick() {
    if (!bgmPlaying || !enabled || bgmTrack === 'off') return;
    const c = ensureCtx();
    if (!c || c.state !== 'running') return;
    const tr = TRACKS[bgmTrack] || TRACKS.groove;
    const stepDur = 60 / tr.bpm / 4; // 16th note
    if (nextStepTime < c.currentTime - 0.15) {
      nextStepTime = c.currentTime + 0.02;
    }
    while (nextStepTime < c.currentTime + 0.14) {
      scheduleBgmStep(bgmStep % 64, nextStepTime, stepDur, tr);
      nextStepTime += stepDur;
      bgmStep = (bgmStep + 1) % 64;
    }
  }

  function startBgm(trackOverride) {
    if (trackOverride) bgmTrack = trackOverride;
    if (bgmTrack === 'off' || !enabled) {
      updateBgmGain();
      return;
    }
    const c = ensureCtx();
    if (!c) return;
    if (!bgmPlaying) {
      bgmPlaying = true;
      bgmStep = 0;
      nextStepTime = c.currentTime + 0.04;
      clearInterval(bgmTimer);
      bgmTimer = setInterval(bgmTick, 25);
    }
    updateBgmGain();
  }

  function stopBgm() {
    bgmPlaying = false;
    clearInterval(bgmTimer);
    bgmTimer = null;
    updateBgmGain();
  }

  /* ---------- Existing SFX helpers ---------- */
  function tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    toneAt(c, c.destination, freq, c.currentTime + delay, dur, type, vol, slideTo, null);
  }

  function noiseBurst(dur, vol = 0.08, cutoff = 1800, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    noiseAt(c, c.destination, c.currentTime + delay, dur, vol, cutoff);
  }

  return {
    setEnabled(flag) {
      enabled = !!flag;
      updateBgmGain();
      if (enabled && bgmTrack !== 'off' && !bgmDucked) startBgm();
    },
    isEnabled() { return enabled; },
    getCurrentTime() {
      const c = ensureCtx();
      return c ? c.currentTime : performance.now() / 1000;
    },
    unlock() {
      const c = ensureCtx();
      if (c && bgmTrack !== 'off' && !bgmPlaying) startBgm();
    },

    // BGM API
    startBgm,
    stopBgm,
    setBgmTrack(track) {
      bgmTrack = track;
      bgmStep = 0;
      if (track === 'off') {
        stopBgm();
      } else {
        startBgm(track);
      }
      return bgmTrack;
    },
    cycleBgm() {
      const order = ['groove', 'stage', 'off'];
      const next = order[(order.indexOf(bgmTrack) + 1) % order.length];
      return this.setBgmTrack(next);
    },
    getBgmTrack() { return bgmTrack; },
    isBgmPlaying() { return bgmPlaying && !bgmDucked && enabled && bgmTrack !== 'off'; },
    getBgmLabel() {
      if (bgmTrack === 'groove') return '街球 8bit';
      if (bgmTrack === 'stage') return '舞台 8bit';
      return 'BGM 关';
    },
    setBgmDucked(flag) {
      bgmDucked = !!flag;
      updateBgmGain();
    },

    click() { tone(520, 0.07, 'triangle', 0.1, 680); },

    action(id) {
      if (id === 'vocal') {
        tone(392, 0.14, 'triangle', 0.12, 440, 0);
        tone(523.25, 0.18, 'sine', 0.13, 587, 0.09);
        tone(659.25, 0.25, 'triangle', 0.11, null, 0.19);
      } else if (id === 'dance') {
        tone(110, 0.14, 'sine', 0.2, 52, 0);
        noiseBurst(0.08, 0.06, 2600, 0.08);
        tone(165, 0.12, 'sawtooth', 0.07, 110, 0.14);
        noiseBurst(0.06, 0.05, 4200, 0.2);
      } else if (id === 'rap') {
        noiseBurst(0.04, 0.08, 5200, 0);
        tone(220, 0.09, 'square', 0.06, 330, 0.05);
        noiseBurst(0.05, 0.07, 3600, 0.11);
        tone(293.66, 0.14, 'square', 0.055, 220, 0.16);
      } else if (id === 'basketball') {
        tone(145, 0.12, 'sine', 0.22, 62, 0);
        tone(150, 0.12, 'sine', 0.2, 64, 0.16);
        tone(880, 0.09, 'triangle', 0.06, 1200, 0.3);
      } else if (id === 'eat') {
        tone(440, 0.09, 'sine', 0.1, 554, 0);
        tone(554, 0.09, 'sine', 0.1, 659, 0.08);
        tone(659, 0.2, 'triangle', 0.12, 880, 0.16);
      } else if (id === 'viral') {
        tone(523, 0.08, 'square', 0.06, 784, 0);
        tone(784, 0.12, 'square', 0.06, 1046, 0.08);
        tone(1046, 0.18, 'triangle', 0.1, null, 0.17);
      } else {
        tone(493.88, 0.12, 'triangle', 0.1, 587.33, 0);
        tone(659.25, 0.18, 'sine', 0.1, null, 0.09);
      }
    },

    crit() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.055));
    },
    coin() {
      tone(987.77, 0.08, 'sine', 0.1, null, 0);
      tone(1318.51, 0.2, 'triangle', 0.12, null, 0.07);
    },
    error() { tone(210, 0.14, 'sawtooth', 0.08, 150, 0); },
    dribble() { tone(135, 0.09, 'sine', 0.2, 56, 0); },
    swish() {
      noiseBurst(0.18, 0.11, 2400, 0);
      tone(660, 0.12, 'triangle', 0.1, 990, 0.02);
      tone(990, 0.18, 'sine', 0.11, 1320, 0.09);
    },
    rimClank() {
      tone(290, 0.14, 'square', 0.1, 165, 0);
      tone(420, 0.1, 'triangle', 0.07, 210, 0.02);
    },
    hitPerfect() { tone(880, 0.1, 'triangle', 0.12, 1174, 0); },
    hitGood() { tone(659.25, 0.09, 'sine', 0.09, 784, 0); },
    miss() { tone(175, 0.13, 'sawtooth', 0.07, 110, 0); },
    catchGood() { tone(587.33, 0.08, 'triangle', 0.1, 880, 0); },
    catchBad() { tone(220, 0.16, 'sawtooth', 0.1, 95, 0); },
    countdown(final = false) { tone(final ? 880 : 440, final ? 0.26 : 0.14, 'triangle', 0.13, final ? 1046 : null, 0); },
    beatKick(o = 0) { const c = ensureCtx(); if (c) toneAt(c, c.destination, 140, c.currentTime + o, 0.14, 'sine', 0.22, 42, null); },
    beatSnare() { noiseBurst(0.11, 0.09, 1900, 0); tone(200, 0.07, 'triangle', 0.08, 120, 0); },
    beatHat() { noiseBurst(0.045, 0.045, 6500, 0); },
    beatSynth(freq, dur = 0.16) { tone(freq, dur, 'triangle', 0.065, null, 0); },
    fanfare() {
      [[523.25,0.14,0],[659.25,0.14,0.12],[783.99,0.16,0.24],[1046.5,0.42,0.38]].forEach(([f,d,dl]) => tone(f, d, 'triangle', 0.14, null, dl));
      noiseBurst(0.35, 0.05, 3200, 0.38);
    },
    achievement() {
      tone(587.33, 0.11, 'sine', 0.12, null, 0);
      tone(880, 0.12, 'triangle', 0.12, null, 0.09);
      tone(1174.66, 0.28, 'triangle', 0.13, null, 0.18);
    },
    memeEvent() {
      tone(330, 0.12, 'triangle', 0.12, 660, 0);
      tone(660, 0.12, 'triangle', 0.12, 495, 0.1);
      tone(740, 0.2, 'square', 0.06, 988, 0.2);
    }
  };
})();
