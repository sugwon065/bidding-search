// 5번 씬: 대시보드에서 [보고서] 클릭 → 보고서 만드는 중 → 보고서(PDF) 화면 → 스크롤 1번
import fs from 'node:fs';
import path from 'node:path';
import { launch, inject, recorder, pointer, loadEnd, saveEnd, BASE, OUT_DIR } from './lib.mjs';
import { installDash } from './dash.mjs';

const NAME = 'scene05_report';
const QUERY = 'm=nt750xft&o=a51a&c=3&acc=110&os=unactivated&q=1&ram=32';

const { browser, ctx, page } = await launch();
await page.goto(`${BASE}/dashboard?${QUERY}&from=history`, { waitUntil: 'networkidle' });
await page.getByText('예상 매입 단가').first().waitFor();
await page.waitForTimeout(1500);
const start = loadEnd('scene04_dashboard', { x: 700, y: 800 });
await inject(page, { cursorAt: start, cursorVisible: false });
await installDash(page);
// 4번 씬 마지막 모습(가격 비교 강조 + 아이콘) 그대로에서 시작
await page.evaluate(() => { __dash.focus('chart'); });
await page.waitForTimeout(600);
await page.evaluate(() => __dash.icons(true));
const ptr = pointer(page, start);
await ptr.place(start.x, start.y);
const pause = (ms) => page.waitForTimeout(ms);

const rec = await recorder(ctx, page, NAME);
await rec.start();
await pause(400);

rec.mark('강조 해제 · 커서 → 보고서 버튼');
await page.evaluate(() => { __dash.focus(); __dash.iconsOut(); __sc.cursor(true); });
const btn = page.getByRole('button', { name: '보고서' });
await ptr.moveToEl(btn, { ms: 1300 });
await btn.evaluate((el) => { el.classList.add('sc-poptr', 'sc-pop'); el.style.setProperty('--pop', 1.08); });
await pause(350);
rec.mark('클릭: 보고서');
await ptr.click({ after: 100 });
await btn.evaluate((el) => el.classList.remove('sc-pop')).catch(() => {});
rec.mark('보고서 만드는 중 (영상에서는 3배 빠르게)');
const busy0 = rec.now() + 0.25;
await page.waitForURL(/\/report/, { timeout: 15000 });
rec.speed(busy0, rec.now() - 0.1, 3); // 만드는 중 화면을 1/3 길이로
rec.mark('보고서(PDF) 화면');
// 다음 씬(이전 작업)에서 쓸 저장된 보고서 기록
fs.writeFileSync(path.join(OUT_DIR, 'jobs.json'), await page.evaluate(() => localStorage.getItem('ap_jobs') ?? '[]'));
await pause(2200); // PDF 뜨고 첫 장 보여주기

// PDF 위에서 휠 스크롤 1번 — 커서는 문서 오른쪽 빈 곳에 두어 내용을 가리지 않음
const frame = await page.locator('iframe').boundingBox();
await ptr.moveTo(frame.x + frame.width * 0.93, frame.y + frame.height * 0.55, 900);
rec.mark('스크롤');
for (let i = 0; i < 26; i++) { await page.mouse.wheel(0, 34); await pause(28); }
await pause(1800);

await rec.stop();
saveEnd(NAME, ptr.pos);
await browser.close();
