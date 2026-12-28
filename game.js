/* ===========================================================
   全民制作人：两年半模拟器 3D 版 — 主循环 & 3D 舞台控制器
   Reuses at most 3 WebGL contexts safely across all views.
   =========================================================== */
(function () {
  const DATA = window.CXK_DATA;
  const AUDIO = window.CXK_AUDIO;
  const GL3D = window.CXK_GL3D;
  const CHAR3D = window.CXK_CHAR3D;
  const MG3D = window.CXK_MINIGAMES3D;

  const META_KEY = 'cxk_sim_3d_meta_v1';
  const $ = (id) => document.getElementById(id);

  let meta = loadMeta();
  let state = cloneInit();
  let danmakuOn = true;
  let actionLocked = false;
  let logs = [];
  let danmakuTimer = null;
  let idleTimer = null;
  let countdownTimer = null;
  let pendingEndingSummary = '';

  // 3D Stage State
  const mainCanvas = $('main-3d-canvas');
  const mainRenderer = GL3D.createRenderer(mainCanvas);
  let shopRenderer = null;
  let mgRenderer = null;

  const cam = {
    yaw: 0.25,
    pitch: 0.2,
    dist: 5.5,
    targetYaw: 0.25,
    targetPitch: 0.2,
    targetDist: 5.5,
    autoOrbit: true,
    dragging: false,
    lastX: 0,
    lastY: 0
  };
  let stagePose = 'dribble_spin';
  let titlePose = 'dribble_spin';
  let stageLights = ['#ff4d7d', '#2de2e6'];
  let activeScreen = 'title'; // 'title' | 'game' | 'ending'
  let shopOpen = false;
  let mgOpen = false;

  let mgCtx = {
    type: 'basketball',
    mode: 'practice',
    exam: null,
    difficulty: 'normal',
    lastResult: null,
    selectedFinaleGame: 'rhythm'
  };

  function cloneInit() {
    return JSON.parse(JSON.stringify(DATA.INITIAL_STATE));
  }

  function loadMeta() {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          unlocked: Array.isArray(p.unlocked) ? p.unlocked : [],
          bestScore: Number(p.bestScore) || 0,
          bestTitle: p.bestTitle || ''
        };
      }
    } catch (_) {}
    return { unlocked: [], bestScore: 0, bestTitle: '' };
  }

  function saveMeta() {
    try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (_) {}
  }

  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('toast-container').appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function fmtNum(n) {
    if (Math.abs(n) >= 10000) return (n / 10000).toFixed(1) + 'w';
    return Math.round(n).toLocaleString('zh-CN');
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function mountMainCanvas(screenName) {
    activeScreen = screenName;
    const hostId = screenName === 'title' ? 'title-3d-host' : screenName === 'ending' ? 'ending-3d-host' : 'stage-3d-host';
    const host = $(hostId);
    if (host && mainCanvas.parentNode !== host) {
      host.appendChild(mainCanvas);
    }
    if (screenName === 'title') {
      cam.targetDist = 5.8;
      cam.targetPitch = 0.2;
      cam.autoOrbit = true;
      stagePose = titlePose;
    } else if (screenName === 'game') {
      cam.targetDist = 5.2;
      cam.targetPitch = 0.2;
    } else if (screenName === 'ending') {
      cam.targetDist = 4.6;
      cam.targetPitch = 0.16;
      cam.autoOrbit = true;
    }
  }

  function showScreen(name) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    $(`screen-${name}`).classList.add('active');
    mountMainCanvas(name);
  }

  /* ---------- Interactive 3D Orbit Drag & Zoom ---------- */
  function bindOrbitControls() {
    mainCanvas.addEventListener('pointerdown', (e) => {
      cam.dragging = true;
      cam.autoOrbit = false;
      cam.lastX = e.clientX;
      cam.lastY = e.clientY;
      document.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('active', false));
      mainCanvas.setPointerCapture && mainCanvas.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointermove', (e) => {
      if (!cam.dragging) return;
      const dx = e.clientX - cam.lastX;
      const dy = e.clientY - cam.lastY;
      cam.lastX = e.clientX;
      cam.lastY = e.clientY;
      cam.targetYaw -= dx * 0.011;
      cam.targetPitch = clamp(cam.targetPitch + dy * 0.008, 0.04, 0.72);
    });
    window.addEventListener('pointerup', () => { cam.dragging = false; });
    mainCanvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      cam.targetDist = clamp(cam.targetDist + e.deltaY * 0.004, 3.3, 8.2);
    }, { passive: false });
  }

  /* ---------- 60fps 3D Animation Loop ---------- */
  let lastFrame = performance.now();
  let timeAcc = 0;

  function renderLoop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    timeAcc += dt;

    // Smooth camera easing
    if (cam.autoOrbit && !cam.dragging) {
      cam.targetYaw += dt * (activeScreen === 'title' ? 0.35 : 0.42);
    }
    cam.yaw += (cam.targetYaw - cam.yaw) * Math.min(1, dt * 8);
    cam.pitch += (cam.targetPitch - cam.pitch) * Math.min(1, dt * 8);
    cam.dist += (cam.targetDist - cam.dist) * Math.min(1, dt * 8);

    // Pause main stage redraw only if full minigame modal covers it
    if (mainRenderer && !mgOpen) {
      CHAR3D.drawStageScene(mainRenderer, {
        time: timeAcc,
        pose: activeScreen === 'title' ? titlePose : activeScreen === 'ending' ? (stagePose === 'tired' ? 'tired' : 'superstar') : stagePose,
        equipped: state.equipped,
        forceCrown: activeScreen === 'ending' && stagePose !== 'tired',
        camYaw: cam.yaw,
        camPitch: cam.pitch,
        camDist: cam.dist,
        lights: activeScreen === 'title' ? ['#ff4d7d', '#2de2e6'] : stageLights,
        trailKey: 'main'
      });
    }

    // Live rotating 3D Shop Dressing Room
    if (shopOpen && shopRenderer) {
      CHAR3D.drawStageScene(shopRenderer, {
        time: timeAcc,
        pose: 'dribble_spin',
        equipped: state.equipped,
        camYaw: Math.sin(timeAcc * 0.75) * 0.55,
        camPitch: 0.14,
        camDist: 4.9,
        lights: ['#ffd166', '#2de2e6'],
        trailKey: 'shop'
      });
    }

    requestAnimationFrame(renderLoop);
  }

  /* ---------- Buffs & Achievements ---------- */
  function getBuffs() {
    const b = { skillMult: 1, vocalMult: 1, danceMult: 1, rapMult: 1, bballMult: 1, fameMult: 1, cashMult: 1, moodShield: 0, eatBonus: 0, mgBballBonus: 0, mgRhythmBonus: 0 };
    const ids = new Set();
    if (state.equipped.outfit) ids.add(state.equipped.outfit);
    if (state.equipped.ball) ids.add(state.equipped.ball);
    if (state.equipped.mic) ids.add(state.equipped.mic);
    if (state.equipped.glasses) ids.add('acc_glasses');
    if (state.equipped.crown) ids.add('acc_crown');
    state.ownedItems.forEach((id) => { if (id.startsWith('passive_')) ids.add(id); });
    DATA.SHOP_ITEMS.forEach((it) => {
      if (!ids.has(it.id) || !it.buff) return;
      const bf = it.buff;
      if (bf.skillMult) b.skillMult += bf.skillMult;
      if (bf.vocalMult) b.vocalMult += bf.vocalMult;
      if (bf.danceMult) b.danceMult += bf.danceMult;
      if (bf.rapMult) b.rapMult += bf.rapMult;
      if (bf.bballMult) b.bballMult += bf.bballMult;
      if (bf.fameMult) b.fameMult += bf.fameMult;
      if (bf.cashMult) b.cashMult += bf.cashMult;
      if (bf.moodShield) b.moodShield = Math.min(0.7, b.moodShield + bf.moodShield);
      if (bf.eatBonus) b.eatBonus += bf.eatBonus;
      if (bf.mgBballBonus) b.mgBballBonus += bf.mgBballBonus;
      if (bf.mgRhythmBonus) b.mgRhythmBonus += bf.mgRhythmBonus;
    });
    return b;
  }

  function unlockAch(id) {
    const def = DATA.ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    if (!state.runAchievements.includes(id)) state.runAchievements.push(id);
    if (!meta.unlocked.includes(id)) {
      meta.unlocked.push(id);
      saveMeta();
      AUDIO.achievement();
      toast(`🏅 解锁名场面图鉴：【${def.name}】`);
    }
  }

  function checkAchievements() {
    if (state.month > 1) unlockAch('first_step');
    if (state.vocal >= 110) unlockAch('vocal_god');
    if (state.dance >= 110) unlockAch('dance_god');
    if (state.rap >= 100) unlockAch('rap_god');
    if (state.basketball >= 120) unlockAch('bball_god');
    if (state.meme >= 95) unlockAch('meme_lord');
    if (state.stats.eatCount >= 6) unlockAch('chicken_king');
    if (state.ownedItems.length >= 6) unlockAch('fashion_icon');
    if (state.stats.swishBestCombo >= 4) unlockAch('combo_master');
    if (state.fame >= 35000) unlockAch('super_idol');
    $('hud-ach-count').textContent = `${meta.unlocked.length}/${DATA.ACHIEVEMENTS.length}`;
  }

  function getIdolTier() {
    const avg = (state.vocal + state.dance + state.rap + state.basketball) / 4;
    if (state.fame >= 35000 && avg >= 95) return '断层顶流';
    if (state.fame >= 20000 || avg >= 75) return '人气担当';
    if (state.fame >= 8000 || avg >= 48) return 'A 班种子';
    if (state.fame >= 3000 || avg >= 28) return 'C 班新星';
    return '个人练习生';
  }

  function spawnDanmaku(poolKey = 'idle', customText = null) {
    if (!danmakuOn) return;
    const layer = $('danmaku-layer');
    if (!layer) return;
    let pool = DATA.DANMAKU[poolKey] || DATA.DANMAKU.idle;
    if (!customText && state.meme >= 60 && Math.random() < 0.35) pool = pool.concat(DATA.DANMAKU.highMeme);
    const text = customText || pool[Math.floor(Math.random() * pool.length)];
    const el = document.createElement('div');
    el.className = 'danmaku-item';
    el.textContent = text;
    const colors = ['#fff', '#ffd166', '#ff99b8', '#7ef6fa', '#d0bfff', '#a6ffcb'];
    el.style.color = colors[Math.floor(Math.random() * colors.length)];
    el.style.top = (6 + Math.floor(Math.random() * 4) * 24) + 'px';
    el.style.animationDuration = (5.4 + Math.random() * 2.5) + 's';
    layer.appendChild(el);
    setTimeout(() => el.remove(), 8200);
  }

  function spawnFloat(text, color = '#ffd166', idx = 0) {
    const el = document.createElement('div');
    el.className = 'float-pop';
    el.textContent = text;
    el.style.color = color;
    el.style.left = (50 + (idx % 3 - 1) * 18) + '%';
    el.style.top = (54 - Math.floor(idx / 3) * 10) + '%';
    $('float-layer').appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  function setSpeech(text) {
    const el = $('speech-bubble');
    el.textContent = text;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function addLog(text, monthOverride = null) {
    const m = monthOverride !== null ? monthOverride : state.month;
    logs.unshift({ m, text });
    if (logs.length > 4) logs.pop();
    $('stage-log').innerHTML = logs.map((l) => `
      <div class="log-entry"><span class="log-month">[M${String(l.m).padStart(2, '0')}]</span><span>${l.text}</span></div>
    `).join('');
  }

  function setPose(pose, holdMs = 0) {
    stagePose = pose;
    clearTimeout(idleTimer);
    if (holdMs > 0) {
      idleTimer = setTimeout(() => {
        stagePose = state.stamina < 25 || state.mood < 25 ? 'tired' : 'idle';
      }, holdMs);
    }
  }

  /* ---------- HUD ---------- */
  const STAT_LABELS = {
    vocal: ['唱功', '#ff8fb3'], dance: ['舞技', '#c4a8ff'], rap: ['Rap', '#7ef6fa'],
    basketball: ['球技', '#ffb057'], stamina: ['体力', '#38e59d'], mood: ['心态', '#63d6ff'],
    meme: ['梗值', '#ff6b6b'], fame: ['粉丝', '#ffd166'], cash: ['资金', '#ffe066']
  };

  function renderHUD() {
    const m = clamp(state.month, 1, DATA.TOTAL_MONTHS);
    const el = m - 1;
    const yrs = Math.floor(el / 12);
    const remM = el % 12;
    $('hud-month').textContent = m;
    $('hud-duration').textContent = `练习 ${yrs > 0 ? `${yrs} 年 ${remM} 月` : `${remM} 月`}`;
    $('hud-rank-chip').textContent = getIdolTier();

    const nextExam = DATA.EXAMS.find((e) => e.month >= m) || DATA.EXAMS[DATA.EXAMS.length - 1];
    const dist = nextExam.month - m;
    $('hud-exam-pill').innerHTML = dist === 0 ? '🎯 <strong>本月考核！</strong>' : `🎯 距考核 <strong>${dist}</strong> 月`;
    $('hud-exam-pill').classList.toggle('urgent', dist === 0);

    $('month-progress-fill').style.width = `${clamp((m / DATA.TOTAL_MONTHS) * 100, 3.3, 100)}%`;
    document.querySelectorAll('.milestone-mark').forEach((n) => n.classList.toggle('reached', m >= Number(n.textContent)));

    $('stat-fame').textContent = fmtNum(state.fame);
    $('stat-cash').textContent = fmtNum(state.cash);
    $('stat-stamina').textContent = Math.round(state.stamina);
    $('stat-mood').textContent = Math.round(state.mood);
    $('stat-meme').textContent = Math.round(state.meme);
    $('bar-stamina').style.width = `${clamp(state.stamina, 0, 100)}%`;
    $('bar-mood').style.width = `${clamp(state.mood, 0, 100)}%`;
    $('bar-meme').style.width = `${clamp(state.meme, 0, 100)}%`;
    $('gauge-stamina-wrap').classList.toggle('warn', state.stamina < 25);
    $('gauge-mood-wrap').classList.toggle('warn', state.mood < 25);

    ['vocal', 'dance', 'rap', 'basketball'].forEach((k) => {
      $(`stat-${k}`).textContent = Math.round(state[k]);
      $(`bar-${k}`).style.width = `${clamp((state[k] / 180) * 100, 4, 100)}%`;
    });

    let tag = '状态：干劲满满 · 拖动旋转 360°';
    if (state.mood < 25) tag = '状态：心态告急！快干饭歇息';
    else if (state.stamina < 22) tag = '状态：急需黄焖鸡回血';
    else if (state.meme >= 75) tag = '状态：全网玩梗顶峰🔥';
    $('stage-mood-tag').textContent = tag;

    const chips = [];
    DATA.SHOP_ITEMS.forEach((it) => {
      const act = state.equipped.outfit === it.id || state.equipped.ball === it.id || state.equipped.mic === it.id ||
        (it.slot === 'glasses' && state.equipped.glasses) || (it.slot === 'crown' && state.equipped.crown) ||
        (it.slot === 'passive' && state.ownedItems.includes(it.id));
      if (act) chips.push(`<span class="gear-chip ${it.rare ? 'rare' : ''}">${it.ico} ${it.name}</span>`);
    });
    $('hud-gear-chips').innerHTML = chips.join('');

    document.querySelectorAll('.action-card').forEach((btn) => {
      const a = DATA.ACTIONS.find((x) => x.id === btn.dataset.action);
      btn.disabled = actionLocked || (a && a.staminaCost > 0 && state.stamina < a.staminaCost);
    });
    checkAchievements();
  }

  function applyDeltas(deltas, showPop = true) {
    const buffs = getBuffs();
    const applied = [];
    Object.entries(deltas).forEach(([k, raw]) => {
      if (k === 'text' || raw === 0) return;
      let val = raw;
      if (k === 'mood' && val < 0 && buffs.moodShield > 0) val = Math.round(val * (1 - buffs.moodShield));
      if (k === 'stamina' || k === 'mood' || k === 'meme') state[k] = clamp(state[k] + val, 0, 100);
      else if (k === 'fame' || k === 'cash') state[k] = Math.max(0, Math.round(state[k] + val));
      else if (state[k] !== undefined) state[k] = Math.max(0, Math.round(state[k] + val));
      applied.push({ key: k, val });
    });
    if (showPop) {
      applied.forEach((a, i) => {
        const info = STAT_LABELS[a.key];
        if (!info) return;
        spawnFloat(`${info[0]} ${a.val > 0 ? '+' : ''}${a.val}`, a.val > 0 ? info[1] : '#ff7b89', i);
      });
    }
    return applied;
  }

  function buildActionDeck() {
    $('action-grid').innerHTML = DATA.ACTIONS.map((a) => `
      <button class="action-card" data-action="${a.id}" style="--accent:${a.accent}">
        <div class="action-card-top"><span class="action-ico">${a.ico}</span><span class="action-cost ${a.costType}">${a.costText}</span></div>
        <span class="action-name">${a.name}</span>
        <span class="action-gain">${a.gainText}</span>
      </button>
    `).join('');
    document.querySelectorAll('.action-card').forEach((b) => b.addEventListener('click', () => handleAction(b.dataset.action)));
  }

  function handleAction(actionId) {
    if (actionLocked) return;
    const act = DATA.ACTIONS.find((a) => a.id === actionId);
    if (!act) return;
    if (act.staminaCost > 0 && state.stamina < act.staminaCost) {
      AUDIO.error(); toast('体力不够啦！先去“干饭歇息”吃碗黄焖鸡～'); return;
    }

    actionLocked = true;
    AUDIO.unlock(); AUDIO.action(actionId);
    stageLights = act.light;
    const poseMap = {
      vocal: 'sing',
      dance: 'dance',
      rap: 'rap',
      basketball: 'tieshankao',
      viral: 'dribble_spin',
      work: 'superstar',
      live: 'live',
      eat: 'eat'
    };
    const nextPose = poseMap[actionId] || act.pose;
    CHAR3D.resetTrail('main');
    setPose(nextPose, 6500);
    document.querySelectorAll('.pose-btn').forEach((b) => b.classList.toggle('active', b.dataset.pose === nextPose));

    const buffs = getBuffs();
    const isCrit = Math.random() < 0.22;
    const cm = isCrit ? 1.55 : 1;
    const mf = 1 + state.meme / 150;
    const d = {}; let msg = '';

    if (actionId === 'vocal') {
      state.stats.trainVocal++;
      d.vocal = Math.round((8 + Math.random() * 4) * buffs.skillMult * buffs.vocalMult * cm);
      d.fame = Math.round((220 + state.vocal * 4) * buffs.fameMult * mf * (isCrit ? 1.3 : 1));
      d.stamina = -act.staminaCost; d.mood = 3;
      msg = isCrit ? '✨ 声乐开麦灵光一闪！高音稳得吓人！' : '完成了声乐开麦练习。';
    } else if (actionId === 'dance') {
      state.stats.trainDance++;
      d.dance = Math.round((8 + Math.random() * 4) * buffs.skillMult * buffs.danceMult * cm);
      d.fame = Math.round((230 + state.dance * 4) * buffs.fameMult * mf);
      d.stamina = -act.staminaCost; d.mood = 2;
      msg = isCrit ? '✨ 舞室卡点神级发挥！' : '高强度舞蹈排练，汗水发光。';
    } else if (actionId === 'rap') {
      state.stats.trainRap++;
      d.rap = Math.round((8 + Math.random() * 4) * buffs.skillMult * buffs.rapMult * cm);
      d.meme = 3 + (isCrit ? 4 : 0);
      d.fame = Math.round((210 + state.rap * 4.5) * buffs.fameMult * mf);
      d.stamina = -act.staminaCost;
      msg = isCrit ? '✨ 写出炸场双押 Verse！' : '连夜打磨了一段说唱 Flow。';
    } else if (actionId === 'basketball') {
      state.stats.trainBball++;
      d.basketball = Math.round((9 + Math.random() * 4) * buffs.skillMult * buffs.bballMult * cm);
      d.meme = 5 + (isCrit ? 5 : 0);
      d.fame = Math.round((260 + state.basketball * 4) * buffs.fameMult * mf);
      d.stamina = -act.staminaCost;
      msg = isCrit ? '✨ 指尖转球连续空心命中！' : '在 3D 球馆狂练胯下运球与跳投。';
    } else if (actionId === 'work') {
      state.stats.workCount++;
      const tot = state.vocal + state.dance + state.rap + state.basketball;
      d.cash = Math.round((340 + tot * 2.1 + state.fame * 0.015) * buffs.cashMult * cm);
      d.fame = Math.round((420 + tot * 6) * buffs.fameMult);
      d.stamina = -act.staminaCost; d.mood = -8;
      AUDIO.coin();
      msg = isCrit ? '✨ 商演临时加场，通告费暴涨！' : '跑完一轮商演通告，钱包鼓了。';
    } else if (actionId === 'viral') {
      state.stats.viralCount++;
      d.meme = Math.round((9 + Math.random() * 6) * (isCrit ? 1.3 : 1));
      d.fame = Math.round((780 + state.meme * 14 + state.month * 35) * buffs.fameMult * cm);
      d.stamina = -act.staminaCost; d.mood = Math.random() < 0.55 ? 6 : -10;
      AUDIO.memeEvent();
      msg = d.mood < 0 ? '短视频爆火但也引来几句调侃。' : '短视频玩梗冲上热门榜！';
    } else if (actionId === 'live') {
      state.stats.liveCount++;
      d.fame = Math.round((450 + state.fame * 0.03) * buffs.fameMult * cm);
      d.cash = Math.round((150 + state.fame * 0.008) * buffs.cashMult);
      d.mood = 14; d.stamina = -act.staminaCost;
      msg = '开启暖心 3D 直播唠嗑，弹幕刷满屏！';
    } else if (actionId === 'eat') {
      state.stats.eatCount++;
      d.stamina = Math.round(42 + buffs.eatBonus);
      d.mood = Math.round(16 + (buffs.eatBonus > 0 ? 10 : 0));
      if (Math.random() < 0.35) d.meme = 4;
      msg = '美美啃完 3D 大鸡腿并午睡回血！';
    }

    if (isCrit) AUDIO.crit();
    const q = act.quotes[Math.floor(Math.random() * act.quotes.length)];
    setSpeech(isCrit ? `【大成功！】${q}` : q);
    applyDeltas(d, true);
    addLog(msg);
    spawnDanmaku(actionId);
    renderHUD();

    setTimeout(() => afterTurn(), 1250);
  }

  function afterTurn() {
    if (state.mood <= 0) { actionLocked = false; triggerEnding('mental_break'); return; }
    const exam = DATA.EXAMS.find((e) => e.month === state.month);
    if (exam) { openExamModal(exam); return; }
    state.month++; renderHUD();
    if (Math.random() < 0.46) openRandomEvent();
    else { actionLocked = false; renderHUD(); }
  }

  /* ---------- Events ---------- */
  function openRandomEvent() {
    let pool = DATA.EVENTS.filter((e) => !state.seenEvents.includes(e.id));
    if (!pool.length) { state.seenEvents = []; pool = DATA.EVENTS; }
    const evt = pool[Math.floor(Math.random() * pool.length)];
    state.seenEvents.push(evt.id);
    AUDIO.memeEvent();
    $('event-tag').textContent = `🔥 ${evt.tag}`;
    $('event-icon').textContent = evt.icon;
    $('event-title').textContent = evt.title;
    $('event-desc').textContent = evt.desc;
    $('event-result').classList.add('hidden');
    $('event-choices').classList.remove('hidden');
    const cBox = $('event-choices');
    cBox.innerHTML = evt.choices.map((c, idx) => `
      <button class="choice-btn" data-idx="${idx}">
        <span class="choice-main">${c.label}</span>
        <span class="choice-hint">${c.hint}</span>
      </button>
    `).join('');
    cBox.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = evt.choices[Number(btn.dataset.idx)];
        let ef = ch.effect, tx = ch.result;
        if (ch.check) {
          const ok = state[ch.check.stat] >= ch.check.threshold;
          ef = ok ? ch.pass : ch.fail;
          tx = (ok ? '✅ 检定成功！' : '😅 略有惊险：') + ef.text;
          if (ok) AUDIO.crit(); else AUDIO.error();
        } else AUDIO.click();
        const ap = applyDeltas(ef, false);
        addLog(`事件「${evt.title}」：${tx}`);
        $('event-choices').classList.add('hidden');
        $('event-result-text').textContent = tx;
        $('event-result-deltas').innerHTML = ap.filter((a) => STAT_LABELS[a.key])
          .map((a) => `<span class="delta-pill ${a.val < 0 ? 'neg' : ''}">${STAT_LABELS[a.key][0]} ${a.val > 0 ? '+' : ''}${a.val}</span>`).join('');
        $('event-result').classList.remove('hidden');
        renderHUD();
      });
    });
    $('modal-event').classList.add('open');
  }

  /* ---------- Exams ---------- */
  function openExamModal(exam) {
    mgCtx.exam = exam; mgCtx.mode = 'exam'; mgCtx.difficulty = exam.difficulty;
    AUDIO.fanfare();
    $('exam-icon').textContent = exam.icon;
    $('exam-title').textContent = exam.title;
    $('exam-desc').textContent = `${exam.desc}（奖励：${exam.rewardLabel}）`;
    const picker = $('exam-picker');
    if (exam.game === 'choose') {
      picker.classList.remove('hidden'); mgCtx.selectedFinaleGame = 'rhythm';
      picker.querySelectorAll('.exam-pick-btn').forEach((b) => b.classList.toggle('active', b.dataset.game === 'rhythm'));
    } else picker.classList.add('hidden');
    $('modal-exam').classList.add('open');
  }

  function finishExamFlow(exam, rank, score) {
    if (exam.month === 6) unlockAch('half_year');
    const mult = rank === 'S' ? 1.55 : rank === 'A' ? 1.25 : rank === 'B' ? 1.0 : 0.72;
    const isFinal = exam.month === DATA.TOTAL_MONTHS;
    const d = {
      fame: Math.round((isFinal ? 6800 : 2100 + exam.month * 95) * mult),
      cash: Math.round((isFinal ? 1200 : 650 + exam.month * 22) * mult),
      mood: rank === 'S' ? 20 : rank === 'A' ? 12 : rank === 'B' ? 6 : -4
    };
    if (exam.game === 'rhythm') { d.vocal = Math.round(12 * mult); d.dance = Math.round(12 * mult); d.rap = Math.round(8 * mult); }
    else if (exam.game === 'basketball') { d.basketball = Math.round(18 * mult); d.meme = Math.round(10 * mult); }
    else if (exam.game === 'catch') { d.stamina = 25; d.dance = Math.round(10 * mult); d.vocal = Math.round(8 * mult); }
    else { d.vocal = d.dance = d.rap = d.basketball = Math.round(10 * mult); }
    applyDeltas(d, !isFinal);
    addLog(`🏆 ${exam.title} 获评级 [${rank}]（得分 ${score}）！`, exam.month);
    if (isFinal) { actionLocked = false; triggerEnding(); return; }
    state.month = exam.month + 1; actionLocked = false; renderHUD();
  }

  function getAutoExamRank(exam) {
    const avg = (state.vocal + state.dance + state.rap + state.basketball) / 4;
    const req = 18 + exam.month * 2.1;
    return avg >= req * 1.25 ? 'S' : avg >= req * 0.95 ? 'A' : avg >= req * 0.65 ? 'B' : 'C';
  }

  /* ---------- 3D Mini-games Modal ---------- */
  function openMinigameModal(type, mode = 'practice', difficulty = 'normal', examObj = null) {
    MG3D.stop();
    if (!mgRenderer) mgRenderer = GL3D.createRenderer($('mg-gl-canvas'));
    mgOpen = true;
    mgCtx = { ...mgCtx, type, mode, difficulty, exam: examObj, lastResult: null };
    const info = MG3D.META[type];
    $('mg-badge').textContent = mode === 'exam' ? `3D 考核 · ${info.badge}` : mode === 'standalone' ? `直通挑战 · ${info.badge}` : `自由练手 · ${info.badge}`;
    $('mg-title').textContent = info.title;
    $('mg-controls-hint').textContent = info.hint;
    $('mg-score').textContent = '0'; $('mg-combo').textContent = '0';
    $('mg-time').textContent = type === 'basketball' ? '24' : type === 'catch' ? '22' : '20';
    $('mg-finish').classList.add('hidden');
    $('mg-countdown').classList.add('hidden');
    $('btn-mg-start').classList.remove('hidden');

    // Render live preview frame behind modal prompt!
    const ov = $('mg-overlay-canvas');
    const ctx = ov.getContext('2d');
    ctx.clearRect(0, 0, ov.width, ov.height);
    if (mgRenderer) {
      CHAR3D.drawStageScene(mgRenderer, {
        time: timeAcc,
        pose: type === 'basketball' ? 'basketball' : 'dance',
        equipped: state.equipped,
        camYaw: 0.35, camPitch: 0.18, camDist: 5.2,
        lights: ['#ff4d7d', '#2de2e6']
      });
    }
    $('modal-minigame').classList.add('open');
  }

  function beginMinigamePlay() {
    AUDIO.unlock();
    clearInterval(countdownTimer);
    $('btn-mg-start').classList.add('hidden');
    $('mg-finish').classList.add('hidden');
    const cd = $('mg-countdown');
    cd.classList.remove('hidden');
    let c = 3; cd.textContent = c; AUDIO.countdown(false);

    countdownTimer = setInterval(() => {
      c--;
      if (c > 0) { cd.textContent = c; AUDIO.countdown(false); }
      else {
        clearInterval(countdownTimer); countdownTimer = null;
        cd.classList.add('hidden'); AUDIO.countdown(true);
        const buffs = getBuffs();
        const scoreBonus = mgCtx.type === 'basketball' ? buffs.mgBballBonus : mgCtx.type === 'rhythm' ? buffs.mgRhythmBonus : 0;
        // Duck BGM during Rhythm mini-game so beats never clash!
        if (mgCtx.type === 'rhythm') AUDIO.setBgmDucked(true);
        MG3D.start(mgCtx.type, mgRenderer, $('mg-overlay-canvas'), {
          equipped: state.equipped, difficulty: mgCtx.difficulty, scoreBonus
        }, {
          onHud: ({ score, combo, time }) => {
            $('mg-score').textContent = score;
            $('mg-combo').textContent = combo;
            $('mg-time').textContent = time;
          },
          onFinish: (res) => { mgCtx.lastResult = res; handleMinigameFinish(res); }
        });
      }
    }, 520);
  }

  function handleMinigameFinish(res) {
    AUDIO.fanfare();
    if (res.game === 'basketball') state.stats.swishBestCombo = Math.max(state.stats.swishBestCombo, res.bestCombo);
    if (state.stats.swishBestCombo >= 4) unlockAch('combo_master');
    $('mg-finish-rank').textContent = res.rank;
    $('mg-finish-title').textContent = res.rank === 'S' ? '3D 舞台炸裂全网！' : res.rank === 'A' ? '表现超燃！掌声不断！' : '稳稳发挥！继续加油！';
    $('mg-finish-stats').textContent = `总分 ${res.score} · ${res.summary}`;
    let rw = '';
    if (mgCtx.mode === 'exam' && mgCtx.exam) {
      rw = `<span class="delta-pill">正式考核评级：${res.rank}</span>`;
      $('btn-mg-retry').classList.add('hidden');
    } else if (mgCtx.mode === 'practice') {
      const k = res.game === 'basketball' ? 'basketball' : res.game === 'rhythm' ? 'dance' : 'mood';
      const ap = applyDeltas({ [k]: res.rank === 'S' ? 4 : res.rank === 'A' ? 3 : 1, fame: res.rank === 'S' ? 280 : res.rank === 'A' ? 160 : 60 }, false);
      rw = ap.map((a) => `<span class="delta-pill">自由加练 ${STAT_LABELS[a.key][0]} +${a.val}</span>`).join('');
      renderHUD(); $('btn-mg-retry').classList.remove('hidden');
    } else {
      rw = `<span class="delta-pill">娱乐直通局 · 可随时开启完整两年半生涯！</span>`;
      $('btn-mg-retry').classList.remove('hidden');
    }
    $('mg-finish-rewards').innerHTML = rw;
    $('mg-finish').classList.remove('hidden');
  }

  function closeMinigameModal(commitExam = false) {
    clearInterval(countdownTimer); countdownTimer = null;
    MG3D.stop();
    AUDIO.setBgmDucked(false);
    mgOpen = false;
    $('mg-countdown').classList.add('hidden');
    $('modal-minigame').classList.remove('open');
    if (commitExam && mgCtx.mode === 'exam' && mgCtx.exam && mgCtx.lastResult) {
      finishExamFlow(mgCtx.exam, mgCtx.lastResult.rank, mgCtx.lastResult.score);
    } else if (mgCtx.mode === 'exam' && mgCtx.exam && !commitExam) {
      finishExamFlow(mgCtx.exam, getAutoExamRank(mgCtx.exam), 0);
    }
  }

  /* ---------- 3D Shop ---------- */
  function openShop() {
    AUDIO.click();
    if (!shopRenderer) shopRenderer = GL3D.createRenderer($('shop-3d-canvas'));
    shopOpen = true;
    renderShop();
    $('modal-shop').classList.add('open');
  }

  function renderShop() {
    $('shop-cash').textContent = fmtNum(state.cash);
    $('shop-items').innerHTML = DATA.SHOP_ITEMS.map((it) => {
      const owned = state.ownedItems.includes(it.id);
      const eq = state.equipped.outfit === it.id || state.equipped.ball === it.id || state.equipped.mic === it.id ||
        (it.slot === 'glasses' && state.equipped.glasses) || (it.slot === 'crown' && state.equipped.crown) ||
        (it.slot === 'passive' && owned);
      let lbl = `购买 $${it.price}`, cls = 'btn btn-primary', dis = !owned && state.cash < it.price;
      if (owned) {
        if (it.slot === 'passive') { lbl = '已生效'; cls = 'btn btn-ghost'; dis = true; }
        else if (eq) { lbl = (it.slot === 'glasses' || it.slot === 'crown') ? '已穿戴(卸下)' : '已穿戴'; cls = 'btn btn-ghost'; dis = it.slot !== 'glasses' && it.slot !== 'crown'; }
        else { lbl = '穿戴'; cls = 'btn btn-ghost'; dis = false; }
      }
      return `
        <div class="shop-item ${owned ? 'owned' : ''} ${eq ? 'equipped' : ''}">
          <div class="shop-item-head"><span class="shop-item-name">${it.ico} ${it.name}</span>${it.rare ? '<span class="count-badge">稀有</span>' : ''}</div>
          <p class="shop-item-desc">${it.desc}</p>
          <div class="shop-item-foot">
            <span class="shop-price">${owned ? '已拥有' : '💰 ' + it.price}</span>
            <button class="${cls}" style="padding:5px 10px;font-size:11.5px;border-radius:9px" data-item="${it.id}" ${dis ? 'disabled' : ''}>${lbl}</button>
          </div>
        </div>`;
    }).join('');
    $('shop-items').querySelectorAll('button[data-item]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = DATA.SHOP_ITEMS.find((x) => x.id === b.dataset.item);
        if (!it) return;
        if (!state.ownedItems.includes(it.id)) {
          if (state.cash < it.price) { AUDIO.error(); toast('资金不足，快去接商演通告吧！'); return; }
          state.cash -= it.price; state.ownedItems.push(it.id); AUDIO.coin();
          toast(`🛍️ 3D 换装完成：【${it.name}】！`);
        } else AUDIO.click();
        if (it.slot === 'outfit') state.equipped.outfit = it.id;
        else if (it.slot === 'ball') state.equipped.ball = it.id;
        else if (it.slot === 'mic') state.equipped.mic = it.id;
        else if (it.slot === 'glasses') state.equipped.glasses = !state.equipped.glasses;
        else if (it.slot === 'crown') state.equipped.crown = !state.equipped.crown;
        renderShop(); renderHUD();
      });
    });
  }

  /* ---------- Achievements ---------- */
  function openAchievements() {
    AUDIO.click();
    $('ach-progress-text').textContent = `${meta.unlocked.length} / ${DATA.ACHIEVEMENTS.length}`;
    $('ach-grid').innerHTML = DATA.ACHIEVEMENTS.map((a) => {
      const ok = meta.unlocked.includes(a.id);
      return `<div class="ach-tile ${ok ? 'unlocked' : ''}"><div class="ach-ico">${ok ? a.ico : '🔒'}</div><div class="ach-name">${a.name}</div><div class="ach-desc">${a.desc}</div></div>`;
    }).join('');
    $('modal-ach').classList.add('open');
  }

  /* ---------- Ending & Radar ---------- */
  function triggerEnding(forceId = null) {
    clearInterval(danmakuTimer);
    AUDIO.fanfare();
    const score = Math.round(state.vocal * 14 + state.dance * 14 + state.rap * 14 + state.basketball * 14 + state.fame * 0.14 + state.cash * 0.45 + state.meme * 20 + state.mood * 15);
    let endId = forceId;
    if (!endId) {
      unlockAch('two_half'); checkAchievements();
      const minSkill = Math.min(state.vocal, state.dance, state.rap, state.basketball);
      endId = 'chicken_boss';
      if (state.fame >= 32000 && minSkill >= 65) endId = 'c_center';
      else if (state.basketball >= 105 && state.basketball >= state.vocal && state.basketball >= state.dance) endId = 'bball_king';
      else if (state.meme >= 90 && state.fame >= 18000) endId = 'meme_deity';
      else if (state.vocal >= 95 && state.rap >= 75) endId = 'music_maestro';
      else if (state.dance >= 95) endId = 'dance_mentor';
      else if (state.ownedItems.length >= 6 || state.cash >= 2600) endId = 'fashion_boss';
      else if (score >= 11500) endId = 'c_center';
    }
    const def = DATA.ENDINGS.find((e) => e.id === endId);
    const isBest = score > meta.bestScore;
    if (isBest) { meta.bestScore = score; meta.bestTitle = def.title; saveMeta(); }
    stagePose = forceId === 'mental_break' ? 'tired' : 'superstar';
    $('ending-badge').textContent = def.badge;
    $('ending-rank').textContent = def.rank;
    $('ending-title').textContent = def.title;
    $('ending-score').textContent = score.toLocaleString('zh-CN');
    $('ending-new-record').classList.toggle('hidden', !isBest);
    $('ending-epilogue').textContent = def.epilogue;
    $('ending-kpis').innerHTML = [
      ['🎤 唱功', Math.round(state.vocal)], ['💃 舞技', Math.round(state.dance)], ['🎧 Rap', Math.round(state.rap)],
      ['🏀 球技', Math.round(state.basketball)], ['👥 粉丝', fmtNum(state.fame)], ['🔥 梗值', Math.round(state.meme)]
    ].map(([l, v]) => `<div class="kpi-cell"><span>${l}</span><strong>${v}</strong></div>`).join('');
    $('ending-ach-row').innerHTML = state.runAchievements.length
      ? '<span>本局达成名场面：</span>' + state.runAchievements.map((id) => {
          const a = DATA.ACHIEVEMENTS.find((x) => x.id === id);
          return a ? `<span class="gear-chip rare">${a.ico} ${a.name}</span>` : '';
        }).join('')
      : '<span>💡 多参加 3D 小游戏和造型屋升级解锁更多图鉴！</span>';
    pendingEndingSummary = `我在《全民制作人：两年半模拟器 3D》达成【${def.title}】（评级 ${def.rank} · ${score} 分）！`;
    showScreen('ending');
    drawRadarChart();
  }

  function drawRadarChart() {
    const c = $('radar-canvas'), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const cx = c.width / 2, cy = c.height / 2 + 4, R = 88;
    const axes = [
      { label: '唱功', val: clamp(state.vocal / 140, 0.1, 1) },
      { label: '舞技', val: clamp(state.dance / 140, 0.1, 1) },
      { label: 'Rap', val: clamp(state.rap / 130, 0.1, 1) },
      { label: '球技', val: clamp(state.basketball / 140, 0.1, 1) },
      { label: '热度', val: clamp(state.fame / 38000, 0.1, 1) },
      { label: '梗值', val: clamp(state.meme / 100, 0.1, 1) }
    ];
    const pt = (i, r) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    [0.25, 0.5, 0.75, 1].forEach((f) => {
      ctx.beginPath();
      axes.forEach((_, i) => { const [x, y] = pt(i, R * f); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath(); ctx.stroke();
    });
    ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    axes.forEach((ax, i) => {
      const [x, y] = pt(i, R);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      const [lx, ly] = pt(i, R + 22);
      ctx.fillStyle = '#d8e0ff'; ctx.fillText(ax.label, lx, ly);
    });
    ctx.fillStyle = 'rgba(255, 160, 80, 0.45)'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    axes.forEach((ax, i) => { const [x, y] = pt(i, R * ax.val); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  function startNewGame() {
    AUDIO.unlock(); AUDIO.fanfare();
    state = cloneInit(); logs = []; actionLocked = false;
    stageLights = ['#ff4d7d', '#2de2e6']; stagePose = 'idle';
    setSpeech('全民制作人们大家好，3D 舞台已就绪，拖我转圈圈！');
    addLog('开启 3D 版 30 个月练习生生涯！', 1);
    showScreen('game');
    renderHUD();
    clearInterval(danmakuTimer); spawnDanmaku('idle');
    danmakuTimer = setInterval(() => { if (activeScreen === 'game' && danmakuOn) spawnDanmaku('idle'); }, 3600);
  }

  function updateTitleBest() {
    $('title-best-record').textContent = meta.bestScore > 0
      ? `🏆 历史最高：${meta.bestTitle}（${meta.bestScore.toLocaleString('zh-CN')} 分）`
      : '🏆 历史最高：尚未出道';
  }

  function bindEvents() {
    $('btn-start-game').addEventListener('click', startNewGame);
    $('btn-title-bball').addEventListener('click', () => openMinigameModal('basketball', 'standalone'));
    $('btn-title-rhythm').addEventListener('click', () => openMinigameModal('rhythm', 'standalone'));
    $('btn-title-catch').addEventListener('click', () => openMinigameModal('catch', 'standalone'));

    document.querySelectorAll('.cam-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('active', b === btn));
        const mode = btn.dataset.cam;
        if (mode === 'front') { cam.autoOrbit = false; cam.targetYaw = 0; cam.targetPitch = 0.16; cam.targetDist = 5.9; }
        else if (mode === 'close') { cam.autoOrbit = false; cam.targetYaw = 0.25; cam.targetPitch = 0.14; cam.targetDist = 3.5; }
        else if (mode === 'hero') { cam.autoOrbit = false; cam.targetYaw = -0.35; cam.targetPitch = 0.05; cam.targetDist = 4.6; }
        else if (mode === 'orbit') { cam.autoOrbit = true; cam.targetDist = 5.4; cam.targetPitch = 0.22; }
        AUDIO.click();
      });
    });

    $('btn-toggle-danmaku').addEventListener('click', (e) => {
      danmakuOn = !danmakuOn; e.currentTarget.classList.toggle('active', danmakuOn);
      if (!danmakuOn) $('danmaku-layer').innerHTML = ''; AUDIO.click();
    });
    $('btn-toggle-sound').addEventListener('click', (e) => {
      const next = !AUDIO.isEnabled(); AUDIO.setEnabled(next);
      e.currentTarget.classList.toggle('active', next);
      e.currentTarget.firstChild.textContent = next ? '🔊 ' : '🔇 ';
      if (next) AUDIO.click();
    });

    function syncBgmButtons() {
      const tr = AUDIO.getBgmTrack();
      const lbl = AUDIO.getBgmLabel();
      const active = tr !== 'off';
      const topBtn = $('btn-toggle-bgm');
      if (topBtn) {
        topBtn.classList.toggle('active', active);
        topBtn.querySelector('span').textContent = lbl;
      }
      const titleBtn = $('btn-title-bgm');
      if (titleBtn) {
        titleBtn.classList.toggle('active', active);
        titleBtn.textContent = active ? `🎵 ${lbl}` : '🔇 BGM 关';
      }
    }
    function handleCycleBgm() {
      if (!AUDIO.isBgmPlaying() && AUDIO.getBgmTrack() !== 'off' && AUDIO.isEnabled()) {
        AUDIO.startBgm();
        syncBgmButtons();
        toast(`🎵 已播放原创 BGM：${AUDIO.getBgmLabel()}`);
        return;
      }
      const next = AUDIO.cycleBgm();
      syncBgmButtons();
      toast(next === 'off' ? '🔇 已关闭 8-bit BGM' : `🎵 已切换原创 BGM：${AUDIO.getBgmLabel()}`);
    }
    $('btn-toggle-bgm').addEventListener('click', handleCycleBgm);
    $('btn-title-bgm').addEventListener('click', handleCycleBgm);
    syncBgmButtons();
    $('btn-open-shop').addEventListener('click', openShop);
    $('btn-gear-quick-shop').addEventListener('click', openShop);
    $('btn-shop-close').addEventListener('click', () => { shopOpen = false; $('modal-shop').classList.remove('open'); AUDIO.click(); });
    $('btn-open-ach').addEventListener('click', openAchievements);
    $('btn-ach-close').addEventListener('click', () => { $('modal-ach').classList.remove('open'); AUDIO.click(); });
    $('btn-restart-top').addEventListener('click', () => { if (confirm('重新开启 3D 两年半练习吗？')) startNewGame(); });

    document.querySelectorAll('.pose-mini-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        titlePose = btn.dataset.titlePose;
        CHAR3D.resetTrail('main');
        document.querySelectorAll('.pose-mini-btn').forEach((b) => b.classList.toggle('active', b === btn));
        AUDIO.action(titlePose === 'tieshankao' ? 'basketball' : 'dance');
      });
    });

    document.querySelectorAll('.pose-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.pose;
        CHAR3D.resetTrail('main');
        clearTimeout(idleTimer);
        stagePose = p;
        const lightMap = {
          tieshankao: ['#ff8533', '#ffd166'],
          dribble_spin: ['#2de2e6', '#ff4d7d'],
          dance: ['#9b72ff', '#2de2e6'],
          sing: ['#ff5d8f', '#ffd166'],
          rap: ['#2de2e6', '#38e59d'],
          eat: ['#38e59d', '#ffd166'],
          live: ['#ff4d7d', '#ffffff'],
          superstar: ['#ffd166', '#ff4d7d']
        };
        stageLights = lightMap[p] || ['#9b72ff', '#2de2e6'];
        document.querySelectorAll('.pose-btn').forEach((b) => b.classList.toggle('active', b === btn));
        AUDIO.action(p === 'tieshankao' ? 'basketball' : p === 'sing' ? 'vocal' : p === 'eat' ? 'eat' : p === 'rap' ? 'rap' : 'dance');
        const labelMap = {
          tieshankao: '铁山靠！💥 看我这记肩撞冲击波！',
          dribble_spin: '运球转身 360°！🌀 残影拉满！',
          dance: '燃炸热舞模式启动！均衡器炸场！',
          sing: '♪ 立麦全开麦！高音直冲云霄！',
          rap: 'Yo！低音炮炸响，双押三押走起！',
          eat: '干饭魂燃烧！坐在桌前炫黄焖鸡！',
          live: '大家好呀～给直播间的宝子们挥手比心！',
          superstar: '顶流驾到！领奖台金币雨下起来！'
        };
        setSpeech(labelMap[p] || '舞台模式切换！');
        spawnDanmaku(p === 'tieshankao' ? 'basketball' : p === 'sing' ? 'vocal' : p === 'eat' ? 'eat' : p === 'rap' ? 'rap' : 'dance');
      });
    });

    document.querySelectorAll('.arcade-btn').forEach((b) => {
      b.addEventListener('click', () => { AUDIO.click(); openMinigameModal(b.dataset.practice, 'practice', 'normal'); });
    });

    $('btn-event-close').addEventListener('click', () => { AUDIO.click(); $('modal-event').classList.remove('open'); actionLocked = false; renderHUD(); });

    document.querySelectorAll('.exam-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        AUDIO.click(); mgCtx.selectedFinaleGame = btn.dataset.game;
        document.querySelectorAll('.exam-pick-btn').forEach((x) => x.classList.toggle('active', x === btn));
      });
    });
    $('btn-exam-play').addEventListener('click', () => {
      AUDIO.click(); $('modal-exam').classList.remove('open');
      const ex = mgCtx.exam;
      openMinigameModal(ex.game === 'choose' ? mgCtx.selectedFinaleGame : ex.game, 'exam', ex.difficulty, ex);
    });
    $('btn-exam-skip').addEventListener('click', () => {
      AUDIO.click(); $('modal-exam').classList.remove('open');
      const ex = mgCtx.exam;
      finishExamFlow(ex, getAutoExamRank(ex), Math.round((state.vocal + state.dance + state.rap + state.basketball) * 1.4));
    });

    $('btn-mg-start').addEventListener('click', beginMinigamePlay);
    $('btn-mg-retry').addEventListener('click', beginMinigamePlay);
    $('btn-mg-done').addEventListener('click', () => { AUDIO.click(); closeMinigameModal(true); });
    $('btn-mg-close').addEventListener('click', () => { AUDIO.click(); closeMinigameModal(false); });

    $('btn-ending-replay').addEventListener('click', startNewGame);
    $('btn-ending-title').addEventListener('click', () => { AUDIO.click(); updateTitleBest(); showScreen('title'); });
    $('btn-ending-copy').addEventListener('click', () => {
      AUDIO.click();
      navigator.clipboard?.writeText(pendingEndingSummary).then(() => toast('📋 战绩已复制！')).catch(() => toast('可截图分享 3D 战绩！'));
    });
  }

  function init() {
    buildActionDeck();
    bindEvents();
    bindOrbitControls();
    updateTitleBest();
    mountMainCanvas('title');
    $('hud-ach-count').textContent = `${meta.unlocked.length}/${DATA.ACHIEVEMENTS.length}`;
    if (!mainRenderer) {
      toast('当前浏览器未启用 WebGL，请使用新版 Chrome / Safari 体验 3D 版！');
      return;
    }
    requestAnimationFrame(renderLoop);
  }

  init();
})();
