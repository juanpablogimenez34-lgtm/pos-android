#!/usr/bin/env python3
"""«Gracias por los 200» · locución (Piper es_MX-claude-high) + banda original + tiempos MEDIDOS.

1. Sintetiza cada frase del guion por separado con Piper y mide su duración real (sin silencios de los extremos).
2. Coloca las frases una tras otra con una pausa fija y escribe los tiempos medidos en
   src/episodes/gracias-200/timing.json (subtítulos, animaciones y ducking los leen de ahí; nada se reparte a ojo).
3. Banda original sintetizada (score.py): pads, arpegio alegre, golpe en «200», campanita, clic, barridos,
   agachada bajo la voz.
Uso: python3 tools/audio/gracias_200.py --voice /ruta/es_MX-claude-high.onnx
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

import score as S

ROOT = S.ROOT
OUT = os.path.join(ROOT, 'public/audio/gracias-200')
TIMING = os.path.join(ROOT, 'src/episodes/gracias-200/timing.json')
os.makedirs(OUT, exist_ok=True)
os.makedirs(os.path.dirname(TIMING), exist_ok=True)
S.OUT = OUT
SR = S.SR

LINES = [  # (id, texto, pausa después)
    ('n200', '¡Ya somos doscientos!', 0.45),
    ('gracias', '¡Gracias por acompañarnos', 0.12),
    ('descubrir', 'a descubrir los secretos de la naturaleza!', 0.4),
    ('cada', 'Cada documental lo hacemos pensando en ti.', 0.55),
    ('meta', 'Ahora vamos por un nuevo objetivo: ¡mil suscriptores!', 0.45),
    ('sub', 'Si te gusta lo que hacemos, suscríbete,', 0.15),
    ('comparte', 'compártelo con un amigo y activa la campanita.', 0.5),
    ('juntos', '¡Juntos llegamos a mil!', 0.35),
    ('nosvemos', 'Nos vemos en el próximo documental.', 0.0),
]
START = 0.6  # primera palabra
TAIL = 1.6  # cola tras la última frase


def synth(text, voice, path):
    subprocess.run([sys.executable, '-m', 'piper', '-m', voice, '-f', path, '--length-scale', '0.95', '--noise-scale', '0.6', '--noise-w-scale', '0.75'],
                   input=text.encode('utf-8'), check=True, capture_output=True)


def trim(x, thr=0.01):
    idx = np.where(np.abs(x) > thr)[0]
    return x[max(0, idx[0] - 200): idx[-1] + 400] if len(idx) else x


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', help='modelo Piper .onnx (locución sintética)')
    ap.add_argument('--roque', help='MP3 de Roque (ElevenLabs) que se usa SIN modificar')
    ap.add_argument('--words', help='JSON con los tiempos por palabra de ese MP3')
    args = ap.parse_args()
    if args.roque:
        x, sr = sf.read(args.roque)
        if x.ndim > 1:
            x = x.mean(axis=1)
        if sr != SR:
            n = int(len(x) * SR / sr)
            x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)
        words = json.load(open(args.words))['words']
        timing, i = [], 0
        for lid, text, _ in LINES:
            k = len(text.split())
            ws = words[i:i + k]
            i += k
            timing.append({'id': lid, 'text': ' '.join(w['text'] for w in ws), 'start': round(START + ws[0]['start'], 3), 'end': round(START + ws[-1]['end'], 3)})
        assert i == len(words), (i, len(words))
        dur = round(max(timing[-1]['end'], START + len(x) / SR) + TAIL, 3)
        N = int(dur * SR)
        voice = np.zeros(N)
        S.place(voice, x, START)
        json.dump({'source': 'Voz de Roque (ElevenLabs, sin modificar) colocada a 0,6 s; tiempos por palabra de ElevenLabs agrupados en frases', 'duration': dur, 'lines': timing},
                  open(TIMING, 'w'), ensure_ascii=False, indent=1)
        S.save('narracion-roque.m4a', voice, -1.0)
        score(timing, dur)
        return
    clips = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, (lid, text, gap) in enumerate(LINES):
            p = os.path.join(tmp, f'{i}.wav')
            synth(text, args.voice, p)
            x, sr = sf.read(p)
            if x.ndim > 1:
                x = x.mean(axis=1)
            if sr != SR:
                n = int(len(x) * SR / sr)
                x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)
            clips.append(trim(x))
    t = START
    timing = []
    for (lid, text, gap), x in zip(LINES, clips):
        d = len(x) / SR
        timing.append({'id': lid, 'text': text, 'start': round(t, 3), 'end': round(t + d, 3)})
        t += d + gap
    dur = round(timing[-1]['end'] + TAIL, 3)
    N = int(dur * SR)
    voice = np.zeros(N)
    for seg, x in zip(timing, clips):
        S.place(voice, x, seg['start'])
    json.dump({'source': 'Piper es_MX-claude-high; inicio y fin de cada frase MEDIDOS sobre el audio sintetizado', 'duration': dur, 'lines': timing},
              open(TIMING, 'w'), ensure_ascii=False, indent=1)
    S.save('narracion.m4a', voice, -1.0)
    score(timing, dur)


def score(timing, dur):
    N = int(dur * SR)
    T = {s['id']: s for s in timing}

    # ------------------------------------------------ banda original (mayor, luminosa)
    rng = np.random.default_rng(200)
    S.rng = rng
    tt = np.arange(N) / SR
    x = np.zeros((N, 2))

    def add(sig, t0, g=1.0, p=0.0):
        st = S.pan(sig, p) if sig.ndim == 1 else sig
        S.place(x[:, 0], st[:, 0], t0, g)
        S.place(x[:, 1], st[:, 1], t0, g)

    prog = [[48, 55, 60, 64, 67], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62]]  # C Am F G
    bar = 2.0
    k = 0
    t0 = 0.0
    while t0 < dur:
        notes = prog[k % 4]
        n = int(min(bar + 0.3, dur - t0) * SR)
        add(sum(S.pad_voice(S.midi(m), n, 1600) for m in notes) / len(notes) * S.env_adsr(n, 0.25, 0.3) * 0.55, t0)
        k += 1
        t0 += bar
    # arpegio de celesta que se anima desde la meta
    a_start = T['meta']['start'] - 0.2
    t0, i = 0.3, 0
    while t0 < dur - 0.5:
        chord = prog[int(t0 // bar) % 4]
        f = S.midi(chord[i % len(chord)] + 24)
        n = int(0.6 * SR)
        ts = np.arange(n) / SR
        g = 0.07 if t0 < a_start else 0.12
        add((np.sin(2 * np.pi * f * ts) + 0.25 * np.sin(4 * np.pi * f * ts)) * np.exp(-ts * 6) * g, t0, 1, 0.4 * np.sin(i))
        t0 += 0.25 if t0 < a_start else 0.125
        i += 1
    # bombo suave desde la meta
    t0 = a_start
    while t0 < dur - 1.0:
        add(S.thump(55, 0.35, 0.5), t0)
        t0 += 0.5
    music = S.reverb(x, 2.2, 0.3, seed=4)

    fx = np.zeros((N, 2))

    def addf(sig, t0, g=1.0, p=0.0):
        st = S.pan(sig, p) if sig.ndim == 1 else sig
        S.place(fx[:, 0], st[:, 0], t0, g)
        S.place(fx[:, 1], st[:, 1], t0, g)

    # contador 0→200: tics que se aceleran hasta el golpe en el final de «¡Ya somos doscientos!»
    hit = T['n200']['end'] - 0.05
    ticks = np.linspace(0, 1, 26) ** 0.55 * (hit - 0.05)
    for tk in ticks:
        n = int(0.03 * SR)
        ts = np.arange(n) / SR
        addf(np.sin(2 * np.pi * 2400 * ts) * np.exp(-ts * 160) * 0.18, tk, 1, rng.uniform(-0.3, 0.3))
    addf(S.thump(48, 1.2, 1.0), hit)
    n = int(1.6 * SR)
    ts = np.arange(n) / SR
    addf(sum(np.sin(2 * np.pi * S.midi(m) * ts) for m in (72, 76, 79, 84)) / 4 * np.exp(-ts * 2.2) * 0.5, hit)
    t0 = 0.2
    while t0 < dur - 0.3:
        addf(S.bubble(rng.uniform(500, 1400), rng.uniform(0.03, 0.08)) * rng.uniform(0.03, 0.08), t0, 1, rng.uniform(-0.8, 0.8))
        t0 += rng.exponential(0.6)
    for key in ('gracias', 'meta', 'sub', 'nosvemos'):
        addf(S.whoosh(0.7, 400, 2200, 0.35), T[key]['start'] - 0.45)
    # clic del botón «suscribirse» y campanita
    n = int(0.05 * SR)
    ts = np.arange(n) / SR
    addf((S.hp(rng.standard_normal(n), 2000) * 0.5 + np.sin(2 * np.pi * 1800 * ts)) * np.exp(-ts * 120) * 0.5, T['sub']['end'] - 0.6)
    bell_t = T['comparte']['end'] - 0.7
    n = int(1.8 * SR)
    ts = np.arange(n) / SR
    bell = sum(a * np.sin(2 * np.pi * f * ts) * np.exp(-ts * d) for f, a, d in ((1568, 1, 2.2), (2350, 0.5, 3), (3920, 0.3, 4.5), (4700, 0.15, 6)))
    for r in range(3):
        addf(bell * 0.35, bell_t + r * 0.16, 1, 0.2)
    # meta alcanzada (imaginada) al final: brillo
    addf(S.whoosh(1.0, 300, 3000, 0.4), T['juntos']['start'] - 0.3)
    fxs = S.reverb(fx, 1.5, 0.2, seed=6)

    # ducking con los tiempos MEDIDOS de la voz
    m = np.zeros(N)
    for s in timing:
        m[int((s['start'] - 0.08) * SR):int((s['end'] + 0.15) * SR)] = 1
    ker = np.hanning(int(0.1 * SR))
    m = np.convolve(m, ker / ker.sum(), mode='same')
    nm = lambda s: s / (np.abs(s).max() + 1e-9)
    mix = nm(music) * (1 - 0.6 * m)[:, None] * 0.5 + nm(fxs) * (1 - 0.25 * m)[:, None] * 0.6
    S.save('banda.m4a', mix, -6.0)
    print('duración', dur, 's')
    for s in timing:
        print(f"  {s['start']:6.2f}–{s['end']:6.2f}  {s['text']}")


if __name__ == '__main__':
    main()
