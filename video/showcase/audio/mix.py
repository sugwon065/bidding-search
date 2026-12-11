"""음성 + 효과음을 영상 길이에 맞춰 섞습니다.

순서: PC 1~6번 → 모바일 → 마무리(7번). 6번 → 모바일은 0.6초 크로스페이드 (합칠 때 ffmpeg xfade 와 같은 값)
입력
  audio/voice_injoon/manifest.json, <id>.wav   voiceover.py 로 만든 남성 아나운서 음성 (at = 장면 기준 시작)
  out/<장면>.sfx.json                           녹화할 때 기록된 연출 시각 (클릭·자막·강조 ...)
출력
  audio/narration.wav, audio/sfx.wav, audio/mix.wav (48kHz 스테레오), audio/cues.txt
효과음은 전부 여기서 합성합니다 (외부 음원 없음). 말하는 동안 효과음은 DUCK 배로 낮춥니다.
실행: python audio/mix.py
"""
import json, wave, os, sys
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'out')
# (장면 이름, 앞 장면과 겹치는 초)
SCENES = [('scene01_home_to_search', 0), ('scene02_search', 0), ('scene03_lookup', 0), ('scene04_dashboard', 0),
          ('scene05_report', 0), ('scene06_history', 0), ('mobile01_photo_to_price', 0.6), ('scene07_ending', 0)]
XFADE_SFX = 'whoosh'   # 크로스페이드 자리에 넣는 소리
TAIL = 0.3
DUCK = 0.45
VOICE_GAIN = 1.0
SFX_GAIN = 0.32
rng = np.random.default_rng(7)


# ── 효과음 합성 ─────────────────────────────────────
def t_(sec): return np.arange(int(sec * SR)) / SR

def env(n, a, d):
    """a: attack 초, d: 지수 감쇠 시간상수"""
    t = np.arange(n) / SR
    e = np.exp(-t / d)
    na = max(1, int(a * SR)); e[:na] *= np.linspace(0, 1, na)
    return e

def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y

def bandsweep(x, f0, f1):
    """간단한 상태변수 필터로 중심주파수를 f0→f1 로 훑음 (바람 소리)"""
    n = len(x); f = np.geomspace(f0, f1, n); q = 1.6
    low = band = 0.0; y = np.empty(n)
    for i in range(n):
        F = 2 * np.sin(np.pi * f[i] / SR)
        high = x[i] - low - band / q
        band += F * high; low += F * band
        y[i] = band
    return y

def norm(x, peak=1.0):
    m = np.max(np.abs(x)) or 1; return x / m * peak

def click():
    n = int(.05 * SR); t = np.arange(n) / SR
    tick = np.sin(2 * np.pi * 2300 * t) * env(n, .0005, .006)
    body = np.sin(2 * np.pi * 900 * t) * env(n, .0008, .012) * .6
    nz = lowpass(rng.standard_normal(n), 5000) * env(n, .0003, .004) * .5
    return norm(tick + body + nz, .9)

def pop(f0=820, f1=430, dur=.12):
    n = int(dur * SR); t = np.arange(n) / SR
    f = np.geomspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    return norm(np.sin(ph) * env(n, .002, dur / 3.5), .8)

def bell(freqs, dur=1.2, d=.35, a=.004):
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for k, (f, g) in enumerate(freqs):
        x += g * (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-t / (d / 3)))
    return x * env(n, a, d)

def ping(): return norm(bell([(1046.5, 1), (1568, .35)], .8, .22), .7)
def tick_ping(): return norm(bell([(1318.5, 1), (1975.5, .25)], .6, .14), .6)
def bubble(f): return norm(pop(f, f * 1.6, .09), .7)

def whoosh(dur=.7, f0=300, f1=2600, peak=.8):
    n = int(dur * SR); x = rng.standard_normal(n)
    y = bandsweep(x, f0, f1)
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.6
    return norm(y * e, peak)

def success():
    a = bell([(1046.5, 1)], .9, .28); b = bell([(1568, 1)], 1.1, .35)
    x = np.zeros(int(1.4 * SR)); x[:len(a)] += a; s = int(.11 * SR); x[s:s + len(b)] += b
    return norm(x, .7)

def highlight():
    n = int(.6 * SR); t = np.arange(n) / SR
    f = np.geomspace(900, 2400, n); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.sin(np.pi * t / t[-1]) ** 2 * .6
    x += whoosh(.6, 2000, 6000, .3)
    return norm(x, .5)

def logo():
    dur = 3.6; n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for f, g in [(261.6, 1), (329.6, .8), (392, .7), (587.3, .5), (784, .35), (1174.7, .2)]:
        x += g * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * (1 + .003 * np.sin(2 * np.pi * 5 * t))
    e = np.minimum(1, t / .25) * np.exp(-np.maximum(0, t - .25) / 1.3)
    x = x * e
    x += np.concatenate([bell([(2093, 1), (3136, .5)], 1.2, .5), np.zeros(n - int(1.2 * SR))]) * .35
    return norm(x, .75)

def sparkle():
    x = np.zeros(int(1.4 * SR))
    for i, f in enumerate([2637, 3136, 3951, 3520, 4186]):
        b = bell([(f, 1)], .5, .09, .001) * (.9 - i * .12); s = int(i * .07 * SR); x[s:s + len(b)] += b
    return norm(x, .45)

def soft_in(): return whoosh(.45, 600, 3200, .45)

SOUNDS = {
    'click': (click(), .9), 'pop': (pop(), .55), 'ping': (ping(), .55), 'tick': (tick_ping(), .5),
    'whoosh': (whoosh(.8, 250, 2400), .55), 'swish': (whoosh(1.2, 200, 3000), .6), 'soft': (soft_in(), .5),
    'text': (soft_in(), .4), 'success': (success(), .6), 'highlight': (highlight(), .55),
    'logo': (logo(), .8), 'sparkle': (sparkle(), .5),
}
for i, f in enumerate([660, 740, 830, 990]): SOUNDS[f'bubble{i}'] = (bubble(f), .5)


# ── 장면 이벤트 → 효과음 목록 ─────────────────────────
def load(name): return json.load(open(os.path.join(OUT, name + '.sfx.json'), encoding='utf-8'))

offsets, t = {}, 0.0
for i, (s, ov) in enumerate(SCENES, 1):
    t -= ov; offsets[i] = t; t += load(s)['total']
TOTAL = t

PRIO = {'click': 5, 'title': 4, 'caption': 3, 'swap': 2, 'row': 3, 'panel': 3, 'focus': 3}
cues = []
for i, (s, ov) in enumerate(SCENES, 1):
    evs = load(s)['events']; base = offsets[i]; used = []
    if ov: cues.append((base - .15, XFADE_SFX))
    for e in sorted(evs, key=lambda e: -PRIO.get(e['k'], 1)):
        k, info, at = e['k'], e.get('info') or '', e['t']
        snd = None
        if k == 'click': snd = 'click'
        elif k == 'title': snd = 'soft'
        elif k in ('panel', 'focus'): snd = 'ping'
        elif k == 'row': snd = 'tick'
        elif k in ('caption', 'swap'): snd = 'pop'
        elif k == 'icons':
            for j in range(4): cues.append((base + at + .3 + j * .35, f'bubble{j}'))
            continue
        elif k == 'mark':
            if info.startswith('sfx:'): snd = info[4:]
            elif 'STEP' in info: snd = 'ping'
            elif '결과 화면 등장' in info or '보고서(PDF) 화면' in info: snd = 'success'
            elif info.startswith('설명'): snd = 'pop'
            elif '사진 업로드' in info: snd = 'soft'
            elif '인식 완료' in info: snd = 'ping'
            elif info == '가격 화면': snd = 'success'
        if not snd: continue
        # 같은 순간(0.12초 안)에 이미 소리가 있으면 우선순위 높은 것만
        if k != 'mark' and any(abs(at - u) < .12 for u in used): continue
        used.append(at); cues.append((base + at, snd))
cues.sort()


# ── 섞기 ─────────────────────────────────────────
def read_wav(p):
    with wave.open(p) as w:
        assert w.getframerate() == SR and w.getsampwidth() == 2
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
        if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
    return x

def write_wav(p, x):
    x = np.clip(x, -1, 1); st = np.stack([x, x], 1) if x.ndim == 1 else x
    with wave.open(p, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())

N = int((TOTAL + TAIL) * SR)
voice = np.zeros(N); sfx = np.zeros(N)

def place(buf, x, at, g):
    s = int(at * SR); e = min(len(buf), s + len(x)); buf[s:e] += x[:e - s] * g

lines = json.load(open(os.path.join(HERE, 'voice_injoon', 'manifest.json'), encoding='utf-8'))
windows = []
report = []
for l in lines:
    at = l['at']
    if isinstance(at, str):  # "s7+0.9" 또는 "s4@<기록 이름 앞부분>+0.3"
        head, dt = at[1:].rsplit('+', 1)
        if '@' in head:
            sc, lab = head.split('@', 1); sc = int(sc)
            ev = [e for e in load(SCENES[sc - 1][0])['events'] if e['k'] == 'mark' and e['info'].startswith(lab)]
            assert ev, f"{l['id']}: {SCENES[sc - 1][0]} 에 '{lab}' 기록이 없음"
            at = offsets[sc] + ev[0]['t'] + float(dt)
        else:
            at = offsets[int(head)] + float(dt)
    x = read_wav(os.path.join(HERE, 'voice_injoon', l['id'] + '.wav'))  # 음량은 voiceover.py 에서 맞춤
    windows.append((at, at + len(x) / SR))
    place(voice, x, at, VOICE_GAIN)
    report.append(f"{at:7.2f}s ~ {at + len(x) / SR:7.2f}s  {l['id']}  {l['text']}")

for (a1, b1), (a2, b2) in zip(sorted(windows), sorted(windows)[1:]):
    if a2 < b1 + .15: print(f'!! 음성 겹침: {a2:.2f}s 시작이 앞 문장 끝 {b1:.2f}s 와 붙음')

for at, name in cues:
    x, g = SOUNDS[name]; place(sfx, x, at, g * SFX_GAIN)

# 덕킹: 말 시작 .25초 전부터 낮추고, 끝난 뒤 .1~.45초에 원래대로 (VIDEO_PROCESS.md 4-7)
tt = np.arange(N) / SR; duck = np.ones(N)
for a, b in windows:
    duck = np.minimum(duck, np.interp(tt, [a - .25, a, b + .1, b + .45], [1, DUCK, DUCK, 1], left=1, right=1))
sfx *= duck

# 스테레오: 효과음은 살짝 넓게
sfx_st = np.stack([sfx, np.roll(sfx, int(.004 * SR))], 1)
mix = np.stack([voice, voice], 1) + sfx_st
peak = np.max(np.abs(mix)); mix = mix / peak * .89 if peak > .89 else mix
SUF = ''
write_wav(os.path.join(HERE, f'narration{SUF}.wav'), voice / (np.max(np.abs(voice)) or 1) * .89)
write_wav(os.path.join(HERE, f'sfx{SUF}.wav'), sfx_st / (np.max(np.abs(sfx_st)) or 1) * .89)
write_wav(os.path.join(HERE, f'mix{SUF}.wav'), mix)

with open(os.path.join(HERE, f'cues{SUF}.txt'), 'w', encoding='utf-8') as f:
    f.write('# 장면 시작\n' + '\n'.join(f'{offsets[i]:7.2f}s  {s}' for i, (s, _) in enumerate(SCENES, 1)) + f'\n{TOTAL:7.2f}s  끝\n')
    f.write('\n# 음성\n' + '\n'.join(report) + '\n\n# 효과음\n' + '\n'.join(f'{a:7.2f}s  {n}' for a, n in cues) + '\n')
print(f'total {TOTAL:.2f}s, voice {len(lines)}, sfx {len(cues)}')
print('\n'.join(report))
