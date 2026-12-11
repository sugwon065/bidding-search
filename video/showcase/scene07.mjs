// 7번 씬(마무리): 모바일 영상 마지막 화면이 흐려지며 → "시세를 찾아 헤매던 시간, / [클릭 한 번]에 대시보드로"
// → etners bidding 로고 → 리본 → 이트너스 로고. 화면은 ending/index.html (앱과 무관한 녹화 전용 페이지)
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { launch, recorder, OUT_DIR } from './lib.mjs';

const NAME = 'scene07_ending';
const LEN = 11.0;
// 효과음 자리 (ending/index.html 의 애니메이션 시각과 맞춤)
const CUES = [
  [0.05, 'sfx:whoosh'],     // 앱 화면이 흐려지며 사라짐
  [0.9, 'sfx:text'],        // 첫 줄
  [2.9, 'sfx:text'],        // 둘째 줄
  [3.5, 'sfx:highlight'],   // 클릭 한 번 강조
  [4.7, 'sfx:pop'],         // etners bidding 로고
  [6.5, 'sfx:swish'],       // 문구 사라짐 + 리본
  [7.4, 'sfx:logo'],        // 로고 등장
  [8.3, 'sfx:sparkle'],     // 반짝임
];

const dir = path.resolve(import.meta.dirname, 'ending');
// 바로 앞 영상(모바일 영상)의 마지막 프레임을 배경으로 (이어 붙였을 때 끊김 없이)
// 순서: PC 1~6번 → 모바일 → 마무리(7번)
const PREV = process.env.PREV ?? 'mobile01_photo_to_price';
execFileSync('ffmpeg', ['-v', 'error', '-y', '-sseof', '-0.1', '-i', path.join(OUT_DIR, `${PREV}.mp4`),
  '-frames:v', '1', '-q:v', '1', path.join(dir, 'last.jpg')]);

const { browser, ctx, page } = await launch();
await page.goto(pathToFileURL(path.join(dir, 'index.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(600);

const rec = await recorder(ctx, page, NAME);
await rec.start();
await page.evaluate(() => document.body.classList.add('go'));
for (const [t, label] of CUES) { await rec.at(t); rec.mark(label); }
await rec.at(LEN);
await rec.stop();
await browser.close();
