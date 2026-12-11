# 이트너스 중고 IT자산 시세 검색 — 서비스 소개 영상 작업 (인수인계)

이 파일은 다른 컴퓨터에서 Claude로 작업을 이어가기 위한 메모입니다. Claude Code는 이 폴더를 열면 이 파일을 자동으로 읽습니다.
마지막 작업: 2026-12-11 (회사 컴퓨터). 최신 결과는 `showcase/out/preview_final_v9.mp4` (2:13.3).
깃허브: https://github.com/sugwon065/bidding-search 의 `video/` 폴더에 이 작업 폴더 사본이 있습니다 (녹화 프레임·node_modules·.tools·예전 영상 v5~v8 제외). 내려받아 쓸 때는 `video` 폴더를 `Desktop\biding_vedio` 로 복사해서 작업합니다 (스크립트가 `..\bidding_search\web` 이 아니라 localhost:3000 앱을 찍으므로 위치는 상관없지만, 이 메모의 경로는 biding_vedio 기준).
같은 영상이 발표 PPT `조수권_IT자산 시세 검색 대시보드.pptx` **9번 슬라이드**에 들어 있습니다 (이어하기 압축 맨 위에 같이 있음).

## 12-11 회사에서 한 일 (v6 → v9)

- v6: 팝업 제목이 뜨자마자 바뀐 제목으로(A1), 다나와·엑셀 **원본 로고** 사용(A5), 2번 모델 찾기 빠르게, 모바일 사진 설명 상자 너비·세로 가운데 통일, 마무리 문구 마침표 삭제.
- v7: 4번 두 팝업의 큰 제목(최근 이트너스 거래 내역 / 제품 출시가 …)이 위 작은 글씨에 붙던 것 → 작은 글씨 아래 14px 띄움 (`scene04.mjs` swap2).
- v8: 마무리 "클릭 한 번에 대시보드로" 아래를 **etners bidding 로고**(`ending/etners-bidding.png`, 원본: 압축 안 `BI_Bidding_all`)로 교체.
- v9: 문구·자막·음성 수정
  - 1번 제목 "이트너스 **중고** IT자산 시세 검색 대시보드", 대사 n01 "이트너스 중고 아이티 자산 시세 검색을 소개합니다."
  - 2번 제목·대사 "**중고** 삼성 갤럭시북3 시세를 찾아볼까요?" (제목 0.5초 더 보여줌)
  - OS 자막·대사 n06 "제품을 확인하니 윈도우 라이선스가 미인증 상태예요"
  - ③ 세부 조건 대사 n07 "제품을 확인하고, 제품 상태도 확인합니다." (자막 없음 — 사용자에게 자막도 원하는지 확인 안 함)
- PPT 9번 슬라이드 영상 교체 방법: pptx(zip) 안 `ppt/media/media1.mp4`를 새 mp4로 바꾸고, `ppt/slides/slide9.xml`의 `dur="..."`(ms)를 새 길이로. 미리보기 그림은 `ppt/media/image17.png`. **PowerPoint에 열려 있으면 쓰기 실패** → 사용자에게 닫아 달라고 하기.

## 사용자 / 작업 방식

- 사용자는 한국어로 대화합니다. 답변도 한국어로, 쉬운 말로 합니다.
- 장면(씬)마다 녹화 → 확인 → 수정 요청 → 다시 녹화하는 식으로 진행합니다.
- **앱 소스(`bidding_search/web`)는 절대 수정하지 않습니다.** 연출은 모두 녹화할 때만 페이지에 주입합니다.
- 타임라인 파일(preview_all_timeline.md)은 만들거나 고치지 않습니다 (사용자 요청).
- 결과 mp4가 플레이어에 열려 있으면 덮어쓰기가 안 됩니다 → 새 버전 번호(`_v10` ...)로 저장합니다.
- 다음에 할 일 후보: **`수정할_부분_v5.md`** (Claude가 v5를 보고 정리한 목록, 아직 안 고침. 사용자에게 고를 항목을 물어보세요).

## 다나와·엑셀 이미지 (회사 컴퓨터에는 원본 있음, v6부터 원본으로 녹화됨)

이 압축의 `bidding_search`에는 회사 컴퓨터의 원본 두 파일이 들어 있습니다. 집 컴퓨터에 원래 있으면 그대로 두면 됩니다. 아래는 예전 설명입니다.
- `bidding_search/web/public/brand/sites/danawa.jpg` (다나와 로고: 웹 시세 표, 조회 중 화면, 가격 비교 아이콘)
- `bidding_search/web/public/brand/sites/excel.jpg` (엑셀 아이콘: 가격 비교 막대 위 아이콘)

그동안은 `showcase/assets/danawa.svg`, `excel.svg`(Claude가 비슷하게 그린 대체 이미지)를 `lib.mjs`가 녹화할 때만 대신 보냈습니다.
**새 컴퓨터에는 원본이 있으니 원본을 연결하세요.**

1. 원본 두 파일을 이 경로에 둡니다: `bidding_search/web/public/brand/sites/danawa.jpg`, `excel.jpg`
   - 새 컴퓨터에 원래 있던 `bidding_search` 폴더를 쓴다면 이미 들어 있습니다. 이 압축의 `bidding_search`로 덮어쓰지 마세요(덮어써도 이 두 파일은 지워지지 않지만, 원래 폴더 쪽이 원본입니다).
2. 앱을 켜고 원본이 나오는지 확인합니다 (둘 다 `200`이 나와야 함):
   ```powershell
   curl.exe -s -o NUL -w "%{http_code}\n" http://localhost:3000/brand/sites/danawa.jpg
   curl.exe -s -o NUL -w "%{http_code}\n" http://localhost:3000/brand/sites/excel.jpg
   ```
3. 코드는 고칠 필요 없습니다. `lib.mjs`의 `ctx.route(...)`가 앱에 파일이 있으면 원본을 그대로 쓰고, 없을 때만 SVG로 대신합니다.
4. 원본 없이 녹화하면 3·4·5번에 대체 SVG가 나옵니다. 그 경우 원본을 넣고 3·4·5번을 다시 녹화합니다.

## 폴더 구성

```
Desktop/
├─ bidding_search/web/            ← 영상에 찍히는 Next.js 앱 (localhost:3000). 수정 금지
└─ biding_vedio/
   ├─ CLAUDE.md                   ← 이 파일
   ├─ 수정할_부분_v5.md            ← v5 검토 결과 (다음 작업 후보)
   ├─ 대본.md                      ← 처음 쓴 대본 (지금 실제 대사는 audio/voiceover.py 의 LINES)
   ├─ 참고_서비스소개영상.mp4        ← 형식 참고 영상 (40초~ 장면 형식, 1:10~ 마무리 형식)
   └─ showcase/
      ├─ lib.mjs                  ← 공용: 브라우저, 녹화(구간 빨리감기 rec.speed), 커서, 자막, 배경, 효과음 시점 기록, 로고 대체
      ├─ dash.mjs                 ← 대시보드 강조(focus/pulse)·행 강조·가격 비교 아이콘
      ├─ scene01~06.mjs           ← PC 장면 녹화
      ├─ mobile01.mjs             ← 모바일 장면 녹화 (파스텔 배경)
      ├─ scene07.mjs + ending/    ← 마무리 장면 (녹화 전용 HTML 페이지, 로고(etners, 이트너스, etners bidding)·폰트 복사본)
      ├─ assets/                  ← danawa.svg, excel.svg (원본 없을 때만 쓰는 대체 이미지)
      ├─ audio/
      │  ├─ voiceover.py          ← 남성 아나운서 음성 생성 (대사 LINES 가 여기 있음)
      │  ├─ voice_injoon/         ← 생성된 문장별 wav + manifest.json
      │  ├─ mix.py                ← 효과음 합성 + 음성 배치 + 덕킹 → mix.wav, cues.txt
      │  └─ tts.ps1, narration*.json  ← 예전 Windows Heami 음성용 (안 씀)
      └─ out/                     ← 장면 mp4, .sfx.json(효과음 시점), .end.json(커서), .timeline.txt, jobs.json, 결과물
```

## 새 컴퓨터 준비

1. **Node.js**(v18+), **Google Chrome**, **ffmpeg**(PATH 등록: `winget install --id Gyan.FFmpeg -e` 후 터미널 새로 열기), **Python**(numpy).
   - Chrome 경로는 `lib.mjs`의 `executablePath`(`C:/Program Files/Google/Chrome/Application/chrome.exe`)에 고정. 다르면 고칩니다.
2. 앱: `bidding_search/web`에서 `npm install` → `npm run dev` (3000번 포트)
3. 녹화 도구: `biding_vedio/showcase`에서 `npm install`
4. **개발 서버는 페이지를 처음 열 때 컴파일이 느려서 장면이 길어집니다.** 녹화 전에 `/`, `/search`, `/dashboard`, `/report`, `/history`, `/m`을 브라우저로 한 번씩 열어 두거나, 같은 장면을 두 번 녹화하세요.
5. 음성(edge-tts): `audio/voiceover.py`는 두 곳에서 edge-tts를 찾습니다 (sys.path).
   - 집: `C:\Users\sugwo\Documents\ChatGPT\ai영상\woori-chart-video\.tools\python`
   - 그 외: `biding_vedio\.tools\python` — 없으면 `biding_vedio` 폴더에서 `py -3.12 -m pip install edge-tts==7.3.1 numpy --target .tools\python` (압축에는 안 넣음).
   - 실행은 Python 3.12. **바뀐 문장만** 다시 만들려면 id 를 붙입니다: `voiceover.py n01 n03` (나머지는 manifest 값 유지).
   - 인터넷 필요. 대사 문장이 Microsoft 음성 서비스로 전송됩니다.
   - 대사만 그대로면 다시 만들 필요 없음: `audio/voice_injoon/`에 wav가 있습니다.

## 영상 구성 (v9, 2:13.3)

순서: **PC 1~6번 → (0.6초 크로스페이드) → 모바일 → 마무리(7번)**

| 장면 | 파일 | 길이 | 내용 |
|---|---|---|---|
| 1 | scene01_home_to_search | 9.4초 | 홈 타이틀(이트너스 중고 IT자산 시세 검색 대시보드) → [검색 시작] |
| 2 | scene02_search | 23.9초 | 타이틀(중고 삼성 갤럭시북3 …) → ① 모델 → ② 사양(RAM 32GB, OS 미인증, i5 옵션은 안 누름) → ③ 3등급·어댑터·박스(빠르게) → 시세 조회 |
| 3 | scene03_lookup | 14.2초 | 조회 중 STEP 1·2 자막 |
| 4 | scene04_dashboard | 32.3초 | 예상 매입 단가(박스 커졌다 돌아옴, 나머지 흐리게) → 회사 시세 → 최근 이트너스 거래 내역 팝업(제목 2배) → 웹 시세 팝업(제품 출시가 / 최근 거래가 / 중고 사이트 시세 검색, 중고 행 전체 강조 후 스크롤) → 가격 비교 아이콘 |
| 5 | scene05_report | 10.0초 | [보고서] → 만드는 중(3배 빠르게) → PDF |
| 6 | scene06_history | 7.4초 | 로고 → 홈 → 이전 작업 → 대시보드 (빠르게) |
| 모바일 | mobile01_photo_to_price | 25.7초 | 갤러리 → 사진 2장 설명 → 사진 넣기 → 스캔 → 조건 → 시세 조회(전환 3배 빠르게) → 520,000원 |
| 7 | scene07_ending | 11초 | 모바일 끝 화면 흐려짐 → "시세를 찾아 헤매던 시간, / [클릭 한 번]에 대시보드로" → etners bidding 로고 → 리본 → etners + 이트너스 로고 |

공통 연출: 파스텔 배경(PC `.stage-outer`, 모바일 `html,body`), 화면 문구 "과거 비딩 거래" → "이트너스 거래"(lib.mjs RENAME), 팝업 제목 밑 회색 사양 글씨 숨김(dash.mjs).

## 대사 (남성 아나운서, `audio/voiceover.py` 의 LINES)

- edge-tts 7.3.1, `ko-KR-InJoonNeural`, pitch -4Hz, 문장별 rate, 구간보다 길면 최대 1.15배까지만 빠르게(넘으면 오류 → 대사 줄이기), RMS .13 / 피크 .88.
- 읽는 발음대로 적습니다: 아이티 자산, 갤럭시북 쓰리, 육 개월.
- 시작 시각: `"s1+0.6"` = 1번 장면 시작 후 0.6초. `"s4@강조: 삼성 행+0.0"` = 4번 장면에서 그 이름으로 시작하는 기록(rec.mark) 시각 기준.
  장면 번호는 합본 순서: s1~s6 = PC, **s7 = 모바일, s8 = 마무리**.
- 대사 23문장 전체와 실제 시각은 `audio/cues.txt`(mix.py가 만듦)에 있습니다.

## 효과음

- 녹화할 때 `lib.mjs`/`dash.mjs`가 클릭·자막·강조·패널 시각을 `out/<장면>.sfx.json`에 남깁니다 (`window.__scLog`).
- `audio/mix.py`가 효과음을 numpy로 직접 합성(외부 음원 없음)해서 그 시각에 놓고, 말하는 동안 효과음을 .45배로 낮춥니다(덕킹).
- BGM은 없습니다.

## 녹화 순서 주의

- 장면 끝 커서 위치를 `out/<이름>.end.json`에 저장하고 다음 장면이 이어받습니다 → 여러 장면을 다시 찍을 때는 **순서대로**: scene01 → … → scene06 → mobile01 → scene07.
- 5번이 `out/jobs.json`(보고서 기록)을 만들고 6번이 씁니다. 6번은 이전 작업 목록용 더미 보고서 8건을 넣습니다.
- 7번은 바로 앞 영상(기본: 모바일)의 마지막 프레임을 배경으로 씁니다 → 모바일을 다시 찍으면 7번도 다시 찍습니다.
- `rec.speed(a, b, k)`: 녹화 후 a~b초 구간만 k배 빠르게 (5번 보고서 만드는 중, 모바일 조회 전환에 사용). 기록된 시각도 같이 당겨집니다.

## 전체 다시 만들기 (showcase 폴더에서, PowerShell)

```powershell
node scene01.mjs; node scene02.mjs; node scene03.mjs; node scene04.mjs; node scene05.mjs; node scene06.mjs; node mobile01.mjs; node scene07.mjs
```
대사를 바꿨을 때만:
```powershell
& 'C:\Users\sugwo\AppData\Local\Python\pythoncore-3.12-64\python.exe' audio\voiceover.py   # 집
py -3.12 audio\voiceover.py n01 n03                                                       # 회사, 바뀐 문장만
```
믹스:
```powershell
python audio\mix.py      # numpy 있는 파이썬 (회사: py -3.13)
```
합치기 (`out` 폴더에서). OFF = PC 길이 − 0.6 (아래 첫 두 줄이 계산):
```powershell
ffmpeg -y -f concat -safe 0 -i join_pc.txt -c copy preview_pc.mp4
$OFF = [math]::Round([double](ffprobe -v error -show_entries format=duration -of csv=p=0 preview_pc.mp4) - 0.6, 3)
ffmpeg -y -i preview_pc.mp4 -i mobile01_photo_to_price.mp4 -i scene07_ending.mp4 -i ..\audio\mix.wav -filter_complex "[0:v]fps=60,settb=AVTB,scale=in_range=pc:out_range=tv,format=yuv420p[a];[1:v]fps=60,settb=AVTB,scale=in_range=pc:out_range=tv,format=yuv420p[b];[2:v]fps=60,settb=AVTB,scale=in_range=pc:out_range=tv,format=yuv420p[c];[a][b]xfade=transition=fade:duration=0.6:offset=$OFF[ab];[ab][c]concat=n=2:v=1:a=0,format=yuv420p[v]" -map "[v]" -map 3:a -c:v libx264 -preset slow -crf 17 -profile:v high -level 4.2 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart preview_final_v10.mp4
```
- **`scale=...out_range=tv,format=yuv420p`와 `-pix_fmt yuv420p -profile:v high`를 빼면** xfade가 4:4:4로 뽑혀서 일반 플레이어에서 "지원되지 않는 인코딩"이 납니다.

## 남은 일 / 확인 안 된 것

- `수정할_부분_v5.md`의 남은 항목 (A1·A5는 끝남, 나머지는 사용자가 아직 고르지 않음).
- n07 "제품을 확인하고, 제품 상태도 확인합니다."에 화면 자막도 넣을지 사용자 확인 안 함.
- 영상을 다시 만들면 PPT 9번 슬라이드 영상도 바꿔 넣기.
- BGM 없음. 목표 길이 1:30 대비 지금 2:13.
- 보고서 PDF는 미리 만든 데모(1등급·구성품 전부)라 영상 조건(3등급·OS 미인증)과 다름.
- Claude는 소리를 직접 들을 수 없어서, 음성·효과음은 파형과 시각으로만 확인했습니다.
