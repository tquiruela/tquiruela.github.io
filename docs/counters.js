/* Count-up for the "At a glance" stats. Runs once when the strip enters view.
   Final values stay in the HTML, so no-JS and reduced-motion users see them immediately. */
(function () {
  'use strict';
  var els = [].slice.call(document.querySelectorAll('.stats .num[data-to], .cr-sum .num[data-to]'));
  if (!els.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var DURATION = 1800, STAGGER = 140, done = [];

  function finalText(el) { return el.getAttribute('data-to') + (el.getAttribute('data-suffix') || ''); }

  function run(el, i) {
    var to = parseFloat(el.getAttribute('data-to'));
    var suffix = el.getAttribute('data-suffix') || '';
    if (isNaN(to)) { el.textContent = finalText(el); return; }
    var start = null;
    function tick(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / DURATION);
      var eased = 1 - Math.pow(1 - t, 4);
      el.textContent = Math.round(to * eased) + suffix;
      if (t < 1) requestAnimationFrame(tick); else el.textContent = finalText(el);
    }
    setTimeout(function () { requestAnimationFrame(tick); }, i * STAGGER);
  }

  els.forEach(function (el) {
    var suffix = el.getAttribute('data-suffix') || '';
    el.style.fontVariantNumeric = 'tabular-nums';
    el.textContent = '0' + suffix;
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var i = els.indexOf(e.target);
      done.push(e.target);
      run(e.target, i < 0 ? 0 : i);
    });
  }, { threshold: 0.5 });
  els.forEach(function (el) { io.observe(el); });

  /* Safety net: never leave a stat stuck at 0 if the observer does not fire. */
  setTimeout(function () {
    els.forEach(function (el) { if (done.indexOf(el) < 0) el.textContent = finalText(el); });
  }, 8000);
})();
