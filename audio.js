/* ===========================================================
   全民制作人：两年半模拟器 3D — 街球电音 & 8-bit 合成音效引擎
   100% Original Procedural Web Audio (zero external files,
   zero copyrighted melody transcription, zero voice cloning)
   =========================================================== */
window.CXK_AUDIO = (function () {
  let ctx = null;
  let masterComp = null;
  let bgmGain = null;
  let enabled = true;

  // BGM state: 'court' (球场电音) | 'groove' (街球8bit) | 'stage' (舞台8bit) | 'off'
  let bgmTrack = 'court';
  let bgmPlaying = false;
  let bgmDucked = false;
  let bgmTimer = null;
  let bgmStep = 0;
  let nextStepTime = 0;

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  const TRACKS = {
    // NEW: 118 BPM punchy idol-pop / streetball-electro style (808 + brass stabs + clap + hi-hat rolls + sneaker squeaks + dribble fills)
    court: {
      name: '球场电音',
      bpm: 118,
      isCourt: true,
      // Original catchy minor-groove hook (NOT derived from any copyrighted song)
      lead: [
        64, 0, 67, 0,  69, 0, 0, 67,  64, 0, 62, 0,  64, 0, 0, 0,
        69, 0, 72, 0,  71, 0, 69, 0,  67, 0, 64, 0,  67, 0, 0, 0,
        64, 0, 67, 0,  71, 0, 74, 0,  72, 0, 69, 0,  67, 0, 64, 0,
        62, 0, 64, 0,  67, 0, 64, 0,  62, 0, 59, 0,  64, 0, 0, 0
      ],
      // Deep 808 sub bass progression (Em - C - D - Bm/Em)
      bass: [
        40, 0, 0, 40,  0, 0, 40, 0,   0, 0, 43, 0,   40, 0, 0, 0,
        36, 0, 0, 36,  0, 0, 36, 0,   0, 0, 40, 0,   36, 0, 0, 0,
        38, 0, 0, 38,  0, 0, 38, 0,   0, 0, 42, 0,   38, 0, 0, 0,
        35, 0, 0, 35,  38, 0, 40, 0,  0, 0, 43, 0,   40, 0, 0, 0
      ],
      // Synth-brass chord stabs (original voicings on hit beats)
      chords: [
        [52, 55, 59, 64], // Em
        [48, 52, 55, 60], // C
        [50, 54, 57, 62], // D
        [47, 50, 54, 59]  // Bm
      ],
      stabSteps: [0, 6, 12],
      kick:  [1,0,0,0, 0,0,1,0, 1,0,0,1, 0,0,0,0],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hat:   [1,0,1,1, 1,0,1,1, 1,0,1,1, 1,1,1,1]
    },
    groove: {
      name: '街球 8bit',
      bpm: 114,
      lead: [
        69, 0, 72, 0, 74, 0, 72, 69,  0, 67, 69, 0, 72, 0, 0, 0,
        74, 0, 76, 0, 79, 0, 76, 74,  0, 72, 74, 0, 69, 0, 0, 0,
        76, 0, 79, 0, 81, 0, 79, 76,  74, 0, 72, 0, 74, 0, 76, 0,
        72, 0, 69, 0, 67, 0, 69, 0,   72, 74, 72, 0, 69, 0, 0, 0
      ],
      bass: [
        45, 0, 0, 45, 0, 0, 48, 0,  45, 0, 0, 45, 52, 0, 0, 0,
        41, 0, 0, 41, 0, 0, 45, 0,  41, 0, 41, 0, 48, 0, 0, 0,
        43, 0, 0, 43, 0, 0, 47, 0,  43, 0, 0, 43, 50, 0, 0, 0,
        40, 0, 0, 40, 43, 0, 47, 0, 45, 0, 48, 0, 52, 0, 45, 0
      ],
      chords: [
        [57, 60, 64, 67],
        [53, 57, 60, 64],
        [55, 59, 62, 67],
        [52, 55, 59, 64]
      ],
      kick:  [1,0,0,0, 0,0,1,0, 1,0,0,1, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      hat:   [1,0,1,1, 1,0,1,0, 1,1,1,0, 1,0,1,1]
    },
    stage: {
      name: '舞台 8bit',
      bpm: 126,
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
        [60, 64, 67, 72],
        [55, 59, 62, 67],
        [57, 60, 64, 69],
        [53, 57, 60, 65]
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
      masterComp = ctx.createDynamicsCompressor();
      masterComp.threshold.setValueAtTime(-16, ctx.currentTime);
      masterComp.ratio.setValueAtTime(6, ctx.currentTime);
      masterComp.connect(ctx.destination);

      bgmGain = ctx.createGain();
      bgmGain.gain.setValueAtTime(bgmDucked ? 0.0 : 0.46, ctx.currentTime);
      bgmGain.connect(masterComp);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function updateBgmGain() {
    if (!ctx || !bgmGain) return;
    const target = (!enabled || bgmTrack === 'off' || bgmDucked) ? 0.0 : 0.46;
    bgmGain.gain.setTargetAtTime(target, ctx.currentTime, 0.05);
  }

  function toneAt(c, dest, freq, t0, dur, type, vol, slideTo = null, lowpass = null) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (lowpass) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(lowpass, t0);
      osc.connect(f); f.connect(gain);
    } else osc.connect(gain);
    gain.connect(dest);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noiseAt(c, dest, t0, dur, vol, cutoff, q = 1.4) {
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(cutoff, t0);
    filt.Q.setValueAtTime(q, t0);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt); filt.connect(gain); gain.connect(dest);
    src.start(t0);
  }

  // === SIGNATURE STREETBALL-ELECTRO SOUND DESIGN HELPERS ===
  function synth808(c, dest, freq, t0, dur, vol = 0.42) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 2.5, t0);
    osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.042);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(dest);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function synthBrassStab(c, dest, notes, t0, dur, vol = 0.052) {
    const filt = c.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(520, t0);
    filt.frequency.exponentialRampToValueAtTime(3400, t0 + 0.03);
    filt.frequency.exponentialRampToValueAtTime(920, t0 + dur);
    filt.Q.setValueAtTime(2.0, t0);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    filt.connect(g); g.connect(dest);
    notes.forEach((n) => {
      const f = midi(n);
      [-5, 5].forEach((cents) => {
        const osc = c.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t0);
        osc.detune.setValueAtTime(cents, t0);
        osc.connect(filt);
        osc.start(t0); osc.stop(t0 + dur + 0.02);
      });
    });
  }

  function clapAt(c, dest, t0, vol = 0.17) {
    noiseAt(c, dest, t0, 0.04, vol * 0.75, 1650, 1.0);
    noiseAt(c, dest, t0 + 0.011, 0.05, vol * 0.85, 1850, 1.0);
    noiseAt(c, dest, t0 + 0.022, 0.13, vol, 1450, 0.9);
  }

  function sneakerSqueak(c, dest, t0, vol = 0.075) {
    const osc = c.createOscillator();
    const filt = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2150, t0);
    osc.frequency.exponentialRampToValueAtTime(3400, t0 + 0.032);
    osc.frequency.exponentialRampToValueAtTime(2480, t0 + 0.09);
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(2800, t0);
    filt.Q.setValueAtTime(5.5, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.095);
    osc.connect(filt); filt.connect(g); g.connect(dest);
    osc.start(t0); osc.stop(t0 + 0.11);
  }

  function djScratch(c, dest, t0, vol = 0.11) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t0);
    osc.frequency.exponentialRampToValueAtTime(840, t0 + 0.055);
    osc.frequency.exponentialRampToValueAtTime(175, t0 + 0.12);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.setValueAtTime(1200, t0); f.Q.setValueAtTime(2.2, t0);
    osc.connect(f); f.connect(g); g.connect(dest);
    osc.start(t0); osc.stop(t0 + 0.14);
    noiseAt(c, dest, t0, 0.09, vol * 0.65, 2400, 1.8);
  }

  function formantBlip(c, dest, t0, vol = 0.09) {
    // Abstract retro synth-vocal-like chirp (NOT a human voice clone)
    const osc = c.createOscillator();
    const f1 = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(290, t0);
    osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.08);
    osc.frequency.exponentialRampToValueAtTime(260, t0 + 0.16);
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(650, t0);
    f1.frequency.exponentialRampToValueAtTime(1650, t0 + 0.09);
    f1.Q.setValueAtTime(4.5, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.17);
    osc.connect(f1); f1.connect(g); g.connect(dest);
    osc.start(t0); osc.stop(t0 + 0.19);
  }

  function scheduleBgmStep(stepIdx, t0, stepDur, tr) {
    if (!ctx || !bgmGain || !enabled || bgmTrack === 'off' || bgmDucked) return;

    const patIdx = stepIdx % 16;
    const bar = Math.floor(stepIdx / 16) % tr.chords.length;

    if (tr.isCourt) {
      // Streetball-Electro Idol Vibe!
      const ln = tr.lead[stepIdx];
      if (ln > 0) {
        toneAt(ctx, bgmGain, midi(ln), t0, stepDur * 1.4, 'square', 0.11, null, 2800);
      }
      const bn = tr.bass[stepIdx];
      if (bn > 0) {
        synth808(ctx, bgmGain, midi(bn), t0, stepDur * 2.5, 0.36);
      }
      if (tr.stabSteps.includes(patIdx)) {
        synthBrassStab(ctx, bgmGain, tr.chords[bar], t0, stepDur * 1.85, 0.044);
      }
      if (tr.kick[patIdx]) {
        toneAt(ctx, bgmGain, 165, t0, 0.11, 'sine', 0.34, 46, null);
      }
      if (tr.clap[patIdx]) {
        clapAt(ctx, bgmGain, t0, 0.18);
      }
      if (tr.hat[patIdx]) {
        noiseAt(ctx, bgmGain, t0, patIdx >= 12 ? 0.028 : 0.036, patIdx % 4 === 0 ? 0.07 : 0.045, 7600, 1.4);
      }
      // Subtle court-culture SFX accents woven right into the beat!
      if (stepIdx === 14) sneakerSqueak(ctx, bgmGain, t0, 0.065);
      if (stepIdx === 30) toneAt(ctx, bgmGain, 138, t0, 0.095, 'sine', 0.24, 58, null); // dribble bounce
      if (stepIdx === 46) sneakerSqueak(ctx, bgmGain, t0, 0.07);
      if (stepIdx === 60) djScratch(ctx, bgmGain, t0, 0.09);
      if (stepIdx === 62) formantBlip(ctx, bgmGain, t0, 0.075);
      return;
    }

    // Classic 8-bit tracks ('groove' / 'stage')
    const leadNote = tr.lead[stepIdx];
    if (leadNote > 0) toneAt(ctx, bgmGain, midi(leadNote), t0, stepDur * 1.45, 'square', 0.14, null, 2400);
    const bassNote = tr.bass[stepIdx];
    if (bassNote > 0) toneAt(ctx, bgmGain, midi(bassNote), t0, stepDur * 1.9, 'triangle', 0.34, null, null);
    const arpNote = tr.chords[bar][stepIdx % 4];
    if (stepIdx % 2 === 0 || tr.bpm > 120) toneAt(ctx, bgmGain, midi(arpNote), t0, stepDur * 0.85, 'square', 0.048, null, 1900);
    if (tr.kick[patIdx]) toneAt(ctx, bgmGain, 155, t0, 0.12, 'sine', 0.42, 42, null);
    if (tr.snare[patIdx]) { noiseAt(ctx, bgmGain, t0, 0.095, 0.17, 2100); toneAt(ctx, bgmGain, 210, t0, 0.06, 'triangle', 0.12, 115, null); }
    if (tr.hat[patIdx]) noiseAt(ctx, bgmGain, t0, 0.032, patIdx % 2 === 0 ? 0.065 : 0.04, 7200);
  }

  function bgmTick() {
    if (!bgmPlaying || !enabled || bgmTrack === 'off') return;
    const c = ensureCtx();
    if (!c || c.state !== 'running') return;
    const tr = TRACKS[bgmTrack] || TRACKS.court;
    const stepDur = 60 / tr.bpm / 4;
    if (nextStepTime < c.currentTime - 0.15) nextStepTime = c.currentTime + 0.02;
    while (nextStepTime < c.currentTime + 0.14) {
      scheduleBgmStep(bgmStep % 64, nextStepTime, stepDur, tr);
      nextStepTime += stepDur;
      bgmStep = (bgmStep + 1) % 64;
    }
  }

  function startBgm(trackOverride) {
    if (trackOverride) bgmTrack = trackOverride;
    if (bgmTrack === 'off' || !enabled) { updateBgmGain(); return; }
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

  function tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    toneAt(c, masterComp || c.destination, freq, c.currentTime + delay, dur, type, vol, slideTo, null);
  }

  function noiseBurst(dur, vol = 0.08, cutoff = 1800, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    noiseAt(c, masterComp || c.destination, c.currentTime + delay, dur, vol, cutoff);
  }

  return {
    setEnabled(flag) {
      enabled = !!flag;
      updateBgmGain();
      if (enabled && bgmTrack !== 'off' && !bgmDucked) startBgm();
    },
    isEnabled() { return enabled; },
    getCurrentTime() { const c = ensureCtx(); return c ? c.currentTime : performance.now() / 1000; },
    unlock() {
      const c = ensureCtx();
      if (c && bgmTrack !== 'off' && !bgmPlaying) startBgm();
    },

    startBgm, stopBgm,
    setBgmTrack(track) {
      bgmTrack = track;
      bgmStep = 0;
      if (track === 'off') stopBgm(); else startBgm(track);
      return bgmTrack;
    },
    cycleBgm() {
      const order = ['court', 'groove', 'stage', 'off'];
      return this.setBgmTrack(order[(order.indexOf(bgmTrack) + 1) % order.length]);
    },
    getBgmTrack() { return bgmTrack; },
    isBgmPlaying() { return bgmPlaying && !bgmDucked && enabled && bgmTrack !== 'off'; },
    getBgmLabel() {
      if (bgmTrack === 'court') return '球场电音';
      if (bgmTrack === 'groove') return '街球 8bit';
      if (bgmTrack === 'stage') return '舞台 8bit';
      return 'BGM 关';
    },
    setBgmDucked(flag) { bgmDucked = !!flag; updateBgmGain(); },

    click() { tone(520, 0.07, 'triangle', 0.1, 680); },

    action(id) {
      const c = ensureCtx();
      if (!c) return;
      const dest = masterComp || c.destination;
      const now = c.currentTime;
      if (id === 'vocal') {
        synthBrassStab(c, dest, [60, 64, 67, 72], now, 0.28, 0.05);
        formantBlip(c, dest, now + 0.08, 0.085);
      } else if (id === 'dance') {
        synth808(c, dest, 65, now, 0.22, 0.34);
        clapAt(c, dest, now + 0.12, 0.16);
        sneakerSqueak(c, dest, now + 0.22, 0.09);
      } else if (id === 'rap') {
        djScratch(c, dest, now, 0.12);
        synth808(c, dest, 55, now + 0.09, 0.2, 0.34);
        clapAt(c, dest, now + 0.16, 0.14);
      } else if (id === 'basketball') {
        // Signature 铁山靠 court combo: dribble -> dribble -> sneaker squeak -> 808 slam!
        toneAt(c, dest, 145, now, 0.11, 'sine', 0.28, 56);
        toneAt(c, dest, 152, now + 0.14, 0.11, 'sine', 0.28, 58);
        sneakerSqueak(c, dest, now + 0.25, 0.11);
        synth808(c, dest, 58, now + 0.32, 0.28, 0.4);
      } else if (id === 'eat') {
        tone(440, 0.09, 'sine', 0.1, 554, 0);
        tone(554, 0.09, 'sine', 0.1, 659, 0.08);
        tone(659, 0.2, 'triangle', 0.12, 880, 0.16);
      } else if (id === 'viral') {
        djScratch(c, dest, now, 0.11);
        formantBlip(c, dest, now + 0.12, 0.1);
        synthBrassStab(c, dest, [57, 60, 64, 69], now + 0.24, 0.22, 0.048);
      } else {
        tone(493.88, 0.12, 'triangle', 0.1, 587.33, 0);
        tone(659.25, 0.18, 'sine', 0.1, null, 0.09);
      }
    },

    crit() {
      const c = ensureCtx();
      if (c) synthBrassStab(c, masterComp || c.destination, [60, 64, 67, 72], c.currentTime, 0.35, 0.055);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, null, i * 0.05));
    },
    coin() { tone(987.77, 0.08, 'sine', 0.1, null, 0); tone(1318.51, 0.2, 'triangle', 0.12, null, 0.07); },
    error() { tone(210, 0.14, 'sawtooth', 0.08, 150, 0); },
    dribble() {
      const c = ensureCtx();
      if (c) { toneAt(c, masterComp || c.destination, 142, c.currentTime, 0.095, 'sine', 0.26, 56); sneakerSqueak(c, masterComp || c.destination, c.currentTime + 0.04, 0.055); }
    },
    swish() {
      noiseBurst(0.18, 0.11, 2400, 0);
      tone(660, 0.12, 'triangle', 0.1, 990, 0.02);
      tone(990, 0.18, 'sine', 0.11, 1320, 0.09);
    },
    rimClank() { tone(290, 0.14, 'square', 0.1, 165, 0); tone(420, 0.1, 'triangle', 0.07, 210, 0.02); },
    hitPerfect() { tone(880, 0.1, 'triangle', 0.12, 1174, 0); },
    hitGood() { tone(659.25, 0.09, 'sine', 0.09, 784, 0); },
    miss() { tone(175, 0.13, 'sawtooth', 0.07, 110, 0); },
    catchGood() { tone(587.33, 0.08, 'triangle', 0.1, 880, 0); },
    catchBad() { tone(220, 0.16, 'sawtooth', 0.1, 95, 0); },
    countdown(final = false) { tone(final ? 880 : 440, final ? 0.26 : 0.14, 'triangle', 0.13, final ? 1046 : null, 0); },
    beatKick(o = 0) { const c = ensureCtx(); if (c) synth808(c, masterComp || c.destination, 58, c.currentTime + o, 0.16, 0.26); },
    beatSnare() { const c = ensureCtx(); if (c) clapAt(c, masterComp || c.destination, c.currentTime, 0.14); },
    beatHat() { noiseBurst(0.045, 0.045, 7200, 0); },
    beatSynth(freq, dur = 0.16) { tone(freq, dur, 'triangle', 0.065, null, 0); },
    fanfare() {
      const c = ensureCtx();
      if (c) synthBrassStab(c, masterComp || c.destination, [60, 64, 67, 72], c.currentTime, 0.45, 0.055);
      [[523.25,0.14,0],[659.25,0.14,0.12],[783.99,0.16,0.24],[1046.5,0.42,0.38]].forEach(([f,d,dl]) => tone(f, d, 'triangle', 0.13, null, dl));
    },
    achievement() {
      tone(587.33, 0.11, 'sine', 0.12, null, 0);
      tone(880, 0.12, 'triangle', 0.12, null, 0.09);
      tone(1174.66, 0.28, 'triangle', 0.13, null, 0.18);
    },
    memeEvent() {
      const c = ensureCtx();
      if (c) { djScratch(c, masterComp || c.destination, c.currentTime, 0.1); formantBlip(c, masterComp || c.destination, c.currentTime + 0.11, 0.09); }
    }
  };
})();
