/**
 * Multi-Device PWA Installer & Service Worker Manager
 * Mendukung Android Chrome, Tablet, PC/Laptop (Chrome/Edge), dan iOS/iPadOS Safari.
 */
window.OB_PWA = (function () {
  var _deferredPrompt = null;
  var _onChangeCb = null;
  var _onUpdateCb = null;
  var _swReg = null;
  var _waitingWorker = null;
  var _updateAvailable = false;
  var _updateInfo = null;
  var _reloading = false;
  var _lastCheckTs = 0;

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
      promptReady: !!_deferredPrompt,
      updateAvailable: _updateAvailable
    };
  }

  function markUpdateReady(worker, source, version, note) {
    if (worker) _waitingWorker = worker;
    var firstTrigger = !_updateAvailable;
    _updateAvailable = true;
    _updateInfo = {
      source: source || 'sw',
      version: version || '',
      note: note || ''
    };
    if (typeof _onUpdateCb === 'function' && (firstTrigger || version)) {
      _onUpdateCb(_updateInfo);
    }
    notify();
  }

  function checkRemoteConfigVersion() {
    var curVer = String((window.OB_CONFIG && window.OB_CONFIG.APP_VERSION) || '').trim();
    if (!curVer) return Promise.resolve(false);
    return fetch('./js/config.js?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) return '';
        return res.text();
      })
      .then(function (txt) {
        if (!txt) return false;
        var vm = txt.match(/APP_VERSION\s*:\s*['"]([^'"]+)['"]/);
        if (!vm || !vm[1] || vm[1].trim() === curVer) return false;
        var nm = txt.match(/APP_UPDATE_NOTE\s*:\s*['"]([^'"]+)['"]/);
        markUpdateReady(null, 'config-version', vm[1].trim(), nm && nm[1] ? nm[1].trim() : '');
        return true;
      })
      .catch(function () { return false; });
  }

  function checkForUpdates(manual) {
    var now = Date.now();
    if (!manual && now - _lastCheckTs < 180000) {
      return Promise.resolve(_updateAvailable);
    }
    _lastCheckTs = now;

    var tasks = [checkRemoteConfigVersion()];
    if (_swReg && typeof _swReg.update === 'function') {
      tasks.push(_swReg.update().then(function () {
        if (_swReg.waiting && navigator.serviceWorker.controller) {
          markUpdateReady(_swReg.waiting, 'sw-waiting');
        }
      }).catch(function () {}));
    }

    return Promise.all(tasks).then(function () {
      return _updateAvailable;
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      return;
    }

    var hadController = !!navigator.serviceWorker.controller;

    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (_reloading) {
        window.location.reload();
        return;
      }
      markUpdateReady(null, 'sw-active');
    });

    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(function (reg) {
        _swReg = reg;
        if (reg.waiting && hadController) {
          markUpdateReady(reg.waiting, 'sw-waiting');
        }
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              markUpdateReady(nw, 'sw-installed');
            }
          });
        });
        checkForUpdates(false);
      })
      .catch(function () {});

    setInterval(function () {
      checkForUpdates(false);
    }, 900000);

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') checkForUpdates(false);
    });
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

  function onUpdate(cb) {
    _onUpdateCb = cb;
    if (_updateAvailable && typeof cb === 'function') {
      cb(_updateInfo || { source: 'sw', version: '', note: '' });
    }
  }

  function applyUpdate() {
    _reloading = true;
    if (_waitingWorker && _waitingWorker.state !== 'activated') {
      try {
        _waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      } catch (e) {}
      setTimeout(function () {
        window.location.reload();
      }, 700);
      return;
    }
    window.location.reload();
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
    onUpdate: onUpdate,
    checkForUpdates: checkForUpdates,
    applyUpdate: applyUpdate,
    getStatus: getStatus,
    isIos: isIos,
    isStandalone: isStandalone,
    canPromptInstall: canPromptInstall,
    triggerInstall: triggerInstall
  };
})();
