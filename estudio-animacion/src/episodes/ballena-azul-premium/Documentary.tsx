// «Dentro de la ballena azul · PREMIUM» como composición de Remotion (render MP4 con scripts/render-episode.mjs).
// Misma película que el Artifact: FilmFrame(t) con t = fotograma / fps. Audio: voz de Roque sin modificar + fx.m4a
// (música y efectos originales, ya agachados bajo la voz) al mismo nivel por defecto que el reproductor (0,55).
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ensureFonts} from '../../engine/fonts';
import {DURATION, FilmFrame} from './scenes/Film';

export const BALLENA_FPS = 30;
export const BALLENA_FRAMES = Math.ceil(DURATION * BALLENA_FPS);
export const BallenaPremium: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <FilmFrame t={frame / fps} detail={1} />
      <Audio src={staticFile('audio/ballena-premium/roque.mp3')} volume={1} />
      <Audio src={staticFile('audio/ballena-premium/fx.m4a')} volume={0.55} />
    </AbsoluteFill>
  );
};
