/* AI 意识形态光谱 · 2D 宫格地图 (零依赖 canvas, 手机主视觉)
 * 横轴 X 权威 (左开放/右管控), 纵轴 Y 时间 (上赌未来/下顾当下)。
 * 8 派签名色 + emoji + 短名直接标签; Z 轴用标记样式编码 (实心=道德圈扩展, 空心=人类中心)。
 * 你 = 大青蛙标记。点派别 -> onSelect(name)。名人可开关。
 * 用法: SpectrumMap.render(container, {ideologies, user, people, onSelect}) -> {destroy, setPeople} */
(function (root) {
  "use strict";
  const isNode = typeof module !== "undefined" && module.exports;
  const F = isNode ? require("./factions.js") : root.Factions;

  const CHROME = { surface: "#1a231b", ink: "#e8f0e6", sub: "#c3c2b7",
    muted: "#898781", grid: "#2c2c2a", axis: "#3a3a37", user: "#199e70", person: "#d95926" };
  const FONT = 'system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  const shortName = n => n.replace(/主义|自由派|宇宙/g, "");

  function render(container, opts) {
    opts = opts || {};
    const ideologies = opts.ideologies || [];
    const people = opts.people || [];
    const user = opts.user || null;
    const onSelect = opts.onSelect || function () {};
    const onSelectPerson = opts.onSelectPerson || function () {};
    const K = Object.assign({}, CHROME, opts.chrome || {});

    container.innerHTML = "";
    container.style.position = "relative";
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "width:100%;max-width:100%;display:block;touch-action:manipulation;border-radius:12px";
    container.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const tip = document.createElement("div");
    tip.style.cssText = "position:absolute;pointer-events:none;display:none;z-index:5;" +
      "background:#0f1410;border:1px solid #2e3d30;border-radius:8px;padding:8px 10px;" +
      "font:12px/1.5 " + FONT + ";color:" + K.ink + ";max-width:210px;box-shadow:0 4px 16px rgba(0,0,0,.4)";
    container.appendChild(tip);

    let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, halfW = 0, halfH = 0;
    let PL = 64, PR = 64, PT = 48, PB = 48;
    let showPeople = false, hovered = null, dots = [], pDots = [], userDot = null, destroyed = false;

    function resize() {
      const w = container.clientWidth || 320;
      const h = Math.round(w * 1.0);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = w; H = h;
      // 象限/轴名标签放在外边距, 绘图区可以更大
      PL = PR = w < 380 ? 26 : 32; PT = PB = w < 380 ? 30 : 36;
      const pw = W - PL - PR, ph = H - PT - PB;
      cx = PL + pw / 2; cy = PT + ph / 2;
      halfW = pw / 2 * 0.92; halfH = ph / 2 * 0.92;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout(); draw();
    }

    const sx = x => cx + x * halfW;
    const sy = y => cy - y * halfH;   // +未来 朝上

    // 计算派别点 + 轻量避让 (耍起/奶蛙 质心几乎重合, 撑开避免叠在一起)
    function layout() {
      dots = ideologies.map(d => {
        const meta = F.FACTIONS[d.name] || {};
        return { name: d.name, coord: d.coord, color: meta.color || K.sub,
          emoji: meta.emoji || "•", short: shortName(d.name),
          sx: sx(d.coord[0]), sy: sy(d.coord[1]), z: d.coord[2] };
      });
      // 椭圆避让: 标签是"emoji在上+短名在下", 竖向比横向更占地方
      const rx = W < 380 ? 30 : 36, ry = W < 380 ? 46 : 52;
      for (let it = 0; it < 60; it++) {
        let moved = false;
        for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
          const a = dots[i], b = dots[j];
          let dx = (b.sx - a.sx) / rx, dy = (b.sy - a.sy) / ry, d = Math.hypot(dx, dy);
          if (d < 1) {
            if (d < 0.01) { dx = 1; dy = 0; d = 1; }
            const push = (1 - d) / 2, ux = dx / d, uy = dy / d;
            a.sx -= ux * push * rx; a.sy -= uy * push * ry;
            b.sx += ux * push * rx; b.sy += uy * push * ry; moved = true;
          }
        }
        if (!moved) break;
      }
      dots.forEach(p => {
        p.sx = Math.max(PL + 22, Math.min(W - PR - 22, p.sx));
        p.sy = Math.max(PT + 22, Math.min(H - PB - 22, p.sy));
      });
      userDot = user ? { sx: sx(user[0]), sy: sy(user[1]), z: user[2] } : null;
      // 与"你"几乎重合的派别点不再单独画 (青蛙已代表它, 画廊有📍你在这)
      if (userDot) dots.forEach(p => { p.hidden = Math.hypot(p.sx - userDot.sx, p.sy - userDot.sy) < 26; });
      pDots = people.map(p => Object.assign({}, p, { sx: sx(p.coord[0]), sy: sy(p.coord[1]), tx: sx(p.coord[0]), ty: sy(p.coord[1]) }));
      // 帽子避让: 彼此 + 派别点/你 都当障碍 (名字才读得清); 位移大了画引线回真实坐标
      const prx = 36, pry = 30;
      const obstacles = dots.filter(d => !d.hidden).map(d => ({ sx: d.sx, sy: d.sy }));
      if (userDot) obstacles.push({ sx: userDot.sx, sy: userDot.sy });
      for (let it = 0; it < 40; it++) {
        let moved = false;
        for (let i = 0; i < pDots.length; i++) for (let j = i + 1; j < pDots.length; j++) {
          const a = pDots[i], b = pDots[j];
          let dx = (b.sx - a.sx) / prx, dy = (b.sy - a.sy) / pry, d = Math.hypot(dx, dy);
          if (d < 1) {
            if (d < 0.01) { dx = 1; dy = 0; d = 1; }
            const push = (1 - d) / 2, ux = dx / d, uy = dy / d;
            a.sx -= ux * push * prx; a.sy -= uy * push * pry;
            b.sx += ux * push * prx; b.sy += uy * push * pry; moved = true;
          }
        }
        pDots.forEach(p => {
          obstacles.forEach(o => {
            let dx = (p.sx - o.sx) / 30, dy = (p.sy - o.sy) / 32, d = Math.hypot(dx, dy);
            if (d < 1) {
              if (d < 0.01) { dx = 0; dy = -1; d = 1; }
              const push = (1 - d), ux = dx / d, uy = dy / d;
              p.sx += ux * push * 30; p.sy += uy * push * 32; moved = true;
            }
          });
        });
        if (!moved) break;
      }
      pDots.forEach(p => {
        p.sx = Math.max(PL + 14, Math.min(W - PR - 14, p.sx));
        p.sy = Math.max(PT + 14, Math.min(H - PB - 14, p.sy));
      });
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = K.surface; ctx.fillRect(0, 0, W, H);

      // 象限淡底 (对角微染, 帮助分区)
      ctx.fillStyle = "rgba(255,255,255,0.018)";
      ctx.fillRect(PL, PT, cx - PL, cy - PT);
      ctx.fillRect(cx, cy, W - PR - cx, H - PB - cy);

      // 中心十字轴
      ctx.strokeStyle = K.grid; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PL, cy); ctx.lineTo(W - PR, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, PT); ctx.lineTo(cx, H - PB); ctx.stroke();
      // 边框
      ctx.strokeStyle = K.grid; ctx.strokeRect(PL, PT, W - PL - PR, H - PT - PB);

      // 四角大白话象限标签 (放在外边距, 不与点/标签抢地方)
      ctx.font = "10px " + FONT; ctx.fillStyle = K.muted; ctx.textBaseline = "middle";
      ctx.textAlign = "left"; ctx.fillText("开放 · 赌未来", 10, PT - 13);
      ctx.textAlign = "right"; ctx.fillText("管控 · 赌未来", W - 10, PT - 13);
      ctx.textAlign = "left"; ctx.fillText("开放 · 顾当下", 10, H - PB + 13);
      ctx.textAlign = "right"; ctx.fillText("管控 · 顾当下", W - 10, H - PB + 13);

      // 轴名 (外边距居中)
      ctx.font = "bold 11px " + FONT; ctx.fillStyle = K.sub; ctx.textAlign = "center";
      ctx.fillText("时间 Y ↑", cx, PT - 13);
      ctx.fillText("权威 X →", cx, H - PB + 13);

      // 名人 (开关, 默认关): 一顶可点的帽子 (帽型=阵营) + 小名
      if (showPeople) {
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        pDots.forEach(p => {
          if (Math.hypot(p.sx - p.tx, p.sy - p.ty) > 8) {
            ctx.beginPath(); ctx.moveTo(p.tx, p.ty); ctx.lineTo(p.sx, p.sy);
            ctx.lineWidth = 1; ctx.strokeStyle = "rgba(217,89,38,0.35)"; ctx.stroke();
            ctx.beginPath(); ctx.arc(p.tx, p.ty, 2, 0, 7); ctx.fillStyle = "rgba(217,89,38,0.5)"; ctx.fill();
          }
          ctx.beginPath(); ctx.arc(p.sx, p.sy, 12, 0, 7);
          ctx.fillStyle = "rgba(217,89,38,0.14)"; ctx.fill();
          ctx.font = "14px " + FONT;
          ctx.fillText(p.hat || "🎩", p.sx, p.sy - 1);
          ctx.font = "9px " + FONT; ctx.fillStyle = K.muted;
          ctx.fillText(p.name, p.sx, p.sy + 15);
        });
      }

      // 派别点: Z>=0 实心, Z<0 空心环 (身份靠签名色 + emoji + 短名)
      dots.forEach(p => {
        if (p.hidden) return;
        const isHover = hovered === p;
        const r = isHover ? 10 : 8;
        ctx.beginPath(); ctx.arc(p.sx, p.sy, r + 2, 0, 7); ctx.fillStyle = K.surface; ctx.fill();
        ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, 7);
        if (p.z >= 0) { ctx.fillStyle = p.color; ctx.fill(); }
        else { ctx.fillStyle = K.surface; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = p.color; ctx.stroke(); }
        // emoji 在点上方
        ctx.font = "15px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(p.emoji, p.sx, p.sy - r - 11);
        // 短名在点下方
        ctx.font = (isHover ? "bold " : "") + "11px " + FONT;
        ctx.fillStyle = isHover ? K.ink : K.sub;
        ctx.fillText(p.short, p.sx, p.sy + r + 11);
      });

      // 你 (永远最上): 大青蛙 + 绿环
      if (userDot) {
        const ux = userDot.sx, uy = userDot.sy;
        ctx.beginPath(); ctx.arc(ux, uy, 17, 0, 7);
        ctx.lineWidth = 1.5; ctx.strokeStyle = K.user; ctx.globalAlpha = 0.45; ctx.stroke(); ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(ux, uy, 13, 0, 7); ctx.fillStyle = K.surface; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = K.user; ctx.stroke();
        ctx.font = "18px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("🐸", ux, uy - 1);
        ctx.font = "bold 12px " + FONT; ctx.fillStyle = K.ink;
        ctx.fillText("📍你", ux, uy + 24);
      }
    }

    function hitTest(mx, my) {
      let best = null, bd = 1e9;
      dots.forEach(p => {
        if (p.hidden) return;
        const d = Math.hypot(mx - p.sx, my - p.sy);
        if (d < 22 && d < bd) { bd = d; best = p; }
      });
      return best;
    }
    function hitPerson(mx, my) {
      if (!showPeople) return null;
      let best = null, bd = 1e9;
      pDots.forEach(p => {
        const d = Math.hypot(mx - p.sx, my - p.sy);
        if (d < 16 && d < bd) { bd = d; best = p; }
      });
      return best;
    }
    function showTip(p, mx, my) {
      if (!p) { tip.style.display = "none"; return; }
      const meta = F.FACTIONS[p.name] || {};
      tip.innerHTML = "<b style='color:" + p.color + "'>" + p.emoji + " " + p.name + "</b>" +
        "<br><span style='color:" + K.sub + "'>" + (meta.tagline || "") + "</span>" +
        "<br><span style='color:" + K.muted + "'>点一下看完整判词</span>";
      tip.style.display = "block";
      let tx = mx + 14, ty = my + 14;
      if (tx + 220 > W) tx = mx - 220;
      if (ty + 90 > H) ty = my - 90;
      tip.style.left = Math.max(4, tx) + "px"; tip.style.top = Math.max(4, ty) + "px";
    }
    function showPersonTip(p, mx, my) {
      tip.innerHTML = "<b style='color:" + K.person + "'>" + (p.hat || "") + " " + p.name + "</b>" +
        "<br><span style='color:" + K.sub + "'>" + (p.org || "") + "</span>" +
        "<br><span style='color:" + K.muted + "'>点帽子看他的主张和跟 AI 的关系</span>";
      tip.style.display = "block";
      let tx = mx + 14, ty = my + 14;
      if (tx + 220 > W) tx = mx - 220;
      if (ty + 90 > H) ty = my - 90;
      tip.style.left = Math.max(4, tx) + "px"; tip.style.top = Math.max(4, ty) + "px";
    }
    function pos(e) {
      const r = canvas.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return [t.clientX - r.left, t.clientY - r.top];
    }
    function move(e) {
      const [mx, my] = pos(e);
      const hp = hitPerson(mx, my);
      const h = hp ? null : hitTest(mx, my);
      if (h !== hovered) { hovered = h; draw(); }
      if (hp) showPersonTip(hp, mx, my); else showTip(h, mx, my);
      canvas.style.cursor = (hp || h) ? "pointer" : "default";
    }
    function click(e) {
      const [mx, my] = pos(e);
      const hp = hitPerson(mx, my);
      if (hp) { onSelectPerson(hp); return; }
      const h = hitTest(mx, my);
      if (h) onSelect(h.name);
    }
    function leave() { hovered = null; tip.style.display = "none"; draw(); }
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", click);
    canvas.addEventListener("pointerleave", leave);

    function setPeople(on) { showPeople = !!on; draw(); }
    function destroy() {
      destroyed = true;
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", click);
      canvas.removeEventListener("pointerleave", leave);
      window.removeEventListener("resize", resize);
    }
    window.addEventListener("resize", resize);
    resize();
    return { destroy, setPeople, redraw: draw };
  }

  const api = { render };
  if (isNode) module.exports = api;
  else root.SpectrumMap = api;
})(typeof window !== "undefined" ? window : globalThis);