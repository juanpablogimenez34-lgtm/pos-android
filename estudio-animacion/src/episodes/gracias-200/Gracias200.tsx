// «¡GRACIAS POR LOS 200!» · Reel de agradecimiento e invitación a llegar a 1000 suscriptores (1080×1920, 30 fps).
// Mismo motor y mundo que «Dentro de la ballena azul» (océano, ballena, burbujas, cámara studio2).
// Todos los instantes salen de timing.json (frases de Piper MEDIDAS): contador, botón, campanita y subtítulos.
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp, hash1, lerp} from '../../engine/math';
import {ensureFonts} from '../../engine/fonts';
import {drift, W, H} from '../../studio2/camera';
import {BlueWhale} from '../ballena-azul-premium/character/BlueWhale';
import {Bubbles, Foreground, Ocean} from '../ballena-azul-premium/scenes/Ocean';
import {FONT} from '../ballena-azul-premium/scenes/Film';
import timing from './timing.json';

type Line = {id: string; text: string; start: number; end: number};
const LINES = (timing as {lines: Line[]}).lines;
export const G200_DURATION = (timing as {duration: number}).duration;
const T = Object.fromEntries(LINES.map((l) => [l.id, l])) as Record<string, Line>;
export const SUBS = 200; // suscriptores actuales (redondeado, «unos 200»)
export const GOAL = 1000;
const f1 = (n: number) => (Number.isFinite(n) ? n : 0).toFixed(1);
const ease = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
const win = (t: number, a: number, b: number, r = 0.35) => clamp((t - a) / r) * clamp((b - t) / r);
const pop = (t: number, a: number) => {
  const u = clamp((t - a) / 0.45);
  return u <= 0 ? 0 : 1 + Math.sin(u * Math.PI) * 0.18 * (1 - u) + (1 - Math.pow(1 - u, 3)) - 1;
};

const Txt: React.FC<{y: number; size: number; fill: string; text: string; k?: number; x?: number; ls?: number; weight?: number; stroke?: number; anchor?: 'start' | 'middle'}> = ({y, size, fill, text, k = 1, x = 540, ls = 0, weight = 900, stroke = 0.15, anchor = 'middle'}) =>
  k > 0.01 ? (
    <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={weight} fontSize={size} fill={fill} stroke="#000" strokeWidth={size * stroke} strokeLinejoin="round" style={{paintOrder: 'stroke'}} letterSpacing={ls} opacity={clamp(k)}>
      {text}
    </text>
  ) : null;

/** Escala alrededor de un punto. */
const At: React.FC<{x: number; y: number; s: number; children: React.ReactNode; o?: number}> = ({x, y, s, children, o = 1}) =>
  s > 0.001 ? (
    <g transform={`translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(3)})`} opacity={o}>
      {children}
    </g>
  ) : null;

/** Barra de progreso hacia la meta. */
const GoalBar: React.FC<{t: number; k: number; y: number}> = ({t, k, y}) => {
  if (k < 0.01) return null;
  const fillK = ease(clamp((t - T.meta.start - 0.3) / 1.4));
  const frac = (SUBS / GOAL) * fillK;
  const x0 = 120;
  const w = 840;
  const glow = 0.5 + 0.5 * Math.sin(t * 6);
  const dream = ease(clamp((t - T.juntos.start) / 1.2)) * (1 - clamp((t - T.juntos.end - 0.3) / 0.5)); // trazo imaginado hasta 1000
  return (
    <g opacity={k} transform={`translate(0 ${f1((1 - ease(clamp(k))) * 40)})`}>
      <rect x={x0 - 30} y={y - 150} width={w + 60} height={300} rx={36} fill="#02101c" opacity={0.7} stroke="#ffd23f" strokeOpacity={0.5} strokeWidth={3} />
      <Txt y={y - 82} size={34} fill="#cfeaff" text="NUESTRO OBJETIVO" ls={4} weight={800} stroke={0.1} />
      <rect x={x0} y={y - 30} width={w} height={60} rx={30} fill="#0a2a40" stroke="#5aa0c8" strokeWidth={3} />
      {dream > 0.01 && <rect x={x0} y={y - 30} width={w * lerp(frac, 1, dream)} height={60} rx={30} fill="none" stroke="#ffd23f" strokeWidth={5} strokeDasharray="18 14" opacity={0.8} />}
      <rect x={x0} y={y - 30} width={Math.max(60, w * frac)} height={60} rx={30} fill="#ffd23f" />
      <rect x={x0 + 10} y={y - 22} width={Math.max(40, w * frac - 20)} height={14} rx={7} fill="#fff6c8" opacity={0.6} />
      <Txt x={x0 + Math.max(60, w * frac) / 2} y={y + 13} size={34} fill="#05202f" text={`${Math.round(SUBS * fillK)}`} stroke={0} />
      {/* bandera de meta */}
      <g transform={`translate(${x0 + w - 10} ${y - 30})`}>
        <path d="M0,0 L0,-90" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" />
        <path d={`M0,-90 q40,${f1(-10 + Math.sin(t * 5) * 8)} 80,0 q-40,${f1(10 + Math.sin(t * 5 + 1) * 8)} -80,34Z`} fill="#ff4a5a" stroke="#000" strokeWidth={3} />
      </g>
      <Txt x={x0 + w - 10} y={y + 105} size={64} fill="#ffd23f" text={`${GOAL}`} stroke={0.12} />
      <circle cx={x0 + w - 10} cy={y} r={44 + glow * 10} fill="none" stroke="#ffd23f" strokeWidth={4} opacity={0.4 * glow} />
      <Txt x={x0 + 70} y={y + 105} size={30} fill="#cfeaff" text="HOY" weight={800} stroke={0.1} />
    </g>
  );
};

/** Botón de suscripción con el clic medido (sub.start + 0,9 s). */
const SubscribeButton: React.FC<{t: number; k: number; y: number}> = ({t, k, y}) => {
  if (k < 0.01) return null;
  const click = T.sub.end - 0.6; // sobre «suscríbete» (tiempos medidos)
  const press = Math.exp(-Math.pow((t - click) / 0.08, 2));
  const done = t >= click;
  const s = 1 - press * 0.08;
  // cursor (mano) que llega al botón
  const hk = ease(clamp((t - (click - 0.7)) / 0.6));
  const hx = lerp(900, 640, hk);
  const hy = lerp(y + 260, y + 30, hk);
  return (
    <g opacity={k}>
      <At x={540} y={y} s={s * (0.9 + 0.1 * ease(clamp(k)))}>
        <rect x={-300} y={-70} width={600} height={140} rx={70} fill={done ? '#3a4652' : '#ff1f2d'} stroke="#000" strokeWidth={6} />
        <rect x={-282} y={-58} width={564} height={40} rx={20} fill="#ffffff" opacity={0.18} />
        <text x={done ? 45 : 0} y={18} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={52} fill="#ffffff" letterSpacing={2}>
          {done ? 'SUSCRITO' : 'SUSCRIBIRSE'}
        </text>
        {done && <path d="M-215,0 l24,24 l48,-52" stroke="#7dff9a" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      </At>
      {press > 0.05 && <circle cx={hx - 18} cy={hy - 26} r={30 + (1 - press) * 60} fill="none" stroke="#ffffff" strokeWidth={5} opacity={press} />}
      {t < click + 0.8 && (
        <g transform={`translate(${f1(hx)} ${f1(hy)}) rotate(-20)`} opacity={clamp((click + 0.8 - t) / 0.3)}>
          <path d="M-14,-40 C-14,-56 8,-56 8,-40 L8,-6 L30,-2 C46,2 48,14 46,26 L40,60 L-16,60 L-34,22 C-40,10 -28,0 -16,10 Z" fill="#ffffff" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
};

/** Campanita que suena en el instante medido (fin de «campanita»). */
const Bell: React.FC<{t: number; k: number; x: number; y: number}> = ({t, k, x, y}) => {
  if (k < 0.01) return null;
  const ring = T.comparte.end - 0.7; // sobre «campanita»
  const u = t - ring;
  const swing = u > 0 ? Math.sin(u * 28) * 22 * Math.exp(-u * 2.5) : 0;
  return (
    <g opacity={k}>
      <At x={x} y={y} s={ease(clamp(k)) * (1 + (u > 0 ? 0.12 * Math.exp(-u * 4) : 0))}>
        <g transform={`rotate(${f1(swing)} 0 -70)`}>
          <path d="M0,-74 C-50,-74 -62,-30 -62,10 L-80,46 L80,46 L62,10 C62,-30 50,-74 0,-74Z" fill="#ffd23f" stroke="#000" strokeWidth={6} strokeLinejoin="round" />
          <circle cx={0} cy={60} r={16} fill="#ffd23f" stroke="#000" strokeWidth={5} />
          <circle cx={0} cy={-80} r={10} fill="#ffd23f" stroke="#000" strokeWidth={5} />
          <path d="M-36,-30 C-34,-48 -22,-56 -10,-58" stroke="#fff6c8" strokeWidth={8} fill="none" strokeLinecap="round" />
        </g>
        {u > 0 && u < 1.6 &&
          [0, 1].map((i) => (
            <g key={i} opacity={clamp(1 - u / 1.6)}>
              <path d={`M${-110 - i * 26},-40 q-16,30 0,60`} stroke="#ffffff" strokeWidth={7} fill="none" strokeLinecap="round" />
              <path d={`M${110 + i * 26},-40 q16,30 0,60`} stroke="#ffffff" strokeWidth={7} fill="none" strokeLinecap="round" />
            </g>
          ))}
      </At>
    </g>
  );
};

/** Icono de compartir. */
const Share: React.FC<{k: number; x: number; y: number}> = ({k, x, y}) =>
  k > 0.01 ? (
    <At x={x} y={y} s={ease(clamp(k))}>
      <circle r={86} fill="#1e6fd0" stroke="#000" strokeWidth={6} />
      <path d="M-30,10 L30,-30 M-30,10 L30,40" stroke="#ffffff" strokeWidth={10} />
      {[[-30, 10], [30, -30], [30, 40]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={17} fill="#ffffff" />
      ))}
    </At>
  ) : null;

/** Confeti de burbujas doradas y kril cuando llega el «200». */
const Burst: React.FC<{t: number; at: number; x: number; y: number}> = ({t, at, x, y}) => {
  const u = t - at;
  if (u < 0 || u > 2.4) return null;
  return (
    <g opacity={clamp(1 - u / 2.4)}>
      {Array.from({length: 46}, (_, i) => {
        const a = hash1(i * 3) * Math.PI * 2;
        const v = 380 + hash1(i * 7) * 700;
        const px = x + Math.cos(a) * v * (1 - Math.exp(-u * 3)) / 3;
        const py = y + Math.sin(a) * v * (1 - Math.exp(-u * 3)) / 3 + u * u * 60;
        const r = 8 + hash1(i * 5) * 18;
        return i % 3 ? (
          <circle key={i} cx={f1(px)} cy={f1(py)} r={f1(r)} fill={i % 2 ? '#ffd23f' : '#ffffff'} opacity={0.85} />
        ) : (
          <ellipse key={i} cx={f1(px)} cy={f1(py)} rx={f1(r * 1.4)} ry={f1(r * 0.5)} fill="#ff9a7a" transform={`rotate(${f1(a * 57 + u * 200)} ${f1(px)} ${f1(py)})`} />
        );
      })}
    </g>
  );
};

/** Subtítulos por frase con los tiempos medidos (máx. 2 líneas, palabras clave en amarillo). */
const EMPH = new Set(['doscientos', 'gracias', 'secretos', 'naturaleza', 'ti', 'mil', 'suscriptores', 'suscríbete', 'compártelo', 'campanita', 'juntos', 'documental']);
const Subs: React.FC<{t: number}> = ({t}) => {
  const l = LINES.find((q) => t >= q.start - 0.05 && t < q.end + 0.25);
  if (!l) return null;
  const words = l.text.split(' ');
  const lines: string[][] = [[]];
  let len = 0;
  words.forEach((w) => {
    if (len + w.length > 26 && lines[lines.length - 1].length) {
      lines.push([]);
      len = 0;
    }
    lines[lines.length - 1].push(w);
    len += w.length + 1;
  });
  const k = clamp((t - l.start + 0.05) / 0.12) * clamp((l.end + 0.25 - t) / 0.12);
  const y0 = 1610 - (lines.length - 1) * 74;
  return (
    <g opacity={k}>
      {lines.map((ln, i) => (
        <text key={i} x={540} y={y0 + i * 76} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={60} stroke="#000" strokeWidth={11} strokeLinejoin="round" style={{paintOrder: 'stroke'}}>
          {ln.map((w, j) => (
            <tspan key={j} fill={EMPH.has(w.toLowerCase().replace(/[¡!¿?.,:;]/g, '')) ? '#ffd23f' : '#ffffff'}>
              {(j ? ' ' : '') + w}
            </tspan>
          ))}
        </text>
      ))}
    </g>
  );
};

export const GraciasFrame: React.FC<{t: number}> = ({t}) => {
  const end = G200_DURATION;
  // la ballena cruza de abajo a arriba en diagonal durante todo el video (subiendo hacia la luz)
  const u = t / end;
  const cam = drift({x: 0, y: lerp(200, -300, u), zoom: 0.55, roll: 0}, t, 1);
  const pose = {t, phase: t * 2.2, amp: 0.75, flip: 0.4, fv: 0.25, rim: 0.9, caustic: 0.8, detail: 1};
  const wx = lerp(-1900, 1500, ease(clamp((t - 2.2) / 9)));
  const wy = lerp(900, -300, ease(clamp((t - 2.2) / 9)));
  const hit = T.n200.end - 0.05;
  const count = Math.round(SUBS * Math.pow(clamp(t / hit), 1 / 0.55)); // mismo ritmo que los tics de la banda
  const nK = win(t, 0, T.gracias.start - 0.05, 0.25);
  const graciasK = win(t, T.gracias.start, T.meta.start - 0.2, 0.25);
  const barK = win(t, T.meta.start - 0.25, T.sub.start - 0.1, 0.3) + win(t, T.juntos.start - 0.25, T.nosvemos.start, 0.3);
  const btnK = win(t, T.sub.start - 0.2, T.juntos.start - 0.2, 0.3);
  const shareK = win(t, T.comparte.start, T.juntos.start - 0.2, 0.3);
  const bellK = win(t, T.comparte.start + 0.9, T.juntos.start - 0.2, 0.3);
  const endK = clamp((t - T.nosvemos.start + 0.2) / 0.4);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Ocean cam={cam} t={t} depth={lerp(0.5, 0.05, u)} rays={1.2} detail={1} surface={clamp((u - 0.7) / 0.3)} />
      <g transform={`translate(${W / 2} ${H / 2}) scale(0.55) translate(${-W / 2} ${-H / 2})`}>
        <BlueWhale pose={pose} uid="g2" x={wx} y={wy + 900} scale={1} dir={1} angle={-0.42} opacity={0.95} />
        <Bubbles x={wx + 200} y={wy + 700} w={300} t={t} n={24} rise={600} />
      </g>
      <Foreground t={t} depth={0.2} />
      {/* 1 · contador hasta 200 */}
      {nK > 0.01 && (
        <g opacity={nK}>
          <Txt y={560} size={44} fill="#cfeaff" text="¡YA SOMOS" k={1} weight={800} ls={4} stroke={0.12} />
          <At x={540} y={820} s={1 + pop(t, hit) * 0.25}>
            <text x={0} y={90} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={300} fill={t >= hit ? '#ffd23f' : '#ffffff'} stroke="#000" strokeWidth={34} strokeLinejoin="round" style={{paintOrder: 'stroke'}}>
              {Math.min(SUBS, count)}
            </text>
          </At>
          <Txt y={1040} size={58} fill="#ffffff" text="SUSCRIPTORES!" ls={3} />
        </g>
      )}
      <Burst t={t} at={hit} x={540} y={780} />
      {/* 2 · gracias */}
      {graciasK > 0.01 && (
        <g opacity={graciasK}>
          <At x={540} y={640} s={0.7 + 0.3 * ease(clamp((t - T.gracias.start + 0.1) / 0.5))}>
            <text x={0} y={60} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={160} fill="#ffd23f" stroke="#000" strokeWidth={20} strokeLinejoin="round" style={{paintOrder: 'stroke'}}>
              ¡GRACIAS!
            </text>
          </At>
          <Txt y={820} size={44} fill="#ffffff" text="A CADA UNO DE LOS 200" k={clamp((t - T.gracias.start - 0.6) / 0.4)} ls={2} />
          {/* corazón que late suave */}
          <At x={540} y={1060} s={clamp((t - T.cada.start + 0.2) / 0.4) * (1 + 0.06 * Math.sin(t * 7))}>
            <path d="M0,60 C-120,-20 -90,-120 -30,-110 C-12,-106 0,-90 0,-72 C0,-90 12,-106 30,-110 C90,-120 120,-20 0,60Z" fill="#ff4a5a" stroke="#000" strokeWidth={8} />
            <path d="M-60,-70 C-48,-90 -30,-92 -20,-86" stroke="#ffd0d4" strokeWidth={10} fill="none" strokeLinecap="round" />
          </At>
        </g>
      )}
      {/* 3 · meta 1000 */}
      <GoalBar t={t} k={barK} y={760} />
      {barK > 0.01 && t < T.sub.start && <Txt y={1040} size={52} fill="#ffffff" text="¡VAMOS POR LOS 1000!" k={barK * clamp((t - T.meta.start - 1.2) / 0.4)} />}
      {barK > 0.01 && t > T.juntos.start - 0.3 && <Txt y={1040} size={56} fill="#ffd23f" text="¡JUNTOS LLEGAMOS!" k={barK} />}
      {/* 4 · suscríbete, comparte, campanita */}
      <SubscribeButton t={t} k={btnK} y={640} />
      <Share k={shareK} x={330} y={1000} />
      <Bell t={t} k={bellK} x={750} y={1010} />
      <Txt x={330} y={1150} size={30} fill="#ffffff" text="COMPARTE" k={shareK} weight={800} stroke={0.15} />
      <Txt x={750} y={1150} size={30} fill="#ffffff" text="CAMPANITA" k={bellK} weight={800} stroke={0.15} />
      {/* 5 · cierre */}
      {endK > 0.01 && (
        <g opacity={endK}>
          <Txt y={620} size={60} fill="#ffffff" text="MUNDO INSÓLITO" ls={4} />
          <Txt y={690} size={38} fill="#ffd23f" text="DOCUMENTALES" ls={12} weight={800} stroke={0.12} />
          <Txt y={900} size={46} fill="#ffffff" text="NOS VEMOS EN EL" weight={800} />
          <Txt y={970} size={54} fill="#ffd23f" text="PRÓXIMO DOCUMENTAL" />
          <Txt y={1150} size={36} fill="#cfeaff" text={`DE ${SUBS} A ${GOAL}`} weight={800} ls={3} stroke={0.12} />
        </g>
      )}
      {t < T.nosvemos.start - 0.2 && (
        <g opacity={0.7}>
          <Txt x={54} y={96} size={24} fill="#ffffff" text="MUNDO INSÓLITO" ls={4} weight={900} stroke={0.18} anchor="start" />
        </g>
      )}
      <Subs t={t} />
    </svg>
  );
};

export const Gracias200: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <GraciasFrame t={frame / fps} />
      <Audio src={staticFile('audio/gracias-200/narracion-roque.m4a')} volume={1} />
      <Audio src={staticFile('audio/gracias-200/banda.m4a')} volume={0.6} />
    </AbsoluteFill>
  );
};
