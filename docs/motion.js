/* Motion layer: scroll progress, timeline draw, section-heading stagger,
   magnetic buttons + reel-card tilt (mouse), tap feedback (touch).
   Skipped entirely for reduced motion. Only transform/opacity/scale/translate/rotate animate. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var EASE = 'cubic-bezier(.22,.8,.24,1)';
  root.classList.add('mo');

  /* 1. Scroll progress + 3. timeline draw (one rAF-throttled scroll handler) */
  var bar = d.createElement('div'); bar.className = 'mo-progress'; bar.setAttribute('aria-hidden', 'true');
  var fill = d.createElement('span'); bar.appendChild(fill); d.body.appendChild(bar);
  var tl = d.querySelector('#experience .tl');
  var jobs = tl ? [].slice.call(tl.querySelectorAll('.job')) : [];
  var tlp = 0, raf = 0;
  if (tl) { tl.style.setProperty('--tl-p', '0'); root.classList.add('mo-tl'); }

  function update() {
    raf = 0;
    var vh = window.innerHeight, max = Math.max(1, root.scrollHeight - vh);
    var p = Math.min(1, Math.max(0, window.scrollY / max));
    fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (tl) {
      var r = tl.getBoundingClientRect(), trig = vh * 0.62;
      var q = Math.min(1, Math.max(0, (trig - r.top) / Math.max(1, r.height)));
      if (q > tlp) { tlp = q; tl.style.setProperty('--tl-p', q.toFixed(4)); }
      jobs.forEach(function (j) {
        if (!j.classList.contains('mo-reached') && j.getBoundingClientRect().top < trig) j.classList.add('mo-reached');
      });
    }
  }
  function req() { if (!raf) raf = requestAnimationFrame(update); }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  update();

  /* 5. Magnetic buttons + 6. reel-card tilt (mouse only) */
  var MAG = '.hero .cta .btn, #contact .cta .btn';
  var TILT = '.wc-card';
  var magEl = null, tiltEl = null;

  function out(el, cls, props) {
    el.classList.add(cls);
    props.forEach(function (p) { el.style[p] = ''; });
    setTimeout(function () { el.classList.remove(cls); }, 460);
  }
  function onMove(e) {
    if (e.pointerType !== 'mouse' || !fine.matches) return;
    var tg = e.target && e.target.closest ? e.target : null;
    var m = tg ? tg.closest(MAG) : null;
    if (m !== magEl) { if (magEl) out(magEl, 'mo-mag-out', ['translate']); magEl = m; }
    if (m) {
      var r = m.getBoundingClientRect();
      var px = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      var py = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      m.style.translate = (px * 5).toFixed(1) + 'px ' + (py * 4).toFixed(1) + 'px';
    }
    var t = tg ? tg.closest(TILT) : null;
    if (t !== tiltEl) { if (tiltEl) out(tiltEl, 'mo-tilt-out', ['rotate', 'scale']); tiltEl = t; }
    if (t) {
      var b = t.getBoundingClientRect();
      var x = (e.clientX - (b.left + b.width / 2)) / (b.width / 2);
      var y = (e.clientY - (b.top + b.height / 2)) / (b.height / 2);
      var mag = Math.min(1, Math.hypot(x, y));
      t.style.rotate = (-y).toFixed(3) + ' ' + x.toFixed(3) + ' 0 ' + (5 * mag).toFixed(2) + 'deg';
      t.style.scale = '1.025';
    }
  }
  function reset() {
    if (magEl) { out(magEl, 'mo-mag-out', ['translate']); magEl = null; }
    if (tiltEl) { out(tiltEl, 'mo-tilt-out', ['rotate', 'scale']); tiltEl = null; }
  }
  d.addEventListener('pointermove', onMove, { passive: true });
  d.documentElement.addEventListener('mouseleave', reset);
  window.addEventListener('blur', reset);

  /* 7. Tap feedback (touch and pen): a quick press-in that springs back */
  var PRESS = '.btn, .cr-v, .cr-btn, .fx-btn, .sk-tab, .wc-card, .wc-arrow, .wc-more-job, .cr-toggle';
  var pressed = null;
  function prep(t) {
    if (t.getAttribute('data-mo-t')) return;
    t.setAttribute('data-mo-t', '1');
    var tr = window.getComputedStyle(t).transition;
    var add = 'scale .16s ' + EASE;
    t.style.transition = (tr && tr.indexOf('all 0s') !== 0) ? tr + ', ' + add : add;
  }
  function endPress() { if (pressed) { pressed.classList.remove('mo-press'); pressed = null; } }
  d.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;
    var t = e.target && e.target.closest ? e.target.closest(PRESS) : null;
    if (!t) return;
    prep(t); t.classList.add('mo-press'); pressed = t;
  }, { passive: true });
  ['pointerup', 'pointercancel', 'scroll'].forEach(function (n) {
    window.addEventListener(n, endPress, { passive: true, capture: true });
  });
})();
