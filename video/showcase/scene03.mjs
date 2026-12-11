// 3번 씬: 시세 조회 중 화면 — 단계별 자막 → 결과(대시보드) 화면 등장까지
import { launch, inject, recorder, pointer, loadEnd, saveEnd, BASE } from './lib.mjs';

const NAME = 'scene03_lookup';
// 2번 씬에서 고른 조건 그대로 (3등급 · 어댑터+박스 · OS 미인증 · RAM 32GB)
const QUERY = 'm=nt750xft&o=a51a&c=3&acc=110&os=unactivated&q=1&ram=32';
const CAPTIONS = {
  1: '이트너스 <em>B2B 매각/구매</em> 자료를 검색',
  2: '웹에서 <em>신제품, 중고품</em> 시세를 검색',
};

const { browser, ctx, page } = await launch();
// 2번 씬 끝과 같은 상태의 검색 화면에서 시작 → 화면 전환 없이 조회 화면으로 넘어감
await page.goto(`${BASE}/search?${QUERY}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const start = loadEnd('scene02_search', { x: 1500, y: 900 });
await inject(page, { cursorAt: start, cursorVisible: true });
const ptr = pointer(page, start);
await ptr.place(start.x, start.y);

// 조회 화면 오른쪽 영역 상단 자막 (단계에 맞춰 자동 전환)
await page.evaluate((CAPTIONS) => {
  const st = document.createElement('style');
  st.textContent = `
  .sc-step{position:absolute;left:0;right:0;top:46px;z-index:5;text-align:center;pointer-events:none}
  .sc-step .k{display:inline-block;padding:6px 14px;border-radius:999px;background:#fff;color:#f26f30;
    font-size:14px;font-weight:800;box-shadow:0 6px 16px -8px rgba(242,111,48,.5)}
  .sc-step h3{margin-top:12px;font-size:32px;font-weight:800;letter-spacing:-0.03em;color:#1f1f1f}
  .sc-step em{font-style:normal;color:#f26f30;position:relative}
  .sc-step em::after{content:"";position:absolute;left:-4px;right:-4px;bottom:3px;height:.3em;z-index:-1;
    background:rgba(242,111,48,.18);border-radius:4px}
  .sc-steppad > .absolute{padding-top:150px!important}`;
  document.head.appendChild(st);
  let last = -1;
  const loop = () => {
    const stepTxt = [...document.querySelectorAll('p')].find((p) => /\d \/ 4 단계/.test(p.textContent));
    const host = document.querySelector('.animate-pop.absolute.inset-0')?.parentElement;
    if (stepTxt && host) {
      const n = Number(stepTxt.textContent.trim()[0]);
      if (n !== last) {
        last = n;
        host.querySelector('.sc-step')?.remove();
        host.classList.toggle('sc-steppad', !!CAPTIONS[n]);
        if (CAPTIONS[n]) {
          const el = document.createElement('div');
          el.className = 'sc-step sc-blur sc-hide';
          el.innerHTML = `<span class="k">STEP ${n}</span><h3>${CAPTIONS[n]}</h3>`;
          host.appendChild(el);
          requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('sc-hide')));
        }
      }
    }
    if (document.body.contains(stepTxt) || last === -1) requestAnimationFrame(loop);
  };
  loop();
}, CAPTIONS);

// 시세 조회 누름(2번 씬 마지막 클릭) → 조회 화면이 뜨는 순간부터 녹화
const rec = await recorder(ctx, page, NAME);
await page.getByRole('button', { name: /시세 조회/ }).evaluate((b) => b.click());
await page.getByText('시세를 조회하는 중입니다').waitFor();
await rec.start();
rec.mark('조회 시작 · STEP 1 자막: 이트너스 B2B 매각/구매 자료를 검색');
await page.waitForTimeout(500);
await page.evaluate(() => __sc.cursor(false)); // 조작 없는 구간이라 커서 숨김

await page.getByText('2 / 4 단계').waitFor({ timeout: 15000 });
rec.mark('STEP 2 자막: 웹에서 신제품, 중고품 시세를 검색');
await page.getByText('3 / 4 단계').waitFor({ timeout: 15000 });
rec.mark('STEP 3 AI 시세 분석 (자막 없음)');
await page.getByText('4 / 4 단계').waitFor({ timeout: 15000 });
rec.mark('STEP 4 예상 매입가 산출 (자막 없음)');
await page.getByText('시세를 조회하는 중입니다').waitFor({ state: 'detached', timeout: 15000 });
rec.mark('결과 화면 등장');
await page.waitForTimeout(1800);

await rec.stop();
saveEnd(NAME, ptr.pos);
await browser.close();
