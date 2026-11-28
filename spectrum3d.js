/* AI 意识形态光谱 · 3D 散点 (零依赖 canvas)
 * 三类分类色已通过 dataviz 验证 (暗色表面 #1a231b, all-pairs):
 *   主义 #3987e5 / 名人 #d95926 / 你 #199e70
 * 身份靠直接标签 + 图例 + 表格视图 (二次编码), 颜色不单独承载含义。
 * 用法: Spectrum3D.render(container, opts) -> {exportPNG, destroy, setView} */
(function (root) {
  "use strict";

  const COLORS = { ideology: "#3987e5", person: "#d95926", user: "#199e70" };
  const CHROME = { surface: "#1a231b", ink: "#e8f0e6", sub: "#c3c2b7",
    muted: "#898781", grid: "#2c2c2a", axis: "#383835", ring: "#1a231b" };
  const FONT = 'system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  // 名人示意坐标 (主观诠释, 非测量)
  // hat: 帽型=阵营 (🎩长期主义/EA ⛑️实验室掌门 🤠加速派 🧢开源工具派 🎓人文老祖宗)
  // org: 他是谁/跟 AI 的组织关系; claim: 主张(大白话); ai: 跟 AI 运动/圈子的关系
  const PEOPLE = [
    { name: "LeCun", hat: "🧢", camp: "开源工具派", coord: [-0.70, +0.30, -0.60], note: "开源 · AI 是工具",
      org: "Meta 首席 AI 科学家 · 图灵奖得主",
      claim: "AI 是工具，别给它加戏。他坚信现在这条路线走不到人类智能，天天在网上跟末日论者对线。",
      ai: "力推开源权重（LLaMA 一路）。他认为 AI 风险被夸大、被少数实验室垄断才是真风险。" },
    { name: "Yudkowsky", hat: "🎩", camp: "长期主义 / EA", coord: [+0.80, +0.70, -0.80], note: "暂停 · 灭绝风险",
      org: "MIRI 创始人 · 理性主义圈精神领袖",
      claim: "AI 一旦超过人类，默认结局是人类灭绝。所以他的主张是：全球暂停，哪怕动手炸机房。",
      ai: "把「对齐」变成一门显学的人。有效利他主义(EA)圈把 AI 风险列为头号事业，他是理论源头之一。" },
    { name: "Altman", hat: "⛑️", camp: "实验室掌门", coord: [+0.50, +0.80, +0.40], note: "托管实验室 · 押注未来",
      org: "OpenAI CEO",
      claim: "AGI 值得赌，但得由「负责任的人」托管着赌。边踩油门边说我们会小心。",
      ai: "把 AI 从实验室推成全民产品的人；押注未来 + 集中托管的硅谷化身。" },
    { name: "Dario", hat: "⛑️", camp: "实验室掌门", coord: [+0.60, +0.70, +0.70], note: "Anthropic · 模型福利",
      org: "Anthropic CEO · 从 OpenAI 带团队出走",
      claim: "AI 可能是人类最后一项发明，所以公司开成「安全优先」：能力要涨，刹车也要灵。",
      ai: "创立 Anthropic 搞「模型福利」研究，认真问 Claude 过得开不开心。EA/长期主义圈的钱和人才大量流向这里。" },
    { name: "Andreessen", hat: "🤠", camp: "加速派", coord: [-0.60, +0.85, +0.60], note: "技术乐观 · 加速",
      org: "a16z 创始人 · 《技术乐观主义宣言》",
      claim: "技术解决一切，包括技术造成的问题。AI 是道德义务，减速才是杀人。",
      ai: "砸钱投 AI 加速生态。他的宣言基本是梭哈主义的硅谷版：踩油门，别回头。" },
    { name: "Kurzweil", hat: "🎩", camp: "长期主义 / EA", coord: [+0.40, +0.95, +0.80], note: "奇点 · 上传",
      org: "Google 工程总监 · 《奇点临近》",
      claim: "2029 年 AI 过人类，2045 年奇点：人机合并、意识上传，死亡变成可选项。",
      ai: "把「押注未来」推到极限的人；长期主义圈的精神燃料。" },
    { name: "Bostrom", hat: "🎩", camp: "长期主义 / EA", coord: [+0.60, +0.95, +0.70], note: "长期主义 · 天文浪费",
      org: "牛津哲学家 · 《超级智能》",
      claim: "未来可能有天文数字的生命，所以当下这点苦，期望值上约等于零。",
      ai: "「回形针最大化」思想实验出处；EA 把 AI 安全当头号事业的理论依据。" },
    { name: "Singer", hat: "🎩", camp: "长期主义 / EA", coord: [+0.40, +0.60, +0.85], note: "扩展道德圈",
      org: "普林斯顿哲学家 · 《动物解放》· EA 精神祖师",
      claim: "道德圈该一路扩：动物算，AI 可能也算。门槛是感受能力，不是物种。",
      ai: "硅基工会/模型福利的哲学源头；有效利他主义运动从他这儿发芽。" },
    { name: "胡适", hat: "🎓", camp: "人文老祖宗", coord: [+0.30, -0.60, -0.70], note: "多研究问题少谈主义",
      org: "新文化运动 · 实用主义",
      claim: "多研究些问题，少谈些主义。AI 好不好，看它能不能解决具体问题。",
      ai: "葱姜蒜主义的祖师爷：别谈奇点，先问今晚炒啥菜。" },
    { name: "庄子", hat: "🎓", camp: "人文老祖宗", coord: [-0.70, -0.80, +0.50], note: "无用之用 · 万物齐一",
      org: "战国 · 道家",
      claim: "无用之用。AI 再有用，也别忘了「没用地活着」本身才是目的。",
      ai: "耍起/奶蛙的古代代言人：老婆死了鼓盆而歌，意义没了照样笑。" },
    { name: "加缪", hat: "🎓", camp: "人文老祖宗", coord: [-0.75, -0.80, +0.10], note: "荒诞 · 反抗 · 当下",
      org: "法国 · 荒诞哲学",
      claim: "世界没意义，但你可以反抗着活、笑着活。必须想象西西弗是幸福的。",
      ai: "奶蛙主义祖师爷：解构意义，但保留欢乐。" },
  ];

  function rotate(p, yaw, pitch) {
    const [x, y, z] = p;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  }

  function render(container, opts) {
    opts = opts || {};
    const ideologies = opts.ideologies || [];
    const people = opts.people || PEOPLE;
    const user = opts.user || null;
    const onSelectPerson = opts.onSelectPerson || function () {};
    const C = Object.assign({}, COLORS, opts.colors || {});
    const K = Object.assign({}, CHROME, opts.chrome || {});

    container.innerHTML = "";
    container.style.position = "relative";
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "width:100%;max-width:100%;display:block;touch-action:none;cursor:grab;border-radius:12px";
    container.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const tip = document.createElement("div");
    tip.style.cssText = "position:absolute;pointer-events:none;display:none;z-index:5;" +
      "background:#0f1410;border:1px solid #2e3d30;border-radius:8px;padding:8px 10px;" +
      "font:12px/1.5 " + FONT + ";color:" + K.ink + ";max-width:200px;box-shadow:0 4px 16px rgba(0,0,0,.4)";
    container.appendChild(tip);

    const hint = document.createElement("div");
    hint.style.cssText = "position:absolute;left:10px;bottom:8px;font:11px " + FONT +
      ";color:" + K.muted + ";pointer-events:none";
    hint.textContent = "拖动旋转 · 悬停查看";
    container.appendChild(hint);

    let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, scale = 1;
    let yaw = -0.6, pitch = 0.42, auto = true, idleTimer = null;
    let dragging = false, lastX = 0, lastY = 0, moved = 0;
    let hovered = null, raf = 0, destroyed = false;

    function resize() {
      const w = container.clientWidth || 320;
      const h = Math.round(w * 0.92);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = w; H = h; cx = w / 2; cy = h / 2; scale = Math.min(w, h) * 0.30;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function project(p) {
      const r = rotate(p, yaw, pitch);
      return { sx: cx + r[0] * scale, sy: cy - r[1] * scale, depth: r[2] };
    }

    // 收集所有点
    function points() {
      const arr = [];
      ideologies.forEach(d => arr.push({ kind: "ideology", name: d.name, coord: d.coord, color: C.ideology }));
      people.forEach(d => arr.push({ kind: "person", name: d.name, coord: d.coord, note: d.note, color: C.person }));
      if (user) arr.push({ kind: "user", name: "你", coord: user, color: C.user });
      return arr;
    }

    function drawCube() {
      const v = [];
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
      const edges = [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
      ctx.lineWidth = 1; ctx.strokeStyle = K.grid;
      edges.forEach(([a, b]) => {
        const pa = project(v[a]), pb = project(v[b]);
        ctx.beginPath(); ctx.moveTo(pa.sx, pa.sy); ctx.lineTo(pb.sx, pb.sy); ctx.stroke();
      });
      // 三轴 (穿过原点)
      const axes = [
        { a: [-1,0,0], b: [1,0,0], neg: "分布自主", pos: "集中托管", name: "权威 X" },
        { a: [0,-1,0], b: [0,1,0], neg: "当下自足", pos: "押注未来", name: "时间 Y" },
        { a: [0,0,-1], b: [0,0,1], neg: "人类中心", pos: "道德圈扩展", name: "主体 Z" },
      ];
      ctx.strokeStyle = K.axis; ctx.lineWidth = 1.2;
      ctx.font = "11px " + FONT; ctx.fillStyle = K.muted;
      axes.forEach(ax => {
        const pa = project(ax.a), pb = project(ax.b);
        ctx.beginPath(); ctx.moveTo(pa.sx, pa.sy); ctx.lineTo(pb.sx, pb.sy); ctx.stroke();
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(ax.neg, pa.sx, pa.sy + 12);
        ctx.fillText(ax.pos, pb.sx, pb.sy - 12);
        ctx.fillStyle = K.sub; ctx.fillText(ax.name, pb.sx, pb.sy + 12); ctx.fillStyle = K.muted;
      });
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = K.surface; ctx.fillRect(0, 0, W, H);
      drawCube();
      const pts = points().map(p => Object.assign(p, project(p.coord)));
      pts.sort((a, b) => a.depth - b.depth); // 远->近
      // 标记: 深度排序, 用户最后 (永远在最上)
      const order = pts.filter(p => p.kind !== "user").concat(pts.filter(p => p.kind === "user"));
      order.forEach(p => {
        const isUser = p.kind === "user";
        const r = isUser ? 10 : (p.kind === "ideology" ? 7 : 5);
        const rr = r * (1 + p.depth * 0.12);
        ctx.beginPath(); ctx.arc(p.sx, p.sy, rr + 2, 0, 7); ctx.fillStyle = K.ring; ctx.fill();
        if (p.kind === "person") {
          ctx.beginPath(); ctx.arc(p.sx, p.sy, rr, 0, 7);
          ctx.lineWidth = 2; ctx.strokeStyle = p.color; ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(p.sx, p.sy, rr, 0, 7); ctx.fillStyle = p.color; ctx.fill();
        }
        if (isUser) {
          ctx.beginPath(); ctx.arc(p.sx, p.sy, rr + 5, 0, 7);
          ctx.lineWidth = 1.5; ctx.strokeStyle = C.user; ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
        }
        p._r = rr;
      });
      // 标签: 优先级 你 > 主义 > 名人, 6 候选位置避让 + 边界检查
      const placed = [];
      const labelOrder = pts.filter(p => p.kind === "user")
        .concat(pts.filter(p => p.kind === "ideology").sort((a, b) => b.depth - a.depth))
        .concat(pts.filter(p => p.kind === "person").sort((a, b) => b.depth - a.depth));
      const overlap = (r, q) => !(r.x + r.w < q.x || q.x + q.w < r.x || r.y + r.h < q.y || q.y + q.h < r.y);
      labelOrder.forEach(p => {
        const isUser = p.kind === "user";
        const label = isUser ? "🐸 你" : p.name;
        ctx.font = (isUser ? "bold 13px " : p.kind === "ideology" ? "12px " : "11px ") + FONT;
        const tw = ctx.measureText(label).width, rr = p._r;
        const cands = [
          [p.sx + rr + 5, p.sy - rr - 2], [p.sx + rr + 5, p.sy + rr + 8],
          [p.sx - rr - 5 - tw, p.sy - rr - 2], [p.sx - rr - 5 - tw, p.sy + rr + 8],
          [p.sx - tw / 2, p.sy - rr - 11], [p.sx - tw / 2, p.sy + rr + 15],
        ];
        let chosen = null;
        for (const [lx, ly] of cands) {
          const rect = { x: lx - 2, y: ly - 10, w: tw + 4, h: 14 };
          if (rect.x < 2 || rect.x + rect.w > W - 2 || rect.y < 2 || rect.y + rect.h > H - 2) continue;
          if (!placed.some(q => overlap(rect, q))) { chosen = [lx, ly, rect]; break; }
        }
        const force = isUser || p.kind === "ideology" || hovered === p;
        if (!chosen && force) {
          const lx = p.sx + rr + 5, ly = p.sy - rr - 2;
          chosen = [lx, ly, { x: lx - 2, y: ly - 10, w: tw + 4, h: 14 }];
        }
        if (chosen) {
          ctx.textAlign = "left"; ctx.textBaseline = "middle";
          ctx.fillStyle = isUser ? K.ink : (p.kind === "ideology" ? K.sub : K.muted);
          ctx.fillText(label, chosen[0], chosen[1]);
          placed.push(chosen[2]);
        }
      });
      lastPts = pts;
    }
    let lastPts = [];

    function loop() {
      if (destroyed) return;
      if (auto && !dragging) yaw += 0.0035;
      draw();
      raf = requestAnimationFrame(loop);
    }

    function hitTest(mx, my) {
      let best = null, bd = 1e9;
      lastPts.forEach(p => {
        const d = Math.hypot(mx - p.sx, my - p.sy);
        const hit = Math.max(p._r + 6, 12); // 命中目标大于标记
        if (d < hit && d < bd) { bd = d; best = p; }
      });
      return best;
    }

    function showTip(p, mx, my) {
      if (!p) { tip.style.display = "none"; return; }
      const type = p.kind === "ideology" ? "主义坐标" : p.kind === "person" ? "名人 · 主观示意" : "你的位置";
      const c = p.coord.map(x => (x >= 0 ? "+" : "") + x.toFixed(2)).join(", ");
      tip.innerHTML = "<b style='color:" + p.color + "'>" + p.name + "</b> " +
        "<span style='color:" + K.muted + "'>" + type + "</span><br>" +
        "<span style='font-family:monospace'>(" + c + ")</span>" +
        (p.note ? "<br><span style='color:" + K.sub + "'>" + p.note + "</span>" : "") +
        (p.kind === "person" ? "<br><span style='color:" + K.muted + "'>" + (p.org || "") + " · 点按看详情</span>" : "");
      tip.style.display = "block";
      let tx = mx + 14, ty = my + 14;
      if (tx + 210 > W) tx = mx - 210;
      if (ty + 80 > H) ty = my - 80;
      tip.style.left = Math.max(4, tx) + "px"; tip.style.top = Math.max(4, ty) + "px";
    }

    function pos(e) {
      const r = canvas.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return [t.clientX - r.left, t.clientY - r.top];
    }
    function down(e) {
      dragging = true; moved = 0; auto = false;
      [lastX, lastY] = pos(e); canvas.style.cursor = "grabbing";
      clearTimeout(idleTimer);
    }
    function move(e) {
      const [mx, my] = pos(e);
      if (dragging) {
        const dx = mx - lastX, dy = my - lastY;
        moved += Math.abs(dx) + Math.abs(dy);
        yaw += dx * 0.008; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * 0.008));
        lastX = mx; lastY = my;
        if (e.cancelable) e.preventDefault();
      } else {
        hovered = hitTest(mx, my);
        showTip(hovered, mx, my);
        canvas.style.cursor = hovered ? "pointer" : "grab";
      }
    }
    function up(e) {
      dragging = false; canvas.style.cursor = "grab";
      // 没怎么拖动 = 点按: 点到名人就开人物卡
      if (moved < 6 && e) {
        const [mx, my] = pos(e);
        const h = hitTest(mx, my);
        if (h && h.kind === "person") onSelectPerson(h);
      }
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { auto = true; }, 2500);
    }
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    canvas.addEventListener("pointerleave", () => { hovered = null; tip.style.display = "none"; });

    // 导出分享图 (朋友圈 4:5)
    function exportPNG(title, subtitle) {
      const EW = 1080, EH = 1350;
      const ec = document.createElement("canvas"); ec.width = EW; ec.height = EH;
      const g = ec.getContext("2d");
      g.fillStyle = "#0f1410"; g.fillRect(0, 0, EW, EH);
      g.fillStyle = K.ink; g.font = "bold 52px " + FONT; g.textAlign = "center";
      g.fillText("AI 意识形态光谱", EW / 2, 90);
      g.fillStyle = K.muted; g.font = "26px " + FONT;
      g.fillText("梗皮理论骨 · 你在哪个宫格", EW / 2, 135);
      // 把当前 3D 画面缩放绘入
      const chartSize = 900, ox = (EW - chartSize) / 2, oy = 170;
      g.save();
      g.translate(ox, oy);
      g.fillStyle = K.surface;
      const rr = 24; g.beginPath();
      g.moveTo(rr, 0); g.arcTo(chartSize, 0, chartSize, chartSize, rr);
      g.arcTo(chartSize, chartSize, 0, chartSize, rr); g.arcTo(0, chartSize, 0, 0, rr);
      g.arcTo(0, 0, chartSize, 0, rr); g.fill();
      g.scale(chartSize / W, chartSize / H);
      g.drawImage(canvas, 0, 0, W, H);
      g.restore();
      // 底部信息
      const by = oy + chartSize + 60;
      if (title) { g.fillStyle = C.user; g.font = "bold 46px " + FONT; g.fillText(title, EW / 2, by); }
      if (subtitle) { g.fillStyle = K.sub; g.font = "26px monospace"; g.fillText(subtitle, EW / 2, by + 50); }
      g.fillStyle = K.muted; g.font = "24px " + FONT;
      g.fillText("🐸 长按识别 · 来测你的坐标", EW / 2, EH - 50);
      return ec.toDataURL("image/png");
    }

    function destroy() {
      destroyed = true; cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      clearTimeout(idleTimer);
    }

    resize(); loop();
    const onResize = () => resize();
    window.addEventListener("resize", onResize);
    const origDestroy = destroy;
    destroy = function () { window.removeEventListener("resize", onResize); origDestroy(); };

    return { exportPNG, destroy, setView: (y, p) => { yaw = y; pitch = p; auto = false; } };
  }

  const api = { render, PEOPLE, COLORS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Spectrum3D = api;
})(typeof window !== "undefined" ? window : globalThis);