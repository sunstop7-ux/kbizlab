/* KbizLab 강민수 기업성장연구소 — interactions */
(function () {
  'use strict';
  window.__kbzReady = true;

  var header = document.querySelector('.site-header');

  /* ---------- header state ---------- */
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 24) header.classList.add('is-solid');
    else header.classList.remove('is-solid');
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- mobile nav ---------- */
  var navToggle = document.querySelector('.nav-toggle');
  var mobileMenu = document.getElementById('mobile-menu');
  function closeNav() {
    document.body.classList.remove('nav-open');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
  }
  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    mobileMenu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        closeNav();
        document.body.style.overflow = '';
      });
    });
  }

  /* ---------- scroll lock helper ---------- */
  var lockCount = 0;
  function lockScroll() {
    lockCount++;
    document.body.style.overflow = 'hidden';
  }
  function unlockScroll() {
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) document.body.style.overflow = '';
  }

  /* ---------- item modal ---------- */
  var modal = document.getElementById('item-modal');
  var modalBody = modal ? modal.querySelector('.modal__body') : null;
  var modalTitle = modal ? modal.querySelector('.modal__title') : null;
  var modalKicker = modal ? modal.querySelector('.modal__kicker') : null;
  var modalSummary = modal ? modal.querySelector('.modal__summary') : null;
  var lastFocused = null;
  var currentItem = null;

  function openItem(id, updateHash) {
    if (!modal) return;
    var data = document.getElementById('data-' + id);
    if (!data) return;
    currentItem = id;
    if (modalTitle) modalTitle.textContent = data.getAttribute('data-title') || '';
    if (modalKicker) modalKicker.textContent = data.getAttribute('data-kicker') || '';
    if (modalSummary) modalSummary.textContent = data.getAttribute('data-summary') || '';
    if (modalBody) modalBody.innerHTML = data.innerHTML;
    lastFocused = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    lockScroll();
    var closeBtn = modal.querySelector('.modal__close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
    if (modalBody) modalBody.scrollTop = 0;
    if (updateHash !== false) {
      try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// */ }
    }
  }

  function closeItem() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    unlockScroll();
    currentItem = null;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    if (lastFocused && lastFocused.focus) lastFocused.focus({ preventScroll: true });
  }

  document.querySelectorAll('[data-item]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openItem(btn.getAttribute('data-item'));
    });
  });

  if (modal) {
    modal.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', closeItem);
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeItem();
    });
    modal.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = modal.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* deep link: #item-id opens the modal */
  function openFromHash() {
    var h = (location.hash || '').replace('#', '');
    if (!h) return;
    var el = document.getElementById('data-' + h);
    if (el) openItem(h, false);
  }
  openFromHash();
  window.addEventListener('hashchange', function () {
    var h = (location.hash || '').replace('#', '');
    if (!h) { closeItem(); return; }
    if (document.getElementById('data-' + h)) openItem(h, false);
  });

  /* ---------- reviews expand ---------- */
  var moreBtn = document.querySelector('.reviews__more-btn');
  var hiddenReviews = document.querySelector('.reviews__hidden');
  if (moreBtn && hiddenReviews) {
    moreBtn.addEventListener('click', function () {
      var open = hiddenReviews.classList.toggle('is-open');
      moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      moreBtn.querySelector('.label').textContent = open ? '후기 접기' : moreBtn.getAttribute('data-closed-label');
      if (!open) {
        var list = document.getElementById('reviews');
        if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  /* ---------- gallery lightbox ---------- */
  var lb = document.getElementById('lightbox');
  var lbImg = lb ? lb.querySelector('img') : null;
  var lbCap = lb ? lb.querySelector('.lightbox__cap') : null;
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var lbIndex = 0;

  function showShot(i) {
    if (!shots.length || !lbImg) return;
    lbIndex = (i + shots.length) % shots.length;
    var s = shots[lbIndex];
    var img = s.querySelector('img');
    lbImg.src = img.getAttribute('data-full') || img.src;
    lbImg.alt = img.alt || '';
    if (lbCap) lbCap.textContent = s.getAttribute('data-caption') || img.alt || '';
  }
  function openLightbox(i) {
    if (!lb) return;
    showShot(i);
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    lockScroll();
  }
  function closeLightbox() {
    if (!lb) return;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    unlockScroll();
  }
  shots.forEach(function (s, i) {
    s.addEventListener('click', function () { openLightbox(i); });
  });
  if (lb) {
    lb.querySelectorAll('[data-lb-close]').forEach(function (el) {
      el.addEventListener('click', closeLightbox);
    });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });
    var prev = lb.querySelector('.lightbox__nav--prev');
    var next = lb.querySelector('.lightbox__nav--next');
    if (prev) prev.addEventListener('click', function (e) { e.stopPropagation(); showShot(lbIndex - 1); });
    if (next) next.addEventListener('click', function (e) { e.stopPropagation(); showShot(lbIndex + 1); });
  }

  /* ---------- family sites modal ---------- */
  var family = document.getElementById('family-modal');
  var familyLastFocused = null;

  function openFamily() {
    if (!family) return;
    familyLastFocused = document.activeElement;
    family.classList.add('is-open');
    family.setAttribute('aria-hidden', 'false');
    lockScroll();
    var fBody = family.querySelector('.family-modal__body');
    if (fBody) fBody.scrollTop = 0;
    var fClose = family.querySelector('.modal__close');
    if (fClose) fClose.focus({ preventScroll: true });
  }

  function closeFamily() {
    if (!family || !family.classList.contains('is-open')) return;
    family.classList.remove('is-open');
    family.setAttribute('aria-hidden', 'true');
    unlockScroll();
    if (familyLastFocused && familyLastFocused.focus) familyLastFocused.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target && e.target.closest ? e.target.closest('[data-family-open]') : null;
    if (!trigger) return;
    e.preventDefault();
    if (document.body.classList.contains('nav-open')) {
      closeNav();
      document.body.style.overflow = '';
    }
    openFamily();
  });

  if (family) {
    family.querySelectorAll('[data-family-close]').forEach(function (el) {
      el.addEventListener('click', closeFamily);
    });
    family.addEventListener('click', function (e) {
      if (e.target === family) closeFamily();
    });
    family.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = family.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- tool preview (shorts) modal ---------- */
  var vmodal = document.getElementById('video-modal');
  var vTitle = vmodal ? vmodal.querySelector('.vmodal__title') : null;
  var vLastFocused = null;

  function openVideo(btn) {
    if (!vmodal) return;
    var id = btn.getAttribute('data-video');
    if (!id) return;
    var name = btn.getAttribute('data-video-title') || '컨설팅툴';
    var frame = vmodal.querySelector('.vmodal__frame');
    if (!frame) return;
    vLastFocused = document.activeElement;
    if (vTitle) vTitle.textContent = name;
    if (id.indexOf('.mp4') !== -1 || id.indexOf('/') !== -1) {
      frame.innerHTML = '<video src="' + encodeURI(id) + '" controls autoplay playsinline style="width:100%;height:100%;object-fit:contain;background:#000;border:0;border-radius:18px"></video>';
    } else {
      frame.innerHTML = '<iframe id="video-frame" title="' + name + ' 1분 미리보기 영상" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&playsinline=1"></iframe>';
    }
    vmodal.classList.add('is-open');
    vmodal.setAttribute('aria-hidden', 'false');
    lockScroll();
    var vClose = vmodal.querySelector('.vmodal__close');
    if (vClose) vClose.focus({ preventScroll: true });
    var vBody = vmodal.querySelector('.vmodal__body');
    if (vBody) vBody.scrollTop = 0;
  }

  function closeVideo() {
    if (!vmodal || !vmodal.classList.contains('is-open')) return;
    vmodal.classList.remove('is-open');
    vmodal.setAttribute('aria-hidden', 'true');
    var frame = vmodal.querySelector('.vmodal__frame');
    if (frame) frame.innerHTML = ''; /* 재생 즉시 중지 */
    unlockScroll();
    if (vLastFocused && vLastFocused.focus) vLastFocused.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target && e.target.closest ? e.target.closest('[data-video]') : null;
    if (trigger) { e.preventDefault(); openVideo(trigger); return; }
    var closer = e.target && e.target.closest ? e.target.closest('[data-video-close]') : null;
    if (closer) closeVideo();
  });

  if (vmodal) {
    vmodal.addEventListener('click', function (e) {
      if (e.target === vmodal) closeVideo();
    });
    vmodal.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = vmodal.querySelectorAll('button, a[href], iframe, [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (vmodal && vmodal.classList.contains('is-open')) closeVideo();
      else if (family && family.classList.contains('is-open')) closeFamily();
      else if (lb && lb.classList.contains('is-open')) closeLightbox();
      else if (modal && modal.classList.contains('is-open')) closeItem();
      else if (document.body.classList.contains('nav-open')) { closeNav(); document.body.style.overflow = ''; }
    }
    if (lb && lb.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') showShot(lbIndex - 1);
      if (e.key === 'ArrowRight') showShot(lbIndex + 1);
    }
  });

  /* ---------- reveal on scroll ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var d = el.getAttribute('data-delay');
          if (d) el.style.transitionDelay = d + 'ms';
          el.classList.add('is-in');
          io.unobserve(el);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
