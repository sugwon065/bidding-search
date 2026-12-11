// 6번 씬: 보고서 화면 → 좌상단 etners 로고 클릭(홈) → 이전 작업 → 대시보드 다시 확인 (마무리)
import fs from 'node:fs';
import path from 'node:path';
import { launch, inject, recorder, pointer, loadEnd, saveEnd, BASE, OUT_DIR } from './lib.mjs';

const NAME = 'scene06_history';
const { browser, ctx, page } = await launch();
// 5번 씬에서 만든 보고서 기록을 그대로 넣어 둠 (이전 작업 목록에 보이게)
const jobs = fs.existsSync(path.join(OUT_DIR, 'jobs.json')) ? fs.readFileSync(path.join(OUT_DIR, 'jobs.json'), 'utf8') : '[]';
// 이전 작업 페이지가 꽉 차 보이게 더미 기록을 뒤에 붙임 (녹화용, 앱 데이터는 그대로)
const D = (title, label, code, cat, spec, cond, notes, qty, unit, author, date) => ({
  title, memo: '', author, total: unit * qty, id: 'demo' + date.replace(/\D/g, ''), createdAt: date,
  items: [{ modelId: 'x', label, category: cat, spec, modelCode: code, condition: cond, notes, quantity: qty, primary: 'company', unit, low: Math.round(unit * 0.92), high: Math.round(unit * 1.08), total: unit * qty }],
});
const dummies = [
  D('LG 그램16 시세 보고서', 'LG 그램16', '16Z90R', '노트북', 'i7-1360P · 16GB · 512GB SSD', '2', ['2등급'], 12, 612000, '조수권', '2026-12-08T05:10:00Z'),
  D('Dell OptiPlex 7090 시세 보고서', 'Dell OptiPlex 7090', 'D29M', '데스크톱', 'i7-10700 · 16GB · 512GB SSD', '1', ['1등급'], 30, 286000, '김민준', '2026-12-05T02:30:00Z'),
  D('레노버 ThinkPad T14 시세 보고서', '레노버 ThinkPad T14 Gen3', '21AH', '노트북', 'i5-1245U · 16GB · 512GB SSD', '3', ['3등급'], 8, 398000, '이서연', '2026-12-03T07:45:00Z'),
  D('Apple MacBook Air M2 시세 보고서', 'Apple MacBook Air M2', 'A2681', '노트북', 'Apple M2 · 8GB · 256GB SSD', '2', ['2등급'], 5, 742000, '조수권', '2026-11-28T04:20:00Z'),
  D('Dell PowerEdge R740 시세 보고서', 'Dell PowerEdge R740', 'E31S', '서버', 'Xeon Silver 4210 · 128GB · 2.4TB HDD', '2', ['2등급'], 4, 1850000, '박지훈', '2026-11-25T01:05:00Z'),
  D('HP ProDesk 400 G7 시세 보고서', 'HP ProDesk 400 G7 SFF', '1C7A1PA', '데스크톱', 'i5-10500 · 16GB · 512GB SSD', '3', ['3등급'], 45, 214000, '김민준', '2026-11-20T06:40:00Z'),
  D('삼성 DB400T8A 시세 보고서', '삼성 DB400T8A', 'DB400T8A', '데스크톱', 'i5-8500 · 8GB · 256GB SSD', '4', ['4등급'], 60, 118000, '이서연', '2026-11-14T03:15:00Z'),
  D('Dell Latitude 5420 시세 보고서', 'Dell Latitude 5420', 'P137G', '노트북', 'i5-1145G7 · 16GB · 256GB SSD', '2', ['2등급'], 20, 356000, '조수권', '2026-11-07T08:00:00Z'),
];
const allJobs = JSON.stringify([...JSON.parse(jobs), ...dummies]);
await ctx.addInitScript((j) => localStorage.setItem('ap_jobs', j), allJobs);

await page.goto(`${BASE}/report`, { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
const start = loadEnd('scene05_report', { x: 1200, y: 600 });
await inject(page, { cursorAt: start, cursorVisible: true });
const ptr = pointer(page, start);
await ptr.place(start.x, start.y);
const pause = (ms) => page.waitForTimeout(ms);

// 5번 씬 끝처럼 PDF를 한 번 내려 둔 상태로 맞춤
for (let i = 0; i < 26; i++) await page.mouse.wheel(0, 34);
await pause(1200);

const rec = await recorder(ctx, page, NAME);
await rec.start();
await pause(200);

rec.mark('클릭: 좌상단 etners 로고 → 홈');
const logo = page.locator('header a[href="/"]').first();
await ptr.clickEl(logo, { fx: 0.3, ms: 750, dwell: 100, after: 120 });
await page.waitForURL(`${BASE}/`);
rec.mark('홈 화면');
await pause(650);

rec.mark('클릭: 이전 작업 (홈 아래 카드의 화살표)');
const card = page.locator('main a[href="/history"]').first();
await ptr.moveToEl(card, { fx: 0.82, fy: 0.86, ms: 650 });
await card.evaluate((el) => { el.classList.add('sc-poptr', 'sc-pop'); el.style.setProperty('--pop', 1.04); });
await pause(180);
await ptr.click({ after: 120 });
await page.waitForURL(/\/history/);
await page.getByText('대시보드', { exact: true }).first().waitFor();
rec.mark('이전 작업 화면');
await pause(900);

const dash = page.locator('a[href*="/dashboard"]').first();
await ptr.moveToEl(dash, { ms: 650 });
await dash.evaluate((el) => { el.classList.add('sc-poptr', 'sc-pop'); el.style.setProperty('--pop', 1.06); });
await pause(220);
rec.mark('클릭: 대시보드');
await ptr.click({ after: 0 });
await page.waitForURL(/\/dashboard/);
await page.getByText('예상 매입 단가').first().waitFor();
rec.mark('대시보드 다시 확인');
await pause(400);
await page.evaluate(() => __sc.cursor(false));
await pause(1600);

await rec.stop();
saveEnd(NAME, ptr.pos);
await browser.close();
