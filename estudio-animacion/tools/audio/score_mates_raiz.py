#!/usr/bin/env python3
"""Banda ORIGINAL de «Mundo Insólito · Matemáticas · La raíz cuadrada» (síntesis propia sobre score.py).
Música ligera y curiosa (lo-fi: pads, pulsos de marimba, bajo), agachada bajo la voz de Roque; efectos en los
instantes MEDIDOS de src/episodes/mates-raiz-cuadrada/data/words.json (los mismos que usa la animación):
pops de las tarjetas, tics de las casillas, campanitas de acierto, tachón, barridos entre escenas.
Salida: public/audio/mates-raiz/banda.m4a (la voz roque.mp3 no se modifica)."""
import json
import os
import re

import numpy as np

import score as S

S.OUT = os.path.join(S.ROOT, 'public/audio/mates-raiz')
SR = S.SR
D = json.load(open(os.path.join(S.ROOT, 'src/episodes/mates-raiz-cuadrada/data/words.json')))
WORDS = D['words']
DUR = float(D['duration'])
N = int(DUR * SR)
rng = np.random.default_rng(576)
S.rng = rng
norm = lambda s: re.sub(r'[¿?¡!.,:;]', '', s.lower())


def at(phrase, n=1, which='start'):
    p = [norm(x) for x in phrase.split()]
    k = 0
    for i in range(len(WORDS) - len(p) + 1):
        if all(norm(WORDS[i + j]['text']) == w for j, w in enumerate(p)):
            k += 1
            if k == n:
                return WORDS[i]['start'] if which == 'start' else WORDS[i + len(p) - 1]['end']
    raise KeyError(phrase)


SC = [at('la raíz cuadrada de un número') - 0.35, at('imagina') - 0.35, at('memoriza') - 0.35, at('ahora') - 0.35, at('576', 2) - 0.45,
      at('además') - 0.3, at('25', 2) - 0.35, at('compruébalo') - 0.35, at('y si') - 0.35, at('síguenos') - 0.35]
SQUARES = [at(w) if w != '9' else at('9', 3) for w in ['1', '4', '9', '16', '25', '36', '49', '64', '81', '100']]
x = np.zeros((N, 2))


def add(sig, t0, g=1.0, p=0.0, buf=None):
    b = x if buf is None else buf
    st = S.pan(sig, p) if sig.ndim == 1 else sig
    S.place(b[:, 0], st[:, 0], t0, g)
    S.place(b[:, 1], st[:, 1], t0, g)


def tone(f, dur, decay, harm=(1, 0.3, 0.12)):
    n = int(dur * SR)
    ts = np.arange(n) / SR
    return sum(a * np.sin(2 * np.pi * f * (k + 1) * ts) for k, a in enumerate(harm)) * np.exp(-ts * decay)


# ------------------------------------------------ música: progresión en Re mayor, curiosa y ligera (≈ 96 ppm)
music = np.zeros((N, 2))
BEAT = 60 / 96
prog = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64]]  # D Bm G A
bar = BEAT * 4
t0, k = 0.0, 0
while t0 < DUR:
    notes = prog[k % 4]
    n = int(min(bar + 0.3, DUR - t0) * SR)
    add(sum(S.pad_voice(S.midi(m), n, 1300) for m in notes) / len(notes) * S.env_adsr(n, 0.2, 0.3) * 0.45, t0, buf=music)
    add(tone(S.midi(notes[0] - 12), bar * 0.9, 1.6, (1, 0.4)) * 0.5, t0, buf=music)  # bajo
    # marimba: arpegio en corcheas
    for j in range(8):
        tj = t0 + j * BEAT / 2
        if tj >= DUR - 0.3:
            break
        m = notes[[1, 2, 3, 4, 3, 2, 4, 3][j]] + 12
        add(tone(S.midi(m), 0.4, 9, (1, 0.25, 0.05)) * (0.16 if j % 2 == 0 else 0.1), tj, 1, 0.3 * np.sin(j), buf=music)
    t0 += bar
    k += 1
# pulso suave de bombo desde «el truco» hasta la comprobación
tb = at('truco.')
while tb < at('y si'):
    add(S.thump(55, 0.3, 0.5), tb, buf=music)
    tb += BEAT
music = S.reverb(music, 1.8, 0.25, seed=2)

# ------------------------------------------------ efectos
fx = np.zeros((N, 2))
for c in SC:
    add(S.whoosh(0.6, 500, 2600, 0.35), c - 0.25, 1, rng.uniform(-0.3, 0.3), buf=fx)
pop = lambda f=900: tone(f, 0.18, 30, (1, 0.5)) + S.hp(rng.standard_normal(int(0.18 * SR)), 2500) * np.exp(-np.arange(int(0.18 * SR)) / SR * 60) * 0.3
for i, ts in enumerate(SQUARES):  # cada cuadrado perfecto: pop ascendente
    add(pop(S.midi(62 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][i])), ts - 0.05, 0.5, -0.4 + 0.08 * i, buf=fx)
# casillas del 3×3
im, ca = at('imagina') + 0.2, at('casillas') + 0.5
for i in range(9):
    add(pop(700 + i * 60), im + (ca - im) * i / 8, 0.35, -0.3 + 0.075 * i, buf=fx)
ding = lambda: sum(tone(S.midi(m), 1.4, 3) for m in (79, 83, 86)) / 3
for ts in (at('3', 2), at('24', 2), at('576', 4) + 0.2, at('7,07')):
    add(ding(), ts, 0.6, buf=fx)
add(S.whoosh(0.5, 2000, 400, 0.4), at('entonces') + 0.3, buf=fx)  # tachón del 26
add(S.thump(60, 0.5, 0.7), at('calculadora'), buf=fx)  # calculadora tachada
add(S.thump(50, 0.6, 0.8), at('truco.') - 0.1, buf=fx)  # «EL TRUCO»
fx = S.reverb(fx, 1.2, 0.18, seed=7)

# ------------------------------------------------ agachar bajo la voz (tiempos medidos)
m = np.zeros(N)
for w in WORDS:
    m[max(0, int((w['start'] - 0.06) * SR)):min(N, int((w['end'] + 0.12) * SR))] = 1
ker = np.hanning(int(0.12 * SR))
m = np.convolve(m, ker / ker.sum(), mode='same')
nm = lambda s: s / (np.abs(s).max() + 1e-9)
mix = nm(music) * (1 - 0.55 * m)[:, None] * 0.55 + nm(fx) * 0.6
S.save('banda.m4a', mix, -5.0)
print('duración', DUR, '· escenas', [round(c, 2) for c in SC])
