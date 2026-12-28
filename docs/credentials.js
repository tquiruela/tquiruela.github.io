/* credentials.js - builds the grouped credential view for 05 / Certifications from the existing carousel slides.
   Progressive enhancement: if this file fails, the original carousel stays visible and nothing else is affected. */
(function () {
  'use strict';
  var sec = document.getElementById('certifications');
  if (!sec) return;
  var GROUPS = [
    { title: 'Project management', names: ['Google Project Management', 'Foundations of Project Management', 'Project Initiation: Starting a Successful Project', 'Project Execution: Running the Project', 'Agile Project Management'] },
    { title: 'IT service management and support', names: ['ITIL 4 Foundation', 'ITIL 4: Core Principles and Components', 'ITIL 4: Foundations and Framework', 'Technical Support Fundamentals'] }
  ];
  var uid = 0;

  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function mk(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function link(cls, href, text, label) {
    var a = mk('a', cls, text);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (label) a.setAttribute('aria-label', label + ' (opens in a new tab)');
    return a;
  }

  function readItems() {
    var out = [];
    Array.prototype.forEach.call(sec.querySelectorAll('.slide'), function (s) {
      var a = s.querySelector('.visit');
      var im = s.querySelector('.slide-img img');
      out.push({
        tag: txt(s.querySelector('.tag')),
        title: txt(s.querySelector('h3')),
        cm: txt(s.querySelector('.cm')).replace(/\bIssued\s+/, ''),
        cid: txt(s.querySelector('.cid')),
        href: a ? a.getAttribute('href') : '',
        img: im ? im.getAttribute('src') : '',
        alt: im ? (im.getAttribute('alt') || '') : '',
        used: false
      });
    });
    return out;
  }

  function row(it, top) {
    var li = mk('li', 'cr-row ' + (top ? 'cr-top' : 'cr-sub'));
    var d = mk('div');
    d.appendChild(mk('span', 'cr-name', it.title));
    d.appendChild(mk('span', 'cr-meta', it.tag + ' \u00b7 ' + it.cm));
    if (it.cid) d.appendChild(mk('span', 'cr-id', it.cid));
    li.appendChild(d);
    if (it.href) li.appendChild(link('cr-v', it.href, 'Verify \u2197', 'Verify ' + it.title));
    return li;
  }

  function group(title, list) {
    var g = mk('section', 'cr-group');
    var h = mk('header');
    h.appendChild(mk('h3', null, title));
    h.appendChild(mk('span', 'cr-count', list.length + (list.length === 1 ? ' credential' : ' credentials')));
    g.appendChild(h);
    var ul = mk('ul', 'cr-list');
    ul.appendChild(row(list[0], true));
    g.appendChild(ul);
    if (list.length > 1) {
      var rest = list.slice(1);
      var id = 'cr-subs-' + (++uid);
      var wrap = mk('div', 'cr-subs');
      wrap.id = id;
      var ul2 = mk('ul', 'cr-list');
      rest.forEach(function (it) { ul2.appendChild(row(it, false)); });
      wrap.appendChild(ul2);
      g.appendChild(wrap);
      var t = mk('button', 'cr-toggle', 'Show ' + rest.length + ' course certificate' + (rest.length === 1 ? '' : 's'));
      t.type = 'button';
      t.setAttribute('aria-expanded', 'false');
      t.setAttribute('aria-controls', id);
      t.setAttribute('data-n', String(rest.length));
      g.appendChild(t);
    }
    return g;
  }

  function featured(it) {
    var f = mk('article', 'cr-feat');
    if (it.img) {
      var a = link('cr-img', it.href || it.img, null, 'View the full ' + it.title + ' certificate');
      var im = mk('img');
      im.alt = it.alt || '';
      im.loading = 'lazy';   // before src, or the image loads straight away
      im.src = it.img;
      a.appendChild(im);
      f.appendChild(a);
    }
    var b = mk('div');
    b.appendChild(mk('span', 'cr-tag', 'Featured credential'));
    b.appendChild(mk('h3', null, it.title));
    b.appendChild(mk('span', 'cr-meta', it.cm));
    if (it.cid) b.appendChild(mk('span', 'cr-id', it.cid));
    if (it.href) b.appendChild(link('cr-btn', it.href, 'View full certificate \u2197'));
    f.appendChild(b);
    return f;
  }

  function build() {
    if (sec.classList.contains('cr-on')) return;
    var car = sec.querySelector('.car');
    var items = readItems();
    if (!car || !items.length) return;
    var feat = null;
    items.forEach(function (it) { if (!feat && it.tag === 'Featured') { feat = it; it.used = true; } });
    var cr = mk('div', 'cr');
    if (feat) cr.appendChild(featured(feat));
    GROUPS.forEach(function (g) {
      var list = [];
      g.names.forEach(function (n) {
        items.forEach(function (it) { if (!it.used && it.title === n) { it.used = true; list.push(it); } });
      });
      if (list.length) cr.appendChild(group(g.title, list));
    });
    var rest = items.filter(function (it) { return !it.used; });
    if (rest.length) cr.appendChild(group('More credentials', rest));
    var fe = cr.querySelector('.cr-feat');
    if (fe) {
      var gs = [].slice.call(cr.querySelectorAll('.cr-group'));
      var counts = gs.map(function (g) { return { t: g.querySelector('h3, h4, .cr-gt, .cr-head') ? g.querySelector('h3, h4, .cr-gt, .cr-head').textContent : '', n: g.querySelectorAll('.cr-row').length }; });
      var total = (feat ? 1 : 0) + counts.reduce(function (a, c) { return a + c.n; }, 0);
      var sum = mk('div', 'cr-sum');
      sum.setAttribute('role', 'group');
      sum.setAttribute('aria-label', 'Credential summary');
      var add = function (n, label) {
        var d = mk('div', 'cr-sum-i');
        var num = mk('span', 'num', String(n));
        num.setAttribute('data-to', String(n));
        num.setAttribute('data-suffix', '');
        d.appendChild(num);
        d.appendChild(mk('span', 'cr-sum-l', label));
        sum.appendChild(d);
      };
      add(total, 'Credentials in total');
      counts.forEach(function (c) { if (c.n && c.t) add(c.n, c.t); });
      fe.appendChild(sum);
    }
    cr.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('.cr-toggle') : null;
      if (!t) return;
      var g = t.closest('.cr-group');
      var open = !g.classList.contains('is-open');
      g.classList.toggle('is-open', open);
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
      var n = t.getAttribute('data-n');
      t.textContent = open ? 'Hide course certificates' : 'Show ' + n + ' course certificate' + (n === '1' ? '' : 's');
    });
    car.parentNode.insertBefore(cr, car);
    var lead = sec.querySelector('.car-head .sec-head p');
    if (lead) lead.textContent = 'A Black Belt and two verified learning tracks. Every Coursera credential links to its official verification page; the Black Belt certificate is shown as issued.';
    sec.classList.add('cr-on');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { sec.classList.add('cr-seen'); io.disconnect(); }
        });
      }, { threshold: 0.1 });
      io.observe(cr);
    } else {
      sec.classList.add('cr-seen');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
