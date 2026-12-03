/* KbizLab — 설치형 앱(PWA) 등록과 설치 안내 */
(function () {
  'use strict';

  var DISMISS_KEY = 'kbz.pwa.dismissedAt';
  var INSTALLED_KEY = 'kbz.pwa.installed';
  var DISMISS_DAYS = 3;
  var AUTO_DELAY = 1000;

  var card = document.getElementById('pwa-card');
  var store = (function () {
    try {
      var t = window.localStorage;
      t.setItem('kbz.t', '1'); t.removeItem('kbz.t');
      return t;
    } catch (e) { return null; }
  })();

  function read(key) {
    if (!store) return null;
    try { return store.getItem(key); } catch (e) { return null; }
  }
  function write(key, value) {
    if (!store) return;
    try { store.setItem(key, value); } catch (e) {}
  }

  var standaloneQuery = window.matchMedia ? window.matchMedia('(display-mode: standalone)') : null;
  function isStandalone() {
    return (standaloneQuery && standaloneQuery.matches) ||
      window.navigator.standalone === true ||
      document.referrer.indexOf('android-app://') === 0;
  }
  function isIOS() {
    var ua = window.navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  }
  function dismissedRecently() {
    var t = parseInt(read(DISMISS_KEY) || '0', 10);
    return !!t && (Date.now() - t) < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  }

  /* ---------- service worker ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
    });
  }

  if (!card) return;

  var panes = {};
  Array.prototype.forEach.call(card.querySelectorAll('[data-pwa-pane]'), function (el) {
    panes[el.getAttribute('data-pwa-pane')] = el;
  });

  var deferred = null;
  var autoShown = false;
  var hideTimer = null;

  function showPane(name) {
    if (!panes[name]) return;
    Object.keys(panes).forEach(function (k) { panes[k].hidden = (k !== name); });
    clearTimeout(hideTimer);
    card.hidden = false;
    // 레이아웃을 한 번 읽어 전환 애니메이션이 걸리게 합니다
    void card.offsetWidth;
    card.classList.add('is-open');
  }

  function hideCard() {
    card.classList.remove('is-open');
    hideTimer = setTimeout(function () { card.hidden = true; }, 260);
  }

  function dismiss() {
    if (autoShown) write(DISMISS_KEY, String(Date.now()));
    autoShown = false;
    hideCard();
  }

  function launchPrompt() {
    var evt = deferred;
    deferred = null;
    if (evt && typeof evt.prompt === 'function') {
      evt.prompt();
      var choice = evt.userChoice;
      hideCard();
      if (choice && typeof choice.then === 'function') {
        choice.then(function (result) {
          if (result && result.outcome === 'accepted') write(INSTALLED_KEY, '1');
        }).catch(function () {});
      }
      return true;
    }
    return false;
  }

  function showAuto(name) {
    if (isStandalone() || dismissedRecently() || read(INSTALLED_KEY) === '1') return;
    if (card.classList.contains('is-open')) return;
    autoShown = true;
    showPane(name);
  }

  /* ---------- 설치 버튼(푸터) ---------- */
  var openers = document.querySelectorAll('[data-install-open]');
  Array.prototype.forEach.call(openers, function (btn) {
    if (!isStandalone()) btn.hidden = false;
    btn.addEventListener('click', function () {
      autoShown = false;
      if (launchPrompt()) return;
      if (read(INSTALLED_KEY) === '1') { showPane('installed'); return; }
      showPane(isIOS() ? 'ios' : 'manual');
    });
  });

  /* ---------- 닫기 ---------- */
  Array.prototype.forEach.call(card.querySelectorAll('[data-pwa-close]'), function (btn) {
    btn.addEventListener('click', dismiss);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && card.classList.contains('is-open')) dismiss();
  });

  /* ---------- 안드로이드·PC 크롬/엣지 ---------- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    // 설치가 가능하다는 뜻이므로, 이전 설치 기록(재설치·설치 취소)을 지워 자동 안내를 다시 연다
    if (store) { try { store.removeItem(INSTALLED_KEY); } catch (err) {} }
    setTimeout(function () { showAuto('prompt'); }, AUTO_DELAY);
  });

  var direct = card.querySelector('[data-pwa-install]');
  if (direct) {
    direct.addEventListener('click', function () {
      if (launchPrompt()) return;
      showPane(isIOS() ? 'ios' : 'manual');
    });
  }

  window.addEventListener('appinstalled', function () {
    write(INSTALLED_KEY, '1');
    hideCard();
    Array.prototype.forEach.call(openers, function (btn) { btn.hidden = true; });
  });

  if (standaloneQuery) {
    var onModeChange = function () { if (isStandalone()) hideCard(); };
    if (standaloneQuery.addEventListener) standaloneQuery.addEventListener('change', onModeChange);
    else if (standaloneQuery.addListener) standaloneQuery.addListener(onModeChange);
  }

  /* ---------- iOS Safari ---------- */
  if (isIOS() && !isStandalone() && !dismissedRecently() && read(INSTALLED_KEY) !== '1') {
    setTimeout(function () { showAuto('ios'); }, AUTO_DELAY + 200);
  }
})();
