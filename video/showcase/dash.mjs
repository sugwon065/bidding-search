// 대시보드 연출 공용: 박스 강조(focus) · 표 행 강조(markRows) · 가격 비교 아이콘(icons)
export async function installDash(page) {
  await page.evaluate((instant0) => {
    const st = document.createElement('style');
    st.textContent = `
    .sc-box{transition:opacity .9s cubic-bezier(.4,0,.2,1), transform .9s cubic-bezier(.22,1,.36,1), box-shadow .9s cubic-bezier(.4,0,.2,1), background-color .9s ease, filter .9s ease!important}
    .sc-dim{opacity:.4;filter:saturate(.35) blur(1.2px)}
    /* 박스가 살짝 커졌다 돌아오는 강조 */
    .sc-pulse{animation:scPulse 1.1s cubic-bezier(.3,1.25,.5,1)}
    @keyframes scPulse{0%{transform:translateY(-2px) scale(1)}40%{transform:translateY(-2px) scale(1.07)}100%{transform:translateY(-2px) scale(1)}}
    /* 팝업 제목 밑 회색 사양 글씨는 숨김 (자리는 남겨서 2배 제목이 들어갈 공간으로) */
    .fixed.inset-0 h2 + p.text-mute{visibility:hidden}
    .sc-on{transform:translateY(-2px);z-index:4}
    .sc-on.sc-card{box-shadow:0 0 0 2.5px rgba(242,111,48,.7), 0 24px 56px -24px rgba(242,111,48,.5)!important}
    .sc-on.sc-wrap{background-color:#ffc6a3!important;filter:drop-shadow(0 16px 28px rgba(242,111,48,.28))}
    tr.sc-row td{background:#fff1e8!important;box-shadow:inset 0 2px 0 #f26f30, inset 0 -2px 0 #f26f30;transition:background .6s ease}
    tr.sc-row td:first-child{box-shadow:inset 0 2px 0 #f26f30, inset 0 -2px 0 #f26f30, inset 3px 0 0 #f26f30}
    tr.sc-row td:last-child{box-shadow:inset 0 2px 0 #f26f30, inset 0 -2px 0 #f26f30, inset -3px 0 0 #f26f30}
    /* 붙어 있는 강조 행은 하나의 박스로 */
    tr.sc-row + tr.sc-row td{box-shadow:inset 0 -2px 0 #f26f30}
    tr.sc-row + tr.sc-row td:first-child{box-shadow:inset 0 -2px 0 #f26f30, inset 3px 0 0 #f26f30}
    tr.sc-row + tr.sc-row td:last-child{box-shadow:inset 0 -2px 0 #f26f30, inset -3px 0 0 #f26f30}
    tr.sc-row:has(+ tr.sc-row) td{box-shadow:inset 0 2px 0 #f26f30}
    tr.sc-row:has(+ tr.sc-row) td:first-child{box-shadow:inset 0 2px 0 #f26f30, inset 3px 0 0 #f26f30}
    tr.sc-row:has(+ tr.sc-row) td:last-child{box-shadow:inset 0 2px 0 #f26f30, inset -3px 0 0 #f26f30}
    tr.sc-row + tr.sc-row:has(+ tr.sc-row) td{box-shadow:none}
    tr.sc-row + tr.sc-row:has(+ tr.sc-row) td:first-child{box-shadow:inset 3px 0 0 #f26f30}
    tr.sc-row + tr.sc-row:has(+ tr.sc-row) td:last-child{box-shadow:inset -3px 0 0 #f26f30}
    .sc-ico{position:fixed;z-index:2147483600;pointer-events:none;transform:translate(-50%,-100%)}
    .sc-ico > div{display:grid;place-items:center;height:42px;min-width:42px;padding:0 10px;border-radius:13px;background:#fff;
      box-shadow:0 10px 24px -8px rgba(60,40,25,.35), 0 0 0 1px rgba(0,0,0,.04);opacity:0;
      animation:scDrop .7s cubic-bezier(.3,1.5,.5,1) forwards, scFloat 2.2s ease-in-out .7s infinite}
    .sc-ico img{height:22px;width:auto;display:block}
    .sc-ico .sam{font-size:13px;font-weight:900;letter-spacing:.08em;color:#1428a0}
    @keyframes scDrop{0%{opacity:0;transform:translateY(-26px) scale(.5)}100%{opacity:1;transform:none}}
    .sc-chartcap{position:fixed;z-index:2147483600;pointer-events:none;transform:translate(-50%,-100%);white-space:nowrap;
      padding:12px 26px;border-radius:999px;background:#fff;font-size:30px;font-weight:800;letter-spacing:-0.03em;color:#1f1f1f;
      box-shadow:0 18px 40px -14px rgba(90,50,20,.35), 0 0 0 1px rgba(0,0,0,.04);
      opacity:0;filter:blur(10px);transition:opacity .6s ease, filter .6s ease, margin-top .6s cubic-bezier(.22,1,.36,1);margin-top:12px}
    .sc-chartcap.on{opacity:1;filter:none;margin-top:0}
    .sc-chartcap em{font-style:normal;color:#f26f30}
    @keyframes scFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`;
    document.head.appendChild(st);
  
    const card = (txt) => [...document.querySelectorAll('h3,p')].find((e) => e.textContent.trim() === txt);
    const boxes = {
      hero: card('예상 매입 단가').closest('.rounded-3xl'),
      spec: card('사양 시트').closest('.rounded-3xl'),
      chart: card('가격 비교').closest('.rounded-3xl'),
      company: card('회사 시세').closest('[class*="ffeee3"]'),
      web: card('웹 시세').closest('[class*="eceff3"]'),
      history: card('최근 거래 이력').closest('[class*="ffeee3"]'),
    };
    for (const [k, el] of Object.entries(boxes)) el.classList.add('sc-box', ['company', 'web', 'history'].includes(k) ? 'sc-wrap' : 'sc-card');
    window.__dash = {
      focus(...keys) {
        if (keys.length) window.__scLog?.('focus', keys.join(','));
        for (const [k, el] of Object.entries(boxes)) {
          el.classList.toggle('sc-on', keys.includes(k));
          el.classList.toggle('sc-dim', keys.length > 0 && !keys.includes(k));
        }
      },
      pulse(key) { const el = boxes[key]; el.classList.remove('sc-pulse'); void el.offsetWidth; el.classList.add('sc-pulse'); },
      iconsOut() { document.querySelectorAll('.sc-ico,.sc-chartcap').forEach((e) => { e.style.transition = 'opacity .4s'; e.style.opacity = 0; setTimeout(() => e.remove(), 450); }); },
      title() { return [...document.querySelectorAll('h1')].find((e) => e.textContent.includes('갤럭시북3')); },
      modalTitle() { return document.querySelector('.fixed.inset-0 h2'); },
      rows(match) {
        return [...document.querySelectorAll('.fixed.inset-0 tbody tr')].filter((tr) => match(tr.querySelector('td')));
      },
      markRows(kind) {
        const tests = {
          samsung: (td) => td.textContent.includes('SAMSUNG'),
          danawa: (td) => !!td.querySelector('img[alt="다나와"]'),
          bunjang: (td) => !!td.querySelector('img[alt="번개장터"]'),
          used: (td) => td.closest('tr').textContent.includes('중고 매물'), // 번개장터·중고나라·당근 등 중고 사이트 전체
        };
        document.querySelectorAll('tr.sc-row').forEach((r) => r.classList.remove('sc-row'));
        if (kind) window.__scLog?.('row', kind);
        if (kind) __dash.rows(tests[kind]).forEach((r) => r.classList.add('sc-row'));
      },
      // 가격 비교 막대 위 아이콘 (출시가 · 거래가 · 과거 비딩 거래 · 중고가)
      icons(instant = false) {
        if (!instant) window.__scLog?.('icons');
        const bars = [...boxes.chart.querySelectorAll('.recharts-bar-rectangle path')];
        const icons = [
          '<span class="sam">SAMSUNG</span>',
          '<img src="/brand/sites/danawa.jpg" style="height:15px">',
          '<img src="/brand/sites/excel.jpg" style="height:28px">',
          '<img src="/brand/sites/bunjang.png" style="height:24px">',
        ];
        icons.forEach((html, i) => {
          const r = bars[i].getBoundingClientRect();
          const el = document.createElement('div'); el.className = 'sc-ico';
          el.style.left = r.left + r.width / 2 + 'px'; el.style.top = r.top - 28 + 'px';
          el.innerHTML = instant ? `<div style="animation:scFloat 2.2s ease-in-out infinite;opacity:1">${html}</div>`
            : `<div style="animation-delay:${i * 0.35}s, ${0.7 + i * 0.35}s">${html}</div>`;
          document.body.appendChild(el);
        });
        // 낮은 막대들(출시가 제외) 위에 자막: 출처 별 가격 비교
        const low = bars.slice(1).map((b) => b.getBoundingClientRect());
        const cx = (Math.min(...low.map((r) => r.left)) + Math.max(...low.map((r) => r.right))) / 2;
        const top = Math.min(...low.map((r) => r.top)) - 28 - 42 - 22;
        const cap = document.createElement('div'); cap.className = 'sc-chartcap';
        cap.innerHTML = '출처 별 <em>가격 비교</em>';
        cap.style.left = cx + 'px'; cap.style.top = top + 'px';
        document.body.appendChild(cap);
        if (instant) cap.classList.add('on');
        else setTimeout(() => cap.classList.add('on'), 1500);
      },
    };
  }, false);
}
