/**
 * Klien API & Client-Side In-Memory Caching
 * Menggunakan Content-Type text/plain agar kompatibel penuh tanpa CORS preflight ke Google Apps Script.
 */
window.OB_API = (function () {
  var _memCache = {};
  var _inflight = {};
  var STORAGE_API_KEY = 'ob_override_api_url';

  function getApiUrl() {
    try {
      var override = localStorage.getItem(STORAGE_API_KEY);
      if (override && override.indexOf('https://script.google.com/') === 0) {
        return override.trim();
      }
    } catch (e) {}
    return String((window.OB_CONFIG && window.OB_CONFIG.GAS_API_URL) || '').trim();
  }

  function setOverrideApiUrl(url) {
    try {
      var clean = String(url || '').trim();
      if (!clean) localStorage.removeItem(STORAGE_API_KEY);
      else localStorage.setItem(STORAGE_API_KEY, clean);
    } catch (e) {}
    clearCache();
  }

  function isConfigured() {
    return getApiUrl().indexOf('https://script.google.com/') === 0;
  }

  function getCached(key) {
    var entry = _memCache[key];
    if (!entry) return null;
    var ttl = (window.OB_CONFIG && window.OB_CONFIG.CACHE_TTL_MS) || 180000;
    if (Date.now() - entry.ts > ttl) {
      delete _memCache[key];
      return null;
    }
    return entry.data;
  }

  function setCached(key, data) {
    _memCache[key] = { ts: Date.now(), data: data };
  }

  function clearCache(prefix) {
    if (!prefix) {
      _memCache = {};
      return;
    }
    Object.keys(_memCache).forEach(function (k) {
      if (k.indexOf(prefix) === 0) delete _memCache[k];
    });
  }

  function call(action, payload, opts) {
    opts = opts || {};
    payload = payload || {};
    var cacheKey = opts.cacheKey || '';

    if (cacheKey && !opts.forceRefresh) {
      var hit = getCached(cacheKey);
      if (hit !== null) {
        return Promise.resolve(hit);
      }
      if (_inflight[cacheKey]) {
        return _inflight[cacheKey];
      }
    }

    var apiUrl = getApiUrl();
    if (!apiUrl) {
      var err = new Error('URL API Google Apps Script belum diatur di js/config.js.');
      err.code = 'API_NOT_CONFIGURED';
      return Promise.reject(err);
    }

    var token = payload.token || (window.OB_AUTH ? window.OB_AUTH.getToken() : '');
    var body = JSON.stringify({
      action: action,
      token: token,
      payload: payload
    });

    var reqPromise = fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: body,
      redirect: 'follow'
    })
      .then(function (res) {
        if (!res.ok) {
          throw new Error('Server mengembalikan status HTTP ' + res.status);
        }
        return res.text();
      })
      .then(function (txt) {
        var json;
        try {
          json = JSON.parse(txt);
        } catch (e) {
          throw new Error('Respons server bukan JSON valid. Pastikan Web App GAS di-deploy untuk "Anyone".');
        }
        if (!json || !json.ok) {
          var apiErr = new Error((json && json.error) || 'Permintaan gagal diproses.');
          apiErr.code = (json && json.code) || 'API_ERROR';
          if (apiErr.code === 'AUTH_REQUIRED' && window.OB_AUTH && !opts.skipAutoLogout) {
            window.OB_AUTH.clearSessionLocal();
          }
          throw apiErr;
        }
        if (cacheKey) {
          setCached(cacheKey, json.data);
        }
        return json.data;
      });

    if (cacheKey) {
      _inflight[cacheKey] = reqPromise;
      reqPromise.then(
        function () { delete _inflight[cacheKey]; },
        function () { delete _inflight[cacheKey]; }
      );
    }
    return reqPromise;
  }

  return {
    getApiUrl: getApiUrl,
    setOverrideApiUrl: setOverrideApiUrl,
    isConfigured: isConfigured,
    call: call,
    clearCache: clearCache
  };
})();
