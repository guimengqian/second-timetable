/* 15人访谈：人物栏、叙事片段、主线一周、15人面板、值不值散点、建议墙、进度。
 * 数据来自 assets/data/story.json 的 interviews 块（research/interviews/ 下三张表）。
 * 未完成的访谈一律显示“待访谈”占位，不生成任何回答。 */
(function () {
  const C = {ink: '#27323d', text: '#3d4853', muted: '#6f7a84', line: '#e2dccd', paper: '#f7f3ea', card: '#fffdf8',
    blue: '#3b78b0', coral: '#d4573b', coralD: '#a8412a', green: '#2f9a76', gray: '#a7a39a'};
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const SC = {'北京大学': '北大', '中国人民大学': '人大', '中国传媒大学': '中传', '中央民族大学': '民大'};
  const DIR = {'新传向外补': C.coral, '走进新传': C.blue, '没报或退出': C.gray};
  const AV = {A: 'linhe', B: 'zhouyu', C: 'sutang'};
  const who = r => `${r.alias}${r.role === '主线' ? '（化名）' : ''}，${SC[r.school] || r.school}${r.major}${r.grade ? ' ' + r.grade : ''}`;
  const tip = () => window.chartTip;
  const bind = (el, html) => {
    el.tabIndex = 0;
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') tip()?.show(e, html, el); });
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') tip()?.hide(); });
    el.addEventListener('click', e => tip()?.show(e, html, el));
  };
  const v = document.querySelector('script[src*="interviews.js"]')?.src.split('v=')[1] || Date.now();

  fetch('assets/data/story.json?v=' + v).then(r => r.json()).then(D => {
    const DRAFT = new URLSearchParams(location.search).has('draft') && D.interviews_draft;
    const I = DRAFT ? D.interviews_draft : D.interviews; if (!I) return;
    const mark = DRAFT ? '<span class="draft-tag">示意</span>' : '';
    if (DRAFT) {
      document.body.classList.add('draft-mode');
      const b = document.createElement('div'); b.id = 'draft-banner';
      b.innerHTML = '<b>示意稿 · 内部参考</b>本页所有访谈内容（人物原话、15人面板、一周日程、值不值）均为编写的参考稿，<u>不是真实采访</u>，请勿对外使用或引用。';
      document.body.prepend(b);
    }
    const P = Object.fromEntries(I.rows.map(r => [r.id, r]));

    // 进度提示（访谈未完成时显示，发布前 tools/check_release.py 会拦截）
    const prog = document.getElementById('iv-progress');
    if (!DRAFT && !I.complete && prog) {
      prog.hidden = false;
      prog.innerHTML = `访谈进度 <b>${I.n_done}/${I.n}</b> 人 · 叙事片段 <b>${I.n_slots_filled}/${I.n_slots}</b> · 主线一周 <b>${Object.keys(I.weeks).length}/3</b><small>虚线框为待访谈内容，未完成前不发布</small>`;
    }

    // 人物栏
    const cast = document.querySelector('#cast ul');
    if (cast) cast.innerHTML = ['A', 'B', 'C'].map(id => { const r = P[id]; return `<li data-p="${id}" tabindex="0"><img src="assets/art/avatar-${AV[id]}.svg" alt="${esc(r.alias)}" width="200" height="200"><span class="nm">${esc(r.alias)}</span><div class="card"><b>${esc(r.alias)} · ${esc(r.school)}</b>${esc(r.major)}${esc(r.grade)}。第二张课表：${esc(r.program)}。${r.done ? '' : '<em class="pend">待访谈</em>'}<small>${esc(r.direction)} · ${esc(r.path)}</small></div></li>`; }).join('');
    document.querySelectorAll('#cast li').forEach(li => {
      li.addEventListener('click', () => { const o = !li.classList.contains('open'); document.querySelectorAll('#cast li').forEach(x => x.classList.remove('open')); li.classList.toggle('open', o); });
    });

    // 叙事片段
    document.querySelectorAll('.iv[data-slot]').forEach(el => {
      const sl = I.slots[el.dataset.slot]; if (!sl) return;
      const r = P[sl.person];
      if (sl.text.trim()) {
        el.className = 'iv quote';
        el.innerHTML = `${mark}<p>“${esc(sl.text)}”</p><cite>—— ${esc(who(r))}</cite>`;
      } else {
        el.className = 'iv pending';
        el.innerHTML = `<span class="tag">待访谈 · ${esc(sl.chapter)}</span><b>${esc(r.alias)}</b><span class="who-line">${esc(SC[r.school] || r.school)} ${esc(r.major)} · ${esc(r.program)}</span><p>${esc(sl.prompt)}</p>`;
      }
    });

    // 主线一周（真实日程）
    const CAT = {'主修': C.blue, '第二张课表': C.coral, '实习': C.green, '通勤与其他': C.gray};
    const lg = document.getElementById('wk-legend-real');
    if (lg) lg.innerHTML = Object.entries(CAT).map(([k, c]) => `<span><i style="background:${c}"></i>${k}</span>`).join('') + '<span><i style="background:#fff;border:1px solid #d8d1c0"></i>吃饭、休息与空档</span>';
    const host = document.getElementById('weeks-real');
    if (host) ['A', 'B', 'C'].forEach(id => {
      const r = P[id], blocks = I.weeks[id], card = document.createElement('article');
      card.className = 'wk' + (blocks ? '' : ' pending');
      const head = `<div class="wk-who"><img src="assets/art/avatar-${AV[id]}.svg" alt=""><div><b>${esc(r.alias)}</b><span>${esc(SC[r.school])} · ${esc(r.major)} · ${esc(r.program)}</span></div></div>`;
      if (!blocks) {
        card.innerHTML = head + `<div class="wk-empty"><span class="tag">待访谈</span><p>请${esc(r.alias)}按周一到周日、7点到24点，画出一周里主修、第二张课表、实习和通勤各占哪些时段。</p></div>`;
        host.append(card); return;
      }
      const W = 300, L = 26, T = 22, cw = (W - L) / 7, rh = 15, H0 = 7, H1 = 24, map = {}, sum = {};
      blocks.forEach(b => { for (let h = b[1]; h < b[2]; h++) map[b[0] + '-' + h] = b; sum[b[3]] = (sum[b[3]] || 0) + b[2] - b[1]; });
      let cells = '';
      for (let d = 0; d < 7; d++) for (let h = H0; h < H1; h++) {
        const b = map[d + '-' + h];
        cells += `<rect class="wk-c" x="${(L + d * cw + 1).toFixed(1)}" y="${T + (h - H0) * rh + 1}" width="${(cw - 2).toFixed(1)}" height="${rh - 2}" rx="2" fill="${b ? CAT[b[3]] || C.gray : '#fff'}" ${b ? '' : 'stroke="#e7e0cf"'} data-tip="周${'一二三四五六日'[d]} ${h}:00|${b ? esc(b[4]) : '空档'}|${b ? b[3] : ''}"/>`;
      }
      const days = [...'一二三四五六日'].map((x, i) => `<text x="${L + i * cw + cw / 2}" y="14" font-size="11" text-anchor="middle" fill="${C.muted}">${x}</text>`).join('');
      card.innerHTML = head + `<div class="wk-grid"><svg viewBox="0 0 ${W} ${T + (H1 - H0) * rh + 4}">${days}${cells}</svg></div><div class="wk-sum"><div>第二张课表<b>${sum['第二张课表'] || 0}<small>小时</small></b></div><div>主修<b style="color:${C.blue}">${sum['主修'] || 0}<small>小时</small></b></div><div>实习<b style="color:${C.green}">${sum['实习'] || 0}<small>小时</small></b></div></div>`;
      host.append(card);
    });
    host?.addEventListener('pointerover', e => { const c = e.target.closest('.wk-c'); if (!c) return; const [a, b, k] = c.dataset.tip.split('|'); tip()?.show(e, `<b>${a}</b><br>${b}${k ? '<br><span style="color:#6f7a84">' + k + '</span>' : ''}`, c); });
    host?.addEventListener('pointerout', e => { if (e.target.closest('.wk-c')) tip()?.hide(); });

    // “困”四格：每格下挂最困在这一项的受访者原话
    const kb = document.getElementById('kunbox');
    if (kb) {
      const fill = () => kb.querySelectorAll('article').forEach(a => {
        const kind = a.querySelector('h4')?.textContent.replace('困在', '');
        const vs = I.rows.filter(r => r.done && r.stuck === kind && r.quote).slice(0, 2);
        const box = document.createElement('div'); box.className = 'kun-voices';
        box.innerHTML = vs.length ? mark + vs.map(r => `<p>“${esc(r.quote)}”<cite>—— ${esc(who(r))}</cite></p>`).join('')
          : `<p class="pending-line">受访者原话 · 待访谈（${I.n_done}/${I.n}）</p>`;
        a.append(box);
      });
      if (kb.children.length) fill(); else new MutationObserver((m, o) => { if (kb.children.length) { o.disconnect(); fill(); } }).observe(kb, {childList: true});
    }

    // 15人面板
    const panel = document.getElementById('c-panel');
    if (panel) {
      panel.innerHTML = `<div class="chart-legend">${Object.entries(DIR).map(([k, c]) => `<span><i style="background:${c}"></i>${k}</span>`).join('')}<span><i style="background:#fff;border:1px dashed #c9a400"></i>虚线＝待访谈</span></div>`;
      const grid = document.createElement('div'); grid.className = 'panel';
      I.rows.forEach(r => {
        const c = document.createElement('div');
        c.className = 'pp' + (r.role === '主线' ? ' main' : '') + (r.done ? '' : ' pending');
        c.innerHTML = `<span class="sch" style="background:${DIR[r.direction] || C.gray}">${SC[r.school] || r.school}</span><b>${esc(r.alias)}</b><span class="mj">${esc(r.major)}${r.grade ? ' ' + esc(r.grade) : ''}<br>${esc(r.program)}</span>` +
          (r.done ? `<span class="hrs"><span>每周</span><i>${r.weekly_hours != null ? r.weekly_hours + '小时' : '—'}</i></span><span class="hrs"><span>最困</span><i>${esc(r.stuck || '—')}</i></span><span class="hrs"><span>值得度</span><i>${r.worth ? '●'.repeat(r.worth) + '○'.repeat(5 - r.worth) : '—'}</i></span>`
            : `<span class="hrs pend">待访谈</span>`);
        bind(c, r.done ? `<b>${esc(r.alias)}</b> · ${esc(r.school)} ${esc(r.major)}<br>${esc(r.program)}<br>放弃了：${esc(r.gave_up || '—')}<br>花费：${r.extra_cost_yuan != null ? r.extra_cost_yuan + '元' : '—'}<br>凭证有没有用：${esc(r.credential_useful || '—')}<br>再选一次：${esc(r.again || '—')}${r.quote ? '<br>“' + esc(r.quote) + '”' : ''}`
          : `<b>${esc(r.alias)}</b> · ${esc(r.school)} ${esc(r.major)}<br>${esc(r.program)}<br><span style="color:#8a5a00">待访谈</span>`);
        grid.append(c);
      });
      panel.append(grid);
      const by = {}; I.rows.forEach(r => { by[SC[r.school]] = (by[SC[r.school]] || 0) + 1; });
      const n = document.createElement('p'); n.className = 'note';
      n.textContent = `样本：${Object.entries(by).map(([k, x]) => k + x + '人').join('、')}；新传向外补${I.rows.filter(r => r.direction === '新传向外补').length}人，走进新传${I.rows.filter(r => r.direction === '走进新传').length}人，没报或退出${I.rows.filter(r => r.direction === '没报或退出').length}人。已完成访谈${I.n_done}人。`;
      panel.append(n);
    }

    // 值不值散点
    const wEl = document.getElementById('c-worth');
    if (wEl) {
      const rows = I.rows.filter(r => r.done && r.worth && r.weekly_hours != null);
      if (!rows.length) {
        wEl.innerHTML = `<div class="iv pending wide-pending"><span class="tag">待访谈</span><p>每位受访者的每周投入小时数和值得度（1—5分）回收后，这里画出15个点（目前 ${I.n_done}/${I.n}）。</p></div>`;
      } else {
        const W = Math.round(wEl.getBoundingClientRect().width) || 640, H = 320, L = 40, R = 16, T = 18, B = 46;
        const s = d3.select(wEl).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H);
        const x = d3.scaleLinear().domain([-1.5, Math.max(26, d3.max(rows, r => r.weekly_hours) + 2)]).range([L, W - R]), y = d3.scaleLinear().domain([.5, 5.5]).range([H - B, T]);
        [1, 2, 3, 4, 5].forEach(t => { s.append('line').attr('x1', L).attr('x2', W - R).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', C.line); s.append('text').attr('x', L - 8).attr('y', y(t) + 4).attr('font-size', 11).attr('fill', C.muted).attr('text-anchor', 'end').text(t); });
        x.ticks(6).filter(t => t >= 0).forEach(t => s.append('text').attr('x', x(t)).attr('y', H - B + 18).attr('font-size', 11).attr('fill', C.muted).attr('text-anchor', 'middle').text(t + 'h'));
        const seen = {};
        rows.forEach(r => {
          const k = r.weekly_hours + '-' + r.worth; seen[k] = (seen[k] || 0) + 1;
          const cx = x(r.weekly_hours) + (seen[k] - 1) * 12, cy = y(r.worth), c = DIR[r.direction] || C.gray, g = s.append('g');
          if (r.again === '会') g.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 7).attr('fill', c).attr('stroke', C.card).attr('stroke-width', 2);
          else if (r.again === '说不准') g.append('path').attr('d', `M${cx},${cy - 8}L${cx + 8},${cy}L${cx},${cy + 8}L${cx - 8},${cy}Z`).attr('fill', c).attr('stroke', C.card).attr('stroke-width', 2);
          else g.append('path').attr('d', `M${cx - 6},${cy - 6}L${cx + 6},${cy + 6}M${cx + 6},${cy - 6}L${cx - 6},${cy + 6}`).attr('stroke', c).attr('stroke-width', 3).attr('stroke-linecap', 'round');
          if (r.role === '主线') s.append('text').attr('x', cx + 11).attr('y', cy - 9).attr('font-size', 12).attr('font-weight', 700).attr('fill', C.ink).text(r.alias);
          bind(g.node(), `<b>${esc(r.alias)}</b> · ${esc(r.school)}<br>每周 ${r.weekly_hours} 小时 · 值得度 ${r.worth}/5 · 再选一次：${esc(r.again)}`);
        });
      }
    }

    // 建议墙
    const sg = document.getElementById('suggest');
    if (sg) {
      const rows = I.rows.filter(r => r.done && r.suggestion);
      sg.innerHTML = rows.length ? mark + rows.map(r => `<p>“${esc(r.suggestion)}”<cite>—— ${esc(who(r))}</cite></p>`).join('')
        : `<div class="iv pending"><span class="tag">待访谈</span><p>每位受访者回答：“如果对学校提一条建议，你会说什么？”回收后在这里列出（目前 ${I.n_done}/${I.n}）。</p></div>`;
    }

    // 路径表下方的受访者：交给 charts.js 的 paths() 读取
    window.ivByPath = I.rows.reduce((m, r) => { (m[r.path] = m[r.path] || []).push(r); return m; }, {});
    window.dispatchEvent(new Event('iv-ready'));
    window.refreshScroll?.();
  });
})();
