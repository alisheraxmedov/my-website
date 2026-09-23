/* =========================================================================
   Alisher Akhmedov — Portfolio interactivity
   Vanilla, dependency-free, CSP-safe (no eval, no inline handlers).
   ========================================================================= */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EMAIL = 'alisheraxmedov4x4@gmail.com';
  var CV_URL = '/assets/cv/Alisher_Akhmedov_CV.pdf';
  var cvRequested = false;

  /* ---------------- Theme toggle ---------------- */
  (function theme() {
    var btn = $('[data-theme-toggle]');
    var label = $('[data-theme-label]');
    // dedicated (media-less) theme-color meta so overrides win
    var meta = doc.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    doc.head.appendChild(meta);

    function paint() {
      var t = root.getAttribute('data-theme') || 'dark';
      if (label) label.textContent = t.charAt(0).toUpperCase() + t.slice(1);
      meta.setAttribute('content', t === 'light' ? '#f4f2ec' : '#0a0a0b');
      if (btn) btn.setAttribute('aria-label', 'Switch to ' + (t === 'light' ? 'dark' : 'light') + ' theme');
    }
    paint();

    if (btn) btn.addEventListener('click', function () {
      var next = (root.getAttribute('data-theme') === 'light') ? 'dark' : 'light';
      root.classList.add('theme-transition');
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('aa-theme', next); } catch (e) {}
      paint();
      window.setTimeout(function () { root.classList.remove('theme-transition'); }, 480);
    });
  })();

  /* ---------------- Nav: scrolled state + scroll progress ---------------- */
  (function scrollChrome() {
    var nav = $('[data-nav]');
    var bar = $('[data-progress]');
    if (bar) bar.style.width = '100%';
    var ticking = false;

    function update() {
      var y = window.pageYOffset || doc.documentElement.scrollTop;
      if (nav) nav.classList.toggle('scrolled', y > 10);
      if (bar) {
        var h = doc.documentElement.scrollHeight - window.innerHeight;
        var p = h > 0 ? Math.min(1, y / h) : 0;
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
      ticking = false;
    }
    function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  })();

  /* ---------------- Scroll reveals (staggered) ---------------- */
  (function reveals() {
    var els = $$('[data-reveal]');
    if (!els.length) return;
    // Fail-open: no motion preference, no IO support, or explicit ?noanim → show all.
    if (reduced || !('IntersectionObserver' in window) || /[?&]noanim/.test(location.search)) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    // Safety net: reveal anything still hidden after load (e.g. IO edge cases).
    window.addEventListener('load', function () {
      window.setTimeout(function () {
        els.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('in');
        });
      }, 1200);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var parent = el.parentElement;
        var sibs = parent ? $$('[data-reveal]', parent).filter(function (n) { return n.parentElement === parent; }) : [el];
        var idx = Math.max(0, sibs.indexOf(el));
        el.style.transitionDelay = Math.min(idx * 80, 400) + 'ms';
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* ---------------- Active section highlight ---------------- */
  (function activeSection() {
    var ids = ['about', 'skills', 'projects', 'experience', 'contact'];
    var links = {};
    $$('[data-navlink]').forEach(function (a) { links[a.getAttribute('data-navlink')] = a; });
    var sections = ids.map(function (id) { return doc.getElementById(id); }).filter(Boolean);
    if (!sections.length || !('IntersectionObserver' in window)) return;

    function setActive(id) {
      ids.forEach(function (k) {
        var a = links[k];
        if (!a) return;
        if (k === id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (s) { so.observe(s); });
  })();

  /* ---------------- Hero typing effect ---------------- */
  (function typing() {
    var el = $('[data-typed]');
    if (!el) return;
    var phrases = ['AI Agents', 'RAG Systems', 'NLP', 'Speech · STT & TTS', 'Flutter Apps'];
    if (reduced) { el.textContent = phrases.join('  ·  '); return; }
    var i = 0, pos = 0, deleting = false;
    function tick() {
      var w = phrases[i];
      if (!deleting) {
        pos++;
        if (pos > w.length) { el.textContent = w; deleting = true; return schedule(1600); }
      } else {
        pos--;
        if (pos < 0) { i = (i + 1) % phrases.length; pos = 0; deleting = false; el.textContent = ''; return schedule(300); }
      }
      el.textContent = w.slice(0, pos);
      schedule(deleting ? 42 : 82);
    }
    function schedule(ms) { window.setTimeout(tick, ms); }
    schedule(650);
  })();

  /* ---------------- Count-up stats ---------------- */
  (function counters() {
    var stats = $$('[data-count]');
    if (!stats.length) return;
    function render(el, val) {
      var pre = el.getAttribute('data-prefix') || '';
      var suf = el.getAttribute('data-suffix') || '';
      el.textContent = pre + val + suf;
    }
    if (reduced || !('IntersectionObserver' in window) || /[?&]noanim/.test(location.search)) {
      stats.forEach(function (el) { render(el, parseInt(el.getAttribute('data-count'), 10)); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, target = parseInt(el.getAttribute('data-count'), 10) || 0, start = null;
        io.unobserve(el);
        function step(ts) {
          if (start === null) start = ts;
          var p = Math.min(1, (ts - start) / 900);
          var eased = 1 - Math.pow(1 - p, 3);
          render(el, Math.round(eased * target));
          if (p < 1) window.requestAnimationFrame(step);
        }
        window.requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    stats.forEach(function (el) { io.observe(el); });
  })();

  /* ---------------- Mobile menu ---------------- */
  (function mobileMenu() {
    var burger = $('[data-burger]');
    var menu = $('[data-mobile-menu]');
    if (!burger || !menu) return;
    var open = false;

    function set(state) {
      open = state;
      burger.setAttribute('aria-expanded', String(state));
      burger.setAttribute('aria-label', state ? 'Close menu' : 'Open menu');
      if (state) {
        menu.hidden = false;
        window.requestAnimationFrame(function () { menu.classList.add('open'); });
        doc.body.style.overflow = 'hidden';
      } else {
        menu.classList.remove('open');
        doc.body.style.overflow = '';
        window.setTimeout(function () { if (!open) menu.hidden = true; }, 380);
      }
    }
    burger.addEventListener('click', function () { set(!open); });
    $$('[data-menu-link]', menu).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) set(false); });
    window.matchMedia('(min-width: 760px)').addEventListener('change', function (e) { if (e.matches && open) set(false); });
  })();

  /* ---------------- Magnetic buttons (desktop, motion-ok) ---------------- */
  (function magnetic() {
    if (reduced || !window.matchMedia('(min-width: 760px)').matches || !window.matchMedia('(hover: hover)').matches) return;
    $$('.hero__cta .btn').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var mx = (e.clientX - r.left - r.width / 2) / (r.width / 2);
        var my = (e.clientY - r.top - r.height / 2) / (r.height / 2);
        btn.style.transform = 'translate(' + (mx * 6).toFixed(2) + 'px,' + (my * 6 - 2).toFixed(2) + 'px)';
      });
      btn.addEventListener('pointerleave', function () { btn.style.transform = ''; });
    });
  })();

  /* ---------------- Copy email ---------------- */
  (function copyEmail() {
    var btn = $('[data-copy-email]');
    var label = $('[data-copy-label]');
    if (!btn) return;
    var t;
    function done() {
      if (label) label.textContent = 'Copied ✓';
      window.clearTimeout(t);
      t = window.setTimeout(function () { if (label) label.textContent = 'Click to copy'; }, 1800);
    }
    function fallback() {
      var ta = doc.createElement('textarea');
      ta.value = EMAIL; ta.style.position = 'fixed'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy'); } catch (e) {}
      doc.body.removeChild(ta);
    }
    btn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(EMAIL).then(done, function () { fallback(); done(); });
      } else { fallback(); done(); }
    });
  })();

  /* ---------------- Toast ---------------- */
  var toastTimer;
  function toast(msg) {
    var el = $('[data-toast]');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    window.requestAnimationFrame(function () { el.classList.add('show'); });
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.classList.remove('show');
      window.setTimeout(function () { el.hidden = true; }, 400);
    }, 3400);
  }

  /* ---------------- CV on request ---------------- */
  (function cv() {
    $$('[data-cv]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cvRequested = true;
        toast('Fill in the form below and your CV will download.');
        var c = doc.getElementById('contact');
        if (c) c.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        var name = $('[data-form] [name="name"]');
        if (name) name.focus({ preventScroll: true });
      });
    });
  })();

  /* ---------------- Contact form ---------------- */
  (function contactForm() {
    var form = $('[data-form]');
    var success = $('[data-form-success]');
    if (!form) return;
    var reEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function field(name) { return form.querySelector('[name="' + name + '"]'); }
    function errBox(name) { return form.querySelector('[data-err="' + name + '"]'); }
    function setErr(name, msg) {
      var box = errBox(name), f = field(name);
      if (box) box.textContent = msg || '';
      if (f && f.parentElement) f.parentElement.classList.toggle('invalid', !!msg);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (field('name').value || '').trim();
      var email = (field('email').value || '').trim();
      var msg = (field('message').value || '').trim();
      var eName = name ? '' : 'Please tell me your name.';
      var eEmail = !email ? 'An email lets me reply.' : (!reEmail.test(email) ? 'That email looks off — check it?' : '');
      var eMsg = msg.length >= 4 ? '' : 'A sentence or two, please.';
      setErr('name', eName); setErr('email', eEmail); setErr('message', eMsg);
      if (eName || eEmail || eMsg) {
        var firstBad = eName ? 'name' : (eEmail ? 'email' : 'message');
        var f = field(firstBad); if (f) f.focus();
        return;
      }
      var href = 'mailto:' + EMAIL +
        '?subject=' + encodeURIComponent('Portfolio enquiry from ' + name) +
        '&body=' + encodeURIComponent(msg + '\n\n— ' + name + ' (' + email + ')');
      var submitBtn = form.querySelector('[type="submit"]');
      var hp = field('website');

      function downloadCv() {
        var a = doc.createElement('a');
        a.href = CV_URL;
        a.download = 'Alisher_Akhmedov_CV.pdf';
        doc.body.appendChild(a);
        a.click();
        doc.body.removeChild(a);
      }

      function showSuccess(sent) {
        var link = $('[data-mailto]');
        var cvLink = $('[data-cv-link]');
        var st = $('[data-success-text]');
        var h = success && success.querySelector('h3');
        if (cvRequested) downloadCv();
        if (h) h.textContent = sent ? 'Message sent.' : 'Message ready to send.';
        if (link) { link.setAttribute('href', href); link.hidden = sent; }
        if (cvLink) cvLink.hidden = !cvRequested;
        if (st) {
          if (sent) {
            st.textContent = 'Thanks, ' + name + ' — your message is on its way to me. I’ll reply to ' + email + ' soon.' +
              (cvRequested ? ' Your CV download has started.' : '');
          } else {
            st.textContent = 'Thanks, ' + name + ' — I couldn’t send it automatically right now. Tap below to open it in your mail app and it’ll go straight to my inbox.' +
              (cvRequested ? ' Your CV download has started.' : '');
          }
        }
        form.hidden = true;
        if (success) { success.hidden = false; if (h) h.setAttribute('tabindex', '-1'), h.focus(); }
      }

      if (submitBtn) { submitBtn.disabled = true; submitBtn.setAttribute('aria-busy', 'true'); }
      fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, email: email, message: msg, website: hp ? hp.value : '' })
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j.ok; }); })
        .catch(function () { return false; })
        .then(function (sent) {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.removeAttribute('aria-busy'); }
          showSuccess(sent);
        });
    });

    var resetBtn = $('[data-form-reset]');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      form.reset();
      ['name', 'email', 'message'].forEach(function (n) { setErr(n, ''); });
      cvRequested = false;
      var cvLink = $('[data-cv-link]');
      if (cvLink) cvLink.hidden = true;
      if (success) success.hidden = true;
      form.hidden = false;
      var first = field('name'); if (first) first.focus();
    });
  })();

  /* ---------------- Samarkand clock (UTC+5) ---------------- */
  (function clock() {
    var el = $('[data-clock]');
    if (!el) return;
    function tick() {
      try {
        var s = new Intl.DateTimeFormat('en-GB', {
          hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Samarkand'
        }).format(new Date());
        el.textContent = s + ' local';
      } catch (e) { el.textContent = 'UTC+5'; }
    }
    tick();
    window.setInterval(tick, 30000);
  })();

  /* ---------------- Easter egg: type "zukko" ---------------- */
  (function egg() {
    var seq = 'zukko', buf = '';
    window.addEventListener('keydown', function (e) {
      if (!e.key || e.key.length !== 1) return;
      buf = (buf + e.key.toLowerCase()).slice(-seq.length);
      if (buf === seq) { toast('zukko.ai — that’s the one I’m building. ↗'); buf = ''; }
    });
  })();

})();
