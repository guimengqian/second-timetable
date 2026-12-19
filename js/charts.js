/* 第二版图表（浅色）。数据全部来自 assets/data/story.json，由 tools/build_data.py 从 research/ 原始表计算。 */
(function () {
  const C = {ink:'#27323d', text:'#3d4853', muted:'#6f7a84', line:'#e2dccd', paper:'#f7f3ea', card:'#fffdf8',
    blue:'#3b78b0', blueL:'#d6e4ee', coral:'#d4573b', coralD:'#a8412a', coralL:'#f6d8cd', green:'#2f9a76', gray:'#a7a39a', sand:'#ddd6c6'};
  const tip = document.createElement('div'); tip.className = 'tip'; tip.id = 'chart-tooltip'; tip.setAttribute('role', 'tooltip'); document.body.append(tip);
  let tipTarget = null;
  const hideTip = () => { tip.classList.remove('show'); tipTarget?.removeAttribute?.('aria-describedby'); tipTarget = null; };
  function showTip(ev, html, node) {
    hideTip(); tipTarget = node; tip.innerHTML = html; tip.classList.add('show');
    node.setAttribute?.('aria-describedby', tip.id);
    const r = node.getBoundingClientRect(), box = tip.getBoundingClientRect();
    const x = ev.clientX || (r.left + r.width / 2), y = ev.clientY || r.top;
    tip.style.left = Math.max(10, Math.min(x + 12, document.documentElement.clientWidth - box.width - 10)) + 'px';
    tip.style.top = Math.max(10, Math.min(y + 16, innerHeight - box.height - 10)) + 'px';
  }
  window.chartTip = {show: showTip, hide: hideTip};
  const plain = h => h.replace(/<br\s*\/?\s*>/g, '，').replace(/<[^>]*>/g, '');
  function bindTip(sel, fn) {
    sel.attr('tabindex', 0).attr('role', 'graphics-symbol').attr('aria-label', d => plain(fn(d)))
      .on('pointerenter', function (ev, d) { if (ev.pointerType !== 'touch') showTip(ev, fn(d), this); })
      .on('pointerleave', ev => { if (ev.pointerType !== 'touch') hideTip(); })
      .on('click', function (ev, d) { showTip(ev, fn(d), this); })
      .on('focus', function (ev, d) { showTip(ev, fn(d), this); }).on('blur', hideTip);
    return sel;
  }
  function bindTipEl(el, html) {
    el.tabIndex = 0; el.setAttribute('aria-label', plain(html));
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') showTip(e, html, el); });
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hideTip(); });
    el.addEventListener('click', e => showTip(e, html, el));
    el.addEventListener('focus', e => showTip(e, html, el)); el.addEventListener('blur', hideTip);
  }
  addEventListener('scroll', hideTip, {passive: true});
  addEventListener('resize', hideTip, {passive: true});
  document.addEventListener('pointerdown', e => { if (tipTarget && !tipTarget.contains?.(e.target) && !e.target.closest?.('.wk-c')) hideTip(); }, {passive: true});
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });

  const pct = (a, b) => Math.round(a / b * 100) + '%';
  const small = W => W < 560;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  function svg(el, W, H) {
    return d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H)
      .attr('role', 'group').attr('aria-label', el.closest('figure')?.querySelector('figcaption b')?.textContent || '');
  }
  function text(g, x, y, value, size = 13, color = C.text, anchor = 'start') {
    return g.append('text').attr('x', x).attr('y', y).attr('fill', color).attr('font-size', size).attr('text-anchor', anchor).text(value);
  }
  function wrap(g, x, y, value, width, size = 13, color = C.text, anchor = 'start') {
    const cap = Math.max(1, Math.floor(width / size)), lines = [];
    for (let i = 0; i < value.length; i += cap) lines.push(value.slice(i, i + cap));
    const t = text(g, x, y, '', size, color, anchor);
    lines.forEach((line, i) => t.append('tspan').attr('x', x).attr('dy', i ? size * 1.45 : 0).text(line));
    return lines.length * size * 1.45;
  }
  function rect(g, x, y, w, h, c, r = 3) { return g.append('rect').attr('x', x).attr('y', y).attr('width', Math.max(0, w)).attr('height', h).attr('rx', r).attr('fill', c); }
  function legendHTML(el, items) {
    const d = document.createElement('div'); d.className = 'chart-legend';
    d.innerHTML = items.map(([l, c, extra]) => `<span><i style="background:${c};${extra || ''}"></i>${l}</span>`).join('');
    el.prepend(d);
  }
  // ---------------------------------------------------------------- 引子
  function cut16(el, D, W) {
    const groups = D.cuc_cut16.groups.map(([name, how, items, n]) => ({name, how, items, n}))
      .concat([{name: '另一端：新增', how: '2024年度教育部备案 / 审批', items: D.cuc_cut16.added, n: D.cuc_cut16.added.length, add: true}]);
    const cols = small(W) ? 2 : 5, gap = 8, cw = (W - gap * (cols - 1)) / cols, ch = 44;
    let H = 0;
    groups.forEach(gr => { gr.y = H; gr.head = 46 + Math.ceil(gr.how.length / Math.floor((W - 44) / 12)) * 18; H += gr.head + Math.ceil(gr.items.length / cols) * (ch + gap) + 18; });
    const s = svg(el, W, H);
    groups.forEach(gr => {
      const g = s.append('g').attr('transform', `translate(0,${gr.y})`);
      text(g, 0, 32, gr.n, 28, gr.add ? C.blue : C.coralD).attr('font-weight', 800); text(g, 40, 18, gr.name, 15, C.ink).attr('font-weight', 600);
      wrap(g, 40, 38, gr.how, W - 44, 12, C.muted);
      gr.items.forEach((it, i) => {
        const x = (i % cols) * (cw + gap), y = gr.head + Math.floor(i / cols) * (ch + gap), unnamed = it.includes('未列名');
        const cell = g.append('g');
        rect(cell, x, y, cw, ch, unnamed ? 'none' : gr.add ? C.blueL : C.coralL, 6).attr('stroke', unnamed ? C.gray : 'none').attr('stroke-dasharray', '4 3');
        const cap = Math.floor((cw - 12) / 12), lines = Math.ceil(it.length / cap);
        const t = text(cell, x + cw / 2, y + (ch - lines * 17) / 2 + 13, '', 12, C.ink, 'middle');
        for (let n = 0; n < lines; n++) t.append('tspan').attr('x', x + cw / 2).attr('dy', n ? 17 : 0).text(it.slice(n * cap, (n + 1) * cap));
      });
    });
  }
  function moe0503(el, D, W) {
    const rows = D.moe_0503_years; if (!rows) return;
    const keys = [['传统五专业', C.coral], ['网络与新媒体', C.blue], ['其他新兴专业', C.gray]];
    const compact = small(W), L = 34, T = 26, B = compact ? 70 : 56, H = 400, s = svg(el, W, H);
    legendHTML(el, keys.map(([k, c]) => [k, c]));
    const x = d3.scaleBand().domain(rows.map(d => d.year)).range([L, W - 6]).padding(.34), y = d3.scaleLinear().domain([-40, 72]).range([H - B, T]);
    [-40, -20, 0, 20, 40, 60].forEach(v => { s.append('line').attr('x1', L).attr('x2', W - 6).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', v ? C.line : C.ink).attr('stroke-width', v ? 1 : 1.2); text(s, L - 6, y(v) + 4, v > 0 ? '+' + v : v, 11, C.muted, 'end'); });
    text(s, L, 14, '↑ 新增专业点', 12, C.ink); text(s, L, y(-40) + 18, '↓ 撤销专业点', 12, C.coralD);
    rows.forEach(d => {
      const cx = x(d.year), bw = Math.min(x.bandwidth(), 48), ox = cx + (x.bandwidth() - bw) / 2; let acc = 0;
      keys.forEach(([k, c]) => { const v = d.add[k] || 0; if (!v) return; bindTip(rect(s, ox, y(acc + v), bw, y(acc) - y(acc + v) - 2, c, 2), () => `<b>${d.year}年度 · 新增 · ${k}</b>：${v} 个<br>当年新传类新增共 ${d3.sum(Object.values(d.add))} 个${d.二学位 ? `（含二学位 ${d.二学位} 个）` : ''}`); acc += v; });
      text(s, ox + bw / 2, y(acc) - 6, '+' + acc, 12, C.ink, 'middle').attr('font-weight', 700);
      if (d.del) { let total = 0; keys.forEach(([k, c]) => { const v = d.del[k] || 0; if (!v) return; bindTip(rect(s, ox, y(-total) + 2, bw, y(-total - v) - y(-total) - 2, c, 2), () => `<b>${d.year}年度 · 撤销 · ${k}</b>：${v} 个`); total += v; }); text(s, ox + bw / 2, y(-total) + 16, '−' + total, 12, C.coralD, 'middle').attr('font-weight', 700); }
      else { const g = s.append('g'); rect(g, ox, y(0) + 3, bw, y(-26) - y(0), 'none').attr('stroke', C.gray).attr('stroke-dasharray', '4 4'); text(g, ox + bw / 2, y(-13) + 5, '?', 16, C.muted, 'middle'); bindTip(g, () => `<b>${d.year}年度 · 撤销</b><br>教育部附件不再列逐校撤销名单，无法统计新传类`); }
      text(s, ox + bw / 2, H - B + 34, d.year, 12, C.text, 'middle');
    });
  }

  // ---------------------------------------------------------------- 第一章：招聘启事
  function statsJD(D) {
    const host = document.getElementById('stats-jd'), J = D.jobs; if (!host || !J) return;
    const mark = document.getElementById('jd-total'); if (mark) mark.textContent = `${J.n_total}条招聘启事`;
    const m = document.getElementById('m-jd');
    if (m) m.textContent = `按五类雇主分层收集招聘启事原文${J.n_total}条，涉及${J.n_employers}家用人单位，发布时间为${J.date_range[0].slice(0, 7).replace('-', '年')}月至${J.date_range[1].slice(0, 7).replace('-', '年')}月`;
    host.innerHTML = [
      [J.n_total, '条', '招聘启事原文，逐条编码'],
      [J.n_employers, '家', '用人单位，五类雇主'],
      [J.heat.find(r => r.skill === '新闻采编与判断').groups.filter(g => g.group.startsWith('互联网')).reduce((a, g) => a + g.k, 0), '条', '互联网岗位里点名“新闻采编与判断”的岗位'],
      [pct(J.heat.find(r => r.skill === 'AI工具与大模型').groups.filter(g => g.group.startsWith('互联网')).reduce((a, g) => a + g.k, 0), J.groups.filter(g => g.key.startsWith('互联网')).reduce((a, g) => a + g.n, 0)), '', '互联网岗位点名AI工具与大模型的比例'],
    ].map(([n, u, t], i) => `<div class="stat"><b class="${i > 1 ? 'hot' : ''}">${n}<small>${u}</small></b><span>${t}</span></div>`).join('');
  }
  function heat(el, D, W) {
    const J = D.jobs, groups = J.groups, rows = J.heat, compact = small(W);
    const L = compact ? 92 : 150, T = compact ? 72 : 54, rowH = compact ? 34 : 34, bandGap = 14;
    const cw = (W - L) / groups.length;
    const bands = [...new Set(rows.map(r => r.band))];
    const H = T + rows.length * rowH + (bands.length - 1) * bandGap + 6, s = svg(el, W, H);
    const col = d3.scaleLinear().domain([0, .5, 1]).range(['#fbf0ea', '#e98e76', '#9c3a24']).interpolate(d3.interpolateLab);
    groups.forEach((g, j) => {
      const cx = L + j * cw + cw / 2;
      const t = text(s, cx, compact ? 18 : 22, '', compact ? 11 : 13, C.ink, 'middle').attr('font-weight', 600);
      (compact ? g.short.split('|') : [g.label]).forEach((p, i) => t.append('tspan').attr('x', cx).attr('dy', i ? 13 : 0).text(p));
      text(s, cx, compact ? 50 : 40, `${g.n}条`, 10.5, C.muted, 'middle');
    });
    let y = T, prev = null;
    rows.forEach(r => {
      if (prev !== null && r.band !== prev) y += bandGap;
      if (r.band !== prev) text(s, 0, y - 3, r.band, 10.5, C.coralD).attr('letter-spacing', '.1em');
      prev = r.band;
      text(s, L - 10, y + rowH / 2 + 5, r.skill.replace('（通用）', ''), compact ? 11.5 : 13, C.ink, 'end');
      r.groups.forEach((g, j) => {
        const v = g.k / g.n, x = L + j * cw;
        const cell = s.append('g');
        rect(cell, x + 1.5, y + 1.5, cw - 3, rowH - 3, col(v), 3);
        text(cell, x + cw / 2, y + rowH / 2 + 5, Math.round(v * 100) + '%', compact ? 11 : 13, v > .55 ? '#fff' : C.ink, 'middle').attr('font-weight', v >= .5 ? 700 : 400);
        bindTip(cell, () => `<b>${groups[j].label} · ${r.skill}</b><br>${g.k} / ${g.n} 条岗位点名（${pct(g.k, g.n)}）`);
      });
      y += rowH;
    });
  }
  function majors(el, D, W) {
    const rows = D.jobs.majors, compact = small(W), L = compact ? 0 : 150, R = compact ? 0 : 150, rowH = compact ? 92 : 56, H = rows.length * rowH + 6, s = svg(el, W, H);
    const parts = [['限定', C.coralD, '只接受所列专业', '#fff'], ['优先', '#e9a08c', '所列专业优先', C.ink], ['未提或不限', C.sand, '未提专业或写明专业不限', C.ink]];
    legendHTML(el, parts.map(([k, c]) => [k, c]));
    const x = d3.scaleLinear().domain([0, 1]).range([L, W - R]);
    rows.forEach((r, i) => {
      const y = i * rowH, by = y + (compact ? 26 : 10);
      text(s, compact ? 0 : L - 12, y + (compact ? 16 : 30), `${r.label}`, 13.5, C.ink, compact ? 'start' : 'end').attr('font-weight', 600);
      text(s, compact ? W : L - 12, y + (compact ? 16 : 47), r.n + '条', 11.5, C.muted, 'end');
      let acc = 0;
      parts.forEach(([k, c, desc, tc]) => { const v = r[k] / r.n, w = x(acc + v) - x(acc); if (r[k]) { const g = s.append('g'); rect(g, x(acc), by, w - 2, 30, c, 3); if (w > 26) text(g, x(acc) + w / 2 - 1, by + 20, r[k], 13, tc, 'middle').attr('font-weight', 600); bindTip(g, () => `<b>${r.label}</b> · ${desc}<br>${r[k]} / ${r.n} 条（${pct(r[k], r.n)}）`); } acc += v; });
      text(s, compact ? 0 : W - R + 14, compact ? by + 50 : by + 12, `点名新传 ${r['点名新传']}条`, 12, C.text);
      text(s, compact ? W : W - R + 14, compact ? by + 50 : by + 30, `点名理工数统 ${r['点名理工数统计算机']}条`, 12, C.blue, compact ? 'end' : 'start');
    });
  }

  // ---------------------------------------------------------------- 第二章：路径与资格
  function paths(el, D, W) {
    const P = D.paths; if (!P) return;
    const compact = small(W);
    const cols = [['学分', 'credits', '学分'], ['课时', 'hours', '学时'], ['公开收费', 'fee', '元'], ['时长', 'months', '个月']];
    const max = Object.fromEntries(cols.map(([, k]) => [k, d3.max(P.rows, r => +r[k] || 0) || 1]));
    const vcol = {认: C.green, 部分认: '#c08a00', 看经历: C.blue, 不认: C.coralD};
    if (compact) {
      // 窄屏：每条路径一张卡片
      const host = d3.select(el).append('div');
      P.rows.forEach(r => {
        const card = host.append('div').style('border', `1px solid ${C.line}`).style('border-radius', '10px').style('padding', '12px 14px').style('margin-bottom', '10px').style('background', C.paper);
        card.append('div').style('font-weight', 700).style('color', C.ink).style('font-size', '15px').text(r.name);
        card.append('div').style('font-size', '12px').style('color', C.muted).style('margin-bottom', '8px').text(r.where);
        cols.forEach(([label, k, unit]) => {
          const v = r[k], row = card.append('div').style('display', 'grid').style('grid-template-columns', '64px 1fr auto').style('gap', '8px').style('align-items', 'center').style('font-size', '12.5px').style('line-height', '1.9');
          row.append('span').style('color', C.muted).text(label);
          row.append('span').append('i').style('display', 'block').style('height', '8px').style('border-radius', '4px').style('background', C.coral).style('width', v ? (v / max[k] * 100) + '%' : '0');
          row.append('span').style('color', C.ink).style('font-weight', 600).text(v ? (+v).toLocaleString() + unit : (r[k + '_note'] || '—'));
        });
        card.append('div').style('margin-top', '8px').style('font-size', '12.5px').html(`<b style="color:${vcol[r.recog] || C.ink}">${esc(r.recog_icon)} ${esc(r.recog)}</b> · ${esc(r.credential)}`);
        const iv = ivLine(r.name); if (iv) card.append('div').attr('class', 'iv-path' + (iv.pending ? ' pending' : '')).text(iv.text);
      });
      return;
    }
    const L = 220, Rw = 196, T = 40, rowH = 96, cw = (W - L - Rw) / cols.length, H = T + P.rows.length * rowH + 4, s = svg(el, W, H);
    cols.forEach(([label], j) => text(s, L + j * cw + 4, 18, label, 12.5, C.muted).attr('font-weight', 600));
    text(s, W - Rw + 8, 18, '凭证 · 资格审查', 12.5, C.muted).attr('font-weight', 600);
    P.rows.forEach((r, i) => {
      const y = T + i * rowH, g = s.append('g');
      if (i % 2 === 0) rect(g, 0, y - 8, W, rowH - 2, C.paper, 6);
      text(g, 10, y + 18, r.name, 14.5, C.ink).attr('font-weight', 700);
      wrap(g, 10, y + 38, r.where, L - 20, 11.5, C.muted);
      cols.forEach(([label, k, unit], j) => {
        const v = r[k], x = L + j * cw + 4, bw = cw - 26;
        if (v) {
          rect(g, x, y + 26, bw, 8, C.line, 4); rect(g, x, y + 26, Math.max(4, v / max[k] * bw), 8, C.coral, 4);
          text(g, x, y + 18, (+v).toLocaleString() + ' ' + unit, 14, C.ink).attr('font-weight', 700);
          if (r[k + '_note']) wrap(g, x, y + 52, r[k + '_note'], bw, 11, C.muted);
        } else wrap(g, x, y + 18, r[k + '_note'] || '—', bw, 12, C.muted);
      });
      text(g, W - Rw + 8, y + 18, `${r.recog_icon} ${r.recog}`, 14, vcol[r.recog] || C.ink).attr('font-weight', 700);
      wrap(g, W - Rw + 8, y + 37, r.credential, Rw - 12, 11.5, C.text);
      const iv = ivLine(r.name);
      if (iv) text(g, 10, y + 76, iv.text, 12, iv.pending ? '#8a5a00' : C.coralD).attr('font-weight', 600);
      bindTip(g, () => `<b>${r.name}</b>（${r.where}）<br>${cols.map(([l, k, u]) => `${l}：${r[k] ? (+r[k]).toLocaleString() + u : r[k + '_note'] || '—'}`).join('<br>')}<br>凭证：${r.credential}<br>${r.basis || ''}`);
    });
    const srcEl = document.getElementById('paths-src'); if (srcEl && P.src) srcEl.textContent = '资料来源：' + P.src;
  }
  // 路径表里每条路对应的受访者（js/interviews.js 写入 window.ivByPath）
  function ivLine(path) {
    const rs = (window.ivByPath || {})[path]; if (!rs || !rs.length) return null;
    const SC = {'北京大学': '北大', '中国人民大学': '人大', '中国传媒大学': '中传', '中央民族大学': '民大'};
    const pending = rs.some(r => !r.done);
    return {pending, text: '受访者：' + rs.map(r => `${r.alias}（${SC[r.school] || r.school}${r.direction === '没报或退出' ? '，没报' : ''}）`).join('、') + (pending ? ' · 待访谈' : '')};
  }
  function recog(el, D, W) {
    const R = D.recognition; if (!R) return;
    const creds = R.credentials, gates = R.gates, compact = small(W);
    const L = compact ? 78 : 130, T = compact ? 58 : 46, rowH = compact ? 50 : 48, cw = (W - L) / gates.length, H = T + creds.length * rowH, s = svg(el, W, H);
    const st = {认: ['✓', C.green, '#e3f2ec'], 部分认: ['◐', '#8a6400', '#fbefc9'], 看经历: ['○', C.blue, C.blueL], 看能力: ['○', C.blue, C.blueL], 看最高学历: ['—', C.muted, '#eeeae0'], 不认: ['✕', C.coralD, C.coralL]};
    legendHTML(el, [['✓ 认', '#e3f2ec'], ['◐ 部分认', '#fbefc9'], ['○ 看经历或能力', C.blueL], ['✕ 不认', C.coralL]]);
    gates.forEach((g, j) => { const t = text(s, L + j * cw + cw / 2, 16, '', compact ? 10.5 : 12.5, C.ink, 'middle').attr('font-weight', 600); g.split('·').forEach((p, i) => t.append('tspan').attr('x', L + j * cw + cw / 2).attr('dy', i ? 14 : 0).text(p + (i === 0 && g.includes('·') ? '·' : ''))); });
    creds.forEach((c, i) => {
      const y = T + i * rowH;
      wrap(s, L - 10, y + rowH / 2 + 4, c, L - 14, compact ? 11 : 13, C.ink, 'end');
      gates.forEach((g, j) => {
        const cell = R.cells.find(x => x.credential === c && x.gate === g); const x = L + j * cw;
        const grp = s.append('g');
        if (!cell) { rect(grp, x + 3, y + 3, cw - 6, rowH - 6, 'none', 6).attr('stroke', C.line).attr('stroke-dasharray', '3 3'); return; }
        const [ic, fc, bg] = st[cell.verdict] || ['?', C.ink, '#eee'];
        rect(grp, x + 3, y + 3, cw - 6, rowH - 6, bg, 6);
        text(grp, x + cw / 2, y + rowH / 2 + 5, compact ? ic : `${ic} ${cell.verdict}`, compact ? 15 : 13, fc, 'middle').attr('font-weight', 700);
        bindTip(grp, () => `<b>${c} × ${g}：${cell.verdict}</b><br>${esc(cell.basis)}<br><span style="color:${C.muted}">${esc(cell.source_name)}</span>`);
      });
    });
  }
  function seats(el, D, W) {
    const compact = small(W), cols = compact ? 10 : 20, step = compact ? (W - 20) / cols : (W - 170) / cols, rowH = compact ? 150 : 92, H = D.admissions.length * rowH, s = svg(el, W, H);
    const person = 'M0,-14 a5,5 0 1,1 0.01,0 Z M-7,-6 Q0,-9 7,-6 L8,10 L-8,10 Z';
    D.admissions.forEach((r, i) => {
      const y = i * rowH; text(s, 0, y + 19, `${r.year} ${r.short}`, 15, C.ink).attr('font-weight', 600);
      text(s, 0, y + 50, r.count, 28, C.coralD).attr('font-weight', 800);
      text(s, 36, y + 49, `/ ${r.short === '国际金融' ? '约' : ''}${r.plan}人 · ${r.status}`, 12, C.muted);
      for (let k = 0; k < r.plan; k++) s.append('path').attr('d', person).attr('transform', `translate(${(compact ? 10 : 174) + (k % cols) * step},${y + (compact ? 82 : 36) + Math.floor(k / cols) * 32})`).attr('fill', k < r.count ? C.coral : 'none').attr('stroke', k < r.count ? C.coral : C.gray).attr('stroke-width', 1.3);
      text(s, compact ? W : 174, y + (compact ? 140 : 76), `空 ${r.plan - r.count}`, 12, C.muted, compact ? 'end' : 'start');
    });
  }
  function minor(el, D, W) {
    const m = D.cuc_minor, H = small(W) ? 320 : 260, s = svg(el, W, H);
    const root = d3.hierarchy({children: m.blocks.map(([name, v]) => ({name, v}))}).sum(d => d.v); d3.treemap().size([W, H]).paddingInner(4)(root);
    root.leaves().forEach((l, i) => {
      const g = s.append('g'), fill = i === 2 ? C.coral : i ? '#8fb2cc' : C.blue; rect(g, l.x0, l.y0, l.x1 - l.x0, l.y1 - l.y0, fill, 6);
      const cellH = l.y1 - l.y0;
      text(g, l.x0 + 14, l.y0 + Math.min(50, cellH * .52), l.data.v, 40, '#fff').attr('font-weight', 800); wrap(g, l.x0 + 14, l.y0 + Math.min(76, cellH - 16), l.data.name + ' · 学分', l.x1 - l.x0 - 24, 14, '#fff');
      bindTip(g, () => `<b>${l.data.name}</b><br>${i === 2 ? m.data_courses.map(([n, c, h]) => `${n} · ${c}学分 / ${h}学时`).join('<br>') : l.data.v + '学分'}`);
    });
  }

  // ---------------------------------------------------------------- 第三章：困与访谈
  function kunbox(D) {
    const host = document.getElementById('kunbox'), K = D.kunbox; if (!host || !K) return;
    host.innerHTML = K.map(k => `<article><h4>困在${esc(k.kind)}</h4><b class="n">${esc(k.n)}<small>${esc(k.unit)}</small></b><p>${esc(k.text)}${k.url ? ` <a href="${esc(k.url)}" target="_blank" rel="noopener">来源</a>` : ''}</p></article>`).join('');
  }
  // 公开调查：每组一个小条形图
  function surveys(el, D, W) {
    const S = D.surveys; if (!S || !S.length) return;
    const compact = small(W), L = compact ? 0 : 196, barW = W - L - 54, rowH = 26, headH = 46, gap = 22;
    let H = 0; S.forEach(g => { g.y = H; H += headH + g.items.length * rowH + (compact ? g.items.length * 18 : 0) + gap; });
    const s = svg(el, W, H), x = d3.scaleLinear().domain([0, 100]).range([0, compact ? W - 54 : barW]);
    S.forEach((g, gi) => {
      const G = s.append('g').attr('transform', `translate(0,${g.y})`);
      text(G, 0, 16, g.question, 14.5, C.ink).attr('font-weight', 700);
      text(G, 0, 34, `${g.survey} · ${g.year}年 · ${g.sample}`, 11.5, C.muted);
      g.items.forEach((it, i) => {
        const y = headH + i * (rowH + (compact ? 18 : 0)), bx = compact ? 0 : L, by = y + (compact ? 18 : 4);
        if (compact) text(G, 0, y + 12, it.item, 12.5, C.text); else wrap(G, L - 12, y + 17, it.item, L - 16, 12.5, C.text, 'end');
        const row = G.append('g');
        rect(row, bx, by, x(100), 16, C.paper, 4);
        rect(row, bx, by, x(it.pct), 16, gi === 0 || g.question.includes('收获') ? C.coral : C.blue, 4);
        text(row, bx + x(it.pct) + 6, by + 13, it.pct.toFixed(it.pct % 1 ? 2 : 0) + '%', 12.5, C.ink).attr('font-weight', 700);
        bindTip(row, () => `<b>${esc(g.survey)}（${g.year}）</b><br>${esc(g.question)}：${esc(it.item)} ${it.pct}%<br><span style="color:${C.muted}">${esc(g.sample)}</span>`);
      });
    });
  }
  // 公开报道里的学生原话
  function students(D) {
    const host = document.getElementById('student-quotes'), Q = D.students; if (!host) return;
    if (!Q || !Q.length) { host.previousElementSibling?.remove(); host.remove(); return; }
    host.innerHTML = Q.map(q => `<blockquote><p>“${esc(q.quote)}”</p><cite>—— ${esc([q.speaker, q.identity].filter(Boolean).join('，'))} · <a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.publisher)} ${esc((q.publish_date || '').slice(0, 7))}</a></cite></blockquote>`).join('');
  }

  // ---------------------------------------------------------------- 第四章：声音
  function voices(D) {
    const host = document.getElementById('voices'), V = D.voices; if (!host || !V || !V.length) { host?.remove(); return; }
    const col = side => V.filter(v => v.side === side).map(v => `<div class="voice"><p>“${esc(v.quote)}”</p><cite>—— ${esc([v.speaker, v.role].filter(Boolean).join('，'))}${v.org && !String(v.role).includes(v.org) ? '（' + esc(v.org) + '）' : ''} · <a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.publisher)} ${esc(v.publish_date?.slice(0, 7) || '')}</a></cite></div>`).join('');
    host.innerHTML = `<div class="sch"><h4>校方怎么说</h4>${col('校方')}</div><div class="emp"><h4>招聘方怎么说</h4>${col('招聘方')}</div>`;
  }

  function cuc6(el, D, W) {
    const compact = small(W), L = compact ? 0 : 210, rowH = compact ? 100 : 58, H = D.cuc_directions.rows.length * rowH + 8, s = svg(el, W, H), x = d3.scaleLinear().domain([0, .35]).range([0, W - L - 83]);
    D.cuc_directions.rows.forEach(([name, note, k, n], i) => {
      const y = i * rowH, by = y + (compact ? 56 : 10); text(s, compact ? 0 : L - 14, y + 22, name, compact ? 14 : 13, C.ink, compact ? 'start' : 'end').attr('font-weight', name === '新闻学' ? 800 : 500);
      text(s, compact ? 0 : L - 14, y + 41, note, 11.5, C.muted, compact ? 'start' : 'end');
      const g = s.append('g'); rect(g, L, by, x(.35), 26, C.paper, 4); rect(g, L, by, x(k / n), 26, k >= 7 ? C.blue : '#8fb2cc', 4);
      text(g, L + x(k / n) + 8, by + 19, `${k} / ${n} 门`, 14, C.ink).attr('font-weight', 700);
      bindTip(g, () => `<b>${name}</b>（${note}）<br>主要课程 ${n} 门，其中数据、计算与AI类 ${k} 门（${pct(k, n)}）`);
    });
  }
  function bubbles(D) {
    const host = document.querySelector('.insomnia .bubbles'); if (!host) return;
    const pos = [[4, 16], [58, 13], [30, 26], [66, 30], [2, 34], [40, 10], [62, 46], [6, 50]];
    const els = D.jd_quotes.map((q, i) => { const a = document.createElement('a'); a.className = 'bubble'; a.href = q.url; a.target = '_blank'; a.rel = 'noopener'; a.style.left = pos[i % pos.length][0] + '%'; a.style.top = pos[i % pos.length][1] + '%'; a.innerHTML = `“${esc(q.quote)}”<small>—— ${esc(q.employer)} · ${esc(q.title)}</small>`; a.tabIndex = -1; host.append(a); return a; });
    let prev = -1, prevKeep = 0;
    window.sceneHooks.push((sc, p) => {
      if (!sc.classList.contains('insomnia')) return;
      const k = Math.min(els.length, Math.floor(p * (els.length + 1.5))), keep = innerWidth < 760 ? 1 : 3;
      if (k === prev && keep === prevKeep) return; prev = k; prevKeep = keep;
      els.forEach((e, i) => { const visible = i < k && i >= k - keep; e.classList.toggle('in', i < k); e.classList.toggle('old', i < k - keep); e.tabIndex = visible ? 0 : -1; e.setAttribute('aria-hidden', String(!visible)); });
    });
  }

  const specs = [['c-cut16', cut16], ['c-0503', moe0503], ['c-heat', heat], ['c-majors', majors], ['c-paths', paths], ['c-recog', recog], ['c-seats', seats], ['c-minor', minor], ['c-survey', surveys], ['c-cuc6', cuc6]];
  fetch('assets/data/story.json?v=' + (document.querySelector('script[src*="charts.js"]')?.src.split('v=')[1] || Date.now())).then(r => { if (!r.ok) throw Error('Chart data ' + r.status); return r.json(); }).then(D => {
    statsJD(D); kunbox(D); voices(D); students(D); bubbles(D);
    const charts = specs.map(([id, fn]) => ({el: document.getElementById(id), fn, width: 0})).filter(c => c.el);
    function render() {
      const sizes = charts.map(c => Math.round(c.el.getBoundingClientRect().width));
      charts.forEach((c, i) => { const W = sizes[i]; if (W > 0 && c.width !== W) { c.width = W; c.el.querySelectorAll(':scope > svg, :scope > div:not(.chart-legend), :scope > .chart-legend').forEach(n => n.remove()); c.fn(c.el, D, W); } });
      window.refreshScroll?.();
    }
    render(); window.refreshScroll?.();
    let timer;
    const observer = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(render, 120); });
    addEventListener('iv-ready', () => { charts.forEach(c => { if (c.fn === paths) c.width = 0; }); render(); });
    charts.forEach(c => observer.observe(c.el));
  }).catch(err => {
    console.error(err);
    specs.forEach(([id]) => { const el = document.getElementById(id); if (el) { const btn = document.createElement('button'); btn.className = 'chart-retry'; btn.textContent = '重新加载图表'; btn.onclick = () => location.reload(); el.append(btn); } });
  });
})();
