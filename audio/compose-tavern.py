"""Original tavern tune for Hoardling: D dorian jig in 6/8. Plucked lute (Karplus-Strong), recorder, drone, frame drum."""
import numpy as np
from scipy.signal import lfilter, butter, fftconvolve
SR = 44100
EIGHTH = 60 / 72 / 3            # dotted quarter = 72 bpm, three eighths per beat
BAR = EIGHTH * 6
rng = np.random.default_rng(7)
NOTE = {'C': -9, 'C#': -8, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}
def hz(n):  # 'D5'
    name, octv = n[:-1], int(n[-1])
    return 440 * 2 ** ((NOTE[name] + 12 * (octv - 4)) / 12)

def lute(f, dur, amp):
    N = max(2, int(round(SR / f - .5)))
    n = int(SR * (dur + 1.2))
    x = np.zeros(n); burst = rng.uniform(-1, 1, N)
    b, a = butter(1, min(.99, f * 6 / (SR / 2)))          # softer pluck for low notes
    x[:N] = lfilter(b, a, burst)
    g = .996
    den = np.zeros(N + 2); den[0] = 1; den[N] = -g / 2; den[N + 1] = -g / 2
    y = lfilter([1], den, x)
    env = np.ones(n); rel = int(SR * dur)
    env[rel:] = np.exp(-np.arange(n - rel) / (SR * .18))
    return y * env * amp

def recorder(f, dur, amp):
    n = int(SR * (dur + .12)); t = np.arange(n) / SR
    vib = 1 + .0045 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - .14) / .2, 0, 1)
    ph = 2 * np.pi * f * np.cumsum(vib) / SR
    y = np.sin(ph) + .22 * np.sin(2 * ph) + .09 * np.sin(3 * ph) + .03 * np.sin(4 * ph)
    breath = lfilter(*butter(2, [1800 / (SR / 2), 5000 / (SR / 2)], 'band'), rng.normal(0, 1, n)) * .06 * np.exp(-t / .07)
    a = np.clip(t / .035, 0, 1); r = np.clip((dur + .12 - t) / .1, 0, 1)
    return (y * .9 + breath) * a * r * amp

def drum(amp):
    n = int(SR * .45); t = np.arange(n) / SR
    f = 55 + 60 * np.exp(-t / .03)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .16)
    skin = lfilter(*butter(2, 900 / (SR / 2)), rng.normal(0, 1, n)) * np.exp(-t / .02) * .5
    return (body + skin) * amp

# melody: (note, eighths); None = rest
A = [[('D5',2),('E5',1),('F5',2),('G5',1)], [('A5',3),('F5',2),('D5',1)], [('E5',2),('C5',1),('G5',2),('E5',1)], [('C5',3),('E5',2),('G5',1)],
     [('A5',2),('B5',1),('C6',2),('A5',1)], [('G5',2),('E5',1),('C5',2),('E5',1)], [('F5',2),('E5',1),('D5',2),('E5',1)], [('D5',3),('A4',3)]]
B = [[('A5',2),('A5',1),('C6',2),('A5',1)], [('G5',2),('E5',1),('C5',3)], [('F5',2),('G5',1),('A5',2),('F5',1)], [('E5',3),('C5',3)],
     [('A5',2),('C6',1),('D6',2),('C6',1)], [('G5',2),('A5',1),('G5',2),('E5',1)], [('F5',2),('E5',1),('D5',2),('E5',1)], [('D5',6)]]
CH = {'Dm': ['D3','A3','D4','F4'], 'C': ['C3','G3','C4','E4'], 'F': ['F3','C4','F4','A4'], 'Am': ['A2','E3','A3','C4']}
chA = ['Dm','Dm','C','C','Dm','C','Dm','Dm']
chB = ['F','C','Dm','Am','F','C','Dm','Dm']
form = [('A', False), ('A', True), ('B', True), ('B', True)]   # first pass: lute, drone and drum only

bars = len(form) * 8
L = int(SR * BAR * bars)
mix = np.zeros(L + SR * 3)
def add(sig, at):
    i = int(at * SR); mix[i:i + len(sig)] += sig[:len(mix) - i]

bar_i = 0
for sec, melody in form:
    mel, chs = (A, chA) if sec == 'A' else (B, chB)
    for b in range(8):
        t0 = bar_i * BAR
        c = CH[chs[b]]
        for k, (idx, oct_up, v) in enumerate([(0, 0, .9), (2, 0, .45), (3, 0, .5), (1, 1, .7), (2, 0, .45), (3, 0, .5)]):
            note = c[idx]
            if oct_up: note = note[:-1] + str(int(note[-1]) + 1)
            add(lute(hz(note), EIGHTH * 1.6, 1.5 * v * (1 + rng.uniform(-.08, .08))), t0 + k * EIGHTH + rng.uniform(0, .008))
        for k, v in [(0, .55), (3, .32), (5, .15)]:
            add(drum(v), t0 + k * EIGHTH)
        if melody:
            pos = 0
            for note, ln in mel[b]:
                add(recorder(hz(note), ln * EIGHTH * .94, .2), t0 + pos * EIGHTH)
                pos += ln
        bar_i += 1

# drone: D2 + A2, gentle hurdy-gurdy hum, constant so the loop is seamless
t = np.arange(len(mix)) / SR
drone = sum(sum(np.sin(2 * np.pi * f * k * t) / k ** 1.4 for k in range(1, 16)) for f in (hz('D2'), hz('A2')))
drone *= .022 * (1 + .1 * np.sin(2 * np.pi * t / BAR))
mix = mix * .32 + drone

# wrap the tail onto the start so the loop has no seam, then a small room reverb
tail = mix[L:].copy(); mix = mix[:L]; mix[:len(tail)] += tail
ir_n = int(SR * 1.5); ir = rng.normal(0, 1, ir_n) * np.exp(-np.arange(ir_n) / (SR * .35)); ir /= np.sqrt((ir ** 2).sum())
# circular reverb: convolve the looped signal so the start already carries the end's reverb
loop3 = np.concatenate([mix, mix])
wet = fftconvolve(loop3, ir)[L:2 * L]
ir2 = np.roll(ir, 211); wet2 = fftconvolve(loop3, ir2)[L:2 * L]
left = mix + .28 * wet; right = mix + .28 * wet2
hp = butter(2, 75 / (SR / 2), 'high')
left = lfilter(*hp, left); right = lfilter(*hp, right)
st = np.stack([left, right], 1)
st /= np.abs(st).max() / .89
import wave
pcm = (st * 32767).astype('<i2')
with wave.open('/home/claude/music/tavern.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('seconds', L / SR)
