/*!
 * Lightweight Pure-JS QR Code Generator (Byte mode, ECC Level M/H, Versions 1-10)
 * Zero external network calls — renders crisp Canvas & HD Poster PNG directly in browser.
 */
(function (global) {
  "use strict";

  // GF(256) tables for Reed-Solomon (primitive polynomial 0x11d)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const msg = new Uint8Array(data.length + ecLen);
    msg.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = msg[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          msg[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return msg.slice(data.length);
  }

  // Version table for ECC Level H (30% error correction — ideal for center logo!)
  // Format: [version, totalCodewords, ecCodewordsPerBlock, numBlocksG1, dataPerBlockG1, numBlocksG2, dataPerBlockG2, alignCoords]
  const VERSIONS_H = [
    null,
    [1, 26, 17, 1, 9, 0, 0, []],
    [2, 44, 28, 1, 16, 0, 0, [6, 18]],
    [3, 70, 22, 2, 13, 0, 0, [6, 22]],
    [4, 100, 16, 4, 9, 0, 0, [6, 26]],
    [5, 134, 22, 2, 11, 2, 12, [6, 30]],
    [6, 172, 28, 4, 15, 0, 0, [6, 34]],
    [7, 196, 26, 4, 13, 1, 14, [6, 22, 38]],
    [8, 242, 26, 4, 14, 2, 15, [6, 24, 42]],
    [9, 292, 24, 4, 12, 4, 13, [6, 26, 46]],
    [10, 346, 28, 6, 15, 2, 16, [6, 28, 50]]
  ];

  function utf8Bytes(str) {
    return new TextEncoder().encode(str);
  }

  function pickVersionH(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const info = VERSIONS_H[v];
      const totalData = info[3] * info[4] + info[5] * info[6];
      // Byte mode header: 4 bits mode + 8 bits length (for v1-9, 16 bits for v10+)
      const headerBits = v <= 9 ? 12 : 20;
      const maxBytes = Math.floor((totalData * 8 - headerBits) / 8);
      if (byteLen <= maxBytes) return info;
    }
    throw new Error("URL too long for QR v1-10 H");
  }

  function buildDataCodewords(bytes, info) {
    const v = info[0];
    const totalData = info[3] * info[4] + info[5] * info[6];
    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, v <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const capacityBits = totalData * 8;
    const term = Math.min(4, capacityBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = new Uint8Array(totalData);
    let idx = 0;
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords[idx++] = b;
    }
    const pads = [0xec, 0x11];
    let p = 0;
    while (idx < totalData) {
      codewords[idx++] = pads[p & 1];
      p++;
    }
    return codewords;
  }

  function interleaveBlocks(dataCodewords, info) {
    const [, totalCodewords, ecLen, g1Blocks, g1Data, g2Blocks, g2Data] = info;
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < g1Blocks; i++) {
      const blk = dataCodewords.slice(offset, offset + g1Data);
      offset += g1Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecLen));
    }
    for (let i = 0; i < g2Blocks; i++) {
      const blk = dataCodewords.slice(offset, offset + g2Data);
      offset += g2Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecLen));
    }
    const result = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let col = 0; col < maxDataLen; col++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (col < dataBlocks[b].length) result.push(dataBlocks[b][col]);
      }
    }
    for (let col = 0; col < ecLen; col++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        result.push(ecBlocks[b][col]);
      }
    }
    return result;
  }

  function createMatrix(text) {
    const bytes = utf8Bytes(text);
    const info = pickVersionH(bytes.length);
    const v = info[0];
    const size = v * 4 + 17;
    const modules = Array.from({ length: size }, () => new Int8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(r, c, dark) {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      modules[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    }

    function drawFinder(topR, leftC) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = topR + dr, c = leftC + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (onBorder || inCenter));
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    const coords = info[7];
    for (let i = 0; i < coords.length; i++) {
      for (let j = 0; j < coords.length; j++) {
        const cr = coords[i], cc = coords[j];
        if ((cr === 6 && cc === 6) || (cr === 6 && cc === size - 7) || (cr === size - 7 && cc === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(cr + dr, cc + dc, dist !== 1);
          }
        }
      }
    }

    // Reserve format info bits & dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, false);
      setFunc(size - 1 - i, 8, false);
    }
    setFunc(size - 8, 8, true);

    // Version info if v >= 7
    if (v >= 7) {
      let rem = v;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const bits = (v << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = ((bits >>> i) & 1) !== 0;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Place data bits
    const dataCw = buildDataCodewords(bytes, info);
    const allCw = interleaveBlocks(dataCw, info);
    const bitStream = [];
    for (let i = 0; i < allCw.length; i++) {
      for (let b = 7; b >= 0; b--) bitStream.push((allCw[i] >>> b) & 1);
    }

    let bitIdx = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!isFunc[r][c]) {
            modules[r][c] = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Apply best mask (evaluate masks 0..7)
    function maskBit(mask, r, c) {
      switch (mask) {
        case 0: return (r + c) % 2 === 0;
        case 1: return r % 2 === 0;
        case 2: return c % 3 === 0;
        case 3: return (r + c) % 3 === 0;
        case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
        case 5: return ((r * c) % 2 + (r * c) % 3) === 0;
        case 6: return (((r * c) % 2 + (r * c) % 3) % 2) === 0;
        default: return (((r + c) % 2 + (r * c) % 3) % 2) === 0;
      }
    }

    function writeFormatBits(mat, mask) {
      // ECC Level H = binary 10
      const data = (0b10 << 3) | mask;
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bits = ((data << 10) | rem) ^ 0x5412;

      for (let i = 0; i <= 5; i++) mat[8][i] = (bits >>> i) & 1;
      mat[8][7] = (bits >>> 6) & 1;
      mat[8][8] = (bits >>> 7) & 1;
      mat[7][8] = (bits >>> 8) & 1;
      for (let i = 9; i < 15; i++) mat[14 - i][8] = (bits >>> i) & 1;

      for (let i = 0; i < 8; i++) mat[size - 1 - i][8] = (bits >>> i) & 1;
      for (let i = 8; i < 15; i++) mat[8][size - 15 + i] = (bits >>> i) & 1;
      mat[size - 8][8] = 1;
    }

    let bestMask = 0, bestPenalty = Infinity, bestMat = null;
    for (let m = 0; m < 8; m++) {
      const cand = modules.map(row => Int8Array.from(row));
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && maskBit(m, r, c)) cand[r][c] ^= 1;
        }
      }
      writeFormatBits(cand, m);
      // Simple run-length + 2x2 penalty
      let pen = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (cand[r][c] === cand[r][c - 1]) {
            run++;
            if (run === 5) pen += 3;
            else if (run > 5) pen += 1;
          } else run = 1;
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v0 = cand[r][c];
          if (v0 === cand[r][c + 1] && v0 === cand[r + 1][c] && v0 === cand[r + 1][c + 1]) pen += 3;
        }
      }
      if (pen < bestPenalty) {
        bestPenalty = pen;
        bestMask = m;
        bestMat = cand;
      }
    }
    return { size, modules: bestMat };
  }

  function renderQRToCanvas(canvas, url, badgeImg, pixelSize) {
    const qr = createMatrix(url);
    const quiet = 3;
    const totalModules = qr.size + quiet * 2;
    const dpr = Math.min(window.devicePixelRatio || 2, 3);
    const targetPx = pixelSize || 240;
    const rawPx = Math.round(targetPx * dpr);
    canvas.width = rawPx;
    canvas.height = rawPx;
    canvas.style.width = targetPx + "px";
    canvas.style.height = targetPx + "px";

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, rawPx, rawPx);

    const cell = rawPx / totalModules;
    ctx.fillStyle = "#0F1D35";

    const centerIdx = (qr.size - 1) / 2;
    const clearRadius = qr.size * 0.135; // safe clear zone under ECC-H (30% recovery)

    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (!qr.modules[r][c]) continue;
        const dist = Math.hypot(r - centerIdx, c - centerIdx);
        if (badgeImg && dist < clearRadius) continue;
        const x = Math.floor((c + quiet) * cell);
        const y = Math.floor((r + quiet) * cell);
        const w = Math.ceil((c + quiet + 1) * cell) - x;
        const h = Math.ceil((r + quiet + 1) * cell) - y;
        ctx.fillRect(x, y, w, h);
      }
    }

    if (badgeImg && badgeImg.complete && badgeImg.naturalWidth > 0) {
      const badgeSize = rawPx * 0.24;
      const bx = (rawPx - badgeSize) / 2;
      const by = (rawPx - badgeSize) / 2;
      ctx.save();
      ctx.shadowColor = "rgba(15, 29, 53, 0.18)";
      ctx.shadowBlur = rawPx * 0.025;
      ctx.drawImage(badgeImg, bx, by, badgeSize, badgeSize);
      ctx.restore();
    }
  }

  function generatePosterCanvas(url, logoImg, badgeImg, domainLabel) {
    const W = 900, H = 1220;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    // Deep midnight navy backdrop matching the official poster
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#152542");
    grad.addColorStop(1, "#0E1A30");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Outer & inner champagne gold double frame
    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    ctx.strokeStyle = "#CFA358";
    ctx.lineWidth = 4;
    roundRect(24, 24, W - 48, H - 48, 28);
    ctx.stroke();

    ctx.strokeStyle = "rgba(207, 163, 88, 0.42)";
    ctx.lineWidth = 1.5;
    roundRect(36, 36, W - 72, H - 72, 20);
    ctx.stroke();

    // Top Emblem Logo
    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.drawImage(logoImg, (W - 116) / 2, 66, 116, 116);
    }

    // Brand Title
    ctx.fillStyle = "#EED199";
    ctx.font = "600 40px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("江西酒店供应链服务中心", W / 2, 226);

    // Subtle divider with center diamond
    ctx.strokeStyle = "rgba(207, 163, 88, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 150, 256);
    ctx.lineTo(W / 2 + 150, 256);
    ctx.stroke();
    ctx.fillStyle = "#CFA358";
    ctx.beginPath();
    ctx.arc(W / 2, 256, 4, 0, Math.PI * 2);
    ctx.fill();

    // White QR Card Container
    const cardW = 680, cardH = 680;
    const cardX = (W - cardW) / 2, cardY = 296;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.32)";
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = "#FFFFFF";
    roundRect(cardX, cardY, cardW, cardH, 24);
    ctx.fill();
    ctx.restore();

    // Render QR onto offscreen canvas and draw inside white card
    const qrCanvas = document.createElement("canvas");
    renderQRToCanvas(qrCanvas, url, badgeImg, 580);
    ctx.drawImage(qrCanvas, cardX + 50, cardY + 50, 580, 580);

    // Bottom Callout
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 32px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("扫码访问官网", W / 2, 1042);

    // Gold Pill
    const pillW = 560, pillH = 54;
    const pillX = (W - pillW) / 2, pillY = 1068;
    ctx.fillStyle = "#CEA154";
    roundRect(pillX, pillY, pillW, pillH, 27);
    ctx.fill();

    ctx.fillStyle = "#122038";
    ctx.font = "600 22px -apple-system, 'PingFang SC', sans-serif";
    ctx.fillText(domainLabel || "省内头部源头厂商 · 扫码直连看样比价", W / 2, pillY + 35);

    ctx.fillStyle = "rgba(238, 209, 153, 0.78)";
    ctx.font = "400 20px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("微信 / 手机相机扫码直达 · 支持 iPhone / 安卓 / 平板访问", W / 2, 1158);

    return c;
  }

  global.JX_QR = {
    createMatrix,
    renderQRToCanvas,
    generatePosterCanvas
  };
})(window);
