(() => {
  const root = document.documentElement;
  root.classList.add('js');

  const APPLE_PT = '129054116';
  const pageSlug = (document.body.dataset.page || 'site').replace(/[^a-z0-9_-]/gi, '_');
  const buildIosUrl = (slot) =>
    `https://apps.apple.com/us/app/zolio-journal-diary-log/id6781551692?pt=${APPLE_PT}&ct=zj_${pageSlug}_${slot}&mt=8`;
  const buildAndroidUrl = (slot) =>
    `https://play.google.com/store/apps/details?id=com.purposelab.folio&referrer=${encodeURIComponent(`utm_source=zoliojournal&utm_medium=website&utm_campaign=${pageSlug}_${slot}`)}`;
  const IOS_URL = buildIosUrl('modal');
  const ANDROID_URL = buildAndroidUrl('modal');
  const APPLE_SVG = '<svg class="store-ico" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M16.37 12.64c-.02-2.06 1.68-3.05 1.76-3.1-.96-1.4-2.45-1.59-2.98-1.61-1.26-.13-2.47.74-3.11.74-.64 0-1.64-.72-2.7-.7-1.39.02-2.67.81-3.39 2.05-1.45 2.51-.37 6.23 1.04 8.27.69 1 1.51 2.12 2.59 2.08 1.04-.04 1.43-.67 2.69-.67 1.25 0 1.61.67 2.7.65 1.12-.02 1.83-1.01 2.51-2.01.79-1.15 1.12-2.27 1.14-2.33-.03-.01-2.23-.86-2.25-3.37ZM14.3 6.53c.57-.69.96-1.65.85-2.61-.82.03-1.82.55-2.41 1.24-.53.61-.99 1.59-.86 2.53.92.07 1.85-.47 2.42-1.16Z"/></svg>';
  const PLAY_SVG = '<svg class="store-ico" viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M3.6 2.4a1.5 1.5 0 0 0-.6 1.22v16.76a1.5 1.5 0 0 0 .6 1.22l9.28-9.6L3.6 2.4Zm10.42 8.43 2.86-2.96L5.58 1.57l8.44 9.26Zm0 2.34-8.44 9.26 11.3-6.3-2.86-2.96Zm4.05-2.25-2.92 1.63 2.92 1.63 2.38-1.33a1.35 1.35 0 0 0 0-2.36l-2.38-1.33Z"/></svg>';

  const THEMES = [
    ['olive', 'Olive', '#7a8c6a'],
    ['parchment', 'Parchment', '#c4a87c'],
    ['rose', 'Rose', '#b08a9e'],
    ['lavender', 'Lavender', '#8a80b8'],
    ['evening', 'Evening', '#26222b'],
    ['pine', 'Midnight Pine', '#234131'],
    ['indigo', 'Fountain Indigo', '#243456'],
    ['plum', 'Plum Velvet', '#452942']
  ];
  const PAPERS = [
    ['plain', 'Plain'],
    ['aged', 'Aged'],
    ['parchment', 'Parchment'],
    ['waveLines', 'Wave Lines'],
    ['dotGrid', 'Dot Grid'],
    ['fineLinen', 'Fine Linen'],
    ['washiSilk', 'Washi Silk'],
    ['rainyWindow', 'Rainy Window']
  ];
  const THEME_PAPER_META = {
    olive:     { line: [190, 198, 178], dark: false, bg: '#f4f5f0', accent: '#6d805c' },
    parchment: { line: [204, 189, 166], dark: false, bg: '#f8f3eb', accent: '#b29263' },
    rose:      { line: [206, 184, 196], dark: false, bg: '#f8f4f6', accent: '#a67d92' },
    lavender:  { line: [190, 184, 214], dark: false, bg: '#f4f3fa', accent: '#7f74b0' },
    evening:   { line: [62, 56, 82],    dark: true,  bg: '#15141a', accent: '#d0b183' },
    pine:      { line: [44, 68, 56],    dark: true,  bg: '#0f1814', accent: '#95be8e' },
    indigo:    { line: [46, 60, 94],    dark: true,  bg: '#101624', accent: '#9bb5e8' },
    plum:      { line: [64, 46, 72],    dark: true,  bg: '#1a121c', accent: '#d59eb4' }
  };

  let fxLayer = null;
  function getFxLayer() {
    if (!fxLayer && document.body) {
      fxLayer = document.getElementById('zolio-fx-layer');
      if (!fxLayer) {
        fxLayer = document.createElement('div');
        fxLayer.id = 'zolio-fx-layer';
        fxLayer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(fxLayer);
      }
    }
    return fxLayer;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function playSubtleShade() {
    if (prefersReducedMotion()) return;
    const layer = getFxLayer();
    if (!layer) return;
    const shade = document.createElement('div');
    shade.className = 'zolio-paper-shade';
    layer.appendChild(shade);
    setTimeout(() => shade.remove(), 980);
  }

  function seededRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }
  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(4)})`;
  }

  // Exact ports of the 8 app paper textures from lib/shared/widgets/paper_background.dart
  function drawPaperOnCanvas(canvas, paperType, themeId, isPhone) {
    if (!canvas) return;
    const w = Math.max(1, Math.round(canvas.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(canvas.clientHeight || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!paperType || paperType === 'plain') return;

    const meta = THEME_PAPER_META[themeId] || THEME_PAPER_META.olive;
    const line = meta.line;
    const dark = meta.dark;

    if (paperType === 'dotGrid') {
      const spacing = isPhone ? 18 : 24;
      const r = isPhone ? 1.15 : 1.5;
      const tile = document.createElement('canvas');
      tile.width = spacing; tile.height = spacing;
      const tctx = tile.getContext('2d');
      tctx.fillStyle = rgba(line, dark ? 0.85 : 0.9);
      tctx.beginPath(); tctx.arc(spacing / 2, spacing / 2, r, 0, Math.PI * 2); tctx.fill();
      ctx.fillStyle = ctx.createPattern(tile, 'repeat');
      ctx.fillRect(0, 0, w, h);
      return;
    }

    if (paperType === 'waveLines') {
      const spacing = isPhone ? 22 : 28;
      const step = isPhone ? 14 : 20;
      const freq = 0.02;
      const amp = isPhone ? 9 : 12;
      ctx.strokeStyle = rgba(line, dark ? 0.82 : 0.85);
      ctx.lineWidth = 0.65;
      for (let offset = -h; offset < w + h; offset += spacing) {
        ctx.beginPath();
        ctx.moveTo(offset, 0);
        for (let t = 0; t <= h; t += step) {
          ctx.lineTo(offset + t + Math.sin(t * freq) * amp, t);
        }
        ctx.stroke();
      }
      return;
    }

    if (paperType === 'fineLinen') {
      const spacing = 6;
      const tile = document.createElement('canvas');
      tile.width = spacing; tile.height = spacing;
      const tctx = tile.getContext('2d');
      tctx.strokeStyle = rgba(line, dark ? 0.42 : 0.45);
      tctx.lineWidth = 0.5;
      tctx.beginPath();
      tctx.moveTo(0, 0.25); tctx.lineTo(spacing, 0.25);
      tctx.moveTo(0.25, 0); tctx.lineTo(0.25, spacing);
      tctx.stroke();
      ctx.fillStyle = ctx.createPattern(tile, 'repeat');
      ctx.fillRect(0, 0, w, h);
      return;
    }

    if (paperType === 'aged') {
      const rng = seededRng(42);
      // Warm antique paper wash so switching to Aged is immediately felt without overpowering text
      ctx.fillStyle = dark ? 'rgba(186,142,74,0.055)' : 'rgba(196,154,82,0.075)';
      ctx.fillRect(0, 0, w, h);
      // Soft foxed age halos
      const blooms = isPhone ? 6 : 12;
      for (let i = 0; i < blooms; i++) {
        const bx = rng() * w, by = rng() * h, br = (isPhone ? 24 : 52) + rng() * (isPhone ? 36 : 86);
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(0, dark ? 'rgba(184,136,68,0.09)' : 'rgba(168,122,58,0.095)');
        g.addColorStop(1, 'rgba(168,122,58,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      const count = Math.min(420, Math.max(44, Math.round((w * h) / 2000)));
      for (let i = 0; i < count; i++) {
        const x = rng() * w;
        const y = rng() * h;
        const r = 1.4 + rng() * 3.4;
        const alpha = (dark ? 0.16 : 0.19) * (0.55 + rng() * 0.45);
        ctx.fillStyle = dark
          ? `rgba(196,152,88,${alpha.toFixed(4)})`
          : `rgba(146,102,52,${alpha.toFixed(4)})`;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.72, rng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (paperType === 'parchment') {
      const baseTone = mixRgb(line, dark ? [12, 9, 6] : [132, 108, 78], dark ? 0.52 : 0.34);
      const edgeDeep = rgba(baseTone, dark ? 0.42 : 0.25);
      const edgeMid = rgba(baseTone, dark ? 0.16 : 0.095);
      const edgeClear = rgba(baseTone, 0);
      const maxDim = Math.max(w, h);
      const minDim = Math.min(w, h);
      const clouds = [
        [0, 0, maxDim * 0.46],
        [w, 0, maxDim * 0.44],
        [0, h, maxDim * 0.45],
        [w, h, maxDim * 0.50],
        [w * 0.5, 0, minDim * 0.38],
        [w * 0.5, h, minDim * 0.40],
        [0, h * 0.5, w * 0.32],
        [w, h * 0.5, w * 0.32]
      ];
      for (const [cx, cy, r] of clouds) {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, edgeDeep);
        g.addColorStop(0.52, edgeMid);
        g.addColorStop(1, edgeClear);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Organic tonal variations drifting visibly across the parchment sheet
      const rng = seededRng(81);
      const patches = isPhone ? 14 : 22;
      for (let i = 0; i < patches; i++) {
        const cx = rng() * w;
        const cy = rng() * h;
        const rx = (isPhone ? 32 : 62) + rng() * (isPhone ? 56 : 124);
        const ry = rx * (0.62 + rng() * 0.6);
        const darker = i % 2 === 0;
        const c = dark
          ? (darker ? rgba(baseTone, 0.22) : rgba(line, 0.14))
          : (darker ? rgba(baseTone, 0.14) : 'rgba(255,255,255,0.16)');
        const cm = dark
          ? (darker ? rgba(baseTone, 0.08) : rgba(line, 0.05))
          : (darker ? rgba(baseTone, 0.05) : 'rgba(255,255,255,0.06)');
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, c);
        g.addColorStop(0.65, cm);
        g.addColorStop(1, edgeClear);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = rgba(baseTone, dark ? 0.14 : 0.15);
      const grains = Math.min(220, Math.max(36, Math.round((w * h) / 1400)));
      for (let i = 0; i < grains; i++) {
        ctx.beginPath();
        ctx.arc(rng() * w, rng() * h, 0.6 + rng() * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (paperType === 'washiSilk') {
      const rng = seededRng(108);
      const area = w * h;
      const baseTone = mixRgb(line, dark ? [221, 200, 164] : [158, 135, 98], 0.45);
      const clouds = Math.min(26, Math.max(6, Math.round(area / 18000)));
      for (let i = 0; i < clouds; i++) {
        const cx = rng() * w;
        const cy = rng() * h;
        const rx = (isPhone ? 45 : 75) + rng() * (isPhone ? 65 : 120);
        const ry = rx * (0.20 + rng() * 0.16);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, rgba(baseTone, dark ? 0.06 : 0.07));
        g.addColorStop(0.7, rgba(baseTone, dark ? 0.022 : 0.025));
        g.addColorStop(1, rgba(baseTone, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const threads = Math.min(220, Math.max(36, Math.round(area / 1650)));
      ctx.lineCap = 'round';
      for (let i = 0; i < threads; i++) {
        const x = rng() * w;
        const y = rng() * h;
        const len = (isPhone ? 18 : 24) + rng() * (isPhone ? 24 : 34);
        const ang = (rng() - 0.5) * Math.PI * 0.85;
        const bend = (rng() - 0.5) * (isPhone ? 12 : 18);
        const cx = x + Math.cos(ang) * len * 0.5 - Math.sin(ang) * bend;
        const cy = y + Math.sin(ang) * len * 0.5 + Math.cos(ang) * bend;
        const alpha = dark ? 0.12 + rng() * 0.09 : 0.17 + rng() * 0.14;
        ctx.strokeStyle = rgba(baseTone, alpha);
        ctx.lineWidth = 0.65 + rng() * 0.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(cx, cy, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
      ctx.fillStyle = dark ? 'rgba(218,185,117,0.30)' : 'rgba(184,145,58,0.28)';
      const flecks = Math.min(64, Math.max(14, Math.round(area / 6200)));
      for (let i = 0; i < flecks; i++) {
        const fx = rng() * w;
        const fy = rng() * h;
        const fw = 1.8 + rng() * 1.8;
        const fh = 1.2 + rng() * 1.2;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rng() * Math.PI);
        ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
        ctx.restore();
      }
      return;
    }

    if (paperType === 'rainyWindow') {
      const rng = seededRng(719);
      const mistShadow = dark ? 'rgba(0,0,0,0.125)' : 'rgba(50,46,41,0.086)';
      const mistFill = dark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.55)';
      const cell = isPhone ? 46 : 66;
      const cols = Math.max(2, Math.ceil(w / cell));
      const rows = Math.max(2, Math.ceil(h / cell));
      const cw = w / cols;
      const ch = h / rows;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          for (let m = 0; m < 2; m++) {
            const mx = (col + 0.1 + rng() * 0.8) * cw;
            const my = (row + 0.1 + rng() * 0.8) * ch;
            const mr = 0.85 + rng() * 0.95;
            ctx.fillStyle = mistShadow;
            ctx.beginPath();
            ctx.arc(mx + 0.3, my + 0.4, mr, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = mistFill;
            ctx.beginPath();
            ctx.arc(mx, my, mr, 0, Math.PI * 2);
            ctx.fill();
          }
          if (rng() > 0.68) continue;
          const x = (col + 0.16 + rng() * 0.68) * cw;
          const y = (row + 0.16 + rng() * 0.68) * ch;
          const inBand = x > w * 0.14 && x < w * 0.86;
          const intensity = inBand ? 0.72 : 1.0;
          const isHero = rng() < 0.24;
          const r = isHero ? 4.2 + rng() * 1.8 : 2.1 + rng() * 1.7;
          const stretch = isHero ? 0.45 + rng() * 0.55 : 0.15;
          const rx = r * 0.90;
          const ry = r * (1.02 + stretch * 0.22);

          ctx.fillStyle = dark
            ? `rgba(0,0,0,${(0.22 * intensity).toFixed(4)})`
            : `rgba(44,41,37,${(0.14 * intensity).toFixed(4)})`;
          ctx.beginPath();
          ctx.ellipse(x + r * 0.22, y + r * 0.34, rx * 0.96, ry * 0.94, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(x, y);
          ctx.scale(1, ry / rx);
          const g = ctx.createRadialGradient(rx * 0.10, rx * 0.42, 0, 0, 0, rx * 0.98);
          if (dark) {
            g.addColorStop(0, `rgba(255,255,255,${(0.25 * intensity).toFixed(4)})`);
            g.addColorStop(0.52, `rgba(255,255,255,${(0.09 * intensity).toFixed(4)})`);
            g.addColorStop(0.86, `rgba(0,0,0,${(0.16 * intensity).toFixed(4)})`);
            g.addColorStop(1, `rgba(0,0,0,${(0.28 * intensity).toFixed(4)})`);
          } else {
            g.addColorStop(0, `rgba(255,255,255,${(0.80 * intensity).toFixed(4)})`);
            g.addColorStop(0.52, `rgba(244,241,236,${(0.25 * intensity).toFixed(4)})`);
            g.addColorStop(0.86, `rgba(102,96,88,${(0.20 * intensity).toFixed(4)})`);
            g.addColorStop(1, `rgba(74,69,62,${(0.28 * intensity).toFixed(4)})`);
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctx.strokeStyle = `rgba(255,255,255,${((dark ? 0.28 : 0.66) * intensity).toFixed(4)})`;
          ctx.lineWidth = Math.max(0.5, r * 0.14);
          ctx.beginPath();
          ctx.ellipse(x, y, Math.max(0.5, rx - 0.4), Math.max(0.5, ry - 0.4), 0, 0.35, 2.75);
          ctx.stroke();

          ctx.fillStyle = `rgba(255,255,255,${((dark ? 0.55 : 0.94) * intensity).toFixed(4)})`;
          ctx.beginPath();
          ctx.arc(x - rx * 0.30, y - ry * 0.32, Math.max(0.55, r * 0.20), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  let sitePaperCanvas = null;
  function ensurePaperCanvases() {
    if (!sitePaperCanvas) {
      sitePaperCanvas = document.getElementById('site-paper-canvas');
      if (!sitePaperCanvas && document.body) {
        sitePaperCanvas = document.createElement('canvas');
        sitePaperCanvas.id = 'site-paper-canvas';
        sitePaperCanvas.setAttribute('aria-hidden', 'true');
        document.body.prepend(sitePaperCanvas);
      }
    }
    document.querySelectorAll('.phone-screen').forEach(screen => {
      if (!screen.querySelector('.phone-paper-canvas')) {
        const c = document.createElement('canvas');
        c.className = 'phone-paper-canvas';
        c.setAttribute('aria-hidden', 'true');
        screen.prepend(c);
      }
    });
  }

  function renderAllPapers() {
    ensurePaperCanvases();
    const paper = root.dataset.paper || 'fineLinen';
    const theme = root.dataset.theme || 'olive';
    drawPaperOnCanvas(sitePaperCanvas, paper, theme, false);
    document.querySelectorAll('.phone-paper-canvas').forEach(c => {
      drawPaperOnCanvas(c, paper, theme, true);
    });
  }

  let paperResizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(paperResizeTimer);
    paperResizeTimer = setTimeout(renderAllPapers, 120);
  }, { passive: true });

  // Restore or switch theme across pages (optional classy ink-bloom on user interaction)
  function applySavedTheme(name, opts) {
    const valid = THEMES.some(([id]) => id === name);
    const chosen = valid ? name : 'olive';
    const prev = root.dataset.theme;
    if (opts && opts.animate && chosen !== prev) {
      playSubtleShade();
    }
    root.dataset.theme = chosen;
    try { localStorage.setItem('zolio-theme', chosen); } catch {}
    document.querySelectorAll('.theme-dot').forEach(dot => {
      const on = dot.dataset.theme === chosen;
      dot.setAttribute('aria-checked', String(on));
      dot.tabIndex = on ? 0 : -1;
    });
    if (!(opts && opts.skipRender)) renderAllPapers();
    window.dispatchEvent(new CustomEvent('zolio:theme', { detail: { theme: chosen } }));
  }

  function applySavedPaper(name, opts) {
    const valid = PAPERS.some(([id]) => id === name);
    const chosen = valid ? name : 'fineLinen';
    const prev = root.dataset.paper;
    const animate = Boolean(opts && opts.animate && chosen !== prev);
    root.dataset.paper = chosen;
    try { localStorage.setItem('zolio-paper', chosen); } catch {}
    document.querySelectorAll('.paper-pill').forEach(p => {
      const on = p.dataset.paper === chosen;
      p.setAttribute('aria-checked', String(on));
      p.tabIndex = on ? 0 : -1;
    });
    if (animate) {
      playSubtleShade();
      ensurePaperCanvases();
      const targets = [sitePaperCanvas, ...document.querySelectorAll('.phone-paper-canvas')].filter(Boolean);
      targets.forEach(c => c.classList.add('paper-swap'));
      setTimeout(() => {
        renderAllPapers();
        requestAnimationFrame(() => targets.forEach(c => c.classList.remove('paper-swap')));
      }, 160);
    } else if (!(opts && opts.skipRender)) {
      renderAllPapers();
    }
    window.dispatchEvent(new CustomEvent('zolio:paper', { detail: { paper: chosen } }));
  }

  let savedTheme = 'olive';
  let savedPaper = 'fineLinen';
  try {
    savedTheme = localStorage.getItem('zolio-theme') || 'olive';
    savedPaper = localStorage.getItem('zolio-paper') || 'fineLinen';
  } catch {}
  if (THEMES.some(([id]) => id === savedTheme)) root.dataset.theme = savedTheme;
  if (PAPERS.some(([id]) => id === savedPaper)) root.dataset.paper = savedPaper;

  const page = document.body.dataset.page || '';
  const prefix = document.body.dataset.root || '';
  const iconSrc = `${prefix}assets/zolio-icon-64.png`;
  const qrSrc = `${prefix}assets/zolio-qr.svg`;

  const navItems = [
    ['features', 'Features', `${prefix}features.html`],
    ['privacy', 'Privacy', `${prefix}privacy.html`],
    ['plans', 'Free & Plus', page === 'home' ? '#plans' : `${prefix}questions.html#plans`],
    ['journal', 'Blog', `${prefix}journal.html`],
    ['questions', 'FAQ', `${prefix}questions.html`]
  ];

  const homeTabAttr = page === 'home' ? ' target="_blank" rel="noopener"' : '';
  const linkAttrs = (href) => (page === 'home' && !href.startsWith('#')) ? ' target="_blank" rel="noopener"' : '';
  const worldHref = `${prefix}world/`;

  const headerEl = document.getElementById('site-header');
  if (headerEl) {
    headerEl.innerHTML = `
      <div class="wrap header-inner">
        <a class="brand" href="${page === 'home' ? '#main' : `${prefix}index.html`}" aria-label="Zolio home">
          <img class="brand-icon" src="${iconSrc}" width="28" height="28" alt="" aria-hidden="true">
          <span>zolio</span>
        </a>
        <nav class="nav" aria-label="Primary">
          ${navItems.map(([id, label, href]) => {
            const current = page === id || (page === 'article' && id === 'journal');
            return `<a href="${href}"${current ? ' aria-current="page"' : ''}${linkAttrs(href)}>${label}</a>`;
          }).join('')}
          <div class="zw-nav-wrap">
            <a class="zw-portal-pill" href="${worldHref}"${homeTabAttr} data-goatcounter-click="zj-${pageSlug}-nav-world" data-goatcounter-title="Open Zolio World from navbar">
              <span class="zw-lamp-dot" aria-hidden="true"></span>
              <span>Zolio <em>World</em></span>
              <span class="zw-new-tag">New</span>
            </a>
            <div class="zw-hover-card" aria-label="Zolio World preview">
              <div class="zw-hc-kicker">New from the makers of Zolio</div>
              <div class="zw-hc-title">A journal you can <i>step inside.</i></div>
              <p class="zw-hc-sub">Try four early interactive worlds and join the waitlist.</p>
              <div class="zw-hc-thumbs">
                <img src="${prefix}assets/world-thumbs/room.jpg" alt="The Room world" width="64" height="85" loading="lazy">
                <img src="${prefix}assets/world-thumbs/shoreline.jpg" alt="Shoreline world" width="64" height="85" loading="lazy">
                <img src="${prefix}assets/world-thumbs/garden.jpg" alt="The Garden world" width="64" height="85" loading="lazy">
                <img src="${prefix}assets/world-thumbs/home.jpg" alt="The Home world" width="64" height="85" loading="lazy">
              </div>
              <a class="zw-hc-cta" href="${worldHref}"${homeTabAttr} data-goatcounter-click="zj-${pageSlug}-nav-world-card" data-goatcounter-title="Step into Zolio World from nav preview">Step into Zolio World ↗</a>
            </div>
          </div>
        </nav>
        <div class="header-actions">
          <button class="mobile-menu-btn" id="mobile-menu-btn" type="button" aria-expanded="false" aria-controls="mobile-nav">Menu</button>
          <button class="header-cta" id="open-dl-dialog" type="button" data-goatcounter-click="zj-${pageSlug}-header-get" data-goatcounter-title="Open Get Zolio modal">Get Zolio</button>
        </div>
      </div>
      <nav class="mobile-nav" id="mobile-nav" aria-label="Mobile menu" hidden>
        <a class="zw-mobile-link" href="${worldHref}"${homeTabAttr} data-goatcounter-click="zj-${pageSlug}-mobile-world" data-goatcounter-title="Open Zolio World from mobile menu">Zolio World · New <span>↗</span></a>
        <a href="${prefix}features.html"${homeTabAttr}>Features <span>↗</span></a>
        <a href="${prefix}privacy.html"${homeTabAttr}>Privacy <span>↗</span></a>
        <a href="${page === 'home' ? '#plans' : `${prefix}questions.html#plans`}"${linkAttrs(page === 'home' ? '#plans' : `${prefix}questions.html#plans`)}>Free &amp; Plus <span>↗</span></a>
        <a href="${prefix}journal.html"${homeTabAttr}>Blog <span>↗</span></a>
        <a href="${prefix}questions.html"${homeTabAttr}>FAQ <span>↗</span></a>
        <a href="${prefix}story.html"${homeTabAttr}>Story <span>↗</span></a>
        <a href="${prefix}contact.html"${homeTabAttr}>Contact <span>↗</span></a>
      </nav>
      <div class="scroll-hairline" id="scroll-hairline" aria-hidden="true"></div>
    `;
  }

  // Inject Download Modal once
  if (!document.getElementById('dl-dialog')) {
    const dlg = document.createElement('dialog');
    dlg.className = 'dl-dialog';
    dlg.id = 'dl-dialog';
    dlg.setAttribute('aria-labelledby', 'dl-title');
    dlg.innerHTML = `
      <div class="dl-head">
        <h2 id="dl-title">Get Zolio on your phone</h2>
        <button class="dl-close" id="close-dl-dialog" type="button" aria-label="Close download dialog">✕</button>
      </div>
      <p>Free to start on iPhone and Android. Core writing works offline with no account to set up.</p>
      <div class="dl-stack os-cta-group">
        <a class="btn btn-primary btn-ios" href="${IOS_URL}" target="_blank" rel="noopener" data-goatcounter-click="zj-${pageSlug}-modal-ios" data-goatcounter-title="Open Zolio on App Store (modal)">${APPLE_SVG}<span>App Store</span></a>
        <a class="btn btn-primary btn-android" href="${ANDROID_URL}" target="_blank" rel="noopener" data-goatcounter-click="zj-${pageSlug}-modal-play" data-goatcounter-title="Open Zolio on Google Play (modal)">${PLAY_SVG}<span>Google Play</span></a>
      </div>
      <div class="dl-qr-row">
        <div class="qr-box"><img src="${qrSrc}" width="80" height="80" alt="QR code to open Zolio download page on your phone"></div>
        <p><strong>Scan with your phone</strong><br>Point your camera here to open the download page directly on your phone.</p>
      </div>
    `;
    document.body.appendChild(dlg);
  }

  // Render 3-Column Footer with all 12 pages + Theme Switcher
  const footerEl = document.getElementById('site-footer');
  if (footerEl) {
    const cur = root.dataset.theme || 'olive';
    footerEl.innerHTML = `
      <div class="wrap">
        <div class="footer-grid">
          <div class="footer-brand">
            <a class="brand" href="${prefix}index.html" aria-label="Zolio home">
              <img class="brand-icon" src="${iconSrc}" width="28" height="28" alt="" aria-hidden="true">
              <span>zolio</span>
            </a>
            <p>A private daily journal for iPhone and Android, made by two people at <a href="https://purposelabstudio.com/" target="_blank" rel="noopener">PurposeLab Studio</a>.</p>
          </div>
          <div class="footer-col">
            <p class="footer-heading">Product</p>
            <ul>
              <li><a href="${prefix}features.html"${homeTabAttr}>Features</a></li>
              <li><a href="${prefix}world/"${homeTabAttr}>Zolio World</a></li>
              <li><a href="${prefix}prompt-generator.html"${homeTabAttr}>Prompt generator</a></li>
              <li><a href="${prefix}burn-a-thought.html"${homeTabAttr}>Burn a thought</a></li>
              <li><a href="${prefix}community.html#updates"${homeTabAttr}>Updates</a></li>
              <li><a href="${prefix}questions.html"${homeTabAttr}>FAQs</a></li>
              <li><a href="${prefix}collections/"${homeTabAttr}>Collections</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <p class="footer-heading">Studio &amp; Reading</p>
            <ul>
              <li><a href="${prefix}story.html"${homeTabAttr}>Story</a></li>
              <li><a href="${prefix}journal.html"${homeTabAttr}>Blog</a></li>
              <li><a href="${prefix}recognition.html"${homeTabAttr}>Recognition</a></li>
              <li><a href="${prefix}press.html"${homeTabAttr}>Press</a></li>
              <li><a href="${prefix}contact.html"${homeTabAttr}>Contact</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <p class="footer-heading">Trust &amp; Legal</p>
            <ul>
              <li><a href="${prefix}privacy.html"${homeTabAttr}>Privacy and data</a></li>
              <li><a href="${prefix}privacy-policy.html"${homeTabAttr}>Privacy policy</a></li>
              <li><a href="${prefix}terms.html"${homeTabAttr}>Terms</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2026 PurposeLab Studio. All rights reserved.</span>
          <div class="footer-theme-bar">
            <div class="theme-pills" role="radiogroup" aria-label="Website colour theme">
              <span class="ft-label">Theme</span>
              ${THEMES.map(([id, label, swatch]) => `
                <button class="theme-dot" type="button" role="radio" aria-checked="${cur === id}" tabindex="${cur === id ? 0 : -1}" data-theme="${id}" data-label="${label}" aria-label="${label} theme" title="${label}"><span style="background:${swatch}"></span></button>
              `).join('')}
            </div>
            <div class="paper-pills" role="radiogroup" aria-label="Website paper texture">
              ${PAPERS.map(([id, label]) => `
                <button class="paper-pill" type="button" role="radio" aria-checked="${(root.dataset.paper || 'fineLinen') === id}" tabindex="${(root.dataset.paper || 'fineLinen') === id ? 0 : -1}" data-paper="${id}">${label}</button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Mobile Menu Drawer
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  function closeMobileNav() {
    if (!mobileNav || !mobileMenuBtn) return;
    mobileNav.hidden = true;
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
    mobileMenuBtn.textContent = 'Menu';
  }
  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const open = mobileNav.hidden;
      mobileNav.hidden = !open;
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
      mobileMenuBtn.textContent = open ? 'Close' : 'Menu';
    });
    mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMobileNav));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileNav.hidden) { closeMobileNav(); mobileMenuBtn.focus(); }
    });
  }

  // Download Dialog controls
  const dlDialog = document.getElementById('dl-dialog');
  const openDlBtn = document.getElementById('open-dl-dialog');
  const closeDlBtn = document.getElementById('close-dl-dialog');
  if (dlDialog && openDlBtn) {
    openDlBtn.addEventListener('click', () => { closeMobileNav(); dlDialog.showModal(); });
    if (closeDlBtn) closeDlBtn.addEventListener('click', () => dlDialog.close());
    dlDialog.addEventListener('click', (e) => { if (e.target === dlDialog) dlDialog.close(); });
  }

  // Sync all theme dots and paper pills on initial load, then paint paper ONCE
  applySavedTheme(root.dataset.theme || 'olive', { skipRender: true });
  applySavedPaper(root.dataset.paper || 'fineLinen', { skipRender: true });
  requestAnimationFrame(renderAllPapers);

  // Wire click and keyboard navigation for all theme and paper radiogroups
  document.addEventListener('click', (e) => {
    const dot = e.target.closest('.theme-dot');
    if (dot && dot.dataset.theme) { applySavedTheme(dot.dataset.theme, { animate: true, originEl: dot, event: e }); return; }
    const pill = e.target.closest('.paper-pill');
    if (pill && pill.dataset.paper) applySavedPaper(pill.dataset.paper, { animate: true, originEl: pill, event: e });
  });
  document.addEventListener('keydown', (e) => {
    const control = e.target.closest('.theme-dot, .paper-pill');
    if (!control) return;
    const isTheme = control.classList.contains('theme-dot');
    const group = control.closest('[role="radiogroup"]');
    if (!group) return;
    const items = [...group.querySelectorAll(isTheme ? '.theme-dot' : '.paper-pill')];
    const idx = items.indexOf(control);
    if (idx < 0) return;
    let next = idx;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % items.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else return;
    e.preventDefault();
    if (isTheme) applySavedTheme(items[next].dataset.theme, { animate: true, originEl: items[next] });
    else applySavedPaper(items[next].dataset.paper, { animate: true, originEl: items[next] });
    items[next].focus();
  });

  // Reading progress hairline
  const hairline = document.getElementById('scroll-hairline');
  if (hairline) {
    let rafTick = false;
    function updateHairline() {
      rafTick = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      hairline.style.transform = `scaleX(${ratio})`;
    }
    window.addEventListener('scroll', () => {
      if (!rafTick) { rafTick = true; requestAnimationFrame(updateHairline); }
    }, { passive: true });
    updateHairline();
  }

  // OS-aware CTA emphasis on Android devices
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) {
    document.querySelectorAll('.os-cta-group').forEach(group => {
      const iosBtn = group.querySelector('.btn-ios');
      const andBtn = group.querySelector('.btn-android');
      if (iosBtn && andBtn) {
        group.insertBefore(andBtn, iosBtn);
      }
    });
  }

  // Blog category filter pills (journal.html)
  const blogDir = document.getElementById('blog-directory');
  if (blogDir) {
    const btns = [...document.querySelectorAll('.blog-filter-btn')];
    const cards = [...blogDir.querySelectorAll('.blog-dir-card')];
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat;
        btns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        cards.forEach(card => {
          card.hidden = !(cat === 'all' || card.dataset.cat === cat);
        });
      });
    });
  }

  // Quiet scroll reveal
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !prefersReduced.matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('in'));
  }

  window.ZolioSite = { applySavedTheme, applySavedPaper };
})();
