/**
 * Manajemen Autentikasi Siswa & Petugas + Generator Barcode SVG Kartu Anggota
 */
window.OB_AUTH = (function () {
  var STORAGE_KEY = 'ob_session_v2';
  var _state = { token: '', user: null };

  // Tabel pola Code-39 resmi (9 elemen biner: 1=tebal, 0=tipis, urutan bar-space-bar...)
  var CODE39 = {
    '0': '000110100', '1': '100100001', '2': '001100001', '3': '101100000',
    '4': '000110001', '5': '100110000', '6': '001110000', '7': '000100101',
    '8': '100100100', '9': '001100100', 'A': '100001001', 'B': '001001001',
    'C': '101001000', 'D': '000011001', 'E': '100011000', 'F': '001011000',
    'G': '000001101', 'H': '100001100', 'I': '001001100', 'J': '000011100',
    'K': '100000011', 'L': '001000011', 'M': '101000010', 'N': '000010011',
    'O': '100010010', 'P': '001010010', 'Q': '000000111', 'R': '100000110',
    'S': '001000110', 'T': '000010110', 'U': '110000001', 'V': '011000001',
    'W': '111000000', 'X': '010010001', 'Y': '110010000', 'Z': '011010000',
    '-': '010000101', '.': '110000100', ' ': '011000100', '*': '010010100'
  };

  function loadLocal() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.token && parsed.user) {
          _state = parsed;
        }
      }
    } catch (e) {}
    return _state;
  }

  function saveLocal(token, user) {
    _state = { token: token || '', user: user || null };
    try {
      if (_state.token && _state.user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {}
  }

  function clearSessionLocal() {
    saveLocal('', null);
    if (window.OB_API) window.OB_API.clearCache('member:');
    if (window.OB_API) window.OB_API.clearCache('admin:');
  }

  function getToken() {
    return _state.token || '';
  }

  function getUser() {
    return _state.user || null;
  }

  function isLoggedIn() {
    return !!(_state.token && _state.user);
  }

  function isSiswa() {
    return isLoggedIn() && _state.user.role === 'Siswa';
  }

  function isGuru() {
    return isLoggedIn() && _state.user.role === 'Guru';
  }

  function isMember() {
    return isSiswa() || isGuru();
  }

  function isAdmin() {
    return isLoggedIn() && _state.user.role === 'Admin';
  }

  function getBarcodeRuns(codeText) {
    var clean = String(codeText || '').toUpperCase().replace(/[^0-9A-Z\-. ]/g, '');
    if (!clean) return { clean: '', bars: [], totalW: 0 };
    var full = '*' + clean + '*';
    var x = 8;
    var narrow = 2;
    var wide = 5;
    var gap = 2;
    var bars = [];
    for (var i = 0; i < full.length; i++) {
      var pattern = CODE39[full.charAt(i)] || CODE39[' '];
      for (var j = 0; j < 9; j++) {
        var w = pattern.charAt(j) === '1' ? wide : narrow;
        if (j % 2 === 0) {
          bars.push({ x: x, w: w });
        }
        x += w;
      }
      x += gap;
    }
    return { clean: clean, bars: bars, totalW: x + 6 };
  }

  function renderBarcodeSvg(codeText, compact) {
    var data = getBarcodeRuns(codeText);
    if (!data.clean) return '';
    var rects = '';
    for (var i = 0; i < data.bars.length; i++) {
      rects += '<rect x="' + data.bars[i].x + '" y="4" width="' + data.bars[i].w + '" height="42" fill="#0B2D6B"/>';
    }
    var h = compact ? 30 : 44;
    return '<svg viewBox="0 0 ' + data.totalW + ' 50" width="100%" height="' + h + '" role="img" aria-label="Barcode ' + data.clean + '" style="max-width:240px;background:#fff;border-radius:6px;padding:2px">' + rects + '</svg>';
  }

  function renderQrSvg(codeText, sizePx) {
    if (!window.OB_QR || !codeText) return '';
    try {
      return window.OB_QR.toSvg(String(codeText), sizePx || 78);
    } catch (e) {
      return '';
    }
  }

  loadLocal();

  return {
    loadLocal: loadLocal,
    saveLocal: saveLocal,
    clearSessionLocal: clearSessionLocal,
    getToken: getToken,
    getUser: getUser,
    isLoggedIn: isLoggedIn,
    isSiswa: isSiswa,
    isGuru: isGuru,
    isMember: isMember,
    isAdmin: isAdmin,
    getBarcodeRuns: getBarcodeRuns,
    renderBarcodeSvg: renderBarcodeSvg,
    renderQrSvg: renderQrSvg
  };
})();
