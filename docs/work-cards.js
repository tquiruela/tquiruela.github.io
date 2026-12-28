/* work-cards.js — turns the "Selected work" cards into compact tiles that open a full-screen project sheet.
   It READS the existing <article class="card"> markup in #work, so text, images and links stay in index.html.
   If this script fails or JS is off, the original cards remain visible. */
(function () {
  'use strict';
  var root = document.getElementById('work');
  if (!root) return;
  var cards = [].slice.call(root.querySelectorAll('article.card'));
  if (!cards.length) return;

  // Shown first (in this order). Everything else sits behind "Show all projects".
  var FEATURED = [
    'MUA Supply', 'Nail Supply Online', 'Custom predictive search',
    'HubSpot reporting', 'Local AI IT-Support Agent', 'Hardware, embedded and hybrid solar systems'
  ];
  var VISIBLE = 6;

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = function () { return reduceMQ.matches; };
  var SVGNS = 'http://www.w3.org/2000/svg';

  function txt(n) { return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function variant(tagEl) {
    var m = tagEl && /\b(ops|inf|log|wip|eng)\b/.exec(tagEl.className);
    return m ? m[1] : '';
  }

  /* ---------- read the existing cards ---------- */
  var items = cards.map(function (a) {
    var body = a.querySelector('.body') || a;
    var shot = a.querySelector('.shot');
    var imgs = shot ? [].slice.call(shot.querySelectorAll('img')) : [];
    var link = body.querySelector('a.visit:not(.case)');
    var study = body.querySelector('a.visit.case');
    return {
      title: txt(body.querySelector('h3')),
      tag: txt(body.querySelector('.tag')),
      variant: variant(body.querySelector('.tag')),
      paras: [].slice.call(body.querySelectorAll('p:not(.stack)')).map(txt),
      bullets: [].slice.call(body.querySelectorAll('ul li')).map(txt),
      stack: txt(body.querySelector('p.stack')),
      link: link ? { href: link.getAttribute('href'), label: txt(link).replace(/\s*↗\s*$/, '') } : null,
      study: study ? study.getAttribute('href') : '',
      label: shot && shot.querySelector('.bar span') ? txt(shot.querySelector('.bar span')) : '',
      media: imgs.map(function (i) { return i.closest('picture') || i; }),
      svg: !imgs.length && shot ? shot.querySelector('svg') : null
    };
  });

  var order = items.slice().sort(function (a, b) {
    var ia = FEATURED.indexOf(a.title), ib = FEATURED.indexOf(b.title);
    if (ia < 0) ia = 999; if (ib < 0) ib = 999;
    return ia - ib;
  });

  /* ---------- tiles ---------- */
  var anchor = root.querySelector('.work-grid');
  var grid = el('div', 'wc-grid');
  anchor.parentNode.insertBefore(grid, anchor);

  var panners = [];
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var p = en.target._wc;
      if (en.isIntersecting) { en.target.classList.add('wc-seen'); }
      if (p) { p.visible = en.isIntersecting; p.sync(); }
    });
  }, { threshold: 0.35 }) : null;

  /* The page markup uses small copies (img/s/*.webp, made by .github/scripts/small.py).
     data-full holds the original: the project sheet shows it, and it is the fallback. */
  function useFull(c) {
    [c].concat([].slice.call(c.querySelectorAll('[data-full]'))).forEach(function (n) {
      var f = n.getAttribute('data-full');
      if (f) n.setAttribute(n.tagName === 'SOURCE' ? 'srcset' : 'src', f);
    });
  }

  function cloneMedia(node, eager) {
    var c = node.cloneNode(true);
    [].slice.call(c.tagName === 'IMG' ? [c] : c.querySelectorAll('img')).forEach(function (i) {
      if (eager) useFull(c); else i.addEventListener('error', function () { useFull(c); }, { once: true });
      i.setAttribute('loading', eager ? 'eager' : 'lazy');
      i.setAttribute('decoding', 'async');
      i.setAttribute('draggable', 'false');
    });
    return c;
  }

  function buildTile(it, idx) {
    var tile = el('button', 'wc-tile');
    tile.type = 'button';
    tile.setAttribute('aria-haspopup', 'dialog');
    tile.setAttribute('aria-label', 'Open project: ' + it.title);

    var m = el('span', 'wc-m');
    var pan = el('span', 'wc-pan');
    var mode;
    if (it.media.length > 1) {
      mode = 'h'; pan.className = 'wc-pan h';
      it.media.forEach(function (n) { pan.appendChild(cloneMedia(n)); });
    } else if (it.media.length === 1) {
      mode = 'v'; pan.className = 'wc-pan v';
      pan.appendChild(cloneMedia(it.media[0]));
    } else if (it.svg) {
      mode = 's'; pan.className = 'wc-pan s';
      pan.appendChild(it.svg.cloneNode(true));
    } else {
      mode = 's'; pan.className = 'wc-pan s';
    }
    m.appendChild(pan);

    var hint = el('span', 'wc-hint');
    hint.appendChild(document.createElement('i'));
    hint.appendChild(el('span', 't', 'Tap to open'));
    hint.appendChild(el('span', 'c', 'Click to open'));
    hint.setAttribute('aria-hidden', 'true');
    m.appendChild(hint);
    tile.appendChild(m);

    var b = el('span', 'wc-b');
    b.appendChild(el('span', 'wc-chip' + (it.variant ? ' ' + it.variant : ''), it.tag));
    b.appendChild(el('span', 'wc-t', it.title));
    b.appendChild(el('span', 'wc-s', it.paras[0] || ''));
    tile.appendChild(b);

    tile._wc = makePanner(m, pan, mode);
    panners.push(tile._wc);
    tile.addEventListener('click', function () { openSheet(it, tile); });
    if (io) io.observe(tile); else tile.classList.add('wc-seen');
    if (idx >= VISIBLE) tile.hidden = true;
    return tile;
  }

  /* Auto-pan: long screenshots scroll by themselves; short ones get a slow zoom. Pauses while touched. */
  function makePanner(box, pan, mode) {
    var p = { anim: null, visible: false, held: false };
    function measure() {
      if (p.anim) { p.anim.cancel(); p.anim = null; }
      if (reduce() || mode === 's') return;
      var cw = box.clientWidth, ch = box.clientHeight;
      if (!cw || !ch) return;
      var frames, dur, opts;
      if (mode === 'v') {
        var d = pan.scrollHeight - ch;
        if (d < 28) {                       // short image: fill + slow zoom
          pan.className = 'wc-pan k';
          frames = [{ transform: 'scale(1)' }, { transform: 'scale(1.09)' }];
          dur = 9000;
        } else {
          frames = [{ transform: 'translateY(0)' }, { transform: 'translateY(' + (-d) + 'px)' }];
          dur = Math.min(26000, Math.max(8000, d * 22));
        }
      } else {
        var dx = pan.scrollWidth - cw;
        if (dx < 20) return;
        frames = [{ transform: 'translateX(0)' }, { transform: 'translateX(' + (-dx) + 'px)' }];
        dur = Math.min(16000, Math.max(6000, dx * 16));
      }
      opts = { duration: dur, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', delay: 700 };
      p.anim = pan.animate(frames, opts);
      p.anim.pause();
      p.sync();
    }
    p.sync = function () {
      if (!p.anim) return;
      if (p.visible && !p.held && !document.hidden) p.anim.play(); else p.anim.pause();
    };
    p.measure = measure;
    var imgsIn = pan.querySelectorAll('img');
    [].forEach.call(imgsIn, function (i) { if (!i.complete) i.addEventListener('load', measure, { once: true }); });
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(measure, 200); });
    box.parentNode.addEventListener('pointerdown', function () { p.held = true; p.sync(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      box.parentNode.addEventListener(ev, function () { p.held = false; p.sync(); });
    });
    setTimeout(measure, 0);
    return p;
  }
  document.addEventListener('visibilitychange', function () { panners.forEach(function (p) { p.sync(); }); });
  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', function () { panners.forEach(function (p) { p.measure(); }); });

  var tiles = order.map(buildTile);
  tiles.forEach(function (t) { grid.appendChild(t); });

  if (tiles.length > VISIBLE) {
    var wrap = el('div', 'wc-more-wrap');
    var more = el('button', 'wc-more');
    more.type = 'button';
    more.setAttribute('aria-expanded', 'false');
    var setLabel = function (open) {
      more.textContent = open ? 'Show fewer projects' : 'Show all ' + tiles.length + ' projects';
      more.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    setLabel(false);
    more.addEventListener('click', function () {
      var open = more.getAttribute('aria-expanded') !== 'true';
      tiles.forEach(function (t, i) { if (i >= VISIBLE) t.hidden = !open; });
      setLabel(open);
      if (!open) grid.scrollIntoView({ block: 'start', behavior: reduce() ? 'auto' : 'smooth' });
      else tiles.forEach(function (t) { if (!t.hidden) panners.forEach(function (p) { p.measure(); }); });
    });
    wrap.appendChild(more);
    grid.parentNode.insertBefore(wrap, grid.nextSibling);
  }

  root.classList.add('wc-on');

  /* ---------- project sheet ---------- */
  var sheet = null, current = null, opener = null, closing = false, pushed = false;

  function closeIcon() {
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.4'); s.setAttribute('stroke-linecap', 'round');
    var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', 'M6 6l12 12M18 6L6 18'); s.appendChild(p);
    return s;
  }

  function buildSheet(it) {
    var s = el('div', 'wc-sheet');
    s.setAttribute('role', 'dialog');
    s.setAttribute('aria-modal', 'true');
    s.setAttribute('aria-labelledby', 'wc-sheet-title');

    var close = el('button', 'wc-close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close project');
    close.appendChild(closeIcon());
    close.addEventListener('click', requestClose);
    s.appendChild(close);

    var scroller = el('div', 'wc-scroll');
    var layout = el('div', 'wc-layout');

    // media
    var media = el('div', 'wc-media');
    var frame = el('div', 'wc-frame');
    var bar = el('div', 'wc-bar');
    bar.appendChild(document.createElement('i')); bar.appendChild(document.createElement('i')); bar.appendChild(document.createElement('i'));
    bar.appendChild(el('span', '', it.label || it.title));
    frame.appendChild(bar);
    var page = el('div', 'wc-page' + (it.media.length ? '' : ' dark'));
    page.tabIndex = 0;
    page.setAttribute('role', 'region');
    page.setAttribute('aria-label', 'Scrollable preview: ' + it.title);
    if (it.media.length) it.media.forEach(function (n) { page.appendChild(cloneMedia(n, true)); });
    else if (it.svg) page.appendChild(it.svg.cloneNode(true));
    frame.appendChild(page);
    if (it.media.length) {
      var sh = el('span', 'wc-scrollhint', 'Scroll to explore ↓');
      sh.setAttribute('aria-hidden', 'true');
      frame.appendChild(sh);
      var hideHint = function () { sh.classList.add('off'); };
      page.addEventListener('scroll', hideHint, { once: true, passive: true });
      setTimeout(hideHint, 6000);
    }
    media.appendChild(frame);

    // text
    var text = el('div', 'wc-text');
    text.appendChild(el('span', 'wc-chip' + (it.variant ? ' ' + it.variant : ''), it.tag));
    var h = el('h3', '', it.title); h.id = 'wc-sheet-title'; text.appendChild(h);
    it.paras.forEach(function (p) { text.appendChild(el('p', '', p)); });
    if (it.bullets.length) {
      var ul = el('ul'); it.bullets.forEach(function (b) { ul.appendChild(el('li', '', b)); }); text.appendChild(ul);
    }
    if (it.stack) {
      var st = el('div', 'wc-stack');
      it.stack.split(/\s*·\s*/).forEach(function (x) { if (x) st.appendChild(el('span', '', x)); });
      text.appendChild(st);
    }
    var ctas = el('div', 'wc-ctas');
    if (it.link && it.link.href) {
      var a = el('a', 'wc-cta'); a.href = it.link.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.appendChild(document.createTextNode(/github/.test(it.link.href) ? it.link.label : 'Visit ' + it.link.label));
      var ar = el('span', '', '↗'); ar.setAttribute('aria-hidden', 'true'); a.appendChild(ar);
      ctas.appendChild(a);
    }
    if (it.study) {
      var cs = el('a', 'wc-cta' + (ctas.firstChild ? ' alt' : ''), 'Read the case study'); cs.href = it.study;
      var ca = el('span', '', '→'); ca.setAttribute('aria-hidden', 'true'); cs.appendChild(ca);
      ctas.appendChild(cs);
    }
    if (ctas.firstChild) text.appendChild(ctas);

    layout.appendChild(media);
    layout.appendChild(text);
    scroller.appendChild(layout);
    s.appendChild(scroller);
    s._scroller = scroller; s._close = close; s._text = text; s._media = media;
    return s;
  }

  function insetFrom(tile, s) {
    var t = tile.getBoundingClientRect(), r = s.getBoundingClientRect();
    return 'inset(' + Math.max(0, t.top - r.top) + 'px ' + Math.max(0, r.right - t.right) + 'px ' +
      Math.max(0, r.bottom - t.bottom) + 'px ' + Math.max(0, t.left - r.left) + 'px round 18px)';
  }
  var FULL = 'inset(0px 0px 0px 0px round 0px)';
  var EASE = 'cubic-bezier(.2,.8,.2,1)';

  function siblingsInert(on) {
    [].forEach.call(document.body.children, function (c) {
      if (c === sheet) return;
      if (on) c.setAttribute('inert', ''); else c.removeAttribute('inert');
    });
  }

  function openSheet(it, tile) {
    if (sheet) return;
    opener = tile; current = it; closing = false;
    sheet = buildSheet(it);
    document.body.appendChild(sheet);
    document.documentElement.classList.add('wc-lock');
    siblingsInert(true);
    try { history.pushState({ wc: 1 }, ''); pushed = true; } catch (e) { pushed = false; }

    if (!reduce() && sheet.animate) {
      sheet.animate([{ clipPath: insetFrom(tile, sheet) }, { clipPath: FULL }], { duration: 520, easing: EASE });
      sheet._media.animate([{ transform: 'scale(1.06)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: EASE });
      [].forEach.call(sheet._text.children, function (c, i) {
        c.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }],
          { duration: 460, delay: 200 + i * 55, easing: EASE, fill: 'backwards' });
      });
    }
    sheet._close.focus({ preventScroll: true });
    document.addEventListener('keydown', onKey, true);
    enableSwipe(sheet);
  }

  function requestClose() {
    if (!sheet || closing) return;
    if (pushed && history.state && history.state.wc) { history.back(); } else { doClose(); }
  }

  function doClose() {
    if (!sheet || closing) return;
    closing = true;
    var s = sheet, tile = opener;
    var finish = function () {
      s.remove(); sheet = null; closing = false; pushed = false;
      siblingsInert(false);
      document.documentElement.classList.remove('wc-lock');
      document.removeEventListener('keydown', onKey, true);
      if (tile) tile.focus({ preventScroll: true });
    };
    if (reduce() || !s.animate) { finish(); return; }
    s.style.transform = '';
    var a = s.animate([{ clipPath: FULL }, { clipPath: insetFrom(tile, s) }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    a.onfinish = finish;
    a.oncancel = finish;
  }

  window.addEventListener('popstate', function () { if (sheet && !closing) doClose(); });

  function onKey(e) {
    if (!sheet) return;
    if (e.key === 'Escape') { e.preventDefault(); requestClose(); return; }
    if (e.key !== 'Tab') return;
    var f = [].slice.call(sheet.querySelectorAll('button, a[href], [tabindex="0"]')).filter(function (n) { return n.offsetParent !== null || n === sheet._close; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* swipe down from the top of the sheet to close (touch only) */
  function enableSwipe(s) {
    var y0 = 0, dy = 0, on = false, x0 = 0;
    var sc = s._scroller;
    s.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var t = e.target;
      on = sc.scrollTop <= 0 && !(t.closest && t.closest('.wc-page') && t.closest('.wc-page').scrollTop > 0);
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0;
    }, { passive: true });
    s.addEventListener('touchmove', function (e) {
      if (!on) return;
      dy = e.touches[0].clientY - y0;
      var dx = Math.abs(e.touches[0].clientX - x0);
      if (dy > 8 && dy > dx && sc.scrollTop <= 0) {
        if (e.cancelable) e.preventDefault();
        s.style.transition = 'none';
        s.style.transform = 'translateY(' + dy * 0.7 + 'px)';
        s.style.opacity = String(Math.max(.4, 1 - dy / 600));
      }
    }, { passive: false });
    s.addEventListener('touchend', function () {
      if (!on) return;
      on = false;
      if (dy > 110) { s.style.transform = ''; s.style.opacity = ''; requestClose(); }
      else if (dy > 0) {
        s.style.transition = 'transform .25s ' + EASE + ', opacity .25s';
        s.style.transform = ''; s.style.opacity = '';
      }
      dy = 0;
    }, { passive: true });
  }

  /* ---------- home reel: moving preview cards (auto-move, swipe, arrows, tap) ---------- */
  (function buildReel() {
    var hero = document.querySelector('section.hero');
    if (!hero || !order.length) return;
    var after = hero.querySelector('.hero-grid') || hero.lastElementChild;
    var reel = el('div', 'wrap wc-reel');
    reel.setAttribute('role', 'region');
    reel.setAttribute('aria-label', 'Works and certification preview');

    var head = el('div', 'wc-reel-head');
    head.appendChild(el('span', 'eyebrow', 'WORKS & CERTIFICATION PREVIEW'));
    var btns = el('div', 'wc-reel-btns');
    function arrow(dir) {
      var b = el('button', 'wc-arrow');
      b.type = 'button';
      b.setAttribute('aria-label', dir < 0 ? 'Previous projects' : 'Next projects');
      var s = document.createElementNS(SVGNS, 'svg');
      s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
      s.setAttribute('stroke-width', '2.4'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
      var p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7');
      s.appendChild(p); b.appendChild(s);
      b.addEventListener('click', function () { nudge(dir); });
      return b;
    }
    btns.appendChild(arrow(-1)); btns.appendChild(arrow(1));
    head.appendChild(btns);
    reel.appendChild(head);

    function buildCertItems() {
      return [].slice.call(document.querySelectorAll('#certifications .slide')).map(function (s) {
        var img = s.querySelector('.slide-img img');
        var h = s.querySelector('h3');
        var a = s.querySelector('.slide-img');
        return { cert: true, title: h ? h.textContent : 'Certificate', img: img ? img.getAttribute('src') : '', href: a ? a.getAttribute('href') : '' };
      }).filter(function (c) { return c.img; });
    }
    function certCard(it, dup) {
      var b = el('button', 'wc-card wc-card-cert');
      b.type = 'button';
      b.setAttribute('aria-label', 'Open certificate: ' + it.title);
      if (dup) { b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1; }
      var m = el('span', 'wc-card-m');
      var im = document.createElement('img');
      im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.draggable = false;
      im.addEventListener('error', function () { im.src = it.img; }, { once: true });   // no small copy yet
      var id = /~([A-Z0-9]+)\.jpeg$/.exec(it.img), nm = /^img\/([\w-]+)\.\w+$/.exec(it.img);
      im.src = id ? 'img/s/cert-' + id[1] + '.webp' : nm ? 'img/s/' + nm[1] + '.webp' : it.img;
      m.appendChild(im);
      b.appendChild(m);
      var t2 = el('span', 'wc-card-b');
      t2.appendChild(el('span', 'wc-card-tag', 'Certification'));
      t2.appendChild(el('span', 'wc-card-t', it.title));
      b.appendChild(t2);
      b.addEventListener('click', function () { if (it.href) window.open(it.href, '_blank', 'noopener'); });
      return b;
    }
    var track = el('div', 'wc-reel-track');
    function card(it, dup) {
      var b = el('button', 'wc-card');
      b.type = 'button';
      b.setAttribute('aria-label', 'Open project: ' + it.title);
      if (dup) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }
      var m = el('span', 'wc-card-m');
      if (it.media.length) m.appendChild(cloneMedia(it.media[0]));
      else if (it.svg) { m.className = 'wc-card-m s'; m.appendChild(it.svg.cloneNode(true)); }
      b.appendChild(m);
      var t = el('span', 'wc-card-b');
      t.appendChild(el('span', 'wc-card-tag', it.tag));
      t.appendChild(el('span', 'wc-card-t', it.title));
      b.appendChild(t);
      b.addEventListener('click', function () { openSheet(it, b); });
      return b;
    }
    // three identical sets so the strip can loop seamlessly in both directions
    var certs = buildCertItems();
    var all = order.concat(certs);
    for (var c = 0; c < 3; c++) all.forEach(function (it) { track.appendChild(it.cert ? certCard(it, c !== 1) : card(it, c !== 1)); });
    reel.appendChild(track);
    after.parentNode.insertBefore(reel, after.nextSibling);

    var n = all.length, W = 0, pos = 0, lastSet = -1, auto = true, hover = false, visible = true, resumeT = 0, raf = 0, last = 0;
    var SPEED = 32; // px per second
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function measure() {
      var kids = track.children;
      if (kids.length < n * 2) return;
      var w = kids[n].offsetLeft - kids[0].offsetLeft;
      if (!w) return;
      var first = !W;
      W = w;
      if (first) { pos = W; track.scrollLeft = pos; lastSet = track.scrollLeft; }
    }
    function pause(ms) {
      auto = false; clearTimeout(resumeT);
      resumeT = setTimeout(function () { auto = true; kick(); }, ms || 2500);
    }
    function nudge(dir) {
      var kid = track.children[0], step = kid.offsetWidth + 12;
      var by = Math.max(step, Math.floor((track.clientWidth - step) / step) * step);
      track.scrollBy({ left: dir * by, behavior: reduce() ? 'auto' : 'smooth' });
      pause(4000);
    }
    function tick(ts) {
      raf = 0;
      if (!visible) { last = 0; return; }
      if (!last) last = ts;
      var dt = Math.min(64, ts - last); last = ts;
      var locked = document.documentElement.classList.contains('wc-lock');
      if (auto && !hover && !locked && !reduce() && !document.hidden && W) {
        pos += SPEED * dt / 1000;
        if (pos >= W * 2) pos -= W;
        track.scrollLeft = pos;
        lastSet = track.scrollLeft;
      }
      raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf && visible) { last = 0; raf = requestAnimationFrame(tick); } }

    track.addEventListener('scroll', function () {
      if (!W) return;
      var x = track.scrollLeft;
      if (Math.abs(x - lastSet) < 1.5) return;       // our own movement
      if (x < W * 0.5) { x += W; track.scrollLeft = x; }   // user scrolled: keep looping
      else if (x >= W * 2.5) { x -= W; track.scrollLeft = x; }
      pos = x; lastSet = x;
      pause(2200);
    }, { passive: true });
    ['touchstart', 'pointerdown', 'wheel'].forEach(function (ev) {
      track.addEventListener(ev, function () { pause(5000); }, { passive: true });
    });
    ['touchend', 'pointerup', 'pointercancel'].forEach(function (ev) {
      track.addEventListener(ev, function () { pause(2200); }, { passive: true });
    });
    track.addEventListener('keydown', function () { pause(5000); });
    if (fine) {
      reel.addEventListener('mouseenter', function () { hover = true; });
      reel.addEventListener('mouseleave', function () { hover = false; });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }, { threshold: 0.1 }).observe(reel);
    }
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { var was = W; W = 0; measure(); if (!W) W = was; }, 150); });
    measure();
    window.addEventListener('load', measure);
    kick();
  })();

  /* ---------- phones: collapsible experience entries (Read more / Show less) ---------- */
  (function experienceToggles() {
    var jobs = [].slice.call(document.querySelectorAll('#experience .job'));
    if (!jobs.length) return;
    var mq = window.matchMedia('(max-width: 639px)');
    jobs.forEach(function (job, i) {
      var p = job.querySelector('p');
      if (!p) return;
      if (!p.id) p.id = 'wc-job-' + i;
      var btn = el('button', 'wc-more-job', 'Read more');
      btn.type = 'button';
      btn.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', p.id);
      p.parentNode.insertBefore(btn, p.nextSibling);
      job.classList.add('wc-job');
      job._wcBtn = btn; job._wcP = p;
      btn.addEventListener('click', function () {
        var open = job.classList.toggle('wc-open');
        btn.textContent = open ? 'Show less' : 'Read more';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    function sync() {
      jobs.forEach(function (job) {
        var btn = job._wcBtn, p = job._wcP;
        if (!btn) return;
        if (!mq.matches) { btn.hidden = true; return; }
        if (job.classList.contains('wc-open')) { btn.hidden = false; return; }
        btn.hidden = !(p.scrollHeight > p.clientHeight + 2);   // only offer it when text is actually cut
      });
    }
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(sync, 150); });
    if (mq.addEventListener) mq.addEventListener('change', sync);
    window.addEventListener('load', sync);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
    sync();
  })();
})();


/* ===== Mobile polish: Focus accordion + Skills tabs (portrait phones only; reverts on wider screens) ===== */
(function () {
  'use strict';
  var mq = window.matchMedia('(max-width: 639px)');
  var focus = document.getElementById('focus');
  var skills = document.getElementById('skills');
  var focusSaved = null;
  var uid = 0;

  function setOpen(card, open) {
    card.classList.toggle('is-open', open);
    var b = card.querySelector('.fx-btn');
    if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function enhanceFocus() {
    if (!focus || focus.classList.contains('fx-on')) return;
    var cards = focus.querySelectorAll('.f');
    if (!cards.length) return;
    focusSaved = [];
    Array.prototype.forEach.call(cards, function (card) {
      focusSaved.push(card.innerHTML);
      var h3 = card.querySelector('h3');
      var p = card.querySelector('p');
      if (!h3 || !p) return;
      var id = 'fx-panel-' + (++uid);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fx-btn';
      btn.setAttribute('aria-controls', id);
      btn.setAttribute('aria-expanded', 'false');
      btn.textContent = h3.textContent;
      h3.textContent = '';
      h3.appendChild(btn);
      var panel = document.createElement('div');
      panel.className = 'fx-panel';
      panel.id = id;
      var inner = document.createElement('div');
      inner.className = 'fx-in';
      inner.appendChild(p);
      panel.appendChild(inner);
      card.appendChild(panel);
    });
    focus.classList.add('fx-on');
    setOpen(cards[0], true);
  }

  function revertFocus() {
    if (!focus || !focus.classList.contains('fx-on')) return;
    var cards = focus.querySelectorAll('.f');
    Array.prototype.forEach.call(cards, function (card, i) {
      if (focusSaved && focusSaved[i] != null) card.innerHTML = focusSaved[i];
      card.classList.remove('is-open');
    });
    focus.classList.remove('fx-on');
    focusSaved = null;
  }

  if (focus) {
    focus.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.fx-btn') : null;
      if (!b || !focus.classList.contains('fx-on')) return;
      var card = b.closest('.f');
      var willOpen = !card.classList.contains('is-open');
      Array.prototype.forEach.call(focus.querySelectorAll('.f'), function (c) { setOpen(c, false); });
      if (willOpen) setOpen(card, true);
    });
  }

  var tabs = null;

  function selectTab(i, moveFocus) {
    var list = tabs ? tabs.querySelectorAll('.sk-tab') : [];
    var cards = skills.querySelectorAll('.sk');
    Array.prototype.forEach.call(list, function (t, j) {
      var on = j === i;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && moveFocus) t.focus();
    });
    Array.prototype.forEach.call(cards, function (c, j) { c.classList.toggle('is-active', j === i); });
  }

  function enhanceSkills() {
    if (!skills || skills.classList.contains('fx-on')) return;
    var grid = skills.querySelector('.sk-grid');
    var cards = grid ? grid.querySelectorAll('.sk') : [];
    if (!cards.length) return;
    tabs = document.createElement('div');
    tabs.className = 'sk-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Skill groups');
    Array.prototype.forEach.call(cards, function (card, i) {
      var h3 = card.querySelector('h3');
      var label = h3 ? h3.textContent.trim() : 'Group ' + (i + 1);
      var items = card.querySelectorAll('.chips li');
      var tid = 'fx-tab-' + (++uid);
      var pid = 'fx-tabpanel-' + uid;
      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'sk-tab';
      t.id = tid;
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', pid);
      var l = document.createElement('span');
      l.className = 'sk-tab-l';
      l.textContent = label;
      var n = document.createElement('span');
      n.className = 'sk-tab-n';
      n.textContent = String(items.length);
      n.setAttribute('aria-hidden', 'true');
      t.appendChild(l);
      t.appendChild(n);
      tabs.appendChild(t);
      card.id = pid;
      card.setAttribute('role', 'tabpanel');
      card.setAttribute('aria-labelledby', tid);
      Array.prototype.forEach.call(items, function (li, j) { li.style.setProperty('--i', j); });
    });
    tabs.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('.sk-tab') : null;
      if (!t) return;
      selectTab(Array.prototype.indexOf.call(tabs.children, t), false);
    });
    tabs.addEventListener('keydown', function (e) {
      var list = tabs.querySelectorAll('.sk-tab');
      var cur = Array.prototype.indexOf.call(list, document.activeElement);
      if (cur < 0) return;
      var next = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (cur + 1) % list.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (cur - 1 + list.length) % list.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = list.length - 1;
      if (next < 0) return;
      e.preventDefault();
      selectTab(next, true);
    });
    grid.parentNode.insertBefore(tabs, grid);
    skills.classList.add('fx-on');
    selectTab(0, false);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { skills.classList.add('fx-seen'); io.disconnect(); }
        });
      }, { threshold: 0.12 });
      io.observe(tabs);
    } else {
      skills.classList.add('fx-seen');
    }
  }

  function revertSkills() {
    if (!skills || !skills.classList.contains('fx-on')) return;
    if (tabs && tabs.parentNode) tabs.parentNode.removeChild(tabs);
    tabs = null;
    Array.prototype.forEach.call(skills.querySelectorAll('.sk'), function (c) {
      c.classList.remove('is-active');
      c.removeAttribute('role');
      c.removeAttribute('aria-labelledby');
      c.removeAttribute('id');
    });
    skills.classList.remove('fx-on');
  }

  /* the Top skills strip scrolls sideways on phones: let keyboard users reach it there */
  function skillStrip() {
    var s = document.querySelector('.stats .skl');
    if (!s) return;
    if (mq.matches) s.tabIndex = 0; else s.removeAttribute('tabindex');
  }

  function sync() {
    skillStrip();
    if (mq.matches) { enhanceFocus(); enhanceSkills(); }
    else { revertFocus(); revertSkills(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync);
  else sync();
  if (mq.addEventListener) mq.addEventListener('change', sync);
  else if (mq.addListener) mq.addListener(sync);
})();
