/* 零依赖 QR 编码器 (byte 模式, ECC L, 版本 1-10)
 * 算法参照 Nayuki QR Code generator (MIT) 的标准流程。
 * 验收: 用 cv2.QRCodeDetector 解码渲染图, 断言内容一致。
 * 导出: QR.encode(text)->{size,modules[y][x]bool}, QR.draw(ctx,x,y,px,mod,dark,light) */
(function (root) {
  "use strict";

  // ECC L: 每块 ECC 码字数 / 块数 (按版本 1-10)
  const ECC_PER_BLOCK = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
  const NUM_BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
  const FORMAT_BITS_L = 1;

  function gfMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }
  function rsDivisor(degree) {
    const result = [];
    for (let i = 0; i < degree - 1; i++) result.push(0);
    result.push(1);
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < result.length; j++) {
        result[j] = gfMul(result[j], root);
        if (j + 1 < result.length) result[j] ^= result[j + 1];
      }
      root = gfMul(root, 2);
    }
    return result;
  }
  function rsRemainder(data, divisor) {
    const result = divisor.map(() => 0);
    for (const b of data) {
      const factor = b ^ result.shift();
      result.push(0);
      divisor.forEach((coef, i) => { result[i] ^= gfMul(coef, factor); });
    }
    return result;
  }
  function rawModules(ver) {
    let result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }
  function numDataCodewords(ver) {
    return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];
  }
  function alignPositions(ver) {
    if (ver === 1) return [];
    const numAlign = Math.floor(ver / 7) + 2;
    const step = Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
    const result = [6];
    for (let pos = ver * 4 + 17 - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
    return result;
  }
  function utf8(text) {
    if (typeof TextEncoder !== "undefined") return Array.from(new TextEncoder().encode(text));
    const out = [];
    for (const ch of text) {
      let cp = ch.codePointAt(0);
      if (cp < 0x80) out.push(cp);
      else if (cp < 0x800) out.push(0xC0 | (cp >> 6), 0x80 | (cp & 63));
      else if (cp < 0x10000) out.push(0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      else out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    }
    return out;
  }
  const getBit = (x, i) => ((x >>> i) & 1) !== 0;

  function encode(text, forceMask) {
    const bytes = utf8(text);
    // 选版本
    let ver = 1;
    for (; ver <= 10; ver++) {
      const cap = numDataCodewords(ver) * 8;
      const ccBits = ver <= 9 ? 8 : 16;
      if (4 + ccBits + bytes.length * 8 <= cap) break;
    }
    if (ver > 10) throw new Error("QR: 文本过长 (超出 V10-L)");
    const size = ver * 4 + 17;
    const ccBits = ver <= 9 ? 8 : 16;

    // 数据位流
    const bits = [];
    const append = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    append(0x4, 4);                 // byte 模式
    append(bytes.length, ccBits);   // 字符计数
    bytes.forEach(b => append(b, 8));
    const cap = numDataCodewords(ver) * 8;
    append(0, Math.min(4, cap - bits.length));      // 终止符
    append(0, (8 - bits.length % 8) % 8);            // 补到字节
    for (let pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) append(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }

    // 分块 + ECC + 交织
    const numBlocks = NUM_BLOCKS[ver], blockEcc = ECC_PER_BLOCK[ver];
    const rawCw = Math.floor(rawModules(ver) / 8);
    const numShort = numBlocks - rawCw % numBlocks;
    const shortLen = Math.floor(rawCw / numBlocks);
    const divisor = rsDivisor(blockEcc);
    const blocks = [];
    for (let i = 0, k = 0; i < numBlocks; i++) {
      const dat = data.slice(k, k + shortLen - blockEcc + (i < numShort ? 0 : 1));
      k += dat.length;
      const ecc = rsRemainder(dat, divisor);
      if (i < numShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    const codewords = [];
    for (let i = 0; i < blocks[0].length; i++) {
      blocks.forEach((block, j) => {
        if (i !== shortLen - blockEcc || j >= numShort) codewords.push(block[i]);
      });
    }

    // 矩阵
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const isFn = Array.from({ length: size }, () => new Array(size).fill(false));
    const setFn = (x, y, v) => { mod[y][x] = v; isFn[y][x] = true; };

    // timing
    for (let i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    // finder + separators
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || x >= size || y < 0 || y >= size) continue;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFn(x, y, dist !== 2 && dist !== 4);
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // alignment
    const ap = alignPositions(ver);
    for (let i = 0; i < ap.length; i++) for (let j = 0; j < ap.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) continue;
      const cx = ap[i], cy = ap[j];
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
        setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    // format info (占位, 稍后按掩码重画) + dark module
    const drawFormat = (mask) => {
      const dataF = (FORMAT_BITS_L << 3) | mask;
      let rem = dataF;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const fbits = ((dataF << 10) | rem) ^ 0x5412;
      for (let i = 0; i <= 5; i++) setFn(8, i, getBit(fbits, i));
      setFn(8, 7, getBit(fbits, 6)); setFn(8, 8, getBit(fbits, 7)); setFn(7, 8, getBit(fbits, 8));
      for (let i = 9; i < 15; i++) setFn(14 - i, 8, getBit(fbits, i));
      for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, getBit(fbits, i));
      for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, getBit(fbits, i));
      setFn(8, size - 8, true);
    };
    drawFormat(0);
    // version info
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      const vbits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = getBit(vbits, i);
        const a = size - 11 + i % 3, b = Math.floor(i / 3);
        setFn(a, b, bit); setFn(b, a, bit);
      }
    }
    // 数据 zigzag
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!isFn[y][x] && bi < codewords.length * 8) {
            mod[y][x] = getBit(codewords[bi >>> 3], 7 - (bi & 7));
            bi++;
          }
        }
      }
    }
    // 掩码选优
    const maskFn = [
      (x, y) => (x + y) % 2 === 0,
      (x, y) => y % 2 === 0,
      (x, y) => x % 3 === 0,
      (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
      (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0,
      (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0,
    ];
    const applyMask = (m) => {
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++)
        if (!isFn[y][x] && maskFn[m](x, y)) mod[y][x] = !mod[y][x];
    };
    const penalty = () => {
      let p = 0;
      const N1 = 3, N2 = 3, N3 = 40, N4 = 10;
      // finder-like 1:1:3:1:1 (两侧 >=4 白) 的游程历史判定 (Nayuki 原版)
      const addHist = (run, h) => { if (h[0] === 0) run += size; h.pop(); h.unshift(run); };
      const countPat = (h) => {
        const n = h[1];
        const core = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n;
        return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0) +
               (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0);
      };
      const termCount = (color, run, h) => {
        if (color) { addHist(run, h); run = 0; }
        run += size; addHist(run, h);
        return countPat(h);
      };
      // 行: N1 连续同色 + N3 finder-like
      for (let y = 0; y < size; y++) {
        let color = false, run = 0; const h = [0, 0, 0, 0, 0, 0, 0];
        for (let x = 0; x < size; x++) {
          if (mod[y][x] === color) { run++; if (run === 5) p += N1; else if (run > 5) p++; }
          else { addHist(run, h); if (!color) p += countPat(h) * N3; color = mod[y][x]; run = 1; }
        }
        p += termCount(color, run, h) * N3;
      }
      // 列
      for (let x = 0; x < size; x++) {
        let color = false, run = 0; const h = [0, 0, 0, 0, 0, 0, 0];
        for (let y = 0; y < size; y++) {
          if (mod[y][x] === color) { run++; if (run === 5) p += N1; else if (run > 5) p++; }
          else { addHist(run, h); if (!color) p += countPat(h) * N3; color = mod[y][x]; run = 1; }
        }
        p += termCount(color, run, h) * N3;
      }
      // 2x2 同色块
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) {
        const c = mod[y][x];
        if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += N2;
      }
      // 黑白比例
      let dark = 0;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (mod[y][x]) dark++;
      const total = size * size;
      const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
      p += k * N4;
      return p;
    };
    let best = 0, bestP = Infinity;
    if (forceMask != null) {
      best = forceMask;
    } else {
      for (let m = 0; m < 8; m++) {
        applyMask(m); drawFormat(m);
        const p = penalty();
        if (p < bestP) { bestP = p; best = m; }
        applyMask(m); // 还原
      }
    }
    applyMask(best); drawFormat(best);
    return { size, modules: mod, version: ver, mask: best };
  }

  // 绘制: px=每模块像素, 含 quiet zone 由调用方留白
  function draw(ctx, x, y, px, qr, dark, light) {
    const n = qr.size;
    if (light) { ctx.fillStyle = light; ctx.fillRect(x, y, n * px, n * px); }
    ctx.fillStyle = dark;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++)
      if (qr.modules[j][i]) ctx.fillRect(x + i * px, y + j * px, px, px);
  }

  const api = { encode, draw };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.QR = api;
})(typeof window !== "undefined" ? window : globalThis);