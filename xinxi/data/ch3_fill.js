/* ============================================================
 * ch3_fill.js — 章节测试三（Word）缺题补录
 * 来源：H学长《章节测试三-有答案.pdf》核对，2026-12-27
 * 原卷：单选60题 + 多选20题；主题库 questions.js 漏录单选第13、53题。
 * 本文件在 questions.js 之后、app.js 之前加载，向 window.QB 追加。
 * ============================================================ */
(function () {
  try {
    window.QB = window.QB || [];
    window.QB.push(
      {
        ch: "word",
        src: "章节测试三·Word",
        type: "single",
        no: 13,
        stem: "正确进入Word 2010 的方法是（）。",
        opts: [
          "A. 在开始菜单中指向“所有程序”级联菜单，然后执行 Microsoft Office → Microsoft Word 2010 命令，即可启动Word 2010",
          "B. 双击桌面上已存在的 Microsoft Word 文档图标",
          "C. 若Office 2010 快捷工具栏在屏幕上，直接单击工具栏中的 Microsoft Office Word 2010 按钮即可",
          "D. 以上方法都行"
        ],
        ans: "D",
        exp: "三种方式都可以启动 Word 2010：①开始菜单“所有程序”中的 Word 2010 命令；②双击已有的 Word 文档图标；③单击快捷工具栏中的 Word 按钮。",
        id: "q508"
      },
      {
        ch: "word",
        src: "章节测试三·Word",
        type: "single",
        no: 53,
        stem: "在Word 2010 中，超链接在（）选项卡下。",
        opts: [
          "A. 开始",
          "B. 插入",
          "C. 页面布局",
          "D. 审阅"
        ],
        ans: "B",
        exp: "“插入”选项卡的“链接”组中有“超链接”命令，快捷键为 Ctrl+K。",
        id: "q509"
      }
    );

    // 勘误：单选第42题（id=q120）原资料答案标 D 有误，按 Word 实际功能应为 B（定位/转到）
    var q42 = window.QB.filter(function (q) { return q.id === "q120"; })[0];
    if (q42) {
      q42.ans = "B";
      q42.exp = "应选 B。要直接跳到第25页编辑，应使用“开始”选项卡→“编辑”组→“查找”下拉中的“转到（定位）”命令（快捷键 Ctrl+G 或 F5），输入页码即可定位；“替换”（Ctrl+H）用于批量替换内容，不能按页码快速跳转。原资料答案 D 有误。";
    }
  } catch (e) {
    if (window && window.console) console.error("ch3_fill.js 加载失败：", e);
  }
})();
