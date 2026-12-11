// 1번 씬: 홈 → 타이틀(0~2s) → 인사말(음성) → 커서로 "검색 시작" 클릭 → /search
import { launch, inject, recorder, pointer, accessoriesOff, saveEnd, BASE, W, H } from './lib.mjs';

const T = { titleOut: 2.0, cursorIn: 5.5, click: 7.4, end: 9.4 };

const { browser, ctx, page } = await launch();
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await inject(page);
await page.evaluate(() => __sc.titleSetup('안녕하세요',
  `<div class="k">etners · IT자산 시세</div><h2>이트너스 <em>중고 IT자산 시세 검색</em> 대시보드</h2>`));
const ptr = pointer(page, { x: W * 0.78, y: H * 0.92 });
await ptr.place(W * 0.78, H * 0.92);
await page.waitForTimeout(300);

const rec = await recorder(ctx, page, 'scene01_home_to_search');
await rec.start();
rec.mark('타이틀: 이트너스 중고 IT자산 시세 검색 대시보드');
await page.evaluate(() => __sc.titleIn());
await rec.at(T.titleOut); await page.evaluate(() => __sc.titleOut());
await rec.at(2.6); rec.mark('🎙 "안녕하세요! 오늘은 어떤 IT자산의 시세를 확인할까요?"');

await rec.at(T.cursorIn);
rec.mark('커서 등장');
await page.evaluate(() => __sc.cursor(true));
const btn = page.getByText('검색 시작', { exact: true });
const b = await btn.boundingBox();
// 커서는 한 번에 [검색 시작]으로, 카드에 들어서는 순간 카드가 살짝 커짐
setTimeout(() => page.evaluate(() => {
  const s = [...document.querySelectorAll('span')].find((e) => e.textContent.trim() === '검색 시작');
  const k = s.closest('a') || s.parentElement;
  k.classList.add('sc-poptr', 'sc-pop'); k.style.setProperty('--pop', 1.045);
}), 700);
await ptr.moveToEl(btn, { ms: 1300 });
await rec.at(T.click);
rec.mark('클릭: 검색 시작');
await ptr.click({ after: 0 });
await accessoriesOff(page); // 2번 씬과 이어지도록 구성품 해제 상태로 시작
rec.mark('시세 검색 페이지 · 커서 → 화면 가운데 아래');
await ptr.moveTo(W * 0.5, H * 0.86, 1000); // 2번 씬은 커서가 가운데 아래에서 시작

await rec.at(T.end);
await rec.stop();
saveEnd('scene01_home_to_search', ptr.pos);
await browser.close();
