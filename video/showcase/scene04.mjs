// 4번 씬: 대시보드 — 예상 매입 단가 → 회사 시세(ㄴ박스) → 최근 거래 이력 자세히 → 웹 시세 자세히 → 가격 비교
import { launch, inject, recorder, pointer, smoothScroll, loadEnd, saveEnd, BASE } from './lib.mjs';
import { installDash } from './dash.mjs';

const NAME = 'scene04_dashboard';
const QUERY = 'm=nt750xft&o=a51a&c=3&acc=110&os=unactivated&q=1&ram=32';

const { browser, ctx, page } = await launch();
// 3번 씬 끝(결과 화면)과 같은 화면: from=history 로 조회 진행 화면 없이 바로
await page.goto(`${BASE}/dashboard?${QUERY}&from=history`, { waitUntil: 'networkidle' });
await page.getByText('예상 매입 단가').first().waitFor();
await page.waitForTimeout(1500);
const start = loadEnd('scene03_lookup', { x: 1500, y: 900 });
await inject(page, { cursorAt: start, cursorVisible: false });
const ptr = pointer(page, start);
await ptr.place(start.x, start.y);
const pause = (ms) => page.waitForTimeout(ms);

await installDash(page);
// 팝업 원래 제목(h2)은 처음부터 숨겨 둠 → 팝업이 뜨는 순간 바꾼 제목만 보이게
await page.addStyleTag({ content: '.fixed.inset-0 h2:not(.sc-swap){opacity:0!important;transition:none!important}' });

const T1 = await page.evaluateHandle(() => __dash.title());
const swap1 = (html) => page.evaluate(([el, h]) => __sc.swap(el, h, 2), [T1, html]); // 대시보드 제목 자막: 글자 2배
const swap2 = async (html, scale = 1) => {
  const el = await page.evaluateHandle(() => __dash.modalTitle());
  await page.evaluate(([el, h, k]) => {
    __sc.swap(el, h, k);
    // 큰 제목이 위 작은 글씨(사내 거래 DB 등)에 붙지 않게: 작은 글씨 아래로 14px 띄워 배치
    const eb = el.previousElementSibling, l = (el._scLayers ?? [])[0];
    if (!eb || !l) return;
    const par = el.parentElement.getBoundingClientRect();
    l.style.top = eb.getBoundingClientRect().bottom - par.top + 14 + 'px';
  }, [el, html, scale]);
};
const focus = (...k) => page.evaluate((k) => __dash.focus(...k), k);
const modal = page.locator('.fixed.inset-0').last();

const rec = await recorder(ctx, page, NAME);
await rec.start();
await pause(500);

// ── 예상 매입 단가 ─────────────────────────────
rec.mark('강조: 예상 매입 단가 / 자막: 예상 매입 단가를 표시합니다');
await focus('hero');
await page.evaluate(() => __dash.pulse('hero')); // 박스가 커졌다 돌아옴
await swap1('<em>예상 매입 단가</em>를 표시합니다');
await pause(2800);

// ── 회사 시세 (ㄴ자 박스) ───────────────────────
rec.mark('강조: 회사 시세 ㄴ박스 / 자막: 회사 자료의 시세를 보여줍니다');
await focus('company', 'history');
await swap1('<em>회사 자료</em>의 시세를 보여줍니다');
await pause(2800);

// ── 최근 거래 이력 → 자세히 ─────────────────────
rec.mark('강조: 최근 거래 이력');
await focus('history');
await page.evaluate(() => __sc.cursor(true));
const histBox = page.locator('[class*="ffeee3"]', { has: page.locator('h3', { hasText: '최근 거래 이력' }) });
const histMore = histBox.getByRole('button', { name: /자세히/ });
await ptr.moveToEl(histMore, { ms: 1000 });
await pause(250);
rec.mark('클릭: 최근 거래 이력 자세히');
await swap1(null);
await ptr.click({ after: 0 });
await modal.getByText('최근 6개월 거래 이력').waitFor();
await swap2('최근 <em>이트너스 거래 내역</em>', 2); // 뜨자마자 바로
rec.mark('자막(팝업 제목, 2배): 최근 이트너스 거래 내역');
await pause(450);
await ptr.moveToEl(modal.locator('tbody tr').nth(2), { fx: 0.55, ms: 900 });
await pause(2200);
rec.mark('클릭: 닫기');
await ptr.clickEl(modal.getByRole('button', { name: '닫기' }), { ms: 800, after: 500 });

// ── 웹 시세 → 자세히 ────────────────────────────
rec.mark('강조: 웹 시세');
await focus('web');
await pause(500);
const webMore = page.locator('[class*="eceff3"]').getByRole('button', { name: /자세히/ });
rec.mark('클릭: 웹 시세 자세히');
await ptr.clickEl(webMore, { ms: 800, after: 0 });
await modal.getByText('웹 시세 상세').waitFor();
await swap2('제품 <em>출시가</em>', 2); // 뜨자마자 첫 제목으로
await pause(500);
const rowOf = (kind) => page.evaluateHandle((k) => {
  const t = { samsung: (td) => td.textContent.includes('SAMSUNG'), danawa: (td) => !!td.querySelector('img[alt="다나와"]'), bunjang: (td) => !!td.querySelector('img[alt="번개장터"]') }[k];
  return __dash.rows(t)[0];
}, kind);
const pointRow = async (kind) => {
  const h = await rowOf(kind);
  const b = await h.boundingBox();
  await ptr.moveTo(b.x + b.width + 14, b.y + b.height * 0.6, 750); // 표 바로 오른쪽 (바로가기 버튼은 피함)
};

rec.mark('강조: 삼성 행 / 자막: 제품 출시가');
await page.evaluate(() => __dash.markRows('samsung'));
await pointRow('samsung');
await pause(1700);

rec.mark('강조: 다나와 행 / 자막: 최근 거래가');
await page.evaluate(() => __dash.markRows('danawa'));
await swap2('최근 <em>거래가</em>', 2);
await pointRow('danawa');
await pause(1700);

rec.mark('강조: 중고 매물 행 전체 / 자막: 중고 사이트 시세 검색');
await page.evaluate(() => __dash.markRows('used')); // 스크롤해도 강조가 끝까지 이어지게 중고 사이트 행을 모두 강조
await swap2('중고 사이트 <em>시세 검색</em>', 2);
await pointRow('bunjang');
await pause(1900);

rec.mark('표 끝까지 스크롤');
const webScroll = modal.locator('div.overflow-y-auto');
await smoothScroll(webScroll, modal.locator('tbody tr').last(), { end: true, ms: 1800 });
await pause(700);
rec.mark('클릭: 닫기');
await ptr.clickEl(modal.getByRole('button', { name: '닫기' }), { ms: 900, after: 500 });

// ── 가격 비교 ───────────────────────────────────
rec.mark('강조: 가격 비교 + 막대 위 아이콘 (삼성·다나와·엑셀·번개장터)');
await focus('chart');
const chart = page.locator('.rounded-3xl', { has: page.locator('h3', { hasText: '가격 비교' }) });
await ptr.moveTo(ptr.pos.x - 200, ptr.pos.y + 60, 900);
await page.evaluate(() => __sc.cursor(false));
await pause(300);
await page.evaluate(() => __dash.icons());
await pause(3800);

await rec.stop();
saveEnd(NAME, ptr.pos);
await browser.close();
