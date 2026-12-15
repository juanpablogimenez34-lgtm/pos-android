#!/usr/bin/env python3
"""Banda de efectos y música ORIGINAL de «Dentro de la ballena azul · PREMIUM» (dura lo mismo que roque.mp3).
Síntesis propia sin muestras de terceros; reutiliza score.py sin modificarlo. La voz de Roque NO se toca:
esta pista es independiente y el reproductor la mezcla en paralelo. Agacha (ducking) la música y el ambiente
bajo la voz usando los tiempos de palabra MEDIDOS (src/episodes/ballena-azul-premium/data/words.json).
Los latidos siguen el mismo calendario que el corazón animado (heartPeriod/heartPhase en scenes/Film.tsx).
Salida: public/audio/ballena-premium/fx.m4a (+ fx-stems/ por pista para revisión).
"""
import json
import os

import numpy as np

import score as S

S.OUT = os.path.join(S.ROOT, 'public/audio/ballena-premium')
os.makedirs(S.OUT, exist_ok=True)
SR = S.SR
WORDS = json.load(open(os.path.join(S.ROOT, 'src/episodes/ballena-azul-premium/data/words.json')))
D = float(WORDS['duration'])
N = int(SR * D)
rng = np.random.default_rng(20261215)
S.rng = rng
tt = np.arange(N) / SR
CUTS = [6.2, 11.3, 15.5, 26.44, 32.5, 42.8, 53.0]


def smoothstep(a, b, v):
    x = np.clip((v - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def heart_period(t):
    return 1.35 if t < 19.6 else 1.35 + (4.0 - 1.35) * float(smoothstep(19.6, 25.5, t))


def heart_events(t_end):
    """Momentos en que la fase acumulada cruza n+0,045 (sístole) y n+0,165 (segundo tono), igual que Film.tsx."""
    out = []
    acc = 0.0
    dt = 0.01
    prev = 0.0
    t = 0.0
    while t < t_end:
        acc += dt / heart_period(t)
        for off, kind in ((0.045, 'lub'), (0.165, 'dub')):
            k = np.floor(prev - off) + 1 + off
            if prev < k <= acc:
                out.append((t + dt, kind))
        prev = acc
        t += dt
    return out


def add(x, sig, t0, g=1.0, p=0.0):
    st = S.pan(sig, p) if sig.ndim == 1 else sig
    S.place(x[:, 0], st[:, 0], t0, g)
    S.place(x[:, 1], st[:, 1], t0, g)


def speech_mask():
    m = np.zeros(N)
    iv = []
    for w in WORDS['words']:
        a, b = w['start'] - 0.06, w['end'] + 0.12
        if iv and a - iv[-1][1] < 0.35:
            iv[-1][1] = b
        else:
            iv.append([a, b])
    for a, b in iv:
        m[max(0, int(a * SR)):min(N, int(b * SR))] = 1
    k = int(0.09 * SR)  # suavizado ≈ 90 ms
    ker = np.hanning(k)
    ker /= ker.sum()
    return np.convolve(m, ker, mode='same')


def make_heart():
    x = np.zeros((N, 2))
    for t0, kind in heart_events(26.44):
        g = 1.0 if t0 < 6.2 else 0.45 if t0 < 15.5 else 0.8
        f, dur, gg = (52, 0.32, 1.0) if kind == 'lub' else (66, 0.22, 0.62)
        n = int(dur * SR)
        ts = np.arange(n) / SR
        body = np.sin(2 * np.pi * f * ts * (1 - 0.25 * ts / dur)) * np.exp(-ts * 11)
        click = S.lp(rng.standard_normal(n), 300) * np.exp(-ts * 45) * 0.5
        add(x, (body + click) * gg * g, t0 - 0.012)
    return S.reverb(S.lp(x, 900), 1.4, 0.18, seed=7)


def make_ambience():
    white = rng.standard_normal((N, 2))
    brown = S.lp(S.hp(np.cumsum(white, axis=0), 20), 420, 3)
    brown /= np.abs(brown).max()
    dark = smoothstep(19.6, 25.5, tt) * (1 - smoothstep(26.2, 26.7, tt))
    x = brown * (0.7 + 0.25 * np.sin(2 * np.pi * 0.06 * tt))[:, None]
    deep = S.lp(brown, 140, 2) * 1.6
    x = x * (1 - dark[:, None] * 0.6) + deep * dark[:, None]
    hiss = S.lp(S.hp(rng.standard_normal((N, 2)), 1600), 5000) * 0.035
    x += hiss * (1 - dark[:, None] * 0.7)
    # mundo microscópico (E5): zumbido líquido tonal y tenue
    micro = (smoothstep(26.44, 27.2, tt) * (1 - smoothstep(32.2, 32.8, tt)))
    hum = sum(np.sin(2 * np.pi * f * tt + rng.random() * 6) for f in (220, 331, 440.5, 662)) / 4
    hum *= 0.5 + 0.5 * np.sin(2 * np.pi * 0.7 * tt)
    x += S.pan(hum * micro * 0.12, 0)
    # burbujas dispersas
    t0 = 0.4
    while t0 < D - 0.5:
        add(x, S.bubble(rng.uniform(380, 1300), rng.uniform(0.03, 0.09)) * rng.uniform(0.04, 0.12), t0, 1, rng.uniform(-0.8, 0.8))
        t0 += rng.exponential(0.8)
    return S.reverb(x, 2.4, 0.3, seed=5)


def bubble_burst(x, a, b, rate, g, rise=False):
    t0 = a
    while t0 < b:
        f0 = rng.uniform(450, 1500) * (1 + (0.6 * (t0 - a) / (b - a) if rise else 0))
        add(x, S.bubble(f0, rng.uniform(0.03, 0.08)) * rng.uniform(0.5, 1) * g, t0, 1, rng.uniform(-0.9, 0.9))
        t0 += rng.exponential(1 / rate)


def make_fx():
    x = np.zeros((N, 2))
    # transiciones: barridos de agua en cada corte; destello cristalino en macro→micro y micro→macro
    for c in CUTS:
        add(x, S.whoosh(0.9, 300, 1800, 0.5), c - 0.55, 1, rng.uniform(-0.4, 0.4))
    for c in (26.44, 32.5):
        n = int(1.2 * SR)
        ts = np.arange(n) / SR
        chime = sum(np.sin(2 * np.pi * f * ts) for f in (1318.5, 1975.5, 2637)) / 3 * np.exp(-ts * 3)
        add(x, chime * 0.18, c - 0.1, 1, 0.2)
    # revelación: subgrave del tamaño (E2)
    add(x, S.thump(34, 2.2, 0.8), 6.25)
    # descenso: presión, crujido grave (E4)
    n = int(6.0 * SR)
    ts = np.arange(n) / SR
    add(x, S.lp(rng.standard_normal(n), 90, 2) * np.sin(np.pi * ts / 6.0) * 1.4, 19.8)
    # alimentación: kril (chasquidos finos), apertura de la boca, turbulencia, burbujas, cierre
    t0 = 32.6
    while t0 < 42.8:
        n = int(0.012 * SR)
        add(x, S.hp(rng.standard_normal(n), 3500) * np.hanning(n) * 0.06, t0, 1, rng.uniform(-1, 1))
        t0 += rng.exponential(0.05)
    add(x, S.whoosh(1.6, 120, 900, 1.0), 35.3)
    n = int(5.4 * SR)
    ts = np.arange(n) / SR
    turb = S.bp(rng.standard_normal((n, 2)), 80, 700) * (np.sin(np.pi * ts / 5.4) ** 0.7)[:, None] * 1.1
    add(x, turb, 36.0)
    bubble_burst(x, 35.9, 41.6, 22, 0.35)
    add(x, S.thump(48, 0.9, 0.6), 41.2)
    # filtración: el agua escapa entre las barbas (siseo filtrado y goteo) 43–47 s
    n = int(4.4 * SR)
    ts = np.arange(n) / SR
    add(x, S.bp(rng.standard_normal((n, 2)), 900, 4200) * (np.sin(np.pi * ts / 4.4) ** 0.8)[:, None] * 0.35, 43.0)
    # ascenso final: tren de burbujas que sube
    bubble_burst(x, 53.1, D - 0.3, 14, 0.3, rise=True)
    return S.reverb(x, 1.8, 0.22, seed=9)


CHORDS = [  # (inicio, fin, notas MIDI, brillo, ganancia) · original
    (0.0, 6.4, [38, 45, 50, 53, 57], 700, 0.55),       # Dm: el corazón
    (6.2, 11.5, [34, 41, 46, 50, 57], 1200, 0.7),      # Bbmaj7: revelación
    (11.3, 15.7, [36, 43, 48, 52, 55], 1100, 0.6),     # C: anatomía
    (15.5, 19.8, [41, 48, 53, 57, 60], 1000, 0.6),     # F
    (19.6, 26.6, [33, 40, 45, 48], 500, 0.6),          # Am grave: descenso a la oscuridad
    (26.44, 32.7, [45, 52, 57, 60, 64, 69], 2200, 0.4),  # Am(add9) aéreo: micro
    (32.5, 37.0, [43, 50, 55, 58, 62], 1200, 0.6),     # Gm
    (36.8, 42.9, [46, 53, 58, 62, 65], 1500, 0.7),     # Bb: engullida
    (42.8, 47.8, [41, 48, 53, 57, 64], 1300, 0.6),     # Fmaj7
    (47.6, 53.2, [43, 50, 55, 59, 62], 1300, 0.62),    # G
    (53.0, D, [38, 45, 50, 54, 57, 62], 2000, 0.8),    # D mayor: hacia la luz
]


def make_music():
    x = np.zeros((N, 2))
    for a, b, notes, br, g in CHORDS:
        n = int((b - a) * SR)
        sig = sum(S.pad_voice(S.midi(m), n, br) for m in notes) / len(notes)
        env = S.env_adsr(n, 0.5, 0.5)
        add(x, sig * env * g, a, 1, 0)
    # celesta: arpegio lento en micro (E5) y en el cierre (E8)
    for a, b, notes, rate in [(26.8, 32.2, [69, 72, 76, 81], 3.0), (53.2, D - 0.4, [62, 66, 69, 74, 78], 2.5)]:
        t0, i = a, 0
        while t0 < b:
            f = S.midi(notes[i % len(notes)])
            n = int(1.1 * SR)
            ts = np.arange(n) / SR
            tone = (np.sin(2 * np.pi * f * ts) + 0.3 * np.sin(4 * np.pi * f * ts)) * np.exp(-ts * 4) * 0.12
            add(x, tone, t0, 1, 0.5 * np.sin(i))
            t0 += 1 / rate
            i += 1
    return S.reverb(x, 3.5, 0.4, seed=3)


def main():
    duck = speech_mask()
    music = make_music() * (1 - 0.62 * duck)[:, None]
    amb = make_ambience() * (1 - 0.45 * duck)[:, None]
    heart = make_heart() * (1 - 0.25 * duck)[:, None]
    fx = make_fx() * (1 - 0.3 * duck)[:, None]
    norm = lambda s: s / (np.abs(s).max() + 1e-9)
    stems = {'musica': (norm(music), 0.42), 'ambiente': (norm(amb), 0.30), 'latidos': (norm(heart), 0.80), 'efectos': (norm(fx), 0.50)}
    mix = sum(s * g for s, g in stems.values())
    S.save('fx.m4a', mix, -4.0)
    print('duración', D, 's · eventos de latido', len(heart_events(26.44)))


if __name__ == '__main__':
    main()
