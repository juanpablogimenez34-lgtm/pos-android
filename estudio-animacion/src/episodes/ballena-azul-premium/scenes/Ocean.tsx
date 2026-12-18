// OCÉANO PREMIUM (módulo independiente sobre la cámara del motor): degradado por profundidad, rayos volumétricos
// simulados, cáusticas de superficie, niebla por capas, nieve marina en tres profundidades (velocidades distintas),
// bokeh de primer plano y viñeta. Todo determinista en función del tiempo.
import React from 'react';
import {clamp, hash1, mixColor} from '../../../engine/math';
import {Cam, layerT, W, H} from '../../../studio2/camera';
import {Bokeh} from '../../../studio2/Atmosphere';

const f1 = (n: number) => n.toFixed(1);

/** depth 0 = superficie iluminada … 1 = abismo. */
export const Ocean: React.FC<{cam: Cam; t: number; depth: number; rays?: number; detail?: number; tint?: string; surface?: number}> = ({cam, t, depth, rays = 1, detail = 1, tint, surface = 0}) => {
  const d = clamp(depth);
  const top = mixColor('#3fa6d8', '#02101e', Math.pow(d, 0.8));
  const mid = mixColor('#106a9e', '#010812', Math.pow(d, 0.7));
  const bot = mixColor('#04304e', '#000306', Math.pow(d, 0.6));
  const rk = rays * (1 - d * 0.85);
  const n = Math.round(60 + 160 * detail);
  return (
    <g>
      <defs>
        <linearGradient id="oc-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tint ? mixColor(top, tint, 0.35) : top} />
          <stop offset="0.45" stopColor={mid} />
          <stop offset="1" stopColor={bot} />
        </linearGradient>
        <linearGradient id="oc-ray" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8fbff" stopOpacity={0.55} />
          <stop offset="0.7" stopColor="#bfefff" stopOpacity={0.08} />
          <stop offset="1" stopColor="#bfefff" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="oc-vig" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.62} />
        </radialGradient>
        <radialGradient id="oc-sun" cx="0.5" cy="0" r="0.6">
          <stop offset="0" stopColor="#fffbe8" stopOpacity={0.85} />
          <stop offset="1" stopColor="#fffbe8" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#oc-bg)" />
      {/* resplandor solar y superficie ondulada (solo cerca de la superficie) */}
      {surface > 0.01 && (
        <g opacity={surface}>
          <rect width={W} height={H * 0.6} fill="url(#oc-sun)" />
          {Array.from({length: 9}, (_, i) => {
            const y = 40 + i * 22;
            const a = 10 + i * 3;
            let p = `M-20 ${y}`;
            for (let x = 0; x <= W + 40; x += 40) p += ` L${x} ${f1(y + Math.sin(x * 0.012 + t * (1.2 + i * 0.1) + i) * a * 0.4)}`;
            return <path key={i} d={p} stroke="#f4feff" strokeWidth={2 + (8 - i) * 0.4} fill="none" opacity={0.28 - i * 0.025} />;
          })}
        </g>
      )}
      {/* rayos volumétricos (paralaje lento) */}
      {rk > 0.01 && (
        <g style={{mixBlendMode: 'screen'}} opacity={rk}>
          {Array.from({length: 9}, (_, i) => {
            const x = ((hash1(i * 3) * 1600 - cam.x * 0.05 + Math.sin(t * 0.15 + i) * 60) % 1600 + 1600) % 1600 - 260;
            const w = 50 + hash1(i * 5) * 140;
            const sk = 180 + hash1(i * 7) * 300;
            const o = 0.18 + 0.22 * Math.pow(Math.sin(t * (0.3 + hash1(i) * 0.4) + i * 2.1) * 0.5 + 0.5, 2);
            return <path key={i} d={`M${f1(x)} -40L${f1(x + w)} -40L${f1(x + w + sk)} ${H}L${f1(x + sk - w * 1.6)} ${H}Z`} fill="url(#oc-ray)" opacity={o} />;
          })}
        </g>
      )}
      {/* cáusticas proyectadas (red luminosa ondulante) */}
      {rk > 0.05 && (
        <g opacity={rk * 0.35} style={{mixBlendMode: 'screen'}}>
          {Array.from({length: Math.round(8 + 10 * detail)}, (_, i) => {
            const y = 120 + i * 90 + Math.sin(t * 0.7 + i) * 20;
            let p = '';
            for (let x = -40; x <= W + 40; x += 30) {
              const yy = y + Math.sin(x * 0.02 + t * 1.6 + i * 1.3) * 18 + Math.sin(x * 0.047 - t * 1.1 + i) * 10;
              p += `${p ? 'L' : 'M'}${x} ${f1(yy)}`;
            }
            return <path key={i} d={p} stroke="#dff9ff" strokeWidth={2.2} fill="none" opacity={0.5 * (1 - i / 22)} />;
          })}
        </g>
      )}
      {/* nieve marina en tres planos (velocidades y tamaños distintos, paralaje por cámara) */}
      {[0.35, 0.7, 1.15].map((dep, j) => (
        <g key={j} transform={layerT(cam, dep)} opacity={(0.35 + j * 0.2) * (1 - d * 0.3)}>
          {Array.from({length: Math.round(n / 3)}, (_, i) => {
            const span = 9000;
            const x = ((hash1(i * 3.1 + j * 77) * span + t * (8 + j * 10) * (hash1(i) + 0.4)) % span) - span / 2 + cam.x * dep;
            const y = ((hash1(i * 5.7 + j * 31) * span - t * (5 + j * 8)) % span + span) % span - span / 2 + cam.y * dep;
            return <circle key={i} cx={f1(x)} cy={f1(y)} r={(1.2 + hash1(i * 9) * 2.4) * (0.7 + j * 0.6)} fill="#e6f6ff" opacity={0.25 + 0.4 * Math.abs(Math.sin(t * 0.8 + i))} />;
          })}
        </g>
      ))}
      {/* niebla de profundidad */}
      <rect width={W} height={H} fill={mixColor('#0a4a74', '#000814', d)} opacity={0.12 + d * 0.15} />
    </g>
  );
};

/** Capa de primer plano: bokeh, niebla baja y viñeta (profundidad de campo simulada). */
export const Foreground: React.FC<{t: number; k?: number; depth?: number}> = ({t, k = 1, depth = 0}) => (
  <g>
    <Bokeh t={t} n={9} k={k * (1 - depth * 0.5)} color="#d8f6ff" speed={0.7} />
    <rect width={W} height={H} fill="url(#oc-vig)" />
  </g>
);

/** Burbujas ascendentes en el mundo (se usan en turbulencias y en el cierre). */
export const Bubbles: React.FC<{x: number; y: number; w: number; t: number; n: number; k?: number; rise?: number}> = ({x, y, w, t, n, k = 1, rise = 260}) =>
  k > 0.01 ? (
    <g opacity={k}>
      {Array.from({length: n}, (_, i) => {
        const ph = (t * (0.35 + hash1(i) * 0.5) + hash1(i * 3)) % 1;
        const r = 4 + hash1(i * 5) * 16;
        const bx = x + (hash1(i * 7) - 0.5) * w + Math.sin(t * 3 + i) * 10 * ph;
        const by = y - ph * rise * (1.5 + hash1(i * 11));
        return (
          <g key={i} opacity={Math.sin(Math.PI * ph)}>
            <circle cx={f1(bx)} cy={f1(by)} r={r} fill="#dff8ff" opacity={0.18} stroke="#f4fdff" strokeWidth={1.6} />
            <circle cx={f1(bx - r * 0.35)} cy={f1(by - r * 0.35)} r={r * 0.25} fill="#ffffff" opacity={0.7} />
          </g>
        );
      })}
    </g>
  ) : null;
