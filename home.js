(() => {
  const root = document.documentElement;
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motionOff = () => prefersReduced.matches;

  // Hero QR Popover
  const qrBtn = document.getElementById('qr-btn');
  const qrPop = document.getElementById('qr-popover');
  if (qrBtn && qrPop) {
    qrBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = qrPop.hidden;
      qrPop.hidden = !open;
      qrBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!qrPop.hidden && !qrPop.contains(e.target) && e.target !== qrBtn) {
        qrPop.hidden = true;
        qrBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !qrPop.hidden) {
        qrPop.hidden = true;
        qrBtn.setAttribute('aria-expanded', 'false');
        qrBtn.focus();
      }
    });
  }

  // Theme & Paper labels synced with site.js theme persistence
  const paperPills = [...document.querySelectorAll('.paper-pill')];
  const themeStatus = document.getElementById('theme-status');
  const livePaperTag = document.getElementById('live-paper-tag');
  const themeLabels = { olive: 'Olive', parchment: 'Parchment', rose: 'Rose', lavender: 'Lavender', evening: 'Evening', pine: 'Midnight Pine', indigo: 'Fountain Indigo', plum: 'Plum Velvet' };
  const paperLabels = { plain: 'Plain', aged: 'Aged', parchment: 'Parchment', waveLines: 'Wave Lines', dotGrid: 'Dot Grid', fineLinen: 'Fine Linen', washiSilk: 'Washi Silk', rainyWindow: 'Rainy Window' };
  let currentThemeLabel = themeLabels[root.dataset.theme] || 'Olive';
  let currentPaperLabel = paperLabels[root.dataset.paper] || 'Fine Linen';

  function updateStyleLabels() {
    if (themeStatus) themeStatus.textContent = `${currentThemeLabel} · ${currentPaperLabel}`;
    if (livePaperTag) livePaperTag.textContent = `${currentPaperLabel} · ${currentThemeLabel}`;
  }
  window.addEventListener('zolio:theme', (e) => {
    currentThemeLabel = themeLabels[e.detail?.theme] || 'Olive';
    updateStyleLabels();
  });
  window.addEventListener('zolio:paper', (e) => {
    currentPaperLabel = paperLabels[e.detail?.paper] || 'Fine Linen';
    updateStyleLabels();
  });
  updateStyleLabels();

  // Interactive Today Phone (Hero)
  const moodCards = [...document.querySelectorAll('#hero-mood-grid .mood-card')];
  const headerMoodIcon = document.getElementById('header-mood-icon');
  const headerMoodLabel = document.getElementById('header-mood-label');
  const habitButtons = [...document.querySelectorAll('#hero-habits .habit-pill')];
  const todoButtons = [...document.querySelectorAll('#hero-todos .todo-row')];
  const pauseBtn = document.getElementById('hero-pause');

  let userPaused = false;
  let timers = [];
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function setMood(moodName) {
    moodCards.forEach(card => {
      const on = card.dataset.mood === moodName;
      card.classList.toggle('selected', on);
      card.setAttribute('aria-checked', String(on));
      if (on && headerMoodIcon && headerMoodLabel) {
        const svg = card.querySelector('svg').cloneNode(true);
        svg.setAttribute('width', '14');
        svg.setAttribute('height', '14');
        headerMoodIcon.replaceChildren(svg);
        headerMoodLabel.textContent = moodName;
      }
    });
  }
  function setHabitState(btn, marked) {
    btn.classList.toggle('marked', marked);
    btn.setAttribute('aria-pressed', String(marked));
    const markEl = btn.querySelector('.h-mark');
    const raw = markEl.textContent.replace(/^✓\s*/, '');
    markEl.textContent = marked ? `✓ ${raw}` : raw;
  }
  function setTodoState(btn, done) {
    btn.classList.toggle('done', done);
    btn.setAttribute('aria-pressed', String(done));
  }
  function updatePauseIcon() {
    if (!pauseBtn) return;
    pauseBtn.textContent = userPaused ? '▶' : '⏸';
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    pauseBtn.setAttribute('aria-label', userPaused ? 'Play preview animation' : 'Pause preview animation');
  }
  function pauseForInteraction() {
    if (!userPaused) {
      userPaused = true;
      clearTimers();
      updatePauseIcon();
      const cur = document.getElementById('live-cursor');
      if (cur) cur.style.display = 'none';
    }
  }
  moodCards.forEach(card => card.addEventListener('click', () => { pauseForInteraction(); setMood(card.dataset.mood); }));
  habitButtons.forEach(btn => btn.addEventListener('click', () => { pauseForInteraction(); setHabitState(btn, !btn.classList.contains('marked')); }));
  todoButtons.forEach(btn => btn.addEventListener('click', () => { pauseForInteraction(); setTodoState(btn, !btn.classList.contains('done')); }));

  const scenes = [
    { weekday: 'SUNDAY', date: '20 December', text: 'Called an old friend after months. Still felt like no time had passed.', mood: 'Good', habits: [true, true, true, false], todos: [true, true, false] },
    { weekday: 'WEDNESDAY', date: '26 November', text: 'Forgot to buy salt, ordered food instead. Actually a really good night.', mood: 'Great', habits: [true, false, true, true], todos: [true, false, true] },
    { weekday: 'MONDAY', date: '15 December', text: 'Long day at work. Sat outside for ten minutes with tea and felt human again.', mood: 'Okay', habits: [false, true, true, false], todos: [true, true, true] }
  ];
  let sceneIdx = 0;
  const liveWeekday = document.getElementById('live-weekday');
  const liveDate = document.getElementById('live-date');
  const liveText = document.getElementById('live-text');
  const liveCursor = document.getElementById('live-cursor');

  function applyStaticScene(s) {
    liveWeekday.textContent = s.weekday;
    liveDate.textContent = s.date;
    liveText.textContent = s.text;
    liveCursor.style.display = 'none';
    setMood(s.mood);
    habitButtons.forEach((b, i) => setHabitState(b, s.habits[i]));
    todoButtons.forEach((b, i) => setTodoState(b, s.todos[i]));
  }
  let heroVisible = true;
  function playScene() {
    clearTimers();
    const s = scenes[sceneIdx];
    if (motionOff() || userPaused || document.hidden || !heroVisible) { applyStaticScene(s); return; }
    liveWeekday.textContent = s.weekday;
    liveDate.textContent = s.date;
    liveText.textContent = '';
    liveCursor.style.display = 'inline-block';
    habitButtons.forEach(b => setHabitState(b, false));
    todoButtons.forEach(b => setTodoState(b, false));

    const chars = [...s.text];
    chars.forEach((ch, i) => { timers.push(setTimeout(() => { liveText.textContent += ch; }, 220 + i * 32)); });
    const endType = 220 + chars.length * 32;
    timers.push(setTimeout(() => setMood(s.mood), endType + 320));
    s.habits.forEach((on, i) => { if (on) timers.push(setTimeout(() => setHabitState(habitButtons[i], true), endType + 750 + i * 260)); });
    s.todos.forEach((on, i) => { if (on) timers.push(setTimeout(() => setTodoState(todoButtons[i], true), endType + 1700 + i * 340)); });
    timers.push(setTimeout(() => { sceneIdx = (sceneIdx + 1) % scenes.length; playScene(); }, endType + 3800));
  }
  if (pauseBtn && liveText) {
    pauseBtn.addEventListener('click', () => { userPaused = !userPaused; updatePauseIcon(); playScene(); });
    setMood('Good');
    updatePauseIcon();
    playScene();
  }

  // Quick Question memory hook
  const memories = [
    { before: 'Do you remember what made you ', key: 'laugh', after: ' last week?', yes: "Nice. That's worth keeping.", no: "That's okay. Most days just slip by." },
    { before: 'Do you remember your last ', key: 'really good talk', after: ' with someone?', yes: 'Talks like that stay with you.', no: "That's okay. Busy weeks blur." },
    { before: 'Was someone ', key: 'kind', after: ' to you this week?', yes: 'Hold on to that.', no: "That's okay. Small kindness is easy to miss." },
    { before: 'Did you feel ', key: 'proud', after: ' of yourself this week?', yes: 'Good. Keep that feeling.', no: "That's okay. Small wins count too." },
    { before: 'Do you remember the ', key: 'best part', after: ' of last weekend?', yes: 'Days like that are worth keeping.', no: "That's okay. Weekends go fast." }
  ];
  let memIdx = 0;
  const memQ = document.getElementById('memory-question');
  const memYes = document.getElementById('mem-yes');
  const memNo = document.getElementById('mem-no');
  const memReply = document.getElementById('memory-reply');
  const memNext = document.getElementById('mem-next');
  if (memQ && memYes && memNo && memReply && memNext) {
    function renderMemory() {
      const m = memories[memIdx];
      memQ.innerHTML = `${m.before}<em>${m.key}</em>${m.after}`;
      memYes.classList.remove('picked');
      memNo.classList.remove('picked');
      memReply.textContent = 'Most people say \u201cNot really\u201d. That is why a 20-second notebook helps.';
    }
    memYes.addEventListener('click', () => { memYes.classList.add('picked'); memNo.classList.remove('picked'); memReply.textContent = memories[memIdx].yes; });
    memNo.addEventListener('click', () => { memNo.classList.add('picked'); memYes.classList.remove('picked'); memReply.textContent = memories[memIdx].no; });
    memNext.addEventListener('click', () => { memIdx = (memIdx + 1) % memories.length; renderMemory(); });
  }

  // Card 1: Clear Before / After memory switch
  const blurStage = document.getElementById('blur-stage');
  const blurWithout = document.getElementById('blur-without');
  const blurWith = document.getElementById('blur-with');
  const memFoot = document.getElementById('mem-foot');
  if (blurStage && blurWithout && blurWith) {
    function setBlurState(kept) {
      blurStage.classList.toggle('kept', kept);
      blurWith.setAttribute('aria-selected', String(kept));
      blurWithout.setAttribute('aria-selected', String(!kept));
      if (memFoot) {
        memFoot.textContent = kept
          ? '✓ Two lines saved, whole week still vivid.'
          : '6 months later: the whole week blurs into one.';
      }
    }
    blurWithout.addEventListener('click', () => setBlurState(false));
    blurWith.addEventListener('click', () => setBlurState(true));
    setBlurState(true);
  }

  // Card 2: Interactive Gap Note toggle (no broken streak)
  const gapStage = document.getElementById('gap-stage');
  const gapBridge = document.getElementById('gap-bridge');
  const gapStatus = document.getElementById('gap-status');
  const gapToggle = document.getElementById('gap-toggle');
  if (gapStage && gapBridge && gapStatus && gapToggle) {
    let showNote = true;
    gapToggle.addEventListener('click', () => {
      showNote = !showNote;
      gapStage.classList.toggle('plain-gap', !showNote);
      gapBridge.innerHTML = showNote
        ? '<small>Wed - Sat · 4 days away</small><strong>&ldquo;Busy travel week&rdquo;</strong>'
        : '<small>Wed - Sat · 4 quiet days</small><strong>Nothing broken</strong>';
      gapStatus.textContent = showNote
        ? 'Gap saved calmly. Ready for today.'
        : 'Skipped 4 days? Just open today.';
      gapToggle.textContent = showNote ? 'Show empty days' : 'Add a gap note';
    });
  }

  // Card 3: Real miniature Burn flame & Shred strips interaction
  const burnBox = document.getElementById('burn-box');
  const burnBtn = document.getElementById('burn-btn');
  const shredBtn = document.getElementById('shred-btn');
  const releaseReset = document.getElementById('release-reset');
  const burnAfterTitle = document.getElementById('burn-after-title');
  if (burnBox && burnBtn && shredBtn && releaseReset) {
    function runRelease(mode) {
      burnBox.classList.remove('is-burning', 'is-shredding', 'released');
      void burnBox.offsetWidth;
      burnBox.classList.add(mode === 'burn' ? 'is-burning' : 'is-shredding', 'released');
      if (burnAfterTitle) {
        burnAfterTitle.textContent = mode === 'burn'
          ? 'Burned. Not saved anywhere.'
          : 'Shredded. Off your mind.';
      }
      burnBtn.hidden = true;
      shredBtn.hidden = true;
      releaseReset.hidden = false;
    }
    burnBtn.addEventListener('click', () => runRelease('burn'));
    shredBtn.addEventListener('click', () => runRelease('shred'));
    releaseReset.addEventListener('click', () => {
      burnBox.classList.remove('is-burning', 'is-shredding', 'released');
      burnBtn.hidden = false;
      shredBtn.hidden = false;
      releaseReset.hidden = true;
    });
  }

  // Four Spaces Tour + Real App Burn & Shred Canvases
  const tabs = [...document.querySelectorAll('.tour-tab')];
  const panels = [...document.querySelectorAll('.tour-panel')];
  const phoneTabs = [...document.querySelectorAll('#phone-tabbar .ptab-item')];
  const mobilePills = [...document.querySelectorAll('.mobile-pill')];
  const mobileCopy = document.getElementById('mobile-active-copy');
  const desktopQuery = matchMedia('(min-width: 921px)');
  let activeStep = 0;

  const pauseStage = document.getElementById('pause-stage');
  const pauseModeBtns = [...document.querySelectorAll('.pause-mode-btn')];
  const pauseScenes = [...document.querySelectorAll('.pause-scene')];
  const pReflectText = document.getElementById('pause-reflect-text');
  const pReflectCursor = document.getElementById('pause-reflect-cursor');
  const pSavedPill = document.getElementById('reflect-saved-pill');
  const burnCanvas = document.getElementById('burn-canvas');
  const shredCanvas = document.getElementById('shred-canvas');
  const burnDoneMsg = document.getElementById('burn-done-msg');
  const shredDoneMsg = document.getElementById('shred-done-msg');
  const reflectSample = "Saying yes to things I didn't have time for. Need to protect my evenings better.";

  function rHash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); }
  function rHash2(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return h - Math.floor(h); }
  function rNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = rHash2(ix, iy), b = rHash2(ix + 1, iy), c = rHash2(ix, iy + 1), d = rHash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function rFbm(x, y) {
    let v = 0, amp = 0.5;
    for (let i = 0; i < 4; i++) { v += amp * rNoise(x, y); x *= 2.02; y *= 2.02; amp *= 0.5; }
    return v;
  }
  function renderPaperBitmap(w, h, lines) {
    const pageC = document.createElement('canvas');
    pageC.width = w; pageC.height = h;
    const pctx = pageC.getContext('2d');
    pctx.fillStyle = '#faf5ea';
    pctx.fillRect(0, 0, w, h);
    pctx.strokeStyle = 'rgba(130, 118, 96, 0.14)';
    pctx.lineWidth = 1;
    for (let y = 34; y < h - 12; y += 22) { pctx.beginPath(); pctx.moveTo(12, y); pctx.lineTo(w - 12, y); pctx.stroke(); }
    pctx.strokeStyle = 'rgba(160, 145, 120, 0.35)';
    pctx.strokeRect(0.5, 0.5, w - 1, h - 1);

    const inkC = document.createElement('canvas');
    inkC.width = w; inkC.height = h;
    const ictx = inkC.getContext('2d');
    ictx.font = '300 11px "ZolioHand", "Iowan Old Style", Georgia, serif';
    ictx.fillStyle = '#2c251f';
    let y = 30;
    for (const line of lines) { ictx.fillText(line, 13, y); y += 22; }
    pctx.drawImage(inkC, 0, 0);
    return { pageCanvas: pageC, pageData: pctx.getImageData(0, 0, w, h).data, inkData: ictx.getImageData(0, 0, w, h).data };
  }

  const BW = 156, BH = 186;
  let burnAsset = renderPaperBitmap(BW, BH, [
    'Still annoyed about that',
    'meeting this afternoon.',
    '',
    'I am tired of replaying it.',
    'Not carrying this into',
    'tomorrow.'
  ]);
  const burnIgn = new Float32Array(BW * BH);
  const burnCr = new Float32Array(BW * BH);
  (() => {
    const ix = BW * 0.88, iy = BH * 1.03;
    const maxD = Math.sqrt(BW * BW + (BH * 0.72) * (BH * 0.72));
    let mn = 1e9, mx = -1e9;
    for (let y = 0; y < BH; y++) {
      for (let x = 0; x < BW; x++) {
        const i = y * BW + x;
        const dx = x - ix, dy = (y - iy) * 0.72;
        const v = Math.sqrt(dx * dx + dy * dy) / maxD * 0.8 + rFbm(x * 0.022, y * 0.022) * 0.36;
        burnIgn[i] = v;
        if (v < mn) mn = v;
        if (v > mx) mx = v;
        burnCr[i] = rFbm(x * 0.07 + 31, y * 0.07 + 17);
      }
    }
    for (let i = 0; i < burnIgn.length; i++) burnIgn[i] = (burnIgn[i] - mn) / (mx - mn);
  })();
  const burnOff = document.createElement('canvas');
  burnOff.width = BW; burnOff.height = BH;
  const burnOffCtx = burnOff.getContext('2d');
  const burnOutImg = burnOffCtx.createImageData(BW, BH);

  const SW = 152, SH = 132;
  let shredAsset = renderPaperBitmap(SW, SH, [
    'Kept comparing myself',
    'to everyone online again.',
    '',
    'Closing the phone early',
    'and letting it go.'
  ]);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      burnAsset = renderPaperBitmap(BW, BH, [
        'Still annoyed about that',
        'meeting this afternoon.',
        '',
        'I am tired of replaying it.',
        'Not carrying this into',
        'tomorrow.'
      ]);
      shredAsset = renderPaperBitmap(SW, SH, [
        'Kept comparing myself',
        'to everyone online again.',
        '',
        'Closing the phone early',
        'and letting it go.'
      ]);
    });
  }

  let activeRaf = null;
  function stopRitualRaf() { if (activeRaf !== null) { cancelAnimationFrame(activeRaf); activeRaf = null; } }

  function startBurnCanvas(onDone) {
    if (!burnCanvas) return;
    stopRitualRaf();
    burnDoneMsg.classList.remove('show');
    const ctx = burnCanvas.getContext('2d');
    const CW = burnCanvas.width, CH = burnCanvas.height;
    const px0 = Math.round((CW - BW) / 2), py0 = 26;
    const ash = [], smoke = [], spawned = new Uint8Array(BW * BH);
    let start = null, last = null;
    const delayMs = 450, burnDurMs = 5400;

    function paintBurnFrame(uT, timeSec, dt) {
      ctx.clearRect(0, 0, CW, CH);
      const fireGlow = Math.max(0, Math.sin(Math.min(1, Math.max(0, uT)) * Math.PI));
      if (fireGlow > 0.01) {
        const g = ctx.createRadialGradient(CW * 0.56, CH * 0.55, 10, CW * 0.5, CH * 0.5, 140);
        g.addColorStop(0, `rgba(224, 119, 46, ${0.22 * fireGlow})`);
        g.addColorStop(1, 'rgba(20, 17, 16, 0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
      }
      const src = burnAsset.pageData, inkD = burnAsset.inkData, out = burnOutImg.data;
      const flickSeed = Math.floor(timeSec * 24) * 7.13, emberSeed = Math.floor(timeSec * 18);
      for (let y = 0; y < BH; y++) {
        for (let x = 0; x < BW; x++) {
          const i = y * BW + x, o = i * 4;
          const ink = inkD[o + 3] / 255;
          const ign = burnIgn[i] + (rHash2(x * 1.7, y * 1.7) - 0.5) * 0.006;
          const d = uT - ign;
          let r = src[o], g = src[o + 1], b = src[o + 2], a = 255;
          if (d < -0.11) {}
          else if (d < -0.035) { const q = (d + 0.11) / 0.075; r *= (1 - 0.04 * q); g *= (1 - 0.12 * q); b *= (1 - 0.30 * q); }
          else if (d < 0.0) { let q = (d + 0.035) / 0.035; q *= q; r = r * 0.96 * (1 - q) + 62 * q; g = g * 0.88 * (1 - q) + 34 * q; b = b * 0.70 * (1 - q) + 16 * q; }
          else if (d < 0.014) {
            const q = d / 0.014, fl = 0.78 + 0.34 * rHash2(x + flickSeed, y + flickSeed);
            r = Math.min(255, 255 * fl); g = Math.min(255, (208 - 150 * q) * fl); b = Math.min(255, (100 - 86 * q) * fl);
            if (!spawned[i] && Math.random() < 0.004 && smoke.length < 28) {
              spawned[i] = 1;
              smoke.push({ x: px0 + x, y: py0 + y, r: 9 + Math.random() * 10, vx: (Math.random() - 0.5) * 0.18, vy: -0.35 - Math.random() * 0.25, age: 0, life: 1300 + Math.random() * 900 });
            }
          } else {
            const inked = ink > 0.35, ce = 0.05 + burnCr[i] * 0.075 + (inked ? 0.028 : 0);
            if (d < ce) {
              const speck = rHash2(x * 0.37 + 11, y * 0.37 + 11) * 34, base = 19 + speck * 0.45;
              r = base + 5; g = base + 1; b = Math.max(0, base - 2);
              if (inked) { const v = 92 + (ink - 0.35) * 40; r = v + 3; g = v; b = v - 4; }
              if (d < 0.034 && rHash2(x * 0.5 + emberSeed, y * 0.5 + emberSeed) < 0.014) { r = 214; g = 90; b = 32; }
              if (d > ce - 0.012) a = Math.max(0, ((ce - d) / 0.012) * 255);
            } else {
              a = 0;
              if (spawned[i] < 2 && Math.random() < 0.016 && ash.length < 180) {
                spawned[i] = 2;
                ash.push({ x: px0 + x, y: py0 + y, vx: (Math.random() - 0.5) * 0.45, vy: -0.45 - Math.random() * 0.65, age: 0, life: 1100 + Math.random() * 1100, ink: inked, size: 1.1 + Math.random() * 1.6 });
              }
            }
          }
          out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a;
        }
      }
      burnOffCtx.putImageData(burnOutImg, 0, 0);
      ctx.drawImage(burnOff, px0, py0);
      const k = dt / 16.67;
      for (let i = smoke.length - 1; i >= 0; i--) {
        const sm = smoke[i]; sm.age += dt;
        if (sm.age >= sm.life) { smoke.splice(i, 1); continue; }
        sm.x += sm.vx * k; sm.y += sm.vy * k; sm.r += 0.14 * k;
        const alpha = 0.14 * Math.sin(Math.PI * sm.age / sm.life);
        const rg = ctx.createRadialGradient(sm.x, sm.y, 1, sm.x, sm.y, sm.r);
        rg.addColorStop(0, `rgba(180, 168, 156, ${alpha})`); rg.addColorStop(1, 'rgba(180, 168, 156, 0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = ash.length - 1; i >= 0; i--) {
        const p = ash[i]; p.age += dt;
        if (p.age >= p.life) { ash.splice(i, 1); continue; }
        p.vx += Math.sin(timeSec * 2.5 + i) * 0.012 * k; p.x += p.vx * k; p.y += p.vy * k;
        const t = p.age / p.life, alpha = Math.pow(1 - t, 1.4) * (p.ink ? 0.92 : 0.8), hot = !p.ink && p.age < 420;
        ctx.fillStyle = p.ink ? `rgba(173, 171, 166, ${alpha})` : (hot ? `rgba(224, 119, 46, ${alpha})` : `rgba(44, 40, 37, ${alpha})`);
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    }
    if (motionOff()) { paintBurnFrame(0.42, 1.0, 16); return; }
    function tick(ts) {
      if (start === null) { start = ts; last = ts; }
      const dt = Math.min(48, ts - last); last = ts;
      const elapsed = ts - start;
      const uT = elapsed < delayMs ? -0.15 : -0.15 + ((elapsed - delayMs) / burnDurMs) * 1.42;
      paintBurnFrame(uT, elapsed / 1000, dt);
      if (uT > 1.18) burnDoneMsg.classList.add('show');
      if (elapsed < delayMs + burnDurMs + 1300) activeRaf = requestAnimationFrame(tick);
      else { activeRaf = null; if (onDone) onDone(); }
    }
    activeRaf = requestAnimationFrame(tick);
  }

  function startShredCanvas(onDone) {
    if (!shredCanvas) return;
    stopRitualRaf();
    shredDoneMsg.classList.remove('show');
    const ctx = shredCanvas.getContext('2d');
    const CW = shredCanvas.width, CH = shredCanvas.height;
    const SET_MS = 550, PAUSE_MS = 280, FEED_MS = 3400, STRIPS = 26, BAND_H = 9, HANG = 20;
    const slotY = Math.round(CH * 0.56), scale = 0.84, pw = SW * scale, ph = SH * scale, px = (CW - pw) / 2, stripW = pw / STRIPS;
    const bands = Math.ceil(ph / BAND_H), floorTop = CH - 64, floorBot = CH - 12;
    const splay = Array.from({ length: STRIPS }, (_, i) => (i - (STRIPS - 1) / 2) * 0.12 + (rHash(i * 7) - 0.5) * 0.7);
    const chips = [];
    let firstDet = bands, fed = 0, pulse = 1, pulseT = 0, speed = 0, settleAt = null, start = null, last = null;

    function drawSlot() {
      const l = px - 14, r = px + pw + 14;
      const g = ctx.createLinearGradient(0, slotY - 8, 0, slotY + 14);
      g.addColorStop(0, 'rgba(40,44,38,0)'); g.addColorStop(0.35, 'rgba(40,44,38,0.12)'); g.addColorStop(1, 'rgba(40,44,38,0)');
      ctx.fillStyle = g; ctx.fillRect(l - 12, slotY - 8, r - l + 24, 22);
      ctx.fillStyle = '#23261f'; ctx.beginPath(); ctx.roundRect(l, slotY - 2, r - l, 4, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(l + 2, slotY + 2.2, r - l - 4, 1);
    }
    function spawnBand(b, pageTop) {
      const top = pageTop + b * BAND_H, h = Math.min(BAND_H, ph - b * BAND_H);
      for (let i = 0; i < STRIPS; i++) {
        chips.push({
          sx: (i * stripW) / scale, sy: (b * BAND_H) / scale, sw: stripW / scale, sh: h / scale,
          x: px + i * stripW + splay[i] * 1.4 + stripW / 2, y: top + h / 2,
          w: stripW * (0.84 + rHash(b * 97 + i) * 0.16), h,
          vx: splay[i] * 0.05 + (Math.random() - 0.5) * 0.85, vy: speed * (0.45 + Math.random()) + Math.random() * 1.0,
          drag: 0.955 + Math.random() * 0.03, rot: (Math.random() - 0.5) * 0.3, vr: (Math.random() - 0.5) * 0.09,
          spin: Math.random() * Math.PI * 2, vs: 0.06 + Math.random() * 0.12, phase: Math.random() * Math.PI * 2,
          rest: 0, settled: false, flat: 1, back: false
        });
      }
    }
    if (motionOff()) { ctx.clearRect(0, 0, CW, CH); ctx.drawImage(shredAsset.pageCanvas, px, slotY - ph + 4, pw, ph); drawSlot(); return; }
    function tick(ts) {
      if (start === null) { start = ts; last = ts; }
      const dt = Math.min(40, ts - last); last = ts;
      const k = dt / 16.67, el = ts - start;
      const sp = Math.min(1, el / SET_MS), ease = 1 - Math.pow(1 - sp, 3), setScale = 1 + (scale - 1) * ease;
      const restTop = slotY - ph + 4, setTop = 18 + (restTop - 18) * ease;
      speed = 0;
      if (el > SET_MS + PAUSE_MS && fed < ph + HANG + BAND_H) {
        pulseT -= dt;
        if (pulseT <= 0) { pulse = 0.75 + Math.random() * 0.5; pulseT = 140 + Math.random() * 100; }
        const phase = Math.max(0, Math.min(1, 1 - pulseT / 240));
        speed = (ph / FEED_MS) * 16.67 * pulse * (0.55 + 0.9 * Math.sin(Math.PI * phase));
        fed += speed * k;
      }
      const pageTop = (el < SET_MS ? setTop : restTop) + fed, jitter = speed > 0 ? (Math.random() - 0.5) * 0.55 : 0;
      for (let b = firstDet - 1; b >= 0; b--) {
        if (pageTop + b * BAND_H >= slotY + HANG) { firstDet = b; spawnBand(b, pageTop); } else break;
      }
      let moving = 0;
      for (const c of chips) {
        if (c.settled) continue;
        moving++; c.vy += 0.085 * k; c.vx += Math.sin(el * 0.004 + c.phase) * 0.028 * k; c.vx *= 0.985; c.vy *= c.drag;
        c.x += c.vx * k; c.y += c.vy * k; c.rot += c.vr * k; c.spin += c.vs * k;
        if (c.rest === 0 && c.y > slotY + 26) {
          const m = Math.exp(-Math.pow((c.x - CW / 2) / (pw * 0.42), 2));
          c.rest = floorBot - (floorBot - floorTop) * m * Math.pow(Math.random(), 0.6) - Math.random() * 5;
        }
        if (c.rest !== 0 && c.y >= c.rest) { c.y = c.rest; c.settled = true; c.flat = 0.35 + Math.abs(Math.cos(c.spin)) * 0.65; c.back = Math.cos(c.spin) < 0; }
      }
      if (firstDet === 0 && moving === 0 && settleAt === null) settleAt = el + 550;
      ctx.clearRect(0, 0, CW, CH);
      if (el < SET_MS) {
        const w = SW * setScale, h = SH * setScale;
        ctx.save(); ctx.shadowColor = 'rgba(30, 34, 28, 0.16)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
        ctx.drawImage(shredAsset.pageCanvas, (CW - w) / 2, setTop, w, h); ctx.restore(); drawSlot();
      } else {
        const visH = Math.max(0, Math.min(ph, slotY - pageTop));
        if (visH > 0) {
          ctx.save(); ctx.shadowColor = 'rgba(30, 34, 28, 0.15)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
          ctx.drawImage(shredAsset.pageCanvas, 0, 0, SW, visH / scale, px + jitter, pageTop, pw, visH); ctx.restore();
        }
        drawSlot();
        const rTop = Math.max(0, slotY - pageTop), rBot = Math.min(firstDet * BAND_H, ph);
        if (rBot > rTop) {
          const hy = pageTop + rBot - slotY;
          for (let i = 0; i < STRIPS; i++) {
            const dx = px + i * stripW + splay[i] * Math.min(1, hy / HANG) * 1.4 + jitter;
            ctx.drawImage(shredAsset.pageCanvas, (i * stripW) / scale, rTop / scale, stripW / scale, (rBot - rTop) / scale, dx, slotY + 2, Math.max(1, stripW - 0.6), rBot - rTop);
          }
        }
      }
      const fade = settleAt === null ? 1 : Math.max(0, Math.min(1, 1 - (el - settleAt) / 1100));
      if (chips.length && fade > 0) {
        ctx.save(); ctx.globalAlpha = fade;
        for (const c of chips) {
          const fl = c.settled ? c.flat : Math.cos(c.spin), back = c.settled ? c.back : fl < 0, f = Math.max(0.14, Math.abs(fl));
          ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.scale(1, f);
          if (back) { ctx.fillStyle = '#ede5d6'; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); }
          else ctx.drawImage(shredAsset.pageCanvas, c.sx, c.sy, c.sw, c.sh, -c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
        }
        ctx.restore();
      }
      if (settleAt !== null && el > settleAt + 350) shredDoneMsg.classList.add('show');
      if (settleAt === null || el < settleAt + 1450) activeRaf = requestAnimationFrame(tick);
      else { activeRaf = null; if (onDone) onDone(); }
    }
    activeRaf = requestAnimationFrame(tick);
  }

  let pauseAuto = true, pauseTimers = [];
  function clearPauseTimers() { pauseTimers.forEach(clearTimeout); pauseTimers = []; stopRitualRaf(); }
  function runPauseMode(modeName, fromUser = false) {
    if (!pauseStage) return;
    clearPauseTimers();
    if (fromUser) pauseAuto = false;
    pauseStage.classList.toggle('is-burn', modeName === 'burn');
    pauseStage.classList.toggle('is-shred', modeName === 'shred');
    pauseModeBtns.forEach(btn => {
      const on = btn.dataset.pmode === modeName;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-selected', String(on));
    });
    pauseScenes.forEach(sc => sc.classList.toggle('on', sc.dataset.pscene === modeName));
    if (modeName === 'reflect') {
      if (motionOff()) { pReflectText.textContent = reflectSample; pReflectCursor.style.display = 'none'; pSavedPill.classList.add('show'); }
      else {
        pReflectText.textContent = ''; pReflectCursor.style.display = 'inline-block'; pSavedPill.classList.remove('show');
        const chars = [...reflectSample];
        chars.forEach((ch, i) => { pauseTimers.push(setTimeout(() => { pReflectText.textContent += ch; }, 160 + i * 26)); });
        const end = 160 + chars.length * 26;
        pauseTimers.push(setTimeout(() => { pReflectCursor.style.display = 'none'; pSavedPill.classList.add('show'); }, end + 240));
        if (pauseAuto && activeStep === 2) pauseTimers.push(setTimeout(() => runPauseMode('burn'), end + 1800));
      }
    } else if (modeName === 'burn') {
      startBurnCanvas(() => { if (pauseAuto && activeStep === 2) pauseTimers.push(setTimeout(() => runPauseMode('shred'), 700)); });
    } else if (modeName === 'shred') {
      startShredCanvas(() => { if (pauseAuto && activeStep === 2) pauseTimers.push(setTimeout(() => runPauseMode('reflect'), 700)); });
    }
  }
  pauseModeBtns.forEach(btn => btn.addEventListener('click', () => runPauseMode(btn.dataset.pmode, true)));
  document.querySelectorAll('[data-replay]').forEach(btn => btn.addEventListener('click', () => runPauseMode(btn.dataset.replay, true)));

  function selectTab(index, focusTab = false) {
    const changed = index !== activeStep;
    if (!changed && !focusTab) return;
    activeStep = index;
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      panels[i].classList.toggle('active', on);
      if (phoneTabs[i]) phoneTabs[i].classList.toggle('on', on);
      if (mobilePills[i]) mobilePills[i].setAttribute('aria-selected', String(on));
    });
    const desc = tabs[index]?.querySelector('.tour-desc')?.textContent;
    if (desc && mobileCopy) mobileCopy.textContent = desc;
    if (focusTab) tabs[index].focus();
    if (index === 2) { pauseAuto = true; runPauseMode('reflect'); }
    else clearPauseTimers();
  }
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => selectTab(idx));
    tab.addEventListener('keydown', (e) => {
      let next = idx;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else return;
      e.preventDefault();
      selectTab(next, true);
    });
  });
  phoneTabs.forEach((ptab, idx) => ptab.addEventListener('click', () => selectTab(idx)));
  mobilePills.forEach((mp, idx) => mp.addEventListener('click', () => selectTab(idx)));

  if ('IntersectionObserver' in window && tabs.length) {
    const stepIO = new IntersectionObserver((entries) => {
      if (!desktopQuery.matches) return;
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const idx = Number(entry.target.dataset.step);
          if (!Number.isNaN(idx)) selectTab(idx);
        }
      });
    }, { rootMargin: '-40% 0px -40% 0px', threshold: 0.05 });
    tabs.forEach(tab => stepIO.observe(tab));
  }

  document.querySelectorAll('.oli-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      chip.parentElement.querySelectorAll('.oli-chip').forEach(c => c.classList.remove('picked'));
      chip.classList.add('picked');
    });
  });

  // Pause hero typing & Pause canvas loops whenever off-screen or tab is backgrounded
  let tourVisible = true;
  if ('IntersectionObserver' in window) {
    const heroStageEl = document.querySelector('.hero-stage');
    if (heroStageEl && liveText) {
      new IntersectionObserver((entries) => {
        const next = entries[0].isIntersecting;
        if (next !== heroVisible) {
          heroVisible = next;
          if (heroVisible && !userPaused) playScene();
          else clearTimers();
        }
      }, { threshold: 0.1 }).observe(heroStageEl);
    }
    const tourEl = document.getElementById('tour');
    if (tourEl) {
      new IntersectionObserver((entries) => {
        const next = entries[0].isIntersecting;
        if (next !== tourVisible) {
          tourVisible = next;
          if (!tourVisible) clearPauseTimers();
          else if (activeStep === 2) { pauseAuto = true; runPauseMode('reflect'); }
        }
      }, { threshold: 0.05 }).observe(tourEl);
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimers();
      clearPauseTimers();
    } else {
      if (liveText && heroVisible && !userPaused) playScene();
      if (activeStep === 2 && tourVisible) { pauseAuto = true; runPauseMode('reflect'); }
    }
  });

  const mFilters = [...document.querySelectorAll('.m-filter')];
  const mCards = [...document.querySelectorAll('#moments-list .moment-card')];
  mFilters.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.mfilter;
      mFilters.forEach(b => b.classList.toggle('on', b === btn));
      mCards.forEach(card => { card.style.display = (target === 'all' || card.dataset.mmood === target) ? 'flex' : 'none'; });
    });
  });
})();
