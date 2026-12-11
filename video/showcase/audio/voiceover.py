"""남성 아나운서 내레이션 만들기 (woori-chart-video 의 VIDEO_PROCESS.md 4장 방식 그대로)

- edge-tts 7.3.1, ko-KR-InJoonNeural, pitch -4Hz, 문장마다 rate 지정
- 앞뒤 무음 자르기(10ms RMS > .003, 앞 .05초/뒤 .12초 여유) → 구간보다 길면 atempo(최대 1.15배)
  → RMS .13 / 피크 .88 로 음량 맞춤 → 앞뒤 5ms 페이드
- 결과: audio/voice_injoon/<id>.wav (48kHz 모노) + manifest.json
- 시작 시각("at")은 장면 기준. "s4@강조: 삼성 행+0.0" = 4번 장면에서 그 이름으로 시작하는 기록(mark) 시각 기준. 순서: s1~s6 = PC 1~6번, s7 = 모바일, s8 = 마무리. 실제 배치는 mix.py 가 합니다.

실행 (Python 3.12, 인터넷 필요. 대본 문장이 Microsoft 음성 서비스로 전송됩니다):
  & 'C:\\Users\\sugwo\\AppData\\Local\\Python\\pythoncore-3.12-64\\python.exe' audio\\voiceover.py
"""
from pathlib import Path
import asyncio, io, json, subprocess, sys, wave, shutil

HERE = Path(__file__).resolve().parent
sys.path.insert(0, r'C:\Users\sugwo\Documents\ChatGPT\ai영상\woori-chart-video\.tools\python')
sys.path.insert(0, str(HERE.parent.parent / '.tools' / 'python'))  # biding_vedio/.tools/python (이 컴퓨터)
import edge_tts
import numpy as np

FFMPEG = shutil.which('ffmpeg') or r'C:\Users\sugwo\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe'
OUTPUT = HERE / 'voice_injoon'
RATE = 48000
VOICE = 'ko-KR-InJoonNeural'
PITCH = '-4Hz'

# id, 시작(장면 기준), 최대 길이(초), rate, 대본 (화면 표기는 대본.md, 여기는 읽는 발음대로)
LINES = [
    ('n01', 's1+0.6', 3.2, '+8%', '이트너스 중고 아이티 자산 시세 검색을 소개합니다.'),
    ('n02', 's1+3.9', 5.3, '+5%', '아이티 자산의 시세를, 클릭 한 번으로 검색해 보세요.'),
    ('n03', 's2+0.3', 3.2, '+8%', '중고 삼성 갤럭시북 쓰리, 시세를 찾아볼까요?'),
    ('n04', 's2@① 모델 찾기 강조+0.6', 2.6, '+5%', '모델을 고르고,'),
    ('n05', 's2@② 사양 확인 강조+0.3', 4.4, '+5%', '거래 장비의 세부 사양을 입력합니다.'),
    ('n06', 's2@자막: 제품을 확인하니+0.1', 4.6, '+5%', '제품을 확인하니, 윈도우 라이선스가 미인증 상태예요.'),
    ('n07', 's2@③ 세부 조건 강조+0.1', 4.4, '+8%', '제품을 확인하고, 제품 상태도 확인합니다.'),
    ('n08', 's3+0.3', 7.6, '+5%', '이트너스의 거래 내역부터, 웹사이트의 신제품, 중고 시세까지 함께 찾고,'),
    ('n09', 's3+8.3', 3.8, '+8%', '모은 시세를 분석해, 예상 매입가를 계산합니다.'),
    ('n10', 's4+0.45', 5.4, '+5%', '결과는 한 화면에. 예상 매입 단가부터 보여줍니다.'),
    ('n11', 's4@강조: 최근 거래 이력+0.0', 5.0, '+5%', '이트너스의 최근 거래 내역을 확인하고,'),
    ('n12', 's4@강조: 삼성 행+0.0', 6.5, '+5%', '출시가부터, 최근 거래가, 중고가를 확인합니다.'),
    ('n13', 's4@강조: 가격 비교+0.3', 4.4, '+5%', '흩어져 있던 가격을, 한눈에 비교합니다.'),
    ('n14', 's5+0.3', 4.4, '+5%', '버튼 한 번이면, 시세 보고서가 완성됩니다.'),
    ('n15', 's6+0.4', 5.0, '+8%', '저장한 작업은 언제든, 다시 열어볼 수 있습니다.'),
    ('m01', 's7+0.3', 3.6, '+8%', '현장에서는 모바일로, 사진 두 장이면 충분합니다.'),
    ('m02', 's7+4.0', 3.9, '+8%', '라벨을 촬영하고, 제품 스펙을 넣습니다.'),
    ('m03', 's7+8.0', 3.6, '+5%', '사진을 올리고 스캔을 누르면,'),
    ('m04', 's7+11.9', 3.4, '+5%', '모델과 사양을 자동으로 읽어냅니다.'),
    ('m05', 's7@인식 완료+0.75', 3.2, '+5%', '조건을 확인하고, 바로 조회하면,'),
    ('m06', 's7@가격 화면+0.2', 4.6, '+5%', '현장에서 바로, 예상 매입가를 확인할 수 있습니다.'),
    ('n16', 's8+0.9', 1.95, '+5%', '시세를 찾아 헤매던 시간,'),
    ('n17', 's8+2.9', 3.2, '-4%', '클릭 한 번에, 대시보드로.'),
]


def run(args, data=None):
    return subprocess.run([FFMPEG, '-v', 'error', *args], input=data, check=True, capture_output=True).stdout

def read_wav(b):
    with wave.open(io.BytesIO(b), 'rb') as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float64) / 32768

def wav_bytes(x):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes((np.clip(x, -.999, .999) * 32767).astype('<i2').tobytes())
    return buf.getvalue()


async def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    # 인자로 id 를 주면 그 문장만 다시 만듦 (예: voiceover.py n01 n03). 나머지는 manifest 의 기존 값 유지
    only = set(sys.argv[1:])
    old = {m['id']: m for m in json.loads((OUTPUT / 'manifest.json').read_text(encoding='utf-8'))} if only and (OUTPUT / 'manifest.json').exists() else {}
    meta = []
    for id_, at, maxlen, rate, text in LINES:
        if only and id_ not in only:
            meta.append({**old[id_], 'at': at, 'text': text, 'rate': rate, 'max': maxlen}); continue
        mp3 = OUTPUT / f'{id_}.mp3'
        await edge_tts.Communicate(text, VOICE, rate=rate, pitch=PITCH).save(str(mp3))
        x = read_wav(run(['-i', str(mp3), '-f', 'wav', '-acodec', 'pcm_s16le', '-ar', str(RATE), '-ac', '1', 'pipe:1']))
        win = 480
        energy = np.array([np.sqrt(np.mean(x[i:i + win] ** 2)) for i in range(0, len(x), win)])
        act = np.flatnonzero(energy > .003)
        x = x[max(0, act[0] * win - int(.05 * RATE)):min(len(x), (act[-1] + 1) * win + int(.12 * RATE))]
        raw = len(x) / RATE
        speed = max(1.0, raw / maxlen)
        if speed > 1.15:
            raise RuntimeError(f'{id_} 가 너무 깁니다 ({raw:.2f}s > {maxlen}s): 대본을 줄이세요')
        if speed > 1:
            x = read_wav(run(['-f', 'wav', '-i', 'pipe:0', '-af', f'atempo={speed:.5f}', '-f', 'wav', '-acodec', 'pcm_s16le', 'pipe:1'], wav_bytes(x)))
        loud = x[np.abs(x) > .012]
        x *= min(.13 / np.sqrt(np.mean(loud ** 2)), .88 / np.max(np.abs(x)))
        f = min(240, len(x) // 2); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        (OUTPUT / f'{id_}.wav').write_bytes(wav_bytes(x))
        m = dict(id=id_, at=at, text=text, rate=rate, max=maxlen, duration=round(len(x) / RATE, 3), speed=round(speed, 3))
        meta.append(m); print(json.dumps(m, ensure_ascii=False), flush=True)
    (OUTPUT / 'manifest.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding='utf-8')

asyncio.run(main())
