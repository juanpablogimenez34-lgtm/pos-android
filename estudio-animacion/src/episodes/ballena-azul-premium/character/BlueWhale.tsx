// BALLENA AZUL (Balaenoptera musculus) — rig 2.5D en SVG, vista lateral, sobre el motor original (math.smoothPath).
// Coordenadas locales: punta del rostro en el origen, cuerpo hacia −x (L = 2400 → 100 u/m para un adulto de 24 m),
// vientre hacia +y. Piezas:
//  · COLUMNA de 48 puntos con onda DORSOVENTRAL que crece hacia la cola (los cetáceos nadan batiendo la cola
//    arriba y abajo) y un leve contramovimiento de la cabeza.
//  · CABEZA plana y ancha (rostro en "U" visto desde arriba; de perfil, casi recto) con CRESTA protectora
//    delante de los ESPIRÁCULOS; ojo pequeño junto a la comisura.
//  · MANDÍBULA inferior articulada en la comisura y BOLSA GULAR: los PLIEGUES VENTRALES van del mentón al
//    ombligo y se separan cuando la garganta se expande al engullir (`gulp`).
//  · BARBAS colgando del maxilar superior (visibles al abrir la boca).
//  · ALETA PECTORAL larga y estrecha (articulada en el hombro), ALETA DORSAL pequeña y falcada muy atrás,
//    ALETA CAUDAL ancha y triangular con escotadura central y cabeceo retrasado respecto de la onda.
//  · PIEL: degradado azul grisáceo, moteado procedural, luz de contorno, sombra ventral y cáusticas.
//  · Modo anatómico (`xray`): la piel se vuelve translúcida y aparecen corazón, pulmones, estómago,
//    columna y vasos con flujo ilustrativo. Esquema educativo simplificado, no a escala exacta.
import React from 'react';
import {clamp, hash1, lerp, mixColor, smoothPath} from '../../../engine/math';

type V = {x: number; y: number};
const f1 = (n: number) => (Number.isFinite(n) ? n : 0).toFixed(1);
export const L = 2400;
const N = 48;

export type BluePose = {
  t: number;
  phase: number; // fase acumulada del batido (rad)
  amp: number; // amplitud 0…1.4
  arch?: number; // curvatura postural
  flip?: number; // movimiento de las pectorales 0…1
  jaw?: number; // apertura de la mandíbula 0…1
  gulp?: number; // expansión de la bolsa gular 0…1
  fv?: number; // vista de la caudal 0 (de canto) … 1 (de frente)
  tone?: number; // oscurecimiento por profundidad 0…1
  rim?: number; // luz de contorno 0…1
  caustic?: number; // cáusticas sobre el dorso 0…1
  xray?: number; // modo anatómico 0…1
  flow?: number; // flujo sanguíneo ilustrativo 0…1
  beat?: number; // fase del latido 0…1 (para el corazón interior)
  detail?: number; // nivel de detalle 0…1
};

const COL = {back: '#2f4a63', side: '#557591', belly: '#93abbd', dark: '#0f1c27', mottleL: '#9cb6c8', mottleD: '#22394d'};

// semialturas del perfil (fracción de L) sobre y bajo la columna
const TOP: [number, number][] = [[0, 0.004], [0.02, 0.013], [0.07, 0.024], [0.12, 0.031], [0.15, 0.037], [0.2, 0.043], [0.3, 0.05], [0.42, 0.052], [0.52, 0.048], [0.62, 0.04], [0.72, 0.031], [0.8, 0.022], [0.88, 0.014], [0.95, 0.01], [1, 0.008]];
const BOT: [number, number][] = [[0, 0.006], [0.03, 0.022], [0.09, 0.04], [0.18, 0.052], [0.28, 0.058], [0.4, 0.056], [0.5, 0.05], [0.6, 0.038], [0.7, 0.026], [0.8, 0.016], [0.9, 0.01], [1, 0.008]];
const prof = (tab: [number, number][], u: number) => {
  for (let i = 1; i < tab.length; i++) {
    if (u <= tab[i][0]) {
      const [a, va] = tab[i - 1];
      const [b, vb] = tab[i];
      const k = (u - a) / (b - a);
      return lerp(va, vb, k * k * (3 - 2 * k));
    }
  }
  return tab[tab.length - 1][1];
};
const U_HINGE = 0.205; // comisura de la boca / articulación de la mandíbula
const U_NAVEL = 0.52; // final de los pliegues ventrales

export type BlueGeo = {pts: V[]; nor: V[]; top: V[]; bot: V[]; low: V[]; lip: V[]; jawTop: V[]; hinge: V; iHinge: number; iNavel: number; a: number};

/** Geometría completa del cuerpo para una pose (se calcula una vez por fotograma). */
export function blueGeo(p: BluePose): BlueGeo {
  const amp = p.amp * 0.07 * L;
  const arch = (p.arch ?? 0) * 0.05 * L;
  const pts: V[] = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const env = Math.pow(clamp((u - 0.4) / 0.6), 1.6);
    const wave = Math.sin(p.phase - u * 3.2) * env * amp;
    const recoil = Math.sin(p.phase + 0.6) * amp * 0.045 * (1 - u);
    pts.push({x: -u * L, y: wave + recoil - Math.sin(Math.PI * u) * arch});
  }
  const nor = pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(N - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    const n = {x: -dy / l, y: dx / l};
    return n.y < 0 ? {x: -n.x, y: -n.y} : n; // hacia el vientre
  });
  const top = pts.map((q, i) => {
    const h = prof(TOP, i / (N - 1)) * L;
    return {x: q.x - nor[i].x * h, y: q.y - nor[i].y * h};
  });
  const bot = pts.map((q, i) => {
    const h = prof(BOT, i / (N - 1)) * L;
    return {x: q.x + nor[i].x * h, y: q.y + nor[i].y * h};
  });
  const iHinge = Math.round(U_HINGE * (N - 1));
  const iNavel = Math.round(U_NAVEL * (N - 1));
  // línea del labio superior (de la punta a la comisura), algo por debajo de la columna
  const lip = pts.slice(0, iHinge + 1).map((q, i) => {
    const u = i / (N - 1);
    const h = prof(BOT, u) * L * 0.18;
    return {x: q.x + nor[i].x * h, y: q.y + nor[i].y * h};
  });
  const hinge = lip[iHinge];
  const jaw = clamp(p.jaw ?? 0);
  const gulp = clamp(p.gulp ?? 0);
  const a = jaw * 1.05; // hasta ≈ 60°
  const rot = (q: V, ang: number): V => {
    const dx = q.x - hinge.x;
    const dy = q.y - hinge.y;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return {x: hinge.x + dx * c + dy * s, y: hinge.y - dx * s + dy * c};
  };
  // contorno inferior: mandíbula rígida hasta la comisura, después la bolsa gular que se dobla y se infla
  const low = bot.map((q, i) => {
    if (i > iNavel) return q;
    const u = i / (N - 1);
    let r: V;
    if (i <= iHinge) r = rot(q, -a);
    else {
      const s = (u - U_HINGE) / (U_NAVEL - U_HINGE);
      r = rot(q, -a * Math.pow(1 - s, 2));
    }
    const bell = Math.pow(Math.sin(Math.PI * clamp(u / U_NAVEL)), 0.9);
    const bulge = gulp * 0.11 * L * bell * (0.6 + 0.4 * clamp(u / 0.3));
    return {x: r.x + nor[i].x * bulge, y: r.y + nor[i].y * bulge};
  });
  const jawTop = lip.map((q) => rot(q, -a));
  return {pts, nor, top, bot, low, lip, jawTop, hinge, iHinge, iNavel, a};
}

/** Punto del cuerpo: u (0 rostro … 1 cola), side −1 dorso … +1 vientre (fracción del perfil). */
export function bluePoint(g: BlueGeo, u: number, side = 0): V {
  const f = clamp(u) * (N - 1);
  const i = Math.min(N - 2, Math.floor(f));
  const k = f - i;
  const c = {x: lerp(g.pts[i].x, g.pts[i + 1].x, k), y: lerp(g.pts[i].y, g.pts[i + 1].y, k)};
  const edge = side < 0 ? g.top : g.low;
  const e = {x: lerp(edge[i].x, edge[i + 1].x, k), y: lerp(edge[i].y, edge[i + 1].y, k)};
  const s = Math.abs(side);
  return {x: lerp(c.x, e.x, s), y: lerp(c.y, e.y, s)};
}

/** Posiciones anatómicas (u, side) — corazón detrás de la pectoral, pulmones dorsales, estómago detrás. */
export const ORGANS = {heart: {u: 0.29, side: 0.38}, lung: {u: 0.34, side: -0.35}, stomach: {u: 0.47, side: 0.25}};

export const BlueWhale: React.FC<{pose: BluePose; uid: string; x: number; y: number; scale?: number; dir?: 1 | -1; angle?: number; opacity?: number}> = ({pose, uid, x, y, scale = 1, dir = 1, angle = 0, opacity = 1}) => {
  const tone = clamp(pose.tone ?? 0);
  const C = (c: string) => mixColor(c, '#020812', tone * 0.85);
  const g = blueGeo(pose);
  const {pts, top, bot, low, lip, jawTop, hinge, iHinge, iNavel} = g;
  const detail = clamp(pose.detail ?? 1);
  const xray = clamp(pose.xray ?? 0);
  const jaw = clamp(pose.jaw ?? 0);
  const rim = clamp(pose.rim ?? 0.6) * (1 - tone * 0.7);
  // silueta: dorso → cola → vientre → bolsa gular → mandíbula → boca → labio superior → punta
  const outline: V[] = [...top, ...[...bot.slice(iNavel + 1)].reverse(), ...[...low.slice(0, iNavel + 1)].reverse()];
  const mouthEdge = jaw > 0.02 ? [...jawTop.slice(1, iHinge), ...[...lip.slice(1, iHinge)].reverse()] : [];
  const body = smoothPath([...outline, ...mouthEdge], true, 0.9);
  // aleta caudal
  const tail = pts[N - 1];
  const tp = pts[N - 4];
  const ang = Math.atan2(tail.y - tp.y, tail.x - tp.x) + Math.cos(pose.phase - 3.2 - 0.9) * pose.amp * 0.4;
  const T = {x: Math.cos(ang), y: Math.sin(ang)};
  const Nn = {x: -T.y, y: T.x};
  const fv = clamp(pose.fv ?? 0.25);
  const span = 0.12 * L;
  const lobe = (k: number) => {
    const pl: [number, number][] = [[0, 0.02], [0.03, 0.3], [0.06, 0.68], [0.085, 0.95], [0.1, 1], [0.09, 0.82], [0.075, 0.5], [0.07, 0.18], [0.075, 0.04]];
    return pl.map(([a, b]) => {
      const A = a * L;
      const B = b * span * k * Math.max(0.12, fv);
      const th = (1 - b) * 12 * (1 - fv) * k;
      return {x: tail.x + T.x * A + Nn.x * (B + th), y: tail.y + T.y * A + Nn.y * (B + th)};
    });
  };
  const lobeNear = smoothPath([tail, ...lobe(1)], true, 0.8);
  const lobeFar = smoothPath([tail, ...lobe(-0.88)], true, 0.8);
  // pectoral larga y estrecha articulada en el hombro
  const sh = bluePoint(g, 0.27, 0.62);
  const flipA = 0.62 + Math.sin(pose.t * 1.1 + 1) * 0.08 + (pose.flip ?? 0.3) * Math.sin(pose.t * 1.9) * 0.22;
  const fl = 0.105 * L;
  // ojo, espiráculos, cresta
  const eye = bluePoint(g, U_HINGE + 0.004, 0.02);
  const blow = bluePoint(g, 0.135, -1);
  const gid = `${uid}-g`;
  const skinOp = 1 - xray * 0.78;
  // pliegues ventrales: del mentón al ombligo, siguiendo el contorno inferior (se separan con la expansión)
  const pleats = Array.from({length: Math.round(10 + 14 * detail)}, (_, k) => {
    const fr = 0.3 + (k / (9 + 14 * detail)) * 0.66;
    const line: V[] = [];
    for (let i = 1; i <= iNavel; i += 1) {
      const u = i / (N - 1);
      const inner = {x: lerp(pts[i].x, low[i].x, 0.25), y: lerp(pts[i].y, low[i].y, 0.25)};
      const taper = clamp((U_NAVEL - u) / 0.08); // convergen hacia el ombligo
      const ff = lerp(0.92, fr, taper);
      line.push({x: lerp(inner.x, low[i].x, ff), y: lerp(inner.y, low[i].y, ff)});
    }
    return line;
  });
  // moteado procedural (estable: depende sólo del índice), cubre el cuerpo
  const spots = Array.from({length: Math.round(60 + 140 * detail)}, (_, i) => {
    const u = 0.04 + hash1(i * 3.1) * 0.9;
    const s = (hash1(i * 7.7) - 0.5) * 1.9;
    const q = bluePoint(g, u, s);
    const r = (6 + hash1(i * 5.3) * 22) * (1 - u * 0.5);
    return {q, r, light: hash1(i * 11) > 0.55, rot: hash1(i * 13) * 180, e: 0.45 + hash1(i * 17) * 0.5};
  });
  const pathOf = (a: V[]) => a.map((q, i) => `${i ? 'L' : 'M'}${f1(q.x)},${f1(q.y)}`).join(' ');
  const t = pose.t;
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1((angle * 180) / Math.PI)}) scale(${f1(scale * dir)} ${f1(scale)})`} opacity={opacity}>
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="0" y1={-0.06 * L} x2="0" y2={0.07 * L}>
          <stop offset="0" stopColor={C(COL.back)} />
          <stop offset="0.5" stopColor={C(COL.side)} />
          <stop offset="1" stopColor={C(COL.belly)} />
        </linearGradient>
        <radialGradient id={`${uid}-m`} cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor="#5a2630" />
          <stop offset="1" stopColor="#1a0a0e" />
        </radialGradient>
        <clipPath id={`${uid}-c`}>
          <path d={body} />
        </clipPath>
      </defs>
      {/* lóbulo lejano de la caudal y pectoral lejana (detrás) */}
      <path d={lobeFar} fill={C('#24384a')} opacity={skinOp * 0.9 + 0.1} />
      {/* interior de la boca y barbas (detrás del cuerpo) */}
      {jaw > 0.02 && (
        <g>
          <path d={smoothPath([...lip.slice(0, iHinge + 1), ...[...jawTop.slice(0, iHinge + 1)].reverse()], true, 0.6)} fill={`url(#${uid}-m)`} />
          {Array.from({length: Math.round(26 + 30 * detail)}, (_, i) => {
            const k = 0.03 + (i / (25 + 30 * detail)) * 0.9;
            const a = lip[Math.min(iHinge, Math.round(k * iHinge))];
            const b = jawTop[Math.min(iHinge, Math.round(k * iHinge))];
            const len = Math.hypot(b.x - a.x, b.y - a.y) * (0.55 + 0.2 * Math.sin(Math.PI * k));
            const sway = Math.sin(t * 2.2 + i * 0.4) * 4;
            return <path key={i} d={`M${f1(a.x)},${f1(a.y)} q${f1(-6 + sway)},${f1(len * 0.5)} ${f1(-14 + sway)},${f1(len)}`} stroke={C(i % 3 ? '#2a2520' : '#4a4236')} strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.95} />;
          })}
          {/* lengua */}
          <path d={`M${f1(lerp(hinge.x, jawTop[2].x, 0.15))},${f1(lerp(hinge.y, jawTop[2].y, 0.15) - 10)} Q${f1(lerp(hinge.x, jawTop[2].x, 0.55))},${f1(lerp(hinge.y, jawTop[2].y, 0.55) - 40 * jaw)} ${f1(lerp(hinge.x, jawTop[2].x, 0.8))},${f1(lerp(hinge.y, jawTop[2].y, 0.8) - 6)}`} stroke={C('#8a4a52')} strokeWidth={34 * jaw} strokeLinecap="round" fill="none" opacity={0.85} />
        </g>
      )}
      {/* cuerpo */}
      <g opacity={skinOp}>
        <path d={body} fill={`url(#${gid})`} />
      </g>
      <g clipPath={`url(#${uid}-c)`}>
        <g opacity={skinOp}>
          {spots.map((s, i) => (
            <ellipse key={i} cx={f1(s.q.x)} cy={f1(s.q.y)} rx={f1(s.r)} ry={f1(s.r * s.e)} transform={`rotate(${f1(s.rot)} ${f1(s.q.x)} ${f1(s.q.y)})`} fill={C(s.light ? COL.mottleL : COL.mottleD)} opacity={s.light ? 0.28 : 0.32} />
          ))}
          {/* sombra ventral, luz dorsal de contorno */}
          <path d={pathOf(low)} stroke={C('#0c1824')} strokeWidth={0.03 * L} fill="none" opacity={0.28} />
          <path d={pathOf(top.map((q) => ({x: q.x, y: q.y + 12})))} stroke="#d8ecfa" strokeWidth={16} fill="none" opacity={0.3 * rim} />
          {/* cáusticas sobre el dorso */}
          {(pose.caustic ?? 0) > 0.01 &&
            Array.from({length: Math.round(8 + 14 * detail)}, (_, i) => {
              const u = ((hash1(i * 5) + t * 0.025 * (0.5 + hash1(i))) % 1) * 0.95;
              const q = bluePoint(g, u, -0.75 + hash1(i * 3) * 0.4);
              return <path key={`c${i}`} d={`M${f1(q.x - 40)},${f1(q.y)} q20,${f1(-10 + Math.sin(t * 2 + i) * 8)} 40,0 t40,0`} stroke="#e8fbff" strokeWidth={4} fill="none" opacity={0.35 * (pose.caustic ?? 0) * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7))} />;
            })}
          {/* pliegues ventrales */}
          {pleats.map((l, k) => (
            <path key={`p${k}`} d={smoothPath(l, false, 0.8)} stroke={C('#e4eef4')} strokeWidth={2.6} fill="none" opacity={0.42} />
          ))}
          {pleats.map((l, k) => (
            <path key={`ps${k}`} d={smoothPath(l.map((q) => ({x: q.x, y: q.y + 3})), false, 0.8)} stroke={C('#2a4054')} strokeWidth={2} fill="none" opacity={0.35} />
          ))}
          {/* cresta protectora delante de los espiráculos */}
          <path d={pathOf([bluePoint(g, 0.06, -1), bluePoint(g, 0.1, -1.02), bluePoint(g, 0.13, -1.06)])} stroke={C('#9cc0d8')} strokeWidth={7} fill="none" opacity={0.5} />
        </g>
        {/* ANATOMÍA (esquema educativo): pulmones, corazón, estómago, columna, vasos con flujo */}
        {xray > 0.01 && <Anatomy g={g} k={xray} flow={pose.flow ?? 0} beat={pose.beat ?? 0} t={t} />}
      </g>
      {/* contorno */}
      <path d={body} fill="none" stroke={C(COL.dark)} strokeWidth={3.5} opacity={0.75 + 0.25 * skinOp} />
      {/* espiráculos */}
      <path d={`M${f1(blow.x - 26)},${f1(blow.y + 6)} q14,-7 26,-1 M${f1(blow.x - 24)},${f1(blow.y + 12)} q14,-6 26,0`} stroke={C('#0a141c')} strokeWidth={4} fill="none" opacity={skinOp} />
      {/* ojo */}
      <g opacity={0.3 + 0.7 * skinOp}>
        <ellipse cx={eye.x} cy={eye.y} rx={13} ry={8} fill={C('#05090d')} />
        <circle cx={eye.x + 4} cy={eye.y - 2} r={2.6} fill="#e8f2fa" opacity={0.75 * (1 - tone)} />
        <path d={`M${f1(eye.x - 20)},${f1(eye.y - 10)} q20,-9 38,0`} stroke={C('#1a2a36')} strokeWidth={2.5} fill="none" />
      </g>
      {/* aleta dorsal pequeña y falcada */}
      {(() => {
        const b0 = bluePoint(g, 0.75, -1);
        const b1 = bluePoint(g, 0.79, -1);
        return <path d={`M${f1(b0.x)},${f1(b0.y + 4)} C${f1(b0.x - 20)},${f1(b0.y - 40)} ${f1(b1.x - 30)},${f1(b1.y - 70)} ${f1(b1.x - 46)},${f1(b1.y - 64)} C${f1(b1.x - 30)},${f1(b1.y - 30)} ${f1(b1.x - 4)},${f1(b1.y - 6)} ${f1(b1.x)},${f1(b1.y + 4)}Z`} fill={C('#2c455c')} stroke={C(COL.dark)} strokeWidth={2.5} opacity={skinOp} />;
      })()}
      {/* pectoral cercana */}
      <g transform={`translate(${f1(sh.x)} ${f1(sh.y)}) rotate(${f1((flipA * 180) / Math.PI + 90)})`} opacity={0.1 + 0.9 * skinOp}>
        <path d={`M-18,0 C-24,${f1(fl * 0.3)} -12,${f1(fl * 0.8)} 2,${f1(fl)} C10,${f1(fl * 0.86)} 22,${f1(fl * 0.35)} 16,-4Z`} fill={C('#4a6882')} stroke={C(COL.dark)} strokeWidth={2.5} />
        <path d={`M2,8 L4,${f1(fl * 0.9)}`} stroke={C('#9fbcd0')} strokeWidth={5} opacity={0.4} />
      </g>
      {/* lóbulo cercano de la caudal */}
      <path d={lobeNear} fill={C('#36536c')} stroke={C(COL.dark)} strokeWidth={2.5} opacity={0.3 + 0.7 * skinOp} />
    </g>
  );
};

/** Órganos (esquema simplificado). Pulmones dorsales sobre el corazón; estómago detrás; aorta junto a la columna. */
const Anatomy: React.FC<{g: BlueGeo; k: number; flow: number; beat: number; t: number}> = ({g, k, flow, beat, t}) => {
  const spineLine: V[] = Array.from({length: 30}, (_, i) => bluePoint(g, 0.16 + (i / 29) * 0.8, -0.35));
  const aorta: V[] = Array.from({length: 26}, (_, i) => bluePoint(g, 0.3 + (i / 25) * 0.62, -0.18));
  const vena: V[] = Array.from({length: 26}, (_, i) => bluePoint(g, 0.3 + (i / 25) * 0.62, 0.05));
  const heart = bluePoint(g, ORGANS.heart.u, ORGANS.heart.side);
  const lung = bluePoint(g, ORGANS.lung.u, ORGANS.lung.side);
  const stom = bluePoint(g, ORGANS.stomach.u, ORGANS.stomach.side);
  const pulse = 1 + 0.08 * Math.exp(-Math.pow(((beat % 1) - 0.05) / 0.06, 2)) + 0.05 * Math.exp(-Math.pow(((beat % 1) - 0.2) / 0.06, 2));
  const s = L / 2400;
  return (
    <g opacity={k}>
      {/* columna vertebral */}
      {spineLine.map((q, i) => (i % 1 === 0 ? <ellipse key={`v${i}`} cx={q.x} cy={q.y} rx={22 * s} ry={14 * s} fill="#f0ead8" opacity={0.75} stroke="#a89878" strokeWidth={2} /> : null))}
      {/* pulmones */}
      <path d={`M${f1(lung.x + 230)},${f1(lung.y + 10)} C${f1(lung.x + 180)},${f1(lung.y - 70)} ${f1(lung.x - 260)},${f1(lung.y - 80)} ${f1(lung.x - 330)},${f1(lung.y)} C${f1(lung.x - 260)},${f1(lung.y + 60)} ${f1(lung.x + 120)},${f1(lung.y + 70)} ${f1(lung.x + 230)},${f1(lung.y + 10)}Z`} fill="#e8a8b0" stroke="#a85a66" strokeWidth={3} opacity={0.8} />
      {Array.from({length: 6}, (_, i) => <path key={`lb${i}`} d={`M${f1(lung.x + 180 - i * 80)},${f1(lung.y + 5)} q-30,-30 -60,-10`} stroke="#c47884" strokeWidth={2.5} fill="none" opacity={0.7} />)}
      {/* estómago (varias cámaras) */}
      <path d={`M${f1(stom.x + 140)},${f1(stom.y - 30)} C${f1(stom.x + 60)},${f1(stom.y - 90)} ${f1(stom.x - 160)},${f1(stom.y - 70)} ${f1(stom.x - 200)},${f1(stom.y)} C${f1(stom.x - 150)},${f1(stom.y + 70)} ${f1(stom.x + 80)},${f1(stom.y + 60)} ${f1(stom.x + 140)},${f1(stom.y - 30)}Z`} fill="#e8c8a0" stroke="#a8845a" strokeWidth={3} opacity={0.8} />
      {/* vasos: aorta (roja) y retorno venoso (azul) con flujo ilustrativo */}
      <path d={smoothPath(aorta)} stroke="#d0303a" strokeWidth={14} fill="none" opacity={0.85} strokeLinecap="round" />
      <path d={smoothPath(vena)} stroke="#4a68c8" strokeWidth={12} fill="none" opacity={0.75} strokeLinecap="round" />
      {flow > 0.01 && (
        <g>
          <path d={smoothPath(aorta)} stroke="#ffd0c0" strokeWidth={6} fill="none" strokeDasharray="18 60" strokeDashoffset={f1(-t * 260)} opacity={flow} strokeLinecap="round" />
          <path d={smoothPath([...vena].reverse())} stroke="#c8d8ff" strokeWidth={5} fill="none" strokeDasharray="16 60" strokeDashoffset={f1(-t * 200)} opacity={flow * 0.9} strokeLinecap="round" />
        </g>
      )}
      {/* corazón */}
      <g transform={`translate(${f1(heart.x)} ${f1(heart.y)}) scale(${f1(0.6 * pulse * s)})`}>
        <circle r={120} fill="#ff6070" opacity={0.18 * (pulse - 1) * 8} />
        <HeartShape />
      </g>
    </g>
  );
};

/** Corazón anatómico simplificado (vista lateral): ventrículos, aurículas, arco aórtico, arteria pulmonar, venas cavas. */
export const HeartShape: React.FC<{glow?: number; cut?: number}> = ({glow = 0, cut = 0}) => (
  <g>
    <defs>
      <radialGradient id="hs-m" cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#e8707a" />
        <stop offset="0.55" stopColor="#b8323e" />
        <stop offset="1" stopColor="#5a1018" />
      </radialGradient>
      <linearGradient id="hs-a" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d8505a" />
        <stop offset="1" stopColor="#f0a0a0" />
      </linearGradient>
    </defs>
    {/* venas cavas (azul) */}
    <path d="M-52,-58 C-70,-96 -74,-130 -70,-168" stroke="#5a6ec8" strokeWidth={26} fill="none" strokeLinecap="round" />
    <path d="M-62,40 C-92,58 -112,72 -128,96" stroke="#4a5eb8" strokeWidth={22} fill="none" strokeLinecap="round" />
    {/* arteria pulmonar */}
    <path d="M6,-52 C10,-104 40,-128 82,-122" stroke="#7a8ad8" strokeWidth={26} fill="none" strokeLinecap="round" />
    {/* arco aórtico con sus ramas */}
    <path d="M-14,-56 C-24,-150 70,-178 96,-110 C104,-86 102,-60 98,-30" stroke="url(#hs-a)" strokeWidth={34} fill="none" strokeLinecap="round" />
    {[-0.2, 0.15, 0.45].map((k, i) => (
      <path key={i} d={`M${f1(-6 + i * 34)},${f1(-150 + i * 2)} l${f1(-4 + i * 4)},-40`} stroke="#e06a72" strokeWidth={12} strokeLinecap="round" />
    ))}
    {/* aurículas */}
    <path d="M-90,-38 C-116,-70 -70,-96 -40,-74 C-24,-62 -30,-36 -50,-26Z" fill="#a8303c" stroke="#4a0c14" strokeWidth={3} />
    <path d="M40,-52 C64,-82 104,-64 96,-34 C90,-18 66,-16 52,-24Z" fill="#9a2a36" stroke="#4a0c14" strokeWidth={3} />
    {/* ventrículos */}
    <path d="M-86,-30 C-110,30 -70,110 8,150 C70,108 104,40 92,-28 C70,-50 30,-58 0,-50 C-30,-58 -66,-50 -86,-30Z" fill="url(#hs-m)" stroke="#4a0c14" strokeWidth={4} />
    {/* surco interventricular y arterias coronarias */}
    <path d="M10,-46 C0,10 6,80 10,138" stroke="#f0c070" strokeWidth={6} fill="none" opacity={0.85} />
    <path d="M10,-30 C-30,-8 -50,30 -60,70 M12,0 C40,20 60,40 70,70" stroke="#f0c070" strokeWidth={3.5} fill="none" opacity={0.7} />
    {/* brillo */}
    <path d="M-60,-20 C-70,20 -50,60 -24,84" stroke="#ffd0d0" strokeWidth={10} fill="none" opacity={0.35} strokeLinecap="round" />
    {glow > 0.01 && <path d="M-86,-30 C-110,30 -70,110 8,150 C70,108 104,40 92,-28" stroke="#ffb0b8" strokeWidth={8} fill="none" opacity={glow} />}
    {cut > 0.01 && (
      <g opacity={cut}>
        <path d="M-60,-10 C-70,40 -40,90 2,118 L6,-30 C-20,-38 -44,-30 -60,-10Z" fill="#5a1018" opacity={0.75} />
        <path d="M18,-30 C50,-36 74,-20 76,10 C70,60 44,96 14,118Z" fill="#4a0c14" opacity={0.75} />
      </g>
    )}
  </g>
);
