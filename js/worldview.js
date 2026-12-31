// 与小手机 web-hud/js/hud-views.js 的 MODE 共用选项、条目名称和存储键。
// 世界书主题独立于开局卡片模式，始终只操作指定主世界书。
const Worldview = (() => {
  'use strict';
  const BOOK = '花园巡防官';
  const MODE_STORAGE_KEY = 'ef_hud_worldbook_mode_v1';

  const ORC_MODES = [
    { id: 'none', label: '无', enable: ['世界总览', '社会设定'] },
    { id: 'slave', label: '兽人为奴', enable: ['世界总览-兽人', '社会设定-兽人为奴', '民众共识-兽人俯身为奴', '学生共识-兽人俯身为奴', '引欲人共识-兽人相关', '动机推演-兽人俯身为奴', '日常生态-兽人俯身为奴', 'AI演绎指导-第一层-兽人俯身为奴', 'AI演绎指导-第二层-兽人俯身为奴', 'AI演绎指导-第三层-兽人俯身为奴'] },
    { id: 'equal', label: '种族平等', enable: ['世界总览-兽人', '社会设定-种族平等', '引欲人共识-兽人相关', '动机推演-兽人种族平等', '叙事偏好-兽人种族平等', '日常生态-兽人种族平等', 'AI演绎指导-第一层-兽人种族平等', 'AI演绎指导-第二层-兽人种族平等', 'AI演绎指导-第三层-兽人种族平等'] },
    { id: 'rule', label: '兽人主宰', enable: ['世界总览-兽人', '社会设定-兽人主宰', '民众共识-兽人主宰', '学生共识-兽人主宰', '巡防官共识-兽人主宰', '引欲人共识-兽人相关', '动机推演-兽人主宰', '日常生态-兽人主宰', 'AI演绎指导-第一层-兽人主宰', 'AI演绎指导-第二层-兽人主宰', 'AI演绎指导-第三层-兽人主宰'] }
  ];

  const STAGE_MODES = [
    { id: 'garden', label: '花园主题', enable: ['花园标准模式-舞台'] },
    { id: 'academy', label: '学院主题', enable: ['学院模式-舞台', '学院模式-身份边界'] }
  ];

  const STYLE_GROUPS = {
    garden: [
      { id: '', label: '不限', enable: [] },
      { id: '花园风格-轻松日常', label: '轻松日常', enable: ['花园场景风格-轻松日常', '花园互动风格-轻松日常'] },
      { id: '花园风格-写实正剧', label: '写实正剧', enable: ['花园场景风格-写实正剧', '花园互动风格-写实正剧'] },
      { id: '花园风格-暗黑压抑', label: '暗黑压抑', enable: ['花园场景风格-暗黑压抑', '花园互动风格-暗黑压抑'] },
      { id: '花园风格-纯爱甜宠', label: '纯爱甜宠', enable: ['花园场景风格-纯爱甜宠', '花园互动风格-纯爱甜宠'] },
      { id: '花园风格-高涩纵欲', label: '高涩纵欲', enable: ['花园场景风格-高涩纵欲', '花园互动风格-高涩纵欲'] },
    ],
    academy: [
      { id: '', label: '不限', enable: [] },
      { id: '学院风格-青春日常', label: '青春日常', enable: ['学院场景风格-青春日常', '学院互动风格-青春日常'] },
      { id: '学院风格-校园轻喜剧', label: '校园轻喜剧', enable: ['学院场景风格-校园轻喜剧', '学院互动风格-校园轻喜剧'] },
      { id: '学院风格-阶层暗流', label: '阶层暗流', enable: ['学院场景风格-阶层暗流', '学院互动风格-阶层暗流'] },
      { id: '学院风格-纯爱甜宠', label: '纯爱甜宠', enable: ['学院场景风格-纯爱甜宠', '学院互动风格-纯爱甜宠'] },
      { id: '学院风格-放纵校园', label: '放纵校园', enable: ['学院场景风格-放纵校园', '学院互动风格-放纵校园'] },
    ]
  };

  const VAR_MODES = [
    { id: 'on', label: '开启变量', enable: ['人物档案（变量部分）', '变量模式联动', '输出格式（变量版）', '变量更新规则', '日志变量更新规则', '经济变量更新规则', '变量输出格式', '<---变量输出要求--->', '指导-变量指导', '<---剧情日志区--->', '<---当前状态参考--->', '参考-时间与地点', '参考-当前地点参考资料', '参考-用户基础档案', '参考-用户引欲体系', '参考-用户温和渴求体感', '参考-用户异常状态参考', '参考-用户资产与随身物品', '参考-人物关系与底色', '参考-在场角色存在感', '参考-既成事实', '<---任务体系--->', '参考-进行中普通任务', '<---待处理事件--->', '驱动-当前首要事件', '驱动-预约及约定', '驱动-突发事件', '<---相关约束--->', '约束-当前地点约束', '约束-用户身份与能力权限', '约束-人物关系与好感约束', '约束-临场通用红线'] },
    { id: 'off', label: '关闭变量', enable: ['输出格式'] }
  ];

  const DEFAULT_MODE_STATE = { orcMode: 'none', stageMode: 'garden', styleEntry: '花园风格-轻松日常', varMode: 'on' };


  function loadModeState() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(MODE_STORAGE_KEY)); } catch (_) {}
    const state = { ...DEFAULT_MODE_STATE };
    for (const [key, options] of [['orcMode', ORC_MODES], ['stageMode', STAGE_MODES], ['varMode', VAR_MODES]]) {
      if (options.some(option => option.id === saved?.[key])) state[key] = saved[key];
    }
    const styles = STYLE_GROUPS[state.stageMode];
    state.styleEntry = styles.some(style => style.id === saved?.styleEntry) ? saved.styleEntry : styles[1].id;
    return state;
  }

  function buildModeDiff(st) {
    const allManaged = new Set();
    ORC_MODES.forEach((m) => m.enable.forEach((n) => allManaged.add(n)));
    STAGE_MODES.forEach((m) => m.enable.forEach((n) => allManaged.add(n)));
    VAR_MODES.forEach((m) => m.enable.forEach((n) => allManaged.add(n)));
    Object.values(STYLE_GROUPS).forEach((arr) => arr.forEach((s) => (s.enable || []).forEach((n) => allManaged.add(n))));

    const enableSet = new Set();
    const orc = ORC_MODES.find((m) => m.id === st.orcMode) || ORC_MODES[0];
    const stage = STAGE_MODES.find((m) => m.id === st.stageMode) || STAGE_MODES[0];
    const vMode = VAR_MODES.find((m) => m.id === st.varMode) || VAR_MODES[0];
    orc.enable.forEach((n) => enableSet.add(n));
    stage.enable.forEach((n) => enableSet.add(n));
    vMode.enable.forEach((n) => enableSet.add(n));
    const stageStyles = STYLE_GROUPS[stage.id] || [];
    const activeStyle = stageStyles.find((s) => s.id === st.styleEntry);
    if (activeStyle && Array.isArray(activeStyle.enable)) {
      activeStyle.enable.forEach((n) => enableSet.add(n));
    }

    const disableNames = Array.from(allManaged).filter((n) => !enableSet.has(n));
    return { enableNames: Array.from(enableSet), disableNames };
  }

  // 兼容小手机注入的开局桥接、独立酒馆页面和父窗口的 TavernHelper。
  function api(name) {
    for (const frame of [window, window.parent]) {
      try {
        for (const host of [frame, frame.TavernHelper, frame.__LP_OPENING_BRIDGE__]) {
          if (typeof host?.[name] === 'function') return host[name].bind(host);
        }
      } catch (_) { /* 跨域父窗口无法直接读取。 */ }
    }
    return null;
  }

  function checkResult(result) {
    if (result === false || result?.ok === false) throw new Error(result?.error || '写入失败');
  }

  async function syncBook(state) {
    const { enableNames, disableNames } = buildModeDiff(state);
    const target = new Map(disableNames.map(name => [name, false]));
    enableNames.forEach(name => target.set(name, true));
    const read = api('getLorebookEntries');
    const write = api('setLorebookEntries');
    const update = api('updateWorldbookWith');
    const getBook = api('getWorldbook');
    const replace = api('replaceWorldbook');
    let count = 0;

    function changes(entries, legacy) {
      if (!Array.isArray(entries) || !entries.length) throw new Error('未读取到《' + BOOK + '》条目');
      const edits = new Map();
      let matched = 0;
      for (const entry of entries) {
        if (!entry) continue;
        const name = String((legacy ? entry.comment || entry.name : entry.name || entry.comment) || '').trim();
        if (!target.has(name)) continue;
        matched++;
        const enabled = target.get(name);
        if (entry.enabled !== enabled || ('disable' in entry && entry.disable !== !enabled)) {
          edits.set(entry, enabled);
        }
      }
      if (!matched) throw new Error('没有匹配的 MODE 条目');
      count = edits.size;
      return edits;
    }

    function apply(entries) {
      const edits = changes(entries, false);
      return entries.map(entry => {
        if (!edits.has(entry)) return entry;
        const enabled = edits.get(entry);
        const next = { ...entry, enabled };
        if ('disable' in entry) next.disable = !enabled;
        return next;
      });
    }

    if (read && write) {
      const entries = await read(BOOK, { fields: ['uid', 'comment', 'enabled'] });
      const edits = changes(entries, true);
      const updates = Array.from(edits, ([entry, enabled]) => ({ uid: entry.uid, enabled }));
      if (updates.some(item => item.uid == null)) throw new Error('条目缺少 UID');
      if (updates.length) checkResult(await write(BOOK, updates));
    } else if (update) {
      checkResult(await update(BOOK, apply));
    } else if (getBook && replace) {
      const next = apply(await getBook(BOOK));
      if (count) checkResult(await replace(BOOK, next));
    } else {
      throw new Error('未连接世界书接口，仅在本地预览');
    }
    return count;
  }

  const panel = document.querySelector('.worldview-section');
  const body = document.getElementById('worldview-options');
  document.getElementById('worldview-name').textContent = BOOK;
  const feedback = document.getElementById('mode-feedback');
  let state;
  let queue = Promise.resolve();
  let revision = 0;

  function render() {
    const styles = STYLE_GROUPS[state.stageMode];
    const groups = [
      ['orc', '兽人模式', ORC_MODES, state.orcMode],
      ['stage', '主题切换', STAGE_MODES, state.stageMode],
      ['style', '风格指导 · ' + (state.stageMode === 'academy' ? '学院风格' : '花园风格'), styles, state.styleEntry],
      ['var', '变量开关' + (state.varMode === 'off' ? ' · 已关闭（纯文本模式）' : ''), VAR_MODES, state.varMode]
    ];
    // 按钮内容仅取自上方的固定选项，不插入来自世界书的文本。
    body.innerHTML = groups.map(([key, title, options, selected]) => {
      const buttons = options.map(({ id, label }) =>
        `<button type="button" class="btn ${selected === id ? 'btn-primary' : 'btn-secondary'}"
          data-m-${key}="${id}" aria-pressed="${selected === id}">${label}</button>`
      ).join('');
      return `<div class="worldview-group" role="group" aria-label="${title}">
        <span class="settings-label">${title}</span>
        <div class="worldview-preset-buttons">${buttons}</div>
      </div>`;
    }).join('');
  }

  function notify(message, error = false) {
    feedback.classList.toggle('is-error', error);
    feedback.textContent = message;
  }

  function commit(label) {
    const snapshot = { ...state };
    const current = ++revision;
    try { localStorage.setItem(MODE_STORAGE_KEY, JSON.stringify(snapshot)); } catch (_) {}
    render();
    notify('正在同步世界书…');
    // 串行写入，避免快速切换时较早的请求覆盖新选择。
    queue = queue.then(async () => {
      if (current !== revision) return;
      try {
        const count = await syncBook(snapshot);
        if (current === revision) notify(label + '（已同步，改动 ' + count + ' 条）');
      } catch (err) {
        if (current === revision) notify('世界书未同步，' + err.message, true);
      }
    });
  }

  panel.addEventListener('click', event => {
    const btn = event.target.closest('button:enabled');
    if (!btn) return;
    const { mOrc, mStage, mStyle, mVar } = btn.dataset;
    if (mOrc !== undefined) {
      state.orcMode = mOrc;
      commit('兽人模式 · ' + btn.textContent);
    } else if (mStage !== undefined) {
      state.stageMode = mStage;
      state.styleEntry = STYLE_GROUPS[mStage][1].id;
      commit('主题切换 · ' + btn.textContent);
    } else if (mStyle !== undefined) {
      state.styleEntry = mStyle;
      commit('风格指导 · ' + btn.textContent);
    } else if (mVar !== undefined) {
      state.varMode = mVar;
      commit('变量开关 · ' + btn.textContent);
    } else if (btn.id === 'm-reset-def') {
      state = { ...DEFAULT_MODE_STATE };
      commit('已恢复默认（无兽人 · 花园主题 · 轻松日常 · 开启变量）');
    }
    const replacement = Array.from(body.querySelectorAll('button')).find(b => b.textContent === btn.textContent);
    replacement?.focus({ preventScroll: true });
  });

  function open() {
    state = loadModeState();
    notify('');
    render();
  }

  return { open };
})();

