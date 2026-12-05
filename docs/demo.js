/* Interactive mini-browser demo for the portfolio project cards.
   A simplified, scripted replica of each storefront (menu labels and brand names are the real ones).
   It is NOT the live site: Shopify stores refuse to be embedded in iframes. */
(function () {
  "use strict";

  var SITES = {
    mua: {
      name: "MUA Supply", url: "https://muasupply.com", host: "muasupply.com", logo: "MUA",
      ann: "Free shipping $250+ on U.S. orders",
      theme: { hd: "#0b0b0b", ann: "#000", hdtx: "#fff", logo: "linear-gradient(135deg,#fb7185,#c026d3)", bd: "#2b2b2b", inp: "#1b1b1b", acc: "#e11d48", nav: "#111", navtx: "#fff" },
      nav: [
        { t: "Home", go: "home" }, { t: "Categories", menu: "cats" }, { t: "Shop by brands", menu: "brands" },
        { t: "Black Friday Deals 🔥", go: "page" }, { t: "Nail Tech items", go: "page" },
        { t: "Season Color - Cat Eye 🔥", go: "page" }, { t: "Bestsellers", go: "page" },
        { t: "Policy", menu: "policy" }, { t: "Tutorials", go: "page" }, { t: "Contact us", go: "page" }, { t: "About Us", go: "page" }
      ],
      cats: [["3in1 Combo (Lacquer + Gel + Powder)"], ["Duo (Lacquer + Gel)", 1], ["2in1 Combo (Gel + Powder)"], ["Powder (Dip + Acrylic)"],
        ["Supersize Power (Dip + Acrylic)"], ["Gel Polish", 1], ["Gel Cream"], ["Regular Polish (Lacquer)"], ["Gel-X"], ["Builder Gel / Poly Gel", 1],
        ["Base/Top coat - Dip/Liquid"], ["Cat Eye", 1], ["LED Lights", 1], ["Nails Art"], ["Pedi Steps"], ["Mani / Pedi"], ["Lotion - Candle - Oil", 1],
        ["Eyelash"], ["Waxing"], ["Tool & Accessories", 1]],
      brands: ["3S", "4EVER", "Adore Professional", "*Aora", "Apollo", "*Billionaire", "Buff Bloom", "Chaun Legend", "Chisel", "Clara", "Cre8tion", "Clean & Easy",
        "Demer", "Diamond", "*DND", "GiGi", "*HANG", "*Honey Nail Secret", "Hot Spring", "IBD", "*iGel Beauty", "INFA-LAB", "Jkiocean", "Kiss", "KDS", "KUPA",
        "*L'FEM", "*Lux Gel USA", "Mademoiselle", "*Mahni", "MD", "*Medicool", "*Mythic", "*NailNgon", "NuRevolution", "OPI", "Phoenix Nails System", "PLA",
        "Posh", "PND", "PYRAMID", "Tippi", "VOESH NEW YORK", "WaveGel", "ZENZ"],
      policy: ["Privacy Policy|How we collect and protect your data", "Return Policy|Returns, refunds and exchanges", "Shipping Policy|Free U.S. shipping on orders over $250"],
      deals: ["Deal of the week", "Deal of the week", "Deal of the week"]
    },
    nso: {
      name: "Nail Supply Online", url: "https://nailsupplyonline.com", host: "nailsupplyonline.com", logo: "NSO",
      ann: "Free U.S. shipping on $250+ · For nail pros",
      theme: { hd: "#fff", ann: "#374151", hdtx: "#111", logo: "linear-gradient(135deg,#111827,#e11d5a)", bd: "#e5e7eb", inp: "#fff", acc: "#e11d5a", nav: "#fff", navtx: "#111827" },
      nav: [
        { t: "Home", go: "home" }, { t: "Wholesale", go: "page" }, { t: "New Arrivals", go: "page" }, { t: "Best Sellers", go: "page" },
        { t: "Shop by Category", menu: "cats" }, { t: "Shop by Brand", menu: "brands" }, { t: "Bundles & Sets", go: "page" }, { t: "On Sale", go: "page" },
        { t: "⚡ Flash Sale", go: "page", cls: "flash" }, { t: "Tutorials", go: "page" }
      ],
      cats: [["Powder"], ["Duo"], ["3in1 Combo"], ["Gel Polish"], ["Cat Eye"], ["Base/Top coat"]],
      brands: ["2Guys", "3S", "4EVER", "7 Star", "ANC", "Aora", "Apollo", "Apres", "Ardell", "Bare Soak", "Billionaire", "Chaun Legend", "Chisel", "Cloud", "CND",
        "Cosmo", "Cre8tion", "Cuccio", "Demer", "DND", "Entity", "Gelish", "Gelixir", "GiGi", "Glam and Glits", "Hami", "HANG", "Honey Nail Secret", "Hot Spring",
        "Hyba Beauty", "IBD", "iGel Beauty", "Jkiocean", "Kiara Sky", "KUPA", "L'FEM", "Lux Gel USA", "Mademoiselle", "Mahni", "MD", "Mythic", "NuRevolution",
        "OPI", "Orly", "PLA", "PND", "Posh", "Pyramid", "SNS", "Tammy Taylor", "T-SPA", "VOESH", "WaveGel", "Young Nails"],
      policy: []
    }
  };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function clean(b) { return b.replace(/^\*/, ""); }
  function icon() { return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'; }

  function Demo(host, key) {
    this.host = host; this.s = SITES[key]; this.key = key; this.W = 0;
    this.view = { type: "home" }; this.open = null; this.onFirst = null; this.touched = false;
    this.build();
  }

  Demo.prototype.build = function () {
    var s = this.s, t = s.theme, self = this;
    this.host.innerHTML = "";
    var fit = document.createElement("div"); fit.className = "mv-fit";
    var vp = document.createElement("div"); vp.className = "mv-vp";
    vp.setAttribute("tabindex", "-1");
    var st = vp.style;
    st.setProperty("--mv-hd", t.hd); st.setProperty("--mv-ann", t.ann); st.setProperty("--mv-hdtx", t.hdtx); st.setProperty("--mv-logo", t.logo);
    st.setProperty("--mv-bd", t.bd); st.setProperty("--mv-in", t.inp); st.setProperty("--mv-acc", t.acc); st.setProperty("--mv-nav", t.nav); st.setProperty("--mv-navtx", t.navtx);
    var navHtml = s.nav.map(function (n, i) {
      return '<button type="button" data-n="' + i + '"' + (n.menu ? ' aria-expanded="false" aria-haspopup="true"' : "") + (n.cls ? ' class="' + n.cls + '"' : "") + ">" + esc(n.t) + (n.menu ? '<span class="cr" aria-hidden="true">▾</span>' : "") + "</button>";
    }).join("");
    vp.innerHTML =
      '<div class="mv-top"><div class="mv-ann">' + esc(s.ann) + "</div>" +
      '<div class="mv-hd"><span class="mv-logo" data-act="home" role="link" tabindex="0" aria-label="' + esc(s.name) + ' home">' + s.logo + "</span>" +
      '<form class="mv-search" role="search"><input type="search" placeholder="Search brands, colors or shades (e.g. DND 101)" aria-label="Search the demo store" autocomplete="off"><button class="go" type="submit" aria-label="Search">' + icon() + '</button><div class="mv-sug" hidden></div></form>' +
      '<div class="mv-act"><button type="button" class="mv-pill ghost">Login</button><button type="button" class="mv-pill">Sign Up</button></div></div>' +
      '<div class="mv-navwrap" style="position:relative"><nav class="mv-nav" aria-label="Demo menu">' + navHtml + '</nav><div class="mv-panel" hidden></div></div></div>' +
      '<div class="mv-main"></div>';
    fit.appendChild(vp); this.host.appendChild(fit);
    this.fit = fit; this.vp = vp;
    this.panel = vp.querySelector(".mv-panel"); this.main = vp.querySelector(".mv-main");
    this.input = vp.querySelector("input"); this.sug = vp.querySelector(".mv-sug");
    this.renderMain();

    vp.addEventListener("click", function (e) { self.onClick(e); });
    vp.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { self.closeMenu(); self.sug.hidden = true; }
      if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute && e.target.getAttribute("role") === "link") { e.preventDefault(); self.go({ type: "home" }); }
    });
    // hover opens menus on devices with a real pointer
    var nav = vp.querySelector(".mv-nav"), wrap = vp.querySelector(".mv-navwrap");
    var fine = this.fine = window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)");
    nav.addEventListener("mouseover", function (e) {
      if (!fine || !fine.matches) return;
      var b = e.target.closest("button[data-n]"); if (!b) return;
      var n = s.nav[+b.dataset.n]; if (n.menu) self.openMenu(n.menu, b); else if (self.open) self.closeMenu();
    });
    wrap.addEventListener("mouseleave", function () { if (fine && fine.matches) self.closeMenu(); });
    this.input.addEventListener("input", function () { self.suggest(); self.touch(); });
    this.input.addEventListener("focus", function () { self.suggest(); });
    vp.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault(); self.sug.hidden = true; self.go({ type: "search", q: self.input.value.trim() });
    });
    vp.addEventListener("pointerdown", function () { self.touch(); }, { passive: true });
    vp.addEventListener("scroll", function () { self.touch(); }, { passive: true });

    if (window.ResizeObserver) { this.ro = new ResizeObserver(function () { self.layout(); }); this.ro.observe(this.host); }
    this.layout();
  };

  Demo.prototype.touch = function () { if (!this.touched) { this.touched = true; if (this.onFirst) this.onFirst(); } };

  Demo.prototype.layout = function () {
    var cw = this.host.clientWidth, ch = this.host.clientHeight;
    if (!cw || !ch) return;
    var W = cw >= 1000 ? 1100 : cw >= 460 ? 820 : 420;
    var sc = cw / W;
    this.vp.style.width = W + "px"; this.vp.style.height = (ch / sc) + "px";
    this.vp.style.transform = "scale(" + sc + ")";
    this.vp.classList.toggle("mv-m", W < 600);
    this.vp.querySelector(".mv-tiles") && this.vp.querySelectorAll(".mv-tiles").forEach(function (el) { el.style.setProperty("--mv-cols", W < 600 ? 3 : W < 1000 ? 5 : 6); });
    this.W = W;
  };

  Demo.prototype.destroy = function () { if (this.ro) this.ro.disconnect(); this.host.innerHTML = ""; };

  Demo.prototype.closeMenu = function () {
    this.open = null; this.panel.hidden = true;
    this.vp.querySelectorAll("button[aria-expanded]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  };

  Demo.prototype.openMenu = function (menu, btn) {
    var s = this.s, h = "", cols = this.W < 600 ? 3 : this.W < 1000 ? 5 : 6;
    if (this.open === menu && !btn.dataset.force) { /* already open */ }
    if (menu === "brands") {
      h = '<div class="mv-ph"><span>Shop by brand</span><button type="button" data-act="allbrands">View all brands →</button></div><div class="mv-pbody"><div class="mv-tiles" style="--mv-cols:' + cols + '">' +
        s.brands.map(function (b, i) { return '<button type="button" class="mv-tile" data-brand="' + i + '">' + (b[0] === "*" ? "<i>★</i>" : "") + esc(clean(b)) + "</button>"; }).join("") + "</div>" +
        (s.deals ? '<aside class="mv-side"><div class="mv-ph"><span>Deals of the week 🔥</span></div>' + s.deals.map(function (d, i) { return '<button type="button" class="mv-deal" data-act="page"><span class="mv-th"></span><span><b>DEAL ' + (i + 1) + "</b>" + esc(d) + "</span></button>"; }).join("") + "</aside>" : "") + "</div>";
    } else if (menu === "cats") {
      h = '<div class="mv-ph"><span>Categories</span><button type="button" data-act="allcats">View all categories →</button></div><div class="mv-list">' +
        s.cats.map(function (c, i) { return '<button type="button" data-cat="' + i + '">' + esc(c[0]) + (c[1] ? '<span class="mv-hot">HOT</span>' : "") + "</button>"; }).join("") + "</div>";
    } else if (menu === "policy") {
      h = '<div class="mv-ph"><span>Store policies</span></div><div class="mv-list">' + s.policy.map(function (p) {
        var a = p.split("|"); return '<button type="button" data-act="page"><b>' + esc(a[0]) + '</b><br><small style="color:#6b7280">' + esc(a[1]) + "</small></button>"; }).join("") + "</div>";
    } else {
      h = '<div class="mv-note">Nothing more in this menu in the demo.</div>';
    }
    this.panel.innerHTML = h; this.panel.hidden = false; this.open = menu;
    this.vp.querySelectorAll("button[aria-expanded]").forEach(function (b) { b.setAttribute("aria-expanded", b === btn ? "true" : "false"); });
  };

  Demo.prototype.suggest = function () {
    var q = this.input.value.trim().toLowerCase(), s = this.s;
    if (!q) { this.sug.hidden = true; return; }
    var out = [];
    s.brands.forEach(function (b, i) { if (clean(b).toLowerCase().indexOf(q) > -1) out.push(["brand", i, clean(b), "Brand"]); });
    s.cats.forEach(function (c, i) { if (c[0].toLowerCase().indexOf(q) > -1) out.push(["cat", i, c[0], "Category"]); });
    out = out.slice(0, 6);
    this.sug.innerHTML = out.length ? out.map(function (o) { return '<button type="button" data-' + o[0] + '="' + o[1] + '">' + esc(o[2]) + "<small>" + o[3] + "</small></button>"; }).join("") :
      '<button type="button" disabled>No match in this demo</button>';
    this.sug.hidden = false;
  };

  Demo.prototype.go = function (view) {
    this.view = view; this.closeMenu(); this.sug.hidden = true; this.renderMain(); this.vp.scrollTop = 0;
  };

  Demo.prototype.onClick = function (e) {
    var t = e.target, s = this.s, self = this;
    var nb = t.closest("button[data-n]");
    if (nb) {
      var n = s.nav[+nb.dataset.n];
      if (n.menu) { if (this.open === n.menu) { if (!(this.fine && this.fine.matches)) this.closeMenu(); } else this.openMenu(n.menu, nb); }
      else if (n.go === "home") this.go({ type: "home" });
      else this.go({ type: "page", title: n.t.replace(/[🔥⚡]/g, "").replace(/🏆/g, "").trim() });
      return;
    }
    var b = t.closest("[data-brand]"); if (b) { this.go({ type: "brand", i: +b.dataset.brand }); return; }
    var c = t.closest("[data-cat]"); if (c) { this.go({ type: "cat", i: +c.dataset.cat }); return; }
    var a = t.closest("[data-act]");
    if (a) {
      var act = a.dataset.act;
      if (act === "home") this.go({ type: "home" });
      else if (act === "allbrands") this.go({ type: "all", what: "brands" });
      else if (act === "allcats") this.go({ type: "all", what: "cats" });
      else if (act === "page") this.go({ type: "page", title: "Collection" });
      return;
    }
    if (!t.closest(".mv-panel") && !t.closest(".mv-nav")) { this.closeMenu(); }
    if (!t.closest(".mv-search")) this.sug.hidden = true;
    void self;
  };

  Demo.prototype.skel = function () { return '<div class="mv-skel" aria-hidden="true">' + "<div><b></b><u></u><u></u></div>".repeat(4) + "</div>"; };
  Demo.prototype.crumb = function (arr) {
    return '<div class="mv-crumb"><button type="button" data-act="home">Home</button> / ' + arr.join(" / ") + "</div>";
  };
  Demo.prototype.brandCircles = function (limit) {
    var s = this.s;
    return '<div class="mv-circ">' + s.brands.slice(0, limit).map(function (b, i) {
      var n = clean(b); return '<button type="button" data-brand="' + i + '"><span>' + esc(n.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase()) + "</span>" + esc(n) + "</button>";
    }).join("") + "</div>";
  };
  Demo.prototype.catChips = function () {
    return '<div class="mv-chips">' + this.s.cats.map(function (c, i) { return '<button type="button" class="mv-chip" data-cat="' + i + '">' + esc(c[0]) + "</button>"; }).join("") + "</div>";
  };
  Demo.prototype.brandChips = function (n) {
    return '<div class="mv-chips">' + this.s.brands.slice(0, n).map(function (b, i) { return '<button type="button" class="mv-chip" data-brand="' + i + '">' + esc(clean(b)) + "</button>"; }).join("") + "</div>";
  };

  Demo.prototype.renderMain = function () {
    var v = this.view, s = this.s, h = "", self = this;
    var tail = '<p class="mv-note" style="margin-top:16px">Simplified demo — the real product grid, filters and checkout are on the <a href="' + s.url + '" target="_blank" rel="noopener" style="color:var(--mv-acc);font-weight:700">live store ↗</a></p>';
    if (v.type === "home") {
      if (this.key === "nso") {
        h += '<div class="mv-hero"><div><span class="mv-k">FOR LICENSED NAIL PROFESSIONALS</span><div class="mv-t">Pro nail supplies,<em>delivered fast.</em></div>' +
          "<p>DND, OPI, Pyramid, WaveGel, Cre8tion and 100+ salon brands. Gel polish, dips, dip powder and builder gel at pro prices.</p>" +
          '<div class="mv-row"><button type="button" class="mv-pill" data-act="page">Shop new arrivals</button><button type="button" class="mv-pill ghost" data-act="allbrands" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.4)">Shop by brand</button></div>' +
          '<div class="mv-facts"><span>100+ pro brands</span><span>Ships from Houston, TX</span><span>Secure checkout</span></div></div><div class="mv-art" aria-hidden="true"><span>💅</span></div></div>';
      }
      h += '<div class="mv-sec">Shop by brand</div>' + this.brandCircles(this.W && this.W < 600 ? 12 : 18) +
        '<div class="mv-sec">Shop by category</div>' + this.catChips() + tail;
    } else if (v.type === "brand") {
      var bn = clean(s.brands[v.i]);
      h = this.crumb(["Brands", esc(bn)]) + '<div class="mv-title">' + esc(bn) + '</div><div class="mv-note">Browse ' + esc(bn) + " by category</div>" + this.catChips() + '<div class="mv-sec">Products</div>' + this.skel() + tail;
    } else if (v.type === "cat") {
      var cn = s.cats[v.i][0];
      h = this.crumb(["Categories", esc(cn)]) + '<div class="mv-title">' + esc(cn) + '</div><div class="mv-note">Filter by brand</div>' + this.brandChips(16) + '<div class="mv-sec">Products</div>' + this.skel() + tail;
    } else if (v.type === "all") {
      h = this.crumb([v.what === "brands" ? "All brands" : "All categories"]) + '<div class="mv-title">' + (v.what === "brands" ? "All brands" : "All categories") + "</div>" +
        (v.what === "brands" ? this.brandCircles(999) : this.catChips()) + tail;
    } else if (v.type === "search") {
      var q = (v.q || "").toLowerCase(), r = [];
      if (q) {
        s.brands.forEach(function (b, i) { if (clean(b).toLowerCase().indexOf(q) > -1) r.push('<button type="button" class="mv-chip" data-brand="' + i + '">' + esc(clean(b)) + " · brand</button>"); });
        s.cats.forEach(function (c, i) { if (c[0].toLowerCase().indexOf(q) > -1) r.push('<button type="button" class="mv-chip" data-cat="' + i + '">' + esc(c[0]) + " · category</button>"); });
      }
      h = this.crumb(["Search"]) + '<div class="mv-title">Results for “' + esc(v.q || "") + "”</div>" +
        (r.length ? '<div class="mv-chips" style="margin-top:12px">' + r.join("") + "</div>" : '<div class="mv-note">No brand or category matches in this demo. The live store searches every product and shade.</div>') + tail;
    } else {
      h = this.crumb([esc(v.title || "Collection")]) + '<div class="mv-title">' + esc(v.title || "Collection") + "</div>" + this.skel() + tail;
    }
    this.main.innerHTML = h;
    void self;
  };

  /* ---------- page wiring ---------- */
  var dlg = null, lastFocus = null, modalDemo = null;

  function ensureDialog() {
    if (dlg) return dlg;
    dlg = document.createElement("dialog"); dlg.className = "mv-dlg"; dlg.setAttribute("aria-label", "Interactive store preview");
    dlg.innerHTML = '<div class="mv-box"><div class="mv-bar"><span class="u"></span><a target="_blank" rel="noopener">Open live site ↗</a><button type="button" aria-label="Close preview">✕</button></div><div class="mv-body"></div><div class="mv-foot">Simplified demo of the storefront (stores block embedding). Click the menus, brands and search.</div></div>';
    document.body.appendChild(dlg);
    dlg.querySelector("button").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () {
      document.documentElement.style.overflow = "";
      if (modalDemo) { modalDemo.destroy(); modalDemo = null; }
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    });
    return dlg;
  }

  function openModal(key, from) {
    var d = ensureDialog(), s = SITES[key];
    lastFocus = from;
    d.querySelector(".u").textContent = s.host;
    var a = d.querySelector("a"); a.href = s.url;
    var body = d.querySelector(".mv-body");
    document.documentElement.style.overflow = "hidden";
    d.showModal();
    var host = document.createElement("div"); host.style.cssText = "position:absolute;inset:0"; body.innerHTML = ""; body.appendChild(host);
    modalDemo = new Demo(host, key);
  }

  function init() {
    document.querySelectorAll(".page.live[data-demo]").forEach(function (host) {
      var key = host.dataset.demo; if (!SITES[key]) return;
      var inner = document.createElement("div"); inner.style.cssText = "position:absolute;inset:0";
      host.innerHTML = ""; host.appendChild(inner);
      var demo = new Demo(inner, key);
      var ui = document.createElement("div"); ui.className = "mv-ui";
      ui.innerHTML = '<span class="mv-hint">Interactive demo · try it</span><button type="button" class="mv-exp" aria-label="Expand ' + esc(SITES[key].name) + ' preview to full size">Expand ⤢</button>';
      host.appendChild(ui);
      var hint = ui.querySelector(".mv-hint");
      demo.onFirst = function () { hint.classList.add("off"); };
      ui.querySelector(".mv-exp").addEventListener("click", function (e) { openModal(key, e.currentTarget); });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
