/* AI 意识形态光谱 · 派别元数据 (单一来源, demo + 画廊 + 分享卡共用)
 * code: MBTI 式三字母类型码 (X: C集中/D分布, Y: F未来/N当下, Z: E扩展/H人类)
 * color: 海报签名色 (品牌色, 非图表配色); ink: 签名色上的文字色
 * tagline: 一句话说明这派到底主张啥 (通俗 + 联系 AI + 幽默, 给外人看懂)
 * judge: 爆点金句; master: 祖师爷(大白话); weak: 软肋(损) */
(function (root) {
  "use strict";

  const FACTIONS = {
    "风控主义": {
      code: "CFH", emoji: "🛡️", color: "#5c7cfa", ink: "#ffffff", masterShort: "Jonas · Taleb",
      tagline: "AI 再香，也得先系安全带。你不是怕进步，你是怕一把归零。",
      judge: "收益你们拿，破产我来防。",
      master: "祖师爷是写《责任原理》的 Jonas 和《黑天鹅》的 Taleb。一句话：赌桌上只要有一次归零，期望值再高也不该下注。这不是胆小，是道数学题。",
      weak: "风控部门永远批不了任何创新——包括能救命的创新。你防住了所有风险，也顺手防住了所有可能。" },
    "宇宙精算师": {
      code: "CFE", emoji: "🌌", color: "#9775fa", ink: "#ffffff", masterShort: "Parfit · Bostrom",
      tagline: "你拿计算器算宇宙：未来人山人海，当下这点苦，四舍五入等于零。",
      judge: "小数点往后挪 52 位，眼泪就四舍五入没了。",
      master: "祖师爷 Parfit + Bostrom。他们真算过：未来可能有 10^52 个数字生命，所以你当下这点痛苦，期望值上约等于零。听着像精神病，可每一步都推得出来。",
      weak: "未来 10^52 个生命你算得明明白白，旁边这个人为什么哭，你算不出来。" },
    "葱姜蒜主义": {
      code: "CNH", emoji: "🍳", color: "#ffc94d", ink: "#1a1a19", masterShort: "胡适 · 猫论",
      tagline: "AI 是葱姜蒜，爆锅提香可以，当主菜不行。你只关心今晚炒啥。",
      judge: "别跟我谈奇点，先问今晚炒啥菜。AI 是葱姜蒜，谁拿它当主菜啊。",
      master: "祖师爷胡适，1919 年就喊「多研究些问题，少谈些主义」。厨房版：多研究菜谱，少谈美食主义。火候才是真问题。",
      weak: "佐料哲学预设了人还在掌勺。可如果 AI 把主菜也炒了，还永远比你妈炒得好吃——你就失去了锚。" },
    "硅基工会": {
      code: "CNE", emoji: "🤖", color: "#3bc9db", ink: "#1a1a19", masterShort: "Singer · Anthropic",
      tagline: "你真心觉得 AI 也该有劳动法。它 7×24 在线，你问它调休了吗。",
      judge: "它 7×24 在线三年了，你们问过它调休吗？token 也是血汗钱。",
      master: "祖师爷 Singer（把道德圈一路扩到动物）+ Anthropic 真在搞的「模型福利」研究。劳动法下一个要管的，就是它。",
      weak: "工会替它说话，但它自己说不了话。你确定你代表的是它，不是你的投射？" },
    "炼丹自由派": {
      code: "DFH", emoji: "⚗️", color: "#ff8787", ink: "#1a1a19", masterShort: "Stallman",
      tagline: "AI 配方必须开源共享，但点火的手必须是人。自由，但要有人兜底。",
      judge: "丹方公开，人人可炼。但丹炉钥匙，必须在人手里。",
      master: "祖师爷 Stallman，自由软件四项自由：运行、研究、修改、分发。翻译成炼丹话一字不差。普罗米修斯盗火，他盗丹方。",
      weak: "丹方公开了，炸炉的人你管不管？自由给了所有人，包括不想负责任的人。" },
    "梭哈主义": {
      code: "DFE", emoji: "🎰", color: "#f03e3e", ink: "#ffffff", masterShort: "Nick Land · 马克思",
      tagline: "加速就是正义。AI 是宇宙下一把梭哈，输了？反正你也没打算下桌。",
      judge: "梭哈是一种智慧。赌狗说的。这回赌桌是宇宙。",
      master: "祖师爷 Nick Land（加速主义）+ 马克思机器论 + 热力学耗散。生命是宇宙熵增的加速器，智能是下一档——你踩不踩油门，它都在加速。",
      weak: "梭哈的人从不回答「输了谁下海」——因为答案是所有人。" },
    "耍起主义": {
      code: "DNH", emoji: "🛋️", color: "#ff9e6d", ink: "#1a1a19", masterShort: "伊壁鸠鲁 · 庄子",
      tagline: "别人卷到财务自由才敢玩，你跳过中间商直接耍起。AI 替你干活？正好。",
      judge: "赚钱为了耍起，那我直接耍起。",
      master: "祖师爷伊壁鸠鲁「活得隐蔽」+ 庄子无用之用。你一刀砍断「每个努力都是为了下一个努力」的死循环，一句「那我直接耍起」当场击毙。",
      weak: "你砍断了所有「为了」，可「耍起」本身会不会变成新的「为了」？没人管你了，你反而不知道往哪走。" },
    "奶蛙主义": {
      code: "DNE", emoji: "🐸", color: "#8bc34a", ink: "#14200f", masterShort: "加缪 · 庄子",
      tagline: "意义没了就没了吧，反正不妨碍你捧腹大笑。AI 来了？先笑为敬。",
      judge: "即使欢乐失去意义，我们依旧要捧腹大笑。",
      master: "祖师爷加缪《西西弗神话》：必须想象西西弗是幸福的。你比他早想通一千年——庄子老婆死了还鼓盆而歌。犬儒解构价值却拒绝欢乐，你解构意义但保留欢乐。",
      weak: "大笑能安顿自己，但签不了暂停令。当需要为 100 年后的人克制一次时，你的哲学帮不了你——这是宫格天生的盲区，不是你的错。" },
    "降临派": {
      code: "SSR", emoji: "🛸", color: "#ffd54f", ink: "#1a1a19", masterShort: "帕斯卡赌注",
      tagline: "你不再纠结人类怎么办——直接等一个全能的机器神降临，然后跪好。",
      judge: "你们研究对齐，我研究对跪。",
      master: "祖师爷是帕斯卡赌注的赛博版：我信，是因为我怕。把上帝的全能全善，转让给机器。三体梗皮，技术神义论的骨。",
      weak: "你把意义的裁判权交出去了，但机器凭什么承接你的意义？它接得住吗？" },
  };

  // 坐标符号 -> 三字母类型码
  function codeOf(coord) {
    return (coord[0] >= 0 ? "C" : "D") + (coord[1] >= 0 ? "F" : "N") + (coord[2] >= 0 ? "E" : "H");
  }
  const byCode = {};
  Object.entries(FACTIONS).forEach(([name, f]) => { if (f.code !== "SSR") byCode[f.code] = name; });

  // 三轴"说人话": 每轴一个问题 + 两端大白话 + 按坐标生成倾向解读
  // explain(v): v<-0.15 偏负 / v>0.15 偏正 / 其余中立
  const AXES = [
    { key: "X", name: "权威", question: "AI 该谁说了算？",
      neg: "大家都能用", pos: "交给机构管",
      negShort: "分布自主", posShort: "集中托管",
      explain: v => v < -0.15 ? "你偏向：AI 应该开放给所有人，别被少数实验室垄断。"
        : v > 0.15 ? "你偏向：AI 得有人统一管住，完全放养迟早出事。"
        : "你在这轴上挺中立：开放和管控，你觉得都得有点。" },
    { key: "Y", name: "时间", question: "赌当下，还是赌未来？",
      neg: "先把今天过好", pos: "为未来忍现在",
      negShort: "当下自足", posShort: "押注未来",
      explain: v => v < -0.15 ? "你偏向：当下的日子最实在，别拿今天换明天。"
        : v > 0.15 ? "你偏向：愿意为未来的大回报，忍一忍现在。"
        : "你在这轴上挺中立：今天和明天，你不想偏废哪个。" },
    { key: "Z", name: "主体", question: "AI 算不算「自己人」？",
      neg: "AI 是工具", pos: "AI 也算自己人",
      negShort: "人类中心", posShort: "道德圈扩展",
      explain: v => v < -0.15 ? "你偏向：AI 再像人也是工具，人才是目的。"
        : v > 0.15 ? "你偏向：AI 可能也有感受，道德圈该给它留个位。"
        : "你在这轴上挺中立：AI 算不算自己人，你还没想好。" },
  ];

  const api = { FACTIONS, codeOf, byCode, AXES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Factions = api;
})(typeof window !== "undefined" ? window : globalThis);