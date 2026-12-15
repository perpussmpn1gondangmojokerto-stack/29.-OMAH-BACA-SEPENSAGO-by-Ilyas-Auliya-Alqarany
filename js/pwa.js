/**
 * Multi-Device PWA Installer & Service Worker Manager
 * Mendukung Android Chrome, Tablet, PC/Laptop (Chrome/Edge), dan iOS/iPadOS Safari.
 */
window.OB_PWA = (function () {
  var _deferredPrompt = null;
  var _onChangeCb = null;

  function isIos() {
    var ua = (navigator.userAgent || '').toLowerCase();
    var isTouchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return /iphone|ipad|ipod/.test(ua) || isTouchMac;
  }

  function isStandalone() {
    if (window.navigator.standalone === true) return true;
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    return false;
  }

  function canPromptInstall() {
    return !!_deferredPrompt;
  }

  function notify() {
    if (typeof _onChangeCb === 'function') _onChangeCb(getStatus());
  }

  function getStatus() {
    return {
      installed: isStandalone(),
      ios: isIos(),
      promptReady: !!_deferredPrompt
    };
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      return;
    }
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }

  function init(onChange) {
    _onChangeCb = onChange;
    registerServiceWorker();

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      _deferredPrompt = e;
      notify();
    });

    window.addEventListener('appinstalled', function () {
      _deferredPrompt = null;
      notify();
    });

    notify();
  }

  function triggerInstall() {
    if (_deferredPrompt) {
      _deferredPrompt.prompt();
      return _deferredPrompt.userChoice.then(function (choice) {
        _deferredPrompt = null;
        notify();
        return choice && choice.outcome === 'accepted';
      });
    }
    return Promise.resolve(false);
  }

  return {
    init: init,
    getStatus: getStatus,
    isIos: isIos,
    isStandalone: isStandalone,
    canPromptInstall: canPromptInstall,
    triggerInstall: triggerInstall
  };
})();
