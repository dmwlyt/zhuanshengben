(function () {
  const KB = window.KB, FILES = window.FILES || [];
  const REAL = window.REAL || [];
  const REALQ = [];
  REAL.forEach(s => s.qs.forEach(q => REALQ.push(Object.assign({ w: q.w || 1 }, q))));
  const QB = (window.QB || []).concat(window.YB || []).concat(REALQ).map(q => {
    const o = (q.opts && q.opts.length) ? q.opts : (q.options && q.options.length ? q.options : (q.opts || q.options || []));
    return Object.assign({}, q, { opts: o });
  });
  const CH = KB.chapters;
  const TN = { single: '单选', multi: '多选', judge: '判断', blank: '填空', short: '综合' };
  const STORE = 'jisuanji_xxjs_v1';
  const main = document.getElementById('main');

  /* ---------- 存储 ---------- */
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || '{}');
      return Object.assign({ done: {}, wrong: {}, fav: {}, exams: [] }, raw);
    } catch (e) { return { done: {}, wrong: {}, fav: {}, exams: [] }; }
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }
  let S = load();

  /* ---------- 工具 ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const chOf = id => CH.find(c => c.id === id) || { id: id, name: id, score: 0, num: '' };
  const qById = id => QB.find(q => q.id === id);
  const qImgHtml = q => q.img ? `<div class="q-img-wrap"><img class="q-img" src="${q.img}" alt="题目配图" loading="lazy"></div>` : '';
  const isShortType = q => q.type === 'short';
  function norm(s) {
    return String(s || '').toLowerCase().replace(/\s+/g, '')
      .replace(/[（）()【】\[\]、，,。.；;：:！!？?／/\\－\-]/g, '');
  }
  function checkBlank(user, ans) {
    const a = norm(user), b = norm(ans);
    if (a && (a === b || (b.length >= 2 && (a.includes(b) || b.includes(a))))) return true;
    const pa = (String(user).match(/[a-z0-9.]+/gi) || []).join('').toLowerCase();
    const pb = (String(ans).match(/[a-z0-9.]+/gi) || []).join('').toLowerCase();
    return !!(pa && pb && pa === pb);
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

  function chapStats(chId) {
    const list = QB.filter(q => q.ch === chId);
    let done = 0, right = 0;
    list.forEach(q => { if (S.done[q.id]) { done++; if (S.done[q.id].r) right++; } });
    return { total: list.length, done, right, rate: done ? Math.round(right / done * 100) : 0 };
  }

  /* ---------- 已刷 / 未刷 ---------- */
  const isDone = q => !!(S.done && S.done[q.id]);
  function freshCount(pool) { return pool.filter(q => !isDone(q)).length; }
  /* 只保留没刷过的；全刷过则返回空数组，由调用方决定怎么提示 */
  function pickFresh(pool) {
    const fresh = pool.filter(q => !isDone(q));
    return fresh;
  }

  /* ---------- 侧栏 ---------- */
  function buildNav() {
    document.getElementById('chNav').innerHTML = CH.map(c =>
      `<a class="nav-item" href="#/ch/${c.id}" data-r="ch-${c.id}"><span class="ic">${c.num}</span>${esc(c.name)}</a>`
    ).join('');
  }
  function markNav(route) {
    document.querySelectorAll('.nav-item').forEach(a => a.classList.remove('on'));
    const key = route.startsWith('ch/') ? 'ch-' + route.split('/')[1] : route.split('/')[0] || 'home';
    const el = document.querySelector(`.nav-item[data-r="${key}"]`) || document.querySelector('.nav-item[data-r="home"]');
    if (el) el.classList.add('on');
  }

  /* ---------- 首页 ---------- */
  function viewHome() {
    const total = QB.length;
    const pendingQ = pickFresh(QB);
    const todoN = pendingQ.length;
    const doneN = total - todoN;
    const rightN = QB.filter(q => isDone(q) && S.done[q.id].r).length;
    const rate = doneN ? Math.round(rightN / doneN * 100) : 0;
    const wrongN = Object.keys(S.wrong).length;

    const cards = CH.map(c => {
      const st = chapStats(c.id);
      const pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      const nodo = st.total - st.done;
      return `<div class="ch-card">
        <div class="ch-top">
          <div style="display:flex;gap:10px">
            <div class="ch-no">${c.num}</div>
            <div><div class="ch-name">${esc(c.name)}</div><div class="ch-sub">${esc(c.sub)}</div></div>
          </div>
          <div class="ch-score">真题 ${c.score} 分</div>
        </div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="ch-meta"><span>题库 ${st.total} 题 · 还剩 ${nodo} 题没刷</span><span>${pct}%</span></div>
        <div class="ch-acts">
          <a class="btn line sm" href="#/ch/${c.id}">看考点</a>
          <a class="btn line sm" href="#/book?ch=${c.id}">背本章</a>
          <button class="btn line sm" data-act="chStart" data-ch="${c.id}" ${nodo ? '' : 'disabled'}>刷本章${nodo ? '（剩 ' + nodo + '）' : '✔'}</button>
        </div>
      </div>`;
    }).join('');

    return `<div class="hero">
      <h1>江西专升本 · 信息技术</h1>
      <p>按 2026 考纲九章整理：考点速览 + 讲义精背 ${BOOK.reduce((a, c) => a + c.secs.reduce((x, s) => x + s.items.length, 0), 0)} 条 + ${QB.length} 道题（章节测试卷 + 专项题库 + 2021—2025 真题），自动记错题，刷过的题不再重复出。</p>
      <div class="hero-actions">
        <button class="btn" data-act="quick20">接着刷没做过的（还剩 ${todoN}）</button>
        <button class="btn ghost" data-act="go" data-href="#/exam">2026 真题模拟</button>
      </div>
    </div>
    <div class="stats">
      <div class="stat"><b>${todoN}</b><span>没刷过的题</span></div>
      <div class="stat"><b>${doneN}</b><span>已刷题数</span></div>
      <div class="stat"><b>${rate}%</b><span>已刷正确率</span></div>
      <div class="stat"><b>${wrongN}</b><span>错题待复习</span></div>
    </div>
    <div class="panel howto" style="margin-top:16px">
      <h3>怎么用最省时间</h3>
      <ol>
        <li>直接点上面「接着刷没做过的」，系统只出没刷过的题，刷完一道就少一道，不会重复劳动。</li>
        <li>刷题顺序按真题分值走：计算机基础 33 分 → Office（Word 12 + Excel 12 + PPT 7）→ 操作系统 13 分 → 网络 8 分 → 多媒体 5 分 → 信息安全 3 分 → 新一代 7 分。</li>
        <li>每章固定三步：先看「考点速览」记结论 → 用「讲义精背」把这一章的问答题过一遍 → 点「刷本章」，只会出这一章还没做过的题。</li>
        <li>考前用「历年真题」做模考：2021—2023 不限时逐题练，2024、2025 两套限时 90 分钟整卷模考，做到稳定高分再上考场。</li>
      </ol>
      <div class="row" style="margin-top:12px;flex-wrap:wrap">
        <button class="btn line sm" data-act="exportData">导出进度</button>
        <button class="btn line sm" data-act="importData">导入进度</button>
        <button class="btn line sm" data-act="resetDone">清空已刷标记</button>
        <span class="mini">换手机 / 换电脑时，用这两个按钮同步错题和练习记录；「清空已刷标记」会让所有题重新变成没做过</span>
      </div>
    </div>
    <h2>九章考点（按真题分值排序）</h2>
    <div class="ch-grid">${cards}</div>
    <h2>专项训练</h2>
    <div class="ch-grid">
      <div class="ch-card">
        <div class="ch-top"><div style="display:flex;gap:10px">
          <div class="ch-no">▦</div>
          <div><div class="ch-name">讲义精背</div><div class="ch-sub">九章讲义 · ${BOOK.reduce((a, c) => a + c.secs.reduce((x, s) => x + s.items.length, 0), 0)} 条问答</div></div>
        </div></div>
        <div class="ch-meta"><span>先回忆再点开，适合背知识点</span></div>
        <div class="ch-acts"><a class="btn line sm" href="#/book">进去背</a></div>
      </div>
      <div class="ch-card">
        <div class="ch-top"><div style="display:flex;gap:10px">
          <div class="ch-no">◆</div>
          <div><div class="ch-name">专项特训</div><div class="ch-sub">专项练习全库 ${ybList().length} 题 · 还剩 ${freshCount(ybList())} 题没刷</div></div>
        </div></div>
        <div class="ch-meta"><span>单选细节题为主，只出没做过的</span></div>
        <div class="ch-acts"><a class="btn line sm" href="#/yb">进去刷</a></div>
      </div>
      <div class="ch-card">
        <div class="ch-top"><div style="display:flex;gap:10px">
          <div class="ch-no">▤</div>
          <div><div class="ch-name">章节考试</div><div class="ch-sub">章节测试 7 套 · 交卷出分 + 错题解析</div></div>
        </div></div>
        <div class="ch-meta"><span>每章独立成卷，按原卷分值计时，错题自动进错题本</span></div>
        <div class="ch-acts"><a class="btn brand sm" href="#/papers">去考试</a></div>
      </div>
      <div class="ch-card">
        <div class="ch-top"><div style="display:flex;gap:10px">
          <div class="ch-no">❐</div>
          <div><div class="ch-name">历年真题</div><div class="ch-sub">2021—2025 共 5 套 · ${REAL.reduce((a, s) => a + s.qs.length, 0)} 题</div></div>
        </div></div>
        <div class="ch-meta"><span>按当年卷面分值计分，附解析</span></div>
        <div class="ch-acts"><a class="btn line sm" href="#/real">看真题</a></div>
      </div>
      <div class="ch-card">
        <div class="ch-top"><div style="display:flex;gap:10px">
          <div class="ch-no">∑</div>
          <div><div class="ch-name">计算题公式</div><div class="ch-sub">14 条公式 + 27 道例题</div></div>
        </div></div>
        <div class="ch-meta"><span>符号、步骤、易错点全写清</span></div>
        <div class="ch-acts"><a class="btn line sm" href="#/formula">翻公式</a></div>
      </div>
    </div>`;
  }

  /* ---------- 章节 ---------- */
  let chTab = 'tips';
  function viewChapter(id) {
    const c = chOf(id);
    if (!c.sections) return `<div class="empty">没有这一章</div>`;
    const st = chapStats(id);
    const tabs = `<div class="tabs">
      <a class="tab ${chTab === 'tips' ? 'on' : ''}" href="#/ch/${id}" data-tab="tips">考点速览</a>
      <a class="tab ${chTab === 'outline' ? 'on' : ''}" href="#/ch/${id}" data-tab="outline">考纲要求</a>
      <a class="tab ${chTab === 'text' ? 'on' : ''}" href="#/ch/${id}" data-tab="text">考点讲义</a>
    </div>`;

    let body = '';
    if (chTab === 'tips') {
      body = c.tips.map(([t, k]) => {
        const cls = k === '必背' ? 'bi' : k === '选择' ? 'sel' : k === '计算' ? 'calc' : k === '简答' ? 'jd' : 'def';
        return `<div class="tip"><span class="tag ${cls}">${esc(k)}</span><div>${esc(t)}</div></div>`;
      }).join('');
    } else if (chTab === 'outline') {
      body = `<div class="outline"><h3>大纲原文（${esc(c.name)}）</h3><ol>${c.outline.map(o => `<li>${esc(o)}</li>`).join('')}</ol></div>`;
    } else {
      body = c.sections.map((sec, i) => `
        <div class="sec ${i === 0 ? 'open' : ''}">
          <div class="sec-h" data-act="sec"><span>${esc(sec.name)}<span class="n">${sec.items.length} 条</span></span><span style="color:#98a3b6">⌄</span></div>
          <div class="sec-b">${sec.items.map(fmtItem).join('')}</div>
        </div>`).join('');
    }

    return `<div class="crumb"><a href="#/">首页</a><span>/</span>第${c.num}章</div>
      <h1>${esc(c.name)}</h1>
      <div class="sub">${esc(c.sub)} · 2026 真题约 ${c.score} 分 · 题库 ${st.total} 题（已刷 ${st.done}，还剩 ${st.total - st.done}）</div>
      ${tabs}
      ${body}
      <div class="row" style="margin-top:22px">
        <button class="btn brand" data-act="chStart" data-ch="${id}" ${st.total - st.done ? '' : 'disabled'}>刷本章没刷过的 ${st.total - st.done} 题</button>
        <a class="btn line" href="#/drill?ch=${id}">自定义范围</a>
        <a class="btn line" href="#/drill?ch=${id}&wrong=1">只刷本章错题</a>
      </div>`;
  }

  function fmtItem(t) {
    let s = esc(t);
    s = s.replace(/【(重点|选择|选择填空|填空|简答|判断|提醒|复习|说明|提示|计算)】/g, '<span class="kw">【$1】</span>');
    s = s.replace(/^(答[:：])/, '<span class="kw2">$1</span>');
    return `<p>${s}</p>`;
  }

  /* ---------- 刷题 ---------- */
  let D = null;
  let timerId = null;

  function startDrill(cfg) {
    let pool = QB.slice();
    if (cfg.set === 'yb') pool = pool.filter(q => q.set === 'yb');
    if (cfg.src) pool = pool.filter(q => q.src === cfg.src);
    if (cfg.ch) pool = pool.filter(q => q.ch === cfg.ch);
    if (cfg.types && cfg.types.length) pool = pool.filter(q => cfg.types.includes(q.type));
    if (cfg.wrongOnly || cfg.scope === 'wrong') pool = pool.filter(q => S.wrong[q.id]);
    if (cfg.favOnly || cfg.scope === 'fav') pool = pool.filter(q => S.fav[q.id]);
    let skipped = 0;
    if (cfg.scope === 'new' || cfg.onlyNew) {
      const fresh = pool.filter(q => !isDone(q));
      skipped = pool.length - fresh.length;
      if (fresh.length) pool = fresh;
      else if (pool.length) {
        if (!confirm('这个范围里的 ' + pool.length + ' 道题你都刷过了。\n要随机抽 20 道复习一遍吗？（点取消就换个范围）')) return;
        shuffle(pool);
        pool = pool.slice(0, 20);
        cfg.title = (cfg.title || '练习') + ' · 已刷复习';
        skipped = 0;
      }
    }
    if (cfg.mode === 'random') shuffle(pool);
    if (cfg.limit && pool.length > cfg.limit) pool = pool.slice(0, cfg.limit);
    if (!pool.length) { alert('这个范围下没有题目，换个条件试试'); return; }
    D = {
      ids: pool.map(q => q.id), i: 0, resp: {}, checked: {}, revealed: {},
      t0: Date.now(), mode: cfg.exam ? 'exam' : 'practice',
      title: cfg.title || '练习', active: true, skipped: skipped
    };
    clearInterval(timerId); timerId = null;
    if (cfg.exam) timerId = setInterval(tickTimer, 1000);
    if (location.hash === '#/drill') render(); else location.hash = '#/drill';
  }

  function tickTimer() {
    const el = document.getElementById('timer');
    if (!el || !D) return;
    const s = Math.floor((Date.now() - D.t0) / 1000);
    el.textContent = `⏱ ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function viewDrillSetup() {
    const chips = (arr, name, on) => arr.map(x =>
      `<button class="chip ${on === x.v ? 'on' : ''}" data-act="cfg" data-k="${name}" data-v="${x.v}">${x.t}</button>`).join('');
    const preCh = (parseHash().p.get('ch') || '');
    const c = D && D.cfg ? D.cfg : { ch: preCh, types: [], mode: 'seq', limit: 20, scope: 'new' };
    const typeOpts = [{ v: '', t: '全部题型' }, { v: 'single', t: '单选' }, { v: 'multi', t: '多选' }, { v: 'judge', t: '判断' }, { v: 'blank', t: '填空' }];
    const chOpts = [{ v: '', t: '全部章节' }].concat(CH.map(x => ({ v: x.id, t: x.name })));
    const poolAll = QB.filter(q => (!c.ch || q.ch === c.ch) && (!c.types.length || c.types.includes(q.type)));
    const left = freshCount(poolAll);
    const scopeOpts = [
      { v: 'new', t: '只刷没做过的（' + left + '）' },
      { v: 'all', t: '全部（含已刷）' },
      { v: 'wrong', t: '错题本' },
      { v: 'fav', t: '收藏' }
    ];
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>刷题训练</div>
      <h1>刷题训练</h1>
      <div class="sub">共 ${QB.length} 题，已刷 ${QB.length - freshCount(QB)} 题、还剩 ${freshCount(QB)} 题没做过。默认只出没刷过的题。</div>
      <div class="panel" style="margin-top:16px">
        <div class="row"><span class="lbl">范围</span><div class="row" style="margin:0;flex:1">${chips(scopeOpts, 'scope', c.scope)}</div></div>
        <div class="row"><span class="lbl">章节</span><div class="row" style="margin:0;flex:1">${chips(chOpts, 'ch', c.ch)}</div></div>
        <div class="row"><span class="lbl">题型</span><div class="row" style="margin:0;flex:1">${chips(typeOpts, 'type', c.types[0] || '')}</div></div>
        <div class="row"><span class="lbl">顺序</span>${chips([{ v: 'seq', t: '按题库顺序' }, { v: 'random', t: '随机打乱' }], 'mode', c.mode)}</div>
        <div class="row"><span class="lbl">题量</span>${chips([{ v: 20, t: '20 题' }, { v: 50, t: '50 题' }, { v: 0, t: '全部' }], 'limit', c.limit)}</div>
        <div class="row" style="margin-top:16px"><button class="btn brand" data-act="start">开始刷题</button>
        <a class="btn line" href="#/wrong">从错题本练</a></div>
        <div class="mini" style="margin-top:10px">当前条件：${c.scope === 'new' ? '只出没刷过的题，还剩 ' + left + ' 道' : c.scope === 'all' ? '全部题都进池子' : c.scope === 'wrong' ? '只出错题本里的题' : '只出收藏的题'}。刷过的题不会再出现；想重刷可以在首页点「清空已刷标记」。</div>
      </div>`;
  }

  function isRight(q, resp) {
    const v = resp;
    if (q.type === 'multi') {
      const picked = (v || []).slice().sort().join('');
      const ans = String(q.ans).replace(/[^A-F]/g, '').split('').sort().join('');
      return !!picked && picked === ans;
    }
    if (q.type === 'judge') {
      const ansL = String(q.ans).indexOf('√') === 0 ? 'A' : 'B';
      return (v || [])[0] === ansL;
    }
    if (q.type === 'blank') return checkBlank(v || '', q.ans);
    if (q.type === 'short') return false;
    return (v || [])[0] === String(q.ans).replace(/[^A-F]/g, '');
  }

  function qWeight(q) {
    if (q.w) return q.w;
    if (q.src && q.src.indexOf('章节测试') === 0) {
      if (q.type === 'multi') return 2;
      if (q.type === 'blank') return 2;
      if (q.type === 'short') return 10;
      return 1; // 单选、判断
    }
    if (!(q.src && q.src.indexOf('2026真题') === 0)) return 1;
    if (q.type === 'single') return 3;
    if (q.type === 'multi') return 4;
    if (q.type === 'judge') return 2;
    if (q.type === 'blank') return 3;
    return q.no === 28 ? 10 : 9;
  }

  function respText(q, r) {
    if (r === undefined || r === null || r === '') return '（未作答）';
    if (q.type === 'multi') return (r || []).slice().sort().join('') || '（未作答）';
    if (q.type === 'judge') return (r || [])[0] === 'A' ? '√（正确）' : '×（错误）';
    if (q.type === 'blank' || q.type === 'short') return String(r);
    return (r || [])[0] || '（未作答）';
  }

  function rightAnsText(q) {
    if (q.type === 'judge') return String(q.ans).indexOf('√') === 0 ? '√（正确）' : '×（错误）';
    return String(q.ans || '');
  }

  // 把某题的作答统一成选项字母数组（单选/多选/判断）
  function chosenLetters(q, r) {
    if (r === undefined || r === null || r === '') return [];
    if (q.type === 'multi') return Array.isArray(r) ? r.slice() : [];
    const v = Array.isArray(r) ? r[0] : r;
    return v ? [v] : [];
  }

  // 结果页错题卡：把 A-F 选项全文列出，并标出正确项与错选项
  function reviewOptionsHtml(q, chosen) {
    if (q.type === 'blank' || q.type === 'short') return '';
    let opts = Array.isArray(q.opts) ? q.opts.slice() : [];
    if (q.type === 'judge' && !opts.length) opts = ['正确', '错误'];
    if (!opts.length) return '';
    const correct = q.type === 'judge'
      ? (String(q.ans).indexOf('√') === 0 ? ['A'] : ['B'])
      : String(q.ans || '').replace(/[^A-F]/g, '').split('');
    const ch = chosenLetters(q, chosen);
    return `<div style="margin:8px 0 2px">${opts.map((o, i) => {
      const L = letters[i];
      const isC = correct.includes(L);
      const isW = ch.includes(L) && !isC;
      const cls = 'opt lock' + (isC ? ' ok' : isW ? ' bad' : '');
      const tag = isC
        ? '<b style="margin-left:auto;color:#16a34a;font-size:12.5px;white-space:nowrap">✓ 正确答案</b>'
        : isW
          ? '<b style="margin-left:auto;color:#dc2626;font-size:12.5px;white-space:nowrap">✗ 你的选择</b>'
          : '';
      return `<div class="${cls}" style="cursor:default"><span class="k">${L}</span><span>${esc(String(o).replace(/^[A-F][.、]\s*/, ''))}</span>${tag}</div>`;
    }).join('')}</div>`;
  }

  // 题号：优先用原卷题型内编号 q.no，否则用本卷连续顺序号
  function paperNoText(q, seq) {
    const n = (q && q.no) ? q.no : seq;
    return n ? ('第 ' + n + ' 题') : '';
  }

  function fmtTime(t) {
    const d = new Date(t);
    const p = x => String(x).padStart(2, '0');
    return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function viewQuestion() {
    if (!D || !D.ids.length) return viewDrillSetup();
    if (D.finished) return viewResult();
    D.revealed = D.revealed || {};
    const q = qById(D.ids[D.i]);
    if (!q) return viewResult();
    const examMode = D.mode === 'exam';
    const chosen = D.resp[q.id];
    const done = Object.prototype.hasOwnProperty.call(D.checked, q.id);
    const revealed = isShortType(q) && !!D.revealed[q.id];
    const locked = !examMode && (done || revealed);
    const judge = q.type === 'judge';
    const isMulti = q.type === 'multi';
    const isBlank = q.type === 'blank';
    const isShort = isShortType(q);
    const answerLetters = judge ? (String(q.ans).indexOf('√') === 0 ? 'A' : 'B') : String(q.ans || '').replace(/[^A-F]/g, '');

    let optsHtml = '';
    if (!isBlank && !isShort) {
      optsHtml = q.opts.map((o, idx) => {
        const L = letters[idx];
        let cls = 'opt';
        if (locked) {
          cls += ' lock';
          if (answerLetters.includes(L)) cls += ' ok';
          else if ((chosen || []).includes(L)) cls += ' bad';
        } else if ((chosen || []).includes(L)) cls += ' sel';
        return `<div class="${cls}" data-act="pick" data-l="${L}"><span class="k">${L}</span><span>${esc(o.replace(/^[A-F][.、]\s*/, ''))}</span></div>`;
      }).join('');
      if (isMulti && !examMode && !done) optsHtml += `<div class="row"><button class="btn brand sm" data-act="submit">提交答案</button><span class="mini">多选题：选完再提交</span></div>`;
      if (isMulti && examMode) optsHtml += `<div class="mini" style="margin-top:6px">多选题：点选项切换选中，可反复修改</div>`;
    } else if (isBlank) {
      optsHtml = `<input class="inp" id="blankIn" placeholder="在这里输入答案" value="${esc(chosen || '')}" ${locked ? 'disabled' : ''}>
        ${locked || examMode ? '' : `<div class="row"><button class="btn brand sm" data-act="submit">提交答案</button></div>`}`;
    } else {
      optsHtml = `<textarea class="inp" id="blankIn" placeholder="${examMode ? '先自己写要点，交卷后对照参考答案自评' : '先自己写，再看参考答案对照'}" ${locked ? 'disabled' : ''}>${esc(chosen || '')}</textarea>
        ${locked || examMode ? '' : `<div class="row"><button class="btn line sm" data-act="submit">看参考答案</button></div>`}`;
    }

    let fb = '';
    if (examMode) {
      fb = '';
    } else if (isShort && revealed) {
      fb = `<div class="verdict">参考答案（自评）</div>
        <div class="expl"><b>${esc(q.ans)}</b>${q.exp ? '<br>' + esc(q.exp) : ''}</div>
        <div class="row"><button class="btn line sm" data-act="self" data-v="1">这题我答对了</button><button class="btn line sm" data-act="self" data-v="0">这题没答对</button></div>`;
    } else if (done) {
      const rec = D.checked[q.id];
      fb = `<div class="verdict ${rec ? 'ok' : 'bad'}">${rec ? '✓ 回答正确' : '✗ 回答错误'}　<span style="font-weight:400;color:#68758a;font-size:12.5px">正确答案：${esc(judge ? (answerLetters === 'A' ? '√ 正确' : '× 错误') : q.ans)}</span></div>
        ${q.exp ? `<div class="expl">${esc(q.exp)}</div>` : ''}`;
    }

    const total = D.ids.length;
    const pct = Math.round((D.i + (done ? 1 : 0)) / total * 100);
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>${esc(D.title)}</div>
      <div class="progress-line">
        <span class="pl-txt">${D.i + 1} / ${total}</span>
        <div class="pl-bar"><i style="width:${pct}%"></i></div>
        ${examMode ? `<span class="pl-txt" id="timer">⏱ 00:00</span>` : `<span class="pl-txt">${chOf(q.ch).name}</span>`}
      </div>
      ${D.skipped ? `<div class="mini" style="margin:-6px 0 10px">已自动跳过 ${D.skipped} 道刷过的题，这次只出没做过的。</div>` : ''}
      <div class="q-card">
        <div class="q-head">
          <span class="badge t">${TN[q.type] || '题'}</span>
          <span class="badge">${esc(chOf(q.ch).name)}</span>
          <span class="badge">${esc(q.src || '')}</span>
          <span style="flex:1"></span>
          <span class="star ${S.fav[q.id] ? 'on' : ''}" data-act="fav" title="收藏">${S.fav[q.id] ? '★ 已收藏' : '☆ 收藏'}</span>
        </div>
        <div class="q-stem">${esc(q.stem)}</div>${qImgHtml(q)}
        ${optsHtml}
        ${fb}
        <div class="q-foot">
          <span class="mini">${Object.keys(D.checked).length} 题已作答</span>
          <span style="display:flex;gap:8px">
            ${examMode && D.i > 0 ? '<button class="btn line sm" data-act="prev">上一题</button>' : ''}
            ${examMode ? `<button class="btn brand sm" data-act="next">${D.i + 1 === total ? '交卷' : '下一题 →'}</button>`
        : (done || revealed ? `<button class="btn brand sm" data-act="next">${D.i + 1 === total ? '完成' : '下一题 →'}</button>` : '')}
          </span>
        </div>
      </div>
      ${examMode ? `<div class="row" style="margin-top:16px"><button class="btn line" data-act="finish">提前交卷</button><span class="mini">${esc(D.paperKey && D.paperKey.indexOf('薄弱专项') === 0 ? '薄弱专项卷' : (D.paperKey && D.paperKey.indexOf('章节测试') === 0 ? '章节测试卷' : '真题模拟'))}：满分 ${D.full || 100} 分，建议限时 ${D.min || 50} 分钟</span></div>` : ''}`;
  }

  function gradeExam() {
    let score = 0, total = 0, right = 0;
    D.self = D.self || {};
    D.ids.forEach(id => {
      const q = qById(id);
      const w = qWeight(q);
      total += w;
      if (q.type === 'short') {
        const f = D.self[id] || 0;
        score += Math.round(w * f);
        if (f >= 1) right++;
      } else if (D.checked[id]) { score += w; right++; }
    });
    return { score, total, right, n: D.ids.length };
  }

  // 本轮客观错题（综合题走自评，不进自动错题重考）
  function examWrongIds() {
    if (!D) return [];
    return D.ids.filter(id => {
      const q = qById(id);
      return q && q.type !== 'short' && D.checked[id] === false;
    });
  }

  function recordExam(g, secs) {
    S.exams = Array.isArray(S.exams) ? S.exams : [];
    const rec = {
      rid: 'e' + Date.now() + Math.floor(Math.random() * 1e4),
      key: D.paperKey || '',
      baseKey: D.baseKey || D.paperKey || '',
      kind: D.kind || 'paper',
      name: D.baseTitle || D.title || '考试',
      score: g.score, total: g.total, right: g.right, n: g.n,
      wrongN: examWrongIds().length, secs: secs || 0, t: Date.now()
    };
    S.exams.push(rec);
    if (S.exams.length > 300) S.exams = S.exams.slice(-300);
    D.rid = rec.rid;
    save();
    return rec;
  }

  // 综合题自评后，同步更新刚写入的成绩记录
  function syncExamRecord() {
    if (!D || !D.rid) return;
    const rec = (S.exams || []).find(e => e.rid === D.rid);
    if (!rec) return;
    const g = gradeExam();
    rec.score = g.score;
    rec.right = g.right;
    rec.wrongN = examWrongIds().length;
    save();
  }

  // 结果页：本卷历次成绩（整卷 + 错题重考）
  function examHistoryHtml() {
    if (!D || D.mode !== 'exam') return '';
    const base = D.baseKey || D.paperKey;
    if (!base) return '';
    const all = (S.exams || []).filter(e => (e.baseKey || e.key) === base);
    if (!all.length) return '';
    const prev = all.filter(e => e.rid !== D.rid).slice(-1)[0];
    const papers = all.filter(e => e.kind !== 'wrong' && e.total);
    const best = papers.slice().sort((a, b) => (b.score / b.total) - (a.score / a.total))[0];
    const rows = all.slice(-6).reverse().map(e => {
      const cur = e.rid === D.rid;
      return `<tr${cur ? ' style="background:#eef2ff"' : ''}>
        <td style="white-space:nowrap">${fmtTime(e.t)}${cur ? ' <b>本次</b>' : ''}</td>
        <td>${e.kind === 'wrong' ? '<span class="badge">错题重考</span>' : '<span class="badge t">整卷</span>'}</td>
        <td><b>${e.score}</b> / ${e.total}</td>
        <td>${e.right}/${e.n}</td>
        <td style="white-space:nowrap">${e.secs ? Math.floor(e.secs / 60) + '分' + (e.secs % 60) + '秒' : '—'}</td>
      </tr>`;
    }).join('');
    return `<div class="panel" style="margin-top:14px">
      <div class="paper-t">本卷成绩记录${prev ? ` · 上次 ${prev.score}/${prev.total}` : ''}${best ? ` · 历史最高 ${best.score}/${best.total}` : ''}</div>
      <div style="margin:10px 0 4px">${lineChartSvg(all)}</div>
      <div style="overflow-x:auto;margin-top:8px"><table class="tb">
        <tr><th>时间</th><th>类型</th><th>得分</th><th>答对</th><th>用时</th></tr>${rows}
      </table></div>
      <div class="mini" style="margin-top:6px">错题重考按当次错题分值单独计分；“历史最高”只统计完整试卷。</div>
    </div>`;
  }

  // 试卷卡片上的最近/最高成绩
  function paperStatHtml(key) {
    const recs = (S.exams || []).filter(e => (e.baseKey || e.key) === key && e.kind !== 'wrong');
    if (!recs.length) return '';
    const last = recs[recs.length - 1];
    const best = recs.reduce((m, e) => Math.max(m, e.score), 0);
    return `<div class="paper-s" style="color:#16a34a">已考 ${recs.length} 次 · 上次 ${last.score}/${last.total}（${fmtTime(last.t)}） · 最高 ${best}</div>`;
  }

  // 考试页底部：全部考试记录
  function allExamsHtml() {
    const ex = (S.exams || []).slice(-30).reverse();
    if (!ex.length) return '';
    const rows = ex.map(e => `<tr>
      <td style="white-space:nowrap">${fmtTime(e.t)}</td>
      <td>${esc(e.name || '考试')}${e.kind === 'wrong' ? ' <span class="badge">错题重考</span>' : ''}</td>
      <td style="white-space:nowrap"><b>${e.score}</b> / ${e.total}</td>
      <td>${e.right}/${e.n}</td>
      <td style="white-space:nowrap">${e.secs ? Math.floor(e.secs / 60) + '分' + (e.secs % 60) + '秒' : '—'}</td>
    </tr>`).join('');
    return `<div class="panel" style="margin-top:12px">
      <div class="paper-t">我的考试记录（最近 ${ex.length} 次，倒序）</div>
      <div style="overflow-x:auto;margin-top:8px"><table class="tb">
        <tr><th>时间</th><th>试卷</th><th>得分</th><th>答对</th><th>用时</th></tr>${rows}
      </table></div>
    </div>`;
  }

  /* ---------- 成绩趋势折线（纯 SVG，无外部依赖） ---------- */
  let examChartKey = '__all__';
  function paperShortName(k) {
    if (k === 'wrongbook') return '错题本重考';
    if (/^\d{4}真题$/.test(k)) return k.replace('真题', ' 真题');
    const p = PAPERS.find(x => x.key === k);
    if (p) return p.name.split(' · ')[0];
    return String(k || '').replace(/^wrong:/, '');
  }

  function lineChartSvg(recs) {
    const data = (recs || [])
      .filter(e => e && e.total > 0)
      .map(e => ({ e, pct: Math.max(0, Math.min(100, e.score / e.total * 100)) }));
    if (!data.length) return '<div class="mini" style="padding:8px 0">暂无可绘制的成绩。</div>';

    const W = 640, H = 240, L = 40, R = 16, T = 20, B = 42;
    const iw = W - L - R, ih = H - T - B;
    const x = i => L + (data.length === 1 ? iw / 2 : i * iw / (data.length - 1));
    const y = v => T + ih * (1 - v / 100);
    const axisColor = '#e5e7eb', txtColor = '#9aa1ad';

    const grid = [0, 20, 40, 60, 80, 100].map(v => `
      <line x1="${L}" y1="${y(v)}" x2="${W - R}" y2="${y(v)}" stroke="${axisColor}" stroke-width="1"/>
      <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="${txtColor}">${v}</text>`).join('');

    const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.pct).toFixed(1)}`).join(' ');
    const dots = data.map((d, i) => {
      const fill = d.e.kind === 'wrong' ? '#f59e0b' : '#4f46e5';
      const tip = `${fmtTime(d.e.t)} ${d.e.name || ''} ${d.e.score}/${d.e.total}（${Math.round(d.pct)}分率）`;
      return `<circle cx="${x(i).toFixed(1)}" cy="${y(d.pct).toFixed(1)}" r="4.5" fill="${fill}" stroke="#fff" stroke-width="1.5">
        <title>${esc(tip)}</title></circle>`;
    }).join('');

    const valLabels = data.length <= 15 ? data.map((d, i) =>
      `<text x="${x(i).toFixed(1)}" y="${(y(d.pct) - 9).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#374151">${Math.round(d.pct)}</text>`).join('') : '';

    const step = Math.max(1, Math.ceil(data.length / 6));
    const xLabels = data.map((d, i) => {
      if (i % step !== 0 && i !== data.length - 1) return '';
      const label = fmtTime(d.e.t).slice(0, 5);
      return `<text x="${x(i).toFixed(1)}" y="${H - B + 16}" text-anchor="end" font-size="10.5" fill="${txtColor}" transform="rotate(-28 ${x(i).toFixed(1)} ${H - B + 16})">${label}</text>`;
    }).join('');

    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="成绩趋势折线图" style="display:block">
      ${grid}
      <path d="${path}" fill="none" stroke="#4f46e5" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}${valLabels}${xLabels}
    </svg>`;
  }

  function examChartHtml() {
    const all = S.exams || [];
    if (!all.length) return '';
    const keys = [];
    all.forEach(e => { const k = e.baseKey || e.key; if (k && !keys.includes(k)) keys.push(k); });
    if (!keys.includes(examChartKey) && examChartKey !== '__all__') examChartKey = '__all__';

    const chip = (k, label) => `<button class="btn sm ${examChartKey === k ? 'brand' : 'line'}" data-act="chartKey" data-k="${esc(k)}">${esc(label)}</button>`;
    const recs = examChartKey === '__all__'
      ? all.filter(e => e.kind !== 'wrong')
      : all.filter(e => (e.baseKey || e.key) === examChartKey);

    return `<div class="panel" style="margin-top:12px">
      <div class="paper-t">成绩趋势（纵轴为得分率 %）</div>
      <div class="row" style="flex-wrap:wrap;gap:6px;margin:10px 0 4px">
        ${chip('__all__', '全部整卷')}
        ${keys.map(k => chip(k, paperShortName(k))).join('')}
      </div>
      ${lineChartSvg(recs)}
      <div class="mini" style="margin-top:6px">
        <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#4f46e5"></span> 整卷
        &nbsp;&nbsp;<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#f59e0b"></span> 错题重考
        &nbsp;·&nbsp;点数据点可看具体分数；不同试卷满分不同，统一按得分率比较。
      </div>
    </div>`;
  }

  function viewResult() {
    if (!D) return viewDrillSetup();
    const n = D.ids.length;
    const ansN = Object.keys(D.checked).length;
    const right = Object.keys(D.checked).filter(id => D.checked[id]).length;
    const secs = Math.max(1, Math.round((Date.now() - D.t0) / 1000));
    const rate = ansN ? Math.round(right / ansN * 100) : 0;
    const cls = rate >= 80 ? 'ok' : rate >= 60 ? 'mid' : 'bad';
    let examBox = '';
    if (D.mode === 'exam') {
      const g = gradeExam();
      examBox = `<div class="rs-grid"><div><b>${g.score}</b><span>得分 / ${g.total}</span></div>
        <div><b>${right}</b><span>答对题数</span></div><div><b>${Math.floor(secs / 60)}分${secs % 60}秒</b><span>用时</span></div></div>`;
    }
    const seqMap = {};
    D.ids.forEach((id, i) => { seqMap[id] = i + 1; });
    const wrongIds = D.ids.filter(id => {
      const q = qById(id);
      return q && !isShortType(q) && D.checked[id] === false;
    });
    const shortQs = D.mode === 'exam' ? D.ids.map(qById).filter(q => q && q.type === 'short') : [];
    const shortBox = shortQs.length ? `<h2>综合应用题（对照参考答案自评）</h2>` + shortQs.map(q => {
      const f = (D.self || {})[q.id] || 0;
      const tag = f >= 1 ? '按满分计' : f > 0 ? '按一半计' : '未计分';
      return `<div class="panel q-card" style="margin-bottom:12px">
        <div class="q-head"><span class="badge t">综合</span><span class="badge">${qWeight(q)} 分</span><span class="badge">${tag}</span></div>
        <div class="q-stem">${esc(q.stem)}</div>${qImgHtml(q)}
        <div class="expl"><b>你的作答：</b>${esc(D.resp[q.id] || '（空）')}</div>
        <div class="expl"><b>参考答案：</b>${esc(q.ans)}${q.exp ? '<br>' + esc(q.exp) : ''}</div>
        <div class="row">
          <button class="btn ${f >= 1 ? 'brand' : 'line'} sm" data-act="selfScore" data-id="${q.id}" data-v="1">满分</button>
          <button class="btn ${f === 0.5 ? 'brand' : 'line'} sm" data-act="selfScore" data-id="${q.id}" data-v="0.5">一半</button>
          <button class="btn ${!f ? 'brand' : 'line'} sm" data-act="selfScore" data-id="${q.id}" data-v="0">0 分</button>
        </div>
      </div>`;
    }).join('') : '';
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>${esc(D.title)}</div>
      <div class="result">
        <div class="sub">本轮结果</div>
        <div class="big ${cls}">${rate}%</div>
        <div class="sub">共 ${n} 题 · 作答 ${ansN} 题 · 答对 ${right} 题</div>
        ${examBox}
        <div class="row" style="justify-content:center;margin-top:18px">
          <button class="btn brand" data-act="again">${D.mode === 'exam' ? '再考一次' : '再练一轮'}</button>
          ${wrongIds.length ? `<button class="btn line" data-act="redoWrongExam">错题重考（${wrongIds.length}）</button>` : ''}
          <a class="btn line" href="#/wrong">去错题本</a>
        </div>
      </div>
      ${examHistoryHtml()}
      ${shortBox}
      ${wrongIds.length ? `<h2>本轮错题（${wrongIds.length} 题）</h2>` + wrongIds.map(id => {
        const q = qById(id);
        if (!q) return '';
        const noTxt = paperNoText(q, seqMap[id]);
        return `<div class="panel q-card" style="margin-bottom:12px">
          <div class="q-head">
            <span class="badge t">${TN[q.type] || '题'}</span>
            ${noTxt ? `<span class="badge">${noTxt}</span>` : ''}
            <span class="badge">${esc(chOf(q.ch).name)}</span>
            <span class="badge">${qWeight(q)} 分</span>
          </div>
          <div class="q-stem">${esc(q.stem)}</div>${qImgHtml(q)}
          ${reviewOptionsHtml(q, D.resp[id])}
          <div class="expl" style="margin-top:8px">你的答案：<b style="color:#dc2626">${esc(respText(q, D.resp[id]))}</b></div>
          <div class="expl">正确答案：<b style="color:#16a34a">${esc(rightAnsText(q))}</b></div>
          ${q.exp ? `<div class="expl" style="color:#5b6472">${esc(q.exp)}</div>` : ''}
        </div>`;
      }).join('') : (D.mode === 'exam' ? `<div class="panel" style="margin-top:16px;text-align:center;color:#16a34a;font-weight:600">🎉 客观题全部答对，继续保持！</div>` : '')}`;
  }

  function recordAns(q, ok) {
    D.checked[q.id] = ok;
    S.done[q.id] = { r: ok ? 1 : 0, t: Date.now() };
    if (ok) { delete S.wrong[q.id]; } else { S.wrong[q.id] = 1; }
    save();
    render();
  }

  function submitAnswer(selfVal) {
    const q = qById(D.ids[D.i]);
    if (!q) return;
    D.revealed = D.revealed || {};
    const el = document.getElementById('blankIn');
    if (q.type === 'short') {
      if (el) D.resp[q.id] = el.value;
      if (selfVal === undefined) { D.revealed[q.id] = 1; render(); return; }
      recordAns(q, !!selfVal);
      return;
    }
    if (q.type === 'blank' && el) D.resp[q.id] = el.value;
    recordAns(q, isRight(q, D.resp[q.id]));
  }

  /* ---------- 错题 / 收藏 ---------- */
  function examFinalize() {
    D.self = D.self || {};
    const el = document.getElementById('blankIn');
    const cur = qById(D.ids[D.i]);
    if (el && cur && (cur.type === 'blank' || cur.type === 'short')) D.resp[cur.id] = el.value;
    D.ids.forEach(id => {
      const q = qById(id);
      if (!q) return;
      if (q.type === 'short') { D.checked[id] = false; return; }
      const ok = isRight(q, D.resp[id]);
      D.checked[id] = ok;
      S.done[id] = { r: ok ? 1 : 0, t: Date.now() };
      if (ok) { delete S.wrong[id]; } else { S.wrong[id] = 1; }
    });
    const g = gradeExam();
    const secs = Math.max(1, Math.round((Date.now() - D.t0) / 1000));
    recordExam(g, secs);
    save();
    D.finished = true;
    clearInterval(timerId); timerId = null;
    render();
  }

  function viewWrong() {
    const ids = Object.keys(S.wrong).filter(id => qById(id));
    if (!ids.length) return `<div class="crumb"><a href="#/">首页</a><span>/</span>错题本</div><h1>错题本</h1>
      <div class="empty">还没有错题。答错的题会自动进来，答对后自动移出。</div>`;
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>错题本</div>
      <h1>错题本 <span class="sub">（${ids.length} 题）</span></h1>
      <div class="row"><button class="btn brand" data-act="drillWrong">逐题重练</button><button class="btn line" data-act="wrongExamAll">错题重考（计分）</button><button class="btn line" data-act="clearWrong">清空错题本</button></div>
      ${ids.map(id => {
        const q = qById(id);
        return `<div class="list-item" data-act="openQ" data-id="${id}"><span class="no">${TN[q.type]}</span><div><div>${esc(q.stem)}</div><div class="sub" style="font-size:12px">${esc(chOf(q.ch).name)} · 正确答案 ${esc(q.ans)}</div></div></div>`;
      }).join('')}`;
  }

  function viewFav() {
    const ids = Object.keys(S.fav).filter(id => qById(id));
    if (!ids.length) return `<div class="crumb"><a href="#/">首页</a><span>/</span>收藏夹</div><h1>收藏夹</h1><div class="empty">点题目右上角的“☆ 收藏”把题存到这里。</div>`;
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>收藏夹</div>
      <h1>收藏夹 <span class="sub">（${ids.length} 题）</span></h1>
      <div class="row"><button class="btn brand" data-act="drillFav">练收藏的题</button></div>
      ${ids.map(id => {
        const q = qById(id);
        return `<div class="list-item" data-act="openQ" data-id="${id}"><span class="no">${TN[q.type]}</span><div>${esc(q.stem)}</div></div>`;
      }).join('')}`;
  }

  /* ---------- 资料库 ---------- */
  function viewFiles() {
    const groups = {};
    FILES.forEach(f => { (groups[f.g] = groups[f.g] || []).push(f); });
    const keys = Object.keys(groups).sort();
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>资料库</div>
      <h1>资料清单</h1>
      <div class="sub">共 ${FILES.length} 份资料（视频已排除）。</div>
      <div class="sub" style="margin-top:6px">手机上背知识点请用左侧「讲义精背」。</div>
      ${keys.map(k => `<div class="group"><h3>📁 ${esc(k === '.' ? '根目录' : k)}</h3>
        ${groups[k].map(f => f.u ? `<a class="file" href="${f.u}" target="_blank" rel="noopener"><span class="e">${esc(f.e)}</span><span class="n" title="${esc(f.n)}">${esc(f.n)}</span></a>` : `<span class="file"><span class="e">${esc(f.e)}</span><span class="n" title="${esc(f.n)}">${esc(f.n)}</span></span>`).join('')}
      </div>`).join('')}`;
  }

  /* ---------- 进度导出 / 导入 ---------- */
  function exportData() {
    const payload = { app: 'jisuanji_xxjs', v: 2, time: new Date().toISOString(), done: S.done, wrong: S.wrong, fav: S.fav, exams: Array.isArray(S.exams) ? S.exams : [] };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const d = new Date();
    const name = '信息技术进度_' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.json';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    alert('已导出「' + name + '」。把它发到手机（微信/QQ/网盘都行），在手机上的本站点“导入进度”即可。');
  }

  function importData() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = function () {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = function () {
        try {
          const d = JSON.parse(r.result);
          const dn = d.done || {}, wn = d.wrong || {}, fn = d.fav || {};
          const exn = Array.isArray(d.exams) ? d.exams : [];
          let cd = 0, cw = 0, ce = 0;
          Object.keys(dn).forEach(k => {
            const o = S.done[k];
            if (!o || (dn[k].t || 0) > (o.t || 0)) { S.done[k] = dn[k]; cd++; }
          });
          Object.keys(wn).forEach(k => { if (!S.wrong[k]) { S.wrong[k] = 1; cw++; } });
          Object.keys(fn).forEach(k => { S.fav[k] = 1; });
          // 历次考试成绩：按 rid（旧记录无 rid 时用 时间+名称+分数）去重合并，按时间排序，最多保留 300 条
          if (exn.length) {
            S.exams = Array.isArray(S.exams) ? S.exams : [];
            const ekey = e => e.rid || ((e.t || 0) + '_' + (e.name || '') + '_' + (e.score));
            const seen = new Set(S.exams.map(ekey));
            exn.forEach(e => {
              const k = ekey(e);
              if (!seen.has(k)) { S.exams.push(e); seen.add(k); ce++; }
            });
            S.exams.sort((a, b) => (a.t || 0) - (b.t || 0));
            if (S.exams.length > 300) S.exams = S.exams.slice(-300);
          }
          save(); render();
          alert('导入完成：新增/更新练习记录 ' + cd + ' 条，新增错题 ' + cw + ' 条，新增考试成绩 ' + ce + ' 条。');
        } catch (e) {
          alert('这个文件读不出来，请选择本站“导出进度”生成的 JSON。');
        }
      };
      r.readAsText(f);
    };
    inp.click();
  }

  /* ---------- 路由 ---------- */
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const p = new URLSearchParams(qs || '');
    const seg = path.split('/').filter(Boolean);
    return { seg, p };
  }

  function render() {
    const { seg, p } = parseHash();
    const view = seg[0] || 'home';
    let html = '';
    if (view === 'home') html = viewHome();
    else if (view === 'ch') html = viewChapter(seg[1]);
    else if (view === 'drill') {
      if (D && D.active && D.ids && D.ids.length) html = viewQuestion();
      else html = viewDrillSetup();
    }
    else if (view === 'exam') html = examIntro();
    else if (view === 'yb') html = viewYb(p);
    else if (view === 'papers') html = viewPapers();
    else if (view === 'real') html = viewReal();
    else if (view === 'plan') html = viewPlan();
    else if (view === 'formula') html = viewFormula();
    else if (view === 'book') html = viewBook(p);
    else if (view === 'wrong') html = viewWrong();
    else if (view === 'fav') html = viewFav();
    else if (view === 'files') html = viewFiles();
    else html = viewHome();
    main.innerHTML = html;
    markNav(view === 'ch' ? 'ch/' + seg[1] : view);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ---------- 讲义精背 ---------- */
  const BOOK = window.BOOK || [];

  function viewBook(p) {
    if (!BOOK.length) return `<div class="crumb"><a href="#/">首页</a><span>/</span>讲义精背</div>
      <h1>讲义精背</h1><div class="empty">精背内容还没生成。</div>`;
    const want = p.get("ch");
    const ch = BOOK.filter(c => c.ch === want)[0] || BOOK[0];
    const total = BOOK.reduce((a, c) => a + c.secs.reduce((x, s) => x + s.items.length, 0), 0);
    const tabs = BOOK.map(c => {
      const n = c.secs.reduce((x, s) => x + s.items.length, 0);
      return `<a class="bk-tab ${c.ch === ch.ch ? "on" : ""}" href="#/book?ch=${c.ch}">${c.num}、${esc(c.name)}<i>${n}</i></a>`;
    }).join("");
    const body = ch.secs.map((s, si) => `
      <div class="bk-sec">
        <h3>${esc(s.t)}</h3>
        ${s.items.map(it => `<div class="bk-i" data-act="bk">
          <div class="bk-k"><span class="bk-dot">${it.k.slice(0, 1)}</span>${esc(it.k)}<em>点一下看答案</em></div>
          <div class="bk-v">${esc(it.v)}</div>
        </div>`).join("")}
      </div>`).join("");
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>讲义精背</div>
      <h1>讲义精背</h1>
      <div class="sub">本章全部考点，拆成「问题 + 答案」卡片：先自己回忆，再点开对照。共 ${BOOK.length} 章 ${total} 条。</div>
      <div class="bk-tabs">${tabs}</div>
      <div class="row" style="margin:14px 0 4px">
        <button class="btn brand sm" data-act="bkAll" data-v="1">全部展开</button>
        <button class="btn line sm" data-act="bkAll" data-v="0">全部收起</button>
        <a class="btn line sm" href="#/drill?ch=${ch.ch}">去刷这一章的题</a>
      </div>
      ${body}`;
  }

  /* ---------- 专项练习 ---------- */
  const ybList = () => QB.filter(q => q.set === 'yb');

  function viewYb() {
    const list = ybList();
    if (!list.length) return `<div class="crumb"><a href="#/">首页</a><span>/</span>专项特训</div><h1>专项特训</h1>
      <div class="empty">专项题库还没有导入。</div>`;
    const byCh = CH.map(c => ({ c, n: list.filter(q => q.ch === c.id).length })).filter(x => x.n);
    const tot = { single: 0, multi: 0, judge: 0, blank: 0 };
    list.forEach(q => { tot[q.type] = (tot[q.type] || 0) + 1; });
    const cards = byCh.map(({ c, n }) => {
      const done = list.filter(q => q.ch === c.id && S.done[q.id]).length;
      const pct = n ? Math.round(done / n * 100) : 0;
      const nodo = n - done;
      return `<div class="ch-card">
        <div class="ch-top"><div style="display:flex;gap:10px">
          <div class="ch-no">${c.num}</div>
          <div><div class="ch-name">${esc(c.name)}</div><div class="ch-sub">专项练习 ${n} 题 · 还剩 ${nodo}</div></div>
        </div></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="ch-meta"><span>已练 ${done} / ${n}</span><span>${pct}%</span></div>
        <div class="ch-acts"><button class="btn line sm" data-act="ybStart" data-ch="${c.id}" ${nodo ? '' : 'disabled'}>刷没刷过的${nodo ? '（' + nodo + '）' : ' ✔'}</button>
        <button class="btn line sm" data-act="ybStart" data-ch="${c.id}" data-all="1">复习已刷</button></div>
      </div>`;
    }).join('');
    const ybTodo = freshCount(list);
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>专项特训</div>
      <h1>专项特训</h1>
      <div class="sub">专项练习全库：单选 ${tot.single || 0} 题、多选 ${tot.multi || 0} 题${tot.judge ? '、判断 ' + tot.judge + ' 题' : ''}${tot.blank ? '、填空 ' + tot.blank + ' 题' : ''}，共 ${list.length} 题，其中 ${ybTodo} 题还没做过。</div>
      <div class="panel" style="margin-top:16px">
        <p style="margin-top:0">这套专项练习偏"记忆型"细节题，适合二轮刷。默认只出没做过的题，刷完一遍再只刷错题本。</p>
        <div class="row">
          <button class="btn brand" data-act="ybStart" data-ch="">刷没刷过的 50 题（剩 ${ybTodo}）</button>
          <button class="btn line" data-act="ybStart" data-ch="" data-type="single">只刷单选</button>
          <button class="btn line" data-act="ybStart" data-ch="" data-type="multi">只刷多选</button>
          <button class="btn line" data-act="ybStart" data-ch="" data-all="1">全库随机（含已刷）</button>
        </div>
      </div>
      <h2>按章节刷</h2>
      <div class="ch-grid">${cards}</div>`;
  }

  /* ---------- 套卷模考 ---------- */
  const PAPERS = [
    { key: '薄弱专项一', name: '薄弱专项卷一 · 第一章错题强化（67 分卷复盘）', min: 40, weak: true },
    { key: '章节测试一', name: '章节测试一 · 计算机基础', min: 90 },
    { key: '章节测试二', name: '章节测试二 · 操作系统', min: 90 },
    { key: '章节测试三', name: '章节测试三 · Word', min: 90 },
    { key: '章节测试四', name: '章节测试四 · Excel', min: 90 },
    { key: '章节测试五', name: '章节测试五 · PPT', min: 90 },
    { key: '章节测试六', name: '章节测试六 · 计算机网络', min: 90 },
    { key: '章节测试七八九', name: '章节测试七八九 · 多媒体 / 信息安全 / 新技术', min: 90 },
    { key: '2026真题', name: '2026 年江西专升本《信息技术》真题', min: 50 },
    { key: '2021真题', name: '2021 年江西专升本《信息技术》真题', min: 90 },
    { key: '2022真题', name: '2022 年江西专升本《信息技术》真题（回忆版）', min: 90 },
    { key: '2023真题', name: '2023 年江西专升本《信息技术》真题', min: 90 },
    { key: '2024真题', name: '2024 年江西专升本《信息技术》真题（回忆版）', min: 90 },
    { key: '2025真题', name: '2025 年江西专升本《信息技术》真题（回忆版）', min: 90 }
  ];

  const PAPER_TYPE_ORDER = { single: 0, multi: 1, judge: 2, blank: 3, short: 4 };
  function paperQs(key) {
    return QB.filter(q => q.src && q.src.indexOf(key) === 0)
      .sort((a, b) => {
        const ta = PAPER_TYPE_ORDER[a.type] ?? 9;
        const tb = PAPER_TYPE_ORDER[b.type] ?? 9;
        if (ta !== tb) return ta - tb;
        return (a.no || 0) - (b.no || 0);
      });
  }

  function paperTypeMix(z) {
    const g = {};
    z.forEach(q => { g[q.type] = (g[q.type] || 0) + 1; });
    return ['single', 'multi', 'judge', 'blank', 'short']
      .filter(t => g[t]).map(t => TN[t] + ' ' + g[t]).join(' · ');
  }

  function viewPapers() {
    const card = p => {
      const z = paperQs(p.key);
      const n = z.length, full = z.reduce((a, q) => a + qWeight(q), 0);
      const isReal = /^\d{4}真题$/.test(p.key);
      const doneN = z.filter(q => S.done[q.id]).length;
      const miss = !isReal && full < 100;
      return `<div class="paper-row">
        <div>
          <div class="paper-t">${esc(p.name)}</div>
          <div class="paper-s">${n} 题 · 满分 ${full} 分 · 建议 ${p.min} 分钟${isReal ? '' : ' · ' + paperTypeMix(z)}</div>
          ${!isReal ? `<div class="paper-s" style="color:#8a8f99">已做 ${doneN}/${n} 题${miss ? '；个别依赖截图的操作小题/大题暂未录入，按已录题目计分' : ''}</div>` : ''}
          ${paperStatHtml(p.key)}
        </div>
        <button class="btn ${n ? 'brand' : 'line'} sm" ${n ? '' : 'disabled'} data-act="startPaper" data-k="${esc(p.key)}" data-n="${esc(p.name)}">${isReal ? '开始模考' : (p.weak ? '开始专项' : '开始考试')}</button>
      </div>`;
    };
    const weakPapers = PAPERS.filter(p => p.weak);
    const chPapers = PAPERS.filter(p => !/^\d{4}真题$/.test(p.key) && !p.weak);
    const realPapers = PAPERS.filter(p => /^\d{4}真题$/.test(p.key));
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>章节测试 · 套卷模考</div>
      ${weakPapers.length ? `<h1>薄弱点专项训练</h1>
      <div class="sub">根据你第一章测试 <b>67 分</b>（答对 55/80 题）的错题生成：17 道单选 + 8 道多选原题重做，另配 11 道同考点变式，单选 22×2 分、多选 14×4 分，满分 100。错题集中在三块：① 基础常识、发展分类、冯·诺依曼思想；② CPU / 总线 / 存储层次 / 指令等硬件概念；③ 进制、编码、寻址、点阵与补码计算。多选主要丢在<b>漏选、多选和分类标准混淆</b>，所以本卷多选分值加重到 56 分。</div>
      <div class="panel" style="margin-top:16px">${weakPapers.map(card).join('')}</div>` : ''}
      <h2 style="margin-top:26px">章节测试（7 套）</h2>
      <div class="sub">每章一套独立试卷，按原卷分值计时作答；点「开始考试」后交卷立即出分，错题自动列出正确答案和解析，并进入错题本。</div>
      <div class="panel" style="margin-top:12px">${chPapers.map(card).join('')}</div>
      <h2 style="margin-top:26px">历年真题整卷模考</h2>
      <div class="sub">2021—2026 真题，按当年卷面分值计分；综合题交卷后对照参考答案自评。</div>
      <div class="panel" style="margin-top:12px">${realPapers.map(card).join('')}</div>
      <div class="panel" style="margin-top:12px">
        <p style="margin:0">提示：考试时点选答案不会立刻判对错（和真实考试一致），交卷后统一判分并显示错题解析；多选题须全部选对得满分。章节卷建议限时 90 分钟，真题按卷面建议时间作答。</p>
      </div>
      ${examChartHtml()}
      ${allExamsHtml()}`;
  }

  /* ---------- 历年真题 ---------- */
  function viewReal() {
    const cards = REAL.map(s => {
      const n = s.qs.length, full = s.qs.reduce((a, q) => a + (q.w || 1), 0);
      const g = s.qs.reduce((a, q) => { a[q.type] = (a[q.type] || 0) + 1; return a; }, {});
      const mix = Object.keys(g).map(t => TN[t] + ' ' + g[t]).join(' · ');
      return `<div class="paper-row">
        <div>
          <div class="paper-t">${s.year} 年 · ${esc(s.name.replace(/^\d{4} 年/, ''))}</div>
          <div class="paper-s">${n} 题 · 卷面 ${full} 分 · ${mix}</div>
          ${s.note ? `<div class="paper-s" style="color:#8a8f99">${esc(s.note)}</div>` : ''}
        </div>
        <div class="rz-acts">
          <button class="btn brand sm" data-act="startPaper" data-k="${s.year}真题" data-n="${esc(s.name)}">整卷模考</button>
          <button class="btn line sm" data-act="startReal" data-k="${s.year}真题" data-n="${esc(s.name)}">逐题练</button>
        </div>
      </div>`;
    }).join('');
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>历年真题</div>
      <h1>江西专升本《信息技术》历年真题</h1>
      <div class="sub">2021—2025 共五套，按当年卷面结构原样录入，每题都标了章节考点和解析。</div>
      <div class="panel" style="margin-top:16px">${cards}</div>
      <div class="panel" style="margin-top:12px">
        <div class="paper-t">卷面结构是怎么变的</div>
        <ul style="margin:8px 0 0;padding-left:20px;line-height:1.9">
          <li>2021—2023：单选 12—15 题 + 多选 5 题 + 填空 7—8 题 + 综合 2—3 题，<b>没有判断题</b>。</li>
          <li>2024 起改版：单选 11×3 + 多选 5×4 + <b>判断 5×2</b> + 填空 7×3 + 综合 16（29 题 10 分 + 30 题 6 分）。</li>
          <li>2025 沿用：单选 10×3 + 多选 5×4 + 判断 5×2 + 填空 7×3 + 综合 19（28 题 10 分 + 29 题 9 分），综合题分值继续上升。</li>
          <li>多选题 2025 明确「少选得 1 分，错选、多选、未选不得分」，比 2021 的「少选错选都不得分」宽松。</li>
        </ul>
      </div>`;
  }

  /* ---------- 2027 新考纲专区 ---------- */
  function viewSyllabus2027() {
    const weight = [
      ['计算机基础知识', '最高 · 选择/填空/综合', '进制转换、原反补码、ASCII/汉字编码、点阵与存储容量、地址线寻址、总线分类、存储层次、指令组成、性能指标。计算类几乎每年必出。'],
      ['WPS 表格', '最高 · 综合题高频', '函数锁定 SUM / AVERAGE / MAX / MIN / RANK / COUNT / IF / COUNTIF / SUMIF；绝对/相对/混合引用；排序、筛选、分类汇总（先排序）、数据透视表、条件格式、图表。'],
      ['WPS 文字 + WPS 演示', '中高 · 选择/填空/步骤题', '文字：排版分栏、页眉页码、样式、图文环绕、表格、邮件合并、自动目录、审阅修订。演示：版式/母版/主题、动画与切换、超链接与动作按钮、排练计时、打包发布。'],
      ['计算机网络基础', '中 · 选择/填空/计算', '网络组成与分类、OSI/TCP-IP、IP 与子网、域名/DNS/URL、常见协议与设备、FTP/Telnet/邮件/WWW。'],
      ['操作系统（Windows）', '中 · 选择/判断', '文件与文件夹操作、剪贴板/回收站、快捷方式、搜索、属性、控制面板；计算器/画图/截图工具/记事本。'],
      ['多媒体技术', '中 · 选择/判断，含新增', '色彩与图像、音频/视频编码与压缩、流媒体；<b>新增多媒体与生成式 AI 结合应用</b>（AI 音频/图像/视频处理）、<b>Deepfake 鉴别</b>。'],
      ['信息安全 + 新一代信息技术', '中低，新增集中在此', '病毒/防火墙/密码与攻击防范；<b>新增 AI 安全七类风险</b>；云/大/物/链/VR、AI 三要素、AIGC、大数据 4V 为旧考点，<b>新增具身智能、智能体</b>。']
    ];
    const wRows = weight.map(r => `<tr><td style="white-space:nowrap"><b>${r[0]}</b></td><td style="white-space:nowrap">${r[1]}</td><td>${r[2]}</td></tr>`).join('');

    const aiRisk = ['数据投毒', '对抗样本', '提示注入', '模型窃取', '深度伪造', '算法偏见', '隐私泄露'];
    const riskRows = aiRisk.map((k, i) => `<tr><td>${i + 1}</td><td><b>${k}</b></td><td>${({
      '数据投毒': '在训练数据里掺入错误/恶意样本，让模型学偏。',
      '对抗样本': '给输入加人眼难察觉的扰动，使模型误判（如贴纸误导人脸识别）。',
      '提示注入': '在输入中嵌入恶意指令，诱导大模型忽略原规则、执行越权操作。',
      '模型窃取': '通过大量查询反推/复制模型参数或功能，盗取模型资产。',
      '深度伪造': '用 AI 合成以假乱真的人脸、语音、视频（Deepfake）。',
      '算法偏见': '训练数据或设计导致对特定群体的系统性歧视。',
      '隐私泄露': '训练/输出中泄露个人信息、商业秘密等敏感数据。'
    })[k]}</td></tr>`).join('');

    const predict = [
      ['单项选择', '10 题 ×3 = 30 分', '高概率延续。一章一题，新增 AI/WPS 概念以送分题出现。'],
      ['多项选择', '5 题 ×4 = 20 分', '高概率延续，仍是主要失分点；少选可能得部分分，错选/多选归零（以当年题面说明为准）。'],
      ['判断', '5 题 ×2 = 10 分', '2024 年起的题型，2027 大概率保留；专考绝对化、易混概念。'],
      ['填空', '7 题 ×3 = 21 分', '高概率延续；考术语、快捷键、函数名、数值结果。'],
      ['综合应用', '2 题共 19 分', '高概率延续“一表格 + 一操作/简答/计算”。考纲另列简答、分析、操作题，可能以“写操作步骤、写函数公式”的笔试形式并入综合题。']
    ];
    const pRows = predict.map(r => `<tr><td style="white-space:nowrap"><b>${r[0]}</b></td><td style="white-space:nowrap">${r[1]}</td><td>${r[2]}</td></tr>`).join('');

    const comp = [
      ['WPS 表格（最可能的大题）', '按需求写函数与操作：IF 嵌套/条件判断、COUNTIF/SUMIF 条件统计、RANK 排名、AVERAGE/SUM；绝对引用 $；条件格式标色；分类汇总“先按分类字段排序”；数据透视表/筛选/图表。'],
      ['WPS 文字或演示操作步骤', '邮件合并、自动生成目录、修订与批注、图文环绕、格式刷双击连用；PPT 母版/动画四类/超链接动作按钮/排练计时。笔试按功能区名称写步骤即可。'],
      ['硬件与计算简答', '存储速度层次、地址线与寻址容量、总线三类、指令组成、SSD 与 HDD 对比（2026 已考物理内存/寻址/SSD 优缺点，仍可能换数再考）。'],
      ['AI 与安全分析（首年新增，防简答/分析）', '列举 AI 安全风险并给防范；Deepfake 的危害与鉴别（看口型/边缘/光影/来源、用官方核验工具）；AIGC 的合理使用与版权、隐私边界。'],
      ['网络/多媒体计算', 'IP 分类与子网、域名解析、编码容量/压缩比，可能放在填空或综合小问。']
    ];
    const cRows = comp.map((r, i) => `<tr><td style="white-space:nowrap"><b>${i + 1}. ${r[0]}</b></td><td>${r[1]}</td></tr>`).join('');

    // 2024—2026 逐题考点双向细目（据回忆版真题与 2026-12-26 二次核查；2025 单选第 10 题缺失不补造）
    const singleMatrix = [
      ['1', 'CPU 的组成', '计算机的特点', '汉字占 2 字节'],
      ['2', '非法八进制数（出现数字 8）', '二进制“或”运算', '字长的概念'],
      ['3', '软件分类（应用软件）', 'USB 接口', '自然语言不是程序设计语言'],
      ['4', 'ASCII 最小字符（\'1\'）', '单用户操作系统（DOS）', '控制面板'],
      ['5', '文件系统“按名存取”', 'Excel 错误值 / 单元格地址', '撤销 Ctrl+Z'],
      ['6', 'Word 非段落对齐方式（垂直对齐）', 'MP3 为有损压缩', 'PPT 超链接'],
      ['7', '区域 B1:C3 含 6 个单元格', '路由器的选路功能', '流媒体的时序/重传特征'],
      ['8', 'JPEG 压缩对象（静态图像）', '密码与账号安全', '病毒破坏数据完整性'],
      ['9', 'OSI 数据链路层数据单位（帧）', '国产大模型辨别（选非国产项）', 'TCP/IP 协议体系'],
      ['10', '身份认证 / 数字签名', '回忆版缺失', 'AIGC 算力基础（GPU）'],
      ['11', '云、大、物关系（错误描述）', '—', '—']
    ];
    const matrixHtml = `<div style="overflow-x:auto"><table class="tb">
        <tr><th>题号</th><th>2024（11 题）</th><th>2025（第 10 题缺）</th><th>2026（10 题）</th></tr>
        ${singleMatrix.map(r => `<tr>${r.map((c, i) => i === 0 ? `<td style="white-space:nowrap"><b>${c}</b></td>` : `<td>${c}</td>`).join('')}</tr>`).join('')}
      </table></div>`;

    const yearRows = (title, sub, data) => {
      const body = data.map(d => `<tr>
          <td style="white-space:nowrap;vertical-align:top"><b>${d.y}</b></td>
          <td><ul style="margin:0;padding-left:18px;line-height:1.85">${d.items.map(x => `<li>${x}</li>`).join('')}</ul></td>
        </tr>`).join('');
      return `<div class="sub" style="margin:16px 0 6px"><b>${title}</b>　<span class="mini">${sub}</span></div>
        <div style="overflow-x:auto"><table class="tb"><tr><th style="width:56px">年份</th><th>考点</th></tr>${body}</table></div>`;
    };

    const multiHtml = yearRows('多项选择（5 题×4 分）', '漏选/多选是主要失分点，2025 起少选可得部分分（以题面说明为准）。', [
      { y: '2024', items: ['机器语言的特点', 'I/O 接口标准', 'Windows 图标排序方式', 'Word“引用”选项卡功能', '可逆加密算法'] },
      { y: '2025', items: ['输入设备', 'PPT 背景填充方式', 'Windows 文件命名规则', '存储容量单位换算', '常见网络威胁'] },
      { y: '2026', items: ['<b>“139 可以是哪种进制的数”</b>：139 含 9，不能是二/八进制；可为十进制、十六进制（答案 CD）', '操作系统与应用软件的关系', '可执行文件扩展名（EXE/COM）', 'Word 图片文字环绕方式', 'AIGC 滥用的安全风险'] }
    ]);

    const judgeHtml = yearRows('判断题（5 题×2 分，2024 年新增题型）', '专考绝对化、易混表述。', [
      { y: '2024', items: ['负数补码', '流媒体边下边播', 'GB2312 一级汉字按拼音排序', '幻灯片母版作用', 'MAC/物理地址'] },
      { y: '2025', items: ['磁盘分区与卷', '系统总线分类', 'TCP/IP 分层', '一个演示文稿可用多个主题', 'MPEG 为视频压缩标准'] },
      { y: '2026', items: ['大小写字母 ASCII 关系', '操作系统功能', '流媒体的时序性', 'PPT 动画四类（进入/强调/退出/动作路径）', 'HTTP 所属层次（应用层）'] }
    ]);

    const blankHtml = yearRows('填空题（7 题×3 分）', '约一半是小计算，一半是操作/概念，公式固定、必拿。', [
      { y: '2024', items: ['地址线寻址范围', '动画“开始”方式', 'B 类 IP 地址范围', '资源管理器地址栏快捷键', '文档默认纵向', '24×24 点阵字形容量（72 字节）', '分辨率翻倍后图像容量变化'] },
      { y: '2025', items: ['大小写 ASCII 差 32', '二进制 10001011 转十进制（139）', '单元格绿三角（文本型数字）', '演讲者放映方式', 'Shift+Delete 永久删除', '视频属于流媒体', '网络协议三要素之“语义”'] },
      { y: '2026', items: ['有符号数最高位为 1 表示负数', '二进制小数转八进制（265.4）', '双击格式刷连续使用', '剪切 Ctrl+X', '分类汇总前先排序', '.cn 顶级域名', '400×300×8bit 图像容量（120000 字节）'] }
    ]);

    const compHtml = yearRows('综合应用题（2 题，10＋9/6 分）', '必有一道 WPS/Office 操作或函数题；另一道在计算、硬件、网络简答间轮换。', [
      { y: '2024', items: ['PPT 超链接设置 ＋ Excel 条件判断类函数操作描述（10 分）', '子网划分：192.168.0.x/27 下主机互访与网络地址计算（6 分）'] },
      { y: '2025', items: ['Word 文本转表格列数、替换删除线格式、总分公式；Excel 求和（10 分）', '存储容量与传输时间：18000 字节、加包头实际 18240 字节、传输约 0.00146 秒（9 分）'] },
      { y: '2026', items: ['表格操作：条件格式突出显示、<code>=AVERAGE(D2:D10)</code>、增加小数位数（10 分；第 1 行是标题，区域从 D2 开始）', '真实配置表：实际内存 16GB 与 64 位寻址 2⁶⁴B、SSD 与 HDD 优缺点简答（9 分）'] }
    ]);

    const answerTpl = [
      ['操作步骤题', '按“选中对象 → 选项卡/菜单 → 具体命令 → 参数设置”四步写全，不能只写结果。'],
      ['函数公式题', '先写等号 <code>=</code>，区域写完整（如 <code>=AVERAGE(D2:D10)</code>），需要拖动填充时加绝对引用 <code>$</code>。'],
      ['计算题', '写公式 → 代数据（带单位，注意 1B=8b、1KB=1024B）→ 出结果；即使最后数值错，步骤也有分。'],
      ['简答/分析题', '分点作答、先给术语再解释；AI 风险、WPS 操作、网络分层等按“定义 + 例子/路径”写。']
    ];
    const tplRows = answerTpl.map(r => `<tr><td style="white-space:nowrap"><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('');

    const detailHtml = `
      <div class="panel" style="margin-top:12px">
        <div class="paper-t">四、2024—2026 真题考点双向细目表（考前对着逐项过）</div>
        <div class="sub" style="margin:6px 0">2024 是过渡卷（11 道单选、综合 10＋6）；<b>2025、2026 定型为 10 单选＋5 多选＋5 判断＋7 填空＋2 综合（10＋9）</b>。下表按题号/年份列出实考考点，可作为二刷真题的核对清单。</div>
        <div class="sub" style="margin:10px 0 6px"><b>单项选择逐题对照</b></div>
        ${matrixHtml}
        ${multiHtml}
        ${judgeHtml}
        ${blankHtml}
        ${compHtml}
        <p class="mini" style="margin-bottom:0;margin-top:10px">勘误口径（2026-12-26 二次核查）：2026 多选进制题为 <b>139</b>（非 129）；Excel 求平均区域为 <b>D2:D10</b>（非 D3:D10，D1 是标题）；2025 单选第 10 题回忆版缺失，不补造。</p>
      </div>

      <div class="panel" style="margin-top:12px">
        <div class="paper-t">五、综合题书写规范（按步骤给分，别只写答案）</div>
        <div style="overflow-x:auto;margin-top:8px"><table class="tb">
          <tr><th style="width:110px">题型</th><th>书写模板</th></tr>
          ${tplRows}
        </table></div>
        <p class="mini" style="margin-bottom:0;margin-top:10px">综合题固定“一道 WPS/Office 操作或函数 ＋ 一道计算/硬件/网络简答”；子网划分（2024 考过）、容量与传输时间（2025）、内存寻址与存储对比（2026）在轮换，三类都要会写过程。</p>
      </div>`;

    return `
      <div class="panel" style="margin-top:16px;border-left:3px solid #dc2626">
        <div class="paper-t">2027 新考纲 vs 2026 逐字对比：骨架没变，只是 WPS 换标 + 三块 AI 新增</div>
        <div class="sub" style="line-height:1.9">
          信息技术仍是<b>闭卷笔试</b>，与政治、英语合卷，三科共 <b>150 分钟、300 分</b>（信息 100 分）。与 2026 考纲逐条比对：<b>七章结构、合卷时长分值、题型池、9 个函数、数据透视表/邮件合并等考点全部相同</b>；AI 三要素、机器学习/深度学习/AIGC、大数据 4V 去年也已在考，不是新增。<b>2027 真正新增的只有：①多媒体结合生成式 AI 与 Deepfake 鉴别；②AI 安全七风险；③具身智能、智能体。</b>办公软件由 Word/Excel/PPT 改名为 WPS 文字/表格/演示，操作逻辑与函数基本平移。考纲只给题型池、不固定题量，2024—2026 定型结构仍是最可靠模板，但要防“写操作步骤/简答分析”被并入综合题。
        </div>
        <div class="row" style="flex-wrap:wrap;gap:8px;margin:10px 0 2px">
          <span class="badge">WPS 替换 Office（换名称，考点平移）</span>
          <span class="badge">新增：生成式 AI + Deepfake</span>
          <span class="badge">新增：AI 安全七风险</span>
          <span class="badge">新增：具身智能 / 智能体</span>
          <span class="badge">题型·分值·函数沿用 2026</span>
        </div>
      </div>

      <div class="panel" style="margin-top:12px">
        <div class="paper-t">一、七章重难点权重（按 2027 考纲 + 2021—2026 真题分值调整）</div>
        <div style="overflow-x:auto;margin-top:10px"><table class="tb">
          <tr><th>模块</th><th>优先级 / 题型</th><th>2027 复习重点</th></tr>
          ${wRows}
        </table></div>
      </div>

      <div class="panel" style="margin-top:12px">
        <div class="paper-t">二、新增考点必背（首年新内容 = 背了就有分，优先拿下）</div>
        <div class="sub" style="margin:6px 0">1）人工智能安全七类典型风险（考纲原文，能认、能列举）：</div>
        <div style="overflow-x:auto"><table class="tb">
          <tr><th>#</th><th>风险</th><th>一句话理解</th></tr>
          ${riskRows}
        </table></div>
        <div class="sub" style="margin:14px 0 6px">2）新一代信息技术与 AI 基础（<span style="color:#dc2626">具身智能、智能体是 2027 新增</span>；AI 三要素、AIGC、大数据 4V 为 2026 已有、继续考）：</div>
        <ul style="margin:0;padding-left:20px;line-height:1.95">
          <li><b>具身智能</b> <span class="badge">2027 新增</span>：智能体现在有物理身体的机器人等实体上，能感知环境并与物理世界交互完成任务。</li>
          <li><b>智能体（Agent）</b> <span class="badge">2027 新增</span>：能感知输入、自主规划并调用工具完成目标的 AI 程序（如自动查资料、下单、写代码的 AI 助手）。</li>
          <li><b>AI 三要素</b>（2026 已有）：数据、算力、算法；<b>机器学习</b>是让计算机从数据中学习规律，<b>深度学习</b>是用多层神经网络的机器学习分支；<b>AIGC</b> 指人工智能生成文本、图片、音频、视频等内容。</li>
          <li><b>大数据 4V</b>（2026 已有）：规模大（Volume）、速度快（Velocity）、类型多（Variety）、价值密度低但总价值高（Value）；基本流程：采集 → 存储 → 处理 → 分析；理解数据清洗、数据挖掘。</li>
          <li><b>生成式 AI + 多媒体</b>：AI 可做语音合成/识别、图像生成与修图、视频生成与剪辑；<b>Deepfake（深度伪造）</b>鉴别：核对口型与表情、面部边缘与光影、头发/牙齿/耳朵细节、画面抖动与音画同步，查证来源与官方标识，不轻易转发。</li>
        </ul>
        <div class="sub" style="margin:14px 0 6px">3）WPS 表格函数范围（2026、2027 考纲列出的完全相同，均为这 9 个，<span style="color:#dc2626">没有 VLOOKUP</span>，别再花时间抠它）：</div>
        <div class="row" style="flex-wrap:wrap;gap:8px">
          ${['SUM 求和','AVERAGE 平均','MAX/MIN 最值','RANK 排名','COUNT 计数','IF 条件判断','COUNTIF 单条件计数','SUMIF 单条件求和'].map(x=>`<span class="badge">${x}</span>`).join('')}
        </div>
        <p class="mini" style="margin-bottom:0;margin-top:10px">WPS 文字还明确考<b>邮件合并、自动目录、审阅修订</b>；WPS 演示考<b>动作按钮、排练计时、打包发布</b>。这些在本站“高分路线”下方的 Office↔WPS 对照表和章节卷里都有对应题。</p>
      </div>

      <div class="panel" style="margin-top:12px">
        <div class="paper-t">三、2027 题型与模拟卷命题预测</div>
        <div class="sub" style="margin:6px 0">考纲不固定题量，下表“实际结构”来自 2024—2026 江西卷，是概率最高的模拟卷模板：</div>
        <div style="overflow-x:auto"><table class="tb">
          <tr><th>题型</th><th>近年实际分值</th><th>2027 可能性判断</th></tr>
          ${pRows}
        </table></div>
        <div class="sub" style="margin:14px 0 6px"><b>综合题最可能的 5 个方向（按概率排序）：</b></div>
        <div style="overflow-x:auto"><table class="tb">
          <tr><th>方向</th><th>可能考法</th></tr>
          ${cRows}
        </table></div>
        <p class="mini" style="margin-bottom:0;margin-top:10px">说明：以上是依据官方考纲变化、2021—2026 真题规律和 2026 首考新大纲卷做出的<b>概率预测，不是真题泄露</b>；新增考点首年通常以基础记忆题为主，务必先把“背了就有”的 AI/WPS 新分拿满。</p>
      </div>
      ${detailHtml}`;
  }

  /* ---------- 高分路线 ---------- */
  function viewPlan() {
    const q26 = QB.filter(q => q.src === '2026真题');
    const t26 = {};
    q26.forEach(q => { t26[q.type] = (t26[q.type] || 0) + qWeight(q); });
    const ch26 = {};
    q26.forEach(q => { const c = q.ch || 'basic'; ch26[c] = (ch26[c] || 0) + qWeight(q); });
    const ch26Arr = Object.keys(ch26).map(id => ({ id, name: chOf(id).name, v: ch26[id] })).sort((a, b) => b.v - a.v);
    const max26 = ch26Arr.length ? ch26Arr[0].v : 1;
    const bars26 = ch26Arr.map(x => `<div style="margin:8px 0">
        <div class="ch-meta"><span>${esc(x.name)}</span><span>${x.v} 分</span></div>
        <div class="bar"><i style="width:${Math.round(x.v / max26 * 100)}%"></i></div>
      </div>`).join('');
    const rows = REAL.map(s => {
      const g = { single: 0, multi: 0, judge: 0, blank: 0, short: 0 }, n = { single: 0, multi: 0, judge: 0, blank: 0, short: 0 };
      s.qs.forEach(q => { g[q.type] += (q.w || 1); n[q.type]++; });
      const cell = t => n[t] ? `${n[t]}×${Math.round(g[t] / n[t])}=${g[t]}` : '—';
      return `<tr><td>${s.year}</td><td>${cell('single')}</td><td>${cell('multi')}</td><td>${cell('judge')}</td><td>${cell('blank')}</td><td>${cell('short')}</td><td>${s.qs.reduce((a, q) => a + (q.w || 1), 0)}</td></tr>`;
    }).join('');
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>高分路线</div>
      <h1>真题规律 + 高分打法</h1>
      <div class="sub">已按 <b>2027 官方考试说明</b>更新：下方先是 2027 新考纲变化、新增必背与命题预测，再是 2021—2026 真题逐题规律和高分打法。</div>
      ${viewSyllabus2027()}

      <div class="panel" style="margin-top:16px;border-left:3px solid var(--brand,#4f46e5)">
        <div class="paper-t">最新：2026 真题考情（29 题 / 100 分）——没有 WPS 专属操作题</div>
        <div class="row" style="flex-wrap:wrap;gap:8px;margin:8px 0 4px">
          <span class="badge">单选 ${t26.single || 0}</span>
          <span class="badge">多选 ${t26.multi || 0}</span>
          <span class="badge">判断 ${t26.judge || 0}</span>
          <span class="badge">填空 ${t26.blank || 0}</span>
          <span class="badge">综合 ${t26.short || 0}</span>
        </div>
        <div style="margin:10px 0">${bars26}</div>
        <ul style="margin:10px 0 0;padding-left:20px;line-height:1.95">
          <li><b>版本结论：</b>2026 全卷没有出现 WPS 字样，也没有考上机操作；Office 题全是通用术语和快捷键（Ctrl+Z、双击格式刷、图片环绕、超链接、动画分类）。综合题是<b>笔试写命令名和公式</b>，按 Office 2010 学的步骤照样能写，WPS 与它只有个别选项卡位置不同。</li>
          <li><b>综合题只考了两道：</b>一道 Excel（条件格式、<code>=AVERAGE(D2:D10)</code>、增加小数位数，10 分），一道硬件简答（物理内存 16GB、64 位寻址 \(2^{64}\)B、SSD 与 HDD 优缺点，9 分）；Word/PPT 没有出大操作题，只在选择、填空中出现。</li>
          <li><b>新大纲新增点已落地：</b>GPU 给 AI 提供算力（单选）、AIGC 滥用风险（多选）、流媒体时序性（判断）；但主干仍是计算机基础 33 分，操作系统 / Word / Excel 各 13 分。</li>
        </ul>
        <div style="overflow-x:auto;margin-top:12px"><table class="tb">
          <tr><th>2026 操作类题</th><th>标准答案关键词（背这个）</th></tr>
          <tr><td>Word 撤销 / 格式刷</td><td>Ctrl+Z；<b>双击</b>格式刷可连续使用，Esc 退出</td></tr>
          <tr><td>Word 图文混排</td><td>环绕方式：上下型、四周型、衬于文字下方（“居中型”不是环绕方式）</td></tr>
          <tr><td>PPT 跳转 / 动画</td><td>超链接；动画四类：进入、强调、退出、动作路径</td></tr>
          <tr><td>Excel 分类汇总</td><td>先按分类字段<b>排序</b>，再「数据 → 分类汇总」</td></tr>
          <tr><td>Excel 综合（28 题）</td><td>开始 → <b>条件格式</b>（突出显示单元格规则，小于 60 设双下划线）；<code>=AVERAGE(D2:D10)</code>；开始 → 数字 → <b>增加小数位数</b></td></tr>
        </table></div>
        <div class="paper-t" style="margin-top:16px">Office 2010 ↔ WPS 路径对照（笔试按功能区名字写即可）</div>
        <div style="overflow-x:auto"><table class="tb">
          <tr><th>要做的操作</th><th>Office 2010 / 新版</th><th>WPS</th></tr>
          <tr><td>条件格式</td><td>开始 → 样式 → 条件格式</td><td>开始 → 条件格式</td></tr>
          <tr><td>小数位数</td><td>开始 → 数字 → 增加小数位数</td><td>开始 → 数字 → 增加小数位数</td></tr>
          <tr><td>格式刷连用</td><td>开始 → 剪贴板 → 双击格式刷</td><td>开始 → 双击格式刷</td></tr>
          <tr><td>文字环绕</td><td>图片工具-格式 → 自动换行</td><td>图片工具 → 环绕文字</td></tr>
          <tr><td>超链接</td><td>插入 → 超链接</td><td>插入 → 超链接</td></tr>
          <tr><td>分类汇总</td><td>数据 → 分类汇总（先排序）</td><td>数据 → 分类汇总（先排序）</td></tr>
          <tr><td>邮件合并（近年高频，2026 未考）</td><td>邮件选项卡 → 开始邮件合并</td><td>引用 → 邮件合并（部分新版本为独立「邮件」选项卡）</td></tr>
        </table></div>
        <div class="row" style="margin-top:12px">
          <a class="btn brand sm" href="#/exam">按考试模式做 2026 整卷</a>
          <span class="mini">29 题、按真实分值计时，交卷后自动判分并收错题。</span>
        </div>
      </div>

      <div class="panel" style="margin-top:12px">
        <div class="paper-t">一、卷面结构：2024 年起多了一道判断，综合题更重</div>
        <div style="overflow-x:auto"><table class="tb">
          <tr><th>年份</th><th>单选</th><th>多选</th><th>判断</th><th>填空</th><th>综合</th><th>合计</th></tr>
          ${rows}
        </table></div>
        <p class="mini" style="margin-bottom:0">表内是题库里实有的题量与分值（回忆版缺题、依赖插图的题未录，所以合计不足 100），比例与原卷一致。2021—2023 没有判断题；2024 起固定加 5 道判断（10 分），综合题从 23—26 分变成 16—19 分但题量减到 2 题。多选题 2025 明确「少选得 1 分，错选、多选、未选不得分」，比 2021 的「少选也 0 分」宽松。</p>
      </div>

      <div class="panel" style="margin-top:12px">
        <div class="paper-t">二、考什么：2021—2025 五套累计 467 分里，这四章占了七成（2026 卷见上方最新考情与细目表）</div>
        <ul style="margin:8px 0 0;padding-left:20px;line-height:2">
          <li><b>计算机基础 127 分（27%）</b>——进制换算、ASCII、存储单位、字模容量、总线、软件分类，几乎全是送分题。</li>
          <li><b>计算机网络 69 分（15%）</b>——OSI 分层与数据单位、TCP/IP 对应关系、子网划分、域名与 URL、设备选路。</li>
          <li><b>操作系统 64 分（14%）</b>——文件命名规则、分区分卷、快捷键、任务栏、单/多用户。</li>
          <li><b>多媒体 45 分 + Excel 45 分 + Word 41 分 + PPT 39 分</b>——四块加起来 170 分，全是操作细节与格式参数。</li>
          <li><b>信息安全 18 + 新技术 19 分</b>——分值小但每年都考，属于「背了就有」的题。</li>
        </ul>
      </div>

      <div class="panel" style="margin-top:12px">
        <div class="paper-t">三、高分怎么拆（按 2025/2026 定型结构：客观 81 + 综合 19）</div>
        <div style="overflow-x:auto"><table class="tb">
          <tr><th>题型</th><th>满分</th><th>建议得分</th><th>怎么拿</th></tr>
          <tr><td>单选</td><td>30</td><td>27—30</td><td>全是唯一正确答案的记忆题，错一道就是知识点没背到</td></tr>
          <tr><td>多选</td><td>20</td><td>16—20</td><td>只选有把握的，少选还有 1 分，多选直接归零</td></tr>
          <tr><td>判断</td><td>10</td><td>8—10</td><td>2024 起的新题型，专考「绝对化表述」——出现「只能、唯一、一定」先警惕</td></tr>
          <tr><td>填空</td><td>21</td><td>15—18</td><td>答案唯一：快捷键、术语、数字，靠精背 724 条＋真题原句</td></tr>
          <tr><td>综合</td><td>19</td><td>12—16</td><td>按步骤写，一个步骤一个分点；公式、子网计算必须写出过程</td></tr>
        </table></div>
        <p class="mini" style="margin-bottom:0">客观题三道大题（单、多、判）共 60 分，是高分的地基；填空和综合尽量少丢分。</p>
      </div>

      <div class="panel" style="margin-top:12px">
        <div class="paper-t">四、四阶段（按 100 天排，可等比压缩）</div>
        <ol style="margin:8px 0 0;padding-left:20px;line-height:2">
          <li><b>第 1—30 天 · 过一遍</b>：九章「讲义精背」每天 25 条，配「刷本章」20 题。目标是把 724 条过完一遍，知道每章考什么。</li>
          <li><b>第 31—55 天 · 摸真题</b>：2021—2023 三套按「逐题练」做，不限时，错题直接进错题本；每套做完回看对应章节精背。</li>
          <li><b>第 56—80 天 · 打新结构</b>：2024、2025 两套整卷限时 90 分钟模考，重点练判断和综合题；同时「专项特训」每天 50 题补细节。</li>
          <li><b>第 81—100 天 · 收口</b>：真题二刷（要求稳定高分）、错题本清零、综合题默写公式（SUM / IF / COUNTIF / 子网计算）。</li>
        </ol>
      </div>

      <div class="panel" style="margin-top:12px">
        <div class="paper-t">五、五年里反复出现的坑</div>
        <ul style="margin:8px 0 0;padding-left:20px;line-height:2">
          <li>进制互转算错一步全错：八进制 76 → 先算十进制 62 → 再转 3E₁₆。</li>
          <li>ASCII 大小顺序：数字 &lt; 大写 &lt; 小写，'1'=49、'A'=65、'a'=97，差 32。</li>
          <li>判断题爱考「母版 / 主题 / 唯一 MAC / 流媒体 / 补码」这一类半对表述。</li>
          <li>Excel 引用里 $ 最多两个，$$M6 这种必错；IF 的文本参数要加英文双引号。</li>
          <li>子网判断先做「与」运算求网络号，再比是否同一段，别凭感觉看数字大小。</li>
        </ul>
      </div>

      <div class="row" style="margin-top:16px">
        <a class="btn brand" href="#/real">去刷历年真题</a>
        <a class="btn line" href="#/exam">2026 整卷模考</a>
        <a class="btn line" href="#/book">背讲义精背</a>
      </div>`;
  }

  /* ---------- 计算题公式手册 ---------- */
  let fmQ = null;
  function fmFlat() {
    const out = [];
    (window.FORMULA ? window.FORMULA.groups : []).forEach(g => g.items.forEach(it => out.push(it)));
    return out;
  }
  function viewFormula() {
    const F = window.FORMULA;
    if (!F) return '<div class="empty">公式数据没有加载</div>';
    const quick = F.quick.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
    const flat = fmFlat();
    const exN = flat.reduce((a, it) => a + ((it.ex && it.ex.length) || 0), 0);
    const body = F.groups.map(g => `
      <h2 style="margin-top:26px">${esc(g.title)}</h2>
      <div class="sub">${esc(g.sub)}</div>
      ${g.items.map(it => `
        <div class="panel fm">
          <div class="fm-n">${esc(it.n)}</div>
          <div class="fm-f">${esc(it.f)}</div>
          ${it.sym && it.sym.length ? `<div class="fm-lb">符号是什么意思</div>
            <ul class="fm-sym">${it.sym.map(([a, b]) => `<li><b>${esc(a)}</b>${esc(b)}</li>`).join('')}</ul>` : ''}
          ${it.steps && it.steps.length ? `<div class="fm-lb">做题步骤</div>
            <ol class="fm-steps">${it.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
          ${it.ex && it.ex.length ? it.ex.map(e => `
            <div class="fm-ex">
              <div class="fm-q">例 ${esc(e.q)}</div>
              ${e.s && e.s.length ? `<div class="fm-calc">${e.s.map(s => `<div>${esc(s)}</div>`).join('')}</div>` : ''}
              <div class="fm-a">答案：${esc(e.a)}</div>
            </div>`).join('') : ''}
          ${it.trap ? `<div class="fm-trap">易错：${esc(it.trap)}</div>` : ''}
        </div>`).join('')}`).join('');
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>计算题公式</div>
      <h1>计算题公式手册</h1>
      <div class="sub">${F.quick.length} 条考场速查、${flat.length} 个公式考点、${exN} 道例题（真题原题＋同型练习），每个符号、每一步算式都写出来，考前翻一遍就够。</div>
      <div class="panel" style="margin-top:16px">
        <div class="paper-t">考场速查表（先背这一张）</div>
        <div style="overflow-x:auto"><table class="tb tb-wrap"><tr><th>算什么</th><th>用什么公式</th></tr>${quick}</table></div>
      </div>
      ${body}
      ${(() => {
        if (!flat.length) return '';
        const it = fmQ ? flat[fmQ.i % flat.length] : null;
        return `<div class="panel" style="margin-top:22px">
          <div class="paper-t">自测：遮住答案，先自己说一遍公式</div>
          ${it ? `<div class="fm-n" style="margin-top:10px">${esc(it.n)}</div>
            ${fmQ.show ? `<div class="fm-f">${esc(it.f)}</div>` : `<div class="fm-hide">先在心里默一遍，再点「看答案」核对</div>`}
            <div class="row" style="margin-top:12px">
              <button class="btn brand sm" data-act="fmShow">看答案</button>
              <button class="btn line sm" data-act="fmNext">换一条 ↻</button>
            </div>`
          : `<div class="sub" style="margin-top:8px">共 ${flat.length} 条公式，随机抽一条考自己。</div>
            <div class="row" style="margin-top:10px"><button class="btn brand sm" data-act="fmNext">随机抽一条</button></div>`}
        </div>`;
      })()}
      <div class="row" style="margin-top:20px">
        <a class="btn brand" href="#/real">拿真题验算</a>
        <a class="btn line" href="#/plan">看 高分路线</a>
      </div>`;
  }

  function startPaper(key, name) {
    const z = paperQs(key);
    if (!z.length) { alert('这份卷子还没有题目'); return; }
    const p = PAPERS.find(x => x.key === key);
    const full = z.reduce((a, q) => a + qWeight(q), 0);
    D = { ids: z.map(q => q.id), i: 0, resp: {}, checked: {}, revealed: {}, self: {}, t0: Date.now(), mode: 'exam', title: name, active: true, paperKey: key, baseKey: key, baseTitle: name, kind: 'paper', min: (p && p.min) || 90, full: full };
    clearInterval(timerId); timerId = setInterval(tickTimer, 1000);
    if (location.hash === '#/drill') render(); else location.hash = '#/drill';
  }

  // 用任意一组题（错题重考/错题本）以考试模式开卷，交卷同样出分并记录
  function startExamIds(ids, opt) {
    opt = opt || {};
    if (!ids || !ids.length) { alert('没有可重考的题目'); return; }
    const full = ids.reduce((a, id) => { const q = qById(id); return a + (q ? qWeight(q) : 0); }, 0);
    D = {
      ids: ids.slice(), i: 0, resp: {}, checked: {}, revealed: {}, self: {}, t0: Date.now(),
      mode: 'exam', active: true,
      title: opt.title || '错题重考',
      paperKey: opt.paperKey || 'custom',
      baseKey: opt.baseKey || opt.paperKey || 'custom',
      baseTitle: opt.baseTitle || opt.title || '考试',
      kind: opt.kind || 'wrong',
      min: opt.min || 40, full: full
    };
    clearInterval(timerId); timerId = setInterval(tickTimer, 1000);
    if (location.hash === '#/drill') render(); else location.hash = '#/drill';
  }

  function examIntro() {
    const z = QB.filter(q => q.src === '2026真题');
    return `<div class="crumb"><a href="#/">首页</a><span>/</span>2026 真题</div>
      <h1>江西省 2026 年专升本《信息技术》真题</h1>
      <div class="sub">满分 100 分 · 单选 10×3、多选 5×4、判断 5×2、填空 7×3、综合应用 19 分 · 建议 50 分钟</div>
      <div class="panel" style="margin-top:16px">
        <p style="margin-top:0">这份卷子已经按原题顺序录入（${z.length} 题），提交后自动判分，综合应用题按参考答案自评。</p>
        <div class="row"><button class="btn brand" data-act="startExam">开始模拟</button>
        <a class="btn line" href="#/drill?ch=basic">先看基础章考点</a></div>
      </div>`;
  }

  /* ---------- 事件 ---------- */
  let cfg = { ch: '', types: [], mode: 'seq', limit: 20, scope: 'new' };

  document.addEventListener('click', function (e) {
    if (e.target.closest('.nav-item[href="#/drill"]')) { D = null; clearInterval(timerId); timerId = null; }
    const t = e.target.closest('[data-act]');
    const tab = e.target.closest('[data-tab]');
    if (tab) { chTab = tab.dataset.tab; render(); return; }
    if (!t) return;
    const act = t.dataset.act;

    if (act === 'go') { location.hash = t.dataset.href.replace(/^#/, ''); return; }

    if (act === 'chartKey') { examChartKey = t.dataset.k || '__all__'; render(); return; }

    if (act === 'quick20') {
      cfg = { ch: '', types: [], mode: 'random', limit: 20, scope: 'new' };
      startDrill({ mode: 'random', limit: 20, scope: 'new', title: '没刷过的 20 题' });
      return;
    }
    if (act === 'chStart') {
      const ch = t.dataset.ch || '';
      cfg = { ch: ch, types: [], mode: 'seq', limit: 0, scope: 'new' };
      startDrill({ ch: ch, mode: 'seq', scope: 'new', title: chOf(ch).name + ' · 只刷没做过的' });
      return;
    }
    if (act === 'ybStart') {
      const ch = t.dataset.ch || '';
      const ty = t.dataset.type;
      const all = t.dataset.all === '1';
      startDrill({
        ch: ch, types: ty ? [ty] : [], mode: 'random',
        limit: ch || ty ? 0 : 50, set: 'yb', scope: all ? 'all' : 'new',
        title: '专项特训' + (ch ? ' · ' + chOf(ch).name : ty ? ' · ' + TN[ty] : '') + (all ? '（含已刷）' : '（没刷过的）')
      });
      return;
    }
    if (act === 'startPaper') {
      D = null;
      startPaper(t.dataset.k, t.dataset.n);
      return;
    }
    if (act === 'fmNext') {
      const flat = fmFlat();
      if (!flat.length) return;
      const y = window.scrollY || 0;
      fmQ = { i: Math.floor(Math.random() * flat.length), show: false };
      render();
      window.scrollTo({ top: y, behavior: 'instant' });
      return;
    }
    if (act === 'fmShow') {
      if (!fmQ) return;
      const y = window.scrollY || 0;
      fmQ.show = true;
      render();
      window.scrollTo({ top: y, behavior: 'instant' });
      return;
    }
    if (act === 'startReal') {
      D = null;
      startDrill({ src: t.dataset.k, title: t.dataset.n + ' · 逐题练', mode: 'seq' });
      return;
    }
    if (act === 'cfg') {
      const k = t.dataset.k, v = t.dataset.v;
      if (k === 'ch') { cfg.ch = v; }
      if (k === 'type') { cfg.types = v ? [v] : []; }
      if (k === 'mode') { cfg.mode = v; }
      if (k === 'scope') { cfg.scope = v; }
      if (k === 'limit') { cfg.limit = Number(v); }
      D = D || {}; D.cfg = cfg;
      render(); return;
    }
    if (act === 'start') {
      const sc = cfg.scope || 'new';
      const nm = (cfg.ch ? chOf(cfg.ch).name : '全部章节') + (sc === 'new' ? ' · 没刷过的' : sc === 'all' ? ' · 全部' : sc === 'wrong' ? ' · 错题' : ' · 收藏');
      startDrill({ ch: cfg.ch, types: cfg.types, mode: cfg.mode, limit: cfg.limit || 0, scope: sc, title: nm });
      return;
    }
    if (act === 'resetDone') {
      if (!confirm('清空「已刷」标记？\n错题本和收藏会保留，但所有题的「没做过」状态会恢复，判断题量会重新从头算。')) return;
      S.done = {};
      save();
      render();
      return;
    }
    if (act === 'startExam') {
      D = null;
      const z = QB.filter(q => q.src === '2026真题').sort((a, b) => a.no - b.no);
      D = { ids: z.map(q => q.id), i: 0, resp: {}, checked: {}, revealed: {}, self: {}, t0: Date.now(), mode: 'exam', title: '2026 真题模拟', active: true };
      clearInterval(timerId); timerId = setInterval(tickTimer, 1000);
      if (location.hash === '#/drill') render(); else location.hash = '#/drill';
      return;
    }
    if (act === 'bk') {
      const el = t.classList && t.classList.contains('bk-i') ? t : t.closest('.bk-i');
      if (el) el.classList.toggle('on');
      return;
    }
    if (act === 'bkAll') {
      const on = t.dataset.v === '1';
      const list = document.querySelectorAll('.bk-i');
      for (let i = 0; i < list.length; i++) {
        if (on) list[i].classList.add('on'); else list[i].classList.remove('on');
      }
      return;
    }
    if (act === 'exportData') { exportData(); return; }
    if (act === 'importData') { importData(); return; }
    if (act === 'sec') { t.parentElement.classList.toggle('open'); return; }
    if (act === 'pick') {
      const q = qById(D.ids[D.i]);
      if (!q) return;
      const examMode = D.mode === 'exam';
      if (!examMode && Object.prototype.hasOwnProperty.call(D.checked, q.id)) return;
      const L = t.dataset.l;
      if (q.type === 'multi') {
        const arr = (D.resp[q.id] || []).slice();
        const i = arr.indexOf(L);
        if (i >= 0) arr.splice(i, 1); else arr.push(L);
        D.resp[q.id] = arr;
        render();
      } else {
        D.resp[q.id] = [L];
        if (examMode) render(); else submitAnswer();
      }
      return;
    }
    if (act === 'submit') { submitAnswer(); return; }
    if (act === 'self') { submitAnswer(t.dataset.v === '1'); return; }
    if (act === 'selfScore') {
      D.self = D.self || {};
      D.self[t.dataset.id] = Number(t.dataset.v);
      syncExamRecord();
      render(); return;
    }
    if (act === 'next') {
      const el = document.getElementById('blankIn');
      const cur = qById(D.ids[D.i]);
      if (el && cur && (cur.type === 'blank' || cur.type === 'short')) D.resp[cur.id] = el.value;
      if (D.i + 1 >= D.ids.length) { if (D.mode === 'exam') examFinalize(); else { D.finished = true; render(); } }
      else { D.i++; render(); }
      return;
    }
    if (act === 'prev') { if (D.i > 0) { D.i--; render(); } return; }
    if (act === 'finish') { if (confirm('确定交卷？未作答的题会算错。')) { examFinalize(); } return; }
    if (act === 'again') {
      const ids = D.ids.slice();
      if (D.paperKey || D.mode === 'exam') {
        startExamIds(ids, {
          paperKey: D.paperKey, baseKey: D.baseKey || D.paperKey,
          baseTitle: D.baseTitle || D.title, title: D.title,
          kind: D.kind || 'paper', min: D.min || 90
        });
      } else {
        D = { ids: ids, i: 0, resp: {}, checked: {}, revealed: {}, self: {}, t0: Date.now(), active: true, mode: 'practice', title: D.title };
        render();
      }
      return;
    }
    if (act === 'redoWrongExam') {
      const ids = examWrongIds();
      if (!ids.length) return;
      const baseTitle = D.baseTitle || D.title || '本卷';
      startExamIds(ids, {
        paperKey: 'wrong:' + (D.baseKey || D.paperKey || 'custom'),
        baseKey: D.baseKey || D.paperKey || 'custom',
        baseTitle: baseTitle, title: baseTitle + ' · 错题重考',
        kind: 'wrong', min: Math.max(20, Math.round((D.min || 40) / 2))
      });
      return;
    }
    if (act === 'redoWrong') {
      const ids = Object.keys(D.checked).filter(id => !D.checked[id]);
      if (!ids.length) return;
      D = { ids: ids, i: 0, resp: {}, checked: {}, revealed: {}, self: {}, t0: Date.now(), active: true, mode: 'practice', title: '错题重做' };
      render(); return;
    }
    if (act === 'wrongExamAll') {
      const ids = Object.keys(S.wrong).filter(id => { const q = qById(id); return q && q.type !== 'short'; });
      if (!ids.length) { alert('错题本里暂时没有可重考的客观题'); return; }
      startExamIds(ids, {
        paperKey: 'wrong:wrongbook', baseKey: 'wrongbook',
        baseTitle: '错题本', title: '错题本 · 错题重考', kind: 'wrong', min: 50
      });
      return;
    }
    if (act === 'fav') {
      const q = qById(D.ids[D.i]);
      if (S.fav[q.id]) delete S.fav[q.id]; else S.fav[q.id] = 1;
      save(); render(); return;
    }
    if (act === 'drillWrong') {
      const ids = Object.keys(S.wrong).filter(id => qById(id));
      if (!ids.length) return;
      D = { ids: ids, i: 0, resp: {}, checked: {}, revealed: {}, self: {}, t0: Date.now(), active: true, mode: 'practice', title: '错题重练' };
      location.hash = '#/drill'; render(); return;
    }
    if (act === 'clearWrong') {
      if (confirm('清空错题本？')) { S.wrong = {}; save(); render(); }
      return;
    }
    if (act === 'drillFav') {
      const ids = Object.keys(S.fav).filter(id => qById(id));
      if (!ids.length) return;
      D = { ids: ids, i: 0, resp: {}, checked: {}, revealed: {}, self: {}, t0: Date.now(), active: true, mode: 'practice', title: '收藏题' };
      location.hash = '#/drill'; render(); return;
    }
    if (act === 'openQ') {
      D = { ids: [t.dataset.id], i: 0, resp: {}, checked: {}, revealed: {}, self: {}, t0: Date.now(), active: true, mode: 'practice', title: '单题回顾' };
      location.hash = '#/drill'; render(); return;
    }
  });

  document.addEventListener('keydown', function (e) {
    const { seg } = parseHash();
    if (seg[0] !== 'drill' || !D || !D.ids.length) return;
    const q = qById(D.ids[D.i]);
    if (!q || D.checked[q.id]) return;
    if (q.type === 'single' || q.type === 'judge') {
      const i = ['a', 'b', 'c', 'd'].indexOf(e.key.toLowerCase());
      if (i >= 0 && i < q.opts.length) {
        D.resp[q.id] = [letters[i]];
        submitAnswer();
      }
    }
    if (e.key === 'Enter' && q.type === 'blank') submitAnswer();
  });

  window.addEventListener('hashchange', function () {
    const { seg } = parseHash();
    if (seg[0] !== 'drill' && timerId) { clearInterval(timerId); timerId = null; }
    if (seg[0] === 'drill' && D && D.mode === 'exam' && !timerId) timerId = setInterval(tickTimer, 1000);
    render();
  });

  buildNav();
  render();
})();