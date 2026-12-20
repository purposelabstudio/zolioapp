(() => {
  const root = document.documentElement;
  root.classList.add('js');

  const IOS_URL = 'https://apps.apple.com/us/app/zolio-journal-diary-log/id6781551692';
  const ANDROID_URL = 'https://play.google.com/store/apps/details?id=com.purposelab.folio&hl=en_US&gl=US';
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
    ['lined', 'Lined'],
    ['dotted', 'Dotted']
  ];

  // Restore saved theme across pages
  function applySavedTheme(name) {
    const valid = THEMES.some(([id]) => id === name);
    const chosen = valid ? name : 'olive';
    root.dataset.theme = chosen;
    try { localStorage.setItem('zolio-theme', chosen); } catch {}
    document.querySelectorAll('.theme-dot').forEach(dot => {
      const on = dot.dataset.theme === chosen;
      dot.setAttribute('aria-checked', String(on));
      dot.tabIndex = on ? 0 : -1;
    });
    window.dispatchEvent(new CustomEvent('zolio:theme', { detail: { theme: chosen } }));
  }

  function applySavedPaper(name) {
    const valid = PAPERS.some(([id]) => id === name);
    const chosen = valid ? name : 'plain';
    root.dataset.paper = chosen;
    try { localStorage.setItem('zolio-paper', chosen); } catch {}
    document.querySelectorAll('.paper-pill').forEach(p => {
      const on = p.dataset.paper === chosen;
      p.setAttribute('aria-checked', String(on));
      p.tabIndex = on ? 0 : -1;
    });
    window.dispatchEvent(new CustomEvent('zolio:paper', { detail: { paper: chosen } }));
  }

  let savedTheme = 'olive';
  let savedPaper = 'plain';
  try {
    savedTheme = localStorage.getItem('zolio-theme') || 'olive';
    savedPaper = localStorage.getItem('zolio-paper') || 'plain';
  } catch {}
  if (THEMES.some(([id]) => id === savedTheme)) root.dataset.theme = savedTheme;
  if (PAPERS.some(([id]) => id === savedPaper)) root.dataset.paper = savedPaper;

  const page = document.body.dataset.page || '';
  const prefix = document.body.dataset.root || '';
  const iconSrc = `${prefix}assets/zolio-icon.png`;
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
        </nav>
        <div class="header-actions">
          <button class="mobile-menu-btn" id="mobile-menu-btn" type="button" aria-expanded="false" aria-controls="mobile-nav">Menu</button>
          <button class="header-cta" id="open-dl-dialog" type="button">Get Zolio</button>
        </div>
      </div>
      <nav class="mobile-nav" id="mobile-nav" aria-label="Mobile menu" hidden>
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
        <a class="btn btn-primary btn-ios" href="${IOS_URL}" target="_blank" rel="noopener">${APPLE_SVG}<span>App Store</span></a>
        <a class="btn btn-primary btn-android" href="${ANDROID_URL}" target="_blank" rel="noopener">${PLAY_SVG}<span>Google Play</span></a>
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
            <h4>Product</h4>
            <ul>
              <li><a href="${prefix}features.html"${homeTabAttr}>Features</a></li>
              <li><a href="${prefix}community.html#updates"${homeTabAttr}>Updates</a></li>
              <li><a href="${prefix}questions.html"${homeTabAttr}>FAQs</a></li>
              <li><a href="${prefix}collections/"${homeTabAttr}>Collections</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Studio &amp; Reading</h4>
            <ul>
              <li><a href="${prefix}story.html"${homeTabAttr}>Story</a></li>
              <li><a href="${prefix}journal.html"${homeTabAttr}>Blog</a></li>
              <li><a href="${prefix}recognition.html"${homeTabAttr}>Recognition</a></li>
              <li><a href="${prefix}press.html"${homeTabAttr}>Press</a></li>
              <li><a href="${prefix}contact.html"${homeTabAttr}>Contact</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Trust &amp; Legal</h4>
            <ul>
              <li><a href="${prefix}privacy.html"${homeTabAttr}>Privacy and data</a></li>
              <li><a href="https://purposelabstudio.com/privacy-policies/folio.html" target="_blank" rel="noopener">Privacy policy</a></li>
              <li><a href="https://purposelabstudio.com/privacy-policies/folio-terms.html" target="_blank" rel="noopener">Terms</a></li>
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
                <button class="paper-pill" type="button" role="radio" aria-checked="${(root.dataset.paper || 'plain') === id}" tabindex="${(root.dataset.paper || 'plain') === id ? 0 : -1}" data-paper="${id}">${label}</button>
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

  // Sync all theme dots and paper pills on initial load (hero + footer)
  applySavedTheme(root.dataset.theme || 'olive');
  applySavedPaper(root.dataset.paper || 'plain');

  // Wire click and keyboard navigation for all theme and paper radiogroups
  document.addEventListener('click', (e) => {
    const dot = e.target.closest('.theme-dot');
    if (dot && dot.dataset.theme) { applySavedTheme(dot.dataset.theme); return; }
    const pill = e.target.closest('.paper-pill');
    if (pill && pill.dataset.paper) applySavedPaper(pill.dataset.paper);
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
    if (isTheme) applySavedTheme(items[next].dataset.theme);
    else applySavedPaper(items[next].dataset.paper);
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
