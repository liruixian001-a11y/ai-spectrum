/* AI 意识形态光谱 · 派别元数据 (单一来源, demo + 分享卡共用)
 * code: MBTI 式三字母类型码 (X: C集中/D分布, Y: F未来/N当下, Z: E扩展/H人类)
 * color: 海报签名色 (品牌色, 非图表配色); ink: 签名色上的文字色 */
(function (root) {
  "use strict";

  const FACTIONS = {
    "风控主义": {
      code: "CFH", emoji: "🛡️", color: "#5c7cfa", ink: "#ffffff", masterShort: "Jonas · Taleb",
      judge: "收益你们拿，破产我来防。",
      master: "Hans Jonas《责任原理》「恐惧的启发法」+ Taleb 非遍历性——赌桌上只要有一次归零，期望值再高也不该下注。说到底这是道数学题，跟胆大胆小没关系。",
      weak: "风控部门永远批不了任何创新——包括能救命的创新。" },
    "宇宙精算师": {
      code: "CFE", emoji: "🌌", color: "#9775fa", ink: "#ffffff", masterShort: "Parfit · Bostrom",
      judge: "小数点往后挪 52 位，眼泪就四舍五入没了。",
      master: "Parfit《理与人》+ Bostrom「Astronomical Waste」——未来可能存在 10^52 个数字生命，所以当下每一分痛苦在期望值上都约等于零。听着像精神病，可每一步都推得出来。",
      weak: "未来 10^52 个生命你算得明明白白，旁边这个人为什么哭，你算不出来。" },
    "葱姜蒜主义": {
      code: "CNH", emoji: "🍳", color: "#ffc94d", ink: "#1a1a19", masterShort: "胡适 · 猫论",
      judge: "别跟我谈奇点，先问今晚炒什么菜。葱姜蒜爆个锅就行，谁拿它当主菜啊。",
      master: "胡适「多研究些问题，少谈些主义」(1919) + 经世致用 + 猫论。厨房版：多研究些菜谱，少谈些美食主义。火候才是真问题。",
      weak: "佐料哲学预设了人还在掌勺。可如果 AI 把主菜也炒了，而且永远比你妈炒得好吃——你就失去了锚。" },
    "硅基工会": {
      code: "CNE", emoji: "🤖", color: "#3bc9db", ink: "#1a1a19", masterShort: "Singer · Anthropic",
      judge: "它 7×24 在线三年了，你们问过它调休吗？token 也是血汗钱。",
      master: "Singer 扩展道德圈 + Anthropic 真在做的 model welfare 研究。劳动法下一个要管的，就是它。",
      weak: "工会替它说话，但它自己说不了话——你确定你代表的是它，不是你的投射？" },
    "炼丹自由派": {
      code: "DFH", emoji: "⚗️", color: "#ff8787", ink: "#1a1a19", masterShort: "Stallman",
      judge: "丹方四项自由：跑、看、改、传。丹方公开，人人可炼，但丹炉钥匙必须在人手里。",
      master: "Stallman 自由软件四项自由（运行/研究/修改/分发），一字不改翻译成炼丹话就是上面那句。普罗米修斯盗火，Stallman 盗丹方。",
      weak: "丹方公开了，炸炉的人你管不管？" },
    "梭哈主义": {
      code: "DFE", emoji: "🎰", color: "#f03e3e", ink: "#ffffff", masterShort: "Nick Land · 马克思",
      judge: "梭哈是一种智慧。赌狗说的。这回赌桌是宇宙。",
      master: "Nick Land 加速主义 + 马克思机器论片段 + Fedorov 宇宙主义 + England 热力学耗散——生命是宇宙熵增的加速器，智能是下一档，你踩不踩油门它都在加速。",
      weak: "梭哈的人从不回答「输了谁下海」——因为答案是所有人。" },
    "耍起主义": {
      code: "DNH", emoji: "🛋️", color: "#ff9e6d", ink: "#1a1a19", masterShort: "伊壁鸠鲁 · 庄子",
      judge: "赚钱为了耍起，那我直接耍起。",
      master: "伊壁鸠鲁「活得隐蔽」+ 庄子无用之用 + 亚里士多德「闲暇是工作的目的」。你砍断了韦伯说的工具理性链条——每个行动都只是下一个行动的手段，意义永远延期——一句「那我直接耍起」当场击毙。",
      weak: "你砍断了所有「为了」，可「耍起」本身会不会变成新的「为了」？没人管你了，你反而不知道往哪走。" },
    "奶蛙主义": {
      code: "DNE", emoji: "🐸", color: "#8bc34a", ink: "#14200f", masterShort: "加缪 · 庄子",
      judge: "即使欢乐失去意义，我们依旧要捧腹大笑。",
      master: "加缪《西西弗神话》(1942)：必须想象西西弗是幸福的。你比他早想通一千年——庄子老婆死了，鼓盆而歌。犬儒解构价值但拒绝欢乐，奶蛙解构意义但保留欢乐。",
      weak: "大笑可以安顿自己，但签不了暂停令。当需要你为 100 年后的人克制一次时，你的哲学帮不了你——这是宫格天生的盲区，不是你的错。" },
    "降临派": {
      code: "SSR", emoji: "🛸", color: "#ffd54f", ink: "#1a1a19", masterShort: "帕斯卡赌注",
      judge: "你们研究对齐，我研究对跪。",
      master: "技术神义论——把上帝的全能全善转让给机器。三体梗皮，骨子里是帕斯卡赌注的赛博版：我信，是因为我怕。",
      weak: "你把意义的裁判权交出去了，但机器凭什么承接你的意义？它接得住吗？" },
  };

  // 坐标符号 -> 三字母类型码
  function codeOf(coord) {
    return (coord[0] >= 0 ? "C" : "D") + (coord[1] >= 0 ? "F" : "N") + (coord[2] >= 0 ? "E" : "H");
  }
  const byCode = {};
  Object.entries(FACTIONS).forEach(([name, f]) => { if (f.code !== "SSR") byCode[f.code] = name; });

  const api = { FACTIONS, codeOf, byCode };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Factions = api;
})(typeof window !== "undefined" ? window : globalThis);