// 2번 씬: 시세 검색 — 타이틀(음성) → ①모델 찾기 → ②사양 확인 → ③세부 조건 → 시세 조회 클릭
import { launch, inject, recorder, pointer, smoothScroll, accessoriesOff, loadEnd, saveEnd, BASE, W, H } from './lib.mjs';

const NAME = 'scene02_search';
const { browser, ctx, page } = await launch();
await page.goto(BASE + '/search', { waitUntil: 'networkidle' });
await accessoriesOff(page);
await page.waitForTimeout(1200);

const start = loadEnd('scene01_home_to_search', { x: 330, y: 880 });
await inject(page, { cursorAt: start, cursorVisible: true });
await page.evaluate(() => __sc.titleSetup('시세 검색',
  `<div class="k">시세 검색</div><h2>중고 <em>삼성 갤럭시북3</em> 시세를 찾아볼까요?</h2>`, 44, true));
const ptr = pointer(page, start);
await ptr.place(start.x, start.y);

const panel = (title) => page.locator('section', { has: page.locator('header h2', { hasText: title }) });
const P1 = panel('모델 찾기'), P2 = panel('사양 확인'), P3 = panel('세부 조건');
const pause = (ms) => page.waitForTimeout(ms);

const rec = await recorder(ctx, page, NAME);
await rec.start();

// ── 타이틀 + 음성 ────────────────────────────────
await page.evaluate(() => __sc.titleIn()); // 시작하자마자 원래 제목 → 타이틀 빠르게 교체
rec.mark('🎙 "중고 삼성 갤럭시북3 시세를 찾아볼까요?"');
await rec.at(3.0); // '중고'가 붙어 대사가 길어진 만큼 0.5초 더 보여줌
await page.evaluate(() => __sc.titleOut());
await rec.at(3.5);

// ── ① 모델 찾기 ─────────────────────────────────
rec.mark('① 모델 찾기 강조');
await page.evaluate(() => __sc.panel('모델 찾기'));
const list = P1.locator('div.overflow-y-auto');
const galaxy = list.locator('button', { hasText: '갤럭시북3' });
// 커서를 갤럭시북3가 스크롤되어 올 자리로 바로 보내고, 그 자리에서 스크롤 → 클릭
await ptr.moveToEl(list, { fx: 0.3, fy: 0.55, ms: 650 });
rec.mark('목록 스크롤');
await smoothScroll(list, galaxy, { ratio: 0.55, ms: 800 });
await pause(80);
rec.mark('클릭: 삼성 갤럭시북3');
await ptr.clickEl(galaxy, { fx: 0.3, ms: 200, after: 350 });

// ── ② 사양 확인 ─────────────────────────────────
rec.mark('② 사양 확인 강조');
await page.evaluate(() => __sc.panel('사양 확인'));
await pause(400);
const scroll2 = P2.locator('div.overflow-y-auto').first();
// 사양 옵션(i5-1335U)은 누르지 않고 바로 기본 사양으로

const row = (label) => P2.locator('div.px-4', { has: page.locator('dt', { hasText: new RegExp(`^${label}$`) }) });
// RAM 16GB → 32GB
rec.mark('기본 사양 스크롤 → RAM');
await smoothScroll(scroll2, row('RAM'), { ratio: 0.35, ms: 1100 });
await pause(200);
rec.mark('클릭: RAM 변경');
await ptr.clickEl(row('RAM').getByRole('button', { name: /변경/ }), { ms: 650, after: 450 });
rec.mark('클릭: 32GB');
await ptr.clickEl(row('RAM').getByRole('button', { name: /^32GB/ }), { ms: 600, after: 450 });
await pause(500); // RAM은 닫지 않음 — OS [변경]을 누르면 자동으로 닫힘

// OS 라이선스: 자막 먼저 → 정품 인증 → 라이선스 있음 · 미인증
rec.mark('스크롤 → OS');
await smoothScroll(scroll2, row('OS'), { ratio: 0.4, ms: 1000 });
await pause(250);
rec.mark('자막: 제품을 확인하니 윈도우 라이선스가 미인증 상태예요');
await page.evaluate(([r, p]) => __sc.caption('제품을 확인하니 윈도우 라이선스가 <em>미인증</em> 상태예요', { row: r, panel: p }),
  [await row('OS').elementHandle(), await P2.elementHandle()]);
await pause(1500);
rec.mark('클릭: OS 변경');
await ptr.clickEl(row('OS').getByRole('button', { name: /변경/ }), { ms: 650, after: 400 });
await smoothScroll(scroll2, row('OS'), { ratio: 0.5, ms: 500 }); // 열린 선택지가 보이게
rec.mark('클릭: 라이선스 있음 · 미인증');
await ptr.clickEl(row('OS').getByRole('button', { name: /미인증/ }), { ms: 650, after: 600 });
await page.evaluate(() => __sc.caption(null)); // 완료는 누르지 않고 바로 다음으로
await pause(200);

// ── ③ 세부 조건 ─────────────────────────────────
rec.mark('③ 세부 조건 강조');
await page.evaluate(() => __sc.panel('세부 조건'));
await pause(250);
// 세부 조건은 빠르게
rec.mark('클릭: 3등급');
await ptr.clickEl(P3.getByRole('button', { name: '3', exact: true }), { ms: 600, dwell: 120, after: 120 });
rec.mark('강조: 생활 기스 · 정상 작동');
await P3.getByText('생활 기스 · 정상 작동').evaluate((el) => el.classList.add('sc-mark'));
await pause(900);

rec.mark('클릭: 정품 어댑터');
await ptr.clickEl(P3.getByRole('button', { name: '정품 어댑터' }), { ms: 500, dwell: 120, after: 200 });
rec.mark('클릭: 박스');
await ptr.clickEl(P3.getByRole('button', { name: '박스' }), { ms: 380, dwell: 120, after: 350 });

const go = P3.getByRole('button', { name: /시세 조회/ });
await ptr.moveToEl(go, { fx: 0.5, fy: 0.55, ms: 550 });
await go.evaluate((el) => { el.classList.add('sc-poptr', 'sc-pop'); el.style.setProperty('--pop', 1.04); });
await pause(250);
rec.mark('클릭: 시세 조회');
await ptr.click({ after: 0 });
await page.evaluate(() => __sc.panel(null));
await page.waitForURL(/dashboard/);
await page.getByText('시세를 조회하는 중입니다').waitFor();
rec.mark('조회 중 화면 등장 → 3번 씬으로 이어짐');
await pause(150);

await rec.stop();
saveEnd(NAME, ptr.pos);
await browser.close();
