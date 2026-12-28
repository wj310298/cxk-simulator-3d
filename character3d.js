/* ===========================================================
   全民制作人：两年半模拟器 3D — 精雕建模版 (Sculpted 3D Rig)
   - Sculpted roundedBox torso, shorts, collar, shoes, cabinets
   - Smooth capsule limbs (seamless upper/lower arms & legs)
   - Expressive 3D eyebrows, nose, inner ears, shirt collar, belt,
     layered center-part silver hair, sneaker toe-caps & cuff trims
   - Unmistakable sculpted 3D props for every pose:
     * 铁山靠: Martial-arts impact pad/blast wall, concentric shockwaves,
               radial speed streaks & sliding shoe dust puffs!
     * 开麦:   Tripod boom mic stand + sculpted 3D music notes (♪)
     * 热舞:   Stacked gradient LED equalizer towers + disco ring
     * Rap:    Dual-woofer studio boombox cabinets + gold bars
     * 干饭:   Ceramic rimmed golden bowl + rice + chopsticks + roast chicken
     * 直播:   Tripod ring-light frame + phone + sculpted 3D hearts
     * 商演:   Tiered gold star podium + embossed coins + 3D stars
     * 累瘫:   Orbiting 3D 5-point stars + blue sweat drop
   =========================================================== */
window.CXK_CHAR3D = (function () {
  const M4 = window.CXK_GL3D.M4;
  const BALL_R = 0.22;
  const CAP_D = 0.48; // buildCapsule base diameter (2 * 0.24)

  const instanceStore = Object.create(null);

  function getInst(key) {
    if (!instanceStore[key]) {
      instanceStore[key] = { trail: [], poseState: null, lastT: null };
    }
    return instanceStore[key];
  }

  function resetTrail(key) {
    if (key && instanceStore[key]) instanceStore[key].trail.length = 0;
  }

  function mulPoint(m, x, y, z) {
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    ];
  }

  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  function easeOutBack(a, b, x) {
    const t = clamp01((x - a) / (b - a));
    const c1 = 1.7, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function easeInOutQuart(x) {
    const t = clamp01(x);
    return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
  }
  function lerpAngle(cur, target, alpha) {
    let diff = (target - cur + Math.PI) % (Math.PI * 2);
    if (diff < 0) diff += Math.PI * 2;
    return cur + (diff - Math.PI) * alpha;
  }

  /* ---------- Sculpted Reusable Mini-Prop Helpers ---------- */
  function drawHeart(r, x, y, z, s, rotY, color) {
    let m = M4.scale(M4.rotateY(M4.translate(M4.identity(), x, y, z), rotY), s, s, s);
    r.draw('sphere', M4.scale(M4.translate(m, -0.2, 0.16, 0), 0.48, 0.48, 0.36), { color, emissive: color, unlit: true });
    r.draw('sphere', M4.scale(M4.translate(m, 0.2, 0.16, 0), 0.48, 0.48, 0.36), { color, emissive: color, unlit: true });
    r.draw('cone', M4.scale(M4.rotateX(M4.translate(m, 0, -0.18, 0), Math.PI), 0.68, 0.66, 0.38), { color, emissive: color, unlit: true });
  }

  function drawMusicNote(r, x, y, z, s, rotY, color) {
    let m = M4.scale(M4.rotateY(M4.translate(M4.identity(), x, y, z), rotY), s, s, s);
    r.draw('sphere', M4.scale(M4.rotateZ(M4.translate(m, -0.12, -0.24, 0), 0.4), 0.38, 0.28, 0.26), { color, emissive: color, unlit: true });
    r.draw('cylinder', M4.scale(M4.translate(m, 0.04, 0.14, 0), 0.08, 0.72, 0.08), { color, emissive: color, unlit: true });
    r.draw('roundedBox', M4.scale(M4.rotateZ(M4.translate(m, 0.22, 0.42, 0), -0.38), 0.38, 0.14, 0.1), { color, emissive: color, unlit: true });
  }

  function defaultPose() {
    return {
      shiftX: 0, shiftZ: 0, hipY: 0.85,
      pelvisYaw: 0, pelvisTiltX: 0, pelvisTiltZ: 0,
      chestYaw: 0, chestTiltX: 0, chestTiltZ: 0,
      squash: 1,
      headYaw: 0, headPitch: 0, headTilt: 0,
      shLX: -0.1, shLZ: -0.24, elbL: -0.32,
      shRX: -0.1, shRZ: 0.24, elbR: -0.32,
      hipLX: -0.04, hipLZ: -0.1, kneeL: 0.08,
      hipRX: -0.04, hipRZ: 0.1, kneeR: 0.08,
      mouthOpen: 0.032, browTilt: 0, browLift: 0,
      hairSwayZ: 0, hairBounce: 0
    };
  }

  function computeTargetPose(pose, t) {
    const p = defaultPose();
    const hairLagT = t - 0.085;
    let shockwavePhase = -1;
    let slamDust = 0;
    let spinArcAlpha = 0;
    let ballMode = 'none';
    let ballParam = 0;
    let ballSpinSpeed = 6;

    const breath = Math.sin(t * 2.4);
    p.chestTiltX += breath * 0.02;
    p.squash = 1 + breath * 0.01;

    if (pose === 'tieshankao') {
      // Pure iconic 铁山靠 (NO red dummy stand! ZERO idle pause!):
      // Alternating snappy Bajiquan diagonal shoulder-slams + viral meme double shoulder-pop!
      const c = (t % 1.6) / 1.6;
      ballMode = 'none';

      if (c < 0.28) {
        // 1. RIGHT-SIDE DIAGONAL SHOULDER-CHECK (铁山靠·右靠!) — straight diagonal wedge!
        const s = easeOutBack(0, 0.14, c);
        p.shiftX = lerp(-0.52, 0.62, s);
        p.shiftZ = 0.14 * s;
        p.hipY = 0.62;
        p.squash = 0.92;
        p.pelvisYaw = lerp(-0.55, 0.42, s);
        p.pelvisTiltZ = lerp(0.22, -0.24, s);
        p.chestYaw = lerp(-0.75, 0.65, s);
        p.chestTiltZ = lerp(0.32, -0.5, s); // unmistakable deep sideways wedge lean!
        p.chestTiltX = 0.2;
        p.headYaw = lerp(0.65, -0.55, s);
        p.headTilt = 0.28; // head stays counter-angled over rear hip!
        p.browTilt = -0.38;
        p.mouthOpen = 0.1;
        // Front right arm folded TIGHT flat against chest; back left arm flung down-back!
        p.shRX = -1.15; p.shRZ = -0.35; p.elbR = -2.0;
        p.shLX = 0.62; p.shLZ = -0.95; p.elbL = -0.35;
        // Wide Bajiquan wedge stance: rear leg extended pushing, front knee bent deep!
        p.hipRX = -0.58; p.hipRZ = 0.48; p.kneeR = 0.98;
        p.hipLX = 0.32; p.hipLZ = -0.55; p.kneeL = 0.16;
        p.hairSwayZ = 0.48 * s;
        p.hairBounce = 0.08;
        shockwavePhase = c / 0.26;
        slamDust = clamp01(c / 0.22);
      } else if (c < 0.56) {
        // 2. Viral idol meme rhythmic double shoulder-pop shimmy (staying LOW & wide!)
        const u = (c - 0.28) / 0.28;
        const pop = Math.sin(u * Math.PI * 4);
        p.shiftX = lerp(0.62, 0.08, u) + pop * 0.1;
        p.hipY = 0.62 + Math.abs(pop) * 0.06;
        p.squash = 0.92 + Math.abs(pop) * 0.06;
        p.pelvisYaw = pop * 0.26;
        p.pelvisTiltZ = -pop * 0.14;
        p.chestYaw = -pop * 0.42; // sharp alternating shoulder whip!
        p.chestTiltZ = -pop * 0.24;
        p.chestTiltX = 0.22;
        p.headYaw = pop * 0.32;
        p.headTilt = pop * 0.16;
        p.browTilt = -0.26;
        p.mouthOpen = 0.075;
        // Both elbows bent tight near ribs popping aggressively with shoulders!
        p.shRX = -0.95 + pop * 0.35; p.shRZ = 0.22 - pop * 0.3; p.elbR = -1.75;
        p.shLX = -0.95 - pop * 0.35; p.shLZ = -0.22 - pop * 0.3; p.elbL = -1.75;
        p.hipRX = -0.44; p.hipRZ = 0.38; p.kneeR = 0.78;
        p.hipLX = -0.44; p.hipLZ = -0.38; p.kneeL = 0.78;
        p.hairSwayZ = -pop * 0.3;
      } else if (c < 0.84) {
        // 3. Mirror-side LEFT-SIDE DIAGONAL SHOULDER-CHECK (铁山靠·左靠!)
        const u = (c - 0.56) / 0.28;
        const s = easeOutBack(0, 0.45, u);
        p.shiftX = lerp(0.08, -0.62, s);
        p.shiftZ = 0.14 * s;
        p.hipY = 0.62;
        p.squash = 0.92;
        p.pelvisYaw = lerp(0.1, -0.42, s);
        p.pelvisTiltZ = lerp(-0.08, 0.24, s);
        p.chestYaw = lerp(0.2, -0.65, s);
        p.chestTiltZ = lerp(-0.1, 0.5, s); // deep lean LEFT!
        p.chestTiltX = 0.2;
        p.headYaw = lerp(-0.2, 0.55, s);
        p.headTilt = -0.28;
        p.browTilt = -0.38;
        p.mouthOpen = 0.1;
        // Front left arm folded TIGHT flat against chest; back right arm flung down-back!
        p.shLX = -1.15; p.shLZ = 0.35; p.elbL = -2.0;
        p.shRX = 0.62; p.shRZ = 0.95; p.elbR = -0.35;
        // Wide mirror wedge stance!
        p.hipLX = -0.58; p.hipLZ = -0.48; p.kneeL = 0.98;
        p.hipRX = 0.32; p.hipRZ = 0.55; p.kneeR = 0.16;
        p.hairSwayZ = -0.48 * s;
        p.hairBounce = 0.08;
        shockwavePhase = u / 0.9;
        slamDust = clamp01(u / 0.78);
      } else {
        // 4. Snappy recoil pivot right back into the right-side slam!
        const u = (c - 0.84) / 0.16;
        const pop = Math.sin(u * Math.PI);
        p.shiftX = lerp(-0.62, -0.52, u);
        p.hipY = 0.62 + pop * 0.08;
        p.pelvisYaw = -0.52;
        p.pelvisTiltZ = 0.22;
        p.chestYaw = -0.75;
        p.chestTiltZ = 0.32;
        p.chestTiltX = 0.2;
        p.headYaw = 0.65;
        p.browTilt = -0.34;
        p.shRX = -1.05; p.shRZ = -0.3; p.elbR = -1.9;
        p.shLX = -0.5; p.shLZ = -0.75; p.elbL = -1.1;
        p.hipLX = -0.52; p.hipLZ = -0.4; p.kneeL = 0.88;
        p.hipRX = 0.24; p.hipRZ = 0.42; p.kneeR = 0.55;
        p.hairSwayZ = -0.32;
      }

    } else if (pose === 'dribble_spin') {
      const c = (t % 2.8) / 2.8;
      if (c < 0.42) {
        const u = c / 0.42;
        const phase = (u * 2) % 1;
        const goingL = Math.floor(u * 2) % 2 === 0;
        const sw = Math.sin(u * Math.PI * 2);
        ballMode = 'crossover';
        ballParam = u * 2;
        ballSpinSpeed = 14;
        p.shiftX = -sw * 0.22;
        p.hipY = 0.68 + Math.abs(sw) * 0.06;
        p.squash = 0.94 + Math.abs(sw) * 0.05;
        p.pelvisYaw = -sw * 0.22;
        p.chestYaw = sw * 0.22;
        p.chestTiltX = 0.24;
        p.chestTiltZ = sw * 0.12;
        p.headPitch = -0.18;
        p.browTilt = -0.22;
        const activeR = goingL ? (1 - smooth(0, 0.45, phase)) : smooth(0.55, 1.0, phase);
        const activeL = goingL ? smooth(0.55, 1.0, phase) : (1 - smooth(0, 0.45, phase));
        p.shRX = lerp(-0.42, -0.95, activeR); p.shRZ = lerp(0.45, -0.05, activeR); p.elbR = lerp(-0.45, -0.82, activeR);
        p.shLX = lerp(-0.42, -0.95, activeL); p.shLZ = lerp(-0.45, 0.05, activeL); p.elbL = lerp(-0.45, -0.82, activeL);
        p.hipLX = -0.45; p.hipLZ = -0.24; p.kneeL = 0.72;
        p.hipRX = -0.45; p.hipRZ = 0.24; p.kneeR = 0.72;
        p.hairSwayZ = -sw * 0.16;
      } else if (c < 0.74) {
        const u = (c - 0.42) / 0.32;
        const spin = easeInOutQuart(u);
        const air = Math.sin(u * Math.PI);
        ballMode = 'holdR';
        ballSpinSpeed = 18;
        p.hipY = 0.78 + air * 0.44;
        p.squash = 0.96 + air * 0.12;
        p.pelvisYaw = spin * Math.PI * 2;
        p.chestYaw = air * 0.28;
        p.chestTiltX = 0.12;
        p.shRX = -0.85; p.shRZ = 0.58; p.elbR = -0.9;
        p.shLX = -0.75; p.shLZ = -0.95; p.elbL = -0.6;
        p.hipLX = -0.5 * air; p.hipLZ = -0.2; p.kneeL = 0.85 * air + 0.14;
        p.hipRX = 0.2 * air; p.hipRZ = 0.2; p.kneeR = 0.45 * air + 0.14;
        p.hairSwayZ = air * 0.34;
        p.hairBounce = air * 0.1;
        spinArcAlpha = air * 0.68;
      } else {
        const u = (c - 0.74) / 0.26;
        const dip = Math.sin(clamp01(u / 0.35) * Math.PI);
        ballMode = 'fingertipR';
        ballSpinSpeed = 24;
        p.hipY = 0.84 - dip * 0.2;
        p.squash = 1 - dip * 0.12;
        p.pelvisYaw = 0.12 * (1 - u);
        p.chestYaw = -0.08 * (1 - u);
        p.shRX = -2.25; p.shRZ = 0.38; p.elbR = -0.18;
        p.shLX = -0.35; p.shLZ = -0.64; p.elbL = -0.68;
        p.hipLX = -0.22 * dip; p.hipLZ = -0.16; p.kneeL = 0.16 + dip * 0.58;
        p.hipRX = -0.22 * dip; p.hipRZ = 0.16; p.kneeR = 0.16 + dip * 0.58;
        p.mouthOpen = 0.085;
        p.browLift = 0.025;
        spinArcAlpha = 0.22;
      }

    } else if (pose === 'shoot') {
      p.hipY = 0.88 + Math.sin(t * 4) * 0.02;
      p.chestTiltX = -0.08;
      p.headPitch = -0.22;
      p.shRX = -2.18; p.shRZ = 0.1; p.elbR = -0.22;
      p.shLX = -1.78; p.shLZ = -0.26; p.elbL = -0.32;
      p.hipLX = -0.12; p.hipLZ = -0.14; p.kneeL = 0.2;
      p.hipRX = -0.08; p.hipRZ = 0.14; p.kneeR = 0.16;

    } else if (pose === 'dance') {
      const bar = (t % 4.2) / 4.2;
      const beat = t * 5.6;
      if (bar > 0.68) {
        const u = (bar - 0.68) / 0.32;
        const air = Math.sin(u * Math.PI);
        p.pelvisYaw = easeInOutQuart(u) * Math.PI * 2;
        p.chestYaw = air * 0.25;
        p.hipY = 0.8 + air * 0.36;
        p.squash = 0.96 + air * 0.09;
        p.shLX = -1.0; p.shLZ = -0.95; p.elbL = -0.7;
        p.shRX = -1.0; p.shRZ = 0.95; p.elbR = -0.7;
        p.hipLX = -0.45 * air; p.hipLZ = -0.18; p.kneeL = 0.72 * air + 0.12;
        p.hipRX = 0.15 * air; p.hipRZ = 0.18; p.kneeR = 0.4 * air + 0.12;
        p.hairSwayZ = air * 0.3;
        spinArcAlpha = air * 0.5;
      } else {
        const sw = Math.sin(beat * 0.5);
        const dip = Math.abs(Math.sin(beat));
        p.shiftX = sw * 0.24;
        p.hipY = 0.74 + dip * 0.1;
        p.squash = 0.95 + dip * 0.06;
        p.pelvisYaw = sw * 0.3;
        p.pelvisTiltZ = sw * 0.12;
        p.chestYaw = -sw * 0.26;
        p.chestTiltZ = -sw * 0.14;
        p.chestTiltX = 0.06 + (1 - dip) * 0.06;
        p.headYaw = sw * 0.14;
        p.headTilt = -Math.sin(hairLagT * 2.8) * 0.1;
        p.browLift = 0.02;
        p.shLX = -0.65 + Math.sin(beat) * 0.58; p.shLZ = -0.62 - Math.abs(sw) * 0.34; p.elbL = -0.85 - Math.cos(beat) * 0.35;
        p.shRX = -0.65 - Math.sin(beat) * 0.58; p.shRZ = 0.62 + Math.abs(sw) * 0.34; p.elbR = -0.85 + Math.cos(beat) * 0.35;
        p.hipLX = -0.25 + sw * 0.2; p.hipLZ = -0.22; p.kneeL = 0.42 + (1 - dip) * 0.2;
        p.hipRX = -0.25 - sw * 0.2; p.hipRZ = 0.22; p.kneeR = 0.42 + (1 - dip) * 0.2;
        p.hairSwayZ = -Math.sin(hairLagT * 2.8) * 0.2;
        p.hairBounce = Math.sin(hairLagT * 5.6) * 0.05;
      }

    } else if (pose === 'sing') {
      const sway = Math.sin(t * 2.0);
      const belt = Math.sin(t * 5.0);
      p.shiftX = sway * 0.12;
      p.shiftZ = -0.18;
      p.hipY = 0.84 + Math.abs(belt) * 0.04;
      p.chestTiltX = -0.22 - Math.abs(belt) * 0.06;
      p.chestTiltZ = sway * 0.14;
      p.chestYaw = sway * 0.16;
      p.headPitch = -0.3 + belt * 0.08;
      p.headTilt = sway * 0.12;
      p.browLift = 0.032;
      p.browTilt = 0.14;
      p.shRX = -1.38 + belt * 0.06; p.shRZ = -0.24; p.elbR = -0.88;
      p.shLX = -2.25 + sway * 0.2; p.shLZ = -0.68; p.elbL = -0.35;
      p.hipLX = -0.18; p.hipLZ = -0.2; p.kneeL = 0.28;
      p.hipRX = 0.14; p.hipRZ = 0.18; p.kneeR = 0.16;
      p.mouthOpen = 0.16 + Math.abs(Math.sin(t * 9.5)) * 0.06;
      p.hairSwayZ = -Math.sin(hairLagT * 2.0) * 0.18;

    } else if (pose === 'rap') {
      const beat = t * 6.8;
      const pump = Math.sin(beat);
      p.shiftX = Math.sin(beat * 0.5) * 0.16;
      p.hipY = 0.65 + Math.abs(pump) * 0.09;
      p.squash = 0.9 + Math.abs(pump) * 0.08;
      p.pelvisYaw = -0.36;
      p.chestYaw = 0.18 + Math.sin(beat * 0.5) * 0.18;
      p.chestTiltX = 0.34 + pump * 0.08;
      p.headPitch = 0.12 + Math.sin(hairLagT * 6.8) * 0.2;
      p.browTilt = -0.32;
      p.shRX = -1.25 + pump * 0.14; p.shRZ = -0.2; p.elbR = -1.42;
      p.shLX = -1.05 + pump * 0.65; p.shLZ = -0.6; p.elbL = -1.05 - pump * 0.35;
      p.hipLX = -0.52; p.hipLZ = -0.32; p.kneeL = 0.85;
      p.hipRX = -0.38; p.hipRZ = 0.32; p.kneeR = 0.68;
      p.mouthOpen = 0.09 + Math.abs(Math.sin(t * 12)) * 0.05;
      p.hairBounce = Math.sin(hairLagT * 6.8) * 0.09;

    } else if (pose === 'eat') {
      const chew = Math.sin(t * 8.5);
      const foot = Math.sin(t * 6.0);
      p.hipY = 0.54 + Math.abs(chew) * 0.03;
      p.squash = 0.94 + Math.abs(chew) * 0.04;
      p.chestTiltX = 0.12 + chew * 0.06;
      p.chestTiltZ = Math.sin(t * 3.0) * 0.08;
      p.headPitch = 0.16 + chew * 0.1;
      p.browLift = 0.025;
      p.shRX = -1.35 + chew * 0.12; p.shRZ = -0.22; p.elbR = -1.38;
      p.shLX = -0.95; p.shLZ = -0.25; p.elbL = -0.9;
      p.hipLX = -1.35; p.hipLZ = -0.2; p.kneeL = 1.25 + foot * 0.18;
      p.hipRX = -1.35; p.hipRZ = 0.2; p.kneeR = 1.25 - foot * 0.18;
      p.mouthOpen = 0.09 + Math.abs(chew) * 0.07;
      p.hairBounce = chew * 0.04;

    } else if (pose === 'live') {
      const wave = Math.sin(t * 7.5);
      const bob = Math.sin(t * 3.2);
      p.shiftZ = 0.24;
      p.hipY = 0.84 + Math.abs(bob) * 0.05;
      p.chestTiltZ = -0.12 + wave * 0.06;
      p.headTilt = 0.14;
      p.browLift = 0.028;
      p.shLX = -2.45; p.shLZ = -0.58 + wave * 0.42; p.elbL = -0.35;
      p.shRX = -0.65; p.shRZ = 0.55; p.elbR = -1.1;
      p.hipLX = -0.14; p.hipLZ = -0.18; p.kneeL = 0.18;
      p.hipRX = 0.08; p.hipRZ = 0.18; p.kneeR = 0.14;
      p.mouthOpen = 0.085 + Math.abs(Math.sin(t * 6)) * 0.04;
      p.hairSwayZ = wave * 0.1;

    } else if (pose === 'tired') {
      const sigh = Math.sin(t * 1.6);
      p.hipY = 0.46 + sigh * 0.02;
      p.squash = 0.88 + sigh * 0.02;
      p.chestTiltX = 0.55 + sigh * 0.06;
      p.headPitch = 0.42;
      p.browTilt = 0.35;
      p.shLX = -0.25; p.shLZ = -0.28; p.elbL = -0.12;
      p.shRX = -0.25; p.shRZ = 0.28; p.elbR = -0.12;
      p.hipLX = -1.25; p.hipLZ = -0.24; p.kneeL = 1.45;
      p.hipRX = -1.25; p.hipRZ = 0.24; p.kneeR = 1.45;
      p.mouthOpen = 0.02;

    } else if (pose === 'superstar') {
      const groove = Math.sin(t * 3.5);
      p.hipY = 1.24 + Math.abs(Math.sin(t * 5.0)) * 0.1;
      p.pelvisYaw = groove * 0.35;
      p.chestYaw = groove * 0.18;
      p.chestTiltX = -0.12;
      p.browLift = 0.03;
      p.shLX = -2.35; p.shLZ = -0.78 + Math.sin(t * 4) * 0.1; p.elbL = -0.15;
      p.shRX = -2.35; p.shRZ = 0.78 - Math.sin(t * 4) * 0.1; p.elbR = -0.15;
      p.hipLX = -0.12; p.hipLZ = -0.24; p.kneeL = 0.12;
      p.hipRX = -0.12; p.hipRZ = 0.24; p.kneeR = 0.12;
      p.mouthOpen = 0.1;
      p.hairSwayZ = -groove * 0.14;

    } else {
      const sw = Math.sin(t * 1.8);
      ballMode = 'dribbleR';
      ballParam = t * 1.15;
      ballSpinSpeed = 5.0;
      const db = Math.abs(Math.sin(ballParam * Math.PI));
      p.shiftX = sw * 0.06;
      p.hipY = 0.82 + Math.sin(t * 2.3) * 0.025;
      p.pelvisTiltZ = -sw * 0.05;
      p.chestTiltZ = sw * 0.06;
      p.chestYaw = -sw * 0.1;
      p.headYaw = sw * 0.08;
      p.shRX = -0.68 + (1 - db) * 0.26; p.shRZ = 0.34; p.elbR = -0.72 + (1 - db) * 0.3;
      p.shLX = -0.16; p.shLZ = -0.28; p.elbL = -0.4;
      p.hipLX = -0.06; p.hipLZ = -0.14; p.kneeL = 0.14 + Math.max(0, sw) * 0.06;
      p.hipRX = -0.06; p.hipRZ = 0.14; p.kneeR = 0.14 + Math.max(0, -sw) * 0.06;
      p.hairSwayZ = -sw * 0.06;
    }

    return { pose: p, shockwavePhase, slamDust, spinArcAlpha, ballMode, ballParam, ballSpinSpeed };
  }

  function blendPose(cur, target, alpha) {
    const angleKeys = new Set(['pelvisYaw', 'chestYaw', 'headYaw']);
    Object.keys(target).forEach((k) => {
      if (angleKeys.has(k)) cur[k] = lerpAngle(cur[k], target[k], alpha);
      else cur[k] += (target[k] - cur[k]) * alpha;
    });
  }

  function drawBallWithTrail(r, inst, worldPos, radius, rotX, rotY, isNeonBall, maxLen = 14) {
    const hist = inst.trail;
    const last = hist[hist.length - 1];
    if (!last || Math.hypot(worldPos[0] - last.x, worldPos[1] - last.y, worldPos[2] - last.z) > 0.015) {
      hist.push({ x: worldPos[0], y: worldPos[1], z: worldPos[2], r: radius, rx: rotX, ry: rotY });
      if (hist.length > maxLen) hist.shift();
    }
    const n = hist.length;
    for (let i = 0; i < n - 1; i++) {
      const bp = hist[i];
      const frac = (i + 1) / n;
      const gScale = bp.r * (0.4 + frac * 0.56);
      let gm = M4.scale(M4.rotateX(M4.rotateY(M4.translate(M4.identity(), bp.x, bp.y, bp.z), bp.ry), bp.rx), gScale, gScale, gScale);
      const col = isNeonBall ? (frac > 0.55 ? '#2de2e6' : '#ff4d7d') : (frac > 0.55 ? '#ffd166' : '#ff7b29');
      r.draw('sphere', gm, { color: col, emissive: col, alpha: frac * frac * 0.48, unlit: true, additive: true });
    }
    let bm = M4.scale(M4.rotateX(M4.rotateY(M4.translate(M4.identity(), worldPos[0], worldPos[1], worldPos[2]), rotY), rotX), radius, radius, radius);
    r.draw('sphere', bm, {
      tex: isNeonBall ? 'ballNeon' : 'ballClassic',
      color: '#ffffff', emissive: isNeonBall ? '#261447' : '#000000', shininess: isNeonBall ? 95 : 42
    });
  }

  function drawCharacter(r, opts = {}) {
    const t = opts.time || 0;
    const poseName = opts.pose || 'idle';
    const eq = opts.equipped || { outfit: 'outfit_suspenders', ball: 'ball_classic', mic: 'mic_practice', glasses: false, crown: false };
    const px = opts.x || 0, py = opts.y || 0, pz = opts.z || 0;
    const yaw = opts.yaw || 0, sc = opts.scale || 1;
    const hideBall = !!opts.hideBall;
    const trailKey = opts.trailKey || 'stage';

    const inst = getInst(trailKey);
    const dt = inst.lastT === null ? 0.016 : Math.min(0.06, Math.max(0.001, t - inst.lastT));
    inst.lastT = t;

    const target = computeTargetPose(poseName, t);
    if (!inst.poseState) inst.poseState = { ...target.pose };
    else blendPose(inst.poseState, target.pose, 1 - Math.exp(-13.5 * dt));
    const p = inst.poseState;

    const isNeon = eq.outfit === 'outfit_neon';
    const isChamp = eq.outfit === 'outfit_champion';
    const isNeonBall = eq.ball === 'ball_neon';
    const isGoldMic = eq.mic === 'mic_gold';

    const shirtCol = isChamp ? '#ffd166' : isNeon ? '#232b5e' : '#f4f7ff';
    const shirtEmi = isNeon ? '#0c163a' : '#000000';
    const pantsCol = isChamp ? '#1b2038' : isNeon ? '#141834' : '#23283f';
    const strapCol = isChamp ? '#ff4d7d' : isNeon ? '#2de2e6' : '#181c2b';
    const strapEmi = isNeon ? '#0b4a52' : '#000000';
    const accentCol = isChamp ? '#ff8533' : isNeon ? '#ff4d7d' : '#ffd166';
    const skinCol = '#ffd9c2';
    const hairCol = isChamp ? '#e2e8fa' : '#a0abbf';
    const hairDark = isChamp ? '#bbc5e0' : '#7b869c';

    const blinkCycle = t % 3.4;
    const isBlinking = poseName !== 'tired' && blinkCycle > 3.24;

    const root = M4.scale(M4.rotateY(M4.translate(M4.identity(), px, py, pz), yaw), sc, sc, sc);

    // Ground contact shadow
    const airRatio = Math.max(0, (p.hipY - 0.85) * 0.65);
    const shScale = Math.max(0.55, 1 - airRatio * 0.35);
    r.draw('sphere', M4.scale(M4.translate(root, p.shiftX, 0.015, p.shiftZ), 1.18 * shScale, 0.02, 0.82 * shScale), {
      color: '#000000', alpha: Math.max(0.18, 0.45 - airRatio * 0.2), unlit: true
    });

    // PELVIS (sculpted roundedBox shorts!)
    let pelvis = M4.translate(root, p.shiftX, p.hipY, p.shiftZ);
    pelvis = M4.rotateY(pelvis, p.pelvisYaw);
    pelvis = M4.rotateX(pelvis, p.pelvisTiltX);
    pelvis = M4.rotateZ(pelvis, p.pelvisTiltZ);
    const invSq = 1 / Math.sqrt(Math.max(0.75, p.squash));
    pelvis = M4.scale(pelvis, invSq, p.squash, invSq);

    r.draw('roundedBox', M4.scale(M4.translate(pelvis, 0, -0.02, 0), 0.78, 0.36, 0.5), { color: pantsCol, shininess: 22 });
    // Crisp waist belt trim + gleaming buckle
    r.draw('roundedBox', M4.scale(M4.translate(pelvis, 0, 0.12, 0), 0.8, 0.08, 0.52), { color: '#141729', shininess: 35 });
    r.draw('roundedBox', M4.scale(M4.translate(pelvis, 0, 0.12, 0.265), 0.15, 0.1, 0.05), { color: accentCol, emissive: '#4d3300', shininess: 110 });

    // Smooth CAPSULE Legs + cuffed hem + detailed multi-part sneaker!
    function drawLeg(sideX, hipX, hipZ, kneeX) {
      let hip = M4.translate(pelvis, sideX, -0.14, 0);
      hip = M4.rotateX(hip, hipX);
      hip = M4.rotateZ(hip, hipZ);
      r.draw('capsule', M4.scale(M4.translate(hip, 0, -0.155, 0), 0.26 / CAP_D, 0.38, 0.26 / CAP_D), { color: pantsCol, shininess: 20 });
      let knee = M4.translate(hip, 0, -0.31, 0);
      knee = M4.rotateX(knee, kneeX);
      r.draw('capsule', M4.scale(M4.translate(knee, 0, -0.15, 0), 0.23 / CAP_D, 0.36, 0.23 / CAP_D), { color: pantsCol, shininess: 20 });
      // White sock ankle cuff
      r.draw('cylinder', M4.scale(M4.translate(knee, 0, -0.27, 0), 0.22, 0.09, 0.22), { color: '#eef2ff', shininess: 15 });
      let ankle = M4.translate(knee, 0, -0.3, 0);
      ankle = M4.rotateX(ankle, -Math.min(0.45, (hipX + kneeX) * 0.55));
      // Sculpted rounded sneaker upper + toe cap + sole + heel stripe!
      r.draw('roundedBox', M4.scale(M4.translate(ankle, 0, -0.02, 0.08), 0.29, 0.15, 0.44), { color: '#f7f9ff', shininess: 52 });
      r.draw('sphere', M4.scale(M4.translate(ankle, 0, -0.03, 0.25), 0.26, 0.12, 0.22), { color: '#ffffff', shininess: 65 });
      r.draw('roundedBox', M4.scale(M4.translate(ankle, 0, -0.09, 0.09), 0.31, 0.07, 0.46), { color: accentCol, emissive: isNeon ? '#331020' : '#000', shininess: 38 });
      r.draw('roundedBox', M4.scale(M4.translate(ankle, 0, -0.01, -0.12), 0.26, 0.08, 0.08), { color: accentCol, shininess: 40 });
    }
    drawLeg(-0.2, p.hipLX, p.hipLZ, p.kneeL);
    drawLeg(0.2, p.hipRX, p.hipRZ, p.kneeR);

    // SPINE / CHEST (sculpted pillowy roundedBox shirt/jacket!)
    let chest = M4.translate(pelvis, 0, 0.12, 0);
    chest = M4.rotateY(chest, p.chestYaw);
    chest = M4.rotateX(chest, p.chestTiltX);
    chest = M4.rotateZ(chest, p.chestTiltZ);

    r.draw('roundedBox', M4.scale(M4.translate(chest, 0, 0.3, 0), 0.82, 0.68, 0.48), { color: shirtCol, emissive: shirtEmi, shininess: isChamp ? 68 : 28 });
    // Sculpted shirt collar ring + button placket!
    r.draw('torus', M4.scale(M4.translate(chest, 0, 0.61, 0), 0.44, 0.42, 0.38), { color: shirtCol, shininess: 22 });
    r.draw('roundedBox', M4.scale(M4.translate(chest, 0, 0.3, 0.24), 0.07, 0.56, 0.04), { color: isNeon ? '#2de2e6' : '#dfe5f5', emissive: isNeon ? '#0f5c64' : '#000', shininess: 40 });
    [0.44, 0.3, 0.16].forEach((by) => {
      r.draw('sphere', M4.scale(M4.translate(chest, 0, by, 0.26), 0.042, 0.042, 0.03), { color: isChamp ? '#ff4d7d' : '#7f89a6', shininess: 70 });
    });
    if (isNeon) {
      r.draw('roundedBox', M4.scale(M4.translate(chest, 0, 0.42, 0.24), 0.66, 0.06, 0.04), { color: '#2de2e6', emissive: '#2de2e6', unlit: true });
    }
    if (isChamp) {
      r.draw('star', M4.scale(M4.translate(chest, 0, 0.38, 0.26), 0.28, 0.28, 0.14), { color: '#ff4d7d', emissive: '#881b38', shininess: 80 });
    }

    // Real 3D Suspenders Straps wrapping cleanly around sculpted torso
    [-0.21, 0.21].forEach((sx) => {
      r.draw('roundedBox', M4.scale(M4.translate(chest, sx, 0.3, 0.245), 0.095, 0.64, 0.045), { color: strapCol, emissive: strapEmi, shininess: 38 });
      r.draw('roundedBox', M4.scale(M4.translate(chest, sx, 0.3, -0.245), 0.095, 0.64, 0.045), { color: strapCol, emissive: strapEmi, shininess: 38 });
      r.draw('roundedBox', M4.scale(M4.translate(chest, sx, 0.62, 0), 0.095, 0.055, 0.5), { color: strapCol, emissive: strapEmi, shininess: 38 });
      // Metallic clasp buckle
      r.draw('roundedBox', M4.scale(M4.translate(chest, sx, 0.06, 0.265), 0.11, 0.09, 0.05), { color: accentCol, emissive: '#4d3300', shininess: 110 });
    });

    // Smooth CAPSULE Arms + shirt sleeve cuff + wrist/hand!
    function drawArm(sideX, shX, shZ, elbX) {
      let sh = M4.translate(chest, sideX, 0.5, 0);
      sh = M4.rotateX(sh, shX);
      sh = M4.rotateZ(sh, shZ);
      r.draw('capsule', M4.scale(M4.translate(sh, 0, -0.155, 0), 0.22 / CAP_D, 0.39, 0.22 / CAP_D), { color: shirtCol, emissive: shirtEmi, shininess: 24 });
      let elb = M4.translate(sh, 0, -0.32, 0);
      elb = M4.rotateX(elb, elbX);
      r.draw('capsule', M4.scale(M4.translate(elb, 0, -0.15, 0), 0.185 / CAP_D, 0.35, 0.185 / CAP_D), { color: shirtCol, emissive: shirtEmi, shininess: 22 });
      // Sleeve trim cuff
      r.draw('cylinder', M4.scale(M4.translate(elb, 0, -0.25, 0), 0.205, 0.06, 0.205), { color: accentCol, shininess: 50 });
      let hand = M4.translate(elb, 0, -0.33, 0);
      r.draw('sphere', M4.scale(hand, 0.2, 0.2, 0.2), { color: skinCol, shininess: 18 });
      return { sh, hand };
    }
    const armL = drawArm(-0.5, p.shLX, p.shLZ, p.elbL);
    const armR = drawArm(0.5, p.shRX, p.shRZ, p.elbR);

    // Handheld Microphone (sing/rap/superstar)
    if (poseName === 'sing' || poseName === 'rap' || poseName === 'superstar') {
      r.draw('capsule', M4.scale(M4.rotateX(M4.translate(armR.hand, 0, -0.02, 0.12), 1.2), 0.08 / CAP_D, 0.34, 0.08 / CAP_D), { color: '#242942', shininess: 70 });
      r.draw('torus', M4.scale(M4.rotateX(M4.translate(armR.hand, 0, 0.02, 0.22), 1.2), 0.12, 0.18, 0.12), { color: accentCol, shininess: 100 });
      r.draw('sphere', M4.scale(M4.translate(armR.hand, 0, 0.04, 0.27), 0.18, 0.18, 0.18), {
        color: isGoldMic ? '#ffd166' : '#cfd7ee', emissive: isGoldMic ? '#664000' : '#000', shininess: 130
      });
    }

    // Sculpted juicy roast chicken drumstick (eat)
    if (poseName === 'eat') {
      r.draw('capsule', M4.scale(M4.rotateX(M4.translate(armR.hand, 0, 0, 0.1), 1.25), 0.07 / CAP_D, 0.28, 0.07 / CAP_D), { color: '#f7efe3', shininess: 12 });
      [-0.04, 0.04].forEach((kx) => {
        r.draw('sphere', M4.scale(M4.translate(armR.hand, kx, -0.04, -0.02), 0.07, 0.07, 0.07), { color: '#f7efe3', shininess: 12 });
      });
      r.draw('sphere', M4.scale(M4.translate(armR.hand, 0, 0.05, 0.25), 0.28, 0.24, 0.34), { color: '#c96214', emissive: '#3b1900', shininess: 75 });
      r.draw('sphere', M4.scale(M4.translate(armR.hand, -0.06, 0.1, 0.28), 0.12, 0.07, 0.14), { color: '#ffad4d', alpha: 0.55, unlit: true });
    }

    // NECK & SCULPTED HEAD
    r.draw('capsule', M4.scale(M4.translate(chest, 0, 0.72, 0), 0.22 / CAP_D, 0.26, 0.22 / CAP_D), { color: skinCol, shininess: 16 });
    let head = M4.translate(chest, 0, 1.08, 0);
    head = M4.rotateY(head, p.headYaw);
    head = M4.rotateX(head, p.headPitch);
    head = M4.rotateZ(head, p.headTilt);

    r.draw('sphere', M4.scale(head, 0.78, 0.76, 0.72), { color: skinCol, shininess: 18 });
    // Tiny cute nose button
    r.draw('sphere', M4.scale(M4.translate(head, 0, -0.03, 0.36), 0.08, 0.065, 0.07), { color: '#f7c1a6', shininess: 18 });
    // Sculpted ears + pink inner ear
    [-0.39, 0.39].forEach((ex) => {
      r.draw('sphere', M4.scale(M4.translate(head, ex, -0.02, 0), 0.14, 0.19, 0.12), { color: '#f5c5aa', shininess: 14 });
      r.draw('sphere', M4.scale(M4.translate(head, ex * 0.99, -0.02, 0.05), 0.07, 0.11, 0.05), { color: '#f09ba8', shininess: 10 });
    });
    // Soft blush
    [-0.21, 0.21].forEach((cx) => {
      r.draw('sphere', M4.scale(M4.translate(head, cx, -0.09, 0.32), 0.14, 0.07, 0.05), { color: '#ff8da6', alpha: 0.55, unlit: true });
    });
    // Expressive eyes
    [-0.135, 0.135].forEach((ex) => {
      const eyeH = (poseName === 'tired' || isBlinking) ? 0.025 : 0.115;
      r.draw('sphere', M4.scale(M4.translate(head, ex, 0.03, 0.34), 0.095, eyeH, 0.055), { color: '#181a28', shininess: 95 });
      if (poseName !== 'tired' && !isBlinking) {
        r.draw('sphere', M4.scale(M4.translate(head, ex + 0.024, 0.064, 0.368), 0.036, 0.036, 0.02), { color: '#ffffff', unlit: true });
        r.draw('sphere', M4.scale(M4.translate(head, ex - 0.02, 0.005, 0.366), 0.018, 0.018, 0.015), { color: '#dff8ff', unlit: true });
      }
      // Sculpted expressive 3D Eyebrows!
      const side = ex > 0 ? 1 : -1;
      const bTilt = p.browTilt * -side;
      r.draw('roundedBox', M4.scale(M4.rotateZ(M4.translate(head, ex, 0.145 + p.browLift, 0.345), bTilt), 0.16, 0.036, 0.045), { color: hairDark, shininess: 18 });
    });
    // Mouth
    r.draw('sphere', M4.scale(M4.translate(head, 0, -0.15, 0.335), 0.15, p.mouthOpen, 0.05), {
      color: poseName === 'sing' || poseName === 'tieshankao' ? '#8c283e' : '#c0555e', shininess: 12
    });

    // Multi-layered fluffy silver-grey center-part hair
    let hairPivot = M4.translate(head, 0, 0.12 + p.hairBounce * 0.35, -0.04);
    hairPivot = M4.rotateZ(hairPivot, p.hairSwayZ * 0.32);
    r.draw('sphere', M4.scale(M4.translate(hairPivot, 0, 0, -0.04), 0.86, 0.72, 0.76), { color: hairCol, shininess: 34 });
    // Center-part seam shadow line
    r.draw('roundedBox', M4.scale(M4.translate(hairPivot, 0, 0.28, 0.2), 0.04, 0.16, 0.36), { color: hairDark, shininess: 12 });
    // Left & right sweeping curtain bangs (layered!)
    r.draw('sphere', M4.scale(M4.rotateY(M4.rotateZ(M4.translate(hairPivot, -0.23, 0.15, 0.17), 0.44 + p.hairSwayZ * 0.2), -0.18), 0.5, 0.34, 0.56), { color: hairCol, shininess: 40 });
    r.draw('sphere', M4.scale(M4.rotateY(M4.rotateZ(M4.translate(hairPivot, 0.23, 0.15, 0.17), -0.44 + p.hairSwayZ * 0.2), 0.18), 0.5, 0.34, 0.56), { color: hairCol, shininess: 40 });
    r.draw('sphere', M4.scale(M4.rotateZ(M4.translate(hairPivot, -0.34, 0.06, 0.22), 0.3 + p.hairSwayZ * 0.25), 0.22, 0.3, 0.3), { color: hairCol, shininess: 35 });
    r.draw('sphere', M4.scale(M4.rotateZ(M4.translate(hairPivot, 0.34, 0.06, 0.22), -0.3 + p.hairSwayZ * 0.25), 0.22, 0.3, 0.3), { color: hairCol, shininess: 35 });
    [-0.37, 0.37].forEach((sx) => {
      const zTilt = (sx > 0 ? -0.18 : 0.18) + p.hairSwayZ * 0.32;
      r.draw('sphere', M4.scale(M4.rotateZ(M4.translate(hairPivot, sx, 0.0, 0.08), zTilt), 0.24, 0.44, 0.42), { color: hairCol, shininess: 30 });
    });

    // Optional 3D Laser Sunglasses
    if (eq.glasses || poseName === 'rap') {
      [-0.145, 0.145].forEach((gx) => {
        r.draw('roundedBox', M4.scale(M4.translate(head, gx, 0.035, 0.375), 0.24, 0.14, 0.05), { color: '#11182c', emissive: '#0a4a55', shininess: 130 });
        r.draw('roundedBox', M4.scale(M4.translate(head, gx, 0.035, 0.365), 0.26, 0.16, 0.04), { color: '#ffd166', emissive: '#382200', shininess: 100 });
      });
      r.draw('roundedBox', M4.scale(M4.translate(head, 0, 0.06, 0.38), 0.1, 0.03, 0.03), { color: '#ffd166', shininess: 100 });
    }

    // Optional 3D Golden Crown
    if (eq.crown || opts.forceCrown) {
      r.draw('torus', M4.scale(M4.translate(head, 0, 0.48, 0.02), 0.56, 0.16, 0.56), { color: '#ffd166', emissive: '#5a3800', shininess: 130 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        r.draw('cone', M4.scale(M4.translate(head, Math.cos(a) * 0.22, 0.58, 0.02 + Math.sin(a) * 0.22), 0.12, 0.22, 0.12), { color: '#ffd166', emissive: '#5a3800', shininess: 120 });
        r.draw('sphere', M4.scale(M4.translate(head, Math.cos(a) * 0.22, 0.7, 0.02 + Math.sin(a) * 0.22), 0.075, 0.075, 0.075), {
          color: i % 2 === 0 ? '#ff4d7d' : '#2de2e6', emissive: i % 2 === 0 ? '#ff4d7d' : '#2de2e6', unlit: true
        });
      }
    }

    // 铁山靠 EXPLOSIVE SHOULDER-CHECK VFX (switches side cleanly with alternating slams!)
    if (poseName === 'tieshankao' && target.shockwavePhase >= 0 && target.shockwavePhase <= 1) {
      const slamRight = p.shiftX >= 0;
      const shRef = slamRight ? armR.sh : armL.sh;
      const dir = slamRight ? 1 : -1;
      const shW = mulPoint(shRef, dir * 0.2, 0.02, 0.04);
      const sp = target.shockwavePhase;
      const swScale = 0.55 + sp * 2.1;
      const swAlpha = (1 - sp) * 0.85;
      r.draw('ringThin', M4.scale(M4.rotateZ(M4.translate(M4.identity(), shW[0], shW[1], shW[2]), Math.PI / 2), swScale, 0.24, swScale), {
        color: '#ffd166', emissive: '#ff8533', alpha: swAlpha, unlit: true, additive: true
      });
      // Clean comic wind-streak cones sweeping outward in the slam direction!
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const dist = 0.26 + sp * 0.78;
        let st = M4.translate(M4.identity(), shW[0] + dir * (0.12 + sp * 0.36), shW[1] + Math.sin(a) * dist, shW[2] + Math.cos(a) * dist);
        st = M4.rotateZ(st, -dir * Math.PI / 2);
        st = M4.scale(st, 0.09, 0.45 + sp * 0.28, 0.09);
        r.draw('cone', st, { color: i % 2 === 0 ? '#fff2a6' : '#ff6b3d', emissive: '#ff9933', alpha: swAlpha, unlit: true, additive: true });
      }
      // Ground stomp shock ring under the planted sliding foot!
      r.draw('ringThin', M4.scale(M4.translate(root, p.shiftX + dir * 0.38, 0.04, p.shiftZ), 0.55 + sp * 1.6, 0.25, 0.55 + sp * 1.6), {
        color: '#ffe29a', emissive: '#ff8533', alpha: swAlpha * 0.85, unlit: true, additive: true
      });
    }
    if (poseName === 'tieshankao' && target.slamDust > 0.05) {
      const dir = p.shiftX >= 0 ? 1 : -1;
      for (let i = 0; i < 4; i++) {
        const dx = p.shiftX - dir * (0.45 + i * 0.2 + target.slamDust * 0.28);
        const dy = 0.1 + target.slamDust * 0.18 + (i % 2) * 0.06;
        r.draw('sphere', M4.scale(M4.translate(root, dx, dy, (i - 1.5) * 0.14), 0.2 + target.slamDust * 0.14, 0.16, 0.2 + target.slamDust * 0.14), {
          color: '#ffe8cc', alpha: target.slamDust * 0.46, unlit: true
        });
      }
    }

    // Tornado spin rings
    if (target.spinArcAlpha > 0.05) {
      const pc = mulPoint(pelvis, 0, 0.25, 0);
      r.draw('ringThin', M4.scale(M4.rotateX(M4.translate(M4.identity(), pc[0], pc[1], pc[2]), 0.22), 2.2 * sc, 0.25, 2.2 * sc), {
        color: '#2de2e6', emissive: '#2de2e6', alpha: target.spinArcAlpha, unlit: true, additive: true
      });
      r.draw('ringThin', M4.scale(M4.rotateX(M4.translate(M4.identity(), pc[0], pc[1] - 0.36 * sc, pc[2]), -0.2), 1.85 * sc, 0.25, 1.85 * sc), {
        color: '#ffd166', emissive: '#ffd166', alpha: target.spinArcAlpha * 0.85, unlit: true, additive: true
      });
    }

    // Hand-synced 3D Basketball
    if (!hideBall && target.ballMode !== 'none') {
      const hR = mulPoint(armR.hand, 0, 0, 0);
      const hL = mulPoint(armL.hand, 0, 0, 0);
      const rBall = BALL_R * sc;
      const floorY = py + rBall;
      let ballWorld = null;
      if (target.ballMode === 'holdR') ballWorld = mulPoint(armR.hand, 0.16, 0.04, 0.24);
      else if (target.ballMode === 'holdL') ballWorld = mulPoint(armL.hand, -0.22, 0.02, 0.26);
      else if (target.ballMode === 'fingertipR') ballWorld = [hR[0], hR[1] + rBall + 0.08 * sc, hR[2]];
      else if (target.ballMode === 'dribbleR') {
        const frac = Math.abs(Math.sin(target.ballParam * Math.PI));
        ballWorld = [hR[0], lerp(floorY, Math.max(floorY + 0.05, hR[1] - rBall - 0.04 * sc), frac), hR[2]];
      } else if (target.ballMode === 'dribbleL') {
        const frac = Math.abs(Math.sin(target.ballParam * Math.PI));
        ballWorld = [hL[0], lerp(floorY, Math.max(floorY + 0.05, hL[1] - rBall - 0.04 * sc), frac), hL[2]];
      } else if (target.ballMode === 'crossover') {
        const u = target.ballParam % 2;
        const seg = u < 1 ? u : u - 1;
        const from = u < 1 ? hR : hL;
        const to = u < 1 ? hL : hR;
        const mid = [(from[0] + to[0]) * 0.5, floorY, (from[2] + to[2]) * 0.5];
        if (seg < 0.5) {
          const k = seg / 0.5;
          ballWorld = [lerp(from[0], mid[0], k), lerp(Math.max(floorY + 0.08, from[1] - rBall), mid[1], k * k), lerp(from[2], mid[2], k)];
        } else {
          const k = (seg - 0.5) / 0.5;
          ballWorld = [lerp(mid[0], to[0], k), lerp(mid[1], Math.max(floorY + 0.08, to[1] - rBall), 1 - (1 - k) * (1 - k)), lerp(mid[2], to[2], k)];
        }
      }
      if (ballWorld) drawBallWithTrail(r, inst, ballWorld, 0.44 * sc, t * (target.ballSpinSpeed * 0.55), t * target.ballSpinSpeed, isNeonBall, 14);
    } else if (hideBall) {
      inst.trail.length = 0;
    }
  }

  /* ---------- Full Concert Arena Scene + Sculpted Action Props ---------- */
  function drawStageScene(r, opts = {}) {
    const t = opts.time || 0;
    const pose = opts.pose || 'idle';
    const equipped = opts.equipped || {};
    const yaw = opts.camYaw || 0;
    const pitch = opts.camPitch !== undefined ? opts.camPitch : 0.24;
    const dist = opts.camDist || 5.4;
    const lights = opts.lights || ['#ff4d7d', '#2de2e6'];

    const target = [0, 1.38, 0];
    const eye = [
      target[0] + Math.sin(yaw) * Math.cos(pitch) * dist,
      target[1] + Math.sin(pitch) * dist,
      target[2] + Math.cos(yaw) * Math.cos(pitch) * dist
    ];

    r.begin('#0a0d20', eye, target, 42, {
      p1: [-3.4 + Math.sin(t * 1.1) * 1.2, 4.6, 2.4], c1: lights[0],
      p2: [3.4 + Math.cos(t * 1.0) * 1.2, 4.6, 2.4], c2: lights[1]
    });

    // Main circular LED stage deck
    r.draw('cylinder', M4.scale(M4.translate(M4.identity(), 0, -0.18, 0), 6.2, 0.36, 6.2), { tex: 'stageFloor', color: '#cfd6ff', shininess: 85 });
    r.draw('cylinder', M4.scale(M4.translate(M4.identity(), 0, -0.52, 0), 6.9, 0.38, 6.9), { color: '#141736', shininess: 40 });
    r.draw('ringThin', M4.scale(M4.rotateY(M4.translate(M4.identity(), 0, 0.02, 0), t * 0.45), 3.2, 0.3, 3.2), { color: '#ffd166', emissive: '#ffd166', unlit: true });
    r.draw('ringThin', M4.scale(M4.rotateY(M4.translate(M4.identity(), 0, 0.02, 0), -t * 0.3), 4.8, 0.25, 4.8), { color: lights[0], emissive: lights[0], unlit: true });

    [-3.4, 3.4].forEach((tx, idx) => {
      r.draw('roundedBox', M4.scale(M4.translate(M4.identity(), tx, 2.3, -2.5), 0.26, 5.2, 0.26), { color: '#242947', shininess: 60 });
      r.draw('roundedBox', M4.scale(M4.translate(M4.identity(), tx, 2.3, -2.35), 0.09, 4.6, 0.07), { color: lights[idx], emissive: lights[idx], unlit: true });
    });
    r.draw('roundedBox', M4.scale(M4.translate(M4.identity(), 0, 4.75, -2.5), 7.2, 0.28, 0.28), { color: '#242947', shininess: 60 });

    r.draw('ringThin', M4.scale(M4.rotateY(M4.rotateX(M4.translate(M4.identity(), 0, 2.2, -2.15), Math.PI / 2), t * 0.5), 3.4, 0.3, 3.4), { color: lights[1], emissive: lights[1], unlit: true });

    // Crowd glowsticks
    for (let i = 0; i < 16; i++) {
      const a = Math.PI + (i / 15) * Math.PI;
      const rad = 5.4 + (i % 2) * 0.6;
      const gx = Math.cos(a) * rad, gz = Math.sin(a) * rad - 0.8;
      const gy = -0.35 + Math.sin(t * 5.2 + i * 0.9) * 0.16;
      const gc = i % 3 === 0 ? '#ffd166' : i % 3 === 1 ? '#ff4d7d' : '#2de2e6';
      r.draw('capsule', M4.scale(M4.rotateZ(M4.translate(M4.identity(), gx, gy, gz), Math.sin(t * 4.5 + i) * 0.25), 0.07 / CAP_D, 0.58, 0.07 / CAP_D), { color: gc, emissive: gc, unlit: true });
    }

    // Subtle sculpted 3D stars floating around arena
    for (let i = 0; i < 10; i++) {
      const a = t * 0.5 + (i / 10) * Math.PI * 2;
      const rad = 2.2 + (i % 2) * 0.9;
      const py = 0.9 + ((t * 0.35 + i * 0.63) % 3.2);
      const sc = i % 3 === 0 ? '#ffd166' : i % 3 === 1 ? lights[0] : lights[1];
      r.draw('star', M4.scale(M4.rotateY(M4.translate(M4.identity(), Math.cos(a) * rad, py, Math.sin(a) * rad), t * 2.2 + i), 0.24, 0.24, 0.22), { color: sc, emissive: sc, unlit: true });
    }

    [-1, 1].forEach((side, idx) => {
      let beam = M4.translate(M4.identity(), side * 3.1, 4.55, -0.4);
      beam = M4.rotateZ(beam, side * (0.48 + Math.sin(t * 1.15 + idx) * 0.14));
      beam = M4.rotateX(beam, 0.12);
      beam = M4.translate(beam, 0, -2.5, 0);
      beam = M4.scale(beam, 2.4, 5.2, 2.4);
      r.draw('openCone', beam, { color: lights[idx], alpha: 0.1, unlit: true, additive: true });
    });

    drawCharacter(r, {
      time: t, pose, equipped,
      forceCrown: opts.forceCrown,
      x: 0, y: 0, z: 0, yaw: opts.charYaw || 0, scale: 1.02,
      trailKey: opts.trailKey || 'stage'
    });

    // === UNMISTAKABLE SCULPTED 3D POSE PROPS ===
    if (pose === 'sing') {
      // Tripod boom mic stand + sculpted 3D music notes!
      r.draw('cylinder', M4.scale(M4.translate(M4.identity(), 0.24, 0.05, 0.68), 0.62, 0.07, 0.62), { color: '#242942', shininess: 95 });
      r.draw('capsule', M4.scale(M4.translate(M4.identity(), 0.24, 0.88, 0.68), 0.06 / CAP_D, 1.72, 0.06 / CAP_D), { color: '#e2e8fa', shininess: 130 });
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.65 + i * 0.25) % 1;
        const nx = (i % 2 === 0 ? -1.15 : 1.15) + Math.sin(t * 2 + i) * 0.25;
        drawMusicNote(r, nx, 0.8 + ph * 2.5, 0.2, 0.42, t * 2 + i, i % 2 === 0 ? '#ff5d8f' : '#ffd166');
      }
      for (let i = 0; i < 2; i++) {
        const ph = (t * 0.7 + i * 0.5) % 1;
        r.draw('ringThin', M4.scale(M4.translate(M4.identity(), 0, 1.5 + ph * 1.9, 0), 1.4 + ph * 2.4, 0.2, 1.4 + ph * 2.4), {
          color: '#ff5d8f', emissive: '#ff5d8f', alpha: (1 - ph) * 0.72, unlit: true, additive: true
        });
      }

    } else if (pose === 'dance') {
      // Multi-block gradient LED Equalizer towers!
      [-2.3, -1.5, -0.7, 0.7, 1.5, 2.3].forEach((ex, i) => {
        const blocks = 2 + Math.floor(Math.abs(Math.sin(t * 7.2 + i * 0.9)) * 6);
        for (let b = 0; b < blocks; b++) {
          const col = b < 2 ? '#38e59d' : b < 4 ? '#2de2e6' : b < 6 ? '#9b72ff' : '#ff4d7d';
          r.draw('roundedBox', M4.scale(M4.translate(M4.identity(), ex, 0.22 + b * 0.4, -1.8), 0.48, 0.3, 0.36), { color: col, emissive: col, unlit: true });
        }
      });

    } else if (pose === 'rap') {
      // Detailed twin studio Boombox / Subwoofer speaker cabinets!
      const thump = 1 + Math.abs(Math.sin(t * 6.8)) * 0.14;
      [-2.15, 2.15].forEach((sx) => {
        r.draw('roundedBox', M4.scale(M4.translate(M4.identity(), sx, 0.95, -0.55), 1.02 * thump, 1.82 * thump, 0.76), { color: '#1b203a', shininess: 65 });
        r.draw('torus', M4.scale(M4.rotateX(M4.translate(M4.identity(), sx, 0.62, -0.15), Math.PI / 2), 0.62 * thump, 0.42, 0.62 * thump), { color: '#2de2e6', emissive: '#2de2e6', unlit: true });
        r.draw('sphere', M4.scale(M4.translate(M4.identity(), sx, 0.62, -0.18), 0.3 * thump, 0.3 * thump, 0.14), { color: '#0d1024', shininess: 80 });
        r.draw('torus', M4.scale(M4.rotateX(M4.translate(M4.identity(), sx, 1.38, -0.15), Math.PI / 2), 0.4 * thump, 0.36, 0.4 * thump), { color: '#ffd166', emissive: '#ffd166', unlit: true });
        r.draw('sphere', M4.scale(M4.translate(M4.identity(), sx, 1.38, -0.18), 0.2 * thump, 0.2 * thump, 0.12), { color: '#0d1024', shininess: 80 });
      });

    } else if (pose === 'eat') {
      // Proper dining table + wide ceramic rimmed bowl + golden rice + chopsticks + steam clouds!
      r.draw('roundedBox', M4.scale(M4.translate(M4.identity(), 0, 0.5, 0.88), 1.56, 0.12, 0.94), { color: '#a86432', shininess: 38 });
      r.draw('capsule', M4.scale(M4.translate(M4.identity(), 0, 0.24, 0.88), 0.24 / CAP_D, 0.5, 0.24 / CAP_D), { color: '#6b3a19', shininess: 20 });
      // Wide ceramic golden bowl
      r.draw('cylinder', M4.scale(M4.translate(M4.identity(), -0.22, 0.66, 0.9), 0.68, 0.22, 0.68), { color: '#ffd166', emissive: '#4d3200', shininess: 90 });
      r.draw('torus', M4.scale(M4.translate(M4.identity(), -0.22, 0.77, 0.9), 0.76, 0.45, 0.76), { color: '#fff2cc', shininess: 95 });
      // Braised chicken stew mound + green scallions + chopsticks!
      r.draw('sphere', M4.scale(M4.translate(M4.identity(), -0.22, 0.78, 0.9), 0.54, 0.22, 0.54), { color: '#c45b18', shininess: 55 });
      r.draw('capsule', M4.scale(M4.rotateZ(M4.translate(M4.identity(), -0.02, 0.98, 0.9), -0.45), 0.03 / CAP_D, 0.55, 0.03 / CAP_D), { color: '#3b2416', shininess: 20 });
      r.draw('capsule', M4.scale(M4.rotateZ(M4.translate(M4.identity(), 0.05, 0.98, 0.94), -0.32), 0.03 / CAP_D, 0.55, 0.03 / CAP_D), { color: '#3b2416', shininess: 20 });
      // Side rice bowl
      r.draw('cylinder', M4.scale(M4.translate(M4.identity(), 0.42, 0.62, 0.88), 0.4, 0.16, 0.4), { color: '#f4f7ff', shininess: 70 });
      r.draw('sphere', M4.scale(M4.translate(M4.identity(), 0.42, 0.7, 0.88), 0.32, 0.16, 0.32), { color: '#ffffff', shininess: 25 });
      // Soft rising steam clouds
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.65 + i * 0.25) % 1;
        r.draw('sphere', M4.scale(M4.translate(M4.identity(), -0.22 + Math.sin(t * 3 + i) * 0.14, 0.92 + ph * 0.95, 0.9), 0.16 + ph * 0.16, 0.15 + ph * 0.15, 0.16 + ph * 0.16), {
          color: '#ffffff', alpha: (1 - ph) * 0.48, unlit: true
        });
      }

    } else if (pose === 'live') {
      // Tripod Ring-Light stand + phone holder + true sculpted 3D Hearts!
      r.draw('ringThin', M4.scale(M4.rotateX(M4.translate(M4.identity(), 0, 1.5, 1.18), Math.PI / 2), 2.35, 0.42, 2.35), {
        color: '#ffffff', emissive: '#ffe6ee', alpha: 0.7, unlit: true, additive: true
      });
      for (let i = 0; i < 6; i++) {
        const ph = (t * 0.55 + i * 0.166) % 1;
        drawHeart(r, Math.sin(i * 1.9 + t * 1.8) * 1.68, 0.6 + ph * 2.6, Math.cos(i * 2.1) * 0.5, 0.34, t * 2 + i, i % 2 === 0 ? '#ff4d7d' : '#ff8db1');
      }

    } else if (pose === 'superstar') {
      // Tiered gold star podium + spinning thick gold coins!
      r.draw('cylinder', M4.scale(M4.translate(M4.identity(), 0, 0.14, 0), 2.1, 0.28, 2.1), { color: '#ff4d7d', shininess: 65 });
      r.draw('cylinder', M4.scale(M4.translate(M4.identity(), 0, 0.34, 0), 1.65, 0.22, 1.65), { color: '#ffd166', emissive: '#5a3800', shininess: 120 });
      r.draw('star', M4.scale(M4.translate(M4.identity(), 0, 0.34, 0.86), 0.36, 0.36, 0.12), { color: '#fff3b0', emissive: '#ffd166', unlit: true });
      for (let i = 0; i < 12; i++) {
        const ph = (t * 0.85 + i * 0.083) % 1;
        const cx = Math.sin(i * 2.3) * 2.5, cz = Math.cos(i * 1.7) * 1.6;
        r.draw('cylinder', M4.scale(M4.rotateZ(M4.rotateX(M4.translate(M4.identity(), cx, 4.2 - ph * 4.2, cz), t * 5 + i), Math.PI / 2), 0.28, 0.07, 0.28), { color: '#ffd166', emissive: '#ffaa00', unlit: true });
      }

    } else if (pose === 'tired') {
      // Orbiting true 5-pointed 3D stars + glossy blue sweat drop!
      for (let i = 0; i < 4; i++) {
        const a = t * 3.8 + (i * Math.PI) / 2;
        r.draw('star', M4.scale(M4.rotateY(M4.translate(M4.identity(), Math.cos(a) * 0.72, 1.98, Math.sin(a) * 0.72), t * 3), 0.28, 0.28, 0.16), { color: '#ffd166', emissive: '#ffd166', unlit: true });
      }
      const dropY = 1.68 - ((t * 0.9) % 0.5);
      r.draw('cone', M4.scale(M4.translate(M4.identity(), 0.42, dropY, 0.42), 0.13, 0.22, 0.13), { color: '#47c8ff', emissive: '#22aadd', unlit: true });
    }

    r.end();
  }

  return { drawCharacter, drawStageScene, resetTrail };
})();
