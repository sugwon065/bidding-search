// 공통 녹화 도구: 브라우저 준비, 연출 오버레이(커서·클릭효과·타이틀·자막·강조), 60fps 녹화/인코딩
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const BASE = 'http://localhost:3000';
export const W = 1920, H = 1080, FPS = 60;
export const OUT_DIR = path.resolve(import.meta.dirname, 'out');
const USER = { id: 'sugwon', name: '조수권', team: '영업1팀' };
const GALAXY_INDEX = 4;
// 효과음 싱크용: 화면 연출(클릭·자막·강조)이 일어난 시각 기록 → out/<이름>.sfx.json
const sfxEvents = [];
let sfxT0 = 0; // 갤럭시북3를 노트북 목록 중간(5번째)으로

// ── 브라우저 ─────────────────────────────────────
export async function launch() {
  const browser = await chromium.launch({
    headless: process.env.HEADED === '0', // 화면 있는 모드가 60fps로 더 부드러움
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none'],
  });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await ctx.exposeBinding('__scLog', (_src, k, info) => { if (sfxT0) sfxEvents.push({ t: +((Date.now() - sfxT0) / 1000).toFixed(3), k, info }); });
  await ctx.addInitScript((u) => {
    localStorage.setItem('ap_user', JSON.stringify(u));
    sessionStorage.setItem('ap_user', JSON.stringify(u));
  }, USER);
  // 모델 목록 순서만 녹화용으로 바꿈 (앱 데이터는 그대로)
  await ctx.route('**/api/models', async (route) => {
    const res = await route.fetch();
    const d = await res.json();
    const i = d.models.findIndex((m) => m.id === 'nt750xft');
    const [g] = d.models.splice(i, 1);
    const laptops = d.models.map((m, k) => [m, k]).filter(([m]) => m.category === g.category);
    const at = laptops[Math.min(GALAXY_INDEX, laptops.length)]?.[1] ?? d.models.length;
    d.models.splice(at, 0, g);
    await route.fulfill({ response: res, json: d });
  });
  // 앱 폴더에 없는 로고(다나와·엑셀)는 showcase/assets 의 SVG 로 대신 보냄 (앱 소스는 그대로)
  await ctx.route(/\/brand\/sites\/(danawa|excel)\.jpg|_next\/image\?url=%2Fbrand%2Fsites%2F(danawa|excel)\.jpg/, async (route) => {
    const res = await route.fetch().catch(() => null);
    if (res && res.ok()) return route.fulfill({ response: res });
    const name = /danawa/.test(route.request().url()) ? 'danawa' : 'excel';
    await route.fulfill({ contentType: 'image/svg+xml', body: fs.readFileSync(path.join(import.meta.dirname, 'assets', `${name}.svg`)) });
  });
  const page = await ctx.newPage();
  return { browser, ctx, page };
}

// ── 연출 오버레이 주입 ─────────────────────────────
export async function inject(page, { cursorAt, cursorVisible = false } = {}) {
  await page.evaluate(({ cursorAt, cursorVisible }) => {
    if (window.__sc) return;
    // 화면 문구 바꾸기 (녹화용): 과거 비딩 거래 → 이트너스 거래
    const RENAME = [[/과거 비딩 거래/g, '이트너스 거래']];
    const fix = (root) => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) for (const [re, to] of RENAME) if (re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, to);
      // 막대그래프 눈금처럼 여러 줄(tspan)로 나뉜 경우
      root.querySelectorAll?.('text').forEach((t) => {
        if (t.textContent.replace(/\s/g, '') !== '과거비딩거래') return;
        const sp = t.querySelectorAll('tspan');
        if (sp.length > 1) { sp[0].textContent = '이트너스'; sp[1].textContent = '거래'; [...sp].slice(2).forEach((x) => (x.textContent = '')); }
        else t.textContent = '이트너스 거래';
      });
    };
    fix(document.body);
    new MutationObserver(() => fix(document.body)).observe(document.body, { subtree: true, childList: true, characterData: true });
    const css = `
    nextjs-portal,[data-nextjs-toast],#__next-build-watcher{display:none!important}
    /* 전체 배경: 서비스소개영상 50초 이후처럼 밝은 라벤더·하늘 파스텔 그라데이션 (가운데 앱 캔버스 색은 그대로) */
    .stage-outer{background:
      radial-gradient(55% 65% at 88% 28%, rgba(206,208,250,.95), rgba(206,208,250,0) 70%),
      radial-gradient(45% 50% at 6% 96%, rgba(252,241,222,.9), rgba(252,241,222,0) 70%),
      radial-gradient(55% 55% at 42% 38%, rgba(255,255,255,.85), rgba(255,255,255,0) 70%),
      radial-gradient(50% 60% at 92% 100%, rgba(200,220,250,.95), rgba(200,220,250,0) 70%),
      radial-gradient(45% 55% at 0% 0%, rgba(208,216,232,.95), rgba(208,216,232,0) 70%),
      linear-gradient(160deg,#e2e6f0,#eceef8 50%,#e0e9f8)!important}
    .stage-canvas{box-shadow:0 30px 80px -20px rgba(70,80,140,.28), 0 0 0 1px rgba(255,255,255,.6)!important}
    .sc-blur{transition:opacity .6s ease, filter .6s ease, transform .6s cubic-bezier(.22,1,.36,1)}
    .sc-hide{opacity:0!important;filter:blur(14px)!important;transform:translateY(10px)!important}
    .sc-title{position:absolute;left:0;top:0;right:0;pointer-events:none;letter-spacing:-0.03em;white-space:nowrap}
    .sc-title .k{font-size:19px;font-weight:700;color:#f26b2a;letter-spacing:0}
    .sc-title h2{margin-top:10px;font-size:52px;line-height:1.18;font-weight:800;color:#1f1f1f}
    .sc-title em{font-style:normal;color:#f26b2a;position:relative;white-space:nowrap}
    .sc-title em::after{content:"";position:absolute;left:-4px;right:-4px;bottom:4px;height:.27em;
      background:rgba(242,107,42,.18);border-radius:4px;z-index:-1;transform-origin:left;
      transform:scaleX(var(--hl,0));transition:transform .7s cubic-bezier(.22,1,.36,1)}
    #sc-cursor{position:fixed;left:0;top:0;width:54px;height:54px;z-index:2147483647;pointer-events:none;
      opacity:0;transition:opacity .35s ease;will-change:transform}
    #sc-cursor svg{display:block;transition:transform .14s cubic-bezier(.3,1.4,.5,1);transform-origin:12.5px 7px;
      filter:drop-shadow(0 6px 10px rgba(20,20,30,.28)) drop-shadow(0 1px 2px rgba(0,0,0,.25))}
    #sc-cursor.down svg{transform:scale(.84)}
    .sc-ripple{position:fixed;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;
      border:3px solid rgba(242,107,42,.9);z-index:2147483646;pointer-events:none;
      animation:scR .65s cubic-bezier(.22,1,.36,1) forwards}
    @keyframes scR{from{transform:scale(.4);opacity:1}to{transform:scale(5);opacity:0}}
    .sc-flash{animation:scF .7s ease-out}
    @keyframes scF{0%{box-shadow:0 0 0 0 rgba(242,111,48,.55)}100%{box-shadow:0 0 0 12px rgba(242,111,48,0)}}
    .sc-poptr{transition:transform .5s cubic-bezier(.22,1,.36,1), box-shadow .5s ease!important}
    .sc-pop{transform:scale(var(--pop,1.04))!important;box-shadow:0 22px 50px -18px rgba(234,96,32,.55)!important;position:relative;z-index:3}
    .sc-panel{transition:opacity .5s ease, box-shadow .5s ease, transform .5s cubic-bezier(.22,1,.36,1)!important}
    .sc-panel-dim{opacity:.45}
    .sc-panel-on{box-shadow:0 0 0 3px rgba(242,111,48,.75), 0 30px 70px -24px rgba(242,111,48,.55)!important;transform:translateY(-4px)}
    .sc-mark{display:inline-block;color:#f26f30!important;font-weight:800!important;transform-origin:right center;
      transition:color .3s; animation:scMark 1.1s cubic-bezier(.3,1.2,.5,1);
      background:linear-gradient(transparent 55%, rgba(242,111,48,.22) 55%);padding:0 3px;border-radius:3px}
    @keyframes scMark{0%{transform:scale(1)}35%{transform:scale(1.5)}100%{transform:scale(1)}}
    .sc-fast{transition-duration:.32s!important}
    .sc-swap em{font-style:normal;color:#f26f30;position:relative}
    .sc-swap em::after{content:"";position:absolute;left:-3px;right:-3px;bottom:1px;height:.32em;z-index:-1;background:rgba(242,111,48,.2);border-radius:3px}
    #sc-caption{position:fixed;left:50%;bottom:64px;z-index:2147483640;pointer-events:none;
      transform:translateX(-50%);padding:18px 34px;border-radius:999px;background:rgba(28,26,25,.82);
      color:#fff;font-size:30px;font-weight:700;letter-spacing:-0.02em;white-space:nowrap;
      box-shadow:0 18px 40px -12px rgba(0,0,0,.35);backdrop-filter:blur(8px)}
    #sc-caption em{font-style:normal;color:#ffb07c}
    #sc-caption.sc-hide{transform:translate(-50%,14px)!important}
    #sc-caption.bubble{bottom:auto;transform:translateY(-50%);border-radius:22px;padding:18px 28px;font-size:28px}
    #sc-caption.bubble::before{content:"";position:absolute;left:-10px;top:50%;width:22px;height:22px;margin-top:-11px;
      background:inherit;transform:rotate(45deg);border-radius:4px;z-index:-1}
    #sc-caption.bubble.sc-hide{transform:translate(-14px,-50%)!important}`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    const c = document.createElement('div'); c.id = 'sc-cursor';
    c.innerHTML = `<svg width="54" height="54" viewBox="0 0 32 32">
      <defs><linearGradient id="scg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2b30"/><stop offset="1" stop-color="#111114"/></linearGradient></defs>
      <path d="M7.2 4.6C7.2 3.9 8 3.5 8.6 3.9L25.4 15.6C26 16 25.8 17 25 17.1L17.6 18.2L21.6 26C21.9 26.6 21.7 27.3 21.1 27.6L18.9 28.7C18.3 29 17.6 28.8 17.3 28.2L13.4 20.4L8.6 25.6C8.1 26.1 7.2 25.8 7.2 25.1Z"
        fill="url(#scg)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;
    document.body.appendChild(c);
    const place = (x, y) => { c.style.transform = `translate(${x - 12.5}px, ${y - 7}px)`; };
    if (cursorAt) place(cursorAt.x, cursorAt.y);
    if (cursorVisible) c.style.opacity = 1;
    // 커서는 스크립트가 직접 옮김 (브라우저가 보내는 가짜 mousemove 로 튀지 않게)
    // 클릭 효과(커서 눌림 + 파동)는 pointer.click 이 __sc.press 로 직접 (iframe 안 클릭도 똑같이)
    document.addEventListener('mousedown', (e) => {
      const b = e.target.closest?.('button,a');
      if (b) { b.classList.remove('sc-flash'); void b.offsetWidth; b.classList.add('sc-flash'); setTimeout(() => b.classList.remove('sc-flash'), 750); }
    }, true);

    const panels = () => [...document.querySelectorAll('section')].filter((s) => s.querySelector(':scope > header h2'));
    let title = null, hidden = [];
    window.__sc = {
      cursor(on) { c.style.opacity = on ? 1 : 0; },
      place,
      press(x, y) {
        window.__scLog?.('click');
        c.classList.add('down');
        const r = document.createElement('div'); r.className = 'sc-ripple';
        r.style.left = x + 'px'; r.style.top = y + 'px';
        document.body.appendChild(r); setTimeout(() => r.remove(), 800);
      },
      release() { c.classList.remove('down'); },
      // h1(텍스트 포함) 블록을 잠시 타이틀로 바꿔치기
      // keep=true: 원래 제목을 보여둔 채로 두고, titleIn 때 빠르게 교체
      titleSetup(h1Text, html, size, keep = false) {
        const h1 = [...document.querySelectorAll('h1')].find((e) => e.textContent.includes(h1Text));
        const box = h1.parentElement; box.style.position = 'relative';
        hidden = [...box.children];
        hidden.forEach((el) => el.classList.add('sc-blur', ...(keep ? ['sc-fast'] : ['sc-hide'])));
        title = document.createElement('div'); title.className = 'sc-title sc-blur sc-hide' + (keep ? ' sc-fast' : '');
        title.innerHTML = html; if (size) title.querySelector('h2').style.fontSize = size + 'px';
        box.appendChild(title);
      },
      titleIn() { window.__scLog?.('title'); hidden.forEach((el) => el.classList.add('sc-hide')); title.classList.remove('sc-hide'); setTimeout(() => title.style.setProperty('--hl', 1), 350); },
      titleOut() {
        [title, ...hidden].forEach((el) => el.classList.remove('sc-fast'));
        title.classList.add('sc-hide');
        hidden.forEach((el, i) => setTimeout(() => el.classList.remove('sc-hide'), 220 + i * 140));
      },
      // 단계 패널 강조 (null 이면 해제)
      panel(name) {
        if (name) window.__scLog?.('panel', name);
        for (const s of panels()) {
          s.classList.add('sc-panel');
          const on = name && s.querySelector(':scope > header h2').textContent.trim() === name;
          s.classList.toggle('sc-panel-on', !!on);
          s.classList.toggle('sc-panel-dim', !!name && !on);
        }
      },
      // 글자 바꿔치기: el 자리에 같은 글꼴로 html 을 띄움 (null 이면 원래 글자로)
      // scale: 글자 크기 배율 (세로 가운데는 원래 글자에 맞춤)
      swap(el, html, scale = 1) {
        const par = el.parentElement;
        if (getComputedStyle(par).position === 'static') par.style.position = 'relative';
        el.classList.add('sc-blur', 'sc-fast');
        (el._scLayers ?? []).forEach((l) => { l.classList.add('sc-hide'); setTimeout(() => l.remove(), 400); });
        el._scLayers = [];
        if (!html) { el.classList.remove('sc-hide'); return; }
        window.__scLog?.('swap');
        el.classList.add('sc-hide');
        const l = document.createElement(el.tagName);
        l.className = el.className.replace(/\btruncate\b|\bsc-\S+/g, '') + ' sc-blur sc-fast sc-hide sc-swap';
        l.innerHTML = html;
        Object.assign(l.style, { position: 'absolute', left: el.offsetLeft + 'px', top: el.offsetTop + 'px', margin: 0, whiteSpace: 'nowrap', pointerEvents: 'none' });
        par.appendChild(l); el._scLayers.push(l);
        if (scale !== 1) {
          l.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * scale + 'px';
          l.style.lineHeight = '1.15';
          l.style.top = el.offsetTop + (el.offsetHeight - l.offsetHeight) / 2 + 'px';
        }
        requestAnimationFrame(() => requestAnimationFrame(() => l.classList.remove('sc-hide')));
      },
      // 자막: at={x,y} 를 주면 그 지점 오른쪽에 말풍선, 없으면 화면 하단 중앙
      caption(html, at) {
        let cap = document.getElementById('sc-caption');
        if (!cap) { cap = document.createElement('div'); cap.id = 'sc-caption'; cap.className = 'sc-blur sc-hide'; document.body.appendChild(cap); }
        if (html) {
          window.__scLog?.('caption');
          cap.innerHTML = html;
          cap.classList.toggle('bubble', !!at);
          cancelAnimationFrame(cap._raf);
          if (at?.row) { // 줄 높이가 바뀌어도 말풍선이 그 줄을 따라감
            const follow = () => {
              const pr = at.panel.getBoundingClientRect(), rr = at.row.getBoundingClientRect();
              cap.style.left = pr.right + 22 + 'px'; cap.style.top = rr.top + (at.dy ?? 28) + 'px';
              cap._raf = requestAnimationFrame(follow);
            };
            follow();
          } else if (at) { cap.style.left = at.x + 'px'; cap.style.top = at.y + 'px'; } else { cap.style.left = ''; cap.style.top = ''; }
          requestAnimationFrame(() => requestAnimationFrame(() => cap.classList.remove('sc-hide')));
        }
        else cap.classList.add('sc-hide');
      },
    };
  }, { cursorAt, cursorVisible });
}

// ── 녹화 ─────────────────────────────────────────
export async function recorder(ctx, page, name) {
  const dir = path.join(OUT_DIR, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'frames'), { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  let writing = Promise.resolve(), t0 = 0;
  const marks = [];
  const speeds = []; // [{a, b, k}] a~b 초 구간을 k배 빠르게 (녹화 후 프레임 길이만 줄임)
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = path.join(dir, 'frames', `f${String(frames.length).padStart(5, '0')}.jpg`);
    frames.push({ file, ts: metadata.timestamp });
    writing = writing.then(() => fs.promises.writeFile(file, Buffer.from(data, 'base64')));
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const now = () => (Date.now() - t0) / 1000;
  return {
    async start() {
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
      t0 = Date.now();
      sfxEvents.length = 0; sfxT0 = t0;
    },
    now,
    /** 음성 싱크용 시간 기록 */
    mark(label) { marks.push({ t: now(), label }); sfxEvents.push({ t: +now().toFixed(3), k: 'mark', info: label }); },
    /** a~b 초(녹화 시작 기준) 구간을 k배 빠르게. 기록된 시각들도 함께 당겨짐 */
    speed(a, b, k) { if (b > a && k > 1) speeds.push({ a, b, k }); },
    /** 녹화 시작 기준 sec 초까지 대기 */
    async at(sec) { const d = t0 + sec * 1000 - Date.now(); if (d > 0) await page.waitForTimeout(d); },
    async stop() {
      const raw = now();
      sfxT0 = 0;
      const map = (t) => t - speeds.reduce((s, { a, b, k }) => s + Math.max(0, Math.min(t, b) - a) * (1 - 1 / k), 0);
      const total = map(raw);
      sfxEvents.forEach((e) => { e.t = +map(e.t).toFixed(3); });
      fs.writeFileSync(path.join(OUT_DIR, `${name}.sfx.json`), JSON.stringify({ total: +total.toFixed(3), events: sfxEvents }, null, 1));
      await cdp.send('Page.stopScreencast');
      await writing;
      const list = [];
      const rel = (f) => map(f.ts - frames[0].ts);
      frames.forEach((f, i) => {
        const dur = i + 1 < frames.length ? rel(frames[i + 1]) - rel(f) : Math.max(1 / FPS, total - rel(f));
        list.push(`file '${f.file.replace(/\\/g, '/')}'`, `duration ${dur.toFixed(5)}`);
      });
      list.push(`file '${frames.at(-1).file.replace(/\\/g, '/')}'`);
      fs.writeFileSync(path.join(dir, 'list.txt'), list.join('\n'));
      const out = path.join(OUT_DIR, `${name}.mp4`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
        '-t', total.toFixed(3), '-vf', `fps=${FPS},scale=${W}:${H}:flags=lanczos,format=yuv420p`,
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-movflags', '+faststart', out], { stdio: 'inherit' });
      fs.writeFileSync(path.join(OUT_DIR, `${name}.timeline.txt`), marks.map((m) => `${map(m.t).toFixed(2).padStart(6)}s  ${m.label}`).join('\n') + `\n${total.toFixed(2).padStart(6)}s  끝\n`);
      console.log(`${name}: ${total.toFixed(2)}s, frames=${frames.length} → ${out}`);
      return out;
    },
  };
}

// ── 커서 동작 ─────────────────────────────────────
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function pointer(page, start) {
  let cur = { ...start };
  const api = {
    get pos() { return { ...cur }; },
    async place(x, y) { await page.mouse.move(x, y); await page.evaluate(([a, b]) => window.__sc?.place(a, b), [x, y]); cur = { x, y }; },
    /** 살짝 휘는 궤적으로 이동 */
    async moveTo(x, y, ms = 700) {
      const from = { ...cur }, s = Date.now();
      const bend = 0.12;
      const mx = (from.x + x) / 2 + (y - from.y) * bend, my = (from.y + y) / 2 - (x - from.x) * bend;
      for (;;) {
        const p = Math.min(1, (Date.now() - s) / ms), e = ease(p);
        const px = (1 - e) * (1 - e) * from.x + 2 * (1 - e) * e * mx + e * e * x;
        const py = (1 - e) * (1 - e) * from.y + 2 * (1 - e) * e * my + e * e * y;
        await page.mouse.move(px, py);
        // iframe(PDF) 위에서는 마우스 이벤트가 바깥 문서로 안 와서 커서를 직접 옮김
        await page.evaluate(([a, b]) => window.__sc?.place(a, b), [px, py]);
        if (p >= 1) break;
        await page.waitForTimeout(8);
      }
      cur = { x, y };
    },
    /** 요소 위 지점(fx, fy = 0~1 비율)으로 이동 */
    async moveToEl(locator, { fx = 0.5, fy = 0.55, ms = 700 } = {}) {
      const b = await locator.boundingBox();
      await api.moveTo(b.x + b.width * fx, b.y + b.height * fy, ms);
    },
    async click({ hold = 110, after = 250 } = {}) {
      await page.evaluate(([x, y]) => window.__sc?.press(x, y), [cur.x, cur.y]);
      await page.mouse.down(); await page.waitForTimeout(hold); await page.mouse.up();
      await page.evaluate(() => window.__sc?.release());
      await page.waitForTimeout(after);
    },
    async clickEl(locator, opts = {}) {
      await api.moveToEl(locator, opts);
      await page.waitForTimeout(opts.dwell ?? 180);
      await api.click(opts);
    },
  };
  return api;
}

/** 스크롤 영역을 부드럽게 스크롤 (target 요소가 영역 안 비율 ratio 위치에 오도록) */
export async function smoothScroll(scroller, target, { ratio = 0.5, ms = 900, end = false } = {}) {
  await scroller.evaluate((sc, [t, ratio, ms, end]) => new Promise((done) => {
    const top0 = sc.scrollTop;
    const tr = t.getBoundingClientRect(), sr = sc.getBoundingClientRect();
    const scale = sr.height / sc.clientHeight || 1; // 무대가 transform:scale 되어 있음
    const want = top0 + ((tr.top + tr.height / 2) - (sr.top + sr.height * ratio)) / scale;
    const to = end ? sc.scrollHeight - sc.clientHeight : Math.max(0, Math.min(want, sc.scrollHeight - sc.clientHeight));
    const s = performance.now();
    const ez = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const step = (n) => {
      const p = Math.min(1, (n - s) / ms);
      sc.scrollTop = top0 + (to - top0) * ez(p);
      p < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  }), [await target.elementHandle(), ratio, ms, end]);
}

/** 이전 씬이 끝난 커서 위치를 저장/불러오기 (씬 이어붙일 때 커서가 튀지 않게) */
export const saveEnd = (name, pos) => fs.writeFileSync(path.join(OUT_DIR, `${name}.end.json`), JSON.stringify(pos));
export const loadEnd = (name, fallback) => {
  try { return JSON.parse(fs.readFileSync(path.join(OUT_DIR, `${name}.end.json`), 'utf8')); } catch { return fallback; }
};

/** 시세 검색 페이지의 구성품 3개를 모두 해제 상태로 (패널이 비활성이어도 DOM 클릭은 동작) */
export async function accessoriesOff(page) {
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === '설명서'));
  await page.evaluate(() => {
    const sec = [...document.querySelectorAll('section')].find((s) => s.querySelector('header h2')?.textContent.trim() === '세부 조건');
    const chips = [...sec.querySelectorAll('.grid-cols-3 > button')];
    chips.forEach((b) => { if (b.className.includes('bg-brand')) b.click(); });
  });
}

/** iframe(모바일 미리보기) 안에도 클릭 강조·확대 효과와 개발 배지 숨김을 넣음 */
export async function injectFrame(frame) {
  await frame.evaluate(() => {
    if (window.__scf) return; window.__scf = true;
    const st = document.createElement('style');
    st.textContent = `
    nextjs-portal,[data-nextjs-toast],#__next-build-watcher{display:none!important}
    .sc-flash{animation:scF .7s ease-out}
    @keyframes scF{0%{box-shadow:0 0 0 0 rgba(242,111,48,.55)}100%{box-shadow:0 0 0 12px rgba(242,111,48,0)}}
    .sc-poptr{transition:transform .5s cubic-bezier(.22,1,.36,1), box-shadow .5s ease!important}
    .sc-pop{transform:scale(var(--pop,1.04))!important;box-shadow:0 22px 50px -18px rgba(234,96,32,.55)!important;position:relative;z-index:3}`;
    document.head.appendChild(st);
    document.addEventListener('mousedown', (e) => {
      const b = e.target.closest?.('button,a');
      if (b) { b.classList.remove('sc-flash'); void b.offsetWidth; b.classList.add('sc-flash'); setTimeout(() => b.classList.remove('sc-flash'), 750); }
    }, true);
  });
}
