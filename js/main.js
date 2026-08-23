/* ============================================================
   COREHOLD — motion & interaction
   ------------------------------------------------------------
   Four families of motion, nothing else:
     drafting  — lines that draw (spine, chart, sheet drawings)
     printing  — text & ledger rows arriving like impressions
     stamping  — the oxide moments (deed articles)
     settling  — presses & hovers (CSS, see main.css)
   Everything plays once. Reduced motion gets the composed,
   finished page — not a broken one.
   ============================================================ */
(function () {
  'use strict';

  var doc = document.documentElement;
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia('(pointer: fine)').matches;
  var hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';

  /* ---- the ledger model: sized by the visitor ---------------- */
  var model = { annual: 72600 };
  var onModelChange = null;
  function fmtAED(n) { return 'AED ' + Math.round(n).toLocaleString('en-US'); }

  function updateCtas() {
    var msg = 'We think we’re renting about ' + fmtAED(model.annual) +
      ' a year of our own operation. Tell us what we’re missing.';
    var mail = document.querySelector('.cta-card[href^="mailto"]');
    var wa = document.querySelector('.cta-card[href*="wa.me"]');
    if (mail) mail.href = 'mailto:problem@corehold.systems?subject=' +
      encodeURIComponent('We have a problem for you') + '&body=' + encodeURIComponent(msg);
    if (wa) wa.href = 'https://wa.me/971503953988?text=' + encodeURIComponent(msg);
  }

  function initLedgerModel(animate) {
    var amts = Array.prototype.slice.call(document.querySelectorAll('.ledger .amt[data-base]'));
    var totalEl = document.getElementById('annualTotal');
    function applyFactor(f) {
      var total = 0;
      amts.forEach(function (el) {
        var v = Math.round(el.dataset.base * f / 100) * 100;
        total += v;
        el.textContent = fmtAED(v);
      });
      model.annual = total;
      totalEl.textContent = fmtAED(total);
      var rl = document.getElementById('rentLabel');
      if (rl) rl.textContent = 'RENTING — ' + fmtAED(total * 10) + ' AND CLIMBING';
      if (onModelChange) onModelChange();
      updateCtas();
      if (animate && hasGsap && !REDUCED) {
        /* the receipt re-prints: a quick press, like a platen striking */
        gsap.fromTo('.ledger', { scale: 0.99, y: 2 },
          { scale: 1, y: 0, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
      }
    }
    document.querySelectorAll('.t-size .chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.t-size .chip').forEach(function (c) { c.classList.remove('is-on'); });
        chip.classList.add('is-on');
        applyFactor(parseFloat(chip.dataset.f));
      });
    });
    updateCtas();
  }

  /* ---- the visitor's deed ------------------------------------ */
  function loadDeed() {
    try { return JSON.parse(localStorage.getItem('corehold_deed')); } catch (e) { return null; }
  }
  function mintDeedNo() {
    var stored = loadDeed();
    if (stored && stored.no) return stored.no;
    return 'CH-2026-' + (1000 + Math.floor((Date.now() / 60000) % 9000));
  }
  function storeDeed(no) {
    try { localStorage.setItem('corehold_deed', JSON.stringify({ no: no, ts: Date.now() })); } catch (e) {}
  }

  if (REDUCED || !hasGsap) {
    doc.classList.add('reduced');
    staticFallbacks();
    utilities();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---- smooth scroll (Lenis) ------------------------------- */
  var lenis = null;
  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function scrollTo(target) {
    if (lenis) { lenis.scrollTo(target, { duration: 1.4 }); }
    else { target.scrollIntoView({ behavior: 'smooth' }); }
  }

  /* anchor navigation */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var el = document.querySelector(a.getAttribute('href'));
      if (el) { e.preventDefault(); scrollTo(el); }
    });
  });

  var EASE = 'expo.out';

  /* draw-on prep: a stroked path becomes its own progress bar */
  function prepDraw(p) {
    var L = p.getTotalLength();
    gsap.set(p, { strokeDasharray: L, strokeDashoffset: L });
  }

  /* ---- header: switch palette over ink chapters ------------- */
  var head = document.getElementById('siteHead');
  var inkBand = false, inkPour = false;
  function applyInk() {
    var on = inkBand || inkPour;
    head.classList.toggle('on-ink', on);
    document.body.classList.toggle('on-ink-page', on);
  }
  document.querySelectorAll('[data-ink]').forEach(function (band) {
    ScrollTrigger.create({
      trigger: band, start: 'top 44px', end: 'bottom 44px',
      onToggle: function (st) { inkBand = st.isActive; applyInk(); }
    });
  });

  /* ---- spine: levelling staff ------------------------------- */
  var spineFill = document.getElementById('spineFill');
  var marksBox = document.getElementById('spineMarks');
  var chapters = Array.prototype.slice.call(document.querySelectorAll('[data-chapter]'))
    .filter(function (s) { return s.dataset.chapter.length === 2; });

  gsap.to(spineFill, {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.4 }
  });

  var markEls = null;
  function layoutMarks() {
    var docH = document.documentElement.scrollHeight;
    if (!markEls) {
      markEls = chapters.map(function (sec) {
        var m = document.createElement('span');
        m.className = 'mark';
        m.innerHTML = '<i>' + sec.dataset.chapter + '</i>';
        m.title = 'Chapter ' + sec.dataset.chapter;
        m.addEventListener('click', function () { scrollTo(sec); });
        marksBox.appendChild(m);
        ScrollTrigger.create({
          trigger: sec, start: 'top center', end: 'bottom center',
          onToggle: function (st) { m.classList.toggle('live', st.isActive); }
        });
        return m;
      });
    }
    chapters.forEach(function (sec, i) {
      markEls[i].style.top = Math.max(1.2, sec.offsetTop / docH * 100) + '%';
    });
  }
  ScrollTrigger.addEventListener('refresh', layoutMarks);

  /* ---- CH 00 · the darkroom opening ---------------------------
     Ink-dark screen → a line of light → the paper develops →
     the mark drafts and stamps (with a paper-shake) → the type
     sets itself, sharpening from pencil to ink. */
  var dev = document.createElement('div');
  dev.id = 'develop';
  dev.innerHTML = '<span class="dv-line"></span>';
  document.body.prepend(dev);

  var pm = gsap.utils.toArray('.hero-mark .pm');
  pm.forEach(prepDraw);
  var heroSpans = gsap.utils.toArray('.arrival h1 .line > span');

  function sharpen(el, pos, tl, dur) {
    var proxy = { w: 210, o: 28 };
    tl.to(proxy, {
      w: 400, o: 144, duration: dur || 1.1, ease: 'power2.out',
      onUpdate: function () {
        el.style.fontVariationSettings = '"opsz" ' + proxy.o.toFixed(1) + ', "wght" ' + proxy.w.toFixed(0);
      }
    }, pos);
  }

  var intro = gsap.timeline({ delay: 0.05, defaults: { ease: EASE } });
  intro
    /* develop */
    .to('#develop .dv-line', { scaleX: 1, duration: 0.5, ease: 'power2.inOut' }, 0.1)
    .to('#develop .dv-line', { opacity: 0, duration: 0.35 }, 0.62)
    .to('#develop', { opacity: 0, duration: 0.75, ease: 'power2.inOut' }, 0.55)
    .set('#develop', { display: 'none' }, 1.35)
    /* the mark drafts */
    .to(pm[0], { strokeDashoffset: 0, duration: 0.5, ease: 'power2.inOut' }, 0.75)
    .to(pm[1], { strokeDashoffset: 0, duration: 0.5, ease: 'power2.inOut' }, 0.9)
    .fromTo('.hero-mark .pm-sq',
      { scale: 1.6, opacity: 0, transformOrigin: 'center' },
      { scale: 1, opacity: 1, duration: 0.26, ease: 'power3.in' }, 1.32)
    /* the stamp lands: paper shake + grain flash */
    .fromTo('html', { '--grain': 0.4 }, { '--grain': 0.95, duration: 0.07, yoyo: true, repeat: 1 }, 1.5)
    .fromTo('.arrival', { x: 0 }, {
      x: 1.6, duration: 0.045, repeat: 3, yoyo: true,
      onComplete: function () { gsap.set('.arrival', { clearProps: 'transform' }); }
    }, 1.5)
    /* the type sets, sharpening as it lands */
    .to('.arrival .eyebrow .line > span', { y: 0, duration: 0.8 }, 1.62)
    .to(heroSpans, { y: 0, duration: 1.0, stagger: 0.14 }, 1.72)
    .to('.arrival .sub', { opacity: 1, duration: 0.9 }, 2.45)
    .to('.arrival .groundline', { scaleX: 1, duration: 1.1, ease: 'power3.inOut' }, 2.4)
    .to('.arrival .cue, .arrival .geo', { opacity: 1, duration: 0.8 }, 2.85)
    .to('#seal', { opacity: 0.9, duration: 0.8 }, 3.0)
    .to('#meter', { opacity: 0.85, duration: 0.8 }, 3.05);
  heroSpans.forEach(function (s, i) { sharpen(s, 1.72 + i * 0.14, intro, 1.15); });

  /* ---- generic reveals below the fold ----------------------- */
  document.querySelectorAll('.aftermath .line > span, .d-close .line > span').forEach(function (span) {
    gsap.to(span, {
      y: 0, duration: 1.0, ease: EASE,
      scrollTrigger: { trigger: span.parentNode, start: 'top 86%', once: true }
    });
  });
  gsap.utils.toArray('.fade').filter(function (el) {
    return !el.closest('.arrival') && !el.closest('#tenancy');
  }).forEach(function (el) {
    gsap.to(el, {
      opacity: 1, duration: 0.9, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  /* ---- CH 01 · the tenancy: pinned ledger -------------------- */
  var paidEl = document.getElementById('paidNum');
  var yearEl = document.getElementById('yearNum');
  var counter = { year: 1 };

  initLedgerModel(true);

  var rows = gsap.utils.toArray('.ledger .row');
  var lastYear = 1;
  function updateDecade() {
    var y = Math.max(1, Math.round(counter.year));
    yearEl.textContent = (y < 10 ? '0' : '') + y;
    paidEl.textContent = fmtAED(model.annual * counter.year);
    if (y !== lastYear) {          /* the year re-stamps as it flips */
      lastYear = y;
      gsap.fromTo(yearEl, { scale: 1.07 },
        { scale: 1, duration: 0.18, ease: 'power2.out', transformOrigin: 'left bottom', overwrite: 'auto' });
    }
  }
  onModelChange = updateDecade;
  /* rows print with a faint ink wobble */
  rows.forEach(function (r, i) { gsap.set(r, { rotation: i % 2 ? 0.4 : -0.35 }); });

  /* The pinned scene runs everywhere the stage fits the screen — desktop and
     nearly all phones. Only screens too short to hold it get the flowing
     fallback, so no device ever shows a scene with its bottom cut off. */
  var stageEl = document.querySelector('#tenancy .stage');
  function fits() { return stageEl.scrollHeight <= window.innerHeight + 2; }
  var stageFits = fits();
  if (!stageFits) {           /* second pass: tighten the scene, re-measure */
    stageEl.classList.add('tight');
    void stageEl.offsetHeight;
    stageFits = fits();
  }

  if (stageFits) {
    var tl1 = gsap.timeline({
      scrollTrigger: {
        trigger: '#tenancy', start: 'top top', end: '+=300%',
        pin: stageEl, scrub: 0.5, anticipatePin: 1,
        onUpdate: function (st) {
          /* the header goes bone only while the poured ink is actually on screen */
          inkPour = st.progress > 0.83 && st.progress < 1;
          applyInk();
        }
      }
    });
    tl1.to(rows, { opacity: 1, y: 0, rotation: 0, duration: 0.35, stagger: 0.28, ease: 'power2.out' }, 0)
       .to(counter, { year: 10, duration: 4.2, ease: 'none', onUpdate: updateDecade }, 2.6)
       /* a decade happens to the paper: it darkens, wears, and the renewals pile up */
       .to('.age-veil', { opacity: 1, duration: 3.6, ease: 'power1.in' }, 2.9)
       .fromTo('.rn1', { scale: 1.6, opacity: 0 },
               { scale: 1, opacity: 0.85, duration: 0.25, ease: 'power4.in', immediateRender: false }, 3.6)
       .fromTo('.rn2', { scale: 1.6, opacity: 0 },
               { scale: 1, opacity: 0.85, duration: 0.25, ease: 'power4.in', immediateRender: false }, 4.9)
       .fromTo('.rn3', { scale: 1.6, opacity: 0 },
               { scale: 1, opacity: 0.85, duration: 0.25, ease: 'power4.in', immediateRender: false }, 6.1)
       .to('.ledger', { rotation: -0.5, duration: 3.5, ease: 'none' }, 3.0)
       .to('#paidSub', { opacity: 1, duration: 0.5 }, 6.4)
       .to('.ink-pour', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power2.in' }, 7.2)
       .to({}, { duration: 0.4 }); /* sit in the dark before the words */
  } else {
    gsap.set('.ink-pour', { display: 'none' });
    gsap.to(rows, {
      opacity: 1, y: 0, rotation: 0, duration: 0.5, stagger: 0.12, ease: 'power2.out',
      scrollTrigger: { trigger: '.ledger', start: 'top 80%', once: true }
    });
    ScrollTrigger.create({
      trigger: '.decade', start: 'top 78%', once: true,
      onEnter: function () {
        gsap.timeline()
          .to(counter, { year: 10, duration: 2.6, ease: 'power1.inOut', onUpdate: updateDecade })
          .to('#paidSub', { opacity: 1, duration: 0.5 }, '-=0.3');
      }
    });
  }

  /* ---- CH 02 · the position: chart draws with scroll --------- */
  var ticksG = document.getElementById('yearTicks');
  for (var i = 0; i < 10; i++) {
    var x = 80 + i * (636 / 9);
    var t = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    t.setAttribute('x1', x); t.setAttribute('x2', x);
    t.setAttribute('y1', 364); t.setAttribute('y2', 372);
    ticksG.appendChild(t);
  }

  /* dashed rent line drawn through a mask so the dashes survive */
  var chartSvg = document.querySelector('.chart-frame svg');
  var rentPath = document.getElementById('rentPath');
  var ownPath = document.getElementById('ownPath');
  var defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  var mask = document.createElementNS('http://www.w3.org/2000/svg', 'mask');
  mask.setAttribute('id', 'rentMask');
  var reveal = rentPath.cloneNode();
  reveal.removeAttribute('id');
  reveal.removeAttribute('stroke-dasharray');
  reveal.setAttribute('stroke', '#fff');
  reveal.setAttribute('stroke-width', '6');
  mask.appendChild(reveal); defs.appendChild(mask); chartSvg.insertBefore(defs, chartSvg.firstChild);
  rentPath.setAttribute('mask', 'url(#rentMask)');

  var rentLen = reveal.getTotalLength();
  var ownLen = ownPath.getTotalLength();
  gsap.set(reveal, { strokeDasharray: rentLen, strokeDashoffset: rentLen });
  gsap.set(ownPath, { strokeDasharray: ownLen, strokeDashoffset: ownLen });
  gsap.set('#crossover, #rentLabel, #ownLabel', { opacity: 0 });

  var tl2 = gsap.timeline({
    scrollTrigger: { trigger: '.chart-frame', start: 'top 78%', end: 'top 15%', scrub: 0.5 }
  });
  tl2.to(reveal, { strokeDashoffset: 0, duration: 1, ease: 'none' }, 0)
     .to(ownPath, { strokeDashoffset: 0, duration: 1, ease: 'none' }, 0)
     .to('#crossover', { opacity: 1, duration: 0.12 }, 0.42)
     .to('#rentLabel', { opacity: 0.9, duration: 0.15 }, 0.85)
     .to('#ownLabel', { opacity: 1, duration: 0.15 }, 0.9);

  /* ---- CH 03 · the method: one drawing becomes the mark ------- */
  var shtEl = document.getElementById('shtNum');

  (function buildMetamorphosis() {
      /* pinned metamorphosis at every size — survey → plan → works → the mark */
      var blocks = gsap.utils.toArray('.ms-block');
      var annos = gsap.utils.toArray('.ms-anno');
      gsap.utils.toArray('#msSvg .msd').forEach(prepDraw);
      gsap.set('.ms-t', { opacity: 0 });
      gsap.set('#msSeed', { scale: 0, transformOrigin: 'center' });
      gsap.set('#msCol', { scaleY: 0, transformOrigin: '50% 100%' });
      gsap.set('#mkSq', { opacity: 0 });
      gsap.set('#mkRing', { opacity: 0 });
      gsap.set(blocks, { opacity: 0, y: 26 });
      gsap.set(blocks[0], { opacity: 1, y: 0 });
      gsap.set(annos, { opacity: 0 });
      gsap.set(annos[0], { opacity: 1 });

      function swap(tl, from, to, pos) {
        tl.to(blocks[from], { opacity: 0, y: -22, duration: 0.3, ease: 'power2.in' }, pos)
          .to(annos[from], { opacity: 0, duration: 0.25 }, pos)
          .to(blocks[to], { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, pos + 0.25)
          .to(annos[to], { opacity: 1, duration: 0.3 }, pos + 0.3);
      }

      var tlm = gsap.timeline({
        scrollTrigger: {
          trigger: '#method', start: 'top top', end: '+=380%',
          pin: true, scrub: 0.6, anticipatePin: 1,
          onUpdate: function (st) {
            var p = st.progress;
            var idx = p < 0.22 ? 0 : p < 0.46 ? 1 : p < 0.7 ? 2 : 3;
            shtEl.textContent = 'SHT 0' + (idx + 1);
          }
        }
      });

      /* I — the survey draws itself */
      tlm.to('#gSurvey .msd', { strokeDashoffset: 0, duration: 0.9, stagger: 0.08, ease: 'power2.inOut' }, 0)
         .set('#msQuad', { strokeDasharray: '7 7' }, 1.05)
         .to('#msC1, #msC2', { opacity: 1, duration: 0.3 }, 0.7)
         .fromTo('#msSeed', { scale: 0 }, { scale: 1, duration: 0.35, ease: 'back.out(2)', immediateRender: false }, 0.9);

      /* II — the survey recedes, the plan is drafted */
      swap(tlm, 0, 1, 1.9);
      tlm.to('#msQuad', { opacity: 0.15, duration: 0.5 }, 2.2)
         .to('#gSurvey g .msd', { opacity: 0.3, duration: 0.5 }, 2.2)
         .to('#msC1, #msC2', { opacity: 0.25, duration: 0.5 }, 2.2)
         .to('#msSeed', { opacity: 0.35, scale: 0.65, duration: 0.5 }, 2.2)
         .to('#msRect', { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, 2.35)
         .to('#msWalls', { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' }, 2.95)
         .to('#msDims .msd', { strokeDashoffset: 0, duration: 0.5, stagger: 0.1 }, 3.15)
         .to('#msDimT', { opacity: 1, duration: 0.3 }, 3.55);

      /* III — the works: hatching fills the structure */
      swap(tlm, 1, 2, 4.4);
      tlm.to('#msHatch .msd', { strokeDashoffset: 0, duration: 0.5, stagger: 0.055, ease: 'power1.inOut' }, 4.7)
         .to('#msCol', { scaleY: 1, duration: 0.5, ease: 'power3.out' }, 5.5);

      /* IV — construction fades; what stands is the mark. Stamped. */
      swap(tlm, 2, 3, 6.6);
      tlm.to(['#gSurvey', '#msWalls', '#msDims', '#msDimT', '#msHatch'], { opacity: 0.07, duration: 0.7 }, 6.9)
         .to('#msCol', { opacity: 0, duration: 0.7 }, 6.9)
         .to('#msRect', { opacity: 0.16, duration: 0.7 }, 6.9)
         .to('#mkA', { strokeDashoffset: 0, duration: 0.55, ease: 'power2.inOut' }, 7.35)
         .to('#mkB', { strokeDashoffset: 0, duration: 0.55, ease: 'power2.inOut' }, 7.55)
         .fromTo('#mkSq', { scale: 1.4, opacity: 0, transformOrigin: 'center' },
                 { scale: 1, opacity: 0.96, duration: 0.35, ease: 'power3.in', immediateRender: false }, 8.05)
         .fromTo('#mkRing', { attr: { r: 130 }, opacity: 0.45 },
                 { attr: { r: 205 }, opacity: 0, duration: 0.9, ease: 'power2.out', immediateRender: false }, 8.15)
         .to({}, { duration: 1.1 }); /* hold the finished deed */
  })();

  /* ---- CH 04 · the commissions: rotating problems ------------ */
  problemRotator(true);

  /* ---- CH 05 · the deed: four stamps -------------------------- */
  gsap.utils.toArray('.article').forEach(function (art, i) {
    var stamp = art.querySelector('.a-stamp');
    var rot = [-7, 5, -4, 8][i % 4];
    ScrollTrigger.create({
      trigger: art, start: 'top 78%', once: true,
      onEnter: function () {
        gsap.timeline()
          .set(stamp, { rotation: rot })
          .to(stamp, { opacity: 0.92, scale: 0.97, duration: 0.16, ease: 'power4.in' })
          .to(stamp, { scale: 1, duration: 0.18, ease: 'power2.out' });
      }
    });
  });

  /* ---- CH 06 · the door: the core, held ----------------------- */
  ScrollTrigger.create({
    trigger: '#ctaHold', start: 'top 74%', once: true,
    onEnter: function () { document.getElementById('ctaHold').classList.add('held'); }
  });

  /* ---- type that gets built: headlines sharpen on arrival ------ */
  gsap.utils.toArray(
    '.t-head h2, .position h2, .commissions h2, .deed h2, .door h2, .aftermath .big, .d-close .big'
  ).forEach(function (el) {
    ScrollTrigger.create({
      trigger: el, start: 'top 84%', once: true,
      onEnter: function () {
        var proxy = { w: 230, o: 34 };
        gsap.to(proxy, {
          w: 415, o: 140, duration: 1.0, ease: 'power2.out',
          onUpdate: function () {
            el.style.fontVariationSettings = '"opsz" ' + proxy.o.toFixed(1) + ', "wght" ' + proxy.w.toFixed(0);
          }
        });
      }
    });
  });

  /* velocity skew: fast scroll drags the ink, stopping snaps it crisp */
  gsap.utils.toArray('.aftermath .big, .position h2, .commissions h2, .door h2, .d-close .big')
    .forEach(function (el) { el.classList.add('skewable'); });
  var curSkew = 0, targSkew = 0;
  if (lenis) {
    lenis.on('scroll', function (e) {
      targSkew = gsap.utils.clamp(-2.2, 2.2, (e.velocity || 0) * 0.02);
    });
    gsap.ticker.add(function () {
      targSkew *= 0.9;
      curSkew += (targSkew - curSkew) * 0.12;
      if (Math.abs(curSkew) > 0.004) doc.style.setProperty('--skew', curSkew.toFixed(3) + 'deg');
      else if (curSkew !== 0) { curSkew = 0; doc.style.setProperty('--skew', '0deg'); }
    });
  }

  /* the pull quote reveals word by word under the scroll */
  (function () {
    var pull = document.querySelector('.position .pull');
    if (!pull) return;
    var words = pull.textContent.trim().split(/\s+/);
    pull.innerHTML = words.map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
    gsap.fromTo('.position .pull .w', { opacity: 0.14 }, {
      opacity: 1, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: pull, start: 'top 90%', end: 'top 42%', scrub: 0.4 }
    });
  })();

  /* ---- chapter color acts: the paper re-tints per act ---------- */
  [['#method', '#EFE6D0'], ['#commissions', '#F1EADB'], ['#door', '#F3EDE2']]
    .forEach(function (act, i, acts) {
      ScrollTrigger.create({
        trigger: act[0], start: 'top 55%',
        onEnter: function () { gsap.to('html', { '--paper': act[1], duration: 1.1, ease: 'power1.inOut' }); },
        onLeaveBack: function () {
          var prev = i > 0 ? acts[i - 1][1] : '#F1EADB';
          gsap.to('html', { '--paper': prev, duration: 1.1, ease: 'power1.inOut' });
        }
      });
    });

  /* ---- the skyline: a city drafts itself; one tower is owned --- */
  (function () {
    var sky = document.querySelector('.skyline');
    if (!sky) return;
    var paths = gsap.utils.toArray('.skyline .skd');
    paths.forEach(prepDraw);
    var tls = gsap.timeline({
      scrollTrigger: { trigger: sky, start: 'top 96%', end: 'top 34%', scrub: 0.5 }
    });
    tls.to('#skyGround', { strokeDashoffset: 0, duration: 0.5, ease: 'none' }, 0)
       .to('#skyBack .skd', { strokeDashoffset: 0, duration: 0.9, stagger: 0.08, ease: 'power1.inOut' }, 0.2)
       .to('#skyFront .skd', { strokeDashoffset: 0, duration: 1.0, stagger: 0.1, ease: 'power1.inOut' }, 0.5)
       .fromTo('#skyOwn', { opacity: 0, y: 16 },
               { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', immediateRender: false }, 2.1)
       .to('#skyCap', { opacity: 1, duration: 0.3 }, 2.5);
    /* parallax between the two rows of the city */
    gsap.fromTo('#skyBack', { y: 14 }, {
      y: -10, ease: 'none',
      scrollTrigger: { trigger: sky, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
    });
  })();

  /* ---- the seal: spins with your scroll, then takes the deed --- */
  var seal = document.getElementById('seal');
  var sealSvg = seal.querySelector('svg');
  var sealRot = 0, lastScroll = window.scrollY, sealDone = false;
  gsap.ticker.add(function () {
    if (sealDone) return;
    var y = window.scrollY;
    var dv = gsap.utils.clamp(-9, 9, (y - lastScroll) * 0.14);
    lastScroll = y;
    sealRot += 0.05 + dv;
    gsap.set(sealSvg, { rotation: sealRot });
  });

  var deedNo = mintDeedNo();
  var deedNoEl = document.getElementById('deedNo');
  var deedFootEl = document.getElementById('deedNoFoot');

  function typeInto(el, text, speed) {
    var i = 0;
    el.textContent = '';
    var iv = setInterval(function () {
      el.textContent = text.slice(0, ++i);
      if (i >= text.length) clearInterval(iv);
    }, speed || 22);
  }

  ScrollTrigger.create({
    trigger: '.d-doc', start: 'top 62%', once: true,
    onEnter: function () {
      var slot = document.getElementById('sealSlot');
      var from = sealSvg.getBoundingClientRect();
      var clone = sealSvg.cloneNode(true);
      slot.appendChild(clone);
      /* splatter specks, ready to burst */
      for (var s = 0; s < 7; s++) {
        var sp = document.createElement('span');
        sp.className = 'splat';
        slot.appendChild(sp);
      }
      var to = clone.getBoundingClientRect();
      sealDone = true;
      seal.style.display = 'none';
      var tl = gsap.timeline();
      tl.from(clone, {
        x: from.left + from.width / 2 - (to.left + to.width / 2),
        y: from.top + from.height / 2 - (to.top + to.height / 2),
        scale: from.width / to.width, rotation: sealRot % 360, opacity: 0.9,
        duration: 0.75, ease: 'power3.in'
      })
      /* the slam */
      .fromTo('html', { '--grain': 0.4 }, { '--grain': 1, duration: 0.06, yoyo: true, repeat: 1 }, 0.75)
      .fromTo('.d-doc', { x: 0 }, {
        x: 2.2, duration: 0.04, repeat: 3, yoyo: true,
        onComplete: function () { gsap.set('.d-doc', { clearProps: 'transform' }); }
      }, 0.75)
      .to(slot.querySelectorAll('.splat'), {
        x: function (i) { return Math.cos(i * 0.9) * (26 + i * 7); },
        y: function (i) { return Math.sin(i * 1.1) * (22 + i * 6); },
        opacity: 0.8, scale: function (i) { return 1 - i * 0.09; },
        duration: 0.35, ease: 'power3.out'
      }, 0.76)
      .to(slot.querySelectorAll('.splat'), { opacity: 0, duration: 0.6 }, 1.25)
      .add(function () {
        /* the deed is minted — to this visitor, at this minute */
        var t = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' });
        typeInto(deedNoEl, 'No. ' + deedNo + ' · issued to you · ' + t + ' GST');
        deedFootEl.textContent = 'Deed No. ' + deedNo + ' — yours';
        storeDeed(deedNo);
        ownMeter();
      }, 0.9);
    }
  });

  /* ---- the meter: this visit, rented — until it isn't ---------- */
  var meterEl = document.getElementById('meter');
  var meterTime = document.getElementById('meterTime');
  var meterStart = Date.now(), meterOwned = false;
  var priorDeed = loadDeed();
  function ownMeter() {
    meterOwned = true;
    meterEl.classList.add('owned');
    meterEl.textContent = 'THIS VISIT — OWNED · DEED ' + deedNo;
  }
  if (priorDeed && priorDeed.no) {
    meterOwned = true;
    meterEl.classList.add('owned');
    meterEl.textContent = 'DEED ' + priorDeed.no + ' — STILL YOURS · NOTHING RENEWED';
    deedFootEl.textContent = 'Deed No. ' + priorDeed.no + ' — yours';
  } else {
    setInterval(function () {
      if (meterOwned) return;
      var s = Math.floor((Date.now() - meterStart) / 1000);
      meterTime.textContent =
        String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }, 1000);
  }

  /* ---- the ink layer: a wet trail behind the hand --------------- */
  (function () {
    if (!FINE || window.innerWidth < 1025) return;
    var cv = document.getElementById('inkCanvas');
    var ctx = cv.getContext('2d');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var P = [], px = -1, py = -1;
    function size() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
    size();
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', function (e) {
      if (px < 0) { px = e.clientX; py = e.clientY; return; }
      var dx = e.clientX - px, dy = e.clientY - py;
      var d = Math.hypot(dx, dy);
      if (d < 7) return;
      px = e.clientX; py = e.clientY;
      P.push({ x: e.clientX, y: e.clientY, r: 2 + Math.min(d * 0.16, 7), a: 0.11 });
      if (P.length > 220) P.shift();
    }, { passive: true });
    gsap.ticker.add(function () {
      if (!P.length) { ctx.clearRect(0, 0, cv.width, cv.height); return; }
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i];
        p.r += 0.16;          /* the bleed */
        p.a *= 0.955;         /* the drying */
        if (p.a < 0.006) { P.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.fillStyle = 'rgba(96,52,28,' + p.a.toFixed(3) + ')';
        ctx.arc(p.x * dpr, p.y * dpr, p.r * dpr, 0, 6.2832);
        ctx.fill();
      }
    });
  })();

  /* ---- cursor: surveyor's reticle ------------------------------ */
  if (FINE && window.innerWidth > 1024) {
    doc.classList.add('fine-cursor');
    var ret = document.getElementById('reticle');
    var coords = document.getElementById('coords');
    var mx = -100, my = -100, cx = -100, cy = -100, lastTxt = 0, lockLabel = null;
    window.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!ret.classList.contains('alive')) ret.classList.add('alive');
    }, { passive: true });
    document.addEventListener('mouseleave', function () { ret.classList.remove('alive'); });
    gsap.ticker.add(function () {
      cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
      ret.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
      if (lockLabel) return; /* the reticle has locked on — hold the name */
      var now = performance.now();
      if (now - lastTxt > 90) {
        lastTxt = now;
        coords.textContent =
          'E ' + String(Math.round(cx)).padStart(4, '0') +
          ' · N ' + String(Math.round(cy + window.scrollY)).padStart(4, '0');
      }
    });
    document.querySelectorAll('a, button, [data-cursor], .mark').forEach(function (el) {
      el.addEventListener('pointerenter', function () {
        ret.classList.add('hot');
        var label = el.dataset.label ||
          (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 16).toUpperCase();
        if (label) { lockLabel = label; coords.textContent = '▣ ' + label; }
      });
      el.addEventListener('pointerleave', function () {
        ret.classList.remove('hot'); lockLabel = null;
      });
    });

    /* the contact cards lean toward the hand */
    document.querySelectorAll('[data-magnet]').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        gsap.to(card, {
          x: (e.clientX - (r.left + r.width / 2)) * 0.045,
          y: (e.clientY - (r.top + r.height / 2)) * 0.09,
          duration: 0.5, ease: 'power3.out'
        });
      });
      card.addEventListener('pointerleave', function () {
        gsap.to(card, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.55)' });
      });
    });
  }

  utilities();

  /* triggers were created in code order, not document order — sort so
     pinned scenes refresh first and push everything below them down */
  ScrollTrigger.sort();
  ScrollTrigger.refresh();

  /* refresh once fonts have settled so pins measure correctly */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });

  /* ============================================================
     shared bits
  ============================================================ */

  function problemRotator(auto) {
    var LINES = [
      'A retailer paying for nine tools that don’t speak to each other.',
      'A brand whose customer data lives in other people’s buildings.',
      'A team that bends its week around what its software allows.',
      'A founder who can’t see the whole business in one place.',
      'A company that automated nothing, because every quote started with a licence.'
    ];
    var idx = 0, timer = null;
    var lineEl = document.getElementById('pLine');
    var numEl = document.getElementById('pNum');
    var hintEl = document.getElementById('pHint');
    var frame = document.querySelector('.problem-frame');
    if (!lineEl) return;

    function show(n, animate) {
      idx = (n + LINES.length) % LINES.length;
      var swap = function () {
        lineEl.textContent = LINES[idx];
        numEl.textContent = 'Problem 0' + (idx + 1);
      };
      if (animate && hasGsap && !REDUCED) {
        gsap.timeline()
          .to(lineEl, { opacity: 0, y: -8, duration: 0.25, ease: 'power2.in', onComplete: swap })
          .fromTo(lineEl, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'expo.out' });
      } else { swap(); }
    }
    function next() { show(idx + 1, true); }
    function arm() { if (auto && !REDUCED) { disarm(); timer = setInterval(next, 4200); } }
    function disarm() { if (timer) { clearInterval(timer); timer = null; } }

    hintEl.addEventListener('click', function () { next(); arm(); });
    hintEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); arm(); }
    });
    frame.addEventListener('pointerenter', disarm);
    frame.addEventListener('pointerleave', arm);
    arm();
  }

  function utilities() {
    /* live clocks — Dubai + visitor */
    var dxb = document.getElementById('clockDxb');
    var loc = document.getElementById('clockLocal');
    function tick() {
      var now = new Date();
      try {
        dxb.textContent = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' });
      } catch (e) { dxb.textContent = '—'; }
      loc.textContent = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }
    tick();
    setInterval(tick, 30000);
  }

  function staticFallbacks() {
    /* reduced motion / no-gsap: composed page, manual rotator, live clocks */
    var hold = document.getElementById('ctaHold');
    if (hold) hold.classList.add('held');
    problemRotator(false);
    initLedgerModel(false);
    var dn = document.getElementById('deedNo');
    if (dn) dn.textContent = 'No. ' + mintDeedNo() + ' · issued on handover · irrevocable';
    /* chart: leave fully drawn (no offsets were set) */
  }

})();
