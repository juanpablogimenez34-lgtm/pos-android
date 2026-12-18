// DENTRO DE LA BALLENA AZUL — PREMIUM · 8 escenas sobre el motor original (cámara studio2, math, atmósfera).
// Los límites de escena salen de la narración REAL de Roque (tiempos de palabra medidos en data/words.json):
//  1 Corazón gigante 0–6,2 · 2 Revelación 6,2–11,3 · 3 Anatomía 11,3–15,5 · 4 Circulación 15,5–26,4 ·
//  5 Mioglobina 26,4–32,5 · 6 Alimentación 32,5–42,8 · 7 Filtración 42,8–53,0 · 8 Cierre 53,0–fin.
// `filmFrame(t, detail)` devuelve el SVG completo (1080×1920) de cualquier instante: lo usan el Artifact
// (reloj = audio.currentTime) y la composición de Remotion (reloj = fotograma / fps).
import React from 'react';
import {clamp, hash1, lerp, mixColor, smoothPath, smoothstep} from '../../../engine/math';
import {Cam, camAt, CamKey, drift, layerT, W, H} from '../../../studio2/camera';
import {BluePose, blueGeo, bluePoint, BlueWhale, HeartShape, L} from '../character/BlueWhale';
import {Bubbles, Foreground, Ocean} from './Ocean';
import wordsData from '../data/words.json';

const f1 = (n: number) => (Number.isFinite(n) ? n : 0).toFixed(1);
export const FONT = "Montserrat, 'Arial Black', Arial, sans-serif";
export type Word = {text: string; start: number; end: number};
export const WORDS: Word[] = (wordsData as {words: Word[]}).words;
export const DURATION = (wordsData as {duration: number}).duration;
export const SCENES = [
  {n: 1, a: 0, b: 6.2, title: 'CORAZÓN GIGANTE'},
  {n: 2, a: 6.2, b: 11.3, title: 'REVELACIÓN'},
  {n: 3, a: 11.3, b: 15.5, title: 'ANATOMÍA'},
  {n: 4, a: 15.5, b: 26.44, title: 'CIRCULACIÓN'},
  {n: 5, a: 26.44, b: 32.5, title: 'MIOGLOBINA'},
  {n: 6, a: 32.5, b: 42.8, title: 'ALIMENTACIÓN'},
  {n: 7, a: 42.8, b: 53.0, title: 'FILTRACIÓN'},
  {n: 8, a: 53.0, b: 57.6, title: 'CIERRE'},
];
const win = (t: number, a: number, b: number, r = 0.4) => clamp((t - a) / r) * clamp((b - t) / r);
const ease = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);

// ------------------------------------------------------------------ rótulos
const Label: React.FC<{x: number; y: number; k: number; text: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number}> = ({x, y, k, text, size = 34, color = '#ffffff', anchor = 'middle', weight = 900}) =>
  k > 0.01 ? (
    <text x={x} y={y + (1 - k) * 14} textAnchor={anchor} fontFamily={FONT} fontWeight={weight} fontSize={size} fill={color} opacity={k} stroke="#000" strokeWidth={size * 0.16} strokeLinejoin="round" style={{paintOrder: 'stroke'}} letterSpacing={2}>
      {text}
    </text>
  ) : null;
const Callout: React.FC<{from: {x: number; y: number}; to: {x: number; y: number}; k: number; text: string; color?: string}> = ({from, to, k, text, color = '#ffd23f'}) =>
  k > 0.01 ? (
    <g opacity={k}>
      <circle cx={from.x} cy={from.y} r={10} fill={color} stroke="#000" strokeWidth={3} />
      <path d={`M${f1(from.x)},${f1(from.y)} L${f1(lerp(from.x, to.x, ease(k)))},${f1(lerp(from.y, to.y, ease(k)))}`} stroke={color} strokeWidth={4} />
      <Label x={to.x} y={to.y - 14} k={k} text={text} size={34} color={color} anchor={to.x < 540 ? 'start' : 'end'} />
    </g>
  ) : null;
/** Pastilla de dato con fuente. */
const Fact: React.FC<{y: number; k: number; big: string; small?: string; note?: string; color?: string}> = ({y, k, big, small, note, color = '#ffd23f'}) =>
  k > 0.01 ? (
    <g opacity={k} transform={`translate(0 ${f1((1 - ease(k)) * 30)})`}>
      <rect x={90} y={y} width={900} height={note ? 210 : 170} rx={28} fill="#020c16" opacity={0.72} stroke={color} strokeOpacity={0.55} strokeWidth={2.5} />
      {small && <Label x={540} y={y + 56} k={1} text={small} size={28} color="#cfeaff" weight={800} />}
      <Label x={540} y={y + (small ? 122 : 104)} k={1} text={big} size={58} color={color} />
      {note && <Label x={540} y={y + 178} k={1} text={note} size={22} color="#b8d4e8" weight={700} />}
    </g>
  ) : null;

// ------------------------------------------------------------------ elementos de escala
/** Motocicleta deportiva de perfil (silueta con detalles) para la comparación de escala del corazón. */
const Motorcycle: React.FC<{x: number; y: number; s: number; k: number}> = ({x, y, s, k}) =>
  k > 0.01 ? (
    <g transform={`translate(${f1(x)} ${f1(y)}) scale(${f1(s)})`} opacity={k}>
      {[-150, 160].map((wx, i) => (
        <g key={i}>
          <circle cx={wx} cy={40} r={72} fill="#0c1218" stroke="#8aa0b0" strokeWidth={10} />
          <circle cx={wx} cy={40} r={46} fill="none" stroke="#4a5a68" strokeWidth={6} />
          {Array.from({length: 5}, (_, j) => <path key={j} d={`M${wx},40 l${f1(Math.cos((j / 5) * 6.283) * 44)},${f1(Math.sin((j / 5) * 6.283) * 44)}`} stroke="#6a7a88" strokeWidth={6} />)}
          <circle cx={wx} cy={40} r={12} fill="#9ab0c0" />
        </g>
      ))}
      <path d="M-150,40 L-40,-30 L60,-20 L160,40" stroke="#5a6a78" strokeWidth={14} fill="none" strokeLinejoin="round" />
      <path d="M150,40 L110,-120 L130,-150" stroke="#8a9aa8" strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d="M-70,-40 C-60,-110 40,-130 100,-100 L120,-60 C60,-40 -10,-30 -70,-40Z" fill="#1e4a8a" stroke="#c8e0ff" strokeWidth={4} />
      <path d="M-200,-50 C-160,-80 -100,-80 -70,-60 L-70,-40 C-120,-40 -170,-36 -200,-50Z" fill="#1a1e24" stroke="#8aa0b0" strokeWidth={3} />
      <path d="M100,-100 C130,-150 170,-150 190,-120 L180,-70 L120,-60Z" fill="#2a5aa0" stroke="#c8e0ff" strokeWidth={3} />
      <path d="M-30,-20 L40,-20 L30,30 L-20,30Z" fill="#3a4450" stroke="#8aa0b0" strokeWidth={3} />
      <path d="M-120,20 C-160,20 -220,10 -240,-10" stroke="#a8b8c8" strokeWidth={10} fill="none" strokeLinecap="round" />
    </g>
  ) : null;
/** Buzo (silueta humana con aletas) para la escala humana: 1,8 m. */
const Diver: React.FC<{x: number; y: number; s: number; t: number; k?: number}> = ({x, y, s, t, k = 1}) => {
  const kick = Math.sin(t * 3) * 0.25;
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) scale(${f1(s)}) rotate(-8)`} opacity={k}>
      <ellipse cx={70} cy={-6} rx={16} ry={14} fill="#0e161e" />
      <path d="M56,-8 C30,-18 -20,-18 -40,-6 C-20,8 30,10 56,4Z" fill="#141e28" />
      <rect x={-30} y={-26} width={56} height={14} rx={7} fill="#3a4a58" />
      <path d={`M-40,-6 L-78,${f1(-8 + kick * 20)} L-112,${f1(-20 + kick * 40)}`} stroke="#141e28" strokeWidth={12} fill="none" strokeLinecap="round" />
      <path d={`M-40,0 L-78,${f1(6 - kick * 20)} L-112,${f1(14 - kick * 40)}`} stroke="#141e28" strokeWidth={12} fill="none" strokeLinecap="round" />
      <path d={`M-112,${f1(-20 + kick * 40)} l-38,${f1(-14 + kick * 30)} l6,14Z M-112,${f1(14 - kick * 40)} l-38,${f1(10 - kick * 30)} l8,10Z`} fill="#e8c020" />
      <path d="M50,-4 L84,16 L96,10" stroke="#141e28" strokeWidth={9} fill="none" strokeLinecap="round" />
      <circle cx={78} cy={-10} r={6} fill="#8ad0f0" opacity={0.8} />
    </g>
  );
};

// ------------------------------------------------------------------ kril
/** Un kril (eufáusido) de perfil: cuerpo segmentado curvo, ojo negro, patas nadadoras y antenas. */
const Krill: React.FC<{x: number; y: number; s: number; a: number; t: number; i: number; lod: number}> = ({x, y, s, a, t, i, lod}) => {
  if (lod < 0.5 || s < 0.35) return <ellipse cx={f1(x)} cy={f1(y)} rx={f1(9 * s)} ry={f1(3.4 * s)} transform={`rotate(${f1(a)} ${f1(x)} ${f1(y)})`} fill="#f0906a" opacity={0.85} />;
  const k = Math.sin(t * 14 + i) * 2.5;
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(a)}) scale(${f1(s)})`}>
      <path d="M12,0 C8,-5 -6,-6 -14,-3 C-20,0 -22,4 -18,7 C-10,5 4,5 12,2Z" fill="#f2a080" opacity={0.92} />
      <path d="M-4,-4 L-4,5 M-9,-4 L-9,6 M1,-4 L1,4" stroke="#c86848" strokeWidth={0.8} />
      <circle cx={10} cy={-1.5} r={2.2} fill="#111" />
      <path d={`M2,4 l${f1(-1 + k * 0.3)},5 M-3,5 l${f1(-1 - k * 0.3)},5 M-8,5 l${f1(-1 + k * 0.3)},5`} stroke="#e88a68" strokeWidth={0.9} />
      <path d="M12,-2 q8,-6 16,-4 M12,-1 q9,-2 15,2" stroke="#f0b090" strokeWidth={0.7} fill="none" />
    </g>
  );
};

// ------------------------------------------------------------------ ballena en el mundo
type Placed = {x: number; y: number; s: number; dir: 1 | -1; angle: number; pose: BluePose};
const toWorld = (P: Placed, q: {x: number; y: number}) => {
  const lx = q.x * P.s * P.dir;
  const ly = q.y * P.s;
  const c = Math.cos(P.angle);
  const s = Math.sin(P.angle);
  return {x: P.x + lx * c - ly * s, y: P.y + lx * s + ly * c};
};
const swimPose = (t: number, extra: Partial<BluePose> = {}, rate = 1.15, amp = 0.75): BluePose => ({t, phase: t * rate * 2 * Math.PI * 0.32, amp, flip: 0.35, fv: 0.22, rim: 0.7, ...extra});

// ------------------------------------------------------------------ ESCENAS
type SceneOut = React.ReactNode;

/** Periodo ilustrativo del latido (s): constante hasta la inmersión y después cada vez más lento. La banda
 *  sonora (tools/audio/score_ballena_premium.py) usa exactamente el mismo calendario para los golpes. */
export const heartPeriod = (t: number) => (t < 19.6 ? 1.35 : lerp(1.35, 4.0, smoothstep(19.6, 25.5, t)));
const PH: number[] = [];
for (let i = 0, acc = 0; i <= 6000; i++) {
  PH.push(acc);
  acc += 0.01 / heartPeriod(i * 0.01);
}
/** Fase acumulada del latido (integral de 1/periodo): nunca retrocede aunque el ritmo cambie. */
export const heartPhase = (t: number) => {
  const x = clamp(t, 0, 59.99) * 100;
  const i = Math.floor(x);
  return lerp(PH[i], PH[i + 1], x - i);
};
/** Pulso cardíaco ilustrativo (latido doble). */
const beatAt = (t: number) => {
  const ph = heartPhase(t) % 1;
  const p = Math.exp(-Math.pow((ph - 0.04) / 0.035, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.16) / 0.04, 2));
  return {ph, p};
};

function scene1(t: number, detail: number): SceneOut {
  // corazón latiendo desde el primer fotograma; acercamiento lento; comparación con la motocicleta; ECG
  const {p} = beatAt(t);
  const zoom = lerp(1.0, 1.12, ease(clamp(t / 6)));
  const hx = lerp(540, 380, ease(clamp((t - 1.2) / 1.2)));
  const hy = lerp(860, 800, ease(clamp((t - 1.2) / 1.2)));
  const motoK = clamp((t - 1.3) / 0.6) * clamp((6.4 - t) / 0.4);
  const cam: Cam = drift({x: 0, y: 0, zoom: 1, roll: 0}, t, 0.6);
  const ecgK = win(t, 3.2, 6.3, 0.4);
  // ECG: línea plana larga con pocas espigas (latido lento)
  const ecg = (() => {
    let d = '';
    const x0 = 110;
    const x1 = 970;
    for (let x = x0; x <= x1; x += 6) {
      const u = (x - x0) / (x1 - x0);
      const tt = u * 4 - t * 0.9;
      const ph = ((tt % 1) + 1) % 1;
      const spike = ph > 0.5 && ph < 0.56 ? Math.sin(((ph - 0.5) / 0.06) * Math.PI) * -90 + (ph > 0.53 ? 120 * Math.sin(((ph - 0.53) / 0.03) * Math.PI) * 0.3 : 0) : 0;
      d += `${d ? 'L' : 'M'}${x} ${f1(1370 + spike)}`;
    }
    return d;
  })();
  return (
    <g>
      <defs>
        <radialGradient id="s1-bg" cx="0.45" cy="0.42" r="0.8">
          <stop offset="0" stopColor="#3a0c14" />
          <stop offset="0.5" stopColor="#14040a" />
          <stop offset="1" stopColor="#040104" />
        </radialGradient>
        <radialGradient id="s1-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff5060" stopOpacity={0.5} />
          <stop offset="1" stopColor="#ff5060" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#s1-bg)" />
      {/* partículas de sangre en suspensión (paralaje) */}
      <g transform={layerT(cam, 0.6)}>
        {Array.from({length: Math.round(40 + 60 * detail)}, (_, i) => {
          const x = ((hash1(i * 3) * 1400 + t * (20 + hash1(i) * 40)) % 1400) - 160;
          const y = ((hash1(i * 7) * 2200 + Math.sin(t + i) * 20) % 2200) - 140;
          return <ellipse key={i} cx={f1(x)} cy={f1(y)} rx={6 + hash1(i * 5) * 8} ry={3 + hash1(i * 9) * 3} fill="#c83040" opacity={0.15 + 0.2 * hash1(i * 11)} />;
        })}
      </g>
      {/* ondas luminosas de cada latido */}
      {[0, 1, 2].map((k) => {
        const tb = (heartPhase(t) + 0.96 - k * 0.33) % 1;
        return <circle key={k} cx={hx} cy={hy} r={180 + tb * 520} fill="none" stroke="#ff6878" strokeWidth={6 - tb * 5} opacity={(1 - tb) * 0.35} />;
      })}
      <circle cx={hx} cy={hy} r={420} fill="url(#s1-glow)" opacity={0.5 + p * 0.5} />
      <g transform={`translate(${f1(hx)} ${f1(hy)}) scale(${f1(2.55 * zoom * (1 + p * 0.06))}) rotate(-8)`}>
        <HeartShape glow={p * 0.8} />
      </g>
      {/* flujo en los grandes vasos */}
      <g transform={`translate(${f1(hx)} ${f1(hy)}) scale(${f1(2.55 * zoom)}) rotate(-8)`} opacity={0.8}>
        <path d="M-14,-56 C-24,-150 70,-178 96,-110 C104,-86 102,-60 98,-30" stroke="#ffe0d8" strokeWidth={5} fill="none" strokeDasharray="10 34" strokeDashoffset={f1(-t * 120)} />
        <path d="M6,-52 C10,-104 40,-128 82,-122" stroke="#e0e8ff" strokeWidth={4} fill="none" strokeDasharray="8 30" strokeDashoffset={f1(-t * 90)} />
      </g>
      <Motorcycle x={lerp(1250, 820, ease(clamp((t - 1.3) / 1.1)))} y={1110} s={1.05} k={motoK} />
      <Label x={820} y={950} k={motoK * clamp((t - 2) / 0.4)} text="≈ MOTOCICLETA" size={36} color="#cfe6ff" />
      <Fact y={360} k={win(t, 1.6, 4.0, 0.4)} small="PESO DEL CORAZÓN (ESTIMACIÓN)" big="≈ 319 kg" note="modelo para una ballena de 70 t · Goldbogen et al., PNAS 2019" />
      <Fact y={360} k={win(t, 3.9, 6.6, 0.4)} small="MÍNIMO REGISTRADO EN INMERSIÓN" big="2 LATIDOS / MIN" note="típico en inmersión: 4–8 · Goldbogen et al., PNAS 2019" color="#ff8a8a" />
      <g opacity={ecgK}>
        <path d={ecg} stroke="#ff4a5a" strokeWidth={5} fill="none" opacity={0.9} />
        <path d={ecg} stroke="#ffd0d4" strokeWidth={1.6} fill="none" />
      </g>
    </g>
  );
}

/** Ballena "estándar" del documental, nadando hacia la izquierda (dir −1 → hocico a la derecha del local). */
function whaleScene(t: number, P: Placed, cam: Cam, opts: {depth: number; rays?: number; detail: number; children?: React.ReactNode; back?: React.ReactNode; surface?: number}) {
  return (
    <g>
      <Ocean cam={cam} t={t} depth={opts.depth} rays={opts.rays ?? 1} detail={opts.detail} surface={opts.surface} />
      <g transform={layerT(cam, 1)}>
        {opts.back}
        {/* sombra suave proyectada en la niebla bajo la ballena */}
        <ellipse cx={P.x - P.dir * 1200 * P.s} cy={P.y + 420 * P.s} rx={1500 * P.s} ry={120 * P.s} fill="#000814" opacity={0.18 * (1 - opts.depth * 0.5)} />
        <BlueWhale pose={P.pose} uid="bw" x={P.x} y={P.y} scale={P.s} dir={P.dir} angle={P.angle} />
        {opts.children}
      </g>
    </g>
  );
}

function scene2(t: number, detail: number): SceneOut {
  // travelling hacia atrás desde el corazón (rayos X) hasta la ballena completa con un buzo como escala
  const u = clamp((t - 6.2) / 4.6);
  const pose = swimPose(t, {xray: 1 - smoothstep(0.25, 0.75, u), flow: 0.6, beat: heartPhase(t), tone: 0.05, caustic: 0.6, detail});
  const P: Placed = {x: 200 + (t - 6.2) * 60, y: 0, s: 1, dir: 1, angle: lerp(-0.04, -0.34, ease(clamp((t - 7.2) / 3.4))) + Math.sin(t * 0.4) * 0.015, pose};
  const g = blueGeo(pose);
  const heart = toWorld(P, bluePoint(g, 0.29, 0.38));
  const mid = toWorld(P, bluePoint(g, 0.5, 0));
  const cam0: Cam = {x: heart.x, y: heart.y, zoom: 2.3, roll: 0};
  const cam1: Cam = {x: mid.x - 40, y: mid.y - 60, zoom: 0.44, roll: -0.03};
  const e = ease(u);
  const cam = drift({x: lerp(cam0.x, cam1.x, e), y: lerp(cam0.y, cam1.y, e), zoom: Math.exp(lerp(Math.log(cam0.zoom), Math.log(cam1.zoom), e)), roll: lerp(0, -0.03, e)}, t, 1);
  const head = toWorld(P, bluePoint(g, 0.02, -1.2));
  const sc = win(t, 8.6, 11.6, 0.5);
  return (
    <g>
      {whaleScene(t, P, cam, {
        depth: 0.25,
        detail,
        children: (
          <g>
            <Diver x={head.x - 380} y={head.y - 330} s={0.72} t={t} k={clamp((t - 7.6) / 0.6)} />
          </g>
        ),
      })}
      <Foreground t={t} depth={0.25} />
      <Label x={540} y={430} k={sc} text="EL ANIMAL MÁS GRANDE" size={50} color="#ffd23f" />
      <Label x={540} y={490} k={sc} text="QUE HA EXISTIDO" size={40} color="#ffffff" />
      <Label x={540} y={1330} k={win(t, 8.9, 11.6, 0.4)} text="BUZO ≈ 1,8 m · ESCALA HUMANA" size={30} color="#cfeaff" />
      <Label x={540} y={1378} k={win(t, 9.3, 11.6, 0.4)} text="LONGITUD: HASTA ~33 m (NOAA)" size={30} color="#cfeaff" />
    </g>
  );
}

function scene3(t: number, detail: number): SceneOut {
  // transparencia gradual; cámara orbital simulada (giro + escorzo vertical + paralaje)
  const u = clamp((t - 11.3) / 4.2);
  const pose = swimPose(t, {xray: smoothstep(0.05, 0.5, u), flow: 0.3, beat: heartPhase(t), caustic: 0.4, detail}, 1.0, 0.6);
  const orbit = Math.sin(u * Math.PI * 0.9 - 0.2);
  const P: Placed = {x: 0, y: 0, s: 1, dir: 1, angle: -0.42 + orbit * 0.06, pose};
  const g = blueGeo(pose);
  const c0 = toWorld(P, bluePoint(g, 0.36, 0));
  const cam = drift({x: c0.x + orbit * 160, y: c0.y + 40, zoom: lerp(0.62, 0.78, ease(u)), roll: orbit * 0.05}, t, 1);
  const sq = 1 - 0.12 * Math.abs(orbit); // escorzo vertical: el plano de la ballena gira respecto a la cámara
  const pts = {
    heart: toWorld(P, bluePoint(g, 0.29, 0.38)),
    lung: toWorld(P, bluePoint(g, 0.34, -0.35)),
    stom: toWorld(P, bluePoint(g, 0.47, 0.25)),
    spine: toWorld(P, bluePoint(g, 0.62, -0.35)),
  };
  const scr = (q: {x: number; y: number}) => {
    const z = cam.zoom;
    const dx = (q.x - cam.x) * z;
    const dy = (q.y - cam.y) * z * sq;
    const co = Math.cos(cam.roll);
    const si = Math.sin(cam.roll);
    return {x: W / 2 + dx * co - dy * si, y: H / 2 + dx * si + dy * co};
  };
  return (
    <g>
      <Ocean cam={cam} t={t} depth={0.35} detail={detail} />
      <g transform={`translate(${W / 2} ${H / 2}) scale(1 ${f1(sq)}) translate(${-W / 2} ${-H / 2})`}>
        <g transform={layerT(cam, 1)}>
          <BlueWhale pose={pose} uid="bw" x={P.x} y={P.y} scale={1} dir={P.dir} angle={P.angle} />
        </g>
      </g>
      <Foreground t={t} depth={0.35} />
      <Callout from={scr(pts.heart)} to={{x: 1010, y: 1250}} k={clamp((t - 12.6) / 0.6)} text="CORAZÓN" color="#ff8a8a" />
      <Callout from={scr(pts.lung)} to={{x: 1010, y: 600}} k={clamp((t - 13.2) / 0.6)} text="PULMONES" color="#ffc0c8" />
      <Callout from={scr(pts.stom)} to={{x: 70, y: 1250}} k={clamp((t - 13.8) / 0.6)} text="ESTÓMAGO" color="#ffe0b0" />
      <Callout from={scr(pts.spine)} to={{x: 70, y: 600}} k={clamp((t - 14.3) / 0.6)} text="COLUMNA" color="#f4ecd8" />
      <Label x={540} y={430} k={win(t, 11.6, 15.6, 0.4)} text="MAQUINARIA BIOLÓGICA" size={46} color="#ffd23f" />
      <Label x={540} y={1440} k={win(t, 12.2, 15.6, 0.4)} text="ESQUEMA EDUCATIVO SIMPLIFICADO" size={22} color="#b8d4e8" weight={700} />
    </g>
  );
}

function scene4(t: number, detail: number): SceneOut {
  // flujo ilustrativo y descenso: oscurecimiento y contador cardíaco (valores de Goldbogen et al. 2019)
  const dive = smoothstep(19.6, 25.5, t);
  const pose = swimPose(t, {xray: 1, flow: 1 - dive * 0.6, beat: heartPhase(t), tone: dive * 0.55, caustic: 0.4 * (1 - dive), detail}, 1.0, 0.65);
  const P: Placed = {x: (t - 15.5) * 120, y: dive * 2600, s: 1, dir: 1, angle: 0.04 + dive * 0.4, pose};
  const g = blueGeo(pose);
  const heart = toWorld(P, bluePoint(g, 0.29, 0.38));
  const mid = toWorld(P, bluePoint(g, 0.42, 0));
  // primero seguimiento del corazón (flujo), después plano medio del descenso
  const k1 = ease(clamp((t - 18.6) / 1.6));
  const cam = drift({x: lerp(heart.x + 60, mid.x - 120, k1), y: lerp(heart.y - 40, mid.y + 100, k1), zoom: lerp(1.45, 0.55, k1), roll: dive * 0.1}, t, 1);
  // contador: tras la superficie ≈ 30, en inmersión 8 → 4 → 2 (mínimo registrado)
  const bpm = t < 19.8 ? null : t < 21.6 ? 8 : t < 23.4 ? 4 : 2;
  const labelBpm = bpm === null ? '' : `${bpm}`;
  const meterK = win(t, 19.8, 26.8, 0.4);
  const depthM = Math.round(dive * 300);
  return (
    <g>
      <Ocean cam={cam} t={t} depth={0.3 + dive * 0.65} rays={1 - dive} detail={detail} />
      <g transform={layerT(cam, 1)}>
        <BlueWhale pose={pose} uid="bw" x={P.x} y={P.y} scale={1} dir={P.dir} angle={P.angle} />
      </g>
      <Foreground t={t} depth={dive} />
      <Label x={540} y={430} k={win(t, 15.9, 19.4, 0.4)} text="LA SANGRE RECORRE TODO SU CUERPO" size={38} color="#ffd23f" />
      <Label x={540} y={1440} k={win(t, 15.9, 19.4, 0.4)} text="FLUJO ILUSTRATIVO" size={22} color="#b8d4e8" weight={700} />
      {meterK > 0.01 && (
        <g opacity={meterK}>
          <rect x={90} y={330} width={900} height={250} rx={30} fill="#02080e" opacity={0.75} stroke="#ff6a7a" strokeOpacity={0.55} strokeWidth={2.5} />
          <Label x={540} y={392} k={1} text="FRECUENCIA CARDÍACA EN INMERSIÓN" size={28} color="#ffd0d4" weight={800} />
          <Label x={470} y={500} k={1} text={labelBpm} size={110} color="#ff6a7a" anchor="end" />
          <Label x={500} y={500} k={1} text="LATIDOS / MIN" size={40} color="#ffffff" anchor="start" />
          <Label x={540} y={556} k={1} text={bpm === 2 ? 'MÍNIMO REGISTRADO · Goldbogen et al. 2019' : 'TÍPICO EN INMERSIÓN: 4–8 · Goldbogen et al. 2019'} size={22} color="#b8d4e8" weight={700} />
          {/* indicador de descenso (ilustrativo, sin escala real de profundidad) */}
          <path d="M1010,640 L1010,1300" stroke="#ffffff" strokeWidth={3} opacity={0.3} />
          <circle cx={1010} cy={640 + dive * 660} r={12} fill="#ffd23f" />
          <Label x={990} y={1340} k={1} text="DESCENSO" size={20} color="#cfeaff" anchor="end" weight={800} />
          <text x={0} y={0} opacity={0}>{depthM}</text>
        </g>
      )}
      <Label x={540} y={1440} k={win(t, 20, 26.4, 0.4)} text="MENOS LATIDOS = AHORRO DE OXÍGENO" size={30} color="#ffd23f" />
    </g>
  );
}

function scene5(t: number, detail: number): SceneOut {
  // transición macro → micro: fibras musculares estriadas con mioglobina que fija oxígeno (conceptual)
  const u = clamp((t - 26.44) / 6.06);
  const zoomIn = ease(clamp((t - 26.44) / 1.4));
  const rot = -0.35 + u * 0.12;
  const n = Math.round(6 + 3 * detail);
  return (
    <g>
      <defs>
        <radialGradient id="s5-bg" cx="0.5" cy="0.45" r="0.8">
          <stop offset="0" stopColor="#4a1420" />
          <stop offset="1" stopColor="#120408" />
        </radialGradient>
        <linearGradient id="s5-fib" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a2232" />
          <stop offset="0.4" stopColor="#c85060" />
          <stop offset="0.6" stopColor="#d86272" />
          <stop offset="1" stopColor="#5a1622" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#s5-bg)" />
      <g transform={`translate(540 960) scale(${f1(lerp(3.2, 1, zoomIn))}) rotate(${f1((rot * 180) / Math.PI)}) translate(-540 -960)`} opacity={zoomIn}>
        {Array.from({length: n}, (_, i) => {
          const y = 560 + i * (800 / n) + Math.sin(t * 0.6 + i) * 8;
          const h = 800 / n - 18;
          return (
            <g key={i}>
              <rect x={-400} y={y} width={1900} height={h} rx={h / 2} fill="url(#s5-fib)" stroke="#2a0810" strokeWidth={3} />
              {/* estrías (sarcómeros) */}
              {Array.from({length: 46}, (_, j) => {
                const x = -400 + j * 42 + ((t * 6) % 42);
                return <path key={j} d={`M${f1(x)},${f1(y + 6)} L${f1(x)},${f1(y + h - 6)}`} stroke={j % 2 ? '#5a1420' : '#f0a0a8'} strokeWidth={j % 2 ? 5 : 2} opacity={0.45} />;
              })}
            </g>
          );
        })}
        {/* moléculas de mioglobina: cinta plegada con grupo hemo; el O2 se une y se libera */}
        {Array.from({length: Math.round(10 + 8 * detail)}, (_, i) => {
          const x = 120 + hash1(i * 3) * 840 + Math.sin(t * 0.8 + i) * 20;
          const y = 600 + hash1(i * 7) * 720 + Math.cos(t * 0.7 + i) * 16;
          const bound = ((t * 0.5 + hash1(i * 11)) % 1) < 0.6;
          const ox = bound ? 0 : 40 + ((t * 0.5 + hash1(i * 11)) % 1) * 100;
          return (
            <g key={i} transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(hash1(i) * 360 + t * 10)})`}>
              <path d="M-26,-4 C-30,-26 -6,-30 2,-16 C10,-30 32,-22 26,-2 C34,14 16,30 0,20 C-14,32 -34,16 -26,-4Z" fill="#7a2a7a" stroke="#d8a0e0" strokeWidth={2.5} opacity={0.9} />
              <path d="M-16,-6 C-6,-16 8,-12 12,0 C8,10 -6,12 -14,4" stroke="#e8c0f0" strokeWidth={3} fill="none" opacity={0.7} />
              <rect x={-6} y={-6} width={12} height={12} rx={2} fill="#c83030" stroke="#ffd0a0" strokeWidth={1.5} />
              <g transform={`translate(${f1(ox)} ${f1(-ox * 0.4)})`} opacity={bound ? 1 : 1 - (ox - 40) / 100}>
                <circle cx={-6} cy={-18} r={7} fill="#ff3a3a" stroke="#fff" strokeWidth={1.5} />
                <circle cx={6} cy={-18} r={7} fill="#ff3a3a" stroke="#fff" strokeWidth={1.5} />
              </g>
            </g>
          );
        })}
      </g>
      {/* iris de transición macro → micro */}
      {t < 27.6 && <circle cx={540} cy={960} r={lerp(1400, 0, clamp((t - 26.44) / 1.1))} fill="none" stroke="#000" strokeWidth={lerp(0, 2600, clamp((t - 26.44) / 1.1)) * (1 - clamp((t - 27.1) / 0.5))} opacity={0.0} />}
      <Label x={540} y={430} k={win(t, 27.0, 32.6, 0.4)} text="MIOGLOBINA" size={64} color="#ffd23f" />
      <Label x={540} y={488} k={win(t, 27.4, 32.6, 0.4)} text="ALMACENA OXÍGENO EN EL MÚSCULO" size={30} color="#ffffff" />
      <g opacity={win(t, 28.2, 32.6, 0.4)}>
        <circle cx={300} cy={1390} r={10} fill="#ff3a3a" stroke="#fff" strokeWidth={2} />
        <circle cx={318} cy={1390} r={10} fill="#ff3a3a" stroke="#fff" strokeWidth={2} />
        <Label x={340} y={1400} k={1} text="OXÍGENO (O₂)" size={26} color="#ffd0d0" anchor="start" />
        <path d="M640,1380 C636,1370 650,1366 654,1376 C660,1366 674,1372 670,1384 C674,1396 660,1402 654,1394 C646,1400 634,1392 640,1380Z" fill="#7a2a7a" stroke="#d8a0e0" strokeWidth={2} />
        <Label x={684} y={1400} k={1} text="MIOGLOBINA" size={26} color="#e8c0f0" anchor="start" />
      </g>
      <Label x={540} y={1450} k={win(t, 28.6, 32.6, 0.4)} text="REPRESENTACIÓN CONCEPTUAL · NO A ESCALA" size={22} color="#e8c8d0" weight={700} />
    </g>
  );
}

/** Banco de kril en el mundo. `pull` atrae hacia `mouth` a los que están cerca (engullida). */
function krillSwarm(t: number, cx: number, cy: number, rx: number, ry: number, n: number, lod: number, mouth?: {x: number; y: number; r: number; pull: number; eaten: number}) {
  return Array.from({length: n}, (_, i) => {
    const a0 = hash1(i * 1.7) * Math.PI * 2;
    const r0 = Math.sqrt(hash1(i * 2.3));
    let x = cx + Math.cos(a0 + t * 0.05 * (hash1(i) - 0.5)) * rx * r0 + Math.sin(t * 0.9 + i) * 14;
    let y = cy + Math.sin(a0) * ry * r0 + Math.cos(t * 0.8 + i * 1.3) * 12;
    let s = 1.5 + hash1(i * 5) * 1.4;
    let vis = 1;
    if (mouth && mouth.pull > 0) {
      const dx = mouth.x - x;
      const dy = mouth.y - y;
      const d = Math.hypot(dx, dy);
      const reach = mouth.r * 2.2;
      if (d < reach) {
        const k = mouth.pull * Math.pow(1 - d / reach, 0.6);
        x += dx * k;
        y += dy * k;
        if (mouth.eaten > 0 && d < reach) vis = 1 - mouth.eaten * (1 - d / reach) * 1.6;
      }
    }
    if (vis <= 0.02) return null;
    const a = Math.sin(t * 2 + i) * 20 + (hash1(i * 3) > 0.5 ? 0 : 180);
    return (
      <g key={i} opacity={clamp(vis)}>
        <Krill x={x} y={y} s={s} a={a} t={t} i={i} lod={lod} />
      </g>
    );
  });
}

function scene6(t: number, detail: number): SceneOut {
  // banco de kril, aproximación, apertura de la boca, expansión de la garganta, turbulencias
  const jaw = smoothstep(35.5, 36.6, t) * (1 - smoothstep(40.3, 41.6, t));
  const gulp = smoothstep(36.2, 39.6, t) * (1 - 0.25 * smoothstep(41.6, 43, t));
  const pose = swimPose(t, {jaw, gulp, caustic: 0.7, tone: 0.08, detail, flip: 0.6}, lerp(1.1, 0.5, gulp), lerp(0.7, 0.35, gulp));
  // la ballena entra en el banco y frena al engullir (lunge)
  const travel = 1900 * ease(clamp((t - 32.5) / 6.5)) + 300 * ease(clamp((t - 39) / 3.8));
  const P: Placed = {x: -600 + travel, y: 120 - jaw * 60, s: 1, dir: 1, angle: -0.04 - jaw * 0.12, pose};
  const g = blueGeo(pose);
  const mouthLocal = {x: (g.lip[4].x + g.jawTop[4].x) / 2, y: (g.lip[4].y + g.jawTop[4].y) / 2};
  const mouth = toWorld(P, mouthLocal);
  const head = toWorld(P, bluePoint(g, 0.12, 0));
  const camK = ease(clamp((t - 34.8) / 1.6));
  const cam = drift({x: lerp(1000, head.x - 200, camK), y: lerp(-40, head.y + 80, camK), zoom: lerp(0.5, 0.72, camK), roll: -0.02}, t, 1.2);
  const lod = detail * (cam.zoom > 0.6 ? 1 : 0.4);
  const n = Math.round(150 + 230 * detail);
  const eaten = smoothstep(39.2, 41.2, t);
  return (
    <g>
      <Ocean cam={cam} t={t} depth={0.22} detail={detail} />
      <g transform={layerT(cam, 0.75)} opacity={0.5}>{krillSwarm(t * 0.8, 1300, 200, 1400, 900, Math.round(n * 0.35), 0, undefined)}</g>
      <g transform={layerT(cam, 1)}>
        {krillSwarm(t, 1700, 60, 1000, 640, n, lod, {x: mouth.x, y: mouth.y, r: 520 * jaw + 100, pull: jaw * 0.85, eaten})}
        <BlueWhale pose={pose} uid="bw" x={P.x} y={P.y} scale={1} dir={P.dir} angle={P.angle} />
        {krillSwarm(t + 7, 1500, 140, 700, 420, Math.round(n * 0.18), lod, {x: mouth.x, y: mouth.y, r: 520 * jaw + 100, pull: jaw * 0.95, eaten})}
        {/* turbulencias: remolinos y burbujas alrededor de la boca */}
        {jaw > 0.05 &&
          Array.from({length: 7}, (_, i) => {
            const r = 60 + i * 34 + ((t * 80) % 34);
            return <path key={i} d={`M${f1(mouth.x + r)},${f1(mouth.y)} A${f1(r)},${f1(r * 0.6)} 0 1 1 ${f1(mouth.x + r * 0.2)},${f1(mouth.y - r * 0.6)}`} stroke="#e8fbff" strokeWidth={3} fill="none" opacity={0.18 * jaw * (1 - i / 7)} transform={`rotate(${f1(t * 60 + i * 40)} ${f1(mouth.x)} ${f1(mouth.y)})`} />;
          })}
        <Bubbles x={mouth.x} y={mouth.y} w={500} t={t} n={Math.round(18 + 22 * detail)} k={jaw} rise={340} />
      </g>
      <Foreground t={t} depth={0.2} />
      <Label x={540} y={430} k={win(t, 33.0, 35.4, 0.4)} text="BANCO DE KRIL" size={52} color="#ffb48a" />
      <Label x={540} y={430} k={win(t, 35.8, 42.6, 0.4)} text="LA GARGANTA SE EXPANDE" size={48} color="#ffd23f" />
      <Label x={540} y={1440} k={win(t, 36.6, 42.6, 0.4)} text="PLIEGUES VENTRALES" size={30} color="#ffffff" />
    </g>
  );
}

function scene7(t: number, detail: number): SceneOut {
  // detalle lateral de la boca: las barbas retienen el kril y el agua sale entre ellas; después plano general
  const close = 1 - smoothstep(46.4, 47.6, t);
  const gulp = lerp(0.75, 0.05, smoothstep(42.8, 47, t));
  const pose = swimPose(t, {jaw: 0.08 + 0.06 * Math.sin(t * 1.2) * close, gulp, caustic: 0.6, detail}, 0.9, 0.55);
  const P: Placed = {x: 0, y: 0, s: 1, dir: 1, angle: -0.03, pose};
  const g = blueGeo(pose);
  const head = toWorld(P, bluePoint(g, 0.1, 0.2));
  const mid = toWorld(P, bluePoint(g, 0.45, 0));
  const k = ease(1 - close);
  const cam = drift({x: lerp(head.x, mid.x - 100, k), y: lerp(head.y + 40, mid.y + 80, k), zoom: lerp(1.25, 0.46, k), roll: 0}, t, 1);
  // ventana de detalle (lupa) con las barbas en sección: el agua atraviesa, el kril queda retenido
  const lens = win(t, 43.2, 47.0, 0.5);
  const microK = win(t, 48.4, 53.2, 0.5);
  return (
    <g>
      <Ocean cam={cam} t={t} depth={0.25} detail={detail} />
      <g transform={layerT(cam, 1)}>
        <BlueWhale pose={pose} uid="bw" x={P.x} y={P.y} scale={1} dir={P.dir} angle={P.angle} />
        {/* agua expulsada por los lados de la boca */}
        {close > 0.05 &&
          Array.from({length: 16}, (_, i) => {
            const ph = (t * 0.9 + i / 16) % 1;
            const base = toWorld(P, g.lip[Math.round(4 + (i % 6) * 1.2)]);
            return <path key={i} d={`M${f1(base.x)},${f1(base.y + 10)} q${f1(30 + ph * 60)},${f1(30 + ph * 80)} ${f1(60 + ph * 160)},${f1(60 + ph * 200)}`} stroke="#e8fbff" strokeWidth={4} fill="none" opacity={0.4 * close * Math.sin(Math.PI * ph)} />;
          })}
      </g>
      <Foreground t={t} depth={0.25} />
      {lens > 0.01 && (
        <g opacity={lens}>
          <defs>
            <clipPath id="s7-lens">
              <circle cx={540} cy={760} r={330} />
            </clipPath>
          </defs>
          <circle cx={540} cy={760} r={338} fill="#02101c" stroke="#ffd23f" strokeWidth={5} />
          <g clipPath="url(#s7-lens)">
            <rect x={200} y={420} width={680} height={680} fill="#0a3a5a" />
            {/* barbas: placas queratinosas con flecos */}
            {Array.from({length: 11}, (_, i) => {
              const x = 250 + i * 60;
              return (
                <g key={i}>
                  <path d={`M${x},420 L${x + 22},420 L${x + 30},1000 L${x + 6},1040Z`} fill="#3a342a" stroke="#1a160e" strokeWidth={2} />
                  {Array.from({length: 18}, (_, j) => <path key={j} d={`M${x + 24 + j * 0.3},${460 + j * 32} q14,6 22,${f1(18 + Math.sin(t * 3 + j + i) * 4)}`} stroke="#8a7a60" strokeWidth={2} fill="none" opacity={0.8} />)}
                </g>
              );
            })}
            {/* el agua atraviesa el filtro (de izquierda a derecha) */}
            {Array.from({length: 22}, (_, i) => {
              const ph = (t * 0.7 + hash1(i)) % 1;
              const y = 450 + hash1(i * 3) * 620;
              const x = 160 + ph * 780;
              return <path key={`w${i}`} d={`M${f1(x)},${f1(y)} l60,${f1(Math.sin(i) * 6)}`} stroke="#bff0ff" strokeWidth={4} strokeLinecap="round" opacity={0.6 * Math.sin(Math.PI * ph)} />;
            })}
            {/* kril retenido a la izquierda de las barbas */}
            {Array.from({length: Math.round(14 + 10 * detail)}, (_, i) => (
              <Krill key={`k${i}`} x={226 + Math.sin(t * 2 + i) * 6 + hash1(i * 3) * 20} y={450 + hash1(i * 5) * 600 + Math.sin(t + i) * 6} s={3.2} a={80 + Math.sin(t * 2 + i) * 30} t={t} i={i} lod={1} />
            ))}
          </g>
          <Label x={540} y={1150} k={1} text="LAS BARBAS RETIENEN EL KRIL" size={38} color="#ffd23f" />
          <Label x={540} y={1200} k={1} text="EL AGUA ATRAVIESA EL FILTRO" size={30} color="#cfeaff" />
        </g>
      )}
      {microK > 0.01 && (
        <g opacity={microK}>
          <circle cx={800} cy={620} r={190} fill="#062a44" stroke="#ffb48a" strokeWidth={4} />
          <Krill x={800} y={620} s={9} a={-10} t={t} i={3} lod={1} />
          <Label x={800} y={860} k={1} text="KRIL" size={40} color="#ffb48a" />
          <Label x={540} y={430} k={1} text="EL MÁS GRANDE COME DIMINUTOS" size={40} color="#ffd23f" />
        </g>
      )}
    </g>
  );
}

function scene8(t: number, detail: number): SceneOut {
  // la ballena asciende hacia la luz; rayos, burbujas; alejamiento; marca y llamada a seguirnos
  const u = clamp((t - 53) / 4.6);
  const pose = swimPose(t, {caustic: 1, rim: 1, detail, tone: 0}, 0.9, 0.7);
  const P: Placed = {x: u * 500, y: -u * 900, s: 1, dir: 1, angle: -0.62 - u * 0.08, pose};
  const g = blueGeo(pose);
  const mid = toWorld(P, bluePoint(g, 0.35, 0));
  const cam = drift({x: mid.x, y: mid.y + 200 - u * 200, zoom: lerp(0.55, 0.36, ease(u)), roll: 0.03}, t, 1);
  const head = toWorld(P, bluePoint(g, 0.05, -1));
  return (
    <g>
      {whaleScene(t, P, cam, {depth: 0.02, rays: 1.3, detail, surface: 1, children: <Bubbles x={head.x} y={head.y} w={300} t={t} n={Math.round(20 + 20 * detail)} k={1} rise={700} />})}
      <Foreground t={t} depth={0} />
      <Label x={540} y={1300} k={win(t, 55.2, 60, 0.5)} text="SÍGUENOS" size={84} color="#ffd23f" />
      <Label x={540} y={1370} k={win(t, 55.5, 60, 0.5)} text="PARA DESCUBRIR MÁS SECRETOS" size={30} color="#ffffff" />
    </g>
  );
}

const RENDER = [scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8];

// ------------------------------------------------------------------ subtítulos (tiempos medidos)
const EMPH = new Set(['corazón', 'motocicleta', 'dos', 'veces', 'minuto', 'cuerpo', 'animal', 'grande', 'maquinaria', 'biológica', 'sangre', 'profundidades', 'latidos', 'oxígeno', 'músculos', 'mioglobina', 'boca', 'sorprendente', 'pliegues', 'garganta', 'kril', 'barbas', 'filtro', 'diminutas', 'secretos', 'síguenos', 'gigantesco', 'gigantesco']);
const clean = (w: string) => w.toLowerCase().replace(/[¡!¿?.,;:]/g, '');
export type Cue = {start: number; end: number; lines: Word[][]};
export function buildCues(words: Word[], maxChars = 24): Cue[] {
  // bloques por frase (puntuación) → líneas de ≤ maxChars → bloques de ≤ 2 líneas
  const sentences: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w) => {
    cur.push(w);
    if (/[.!?,]$/.test(w.text) && cur.length >= 3) {
      sentences.push(cur);
      cur = [];
    }
  });
  if (cur.length) sentences.push(cur);
  const cues: Cue[] = [];
  sentences.forEach((s) => {
    const lines: Word[][] = [];
    let line: Word[] = [];
    let len = 0;
    s.forEach((w) => {
      if (len + w.text.length + (line.length ? 1 : 0) > maxChars && line.length) {
        lines.push(line);
        line = [];
        len = 0;
      }
      line.push(w);
      len += w.text.length + (line.length > 1 ? 1 : 0);
    });
    if (line.length) lines.push(line);
    for (let i = 0; i < lines.length; i += 2) {
      const ls = lines.slice(i, i + 2);
      cues.push({start: ls[0][0].start, end: ls[ls.length - 1][ls[ls.length - 1].length - 1].end, lines: ls});
    }
  });
  // cada bloque permanece hasta que empieza el siguiente (máx. +0,6 s)
  cues.forEach((c, i) => (c.end = Math.min(i < cues.length - 1 ? cues[i + 1].start : c.end + 0.6, c.end + 0.6)));
  return cues;
}
export const Subtitles: React.FC<{t: number; cues: Cue[]}> = ({t, cues}) => {
  const c = cues.find((q) => t >= q.start - 0.05 && t < q.end);
  if (!c) return null;
  const k = clamp((t - c.start + 0.05) / 0.12) * clamp((c.end - t) / 0.12);
  const size = 58;
  const y0 = 1600 - (c.lines.length - 1) * 70;
  return (
    <g opacity={k}>
      {c.lines.map((ln, li) => (
        <text key={li} x={540} y={y0 + li * 74} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={size} stroke="#000" strokeWidth={11} strokeLinejoin="round" style={{paintOrder: 'stroke'}}>
          {ln.map((w, wi) => {
            const active = t >= w.start && t < w.end + 0.05;
            const em = EMPH.has(clean(w.text));
            return (
              <tspan key={wi} fill={em ? '#ffd23f' : '#ffffff'} fillOpacity={t >= w.start - 0.02 ? 1 : 0.55}>
                {(wi ? ' ' : '') + w.text}
                {active ? '' : ''}
              </tspan>
            );
          })}
        </text>
      ))}
    </g>
  );
};

// ------------------------------------------------------------------ fotograma completo
export const CUES = buildCues(WORDS);
export function sceneIndex(t: number) {
  let i = 0;
  while (i < SCENES.length - 1 && t >= SCENES[i + 1].a) i++;
  return i;
}
/** SVG completo del instante t. `subs` permite usar subtítulos importados. */
export const FilmFrame: React.FC<{t: number; detail?: number; cues?: Cue[]; showSubs?: boolean; brand?: boolean; head?: React.ReactNode; svgRef?: React.Ref<SVGSVGElement>}> = ({t, detail = 1, cues = CUES, showSubs = true, brand = true, head, svgRef}) => {
  const i = sceneIndex(t);
  const s = SCENES[i];
  const XF = 0.6; // fundido entre escenas
  const into = t - s.a;
  const cur = RENDER[i](t, detail);
  const prev = i > 0 && into < XF ? RENDER[i - 1](t, detail) : null;
  const e = prev ? ease(clamp(into / XF)) : 1;
  // destello blanco en la transición macro/micro (4→5 y 5→6)
  const flash = (i === 4 || i === 5) && into < 0.5 ? (1 - into / 0.5) * 0.35 : 0;
  return (
    <svg ref={svgRef} width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" style={{display: 'block', width: '100%', height: '100%'}}>
      {head}
      <rect width={W} height={H} fill="#000" />
      {prev}
      <g opacity={e}>{cur}</g>
      {flash > 0 && <rect width={W} height={H} fill="#ffffff" opacity={flash} />}
      {brand && (
        <g opacity={t > 53 ? 1 : 0.55}>
          <text x={54} y={96} fontFamily={FONT} fontWeight={900} fontSize={t > 53 ? 30 : 22} letterSpacing={4} fill="#ffffff" stroke="#000" strokeWidth={4} style={{paintOrder: 'stroke'}}>
            MUNDO INSÓLITO
          </text>
          <text x={54} y={t > 53 ? 130 : 122} fontFamily={FONT} fontWeight={800} fontSize={t > 53 ? 20 : 16} letterSpacing={6} fill="#ffd23f" stroke="#000" strokeWidth={3} style={{paintOrder: 'stroke'}}>
            DOCUMENTALES
          </text>
        </g>
      )}
      {showSubs && <Subtitles t={t} cues={cues} />}
    </svg>
  );
};
export const _k = {mixColor, smoothPath, camAt, L};
export type {CamKey};
