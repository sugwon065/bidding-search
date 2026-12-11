# 웹 서비스 소개 영상 제작 방법 (쇼케이스 녹화 방식)

실제로 동작하는 웹(`localhost:3000`)을 브라우저로 자동 조작하면서, 그 위에 **연출(타이틀, 커서, 클릭 효과, 강조, 자막)**을 덧입혀 **1920×1080 / 60fps 영상**으로 녹화하는 방식입니다.
**앱 소스 코드는 전혀 수정하지 않습니다.** 연출은 녹화하는 동안에만 페이지에 주입됩니다.

---

## 1. 전체 흐름

```
① 장면 구성(대본) 정하기
② 장면별 스크립트(sceneXX.mjs) 작성
③ node sceneXX.mjs 로 녹화 → out/sceneXX.mp4 생성
④ 프레임 확인 후 수정 → 다시 녹화
⑤ 장면 이어 붙이기 → CapCut 등에서 음성·BGM 넣고 최종 편집
```

- **장면마다 따로 녹화**하고 마지막에 합칩니다.
  - 일부만 다시 찍을 수 있고, 나중에 음성 길이에 맞춰 장면별로 타이밍을 조절하기 쉽습니다.
- 장면이 끝날 때 커서 위치를 저장해 두고, 다음 장면은 그 위치에서 시작합니다. 그래서 이어 붙여도 커서가 튀지 않습니다.

---

## 2. 준비물

| 항목 | 설명 |
|---|---|
| Node.js | v18 이상 |
| Google Chrome | `C:/Program Files/Google/Chrome/Application/chrome.exe` 사용 |
| ffmpeg | 프레임을 mp4로 인코딩할 때 사용 (PATH에 등록) |
| playwright-core | `npm i playwright-core` (브라우저를 따로 내려받지 않고, 설치된 Chrome을 씀) |
| 녹화할 웹 | `localhost:3000`에서 실행 중이어야 함 |

```powershell
cd C:\Users\etners\Desktop\biding_vedio\showcase
npm i playwright-core
```

---

## 3. 폴더 구조

```
showcase/
├─ lib.mjs          # 공통 도구 (브라우저 준비, 연출 오버레이, 녹화, 커서 동작)
├─ scene01.mjs      # 1번 씬: 홈 → 시세 검색 클릭
├─ scene02.mjs      # 2번 씬: 모델 찾기 → 사양 확인 → 세부 조건 → 시세 조회
└─ out/
   ├─ scene01_home_to_search.mp4         # 결과 영상
   ├─ scene01_home_to_search.timeline.txt # 음성 싱크용 시간표
   ├─ scene01_home_to_search.end.json     # 끝난 커서 위치 (다음 씬이 이어받음)
   └─ preview_01-02.mp4                  # 이어 붙인 미리보기
```

---

## 4. 핵심 원리

### 4-1. 브라우저 자동 조작 (Playwright)
- Chrome을 1920×1080 화면으로 띄웁니다.
- 로그인은 화면에서 하지 않고 `localStorage`의 `ap_user` 값을 미리 넣어서 처리합니다.
- 클릭, 이동, 스크롤은 실제 마우스 이벤트로 보냅니다. 그래서 앱 자체의 hover 효과도 그대로 나옵니다.

### 4-2. 녹화용 데이터 조작 (앱 수정 없이)
- `ctx.route('**/api/models')`로 API 응답을 가로채서 **목록 순서만 바꿉니다.** 예: 갤럭시북3를 목록 중간으로 옮기기.
- 구성품 체크 해제처럼 필요한 초기 상태는 녹화를 시작하기 전에 DOM 클릭으로 맞춰 둡니다.

### 4-3. 연출 오버레이 (`inject()`)
페이지에 CSS와 요소를 주입하고, `window.__sc` 함수로 제어합니다.

| 함수 | 효과 |
|---|---|
| `__sc.titleSetup(h1텍스트, html, 크기, keep)` → `titleIn()` / `titleOut()` | 제목 자리를 잠깐 타이틀로 바꿨다가 원래대로 되돌림 (블러 전환, 형광펜 밑줄) |
| `__sc.cursor(true)` | 커스텀 커서 표시 (54px, 둥근 화살표). 클릭하면 주황 파동과 테두리 번쩍임 |
| `__sc.panel('사양 확인')` | 해당 패널만 주황 테두리로 강조하고 나머지는 흐리게 (`null`이면 해제) |
| `__sc.caption(html, {row, panel})` | 특정 줄 옆에 말풍선 자막 (줄 위치가 바뀌어도 따라감). 두 번째 인자가 없으면 화면 하단 자막 |
| 클래스 `sc-pop` | 요소를 살짝 확대 (`--pop` 값으로 배율 조절) |
| 클래스 `sc-mark` | 글씨를 커졌다 돌아오게 하고 형광펜으로 강조 |

### 4-4. 커서 동작 (`pointer()`)
- `moveTo(x, y, ms)`: 살짝 휘는 궤적과 가속/감속으로 자연스럽게 이동합니다.
- `moveToEl(locator)`, `clickEl(locator)`: 요소를 찾아가서 클릭합니다.
- `smoothScroll(스크롤영역, 대상)`: 목록이나 패널을 부드럽게 스크롤합니다.

### 4-5. 60fps 녹화 (`recorder()`)
1. Chrome DevTools의 `Page.startScreencast`로 화면이 바뀔 때마다 프레임(jpg)을 받습니다.
2. 각 프레임의 타임스탬프로 표시 시간을 계산해서 ffmpeg concat 목록을 만듭니다.
3. ffmpeg로 **60fps 고정, H.264(crf 16)** mp4로 인코딩합니다.
- 화면이 보이는 모드(headed)로 띄워야 움직일 때 60fps가 나옵니다 (headless는 약 30fps).
- `rec.mark('설명')`으로 남긴 시점은 `*.timeline.txt`에 기록됩니다. 나중에 음성을 넣을 때 기준으로 씁니다.

---

## 5. 장면 스크립트 작성 예시

```js
import { launch, inject, recorder, pointer, loadEnd, saveEnd, BASE } from './lib.mjs';

const { browser, ctx, page } = await launch();
await page.goto(BASE + '/search', { waitUntil: 'networkidle' });

const start = loadEnd('scene01_home_to_search', { x: 330, y: 880 }); // 이전 씬 커서 위치
await inject(page, { cursorAt: start, cursorVisible: true });
const ptr = pointer(page, start);

const rec = await recorder(ctx, page, 'scene02_search');
await rec.start();

rec.mark('① 모델 찾기 강조');
await page.evaluate(() => __sc.panel('모델 찾기'));
await ptr.clickEl(page.getByRole('button', { name: /갤럭시북3/ }));

await rec.stop();               // mp4 + timeline 저장
saveEnd('scene02_search', ptr.pos);
await browser.close();
```

---

## 6. 실행 명령

```powershell
cd C:\Users\etners\Desktop\biding_vedio\showcase
node scene01.mjs
node scene02.mjs
```

장면 이어 붙이기 (미리보기):

```powershell
cd out
"file 'scene01_home_to_search.mp4'`nfile 'scene02_search.mp4'" | Out-File -Encoding ascii join.txt
ffmpeg -y -f concat -safe 0 -i join.txt -c copy preview_01-02.mp4
```

결과 확인용 썸네일 시트 (1초마다 한 장):

```powershell
ffmpeg -y -i scene02_search.mp4 -vf "fps=1,scale=480:-1,tile=6x6" -frames:v 1 sheet.jpg
```

---

## 7. 수정 요청이 들어왔을 때 자주 바꾸는 곳

| 요청 | 수정 위치 |
|---|---|
| 타이밍 늘리기/줄이기 | 씬 파일의 `rec.at(초)`, `pause(ms)`, `ms:` 값 |
| 타이틀·자막 문구 | `titleSetup(...)`, `caption(...)`의 html |
| 커서 모양·크기 | `lib.mjs`의 `#sc-cursor` CSS와 SVG |
| 강조 색·세기 | `lib.mjs`의 `.sc-panel-on`, `.sc-pop`, `.sc-mark` CSS |
| 목록 순서 | `lib.mjs`의 `GALAXY_INDEX` |
| 사용자 이름 | `lib.mjs`의 `USER` |

---

## 8. 주의사항

- 녹화하는 동안 Chrome 창이 잠깐 뜹니다. **건드리지 마세요.**
- 녹화하기 전에 `localhost:3000`이 실행 중인지 확인하세요.
- Next.js 개발 배지(화면의 N 아이콘)는 녹화할 때만 자동으로 숨겨집니다.
- 음성은 마지막에 CapCut에서 `timeline.txt`의 시간에 맞춰 넣습니다.
