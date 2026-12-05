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

  /* ---------- 12/17 특강 팝업 (첫 화면) ---------- */
  var pop = document.getElementById('lecture-pop');
  if (pop) {
    /* 종료일은 build.py 의 LECTURE_POPUP['end'] 가 HTML(data-end)로 넘긴다 — 지나면 뜨지 않는다 */
    var LECTURE_END = Date.parse(pop.getAttribute('data-end') || '2026-12-18T00:00:00+09:00');
    var LECTURE_DELAY = 1200; /* 로드 1.2초 뒤 페이드인 */
    var LECTURE_KEY = 'kbz.lecture.hiddenOn';
    var viewer = document.getElementById('lecture-viewer');
    var todayBox = pop.querySelector('[data-lecture-today]');
    var popHideTimer = null;
    var popLastFocused = null;

    var lectureStore = (function () {
      try {
        var s = window.localStorage;
        s.setItem('kbz.t', '1'); s.removeItem('kbz.t');
        return s;
      } catch (e) { return null; }
    })();

    /* 한국 시간 기준 날짜(YYYY-MM-DD) — 저장소가 막혀 있어도 여기서 죽지 않는다 */
    function kstDay() {
      var d = new Date(Date.now() + 9 * 60 * 60 * 1000);
      var m = d.getUTCMonth() + 1;
      var day = d.getUTCDate();
      return d.getUTCFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
    }

    function hiddenToday() {
      if (!lectureStore) return false;
      try { return lectureStore.getItem(LECTURE_KEY) === kstDay(); } catch (e) { return false; }
    }

    function track(name, params) {
      if (typeof window.gtag !== 'function') return;
      try { window.gtag('event', name, params || {}); } catch (e) { }
    }

    function anotherLayerOpen() {
      return !!document.querySelector('.modal.is-open,.family-modal.is-open,.lightbox.is-open,.vmodal.is-open');
    }

    function showPop() {
      if (pop.classList.contains('is-open') || anotherLayerOpen()) return;
      if (document.body.classList.contains('nav-open')) return;
      popLastFocused = document.activeElement;
      pop.hidden = false;
      void pop.offsetWidth;
      pop.classList.add('is-open');
      pop.setAttribute('aria-hidden', 'false');
      document.body.classList.add('lecture-pop-open'); /* 설치형 앱 안내와 자리가 겹치지 않게 잠시 숨김 */
      try { pop.focus({ preventScroll: true }); } catch (e) { pop.focus(); }
      track('lecture_popup_view', {});
    }

    function closePop() {
      if (!pop.classList.contains('is-open')) return;
      var saved = todayBox && todayBox.checked;
      if (saved && lectureStore) {
        try { lectureStore.setItem(LECTURE_KEY, kstDay()); } catch (e) { }
      }
      pop.classList.remove('is-open');
      pop.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('lecture-pop-open');
      clearTimeout(popHideTimer);
      popHideTimer = setTimeout(function () { pop.hidden = true; }, 360);
      track('lecture_popup_click', { target: saved ? 'hide_today' : 'close' });
      if (popLastFocused && popLastFocused.focus && popLastFocused !== document.body) {
        popLastFocused.focus({ preventScroll: true });
      }
    }

    pop.querySelectorAll('[data-lecture-close]').forEach(function (el) {
      el.addEventListener('click', closePop);
    });

    /* 포스터 크게 보기 — 모바일에서는 세로로 스크롤된다 */
    var viewerLastFocused = null;
    var zoomBtn = viewer ? viewer.querySelector('[data-lecture-viewer-zoom]') : null;
    var vImg = viewer ? viewer.querySelector('.lecture-viewer__scroll img') : null;

    /* 화면에 맞춰 보기 ↔ 확대해서 스크롤해 보기 */
    function setZoom(on) {
      if (!viewer) return;
      viewer.classList.toggle('is-zoom', on);
      if (zoomBtn) {
        zoomBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        zoomBtn.textContent = on ? '화면에 맞추기' : '확대해서 보기';
      }
    }

    function toggleZoom() {
      setZoom(!viewer.classList.contains('is-zoom'));
    }

    function openViewer() {
      if (!viewer) return;
      viewerLastFocused = document.activeElement;
      setZoom(false);
      viewer.classList.add('is-open');
      viewer.setAttribute('aria-hidden', 'false');
      lockScroll();
      var sc = viewer.querySelector('[data-lecture-viewer-scroll]');
      if (sc) sc.scrollTop = 0;
      var c = viewer.querySelector('.lecture-viewer__close');
      if (c) c.focus({ preventScroll: true });
      track('lecture_popup_click', { target: 'poster' });
    }

    function closeViewer() {
      if (!viewer || !viewer.classList.contains('is-open')) return;
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
      unlockScroll();
      if (viewerLastFocused && viewerLastFocused.focus) viewerLastFocused.focus({ preventScroll: true });
    }

    pop.querySelectorAll('[data-lecture-poster]').forEach(function (el) {
      el.addEventListener('click', openViewer);
    });
    if (viewer) {
      viewer.querySelectorAll('[data-lecture-viewer-close]').forEach(function (el) {
        el.addEventListener('click', closeViewer);
      });
      if (zoomBtn) zoomBtn.addEventListener('click', toggleZoom);
      if (vImg) vImg.addEventListener('click', toggleZoom);
      viewer.addEventListener('click', function (e) {
        if (e.target === viewer || (e.target.hasAttribute && e.target.hasAttribute('data-lecture-viewer-scroll'))) closeViewer();
      });
    }

    pop.querySelectorAll('[data-lecture-tel]').forEach(function (el) {
      el.addEventListener('click', function () { track('lecture_popup_click', { target: 'tel' }); });
    });

    /* ESC — 위에 열린 창부터 하나씩 닫는다 */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (viewer && viewer.classList.contains('is-open')) { closeViewer(); e.preventDefault(); return; }
      if (!pop.classList.contains('is-open')) return;
      if (anotherLayerOpen()) return;
      closePop();
    });

    if (Date.now() < LECTURE_END && !hiddenToday()) {
      setTimeout(showPop, LECTURE_DELAY);
    }
  }

  /* ---------- 저서 표지 하단 띠 (홈 전용) ----------
     저서 섹션(#books)을 지나 아래로 스크롤하면 나타나고, 섹션 위로 돌아가면 사라진다.
     닫으면 sessionStorage 에만 기억한다 — 같은 탭(세션)에서는 다시 뜨지 않고 새 탭에서는 다시 뜬다. */
  var booksStrip = document.getElementById('books-strip');
  var booksSection = document.getElementById('books');
  if (booksStrip && booksSection) {
    var STRIP_KEY = 'kbz.booksStrip.dismissed';
    var stripOpen = false;
    var stripLine = 0;
    var stripTimer = null;
    var stripTick = false;

    var stripStore = (function () {
      try {
        var s = window.sessionStorage;
        s.setItem('kbz.s.t', '1'); s.removeItem('kbz.s.t');
        return s;
      } catch (e) { return null; }
    })();

    function stripDismissed() {
      if (!stripStore) return false;
      try { return stripStore.getItem(STRIP_KEY) === '1'; } catch (e) { return false; }
    }

    /* 저서 섹션 끝의 문서상 위치 — 이 선에서 200px 더 내려가면 띠가 뜬다(판단은 updateStrip) */
    function measureStripLine() {
      stripLine = booksSection.getBoundingClientRect().bottom + window.scrollY;
    }

    function syncStripSpace() {
      var h = (stripOpen && !booksStrip.hidden) ? booksStrip.offsetHeight : 0;
      document.documentElement.style.setProperty('--books-strip-h', h + 'px');
      document.body.classList.toggle('books-strip-open', h > 0);
    }

    function openStrip() {
      if (stripOpen || stripDismissed()) return;
      stripOpen = true;
      clearTimeout(stripTimer);
      booksStrip.hidden = false;
      void booksStrip.offsetHeight; /* display:none → block 을 반영한 뒤 클래스를 붙여야 전환이 보인다 */
      booksStrip.classList.add('is-open');
      syncStripSpace();
    }

    function closeStrip(remember) {
      if (!stripOpen) return;
      stripOpen = false;
      if (remember && stripStore) {
        try { stripStore.setItem(STRIP_KEY, '1'); } catch (e) { }
      }
      booksStrip.classList.remove('is-open');
      syncStripSpace();
      clearTimeout(stripTimer);
      stripTimer = setTimeout(function () {
        if (!stripOpen) booksStrip.hidden = true;
      }, 220);
    }

    function updateStrip() {
      if (stripDismissed()) return;
      var y = window.scrollY;
      /* 켜지는 선과 꺼지는 선을 다르게 두어 경계에서 깜빡이지 않게 한다.
         저서 섹션에 표지 줄이 생겨 시선이 먼저 가므로, 섹션 끝에서 200px 더 내려간 뒤에 띄운다. */
      if (!stripOpen && y > stripLine + 200) openStrip();
      else if (stripOpen && y < stripLine + 100) closeStrip(false);
    }

    function queueStripCheck() {
      if (stripTick) return;
      stripTick = true;
      requestAnimationFrame(function () { stripTick = false; updateStrip(); });
    }

    booksStrip.querySelectorAll('[data-books-strip-close]').forEach(function (btn) {
      btn.addEventListener('click', function () { closeStrip(true); });
    });
    window.addEventListener('scroll', queueStripCheck, { passive: true });
    window.addEventListener('resize', function () {
      measureStripLine();
      syncStripSpace();
      queueStripCheck();
    });
    window.addEventListener('load', function () { measureStripLine(); updateStrip(); });

    measureStripLine();
    updateStrip();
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
