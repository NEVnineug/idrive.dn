/* iDrive Львів — interactions */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header state + mobile CTA bar ---------- */
  var header = $('#header');
  var mbar = $('#mbar');
  var hero = $('.hero');
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 20);
    if (mbar && hero) mbar.classList.toggle('is-visible', y > hero.offsetHeight * 0.6);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Cities dropdown ---------- */
  var ddBtn = $('.dropdown > button');
  var ddMenu = $('#cities-menu');
  if (ddBtn && ddMenu) {
    var setDd = function (open) {
      ddBtn.setAttribute('aria-expanded', String(open));
      ddMenu.classList.toggle('is-open', open);
    };
    ddBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setDd(ddBtn.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('click', function (e) { if (!ddMenu.contains(e.target)) setDd(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDd(false); });
  }

  /* ---------- Mobile nav ---------- */
  var mnav = $('#mnav');
  var burger = $('.header .burger');
  function setNav(open) {
    if (!mnav) return;
    if (open) {
      mnav.hidden = false;
      requestAnimationFrame(function () { mnav.classList.add('is-open'); });
      document.body.style.overflow = 'hidden';
      var first = $('.mnav__list a', mnav); if (first) first.focus({ preventScroll: true });
    } else {
      mnav.classList.remove('is-open');
      document.body.style.overflow = '';
      setTimeout(function () { if (!mnav.classList.contains('is-open')) mnav.hidden = true; }, 300);
    }
    if (burger) burger.setAttribute('aria-expanded', String(open));
  }
  if (burger) burger.addEventListener('click', function () { setNav(true); });
  $$('[data-close-nav]').forEach(function (b) { b.addEventListener('click', function () { setNav(false); if (burger) burger.focus(); }); });
  if (mnav) {
    $$('a', mnav).forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
    mnav.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setNav(false); if (burger) burger.focus(); } });
  }

  /* ---------- Lead modal ---------- */
  var modal = $('#lead-modal');
  var mTitle = $('#modal-title');
  var mText = $('#modal-text');
  var defTitle = mTitle ? mTitle.textContent : '';
  var defText = mText ? mText.textContent : '';
  var lastTrigger = null;

  function openModal(trigger) {
    if (!modal) return;
    lastTrigger = trigger || null;
    mTitle.textContent = (trigger && trigger.dataset.title) || defTitle;
    mText.textContent = (trigger && trigger.dataset.text) || defText;
    if (mnav && mnav.classList.contains('is-open')) setNav(false);
    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      // very old browsers: fall back to the contact form
      var c = $('#contacts'); if (c) c.scrollIntoView();
      return;
    }
    document.body.style.overflow = 'hidden';
    var input = $('input[name="name"]', modal);
    if (input) setTimeout(function () { input.focus(); }, 60);
    track('open_lead_form', { place: (trigger && (trigger.closest('[id]') || {}).id) || 'page' });
  }
  function closeModal() { if (modal && modal.open) modal.close(); }

  $$('[data-modal="lead"]').forEach(function (b) {
    b.addEventListener('click', function () { openModal(b); });
  });
  if (modal) {
    $$('[data-close-modal]', modal).forEach(function (b) { b.addEventListener('click', closeModal); });
    modal.addEventListener('click', function (e) {
      // click on backdrop
      if (e.target === modal) {
        var r = modal.getBoundingClientRect();
        var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!inside) closeModal();
      }
    });
    modal.addEventListener('close', function () {
      document.body.style.overflow = '';
      if (lastTrigger) lastTrigger.focus({ preventScroll: true });
    });
  }

  /* ---------- Phone mask & form validation ---------- */
  function digitsOf(v) { return (v || '').replace(/\D/g, ''); }
  function normalize(v) {
    var d = digitsOf(v);
    if (!d) return '';
    if (d.indexOf('38') === 0) d = d.slice(2);         // +38 country code (UA numbers start with 0)
    var r = d[0] === '0' ? d.slice(1) : d;             // part after the trunk "0"
    if (r.indexOf('380') === 0) r = r.slice(3);        // country code typed again after "+38 (0"
    else if (r[0] === '0') r = r.slice(1);             // "0" typed after the pre-filled "+38 (0"
    return ('0' + r).slice(0, 10);
  }
  function format(d) {
    if (!d) return '';
    var out = '+38 (' + d.slice(0, 3);
    if (d.length >= 3) out += ') ';
    out += d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    return out;
  }
  $$('input[type="tel"]').forEach(function (inp) {
    inp.addEventListener('input', function (e) {
      if (e.inputType && e.inputType.indexOf('delete') === 0) {
        // let deletions happen naturally, but keep it tidy when only prefix is left
        if (digitsOf(inp.value).length <= 2) inp.value = '';
        return;
      }
      inp.value = format(normalize(inp.value));
    });
    inp.addEventListener('focus', function () { if (!inp.value) inp.value = '+38 (0'; });
    inp.addEventListener('blur', function () {
      if (normalize(inp.value).length <= 1) inp.value = '';
      else inp.value = format(normalize(inp.value));
    });
  });

  function setInvalid(input, bad) {
    var f = input.closest('.field');
    if (f) f.classList.toggle('is-invalid', bad);
    input.setAttribute('aria-invalid', String(bad));
    var err = f && $('.field__error', f);
    if (err) {
      if (!err.id) err.id = input.id + '-err';
      if (bad) input.setAttribute('aria-describedby', err.id); else input.removeAttribute('aria-describedby');
    }
  }

  $$('form.js-lead').forEach(function (form) {
    var name = $('input[name="name"]', form);
    var phone = $('input[name="phone"]', form);
    var hp = $('input[name="website"]', form);
    var btn = $('button[type="submit"]', form);

    [name, phone].forEach(function (i) {
      i.addEventListener('input', function () {
        var f = i.closest('.field');
        if (f && f.classList.contains('is-invalid')) validate(i);
      });
    });

    function validate(i) {
      var bad = i === name ? i.value.trim().length < 2 : normalize(i.value).length !== 10;
      setInvalid(i, bad);
      return !bad;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = validate(name) & validate(phone);
      if (!ok) {
        var firstBad = $('.is-invalid input', form);
        if (firstBad) firstBad.focus();
        return;
      }
      if (hp && hp.value) return; // bot
      // send the phone in the same format the original form used: (0xx)xxx-xx-xx
      var d = normalize(phone.value);
      phone.value = '(' + d.slice(0, 3) + ')' + d.slice(3, 6) + '-' + d.slice(6, 8) + '-' + d.slice(8, 10);
      name.value = name.value.trim();
      btn.classList.add('is-loading');
      btn.setAttribute('aria-busy', 'true');
      track('generate_lead', { form: form.dataset.source || 'form' });
      // small delay lets analytics beacons go out before navigation
      setTimeout(function () { HTMLFormElement.prototype.submit.call(form); }, 150);
    });
  });

  // restore buttons when coming back via bfcache
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) $$('.btn.is-loading').forEach(function (b) { b.classList.remove('is-loading'); b.removeAttribute('aria-busy'); });
  });

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Road timeline progress ---------- */
  var road = $('#road');
  if (road) {
    var fill = $('.road__fill', road);
    var steps = $$('.step', road);
    var ticking = false;
    var updateRoad = function () {
      ticking = false;
      var r = road.getBoundingClientRect();
      var vh = window.innerHeight;
      var anchor = vh * 0.6;
      var p = (anchor - r.top) / r.height;
      p = Math.max(0, Math.min(1, p));
      fill.style.height = (p * 100).toFixed(1) + '%';
      steps.forEach(function (s) {
        var dot = s.querySelector('.step__dot').getBoundingClientRect();
        s.classList.toggle('is-active', dot.top + dot.height / 2 < anchor);
      });
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(updateRoad); } }, { passive: true });
    window.addEventListener('resize', updateRoad);
    updateRoad();
  }

  /* ---------- Gallery ---------- */
  var track_ = $('#gallery');
  if (track_) {
    var prev = $('[data-gal="prev"]');
    var next = $('[data-gal="next"]');
    var step = function () { var it = track_.firstElementChild; return it ? it.getBoundingClientRect().width + 16 : 300; };
    var sync = function () {
      prev.disabled = track_.scrollLeft < 8;
      next.disabled = track_.scrollLeft + track_.clientWidth > track_.scrollWidth - 8;
    };
    prev.addEventListener('click', function () { track_.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    next.addEventListener('click', function () { track_.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    track_.addEventListener('scroll', function () { requestAnimationFrame(sync); }, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }

  /* ---------- Analytics (deferred, same IDs as the current site) ---------- */
  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) { /* noop */ }
  }
  $$('a[href^="tel:"]').forEach(function (a) { a.addEventListener('click', function () { track('click_phone'); }); });

  function loadAnalytics() {
    if (window.__idriveAnalytics) return; window.__idriveAnalytics = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'G-KC75WR7JF9');
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=G-KC75WR7JF9'; document.head.appendChild(s);
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-NQMHW7DZ'; document.head.appendChild(g);
    // OpenAI ads pixel used on the current site
    !function(w,d,s,u){if(w.oaiq)return;var q=function(){q.q.push(arguments)};q.q=[];w.oaiq=q;var j=d.createElement(s);j.async=1;j.src=u;var f=d.getElementsByTagName(s)[0];f.parentNode.insertBefore(j,f);}(window,document,'script','https://bzrcdn.openai.com/sdk/oaiq.min.js');
    window.oaiq('init', { pixelId: 'G4Nqjx57aZJVKHPBKwLC92' });
  }
  // Only on the production domain, after the page has loaded
  if (/(^|\.)idrive\.dn\.ua$/.test(location.hostname)) {
    var start = function () { ('requestIdleCallback' in window) ? requestIdleCallback(loadAnalytics, { timeout: 3000 }) : setTimeout(loadAnalytics, 1500); };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  }
})();
