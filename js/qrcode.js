/**
 * Generator QR Code Offline Murni JS (ISO/IEC 18004 — Mode Byte, ECC Level M, Versi 1-6)
 * Mendukung hingga 106 byte teks (cukup untuk semua format NIS & ID anggota) tanpa dependensi eksternal.
 */
window.OB_QR = (function () {
  var SPECS = [
    { v: 1, size: 21, blocks: [16], ecc: 10, align: [], rem: 0 },
    { v: 2, size: 25, blocks: [28], ecc: 16, align: [6, 18], rem: 7 },
    { v: 3, size: 29, blocks: [44], ecc: 26, align: [6, 22], rem: 7 },
    { v: 4, size: 33, blocks: [32, 32], ecc: 18, align: [6, 26], rem: 7 },
    { v: 5, size: 37, blocks: [43, 43], ecc: 24, align: [6, 30], rem: 7 },
    { v: 6, size: 41, blocks: [27, 27, 27, 27], ecc: 16, align: [6, 34], rem: 7 }
  ];

  // Tabel GF(256) dengan polinomial primitif 0x11D
  var EXP = new Array(512);
  var LOG = new Array(256);
  (function initGf() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x;
      EXP[i + 255] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    LOG[0] = 0;
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1);
      for (var k = 0; k < next.length; k++) next[k] = 0;
      var root = EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEcc(data, eccLen) {
    var gen = rsGeneratorPoly(eccLen);
    var res = new Array(eccLen);
    for (var i = 0; i < eccLen; i++) res[i] = 0;
    for (var d = 0; d < data.length; d++) {
      var factor = data[d] ^ res[0];
      res.shift();
      res.push(0);
      if (factor !== 0) {
        for (var j = 0; j < eccLen; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  function encodeUtf8Bytes(str) {
    var utf8 = unescape(encodeURIComponent(String(str || '')));
    var bytes = [];
    for (var i = 0; i < utf8.length; i++) {
      bytes.push(utf8.charCodeAt(i) & 0xFF);
    }
    return bytes;
  }

  function pickSpec(byteLen) {
    for (var i = 0; i < SPECS.length; i++) {
      var sp = SPECS[i];
      var totalData = 0;
      for (var b = 0; b < sp.blocks.length; b++) totalData += sp.blocks[b];
      var capBytes = Math.floor((totalData * 8 - 12) / 8);
      if (byteLen <= capBytes) return sp;
    }
    throw new Error('Teks QR Code terlalu panjang (maks 106 byte).');
  }

  function buildCodewords(bytes, spec) {
    var totalData = 0;
    for (var i = 0; i < spec.blocks.length; i++) totalData += spec.blocks[i];

    var bits = [];
    function pushBits(val, len) {
      for (var k = len - 1; k >= 0; k--) bits.push((val >> k) & 1);
    }

    // Mode Byte (0100) + panjang 8-bit
    pushBits(4, 4);
    pushBits(bytes.length, 8);
    for (var b = 0; b < bytes.length; b++) pushBits(bytes[b], 8);

    var maxBits = totalData * 8;
    var term = Math.min(4, maxBits - bits.length);
    pushBits(0, term);
    while (bits.length % 8 !== 0) bits.push(0);

    var dataCW = [];
    for (var p = 0; p < bits.length; p += 8) {
      var cw = 0;
      for (var bit = 0; bit < 8; bit++) cw = (cw << 1) | bits[p + bit];
      dataCW.push(cw);
    }

    var pad = [0xEC, 0x11];
    var pi = 0;
    while (dataCW.length < totalData) {
      dataCW.push(pad[pi % 2]);
      pi++;
    }

    var dataBlocks = [];
    var eccBlocks = [];
    var offset = 0;
    for (var blk = 0; blk < spec.blocks.length; blk++) {
      var len = spec.blocks[blk];
      var slice = dataCW.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      eccBlocks.push(rsComputeEcc(slice, spec.ecc));
    }

    var outCW = [];
    var maxDataLen = 0;
    for (var x = 0; x < dataBlocks.length; x++) {
      if (dataBlocks[x].length > maxDataLen) maxDataLen = dataBlocks[x].length;
    }
    for (var c1 = 0; c1 < maxDataLen; c1++) {
      for (var dIdx = 0; dIdx < dataBlocks.length; dIdx++) {
        if (c1 < dataBlocks[dIdx].length) outCW.push(dataBlocks[dIdx][c1]);
      }
    }
    for (var c2 = 0; c2 < spec.ecc; c2++) {
      for (var eIdx = 0; eIdx < eccBlocks.length; eIdx++) {
        outCW.push(eccBlocks[eIdx][c2]);
      }
    }
    return outCW;
  }

  function createEmptyMatrix(size) {
    var m = new Array(size);
    var isFunc = new Array(size);
    for (var r = 0; r < size; r++) {
      m[r] = new Array(size);
      isFunc[r] = new Array(size);
      for (var c = 0; c < size; c++) {
        m[r][c] = 0;
        isFunc[r][c] = false;
      }
    }
    return { m: m, isFunc: isFunc, size: size };
  }

  function setFunc(grid, r, c, val) {
    grid.m[r][c] = val ? 1 : 0;
    grid.isFunc[r][c] = true;
  }

  function drawFinder(grid, top, left) {
    for (var dr = -1; dr <= 7; dr++) {
      for (var dc = -1; dc <= 7; dc++) {
        var r = top + dr;
        var c = left + dc;
        if (r < 0 || r >= grid.size || c < 0 || c >= grid.size) continue;
        var dark = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(grid, r, c, dark);
      }
    }
  }

  function drawAlignment(grid, centerR, centerC) {
    for (var dr = -2; dr <= 2; dr++) {
      for (var dc = -2; dc <= 2; dc++) {
        var dark = (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0));
        setFunc(grid, centerR + dr, centerC + dc, dark);
      }
    }
  }

  function drawFunctionPatterns(grid, spec) {
    var sz = grid.size;
    drawFinder(grid, 0, 0);
    drawFinder(grid, 0, sz - 7);
    drawFinder(grid, sz - 7, 0);

    for (var i = 8; i < sz - 8; i++) {
      setFunc(grid, 6, i, i % 2 === 0);
      setFunc(grid, i, 6, i % 2 === 0);
    }

    var centers = spec.align;
    for (var a = 0; a < centers.length; a++) {
      for (var b = 0; b < centers.length; b++) {
        var r = centers[a];
        var c = centers[b];
        if ((r <= 8 && c <= 8) || (r <= 8 && c >= sz - 9) || (r >= sz - 9 && c <= 8)) continue;
        drawAlignment(grid, r, c);
      }
    }

    // Cadangkan area Format Info (15 bit x 2) + Dark Module
    for (var k = 0; k <= 8; k++) {
      if (!grid.isFunc[8][k]) setFunc(grid, 8, k, false);
      if (!grid.isFunc[k][8]) setFunc(grid, k, 8, false);
    }
    for (var k2 = sz - 8; k2 < sz; k2++) {
      if (!grid.isFunc[8][k2]) setFunc(grid, 8, k2, false);
      if (!grid.isFunc[k2][8]) setFunc(grid, k2, 8, false);
    }
    setFunc(grid, 4 * spec.v + 9, 8, true);
  }

  function placeDataBits(grid, codewords, remBits) {
    var allBits = [];
    for (var i = 0; i < codewords.length; i++) {
      for (var b = 7; b >= 0; b--) allBits.push((codewords[i] >> b) & 1);
    }
    for (var r = 0; r < remBits; r++) allBits.push(0);

    var sz = grid.size;
    var bitIdx = 0;
    var up = true;
    for (var col = sz - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var step = 0; step < sz; step++) {
        var row = up ? (sz - 1 - step) : step;
        for (var dx = 0; dx < 2; dx++) {
          var c = col - dx;
          if (!grid.isFunc[row][c] && bitIdx < allBits.length) {
            grid.m[row][c] = allBits[bitIdx];
            bitIdx++;
          }
        }
      }
      up = !up;
    }
  }

  function maskBit(maskId, r, c) {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2 + (r * c) % 3) === 0;
      case 6: return (((r * c) % 2 + (r * c) % 3) % 2) === 0;
      case 7: return (((r + c) % 2 + (r * c) % 3) % 2) === 0;
    }
    return false;
  }

  function formatBitsForMask(maskId) {
    // ECC Level M = 00 -> 5-bit data = (0 << 3) | maskId
    var d = maskId & 7;
    var rem = d;
    for (var i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    }
    return ((d << 10) | rem) ^ 0x5412;
  }

  function applyFormatInfo(m, sz, maskId) {
    var fmt = formatBitsForMask(maskId);
    for (var i = 0; i <= 5; i++) m[8][i] = (fmt >> (14 - i)) & 1;
    m[8][7] = (fmt >> 8) & 1;
    m[8][8] = (fmt >> 7) & 1;
    m[7][8] = (fmt >> 6) & 1;
    for (var j = 9; j <= 14; j++) m[14 - j][8] = (fmt >> (14 - j)) & 1;

    for (var a = 0; a <= 6; a++) m[sz - 1 - a][8] = (fmt >> (14 - a)) & 1;
    for (var b = 0; b <= 7; b++) m[8][sz - 8 + b] = (fmt >> (7 - b)) & 1;
  }

  function penaltyScore(m, sz) {
    var pen = 0;
    var r, c, run, prev, totalDark = 0;

    for (r = 0; r < sz; r++) {
      run = 1;
      prev = m[r][0];
      if (prev) totalDark++;
      for (c = 1; c < sz; c++) {
        if (m[r][c]) totalDark++;
        if (m[r][c] === prev) {
          run++;
        } else {
          if (run >= 5) pen += 3 + (run - 5);
          run = 1;
          prev = m[r][c];
        }
      }
      if (run >= 5) pen += 3 + (run - 5);
    }

    for (c = 0; c < sz; c++) {
      run = 1;
      prev = m[0][c];
      for (r = 1; r < sz; r++) {
        if (m[r][c] === prev) {
          run++;
        } else {
          if (run >= 5) pen += 3 + (run - 5);
          run = 1;
          prev = m[r][c];
        }
      }
      if (run >= 5) pen += 3 + (run - 5);
    }

    for (r = 0; r < sz - 1; r++) {
      for (c = 0; c < sz - 1; c++) {
        var v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) pen += 3;
      }
    }

    var pct = (totalDark * 100) / (sz * sz);
    var prev5 = Math.floor(Math.abs(pct - 50) / 5);
    pen += prev5 * 10;
    return pen;
  }

  function getMatrix(text) {
    var bytes = encodeUtf8Bytes(text);
    var spec = pickSpec(bytes.length);
    var cw = buildCodewords(bytes, spec);
    var base = createEmptyMatrix(spec.size);
    drawFunctionPatterns(base, spec);
    placeDataBits(base, cw, spec.rem);

    var bestMask = 0;
    var bestScore = Infinity;
    var bestMatrix = null;

    for (var mask = 0; mask < 8; mask++) {
      var cand = new Array(spec.size);
      for (var r = 0; r < spec.size; r++) {
        cand[r] = new Array(spec.size);
        for (var c = 0; c < spec.size; c++) {
          var v = base.m[r][c];
          if (!base.isFunc[r][c] && maskBit(mask, r, c)) v ^= 1;
          cand[r][c] = v;
        }
      }
      applyFormatInfo(cand, spec.size, mask);
      var sc = penaltyScore(cand, spec.size);
      if (sc < bestScore) {
        bestScore = sc;
        bestMask = mask;
        bestMatrix = cand;
      }
    }
    return bestMatrix;
  }

  function toSvg(text, pxSize) {
    var m = getMatrix(text);
    var sz = m.length;
    var quiet = 2;
    var full = sz + quiet * 2;
    var dim = pxSize || 88;
    var rects = '';
    for (var r = 0; r < sz; r++) {
      for (var c = 0; c < sz; c++) {
        if (m[r][c]) {
          rects += '<rect x="' + (c + quiet) + '" y="' + (r + quiet) + '" width="1" height="1" fill="#0B2D6B"/>';
        }
      }
    }
    return '<svg viewBox="0 0 ' + full + ' ' + full + '" width="' + dim + '" height="' + dim + '" shape-rendering="crispEdges" role="img" aria-label="QR Code ' + String(text || '') + '" style="background:#ffffff;border-radius:6px;display:block">' + rects + '</svg>';
  }

  return {
    getMatrix: getMatrix,
    toSvg: toSvg
  };
})();
