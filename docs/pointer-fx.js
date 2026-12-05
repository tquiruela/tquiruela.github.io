/* Pointer effects: ambient cursor glow + card spotlight.
   Only for devices with a mouse (hover + fine pointer) and never with reduced motion.
   Touch devices and no-JS visitors see the normal page; nothing here changes layout. */
(function () {
  'use strict';
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var SEL = '.cr-group, .cr-feat, .cbox, .facts';
  var DARK = '.cr-feat, .cbox, .facts';
  var enabled = false, started = false;
  var tx = -999, ty = -999, cx = -999, cy = -999, raf = 0;
  var amb = null, cur = null, curBox = null, lx = 0, ly = 0, lraf = 0;

  var css = '' +
    '.pfx-amb{position:fixed;left:0;top:0;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;' +
    'pointer-events:none;z-index:30;opacity:0;transition:opacity .45s ease;will-change:transform;' +
    'background:radial-gradient(circle,rgba(45,212,191,.16) 0,rgba(45,212,191,.06) 38%,rgba(45,212,191,0) 68%);mix-blend-mode:screen}' +
    '.pfx-amb.is-on{opacity:1}' +
    '.pfx-glow{position:absolute;left:0;top:0;right:0;bottom:0;border-radius:inherit;pointer-events:none;opacity:0;z-index:0;' +
    'transition:opacity .35s ease;' +
    'background:radial-gradient(380px circle at var(--gx,50%) var(--gy,50%),var(--pfx-c,rgba(20,184,166,.12)),rgba(20,184,166,0) 62%)}' +
    '.pfx-glow.pfx-dark{--pfx-c:rgba(94,234,212,.17)}' +
    '.pfx-lit>.pfx-glow{opacity:1}' +
    '@media (prefers-reduced-motion:reduce){.pfx-amb,.pfx-glow{display:none}}';

  function start() {
    if (started) return; started = true;
    var s = document.createElement('style'); s.id = 'pfx-style'; s.textContent = css; document.head.appendChild(s);
    amb = document.createElement('div'); amb.className = 'pfx-amb'; amb.setAttribute('aria-hidden', 'true');
    document.body.appendChild(amb);
    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', hide);
    window.addEventListener('blur', hide);
  }

  function frame() {
    cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16;
    amb.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
    if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) raf = requestAnimationFrame(frame); else raf = 0;
  }

  function glowOf(t) {
    var g = t.querySelector(':scope > .pfx-glow');
    if (!g) {
      g = document.createElement('div'); g.className = 'pfx-glow' + (t.matches(DARK) ? ' pfx-dark' : '');
      g.setAttribute('aria-hidden', 'true');
      if (window.getComputedStyle(t).position === 'static') t.style.position = 'relative';
      t.insertBefore(g, t.firstChild);
    }
    return g;
  }

  function paintGlow() {
    lraf = 0;
    if (!cur) return;
    var r = curBox;
    cur.style.setProperty('--gx', (lx - r.left).toFixed(0) + 'px');
    cur.style.setProperty('--gy', (ly - r.top).toFixed(0) + 'px');
  }

  function unlight() { if (cur) { cur.classList.remove('pfx-lit'); cur = null; } }

  function onMove(e) {
    if (!enabled || e.pointerType === 'touch') return;
    if (!amb.classList.contains('is-on')) { cx = tx = e.clientX; cy = ty = e.clientY; amb.classList.add('is-on'); }
    tx = e.clientX; ty = e.clientY;
    if (!raf) raf = requestAnimationFrame(frame);
    var t = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (t !== cur) {
      unlight();
      if (t) { glowOf(t); t.classList.add('pfx-lit'); cur = t; }
    }
    if (cur) { curBox = cur.getBoundingClientRect(); lx = e.clientX; ly = e.clientY; if (!lraf) lraf = requestAnimationFrame(paintGlow); }
  }

  function hide() { if (amb) amb.classList.remove('is-on'); unlight(); }

  function sync() {
    enabled = fine.matches && !reduce.matches;
    if (enabled) start(); else hide();
  }

  sync();
  [fine, reduce].forEach(function (m) {
    if (m.addEventListener) m.addEventListener('change', sync); else if (m.addListener) m.addListener(sync);
  });
})();
