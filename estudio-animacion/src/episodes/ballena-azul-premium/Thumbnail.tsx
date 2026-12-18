// Miniatura / portada (1080×1920) de «Dentro de la ballena azul». Mismo motor y piezas que la película.
// Todo el texto clave queda dentro del recorte 3:4 de la cuadrícula de perfil (y ≈ 240…1680).
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ensureFonts} from '../../engine/fonts';
import {W, H} from '../../studio2/camera';
import {BlueWhale, HeartShape} from './character/BlueWhale';
import {Bubbles, Foreground, Ocean} from './scenes/Ocean';
import {FONT} from './scenes/Film';

const T: React.FC<{x?: number; y: number; size: number; fill: string; text: string; stroke?: number; ls?: number; weight?: number}> = ({x = 540, y, size, fill, text, stroke = 0.15, ls = 0, weight = 900}) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={weight} fontSize={size} fill={fill} stroke="#000" strokeWidth={size * stroke} strokeLinejoin="round" style={{paintOrder: 'stroke'}} letterSpacing={ls}>
    {text}
  </text>
);

export const BallenaThumb: React.FC = () => {
  ensureFonts();
  const t = 3.2;
  const cam = {x: 0, y: 0, zoom: 1, roll: 0};
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <radialGradient id="th-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ff3a52" stopOpacity={0.85} />
            <stop offset="0.45" stopColor="#ff3a52" stopOpacity={0.25} />
            <stop offset="1" stopColor="#ff3a52" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="th-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity={0.75} />
            <stop offset="1" stopColor="#000" stopOpacity={0} />
          </linearGradient>
        </defs>
        <Ocean cam={cam} t={t} depth={0.42} rays={1.2} detail={1} />
        {/* ballena enorme en diagonal, subiendo hacia la luz */}
        <BlueWhale pose={{t, phase: 1.3, amp: 0.7, flip: 0.5, fv: 0.25, rim: 1, caustic: 0.9, xray: 0, detail: 1}} uid="th" x={1010} y={860} scale={0.72} dir={1} angle={-0.7} />
        <Bubbles x={1120} y={700} w={260} t={t} n={34} rise={500} />
        {/* corazón gigante latiendo */}
        <circle cx={540} cy={1150} r={470} fill="url(#th-glow)" />
        {[0, 1, 2].map((k) => (
          <circle key={k} cx={540} cy={1150} r={330 + k * 95} fill="none" stroke="#ff7080" strokeWidth={7 - k * 2} opacity={0.5 - k * 0.14} />
        ))}
        <g transform="translate(540 1160) scale(2.35) rotate(-8)">
          <HeartShape glow={0.9} />
        </g>
        {/* ECG casi plano: un latido aislado */}
        <path d="M60,1520 L380,1520 L410,1520 L432,1440 L458,1600 L482,1490 L504,1520 L1020,1520" stroke="#ff4a5a" strokeWidth={9} fill="none" strokeLinejoin="round" />
        <path d="M60,1520 L380,1520 L410,1520 L432,1440 L458,1600 L482,1490 L504,1520 L1020,1520" stroke="#ffe0e4" strokeWidth={3} fill="none" strokeLinejoin="round" />
        <Foreground t={t} depth={0.3} />
        <rect width={W} height={760} fill="url(#th-top)" />
        {/* texto */}
        <T y={150} size={30} fill="#ffffff" text="MUNDO INSÓLITO DOCUMENTALES" ls={6} stroke={0.12} weight={800} />
        <T y={360} size={64} fill="#ffffff" text="SU CORAZÓN LATE" ls={1} />
        <T y={540} size={196} fill="#ffd23f" text="2 VECES" stroke={0.1} />
        <T y={650} size={84} fill="#ffffff" text="POR MINUTO" ls={2} />
        <rect x={250} y={1620} width={580} height={86} rx={43} fill="#ffd23f" stroke="#000" strokeWidth={5} />
        <T y={1680} size={42} fill="#05202f" text="BALLENA AZUL" stroke={0} ls={3} />
        <T y={1790} size={26} fill="#cfeaff" text="mínimo registrado en inmersión · Goldbogen et al. 2019" stroke={0.18} weight={700} />
      </svg>
    </AbsoluteFill>
  );
};
