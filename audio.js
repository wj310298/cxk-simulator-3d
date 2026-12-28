/* ===========================================================
   全民制作人：两年半模拟器 — Web Audio 合成音效 & 节拍引擎
   100% Procedural Synth (zero external audio files)
   =========================================================== */
window.CXK_AUDIO = (function () {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol = 0.08, cutoff = 1800, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(cutoff, t0);
    filt.Q.setValueAtTime(1.2, t0);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  return {
    setEnabled(flag) {
      enabled = !!flag;
    },
    isEnabled() {
      return enabled;
    },
    getCurrentTime() {
      const c = ensureCtx();
      return c ? c.currentTime : performance.now() / 1000;
    },
    unlock() {
      ensureCtx();
    },

    click() {
      tone(520, 0.07, 'triangle', 0.1, 680);
    },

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
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.22, 'triangle', 0.11, null, i * 0.055);
      });
    },

    coin() {
      tone(987.77, 0.08, 'sine', 0.1, null, 0);
      tone(1318.51, 0.2, 'triangle', 0.12, null, 0.07);
    },

    error() {
      tone(210, 0.14, 'sawtooth', 0.08, 150, 0);
    },

    dribble() {
      tone(135, 0.09, 'sine', 0.2, 56, 0);
    },

    swish() {
      noiseBurst(0.18, 0.11, 2400, 0);
      tone(660, 0.12, 'triangle', 0.1, 990, 0.02);
      tone(990, 0.18, 'sine', 0.11, 1320, 0.09);
    },

    rimClank() {
      tone(290, 0.14, 'square', 0.1, 165, 0);
      tone(420, 0.1, 'triangle', 0.07, 210, 0.02);
    },

    hitPerfect() {
      tone(880, 0.1, 'triangle', 0.12, 1174, 0);
    },

    hitGood() {
      tone(659.25, 0.09, 'sine', 0.09, 784, 0);
    },

    miss() {
      tone(175, 0.13, 'sawtooth', 0.07, 110, 0);
    },

    catchGood() {
      tone(587.33, 0.08, 'triangle', 0.1, 880, 0);
    },

    catchBad() {
      tone(220, 0.16, 'sawtooth', 0.1, 95, 0);
    },

    countdown(final = false) {
      tone(final ? 880 : 440, final ? 0.26 : 0.14, 'triangle', 0.13, final ? 1046 : null, 0);
    },

    beatKick(timeOffset = 0) {
      const c = ensureCtx();
      if (!c) return;
      const t0 = c.currentTime + timeOffset;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, t0);
      osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.11);
      gain.gain.setValueAtTime(0.22, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    },

    beatSnare() {
      noiseBurst(0.11, 0.09, 1900, 0);
      tone(200, 0.07, 'triangle', 0.08, 120, 0);
    },

    beatHat() {
      noiseBurst(0.045, 0.045, 6500, 0);
    },

    beatSynth(freq, dur = 0.16) {
      tone(freq, dur, 'triangle', 0.065, null, 0);
    },

    fanfare() {
      const seq = [
        [523.25, 0.14, 0],
        [659.25, 0.14, 0.12],
        [783.99, 0.16, 0.24],
        [1046.5, 0.42, 0.38]
      ];
      seq.forEach(([f, d, dl]) => tone(f, d, 'triangle', 0.14, null, dl));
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
