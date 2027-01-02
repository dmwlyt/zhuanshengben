/* ============================================================
 * ch6_fill.js — 章节测试六（计算机网络）补全与修复
 * 来源：H学长《章节测试六-讲解版》，2026-12-27
 * 原卷：单选40(1分) + 多选20(2分) + 填空10(2分) = 100。
 * 主题库：缺单选第24题、填空第3-6题；多选2/3/17选项残缺；
 *         多选14答案乱序 DB 规范为 BD；旧填空题干把答案印在横线上，重写为空格题干。
 * ============================================================ */
(function () {
  try {
    window.QB = window.QB || [];
    var tpl = window.QB.filter(function (q) { return q.id === "q304"; })[0] || {};
    var SRC = tpl.src || "章节测试六·计算机网络";
    var CH = tpl.ch || "network";

    function byId(id) { return window.QB.filter(function (q) { return q.id === id; })[0]; }
    function setOpts(id, opts) { var q = byId(id); if (q) q.opts = opts; }

    /* ---- 多选残缺选项补全 ---- */
    setOpts("q344", [ // 多选第2题 ABC
      "A. 星型结构的中心站发生故障时，会导致整个网络停止工作",
      "B. 环形结构网络上的设备是串在一起的",
      "C. 总线结构网络中，若某台工作站故障，一般不影响整个网络的正常工作",
      "D. 树型结构的数据采用单级传输，故系统响应速度较快"
    ]);
    setOpts("q345", [ // 多选第3题 BC
      "A. 主机位全为 1",
      "B. 主机位全为 0",
      "C. 网络位全为 1",
      "D. 网络位全为 0"
    ]);
    setOpts("q359", [ // 多选第17题 BCD
      "A. 物理层",
      "B. 传输层",
      "C. 网络层",
      "D. 会话层"
    ]);
    var q14 = byId("q356"); // 多选第14题，原答案 DB，判分虽排序兼容，统一规范为 BD
    if (q14) q14.ans = "BD";

    /* ---- 旧填空题干去掉横线上泄露的答案（答案仍在 ans） ---- */
    var blankStem = {
      q363: "能实现模拟信号与数字信号转换的设备是____。",
      q364: "作为 Internet 最基本的协议，TCP/IP 协议将网络的功能划分为____个层次。",
      q365: "物理层位于 OSI 参考模型的最底层，所传输数据的单位是____。",
      q366: "在 OSI 参考模型中，数据链路层负责在各相邻节点间的线路上无差错地传送以____为单位的数据。",
      q367: "Internet 的前身是____。",
      q368: "我国现有四大主干网络中，CERNET 是指____。"
    };
    Object.keys(blankStem).forEach(function (id) {
      var q = byId(id);
      if (q) q.stem = blankStem[id];
    });
    var ansFix = {
      q363: "调制解调器（Modem）",
      q364: "4",
      q365: "比特（比特流）",
      q367: "ARPANET（阿帕网）"
    };
    Object.keys(ansFix).forEach(function (id) { var q = byId(id); if (q) q.ans = ansFix[id]; });

    /* ---- 幂等补题 ---- */
    function exists(type, no) {
      return window.QB.some(function (q) {
        return (q.src || "").indexOf("章节测试六") === 0 && q.type === type && q.no === no;
      });
    }
    function push(o) { window.QB.push(Object.assign({ ch: CH, src: SRC }, o)); }

    if (!exists("single", 24)) push({
      type: "single", no: 24, id: "q515", ans: "D",
      stem: "计算机网络是按照（ ）相互通信的。",
      opts: [
        "A. 信息交换方式",
        "B. 传输装置",
        "C. 分类标准",
        "D. 网络协议"
      ],
      exp: "网络协议是计算机之间通信必须遵守的规则和约定，计算机网络按网络协议进行通信。"
    });

    var blanks = [
      [3, "q516", "资源子网提供访问网络和处理数据的能力，由____、终端控制器和终端组成。", "主机"],
      [4, "q517", "____技术可以通过一个公用网络（通常是因特网）建立临时、安全的连接，是一条穿过混乱的公用网络的安全、稳定的隧道。", "VPN（虚拟专用网络）"],
      [5, "q518", "OSI/ISO 参考模型中的物理层和数据链路层，对应 TCP/IP 协议中的____。", "网络接口层"],
      [6, "q519", "三网合一是指通信网络、____和有线电视网络三类网络，正逐渐向单一的统一 IP 网络发展。", "计算机网络"]
    ];
    blanks.forEach(function (b) {
      if (!exists("blank", b[0])) push({
        type: "blank", no: b[0], id: b[1], stem: b[2], ans: b[3], exp: ""
      });
    });
  } catch (e) {
    if (window && window.console) console.error("ch6_fill.js 加载失败：", e);
  }
})();
