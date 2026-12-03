/* City Crave: nav, mobile menu, menu tabs, smooth scroll, and the 3D door scene. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var q = new URLSearchParams(location.search);
  var lenis = null;

  // Copyright year stays current without a rebuild
  document.querySelectorAll('[data-year]').forEach(function (n) { n.textContent = new Date().getFullYear(); });

  // Nav hairline once the page moves
  var nav = document.querySelector('.nav');
  var sentinel = document.querySelector('.hero');
  if ('IntersectionObserver' in window && nav && sentinel) {
    new IntersectionObserver(function (e) {
      nav.classList.toggle('is-scrolled', e[0].boundingClientRect.top < 0);
    }, { threshold: [0, 0.98] }).observe(sentinel);
  }

  // Mobile menu: dialog with focus trap, Esc to close, focus returns to the toggle
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('mnav');
  function focusables() { return Array.prototype.slice.call(menu.querySelectorAll('a[href],button:not([disabled])')); }
  function openMenu() {
    menu.hidden = false; toggle.setAttribute('aria-expanded', 'true'); root.classList.add('menu-open');
    if (lenis) lenis.stop();
    focusables()[0].focus();
  }
  function closeMenu(returnFocus) {
    if (menu.hidden) return;
    menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open');
    if (lenis) lenis.start();
    if (returnFocus !== false) toggle.focus();
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () { menu.hidden ? openMenu() : closeMenu(); });
    menu.querySelector('.mnav__close').addEventListener('click', function () { closeMenu(); });
    menu.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables(), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    menu.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'); var t = document.querySelector(id);
        closeMenu(false);
        if (t) { e.preventDefault(); go(t, id); }
      });
    });
    window.matchMedia('(min-width: 861px)').addEventListener('change', function (m) { if (m.matches) closeMenu(false); });
  }

  // In-page anchors: smooth (or instant with reduced motion), then move focus for keyboard users
  function go(t, id) {
    var off = -(nav ? nav.offsetHeight : 0) - 8;
    if (lenis) lenis.scrollTo(t, { offset: off });
    else window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY + off, behavior: reduce.matches ? 'auto' : 'smooth' });
    if (history.pushState) history.pushState(null, '', id);
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    if (menu && menu.contains(a)) return;
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var t = document.querySelector(id); if (!t) return;
      e.preventDefault(); go(t, id);
    });
  });


  // Open the door: keyboard and pointer path. Scrolls natively to the open-door state (or past the intro when 3D is off).
  var openBtn = document.querySelector('[data-open-door]');
  if (openBtn) {
    openBtn.addEventListener('click', function () {
      var hero = document.querySelector('.hero');
      var next = document.getElementById('logo-story') || document.getElementById('crave') || document.getElementById('menu');
      var cinematic = root.classList.contains('will-3d') || root.classList.contains('has-3d');
      if (cinematic && hero) {
        var y = hero.offsetTop + hero.offsetHeight - window.innerHeight;
        if (lenis) lenis.scrollTo(y, { duration: 1.35 });
        else window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
      } else if (next) go(next, '#' + next.id);
    });
  }

  // Menu tabs (WAI-ARIA tabs, arrow keys move focus and selection)
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  function show(t) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
      var p = document.getElementById(x.getAttribute('aria-controls'));
      if (p) p.hidden = !on;
    });
  }
  function select(t, focus) {
    show(t);
    if (focus) t.focus();
    if (history.replaceState) { var u = new URL(location.href); u.searchParams.set('menu', t.id.replace('tab-', '')); history.replaceState(null, '', u); }
    t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t, false); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') n = tabs[0];
      if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); select(n, true); }
    });
  });
  if (tabs.length) {
    var want = q.get('menu');
    show((want && document.getElementById('tab-' + want)) || tabs[0]);
  }

  if (!window.gsap || !window.ScrollTrigger) { root.classList.add('no-motion'); return; }
  gsap.registerPlugin(ScrollTrigger);

  // Smooth scroll: Lenis and ScrollTrigger share GSAP's ticker
  function startLenis() {
    if (lenis || !window.Lenis || reduce.matches) return;
    lenis = new Lenis({ autoRaf: false, lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(lenisRaf);
    gsap.ticker.lagSmoothing(0);
  }
  function lenisRaf(t) { if (lenis) lenis.raf(t * 1000); }
  function stopLenis() { if (!lenis) return; gsap.ticker.remove(lenisRaf); lenis.destroy(); lenis = null; }

  var mm = gsap.matchMedia();
  mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }, function (ctx) {
    if (ctx.conditions.reduce) { root.classList.add('reduce'); stopLenis(); return function () { root.classList.remove('reduce'); }; }
    startLenis();
    // The static Walk-in arch is content-sized now; no scroll-scrubbed clip.
    // The 3D scene keeps its own .walk handoff (see will-3d / has-3d).
    return function () {};
  });

  // ---- 3D door: only on capable devices, loaded after the page is idle ----
  function gpuOk() {
    if (q.get('no3d') === '1') return false;
    if (reduce.matches) return false;
    if (q.get('force3d') === '1') return true;
    var c = navigator.connection; if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return false;
    if (navigator.deviceMemory && navigator.deviceMemory < 4) return false;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) return false;
    try {
      var cv = document.createElement('canvas'), gl = cv.getContext('webgl2') || cv.getContext('webgl');
      if (!gl) return false;
      var ext = gl.getExtension('WEBGL_debug_renderer_info');
      var r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
      var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      if (/swiftshader|llvmpipe|software|basic render/i.test(r)) return false;
      return true;
    } catch (e) { return false; }
  }
  if (!gpuOk()) return;
  root.classList.add('will-3d');
  ScrollTrigger.refresh();

  var stage = document.querySelector('.stage');
  var canvas = document.querySelector('.stage__canvas');
  var scene = document.querySelector('.scene');
  var walk = document.querySelector('.walk');
  var door = null, active = true, visible = true, st = null, capture = q.get('capture') === '1';
  var mobileMq = window.matchMedia('(max-width: 860px)');
  var maxDpr = Math.min(window.devicePixelRatio || 1, mobileMq.matches ? 1.5 : 2), dpr = maxDpr;
  var frames = 0, acc = 0, last = 0, stats = { samples: [], dpr: dpr };
  window.__cc3dStats = stats;

  function fallback() {
    root.classList.remove('will-3d', 'has-3d');
    if (st) st.kill();
    gsap.ticker.remove(tick);
    if (door) { try { door.dispose(); } catch (e) {} door = null; }
    ScrollTrigger.refresh();
  }
  function stops() {
    var total = scene.offsetHeight - window.innerHeight;
    var ch = Array.prototype.slice.call(scene.querySelectorAll('.hero, .beat'));
    var s = ch.map(function (el) { return Math.max(0, el.offsetTop / total); });
    var w = walk.offsetTop / total;
    s.push(w, w + (1 - w) * 0.55, 1);
    return s.map(function (v) { return Math.min(1, v); });
  }
  function size() { if (door) { door.setMobile(mobileMq.matches); door.resize(window.innerWidth, window.innerHeight); door.setStops(stops()); } }
  function tick(time, dt) {
    if (!door || !active || !visible) return;
    door.render(time, capture);
    var f = door.fade; walk.style.setProperty('--walk', Math.max(0, Math.min(1, (f - 0.55) / 0.4)).toFixed(3));
    // Adaptive quality: step the pixel ratio down if frames run long
    if (last) { acc += dt; frames++; }
    last = time;
    if (frames === 90) {
      var avg = acc / frames; stats.samples.push(Math.round(1000 / avg));
      if (avg > 22 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); door.setDpr(dpr); stats.dpr = dpr; }
      else if (avg < 14 && dpr < maxDpr) { dpr = Math.min(maxDpr, dpr + 0.25); door.setDpr(dpr); stats.dpr = dpr; }
      frames = 0; acc = 0;
    }
  }
  function boot() {
    import('./door3d.js').then(function (m) {
      return m.createDoor({ canvas: canvas, svgUrl: 'assets/img/door-orange.svg', hdriUrl: 'assets/hdri/venice_sunset_1k.hdr', mobile: mobileMq.matches, dpr: dpr, shadows: !mobileMq.matches, vapor: true });
    }).then(function (d) {
      door = d; window.__cc3d = d;
      size();
      st = ScrollTrigger.create({
        trigger: scene, start: 'top top', end: 'bottom bottom',
        onUpdate: function (self) {
        door.state.p = self.progress;
        var heroEl = document.querySelector('.hero');
        if (heroEl) {
          var span = Math.max(1, heroEl.offsetHeight - window.innerHeight);
          var t = Math.max(0, Math.min(1, (window.scrollY - heroEl.offsetTop) / span));
          var intro = t < 0.58 ? 1 : Math.max(0, 1 - (t - 0.58) / 0.42);
          heroEl.style.setProperty('--intro', intro.toFixed(3));
          heroEl.style.pointerEvents = intro < 0.12 ? 'none' : '';
          var openBtn = heroEl.querySelector('[data-open-door]');
          if (openBtn) openBtn.tabIndex = intro < 0.12 ? -1 : 0;
        }
      },
      });
      // Keep the stage up until the scene has fully scrolled away, so the walk-in never flashes cream
      ScrollTrigger.create({ trigger: scene, start: 'top bottom', end: 'bottom top', onToggle: function (self) { active = self.isActive; stage.classList.toggle('is-on', active); } });
      door.state.p = st.progress;
      door.render(0, true);
      stage.classList.add('is-on');
      root.classList.add('has-3d');
      gsap.ticker.add(tick);
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fallback(); });
      window.addEventListener('pointermove', function (e) { if (!door) return; door.state.px = e.clientX / window.innerWidth - 0.5; door.state.py = 0.5 - e.clientY / window.innerHeight; }, { passive: true });
      ScrollTrigger.addEventListener('refresh', size);
      window.addEventListener('resize', size);
    }).catch(function () { fallback(); });
  }
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; });
  reduce.addEventListener('change', function (m) { if (m.matches) fallback(); });
  function idle() { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(boot, { timeout: 2000 }); }
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle);
})();
