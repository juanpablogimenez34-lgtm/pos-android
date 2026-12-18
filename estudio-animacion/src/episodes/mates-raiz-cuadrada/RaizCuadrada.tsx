// MUNDO INSÓLITO · MATEMÁTICAS — Ep. 1: «La raíz cuadrada sin calculadora» (1080×1920, 30 fps, ≈82,5 s).
// Motor original (engine/math, studio2/camera). Voz de Roque (ElevenLabs) sin modificar; cada animación se
// dispara con los tiempos de palabra MEDIDOS (data/words.json, faster-whisper). Nada se reparte a ojo.
// Matemática verificada: 24² = 576 · 25² = 625 · 20² = 400 · 30² = 900 · √50 ≈ 7,0711 (7,07² = 49,98).
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp, hash1, lerp} from '../../engine/math';
import {ensureFonts} from '../../engine/fonts';
import {W, H} from '../../studio2/camera';
import data from './data/words.json';

type Word = {text: string; start: number; end: number};
const WORDS = (data as {words: Word[]}).words;
export const RAIZ_DURATION = (data as {duration: number}).duration;
const FONT = "Montserrat, 'Arial Black', Arial, sans-serif";
const C = {bg: '#0b1626', grid: '#1b3350', chalk: '#f4f7fb', yellow: '#ffd23f', cyan: '#4fd6ff', pink: '#ff5d8f', green: '#5df59a', dim: '#8fb0cc'};
const f1 = (n: number) => (Number.isFinite(n) ? n : 0).toFixed(1);
const ease = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
const back = (u: number) => {
  const x = clamp(u);
  return 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
};
const norm = (s: string) => s.toLowerCase().replace(/[¿?¡!.,:;]/g, '');

/** Inicio medido de la n-ésima aparición de una palabra (o de una secuencia de palabras). */
export function at(phrase: string, n = 1, which: 'start' | 'end' = 'start'): number {
  const p = phrase.split(' ').map(norm);
  let k = 0;
  for (let i = 0; i + p.length <= WORDS.length; i++) {
    if (p.every((w, j) => norm(WORDS[i + j].text) === w)) {
      k++;
      if (k === n) return which === 'start' ? WORDS[i].start : WORDS[i + p.length - 1].end;
    }
  }
  throw new Error(`palabra no encontrada: ${phrase} #${n}`);
}
const K = {
  hookQ: at('calculadora', 1),
  hoy: at('hoy'),
  def: at('la raíz cuadrada de un número'),
  defMult: at('multiplicado'),
  defPrimero: at('primero', 1, 'end'),
  imagina: at('imagina'),
  casillas: at('casillas'),
  lado: at('su lado'),
  ladoTres: at('3', 1),
  poreso: at('por eso'),
  raiz9: at('3', 2),
  memoriza: at('memoriza'),
  squares: ['1', '4', '9', '16', '25', '36', '49', '64', '81', '100'].map((w, i) => at(w, w === '9' ? 3 : w === '4' ? 1 : w === '25' ? 1 : 1)),
  ahora: at('ahora'),
  truco: at('truco.'),
  cifra: at('cifra'),
  termina6: at('termina en 6'),
  cuatroOseis: at('en 4 o en 6'),
  cuadrado6: at('dan un cuadrado'),
  ademas: at('además'),
  v20: at('20'),
  v400: at('400'),
  v30: at('30'),
  v900: at('900'),
  asi: at('así que'),
  c24: at('24', 1),
  c26: at('26'),
  v25: at('25', 2),
  v625: at('625'),
  mayor: at('mayor'),
  entonces: at('entonces'),
  answer: at('24', 2),
  compruebalo: at('compruébalo'),
  m1: at('24', 3),
  m2: at('24', 4),
  m576: at('576', 4),
  ysi: at('y si'),
  r50: at('50'),
  entre78: at('7', 1),
  ocho: at('8'),
  cerca: at('cerca'),
  aprox: at('7,07'),
  siguenos: at('síguenos'),
};
// límites de escena (inicio de la primera palabra de cada bloque, con un pequeño adelanto para la transición)
const SC = [0, K.def - 0.35, K.imagina - 0.35, K.memoriza - 0.35, K.ahora - 0.35, at('576', 2) - 0.45, K.ademas - 0.3, K.v25 - 0.35, K.compruebalo - 0.35, K.ysi - 0.35, K.siguenos - 0.35, RAIZ_DURATION + 1];
export const RAIZ_SCENES = SC;

// ------------------------------------------------------------------ piezas
const T: React.FC<{x?: number; y: number; size: number; text: string; fill?: string; k?: number; w?: number; anchor?: 'start' | 'middle' | 'end'; ls?: number; stroke?: number}> = ({x = 540, y, size, text, fill = C.chalk, k = 1, w = 900, anchor = 'middle', ls = 0, stroke = 0.12}) =>
  k > 0.005 ? (
    <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={w} fontSize={size} fill={fill} opacity={clamp(k)} stroke="#000" strokeWidth={size * stroke} strokeLinejoin="round" style={{paintOrder: 'stroke'}} letterSpacing={ls}>
      {text}
    </text>
  ) : null;
/** Aparición con rebote desde un instante. */
const Pop: React.FC<{t: number; at: number; x: number; y: number; children: React.ReactNode; d?: number; out?: number}> = ({t, at: a, x, y, children, d = 0.35, out}) => {
  const u = (t - a) / d;
  if (u <= 0) return null;
  const s = back(u);
  const o = out !== undefined ? clamp((out - t) / 0.3) : 1;
  if (o <= 0) return null;
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(3)})`} opacity={clamp(u * 2) * o}>
      {children}
    </g>
  );
};
/** Símbolo de raíz cuadrada dibujado (trazo propio, no depende de la fuente). */
const Radical: React.FC<{x: number; y: number; h: number; w: number; color?: string; k?: number}> = ({x, y, h, w, color = C.chalk, k = 1}) => {
  const d = `M${x},${y + h * 0.55} L${x + h * 0.16},${y + h * 0.45} L${x + h * 0.36},${y + h} L${x + h * 0.62},${y} L${x + h * 0.62 + w},${y}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={h * 0.075} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(k)} />;
};
const Card: React.FC<{w: number; h: number; color?: string; fill?: string}> = ({w, h, color = C.cyan, fill = '#0f2238'}) => (
  <g>
    <rect x={-w / 2 + 6} y={-h / 2 + 10} width={w} height={h} rx={22} fill="#000" opacity={0.35} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={22} fill={fill} stroke={color} strokeWidth={4} />
  </g>
);
const Check: React.FC<{x: number; y: number; s: number; k: number}> = ({x, y, s, k}) => (
  <path d={`M${x - 30 * s},${y} l${22 * s},${24 * s} l${44 * s},${-52 * s}`} stroke={C.green} strokeWidth={12 * s} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(k)} />
);

/** Fondo: papel cuadriculado oscuro con símbolos flotando en paralaje y una luz que respira. */
const Board: React.FC<{t: number; hue?: string}> = ({t, hue = C.cyan}) => {
  const ox = (t * 6) % 60;
  const oy = (t * 3) % 60;
  return (
    <g>
      <defs>
        <radialGradient id="rc-bg" cx="0.5" cy="0.38" r="0.85">
          <stop offset="0" stopColor="#163052" />
          <stop offset="0.6" stopColor={C.bg} />
          <stop offset="1" stopColor="#050b14" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#rc-bg)" />
      <g opacity={0.55} transform={`translate(${f1(-ox)} ${f1(-oy)})`}>
        {Array.from({length: 21}, (_, i) => <path key={`v${i}`} d={`M${i * 60},0 L${i * 60},${H + 60}`} stroke={C.grid} strokeWidth={i % 5 ? 1.2 : 2.4} />)}
        {Array.from({length: 34}, (_, i) => <path key={`h${i}`} d={`M0,${i * 60} L${W + 60},${i * 60}`} stroke={C.grid} strokeWidth={i % 5 ? 1.2 : 2.4} />)}
      </g>
      {Array.from({length: 16}, (_, i) => {
        const sym = ['√', '×', '²', '=', '+', '÷', 'π', '%'][i % 8];
        const x = (hash1(i * 3) * 1200 + t * (8 + hash1(i) * 14)) % 1200 - 60;
        const y = (hash1(i * 7) * 2000 - t * (10 + hash1(i * 5) * 16) + 4000) % 2000 - 40;
        return (
          <text key={i} x={f1(x)} y={f1(y)} fontFamily={FONT} fontWeight={900} fontSize={40 + hash1(i * 11) * 60} fill={i % 3 ? hue : C.yellow} opacity={0.07 + 0.05 * hash1(i * 13)} transform={`rotate(${f1(Math.sin(t * 0.3 + i) * 12)} ${f1(x)} ${f1(y)})`}>
            {sym}
          </text>
        );
      })}
    </g>
  );
};

// ------------------------------------------------------------------ ESCENAS
function s1(t: number) {
  // gancho: √576 = ?  · sin calculadora
  const k = ease(clamp(t / 0.6));
  const q = 0.5 + 0.5 * Math.sin(t * 5);
  return (
    <g>
      <g transform={`translate(540 ${f1(760 - (1 - k) * 60)}) scale(${f1(0.85 + 0.15 * k)})`} opacity={k}>
        <Radical x={-330} y={-150} h={260} w={460} k={clamp(t / 0.8)} color={C.yellow} />
        <T x={-80} y={70} size={210} text="576" anchor="start" stroke={0.08} />
        <T x={0} y={340} size={150} text="= ?" fill={C.cyan} k={clamp((t - 0.5) / 0.3)} stroke={0.08} />
        <circle cx={150} cy={290} r={120 + q * 12} fill="none" stroke={C.cyan} strokeWidth={4} opacity={0.2 * clamp((t - 0.5) / 0.3)} />
      </g>
      {/* calculadora tachada */}
      <Pop t={t} at={K.hookQ} x={540} y={1260}>
        <rect x={-110} y={-150} width={220} height={300} rx={26} fill="#22344d" stroke={C.chalk} strokeWidth={6} />
        <rect x={-80} y={-120} width={160} height={70} rx={10} fill="#9fe3c0" />
        <T x={60} y={-70} size={40} text="576" fill="#0b1626" anchor="end" stroke={0} />
        {Array.from({length: 9}, (_, i) => <rect key={i} x={-80 + (i % 3) * 58} y={-30 + Math.floor(i / 3) * 56} width={44} height={42} rx={8} fill="#3a5576" />)}
        <path d="M-150,-170 L150,170" stroke={C.pink} strokeWidth={22} strokeLinecap="round" />
      </Pop>
      <Pop t={t} at={K.hoy} x={540} y={1490}>
        <g transform="rotate(-6)">
          <rect x={-310} y={-60} width={620} height={110} rx={18} fill="none" stroke={C.yellow} strokeWidth={8} />
          <T x={0} y={18} size={56} text="¡SIN CALCULADORA!" fill={C.yellow} stroke={0.1} />
        </g>
      </Pop>
    </g>
  );
}

function s2(t: number) {
  // definición: √n = r  si  r × r = n
  const a = K.def;
  return (
    <g>
      <T y={430} size={46} text="¿QUÉ ES LA RAÍZ CUADRADA?" fill={C.cyan} k={clamp((t - a) / 0.4)} ls={2} />
      <Pop t={t} at={a + 0.3} x={540} y={720}>
        <Card w={760} h={250} color={C.yellow} />
        <Radical x={-300} y={-80} h={150} w={130} color={C.yellow} />
        <T x={-125} y={40} size={110} text="n" anchor="start" stroke={0.05} />
        <T x={60} y={40} size={110} text="= r" anchor="start" stroke={0.05} fill={C.cyan} />
      </Pop>
      <Pop t={t} at={K.defMult} x={540} y={1060}>
        <Card w={760} h={250} color={C.cyan} />
        <T x={0} y={40} size={110} text="r × r = n" stroke={0.05} />
      </Pop>
      <T y={1250} size={40} text="un número multiplicado por sí mismo" fill={C.dim} k={clamp((t - K.defMult - 0.4) / 0.4)} w={800} stroke={0.08} />
    </g>
  );
}

function s3(t: number) {
  // cuadrado de 9 casillas → lado 3 → √9 = 3
  const side = 3;
  const cell = 170;
  const x0 = 540 - (side * cell) / 2;
  const y0 = 560;
  const tilesStart = K.imagina + 0.2;
  const tilesEnd = K.casillas + 0.5;
  return (
    <g>
      {Array.from({length: 9}, (_, i) => {
        const ti = lerp(tilesStart, tilesEnd, i / 8);
        const u = clamp((t - ti) / 0.3);
        if (u <= 0) return null;
        const cx = x0 + (i % 3) * cell + cell / 2;
        const cy = y0 + Math.floor(i / 3) * cell + cell / 2;
        const s = back(u);
        return (
          <g key={i} transform={`translate(${cx} ${cy}) scale(${s.toFixed(3)})`}>
            <rect x={-cell / 2 + 8} y={-cell / 2 + 8} width={cell - 16} height={cell - 16} rx={18} fill={i % 2 ? '#2a7fd4' : '#3fa0f0'} stroke={C.chalk} strokeWidth={4} />
            <T x={0} y={18} size={48} text={`${i + 1}`} fill="#ffffff" stroke={0.1} />
          </g>
        );
      })}
      {/* lado = 3 */}
      {t > K.lado && (
        <g opacity={clamp((t - K.lado) / 0.3)}>
          <path d={`M${x0},${y0 + side * cell + 40} L${x0 + side * cell},${y0 + side * cell + 40}`} stroke={C.yellow} strokeWidth={8} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp((t - K.lado) / 0.6)} />
          <path d={`M${x0},${y0 + side * cell + 22} l0,36 M${x0 + side * cell},${y0 + side * cell + 22} l0,36`} stroke={C.yellow} strokeWidth={8} />
          <Pop t={t} at={K.ladoTres} x={540} y={y0 + side * cell + 140}>
            <T x={0} y={20} size={96} text="3" fill={C.yellow} stroke={0.08} />
          </Pop>
          <path d={`M${x0 - 40},${y0} L${x0 - 40},${y0 + side * cell}`} stroke={C.yellow} strokeWidth={8} opacity={clamp((t - K.ladoTres) / 0.3)} />
          <T x={x0 - 70} y={y0 + (side * cell) / 2 + 30} size={80} text="3" fill={C.yellow} anchor="end" k={clamp((t - K.ladoTres) / 0.3)} stroke={0.08} />
        </g>
      )}
      <T x={540} y={y0 - 50} size={42} text="ÁREA = 9 CASILLAS" fill={C.cyan} k={clamp((t - K.casillas) / 0.3)} ls={2} />
      <Pop t={t} at={K.poreso + 0.4} x={540} y={1360}>
        <Card w={620} h={220} color={C.green} />
        <Radical x={-230} y={-70} h={130} w={80} color={C.green} />
        <T x={-70} y={40} size={110} text="9" anchor="start" stroke={0.05} />
        <T x={20} y={40} size={110} text="=" anchor="start" stroke={0.05} k={clamp((t - K.raiz9 + 0.3) / 0.2)} />
        <T x={130} y={40} size={110} text="3" anchor="start" stroke={0.05} fill={C.yellow} k={clamp((t - K.raiz9) / 0.2)} />
      </Pop>
    </g>
  );
}

function s4(t: number) {
  // los 10 cuadrados perfectos, cada tarjeta en el instante en que Roque dice su número
  return (
    <g>
      <T y={400} size={52} text="CUADRADOS PERFECTOS" fill={C.yellow} k={clamp((t - K.memoriza) / 0.3)} ls={2} />
      <T y={460} size={30} text="memorízalos" fill={C.dim} k={clamp((t - K.memoriza - 0.3) / 0.3)} w={800} stroke={0.08} />
      {K.squares.map((ts, i) => {
        const n = i + 1;
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 300 + col * 480;
        const y = 600 + row * 172;
        const hot = t >= ts && t < ts + 0.8;
        return (
          <Pop key={i} t={t} at={ts - 0.05} x={x} y={y}>
            <Card w={420} h={140} color={hot ? C.yellow : C.cyan} fill={hot ? '#2a2a12' : '#0f2238'} />
            <T x={-120} y={24} size={62} text={`${n}²`} fill={C.cyan} stroke={0.05} />
            <T x={0} y={24} size={56} text="=" stroke={0.05} fill={C.dim} />
            <T x={120} y={24} size={66} text={`${n * n}`} fill={hot ? C.yellow : C.chalk} stroke={0.05} />
          </Pop>
        );
      })}
    </g>
  );
}

function s5(t: number) {
  // EL TRUCO · si es cuadrado perfecto, mira la última cifra
  const k = clamp((t - K.truco) / 0.35);
  return (
    <g>
      <Pop t={t} at={K.truco - 0.1} x={540} y={640}>
        <g transform={`rotate(${f1(-4 + Math.sin(t * 3) * 1.5)})`}>
          <rect x={-380} y={-120} width={760} height={220} rx={30} fill={C.yellow} stroke="#000" strokeWidth={8} />
          <T x={0} y={40} size={120} text="EL TRUCO" fill="#0b1626" stroke={0} ls={4} />
        </g>
      </Pop>
      <T y={900} size={40} text="SI ES UN CUADRADO PERFECTO…" fill={C.cyan} k={clamp((t - at('si el número') - 0.1) / 0.3)} ls={1} />
      <g opacity={clamp((t - at('mira')) / 0.3)}>
        <T x={540} y={1180} size={200} text="57" anchor="end" stroke={0.06} />
        <T x={540} y={1180} size={200} text="6" anchor="start" fill={C.yellow} stroke={0.06} />
        <rect x={530} y={1010} width={150} height={210} rx={20} fill="none" stroke={C.yellow} strokeWidth={8} opacity={clamp((t - K.cifra) / 0.3)} />
        <T x={605} y={1310} size={36} text="ÚLTIMA CIFRA" fill={C.yellow} k={clamp((t - K.cifra) / 0.3)} />
      </g>
      {k < 0 && null}
    </g>
  );
}

const LAST = [0, 1, 4, 9, 6, 5, 6, 9, 4, 1]; // última cifra de d² para d = 0…9
function s6(t: number) {
  // tabla: qué cifras finales dan un cuadrado que termina en 6 → 4 o 6
  const hl = t >= K.cuatroOseis;
  return (
    <g>
      <T y={400} size={46} text="576 TERMINA EN 6" fill={C.chalk} k={clamp((t - SC[5] - 0.1) / 0.3)} />
      <T y={460} size={30} text="cifra final del número → cifra final de su cuadrado" fill={C.dim} k={clamp((t - K.termina6) / 0.3)} w={800} stroke={0.08} />
      {LAST.map((sq, d) => {
        const col = d < 5 ? 0 : 1;
        const row = d % 5;
        const x = col ? 760 : 320;
        const y = 600 + row * 150;
        const isHit = d === 4 || d === 6;
        const on = hl && isHit;
        const ti = K.termina6 + 0.2 + d * 0.12;
        return (
          <Pop key={d} t={t} at={ti} x={x} y={y}>
            <g opacity={hl && !isHit ? 0.35 : 1}>
              <Card w={400} h={120} color={on ? C.yellow : C.grid} fill={on ? '#2a2a12' : '#0f2238'} />
              <T x={-110} y={22} size={58} text={`…${d}`} fill={on ? C.yellow : C.chalk} stroke={0.05} />
              <T x={0} y={20} size={46} text="→" fill={C.dim} stroke={0} />
              <T x={110} y={22} size={58} text={`…${sq}`} fill={on ? C.yellow : sq === 6 ? C.yellow : C.cyan} stroke={0.05} />
            </g>
          </Pop>
        );
      })}
      <Pop t={t} at={K.cuadrado6} x={540} y={1440}>
        <T x={0} y={0} size={46} text="4² = 16 · 6² = 36" fill={C.yellow} />
        <T x={0} y={64} size={34} text="LA RAÍZ TERMINA EN 4 O EN 6" fill={C.chalk} w={800} />
      </Pop>
    </g>
  );
}

function s7(t: number) {
  // recta numérica 400 (20²) — 576 — 900 (30²) → candidatos 24 o 26
  const x0 = 140;
  const x1 = 940;
  const X = (v: number) => lerp(x0, x1, (v - 400) / 500);
  const y = 820;
  const lk = clamp((t - K.ademas) / 0.6);
  return (
    <g>
      <T y={430} size={48} text="¿ENTRE QUÉ DECENAS ESTÁ?" fill={C.cyan} k={clamp((t - K.ademas) / 0.3)} ls={1} />
      <path d={`M${x0 - 40},${y} L${lerp(x0 - 40, x1 + 40, ease(lk))},${y}`} stroke={C.chalk} strokeWidth={8} strokeLinecap="round" />
      <Pop t={t} at={K.v20} x={X(400)} y={y}>
        <circle r={18} fill={C.cyan} />
        <T x={0} y={-50} size={52} text="20²" fill={C.cyan} stroke={0.06} />
      </Pop>
      <Pop t={t} at={K.v400} x={X(400)} y={y}>
        <T x={0} y={90} size={58} text="400" stroke={0.06} />
      </Pop>
      <Pop t={t} at={K.v30} x={X(900)} y={y}>
        <circle r={18} fill={C.cyan} />
        <T x={0} y={-50} size={52} text="30²" fill={C.cyan} stroke={0.06} />
      </Pop>
      <Pop t={t} at={K.v900} x={X(900)} y={y}>
        <T x={0} y={90} size={58} text="900" stroke={0.06} />
      </Pop>
      <Pop t={t} at={at('576', 3)} x={X(576)} y={y}>
        <path d="M0,-26 L0,-120" stroke={C.yellow} strokeWidth={8} />
        <circle r={24} fill={C.yellow} stroke="#000" strokeWidth={4} />
        <T x={0} y={-140} size={70} text="576" fill={C.yellow} stroke={0.06} />
      </Pop>
      <T y={1060} size={40} text="LA RAÍZ ESTÁ ENTRE 20 Y 30" fill={C.chalk} k={clamp((t - K.v900 - 0.3) / 0.3)} w={800} />
      <T y={1180} size={40} text="Y TERMINA EN 4 O EN 6…" fill={C.dim} k={clamp((t - K.asi) / 0.3)} w={800} />
      <Pop t={t} at={K.c24} x={360} y={1380}>
        <Card w={300} h={200} color={C.yellow} />
        <T x={0} y={40} size={120} text="24" fill={C.yellow} stroke={0.05} />
      </Pop>
      <T x={540} y={1400} size={50} text="o" fill={C.dim} k={clamp((t - K.c24 - 0.2) / 0.2)} />
      <Pop t={t} at={K.c26} x={720} y={1380}>
        <Card w={300} h={200} color={C.yellow} />
        <T x={0} y={40} size={120} text="26" fill={C.yellow} stroke={0.05} />
      </Pop>
    </g>
  );
}

function s8(t: number) {
  // 25² = 625 > 576 → la raíz es la menor: 24 ✓
  const win = t >= K.answer;
  return (
    <g>
      <Pop t={t} at={K.v25 - 0.05} x={540} y={560}>
        <Card w={760} h={210} color={C.cyan} />
        <T x={-40} y={40} size={110} text="25² =" fill={C.cyan} anchor="end" stroke={0.05} />
        <T x={-10} y={40} size={110} text="625" anchor="start" stroke={0.05} k={clamp((t - K.v625) / 0.2)} />
      </Pop>
      <Pop t={t} at={K.mayor} x={540} y={830}>
        <T x={0} y={30} size={84} text="625 > 576" fill={C.pink} stroke={0.06} />
        <T x={0} y={100} size={36} text="se pasa: la raíz es menor que 25" fill={C.dim} w={800} stroke={0.08} />
      </Pop>
      {/* 24 y 26: el 26 se tacha, el 24 gana */}
      <g opacity={clamp((t - K.entonces) / 0.3)}>
        <g transform={`translate(${f1(lerp(360, 540, ease(clamp((t - K.answer) / 0.5))))} 1130) scale(${f1(win ? 1 + 0.35 * ease(clamp((t - K.answer) / 0.5)) : 1)})`}>
          <Card w={300} h={200} color={win ? C.green : C.yellow} />
          <T x={0} y={40} size={120} text="24" fill={win ? C.green : C.yellow} stroke={0.05} />
        </g>
        <g opacity={win ? 1 - clamp((t - K.answer) / 0.4) : 1} transform="translate(720 1130)">
          <Card w={300} h={200} color={C.yellow} />
          <T x={0} y={40} size={120} text="26" fill={C.yellow} stroke={0.05} />
          <path d="M-120,-80 L120,80" stroke={C.pink} strokeWidth={16} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp((t - K.entonces - 0.3) / 0.4)} />
        </g>
      </g>
      {win && (
        <g>
          <Radical x={250} y={1380} h={120} w={170} color={C.green} k={clamp((t - K.answer - 0.2) / 0.4)} />
          <T x={420} y={1480} size={96} text="576 = 24" anchor="start" fill={C.chalk} k={clamp((t - K.answer - 0.3) / 0.3)} stroke={0.06} />
        </g>
      )}
    </g>
  );
}

function s9(t: number) {
  // comprobación: 24 × 24 = 576 (multiplicación en columna)
  const rx = 700;
  const rows = [
    {y: 620, text: '24', at: K.m1 - 0.1},
    {y: 760, text: '× 24', at: K.m2 - 0.05},
    {y: 960, text: '96', at: K.m2 + 0.35, note: '24 × 4'},
    {y: 1100, text: '480', at: K.m2 + 0.75, note: '24 × 20'},
    {y: 1320, text: '576', at: K.m576 - 0.05, color: C.green},
  ];
  return (
    <g>
      <T y={430} size={50} text="¡COMPRUÉBALO!" fill={C.yellow} k={clamp((t - K.compruebalo) / 0.3)} ls={2} />
      {rows.map((r, i) => (
        <g key={i} opacity={clamp((t - r.at) / 0.25)} transform={`translate(0 ${f1((1 - ease(clamp((t - r.at) / 0.3))) * 30)})`}>
          <T x={rx} y={r.y} size={130} text={r.text} anchor="end" fill={r.color ?? C.chalk} stroke={0.05} />
          {r.note && <T x={rx + 40} y={r.y - 30} size={34} text={r.note} anchor="start" fill={C.dim} w={700} stroke={0.08} />}
        </g>
      ))}
      <path d={`M300,800 L${rx + 20},800`} stroke={C.chalk} strokeWidth={8} opacity={clamp((t - K.m2) / 0.3)} />
      <path d={`M300,1160 L${rx + 20},1160`} stroke={C.chalk} strokeWidth={8} opacity={clamp((t - K.m2 - 0.8) / 0.3)} />
      <T x={300} y={1100} size={90} text="+" anchor="start" fill={C.dim} k={clamp((t - K.m2 - 0.8) / 0.3)} />
      <Check x={rx + 110} y={1290} s={1.4} k={clamp((t - K.m576 - 0.2) / 0.4)} />
    </g>
  );
}

function s10(t: number) {
  // √50 ≈ 7,07: entre 7² = 49 y 8² = 64, muy cerca de 49
  const x0 = 140;
  const x1 = 940;
  const X = (v: number) => lerp(x0, x1, (v - 49) / 15);
  const y = 880;
  return (
    <g>
      <T y={420} size={44} text="¿Y SI NO ES UN CUADRADO PERFECTO?" fill={C.cyan} k={clamp((t - K.ysi) / 0.3)} />
      <Pop t={t} at={K.r50 - 0.3} x={540} y={610}>
        <Radical x={-170} y={-80} h={140} w={170} color={C.yellow} />
        <T x={0} y={40} size={120} text="50" anchor="start" stroke={0.05} />
      </Pop>
      <path d={`M${x0 - 40},${y} L${x1 + 40},${y}`} stroke={C.chalk} strokeWidth={8} strokeLinecap="round" opacity={clamp((t - K.entre78) / 0.3)} />
      <Pop t={t} at={K.entre78} x={X(49)} y={y}>
        <circle r={18} fill={C.cyan} />
        <T x={0} y={-50} size={54} text="7² = 49" fill={C.cyan} stroke={0.06} />
      </Pop>
      <Pop t={t} at={K.ocho} x={X(64)} y={y}>
        <circle r={18} fill={C.cyan} />
        <T x={0} y={-50} size={54} text="8² = 64" fill={C.cyan} stroke={0.06} anchor="end" />
      </Pop>
      <Pop t={t} at={K.cerca} x={X(50)} y={y}>
        <circle r={22} fill={C.yellow} stroke="#000" strokeWidth={4} />
        <path d="M0,26 L0,110" stroke={C.yellow} strokeWidth={6} />
        <T x={0} y={170} size={62} text="50" fill={C.yellow} stroke={0.06} />
        <T x={60} y={240} size={30} text="¡muy cerca de 49!" anchor="start" fill={C.dim} w={800} stroke={0.08} />
      </Pop>
      <Pop t={t} at={K.aprox} x={540} y={1330}>
        <Card w={720} h={220} color={C.green} />
        <Radical x={-310} y={-70} h={120} w={120} color={C.green} />
        <T x={-170} y={36} size={96} text="50 ≈ 7,07" anchor="start" stroke={0.05} />
      </Pop>
      <T y={1520} size={32} text="comprobación: 7,07 × 7,07 = 49,98" fill={C.dim} k={clamp((t - K.aprox - 0.6) / 0.4)} w={800} stroke={0.08} />
    </g>
  );
}

function s11(t: number) {
  const a = K.siguenos;
  return (
    <g>
      <Pop t={t} at={a - 0.1} x={540} y={720}>
        <Radical x={-250} y={-150} h={240} w={300} color={C.yellow} k={clamp((t - a) / 0.6)} />
        <T x={-30} y={60} size={150} text="+" anchor="start" fill={C.cyan} stroke={0.05} />
      </Pop>
      <T y={1060} size={96} text="SÍGUENOS" fill={C.yellow} k={clamp((t - a) / 0.3)} ls={4} />
      <T y={1140} size={40} text="PARA MÁS TRUCOS DE MATEMÁTICAS" fill={C.chalk} k={clamp((t - a - 0.4) / 0.3)} w={800} />
      <T y={1330} size={44} text="MUNDO INSÓLITO" fill={C.chalk} k={clamp((t - a - 0.8) / 0.3)} ls={4} />
      <T y={1385} size={30} text="MATEMÁTICAS" fill={C.cyan} k={clamp((t - a - 0.8) / 0.3)} ls={12} w={800} />
    </g>
  );
}
const SCENES = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11];

// ------------------------------------------------------------------ subtítulos (tiempos medidos)
const EMPH = /^(raíz|cuadrada|cuadrado|cuadrados|perfecto|perfectos|truco|cifra|menor|mayor|compruébalo|aproximadamente|síguenos|matemáticas|\d.*)$/;
type Cue = {start: number; end: number; lines: Word[][]};
function buildCues(words: Word[], maxChars = 24): Cue[] {
  const sentences: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w) => {
    cur.push(w);
    if (/[.!?]$/.test(w.text) || (/[,:]$/.test(w.text) && cur.length >= 5)) {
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
  cues.forEach((c, i) => (c.end = Math.min(i < cues.length - 1 ? cues[i + 1].start : c.end + 0.6, c.end + 0.6)));
  return cues;
}
const CUES = buildCues(WORDS);
const Subs: React.FC<{t: number}> = ({t}) => {
  const c = CUES.find((q) => t >= q.start - 0.05 && t < q.end);
  if (!c) return null;
  const k = clamp((t - c.start + 0.05) / 0.1) * clamp((c.end - t) / 0.1);
  const y0 = 1660 - (c.lines.length - 1) * 72;
  return (
    <g opacity={k}>
      {c.lines.map((ln, li) => (
        <text key={li} x={540} y={y0 + li * 74} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={56} stroke="#000" strokeWidth={11} strokeLinejoin="round" style={{paintOrder: 'stroke'}}>
          {ln.map((w, wi) => (
            <tspan key={wi} fill={EMPH.test(norm(w.text)) ? C.yellow : '#ffffff'} fillOpacity={t >= w.start - 0.02 ? 1 : 0.5}>
              {(wi ? ' ' : '') + w.text}
            </tspan>
          ))}
        </text>
      ))}
    </g>
  );
};

export const RaizFrame: React.FC<{t: number}> = ({t}) => {
  let i = 0;
  while (i < SC.length - 2 && t >= SC[i + 1]) i++;
  const XF = 0.35;
  const into = t - SC[i];
  const e = i > 0 && into < XF ? ease(into / XF) : 1;
  const prev = i > 0 && into < XF ? SCENES[i - 1](t) : null;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Board t={t} hue={i === 9 ? C.green : C.cyan} />
      {prev && <g opacity={1 - e} transform={`translate(${f1(-e * 120)} 0)`}>{prev}</g>}
      <g opacity={e} transform={`translate(${f1((1 - e) * 120)} 0)`}>{SCENES[i](t)}</g>
      {/* cabecera de la serie */}
      <g opacity={0.9}>
        <T x={54} y={100} size={26} text="MUNDO INSÓLITO" anchor="start" ls={4} stroke={0.15} />
        <T x={54} y={134} size={20} text="MATEMÁTICAS" anchor="start" fill={C.cyan} ls={8} w={800} stroke={0.15} />
        <T x={1026} y={110} size={24} text="RAÍZ CUADRADA" anchor="end" fill={C.yellow} ls={2} w={800} stroke={0.15} />
      </g>
      {/* barra de progreso del episodio */}
      <rect x={0} y={H - 10} width={W * clamp(t / RAIZ_DURATION)} height={10} fill={C.yellow} />
      <Subs t={t} />
    </svg>
  );
};

export const RaizCuadrada: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.bg}}>
      <RaizFrame t={frame / fps} />
      <Audio src={staticFile('audio/mates-raiz/roque.mp3')} volume={1} />
      <Audio src={staticFile('audio/mates-raiz/banda.m4a')} volume={0.55} />
    </AbsoluteFill>
  );
};
