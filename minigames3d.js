/* ===========================================================
   全民制作人：两年半模拟器 3D — 三大真 3D WebGL 互动小游戏
   Uses WebGL canvas for 3D scene + transparent 2D overlay canvas
   for crisp timing gauge, key prompts & floating score text.
   =========================================================== */
window.CXK_MINIGAMES3D = (function () {
  const M4 = window.CXK_GL3D.M4;
  const CHAR = window.CXK_CHAR3D;

  let active = null;

  function stop() {
    if (active) {
      active.destroy();
      active = null;
    }
  }

  function resizeOverlay(ov) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = ov.clientWidth || ov.width || 760;
    const h = ov.clientHeight || ov.height || 420;
    const tw = Math.round(w * dpr);
    const th = Math.round(h * dpr);
    if (ov.width !== tw || ov.height !== th) {
      ov.width = tw;
      ov.height = th;
    }
    const ctx = ov.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function spawn3DExplosion(list, x, y, z, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = 1.5 + Math.random() * 4.5;
      const spd = 1.2 + Math.random() * 3.8;
      list.push({
        x, y, z,
        vx: Math.cos(a) * spd,
        vy: up,
        vz: Math.sin(a) * spd,
        rot: Math.random() * 6,
        color,
        life: 0.75 + Math.random() * 0.45
      });
    }
  }

  function update3DParticles(r, list, dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) { list.splice(i, 1); continue; }
      p.vy -= 9.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += dt * 7;
      let m = M4.translate(M4.identity(), p.x, p.y, p.z);
      m = M4.rotateY(m, p.rot);
      m = M4.rotateX(m, p.rot * 0.8);
      const s = 0.08 + p.life * 0.09;
      m = M4.scale(m, s, s, s);
      r.draw('box', m, { color: p.color, emissive: p.color, unlit: true });
    }
  }

  /* =========================================================
     1. 🏀 3D 铁山靠投篮 (Real 3D Parabolic Basketball Arcade)
     ========================================================= */
  function startBasketball(renderer, overlayCanvas, opts, hooks) {
    const duration = 24;
    const isNeonBall = opts.equipped && opts.equipped.ball === 'ball_neon';
    const scoreMult = 1 + (opts.scoreBonus || 0);

    let timeLeft = duration;
    let score = 0, combo = 0, bestCombo = 0, made = 0, attempts = 0;
    let phase = 'aim';
    let gauge = 0.5, gaugeDir = 1, gaugeSpeed = 1.05, sweetCenter = 0.56;
    let hoopX = 0, hoopSwayT = 0, netRipple = 0, t = 0;
    let shake = 0;
    let ball = null;
    const ballTrail = [];
    const particles = [];
    const floaters = [];

    function resetBall() {
      ball = null;
      ballTrail.length = 0;
      phase = 'aim';
      sweetCenter = 0.36 + Math.random() * 0.28;
      gaugeSpeed = 1.0 + Math.min(0.85, combo * 0.14);
    }

    function shoot() {
      if (phase !== 'aim') return;
      attempts++;
      const dist = Math.abs(gauge - sweetCenter);
      const sweetW = combo >= 3 ? 0.088 : 0.075;
      const goodW = 0.15;
      const quality = dist <= sweetW ? 'swish' : dist <= goodW ? 'good' : 'miss';

      phase = 'fly';
      window.CXK_AUDIO.dribble();

      const sx = -0.55, sy = 1.85, sz = 3.6;
      const tx = quality === 'miss' ? hoopX + (Math.random() < 0.5 ? -0.45 : 0.45) : hoopX;
      const ty = quality === 'miss' ? 3.2 : 2.95;
      const tz = -3.85;
      const flight = 0.72;
      const g = 10.5;
      ball = {
        x: sx, y: sy, z: sz,
        vx: (tx - sx) / flight,
        vy: (ty - sy + 0.5 * g * flight * flight) / flight,
        vz: (tz - sz) / flight,
        g, rot: 0, quality, resolved: false, lifeAfter: 0.42
      };
    }

    function addFloater(txt, color) {
      floaters.push({ txt, color, t: 0, dur: 1.05 });
    }

    function onPointerDown(e) { e.preventDefault(); shoot(); }
    function onKeyDown(e) {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); shoot(); }
    }
    overlayCanvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);

    let rafId = null, last = performance.now(), destroyed = false;

    function frame(now) {
      if (destroyed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      netRipple = Math.max(0, netRipple - dt * 1.6);
      shake = Math.max(0, shake - dt * 3);

      if (combo >= 2) {
        hoopSwayT += dt * (1.1 + Math.min(1.5, combo * 0.2));
        hoopX = Math.sin(hoopSwayT) * 1.35;
      } else {
        hoopX += (0 - hoopX) * dt * 6;
      }

      if (phase === 'aim') {
        gauge += gaugeDir * gaugeSpeed * dt;
        if (gauge >= 1) { gauge = 1; gaugeDir = -1; }
        if (gauge <= 0) { gauge = 0; gaugeDir = 1; }
      } else if (phase === 'fly' && ball) {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.z += ball.vz * dt;
        ball.vy -= ball.g * dt;
        ball.rot += dt * 11;

        if (!ball.resolved && ball.vy < 0 && ball.z <= -3.75) {
          ball.resolved = true;
          if (ball.quality === 'swish') {
            made++; combo++; bestCombo = Math.max(bestCombo, combo);
            const fever = combo >= 3 ? 2 : 1;
            const pts = Math.round((30 + combo * 6) * fever * scoreMult);
            score += pts;
            netRipple = 1.0;
            window.CXK_AUDIO.swish();
            spawn3DExplosion(particles, hoopX, 2.95, -3.85, '#ffd166', 22);
            addFloater(`SWISH 空心! +${pts}`, '#ffd166');
            ball.vx = 0; ball.vz = 0; ball.vy = -1.6;
          } else if (ball.quality === 'good') {
            made++; combo++; bestCombo = Math.max(bestCombo, combo);
            const fever = combo >= 3 ? 2 : 1;
            const pts = Math.round((20 + combo * 4) * fever * scoreMult);
            score += pts;
            netRipple = 0.72;
            window.CXK_AUDIO.swish();
            spawn3DExplosion(particles, hoopX, 2.95, -3.85, '#38e59d', 14);
            addFloater(`擦板好球! +${pts}`, '#38e59d');
            ball.vx = (Math.random() - 0.5) * 0.6; ball.vz = 0.3; ball.vy = -1.5;
          } else {
            combo = 0; shake = 0.25;
            window.CXK_AUDIO.rimClank();
            spawn3DExplosion(particles, hoopX, 3.1, -3.6, '#ff8533', 10);
            addFloater('哐当！打铁了！', '#ff8090');
            ball.vx = (Math.random() < 0.5 ? -2.8 : 2.8);
            ball.vy = 2.6;
            ball.vz = 3.2;
          }
        }
        if (ball.resolved) {
          ball.lifeAfter -= dt;
          if (ball.lifeAfter <= 0) resetBall();
        }
      }

      // Render 3D scene
      const camX = -0.35 + Math.sin(t * 0.6) * 0.25 + (shake ? (Math.random() - 0.5) * shake : 0);
      const camY = 2.65 + (shake ? (Math.random() - 0.5) * shake : 0);
      renderer.begin('#0f122b', [camX, camY, 7.6], [hoopX * 0.35, 2.0, -3.2], 45, {
        p1: [-4, 5.5, 1.5], c1: combo >= 3 ? '#ffd166' : '#ff4d7d',
        p2: [4, 5.5, 1.5], c2: '#2de2e6'
      });

      // Hardwood basketball court floor
      let floor = M4.translate(M4.identity(), 0, 0, -0.5);
      floor = M4.scale(floor, 10.5, 1, 12.5);
      renderer.draw('plane', floor, { tex: 'court', color: '#ffd9b0', shininess: 48 });

      // Side glowing court rails
      [-5.1, 5.1].forEach((rx) => {
        let rail = M4.translate(M4.identity(), rx, 0.08, -0.5);
        rail = M4.scale(rail, 0.14, 0.16, 12.4);
        renderer.draw('box', rail, { color: '#2de2e6', emissive: '#14727a', unlit: true });
      });

      // Stanchion pole
      let pole = M4.translate(M4.identity(), hoopX, 2.0, -4.85);
      pole = M4.scale(pole, 0.24, 4.1, 0.24);
      renderer.draw('cylinder', pole, { color: '#282d4d', shininess: 60 });

      let arm = M4.translate(M4.identity(), hoopX, 3.6, -4.5);
      arm = M4.scale(arm, 0.18, 0.18, 0.85);
      renderer.draw('box', arm, { color: '#333960', shininess: 60 });

      // Backboard frame + red square
      let bframe = M4.translate(M4.identity(), hoopX, 3.55, -4.25);
      bframe = M4.scale(bframe, 2.2, 1.38, 0.08);
      renderer.draw('box', bframe, { color: combo >= 3 ? '#ffd166' : '#ff4d7d', alpha: 0.42, unlit: false });

      let bsq = M4.translate(M4.identity(), hoopX, 3.28, -4.2);
      bsq = M4.scale(bsq, 0.68, 0.52, 0.02);
      renderer.draw('box', bsq, { color: '#ff4d7d', emissive: '#881b38', alpha: 0.72, unlit: true });

      // 3D Orange Torus Rim
      let rim = M4.translate(M4.identity(), hoopX, 2.98, -3.85);
      rim = M4.scale(rim, 0.92, 0.92, 0.92);
      renderer.draw('torus', rim, { color: combo >= 3 ? '#ffd166' : '#ff6b1a', emissive: combo >= 3 ? '#885500' : '#401500', shininess: 90 });

      // 3D Net cone (inverted so wide top attaches to rim, sways on swish!)
      let net = M4.translate(M4.identity(), hoopX + Math.sin(netRipple * 22) * netRipple * 0.16, 2.66, -3.85);
      net = M4.scale(net, 0.72, -(0.62 + netRipple * 0.14), 0.72);
      renderer.draw('openCone', net, { color: '#ffffff', alpha: 0.55, unlit: true });

      // 3D Idol shooter standing on left foreground (true basketball follow-through when shooting!)
      CHAR.drawCharacter(renderer, {
        time: t,
        pose: phase === 'fly' ? 'shoot' : 'idle',
        equipped: opts.equipped,
        x: -1.15, y: 0, z: 3.9,
        yaw: 2.85,
        scale: 0.92,
        hideBall: phase === 'fly',
        trailKey: 'mg-shooter'
      });

      // Flying 3D Basketball with blazing 3D comet afterimage trail!
      if (ball) {
        ballTrail.push({ x: ball.x, y: ball.y, z: ball.z, rot: ball.rot });
        if (ballTrail.length > 18) ballTrail.shift();

        const isFever = combo >= 3;
        const tn = ballTrail.length;
        for (let i = 0; i < tn - 1; i++) {
          const bp = ballTrail[i];
          const frac = (i + 1) / tn;
          const sz = 0.48 * (0.34 + frac * 0.62);
          let gm = M4.translate(M4.identity(), bp.x, bp.y, bp.z);
          gm = M4.rotateX(gm, bp.rot);
          gm = M4.scale(gm, sz, sz, sz);
          const col = isFever
            ? (frac > 0.6 ? '#fff2a6' : '#ff4d7d')
            : isNeonBall
              ? (frac > 0.55 ? '#2de2e6' : '#9b72ff')
              : (frac > 0.55 ? '#ffd166' : '#ff7b29');
          renderer.draw('sphere', gm, {
            color: col,
            emissive: col,
            alpha: frac * frac * (isFever ? 0.68 : 0.52),
            unlit: true,
            additive: true
          });
        }

        let bm = M4.translate(M4.identity(), ball.x, ball.y, ball.z);
        bm = M4.rotateX(bm, ball.rot);
        bm = M4.rotateY(bm, ball.rot * 0.6);
        bm = M4.scale(bm, 0.48, 0.48, 0.48);
        renderer.draw('sphere', bm, {
          tex: isNeonBall ? 'ballNeon' : 'ballClassic',
          color: '#ffffff',
          emissive: isFever ? '#664000' : isNeonBall ? '#261447' : '#000',
          shininess: 65
        });
      }

      update3DParticles(renderer, particles, dt);
      renderer.end();

      // 2D crisp HUD overlay (timing bar + floating text)
      const { ctx, w, h } = resizeOverlay(overlayCanvas);
      ctx.clearRect(0, 0, w, h);

      const gx = w * 0.5 - 165;
      const gy = h - 46;
      const gw = 330;
      const gh = 22;

      ctx.fillStyle = 'rgba(10, 13, 30, 0.82)';
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, 11);
      ctx.fill();
      ctx.stroke();

      const goodW = 0.15;
      const gStart = Math.max(0, sweetCenter - goodW) * gw;
      const gEnd = Math.min(1, sweetCenter + goodW) * gw;
      ctx.fillStyle = 'rgba(56, 229, 157, 0.6)';
      ctx.fillRect(gx + gStart, gy + 2, gEnd - gStart, gh - 4);

      const sweetW = combo >= 3 ? 0.088 : 0.075;
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(gx + (sweetCenter - sweetW) * gw, gy + 2, sweetW * 2 * gw, gh - 4);

      const px = gx + gauge * gw;
      ctx.fillStyle = '#fff';
      ctx.shadowColor = '#2de2e6';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.roundRect(px - 4, gy - 5, 8, gh + 10, 4);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Dark pill backdrop so prompt stays crisp over 3D shooter shirt
      ctx.fillStyle = 'rgba(9, 12, 28, 0.78)';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 175, gy - 26, 350, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#f6f8ff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('3D 投篮 — 指针进入金色甜蜜区时点击画面或按空格！', w / 2, gy - 12);

      if (combo >= 3) {
        ctx.fillStyle = '#ffd166';
        ctx.font = '900 18px sans-serif';
        ctx.fillText('🔥 FEVER x2 🔥', w / 2, 34);
      }

      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.t += dt;
        if (f.t >= f.dur) { floaters.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = 1 - f.t / f.dur;
        ctx.font = '900 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = f.color;
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 10;
        ctx.fillText(f.txt, w / 2, h * 0.34 - f.t * 48);
        ctx.restore();
      }

      hooks.onHud({ score, combo, time: Math.ceil(timeLeft) });

      if (timeLeft <= 0) {
        destroyed = true;
        cleanup();
        const rank = score >= 280 ? 'S' : score >= 170 ? 'A' : score >= 90 ? 'B' : 'C';
        hooks.onFinish({ game: 'basketball', score, rank, bestCombo, summary: `3D 投篮命中 ${made}/${attempts} · 最高连中 ${bestCombo}` });
        return;
      }
      rafId = requestAnimationFrame(frame);
    }

    function cleanup() {
      overlayCanvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      if (rafId) cancelAnimationFrame(rafId);
    }
    rafId = requestAnimationFrame(frame);
    return { destroy() { destroyed = true; cleanup(); } };
  }

  /* =========================================================
     2. 🎵 3D 节拍舞台 (Perspective 3D Concert Highway!)
     ========================================================= */
  function startRhythm(renderer, overlayCanvas, opts, hooks) {
    const difficulty = opts.difficulty || 'normal';
    const scoreMult = 1 + (opts.scoreBonus || 0);
    const bpm = difficulty === 'pro' ? 124 : difficulty === 'easy' ? 104 : 116;
    const beatDur = 60 / bpm;
    const totalBeats = difficulty === 'pro' ? 46 : 36;
    const totalDuration = totalBeats * beatDur + 1.8;

    const lanes = [
      { key: 'D', label: '唱', color: '#ff5d8f' },
      { key: 'F', label: '跳', color: '#9b72ff' },
      { key: 'J', label: 'Rap', color: '#2de2e6' },
      { key: 'K', label: '篮', color: '#ff8533' }
    ];
    const laneXs = [-2.1, -0.7, 0.7, 2.1];
    const keyMap = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };

    const notes = [];
    const basePat = [0, 1, 2, 3, 2, 1, 0, 3];
    for (let b = 2; b < totalBeats; b++) {
      const lane = Math.random() < 0.35 ? basePat[b % basePat.length] : Math.floor(Math.random() * 4);
      notes.push({ time: b * beatDur, lane, hit: false, missed: false });
      if (difficulty === 'pro' && b % 4 === 3 && Math.random() < 0.65) {
        notes.push({ time: (b + 0.5) * beatDur, lane: (lane + 2) % 4, hit: false, missed: false });
      }
    }

    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    let lastBeatIdx = -1;
    let startT = performance.now() / 1000;
    let elapsed = 0, score = 0, combo = 0, bestCombo = 0, perfects = 0, goods = 0;
    const laneFlash = [0, 0, 0, 0];
    const particles = [];
    const floaters = [];

    function addFloater(txt, laneIdx, color) {
      floaters.push({ txt, laneIdx, color, t: 0, dur: 0.65 });
    }

    function hitLane(idx) {
      laneFlash[idx] = 1;
      let best = null, bestDiff = 999;
      for (const n of notes) {
        if (n.lane !== idx || n.hit || n.missed) continue;
        const d = Math.abs(n.time - elapsed);
        if (d < bestDiff) { bestDiff = d; best = n; }
      }
      if (best && bestDiff <= 0.23) {
        best.hit = true;
        combo++; bestCombo = Math.max(bestCombo, combo);
        if (bestDiff <= 0.09) {
          perfects++;
          score += Math.round((30 + Math.min(20, combo)) * scoreMult);
          window.CXK_AUDIO.hitPerfect();
          addFloater('PERFECT!', idx, '#ffd166');
          spawn3DExplosion(particles, laneXs[idx], 0.35, 1.65, '#ffd166', 14);
        } else {
          goods++;
          score += Math.round((18 + Math.min(12, combo * 0.6)) * scoreMult);
          window.CXK_AUDIO.hitGood();
          addFloater('GREAT!', idx, lanes[idx].color);
          spawn3DExplosion(particles, laneXs[idx], 0.35, 1.65, lanes[idx].color, 9);
        }
      }
    }

    function onKeyDown(e) {
      if (e.repeat) return;
      const idx = keyMap[e.code];
      if (idx !== undefined) { e.preventDefault(); hitLane(idx); }
    }
    function onPointerDown(e) {
      e.preventDefault();
      const rect = overlayCanvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      hitLane(Math.min(3, Math.max(0, Math.floor(nx * 4))));
    }

    window.addEventListener('keydown', onKeyDown);
    overlayCanvas.addEventListener('pointerdown', onPointerDown);

    let rafId = null, last = performance.now(), destroyed = false;

    function frame(now) {
      if (destroyed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed = now / 1000 - startT;

      const beatFloat = elapsed / beatDur;
      const beatIdx = Math.floor(beatFloat * 2);
      if (beatIdx > lastBeatIdx && elapsed < totalDuration - 1.2) {
        lastBeatIdx = beatIdx;
        if (beatIdx % 4 === 0) window.CXK_AUDIO.beatKick();
        if (beatIdx % 4 === 2) window.CXK_AUDIO.beatSnare();
        if (beatIdx % 2 === 1) window.CXK_AUDIO.beatHat();
        if (beatIdx % 2 === 0 && Math.random() < 0.72) {
          window.CXK_AUDIO.beatSynth(scale[beatIdx % scale.length], 0.17);
        }
      }

      for (const n of notes) {
        if (!n.hit && !n.missed && elapsed - n.time > 0.24) {
          n.missed = true;
          combo = 0;
          window.CXK_AUDIO.miss();
          addFloater('MISS', n.lane, '#ff6b7d');
        }
      }
      for (let i = 0; i < 4; i++) laneFlash[i] = Math.max(0, laneFlash[i] - dt * 5);

      const pulse = 1 - (beatFloat % 1);
      renderer.begin('#0c0f26', [0, 5.1, 8.9], [0, 0.6, -2.8], 46, {
        p1: [-4.5, 5.8, -3], c1: pulse > 0.5 ? '#ff4d7d' : '#9b72ff',
        p2: [4.5, 5.8, -3], c2: pulse > 0.5 ? '#2de2e6' : '#ffd166'
      });

      // Concert stage pedestal & halo behind the highway
      let ped = M4.translate(M4.identity(), 0, -0.1, -9.8);
      ped = M4.scale(ped, 6.2, 0.4, 3.6);
      renderer.draw('cylinder', ped, { tex: 'stageFloor', color: '#cfd6ff', shininess: 80 });

      let halo = M4.translate(M4.identity(), 0, 2.5, -10.8);
      halo = M4.rotateX(halo, Math.PI / 2);
      halo = M4.rotateY(halo, elapsed * 0.6);
      halo = M4.scale(halo, 4.8 + pulse * 0.4, 0.3, 4.8 + pulse * 0.4);
      renderer.draw('ringThin', halo, { color: pulse > 0.5 ? '#ffd166' : '#2de2e6', emissive: pulse > 0.5 ? '#ffd166' : '#2de2e6', unlit: true });

      // Swaying spotlight cones in background
      [-1, 1].forEach((side, idx) => {
        let beam = M4.translate(M4.identity(), side * 3.8, 5.8, -8.5);
        beam = M4.rotateZ(beam, side * (0.42 + Math.sin(elapsed * 2.2 + idx) * 0.16));
        beam = M4.translate(beam, 0, -3.2, 0);
        beam = M4.scale(beam, 2.8, 6.8, 2.8);
        renderer.draw('openCone', beam, { color: idx === 0 ? '#ff4d7d' : '#2de2e6', alpha: 0.14, unlit: true, additive: true });
      });

      // Idol dancing live behind the highway on elevated stage!
      CHAR.drawCharacter(renderer, {
        time: elapsed * 1.4,
        pose: combo >= 8 ? 'dribble_spin' : combo >= 4 ? 'tieshankao' : 'dance',
        equipped: opts.equipped,
        x: 0, y: 0.1, z: -9.8,
        yaw: 0,
        scale: 1.55,
        trailKey: 'mg-rhythm'
      });

      // 3D highway track
      let deck = M4.translate(M4.identity(), 0, 0, -2.6);
      deck = M4.scale(deck, 5.8, 0.14, 11.4);
      renderer.draw('box', deck, { color: '#141736', shininess: 65 });

      // Glowing lane divider bars
      [-2.8, -1.4, 0, 1.4, 2.8].forEach((lx) => {
        let div = M4.translate(M4.identity(), lx, 0.085, -2.6);
        div = M4.scale(div, 0.06, 0.04, 11.2);
        renderer.draw('box', div, { color: '#4c57a6', emissive: '#222d72', unlit: true });
      });

      // Horizontal glowing judgement line across z = 1.65!
      let jBar = M4.translate(M4.identity(), 0, 0.11, 1.65);
      jBar = M4.scale(jBar, 5.75, 0.045, 0.09);
      renderer.draw('box', jBar, { color: '#ffd166', emissive: '#ffd166', unlit: true });

      // Hit line pads (4 glowing 3D rings cleanly inside camera!)
      laneXs.forEach((lx, i) => {
        let pad = M4.translate(M4.identity(), lx, 0.13, 1.65);
        pad = M4.scale(pad, 1.18 + laneFlash[i] * 0.25, 0.22, 1.18 + laneFlash[i] * 0.25);
        renderer.draw('torus', pad, {
          color: laneFlash[i] > 0.2 ? '#ffffff' : lanes[i].color,
          emissive: lanes[i].color,
          unlit: true
        });
      });

      // Sliding 3D glowing note pucks ending right on z = 1.65!
      const travelTime = difficulty === 'pro' ? 1.4 : 1.75;
      for (const n of notes) {
        if (n.hit || n.missed) continue;
        const dtN = n.time - elapsed;
        if (dtN > travelTime || dtN < -0.25) continue;
        const prog = 1 - dtN / travelTime;
        const nz = -7.8 + prog * 9.45;
        let nm = M4.translate(M4.identity(), laneXs[n.lane], 0.28, nz);
        nm = M4.scale(nm, 0.96, 0.28, 0.72);
        renderer.draw('cylinder', nm, {
          color: lanes[n.lane].color,
          emissive: lanes[n.lane].color,
          shininess: 90
        });
      }

      update3DParticles(renderer, particles, dt);
      renderer.end();

      // Overlay key prompts & floaters
      const { ctx, w, h } = resizeOverlay(overlayCanvas);
      ctx.clearRect(0, 0, w, h);

      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      const padXs = [w * 0.25, w * 0.42, w * 0.58, w * 0.75];
      lanes.forEach((l, i) => {
        ctx.fillStyle = laneFlash[i] > 0.2 ? '#ffd166' : 'rgba(255,255,255,0.85)';
        ctx.fillText(`${l.label} [${l.key}]`, padXs[i], h - 18);
      });

      if (combo >= 3) {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.8)';
        ctx.font = '900 28px sans-serif';
        ctx.fillText(`${combo}x COMBO`, w / 2, 42);
      }

      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.t += dt;
        if (f.t >= f.dur) { floaters.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = 1 - f.t / f.dur;
        ctx.font = '900 20px sans-serif';
        ctx.fillStyle = f.color;
        ctx.fillText(f.txt, padXs[f.laneIdx], h - 78 - f.t * 40);
        ctx.restore();
      }

      hooks.onHud({ score, combo, time: Math.ceil(Math.max(0, totalDuration - elapsed)) });
      if (elapsed >= totalDuration) {
        destroyed = true; cleanup();
        const acc = Math.round(((perfects + goods * 0.7) / Math.max(1, notes.length)) * 100);
        const rank = acc >= 88 ? 'S' : acc >= 70 ? 'A' : acc >= 48 ? 'B' : 'C';
        hooks.onFinish({ game: 'rhythm', score, rank, bestCombo, summary: `3D 节拍准确率 ${acc}% · Perfect ${perfects} · 连击 ${bestCombo}` });
        return;
      }
      rafId = requestAnimationFrame(frame);
    }

    function cleanup() {
      window.removeEventListener('keydown', onKeyDown);
      overlayCanvas.removeEventListener('pointerdown', onPointerDown);
      if (rafId) cancelAnimationFrame(rafId);
    }
    rafId = requestAnimationFrame(frame);
    return { destroy() { destroyed = true; cleanup(); } };
  }

  /* =========================================================
     3. 🍗 3D 接宝躲番茄 (3D Stage Catch & Dodge Runner)
     ========================================================= */
  function startCatch(renderer, overlayCanvas, opts, hooks) {
    const duration = 22;
    const scoreMult = 1 + (opts.scoreBonus || 0);
    let timeLeft = duration, score = 0, combo = 0, bestCombo = 0, caught = 0, hitBad = 0;
    let playerX = 0, targetX = 0, slowTimer = 0, t = 0, spawnTimer = 0.25, shake = 0;
    const keys = { left: false, right: false };
    const items = [];
    const particles = [];
    const floaters = [];

    const types = [
      { kind: 'heart', pts: 20, bad: false, col: '#ff4d7d', w: 28 },
      { kind: 'chicken', pts: 35, bad: false, col: '#e8832a', w: 18 },
      { kind: 'ball', pts: 45, bad: false, col: '#2de2e6', w: 12 },
      { kind: 'tomato', pts: -20, bad: true, col: '#ff3b3b', w: 20 },
      { kind: 'ice', pts: -15, bad: true, slow: true, col: '#72f6ff', w: 10 }
    ];
    const sumW = types.reduce((s, p) => s + p.w, 0);

    function pickType() {
      let r = Math.random() * sumW;
      for (const p of types) { r -= p.w; if (r <= 0) return p; }
      return types[0];
    }

    function addFloater(txt, color) {
      floaters.push({ txt, color, t: 0, dur: 0.78 });
    }

    function onKeyDown(e) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    }
    function onKeyUp(e) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    }
    function onPointerMove(e) {
      const rect = overlayCanvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      targetX = (nx - 0.5) * 6.8;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    overlayCanvas.addEventListener('pointermove', onPointerMove);
    overlayCanvas.addEventListener('pointerdown', onPointerMove);

    let rafId = null, last = performance.now(), destroyed = false;

    function frame(now) {
      if (destroyed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      slowTimer = Math.max(0, slowTimer - dt);
      shake = Math.max(0, shake - dt * 3);

      const spd = slowTimer > 0 ? 3.5 : 7.0;
      if (keys.left) targetX -= spd * dt;
      if (keys.right) targetX += spd * dt;
      targetX = Math.max(-3.1, Math.min(3.1, targetX));
      playerX += (targetX - playerX) * Math.min(1, dt * (slowTimer > 0 ? 7 : 15));

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const tp = pickType();
        items.push({ ...tp, x: (Math.random() - 0.5) * 5.8, z: -9.5, vz: 5.2 + Math.random() * 2.5 + (duration - timeLeft) * 0.14, rot: Math.random() * 6 });
        spawnTimer = Math.max(0.28, 0.58 - (duration - timeLeft) * 0.012);
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.z += it.vz * dt;
        it.rot += dt * 4;
        if (Math.abs(it.z - 2.2) < 0.75 && Math.abs(it.x - playerX) < 1.05) {
          if (it.bad) {
            combo = 0; hitBad++; score = Math.max(0, score + it.pts);
            if (it.slow) slowTimer = 1.6;
            shake = 0.25;
            window.CXK_AUDIO.catchBad();
            spawn3DExplosion(particles, it.x, 1.0, 2.2, it.col, 14);
            addFloater(it.slow ? '冷场减速!' : '番茄暴击 -20', '#ff8090');
          } else {
            combo++; caught++; bestCombo = Math.max(bestCombo, combo);
            const pts = Math.round((it.pts + Math.min(25, combo * 2)) * scoreMult);
            score += pts;
            window.CXK_AUDIO.catchGood();
            spawn3DExplosion(particles, it.x, 1.0, 2.2, '#ffd166', 12);
            addFloater(`+${pts}`, '#ffd166');
          }
          items.splice(i, 1);
          continue;
        }
        if (it.z > 5.0) items.splice(i, 1);
      }

      renderer.begin('#10132e', [playerX * 0.25 + (shake ? (Math.random() - 0.5) * shake : 0), 4.6, 8.2], [playerX * 0.35, 0.8, -1.8], 46, {
        p1: [-4, 5, 2], c1: slowTimer > 0 ? '#72f6ff' : '#ff4d7d',
        p2: [4, 5, 2], c2: '#ffd166'
      });

      // Glowing 3D runway stage
      let deck = M4.translate(M4.identity(), 0, -0.1, -2.5);
      deck = M4.scale(deck, 7.6, 0.2, 16.0);
      renderer.draw('box', deck, { color: '#181c40', shininess: 60 });

      [-3.8, 3.8].forEach((rx) => {
        let rail = M4.translate(M4.identity(), rx, 0.08, -2.5);
        rail = M4.scale(rail, 0.14, 0.18, 16.0);
        renderer.draw('box', rail, { color: slowTimer > 0 ? '#72f6ff' : '#ffd166', emissive: slowTimer > 0 ? '#127080' : '#664000', unlit: true });
      });

      // Player 3D Idol!
      CHAR.drawCharacter(renderer, {
        time: t * 1.3,
        pose: slowTimer > 0 ? 'tired' : 'dance',
        equipped: opts.equipped,
        x: playerX, y: 0, z: 2.2,
        yaw: (targetX - playerX) * -0.45,
        scale: 0.9,
        hideBall: true
      });

      // Incoming 3D items
      items.forEach((it) => {
        let m = M4.translate(M4.identity(), it.x, 0.8 + Math.sin(it.rot) * 0.14, it.z);
        m = M4.rotateY(m, it.rot);
        m = M4.rotateX(m, it.rot * 0.5);
        if (it.kind === 'ball') {
          // Comet tail afterimages behind incoming neon basketball!
          for (let g = 1; g <= 5; g++) {
            const gz = it.z - g * 0.42;
            const frac = 1 - g / 6;
            let gm = M4.translate(M4.identity(), it.x, 0.8 + Math.sin(it.rot - g * 0.35) * 0.14, gz);
            gm = M4.scale(gm, 0.68 * frac, 0.68 * frac, 0.68 * frac);
            renderer.draw('sphere', gm, {
              color: g < 3 ? '#2de2e6' : '#ff4d7d',
              emissive: g < 3 ? '#2de2e6' : '#ff4d7d',
              alpha: frac * 0.42,
              unlit: true,
              additive: true
            });
          }
          m = M4.scale(m, 0.72, 0.72, 0.72);
          renderer.draw('sphere', m, { tex: 'ballNeon', color: '#fff', emissive: '#1e1040', shininess: 90 });
        } else if (it.kind === 'chicken') {
          let b = M4.scale(m, 0.2, 0.55, 0.2);
          renderer.draw('cylinder', b, { color: '#f5efe2' });
          let mt = M4.translate(m, 0, 0.28, 0);
          mt = M4.scale(mt, 0.58, 0.58, 0.65);
          renderer.draw('sphere', mt, { color: '#e8832a', emissive: '#402000', shininess: 50 });
        } else if (it.kind === 'ice') {
          m = M4.scale(m, 0.65, 0.65, 0.65);
          renderer.draw('box', m, { color: '#72f6ff', emissive: '#187c8a', shininess: 110 });
        } else {
          m = M4.scale(m, 0.66, 0.6, 0.66);
          renderer.draw('sphere', m, { color: it.col, emissive: it.bad ? '#440000' : '#4a1026', shininess: 80 });
        }
      });

      update3DParticles(renderer, particles, dt);
      renderer.end();

      const { ctx, w, h } = resizeOverlay(overlayCanvas);
      ctx.clearRect(0, 0, w, h);
      if (combo >= 3) {
        ctx.fillStyle = '#ffd166';
        ctx.font = '900 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🔥 ${combo} 连击`, w / 2, 36);
      }
      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.t += dt;
        if (f.t >= f.dur) { floaters.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = 1 - f.t / f.dur;
        ctx.font = '900 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = f.color;
        ctx.fillText(f.txt, w / 2, h * 0.36 - f.t * 44);
        ctx.restore();
      }

      hooks.onHud({ score, combo, time: Math.ceil(timeLeft) });
      if (timeLeft <= 0) {
        destroyed = true; cleanup();
        const rank = score >= 500 ? 'S' : score >= 320 ? 'A' : score >= 170 ? 'B' : 'C';
        hooks.onFinish({ game: 'catch', score, rank, bestCombo, summary: `3D 接宝 ${caught} 个 · 被砸 ${hitBad} 次 · 连击 ${bestCombo}` });
        return;
      }
      rafId = requestAnimationFrame(frame);
    }

    function cleanup() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      overlayCanvas.removeEventListener('pointermove', onPointerMove);
      overlayCanvas.removeEventListener('pointerdown', onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    }
    rafId = requestAnimationFrame(frame);
    return { destroy() { destroyed = true; cleanup(); } };
  }

  return {
    META: {
      basketball: {
        title: '🏀 3D 铁山靠投篮',
        badge: 'WebGL 3D 球场',
        hint: '操作：指针进入金色甜蜜区时，点击画面或按空格出手！3D 篮球实景弧线投射！'
      },
      rhythm: {
        title: '🎵 3D 节拍舞台',
        badge: 'WebGL 3D 音游',
        hint: '操作：3D 音符滑到圆环判定线时，按 D / F / J / K 键，或直接点击对应轨道！'
      },
      catch: {
        title: '🍗 3D 接宝躲番茄',
        badge: 'WebGL 3D 跑道',
        hint: '操作：左右移动鼠标/手指，或按 A/D、←/→ 控制 3D 练习生接住爱心/烤鸡/篮球，躲开番茄！'
      }
    },
    start(type, renderer, overlayCanvas, opts, hooks) {
      stop();
      if (type === 'basketball') active = startBasketball(renderer, overlayCanvas, opts, hooks);
      else if (type === 'rhythm') active = startRhythm(renderer, overlayCanvas, opts, hooks);
      else active = startCatch(renderer, overlayCanvas, opts, hooks);
    },
    stop
  };
})();
