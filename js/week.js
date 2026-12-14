/* 第三章“三条路，同一个星期”：把简章与招聘启事写明的时间要求摊进同一周。
 * 每一格是一个时段（上午／下午／晚上），只标出公开文件写明的占用，不代表某个具体学生的日程。 */
(function () {
  const host = document.getElementById('weeks');
  if (!host) return;
  const DAYS = ['一', '二', '三', '四', '五', '六', '日'];
  const PARTS = ['上午', '下午', '晚上'];
  const CAT = {
    fixed: ['简章写明的上课时段', '#d4573b'],
    pick: ['需从中占满若干天', '#2f9a76'],
    span: ['排课分布其中（全天同班）', '#e9a08c'],
  };
  // cells: [日, 时段, 类别, 说明]
  const P = [
    {
      key: 'cuc', title: '外专业学生修新闻学辅修', where: '中国传媒大学 · 130元/学分',
      cells: [[2, 2, 'fixed', '部分课程排在周三晚间'], [4, 2, 'fixed', '部分课程排在周五晚间'],
        ...[5, 6].flatMap(d => [[d, 0, 'fixed', '主要课程排在周六、日'], [d, 1, 'fixed', '主要课程排在周六、日']])],
      stats: [['5200', '元', '拿学位最低学费'], ['640', '学时', '40学分折算']],
      note: '周末两天被占满，招聘启事要的“每周3天实习”只能挤进工作日。',
      basis: '中传新闻学辅修简章（2025）：“主要周六、日；部分周三或周五晚间”',
      url: 'https://jwc.cuc.edu.cn/_upload/article/files/a2/61/24a43fbe4205b88bba7295844445/54f7d5f7-2be3-436a-89fb-38efc9aa90de.pdf',
    },
    {
      key: 'pku', title: '外校学生跨校修经济学辅修', where: '北大国发院 · 1500元/学分',
      cells: [0, 1, 2, 3, 4, 5].flatMap(d => [[d, 0, 'span', '周一至周六全天，与北大学生同班上课'], [d, 1, 'span', '周一至周六全天，与北大学生同班上课']]),
      stats: [['63000', '元', '42学分学费'], ['6', '天/周', '可能排课的日子']],
      note: '课程分布在周一到周六的白天，和自己学校的主修课抢同一段时间。',
      basis: '北大国发院校外经济学辅修简章（2025）：“周一至周六全天，与北大校内学生同班上课”',
      url: 'https://nsd.pku.edu.cn/jxxm/bks/zsxx/jjxfhxrcpyxmzs/536916.htm',
    },
    {
      key: 'intern', title: '新传学生边实习边补技能', where: '市场化媒体实习 · 招聘启事',
      cells: [0, 1, 2, 3, 4].flatMap(d => [[d, 0, 'pick', '一周至少出勤3天'], [d, 1, 'pick', '一周至少出勤3天']]),
      stats: [['3', '天/周', '最少到岗天数'], ['3', '个月', '最少实习时长']],
      note: '启事还写着SQL、Python、AI工具，这些主修课表里没有，只能放进晚上和周末。',
      basis: '21世纪经济报道视频运营实习生启事：“一周至少能出勤3天，持续实习3个月及以上”',
      url: 'https://mp.weixin.qq.com/s/sC7SNxZZDXQao1gskIhcYQ',
    },
  ];

  const legend = document.getElementById('wk-legend');
  legend.innerHTML = Object.values(CAT).map(([l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('') +
    '<span><i style="background:#fff;border:1px solid #d8d1c0"></i>文件未写明（留给主修、休息或别的安排）</span>';

  const W = 300, L = 36, T = 22, cw = (W - L) / 7, rh = 40, H = T + PARTS.length * rh + 4;
  P.forEach(p => {
    const map = {};
    p.cells.forEach(c => { map[c[0] + '-' + c[1]] = c; });
    let cells = '', used = 0;
    for (let d = 0; d < 7; d++) for (let t = 0; t < PARTS.length; t++) {
      const c = map[d + '-' + t], x = L + d * cw, y = T + t * rh;
      if (c) used++;
      const fill = c ? CAT[c[2]][1] : '#fff';
      cells += `<rect class="wk-c" x="${(x + 2).toFixed(1)}" y="${y + 2}" width="${(cw - 4).toFixed(1)}" height="${rh - 4}" rx="4" fill="${fill}" ${c ? '' : 'stroke="#e7e0cf"'} data-tip="周${DAYS[d]}${PARTS[t]}|${c ? c[3] : '文件未写明'}|${c ? CAT[c[2]][0] : ''}"/>`;
      if (c && c[2] === 'pick') cells += `<line x1="${(x + 6).toFixed(1)}" y1="${y + rh - 6}" x2="${(x + cw - 6).toFixed(1)}" y2="${y + 6}" stroke="#fff" stroke-opacity=".55" stroke-width="2" pointer-events="none"/>`;
    }
    const days = DAYS.map((d, i) => `<text x="${L + i * cw + cw / 2}" y="14" font-size="11" text-anchor="middle" fill="#6f7a84">${d}</text>`).join('');
    const parts = PARTS.map((t, i) => `<text x="${L - 6}" y="${T + i * rh + rh / 2 + 4}" font-size="11" text-anchor="end" fill="#6f7a84">${t}</text>`).join('');
    const card = document.createElement('article');
    card.className = 'wk';
    card.innerHTML = `
      <div class="wk-who"><div><b>${p.title}</b><span>${p.where}</span></div></div>
      <div class="wk-grid"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${p.title}：一周21个时段中，文件写明占用${used}个">${days}${parts}${cells}</svg></div>
      <div class="wk-sum">
        ${p.stats.map(([n, u, l]) => `<div>${l}<b>${n}<small>${u}</small></b></div>`).join('')}
        <div class="free">写明占用<b>${used}<small>/21时段</small></b></div>
      </div>
      <p class="wk-pinch">${p.note}</p>
      <p class="wk-basis">依据：<a href="${p.url}" target="_blank" rel="noopener">${p.basis}</a></p>`;
    host.append(card);
  });

  const tip = () => window.chartTip;
  const show = (e, c) => {
    const [when, what, why] = c.dataset.tip.split('|');
    tip()?.show(e, `<b>${when}</b><br>${what}${why ? '<br><span style="color:#6f7a84">' + why + '</span>' : ''}`, c);
  };
  host.addEventListener('pointerover', e => { const c = e.target.closest('.wk-c'); if (c) show(e, c); });
  host.addEventListener('pointerout', e => { if (e.target.closest('.wk-c')) tip()?.hide(); });
  host.addEventListener('click', e => { const c = e.target.closest('.wk-c'); if (c) show(e, c); });
  window.refreshScroll?.();
})();
