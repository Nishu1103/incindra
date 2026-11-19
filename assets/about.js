/* About page: chapter videos (YouTube loads only on play), chapter bar, tabs, the depth figure and the nine-systems list. */
(function () {
  'use strict';
  var doc = document;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, hasIO = 'IntersectionObserver' in window;
  var motion = !reduce && hasIO;
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function onEnter(el, fn) {
    if (!hasIO) { fn(el); return; }
    var ob = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { ob.unobserve(e.target); fn(e.target); } }); }, { rootMargin: '0px 0px -15% 0px' });
    ob.observe(el);
  }

  /* Chapter videos: a poster until play is pressed, then the youtube-nocookie player. A placeholder ID shows "Video coming soon".
     Starting one video returns any other playing video to its poster, so two never play at once. */
  var stopPlaying = null;
  $$('.vid').forEach(function (v) {
    var id = v.getAttribute('data-yt'), title = v.getAttribute('data-title'), len = v.getAttribute('data-len');
    var ok = /^[\w-]{11}$/.test(id) && id.indexOf('YT_') !== 0;
    var poster = doc.createElement(ok ? 'button' : 'div');
    poster.className = 'vid-poster' + (ok ? '' : ' is-soon');
    if (ok) { poster.type = 'button'; poster.setAttribute('aria-label', 'Play video: ' + title + ', ' + len); }
    poster.innerHTML = '<span class="vid-n" aria-hidden="true"></span><span class="vid-meta"><b></b><span></span></span>' +
      (ok ? '<span class="vid-play" aria-hidden="true"></span>' : '<span class="pill">Video coming soon</span>');
    poster.querySelector('.vid-n').textContent = v.getAttribute('data-n');
    poster.querySelector('.vid-meta b').textContent = title;
    poster.querySelector('.vid-meta span').textContent = 'Narrated by Incindra · ' + len;
    v.appendChild(poster);
    if (!ok) return;
    var yt = doc.createElement('a');
    yt.className = 'vid-yt'; yt.href = 'https://www.youtube.com/watch?v=' + id; yt.target = '_blank'; yt.rel = 'noopener';
    yt.textContent = 'Watch on YouTube';
    v.parentNode.insertBefore(yt, v.nextSibling);
    poster.addEventListener('click', function () {
      if (stopPlaying) stopPlaying();
      stopPlaying = function () { v.replaceChildren(poster); v.classList.remove('playing'); stopPlaying = null; };
      var f = doc.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
      f.title = title + ' (video)';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
      v.replaceChildren(f); v.classList.add('playing'); f.focus();
    });
  });

  /* Chapter bar: the chapter being read is marked, and the bar fills with progress through the chapters */
  var bar = doc.querySelector('.chapters');
  if (bar) {
    var links = $$('a', bar), list = bar.querySelector('ol'), fill = bar.querySelector('.ch-progress span');
    var chapters = links.map(function (a) { return doc.getElementById(a.getAttribute('href').slice(1)); });
    var mark = function (i) {
      links.forEach(function (a, k) { if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      var a = links[i];
      // On a narrow screen the bar scrolls sideways to keep the current chapter in view.
      if (a && list.scrollWidth > list.clientWidth) {
        var x = i === 0 ? 0 : a.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft - 16;
        list.scrollTo({ left: x, behavior: reduce ? 'auto' : 'smooth' });
      }
    };
    // Chapter positions are measured once and again only when a chapter changes size, so scrolling reads no layout.
    var ticking = false, current = -1, tops = null, end = 0;
    var measure = function () {
      var y = window.scrollY;
      tops = chapters.map(function (c) { return c.getBoundingClientRect().top + y; });
      end = chapters[chapters.length - 1].getBoundingClientRect().bottom + y;
    };
    var update = function () {
      ticking = false;
      if (!tops) measure();
      var line = window.scrollY + window.innerHeight * 0.4, i = -1;
      tops.forEach(function (t, k) { if (t < line) i = k; });
      if (i !== current) { current = i; mark(i); }
      var f = (line - tops[0]) / (end - tops[0]);
      fill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, f)) + ')';
    };
    var schedule = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    var remeasure = function () { tops = null; schedule(); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', remeasure);
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(remeasure); chapters.forEach(function (c) { ro.observe(c); }); }
    update();
  }

  /* Tabs: the three layers and the four method checks. Arrow keys, Home and End move between tabs. */
  $$('[data-tabs]').forEach(function (box) {
    var tabs = $$('[role="tab"]', box), panels = tabs.map(function (t) { return doc.getElementById(t.getAttribute('aria-controls')); });
    var pick = function (i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
      });
      if (focus) tabs[i].focus();
    };
    var start = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
    pick(start < 0 ? 0 : start, false);
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { pick(k, false); });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length, to = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: n - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); pick((to + n) % n, true);
      });
    });
  });

  /* Staged lists (four questions, records to decision, chronology versus Incindra) light in order once */
  $$('[data-seq]').forEach(function (el) {
    if (!motion) el.classList.add('in'); else onEnter(el, function () { el.classList.add('in'); });
  });

  /* The net, in depth: links draw one by one, then the page nobody turned lights. Pointing at a finding lights its links. */
  var net = doc.querySelector('.net');
  if (net) {
    var svg = net.querySelector('svg'), paths = $$('.links path', svg), finds = $$('.finds > g', svg), items = $$('.finds-list li', net);
    var turned = net.querySelector('.turned');
    var settle = function () { svg.classList.add('turn'); turned.classList.add('in'); };
    if (motion) {
      paths.forEach(function (p) { var len = p.getTotalLength() + 1; p.style.strokeDasharray = len; p.style.strokeDashoffset = len; });
      svg.classList.add('prep');
      onEnter(svg, function () {
        svg.classList.add('drawn');
        paths.forEach(function (p, i) {
          p.style.transition = 'stroke-dashoffset .9s cubic-bezier(.22,1,.36,1) ' + (600 + i * 220) + 'ms';
          p.style.strokeDashoffset = 0;
        });
        setTimeout(function () { paths.forEach(function (p) { p.style.strokeDasharray = p.style.strokeDashoffset = p.style.transition = ''; }); settle(); }, 600 + paths.length * 220 + 900);
      });
    } else settle();
    var light = function (n) {
      svg.classList.toggle('focus', !!n);
      finds.forEach(function (g) { g.classList.toggle('on', g.getAttribute('data-n') === n); });
      paths.forEach(function (p) {
        var hit = p.getAttribute('data-a') === n || p.getAttribute('data-b') === n;
        p.classList.toggle('on', hit);
        if (hit) finds.forEach(function (g) { var m = g.getAttribute('data-n'); if (m === p.getAttribute('data-a') || m === p.getAttribute('data-b')) g.classList.add('on'); });
      });
      items.forEach(function (li) { li.classList.toggle('on', li.getAttribute('data-n') === n); });
    };
    var pinned = null;
    items.forEach(function (li) {
      var n = li.getAttribute('data-n'), b = li.querySelector('button');
      b.setAttribute('aria-pressed', 'false');
      li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') light(n); });
      li.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') light(pinned); });
      b.addEventListener('focus', function () { light(n); });
      b.addEventListener('blur', function () { light(pinned); });
      b.addEventListener('click', function () {
        pinned = pinned === n ? null : n;
        items.forEach(function (o) { o.querySelector('button').setAttribute('aria-pressed', String(o.getAttribute('data-n') === pinned)); });
        light(pinned || n);
      });
    });
    finds.forEach(function (g) {
      var n = g.getAttribute('data-n');
      g.addEventListener('pointerenter', function () { light(n); });
      g.addEventListener('pointerleave', function () { light(pinned); });
      g.addEventListener('click', function () { var b = net.querySelector('.finds-list li[data-n="' + n + '"] button'); if (b) b.click(); });
    });
  }

  /* One injury, nine systems: the system under the pointer shows what it covers (dragging comes from main.js) */
  var sys = doc.querySelector('.systems');
  if (sys) {
    var gsvg = sys.querySelector('svg'), cap = sys.querySelector('.sys-cap'), rows = $$('.sys-list > div', sys), gnodes = $$('.gnode', gsvg);
    var show = function (k) {
      rows.forEach(function (r) { r.classList.toggle('on', +r.getAttribute('data-i') === k); });
      var r = rows.filter(function (x) { return +x.getAttribute('data-i') === k; })[0];
      if (r) cap.textContent = r.querySelector('dt').textContent + ': ' + r.querySelector('dd').textContent;
    };
    gsvg.addEventListener('nodefocus', function (e) { show(e.detail); });
    rows.forEach(function (r) {
      var k = +r.getAttribute('data-i');
      r.addEventListener('pointerenter', function () { show(k); if (gnodes[k]) gnodes[k].classList.add('hover'); });
      r.addEventListener('pointerleave', function () { if (gnodes[k]) gnodes[k].classList.remove('hover'); });
    });
  }
})();
