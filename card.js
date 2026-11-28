/* AI 意识形态光谱 · 微信分享海报 (MBTI 式, 1080×1440, 3:4)
 * 版式: 品牌条 / 签名色英雄区(类型码+派别+emoji) / 爆点金句 / 迷你三轴 /
 *       混合比+祖师爷 / 底部二维码。复用 factions.js + qrcode.js。
 * 用法: ShareCard.render(result, {url}) -> dataURL  (result 来自 Spectrum.score) */
(function (root) {
  "use strict";
  const isNode = typeof module !== "undefined" && module.exports;
  const F = isNode ? require("./factions.js") : root.Factions;
  const QR = isNode ? require("./qrcode.js") : root.QR;

  const W = 1080, H = 1440, M = 72;
  const BG = "#0f1410", INK = "#e8f0e6", SUB = "#c3c2b7", MUTED = "#898781", TRACK = "#2c2c2a";
  const FONT = 'system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  const POLES = [
    { name: "权威 X", neg: "分布自主", pos: "集中托管" },
    { name: "时间 Y", neg: "当下自足", pos: "押注未来" },
    { name: "主体 Z", neg: "人类中心", pos: "道德圈扩展" },
  ];

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  // 中文逐字换行 (CJK 任意断行 + 避头尾: 收尾标点不单独成行)
  const CLOSERS = "。，、；：！？）》」』】〉…·．";
  function wrap(g, text, maxW) {
    const lines = []; let line = "";
    for (const ch of text) {
      if (line && g.measureText(line + ch).width > maxW) {
        if (CLOSERS.includes(ch)) line += ch;        // 标点悬挂, 不孤儿
        else { lines.push(line); line = ch; }
      } else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  }

  function render(result, opts) {
    opts = opts || {};
    const url = opts.url || "https://example.com/ai-spectrum";
    const meta = F.FACTIONS[result.base] || F.FACTIONS[result.main] || F.FACTIONS["奶蛙主义"];
    const color = meta.color, ink = meta.ink;
    const code = result.isSSR ? "SSR" : F.codeOf(result.coord);
    const name = result.base;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    g.textBaseline = "alphabetic";

    // 背景
    g.fillStyle = BG; g.fillRect(0, 0, W, H);

    // 品牌条
    g.textAlign = "left";
    g.font = "40px " + FONT; g.fillStyle = INK;
    g.fillText("🐸", M, 92);
    g.font = "bold 34px " + FONT; g.fillStyle = SUB;
    g.fillText("AI 意识形态光谱", M + 56, 90);
    g.textAlign = "right"; g.font = "26px " + FONT; g.fillStyle = MUTED;
    g.fillText("梗皮理论骨", W - M, 88);
    g.textAlign = "left";

    // 英雄区 (签名色面板; 有 badge 时加高避免与派别名重叠)
    const badge = result.isSSR ? "SSR · 超出三维边界" : (result.flavor || null);
    const hy = 124, hh = badge ? 424 : 376;
    g.fillStyle = color; roundRect(g, M, hy, W - 2 * M, hh, 36); g.fill();
    g.textAlign = "center";
    // emoji
    g.font = "88px " + FONT; g.fillStyle = ink;
    g.fillText(meta.emoji, W / 2, hy + 110);
    // 类型码 (字母间距)
    const letters = code.split("");
    g.font = "bold 122px " + FONT; g.fillStyle = ink;
    const spacing = 150, totalW = (letters.length - 1) * spacing;
    letters.forEach((ch, i) => g.fillText(ch, W / 2 - totalW / 2 + i * spacing, hy + 254));
    // 派别名
    g.font = "bold 54px " + FONT; g.fillStyle = ink;
    g.fillText(name, W / 2, hy + 330);
    // 亚种 / SSR badge
    if (badge) {
      g.font = "bold 28px " + FONT;
      const bw = g.measureText(badge).width + 48;
      g.fillStyle = "rgba(0,0,0,0.22)";
      roundRect(g, W / 2 - bw / 2, hy + hh - 58, bw, 46, 23); g.fill();
      g.fillStyle = ink; g.fillText(badge, W / 2, hy + hh - 26);
    }
    g.textAlign = "left";

    // 一句话说明 (让转发出去的人也看懂这派是啥)
    let y = hy + hh + 36;
    g.fillStyle = SUB; g.font = "25px " + FONT; g.textAlign = "left";
    const tagLines = wrap(g, meta.tagline || "", W - 2 * M);
    tagLines.forEach((ln, i) => g.fillText(ln, M, y + i * 36));
    y += tagLines.length * 36 + 24;

    // 爆点金句
    g.fillStyle = color; g.font = "bold 92px " + FONT;
    g.fillText("“", M - 6, y + 18);
    g.fillStyle = INK; g.font = "bold 46px " + FONT;
    const lines = wrap(g, meta.judge, W - 2 * M - 40);
    lines.forEach((ln, i) => g.fillText(ln, M + 56, y + i * 62));
    y += lines.length * 62 + 22;

    // 迷你三轴
    const axX0 = M + 132, axX1 = W - M - 132;
    POLES.forEach((ax, i) => {
      const ry = y + i * 58;
      g.fillStyle = SUB; g.font = "bold 28px " + FONT; g.textAlign = "left";
      g.fillText(ax.name, M, ry + 8);
      // 轨道
      g.fillStyle = TRACK; roundRect(g, axX0, ry - 4, axX1 - axX0, 8, 4); g.fill();
      // 中点刻度
      g.fillStyle = MUTED; g.fillRect((axX0 + axX1) / 2 - 1, ry - 10, 2, 20);
      // 极点标签
      g.font = "22px " + FONT; g.fillStyle = MUTED;
      g.textAlign = "left"; g.fillText(ax.neg, axX0, ry + 34);
      g.textAlign = "right"; g.fillText(ax.pos, axX1, ry + 34);
      // 你的点
      const t = (result.coord[i] + 1) / 2;
      const dx = axX0 + t * (axX1 - axX0);
      g.beginPath(); g.arc(dx, ry, 13, 0, 7); g.fillStyle = color; g.fill();
      g.lineWidth = 3; g.strokeStyle = BG; g.stroke();
      g.textAlign = "left";
    });
    y += 3 * 58 + 26;

    // 混合比 + 关系
    const mix = result.isSSR && result.residual ? result.residual
      : `${result.main} ${result.pctMain}% / ${result.sub} ${result.pctSub}%`;
    g.font = "bold 34px " + FONT; g.fillStyle = INK;
    g.fillText(mix, M, y);
    g.font = "26px " + FONT; g.fillStyle = MUTED; g.textAlign = "right";
    g.fillText(result.relation || "", W - M, y);
    g.textAlign = "left";
    y += 44;
    // 祖师爷
    g.font = "28px " + FONT; g.fillStyle = SUB;
    g.fillText("祖师爷 · " + meta.masterShort, M, y);
    y += 38;

    // 坐标读数 (理论骨, 填充中段留白)
    const fmt = v => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2);
    g.textAlign = "center"; g.fillStyle = MUTED; g.font = "26px monospace";
    g.fillText(`X ${fmt(result.coord[0])}   Y ${fmt(result.coord[1])}   Z ${fmt(result.coord[2])}`, W / 2, H - 286);
    g.textAlign = "left";

    // 底部二维码面板
    const qy = H - 250, qh = 196;
    g.fillStyle = "#ffffff"; roundRect(g, M, qy, W - 2 * M, qh, 28); g.fill();
    const qr = QR.encode(url);
    const quiet = 3, avail = qh - 36;
    const px = Math.max(2, Math.floor(avail / (qr.size + quiet * 2)));
    const qsize = (qr.size + quiet * 2) * px;
    const qx = M + 28, qyc = qy + (qh - qsize) / 2;
    QR.draw(g, qx + quiet * px, qyc + quiet * px, px, qr, "#0f1410", "#ffffff");
    // 右侧文案
    const tx = qx + qsize + 36;
    g.fillStyle = "#0f1410"; g.font = "bold 40px " + FONT;
    g.fillText("长按识别", tx, qy + 74);
    g.fillText("测你的 AI 人格", tx, qy + 124);
    g.fillStyle = "#5a6b58"; g.font = "26px " + FONT;
    g.fillText("30 题抽 14 · 结果可混合", tx, qy + 166);

    // 页脚
    g.fillStyle = MUTED; g.font = "24px " + FONT; g.textAlign = "center";
    g.fillText("🐸 奶蛙主义 × 耍起主义 · 你在哪个宫格", W / 2, H - 24);
    g.textAlign = "left";

    return cv.toDataURL("image/png");
  }

  const api = { render, W, H };
  if (isNode) module.exports = api;
  else root.ShareCard = api;
})(typeof window !== "undefined" ? window : globalThis);