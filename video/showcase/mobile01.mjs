// 모바일 1번 씬: 갤러리 → 사진 보여주기 → [사진 넣기] → 라벨/시스템 정보 설명 → 스캔 시작 → 조건 입력 → 시세 조회 → 가격
import { launch, inject, injectFrame, recorder, pointer, saveEnd, BASE, W, H } from './lib.mjs';

const NAME = 'mobile01_photo_to_price';
const { browser, ctx, page } = await launch();
await ctx.addInitScript(() => localStorage.setItem('ap_view', 'mobile')); // 앱의 모바일 미리보기(휴대폰 프레임)
await page.goto(`${BASE}/m`, { waitUntil: 'networkidle' });
const phoneFrame = page.frameLocator('iframe[title="모바일 미리보기"]');
await phoneFrame.getByRole('button', { name: /갤러리/ }).waitFor();
await page.waitForTimeout(1500);
const frame = page.frames().find((f) => f !== page.mainFrame()); // 휴대폰 안 화면(iframe)
await injectFrame(frame);
const start = { x: W * 0.8, y: H * 0.85 };
await inject(page, { cursorAt: start });
const ptr = pointer(page, start);
await ptr.place(start.x, start.y);
const pause = (ms) => page.waitForTimeout(ms);

// 휴대폰 옆 설명 말풍선 + 사진과 잇는 선
await page.evaluate(() => {
  const st = document.createElement('style');
  st.textContent = `
  .sc-note{position:fixed;z-index:2147483000;pointer-events:none;transform:translateY(-50%);display:flex;align-items:center;gap:14px;
    padding:16px 24px 16px 16px;border-radius:22px;background:#fff;box-shadow:0 22px 50px -18px rgba(90,50,20,.35), 0 0 0 1px rgba(0,0,0,.04);
    transition:opacity .5s ease, filter .5s ease, transform .5s cubic-bezier(.22,1,.36,1)}
  .sc-note.sc-hide{opacity:0;filter:blur(10px);transform:translate(-16px,-50%)}
  .sc-note .n{display:grid;place-items:center;width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,#ff8a3d,#f05a1a);
    color:#fff;font-size:20px;font-weight:900;box-shadow:0 8px 18px -6px rgba(242,111,48,.6)}
  .sc-note .t{font-size:14px;font-weight:800;color:#f26f30}
  .sc-note{width:330px;box-sizing:border-box}
  .sc-note .d{margin-top:2px;font-size:26px;font-weight:800;letter-spacing:-0.03em;color:#1f1f1f;white-space:nowrap}
  /* 배경: PC 영상과 같은 라벤더·하늘 파스텔 그라데이션 (lib.mjs .stage-outer 와 같은 값) */
  html,body{background:
    radial-gradient(55% 65% at 88% 28%, rgba(206,208,250,.95), rgba(206,208,250,0) 70%),
    radial-gradient(45% 50% at 6% 96%, rgba(252,241,222,.9), rgba(252,241,222,0) 70%),
    radial-gradient(55% 55% at 42% 38%, rgba(255,255,255,.85), rgba(255,255,255,0) 70%),
    radial-gradient(50% 60% at 92% 100%, rgba(200,220,250,.95), rgba(200,220,250,0) 70%),
    radial-gradient(45% 55% at 0% 0%, rgba(208,216,232,.95), rgba(208,216,232,0) 70%),
    linear-gradient(160deg,#e2e6f0,#eceef8 50%,#e0e9f8)!important;background-attachment:fixed!important}
  body > div, body > div > div.min-h-screen{background:transparent!important}
  /* 휴대폰은 항상 화면 가운데: 왼쪽 안내 문구는 숨기고, 넣을 사진 패널은 휴대폰 오른쪽에 띄움 */
  .min-h-screen.items-center.justify-center > div.max-w-xs{display:none!important}
  .min-h-screen.items-center.justify-center{transition:transform .7s cubic-bezier(.22,1,.36,1)}
  .min-h-screen.items-center.justify-center:has(> div.shrink-0:last-child:not(:first-child)){transform:translateX(-170px)}
  .min-h-screen.items-center.justify-center > div.shrink-0:last-child:not(:first-child){position:absolute;left:calc(50% + 250px);top:50%;transform:translateY(-50%);width:420px!important}
  .sc-wire{position:fixed;inset:0;width:100vw;height:100vh;z-index:2147482999;pointer-events:none}
  .sc-wire path{fill:none;stroke:#f26f30;stroke-width:3;stroke-linecap:round;stroke-dasharray:6 8;opacity:.85}
  .sc-wire circle{fill:#f26f30}`;
  document.head.appendChild(st);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.classList.add('sc-wire');
  document.body.appendChild(svg);
  window.__note = {
    show(i, from, to, title, text, up = false) {
      const n = document.createElement('div'); n.className = 'sc-note sc-hide'; n.dataset.i = i;
      n.innerHTML = `<span class="n">${i}</span><span><div class="t">${title}</div><div class="d">${text}</div></span>`;
      n.style.left = to.x + 'px'; n.style.top = to.y + 'px';
      document.body.appendChild(n);
      requestAnimationFrame(() => requestAnimationFrame(() => n.classList.remove('sc-hide')));
      if (!from) return; // 선 없이 번호로만 연결
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const mx = (from.x + to.x) / 2;
      // up: 사진 위쪽에서 위로 올라갔다가 오른쪽으로 (옆 사진을 가로지르지 않게)
      p.setAttribute('d', up ? `M${from.x},${from.y} C${from.x},${to.y} ${from.x},${to.y} ${from.x + 40},${to.y} L${to.x - 6},${to.y}`
        : `M${from.x},${from.y} C${mx},${from.y} ${mx},${to.y} ${to.x - 6},${to.y}`);
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', from.x); dot.setAttribute('cy', from.y); dot.setAttribute('r', 6);
      p.dataset.i = dot.dataset.i = i;
      svg.append(p, dot);
      const len = p.getTotalLength();
      p.animate([{ strokeDashoffset: len, opacity: 0 }, { strokeDashoffset: 0, opacity: .85 }], { duration: 600, easing: 'ease-out' });
      p.style.strokeDasharray = '6 8';
      requestAnimationFrame(() => requestAnimationFrame(() => n.classList.remove('sc-hide')));
    },
    hide() {
      document.querySelectorAll('.sc-note').forEach((n) => { n.classList.add('sc-hide'); setTimeout(() => n.remove(), 550); });
      svg.querySelectorAll('*').forEach((e) => { e.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }); setTimeout(() => e.remove(), 450); });
    },
  };
});

const rec = await recorder(ctx, page, NAME);
await rec.start();
await pause(600);

// ── 갤러리 ──────────────────────────────────────
rec.mark('커서 등장 → 갤러리');
await page.evaluate(() => __sc.cursor(true));
await ptr.clickEl(phoneFrame.getByRole('button', { name: /갤러리/ }), { ms: 1300, after: 300 });
rec.mark('클릭: 갤러리 → 옆에 넣을 사진 2장');
const insertBtn = page.getByRole('button', { name: /사진 넣기/ });
await insertBtn.waitFor();
await pause(500);

// ── 큰 사진에 번호 + 설명 (휴대폰 옆 사진 패널) ─────────
await page.evaluate(() => {
  const st = document.createElement('style');
  st.textContent = `.sc-ring{box-shadow:0 0 0 4px #f26f30, 0 16px 34px -10px rgba(242,111,48,.6)!important;transition:box-shadow .4s}
    .sc-badge{position:absolute;left:10px;top:10px;z-index:5;display:grid;place-items:center;width:38px;height:38px;border-radius:12px;
      background:linear-gradient(135deg,#ff8a3d,#f05a1a);color:#fff;font-size:20px;font-weight:900;box-shadow:0 6px 14px -4px rgba(242,111,48,.6);
      animation:scBadge .5s cubic-bezier(.3,1.6,.5,1)}
    @keyframes scBadge{from{transform:scale(0)}to{transform:scale(1)}}`;
  document.head.appendChild(st);
  window.__markBig = (i) => {
    const box = document.querySelectorAll('figure')[i - 1].querySelector('div.relative');
    box.classList.add('sc-ring');
    const b = document.createElement('span'); b.className = 'sc-badge'; b.textContent = i; box.appendChild(b);
    const r = box.closest('figure').getBoundingClientRect(); // 사진 카드 전체 기준 위아래 가운데
    return { x: r.right + 34, y: r.top + r.height / 2 };
  };
  window.__unmarkBig = () => {
    document.querySelectorAll('.sc-ring').forEach((e) => e.classList.remove('sc-ring'));
    document.querySelectorAll('.sc-badge').forEach((e) => e.remove());
  };
});
await ptr.moveTo(ptr.pos.x + 150, ptr.pos.y + 40, 900);
rec.mark('설명 1: 제품 라벨 — 라벨을 촬영합니다');
await page.evaluate(() => __note.show(1, null, __markBig(1), '제품 라벨', '라벨을 촬영합니다'));
await pause(2000);
rec.mark('설명 2: 시스템 정보 — 제품 스펙을 넣습니다');
await page.evaluate(() => __note.show(2, null, __markBig(2), '시스템 정보', '제품 스펙을 넣습니다'));
await pause(2200);

// ── 사진 넣기 ───────────────────────────────────
await page.evaluate(() => { __note.hide(); __unmarkBig(); });
rec.mark('클릭: 사진 넣기');
await insertBtn.evaluate((el) => { el.classList.add('sc-poptr', 'sc-pop'); el.style.setProperty('--pop', 1.03); });
await ptr.clickEl(insertBtn, { ms: 900, after: 300 });
rec.mark('휴대폰에 사진 업로드');
const scanBtn = phoneFrame.getByRole('button', { name: /스캔 시작/ });
await scanBtn.waitFor({ timeout: 15000 });
await pause(300);

// ── 스캔 ────────────────────────────────────────
rec.mark('클릭: 스캔 시작');
await ptr.clickEl(scanBtn, { ms: 900, after: 200 });
const goCond = phoneFrame.getByRole('button', { name: /이 모델로 조건 입력/ });
await goCond.waitFor({ timeout: 15000 });
rec.mark('인식 완료 (삼성 갤럭시북3)');
await pause(1500);

// ── 조건 → 시세 조회 (빠르게) ───────────────────
rec.mark('클릭: 이 모델로 조건 입력');
await ptr.clickEl(goCond, { ms: 800, after: 250 });
const lookup = phoneFrame.getByRole('button', { name: /시세 조회/ });
await lookup.waitFor();
rec.mark('클릭: 시세 조회 (바로)');
await ptr.clickEl(lookup, { ms: 350, dwell: 80, after: 0 });
const look0 = rec.now() + 0.2;
await phoneFrame.getByText('예상 매입 단가').waitFor({ timeout: 15000 });
rec.speed(look0, rec.now() - 0.05, 3); // 조회 넘어가는 화면을 1/3 길이로
rec.mark('가격 화면');
await ptr.moveTo(ptr.pos.x + 230, ptr.pos.y - 160, 900);
await page.evaluate(() => __sc.cursor(false));
// 예상 매입 단가 카드 살짝 강조
const priceCard = phoneFrame.locator('div.bg-brand-gradient', { hasText: '예상 매입 단가' }).first();
await priceCard.evaluate((el) => { el.classList.add('sc-poptr', 'sc-pop'); el.style.setProperty('--pop', 1.04); });
await pause(1400);
await priceCard.evaluate((el) => el.classList.remove('sc-pop'));
await pause(3200); // 마지막 내레이션이 끝날 때까지 여유

await rec.stop();
saveEnd(NAME, ptr.pos);
await browser.close();
