// Reproductor del Artifact «Dentro de la ballena azul · PREMIUM».
// Reloj maestro = audio.currentTime (voz de Roque sin modificar). Todo se dibuja en un único SVG (motor original),
// así pausa, reinicio y búsqueda sincronizan todas las capas, y la grabación rasteriza exactamente lo que se ve.
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
// @ts-ignore (sin tipos de react-dom en el proyecto)
import {createRoot} from 'react-dom/client';
import {buildCues, Cue, DURATION, FilmFrame, SCENES, sceneIndex, Word, WORDS} from '../scenes/Film';
import f600 from '../../../../public/fonts/montserrat-latin-600-normal.woff2';
import f800 from '../../../../public/fonts/montserrat-latin-800-normal.woff2';
import f900 from '../../../../public/fonts/montserrat-latin-900-normal.woff2';

const FONT_CSS = [600, 800, 900]
  .map((w, i) => `@font-face{font-family:Montserrat;font-weight:${w};font-style:normal;src:url(data:font/woff2;base64,${[f600, f800, f900][i]}) format('woff2')}`)
  .join('');
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((s % 1) * 10))}`;

type Status = {kind: 'info' | 'error'; text: string} | null;

/** Guarda un archivo generado: en claude.ai con la capacidad `downloads`; fuera, con un enlace normal. */
async function saveFile(filename: string, data: Blob): Promise<string> {
  const c = (window as any).claude;
  const dl = c?.use ? await c.use('downloads').catch(() => null) : null;
  if (dl) {
    try {
      await dl.save({filename, data});
      return `Guardado: ${filename}`;
    } catch (e: any) {
      if (e?.code === 'declined') return 'Descarga cancelada.';
      return `No se pudo guardar (${e?.code || 'error'}): ${e?.message || ''}`;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = filename;
  a.click();
  return `Descargando ${filename}`;
}

function parseWords(raw: unknown): Word[] {
  const arr = Array.isArray(raw) ? raw : (raw as {words?: unknown})?.words;
  if (!Array.isArray(arr) || !arr.length) throw new Error('El JSON no contiene una lista "words".');
  const out = arr.map((w: any, i: number) => {
    const text = String(w.text ?? w.word ?? '').trim();
    const start = Number(w.start ?? w.start_time ?? w.startTime);
    const end = Number(w.end ?? w.end_time ?? w.endTime);
    if (!text || !Number.isFinite(start) || !Number.isFinite(end) || end < start) throw new Error(`Palabra ${i + 1} sin text/start/end válidos.`);
    return {text, start, end};
  });
  return out.filter((w) => !/^\s*$/.test(w.text));
}

const App: React.FC = () => {
  const audio = useRef<HTMLAudioElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const ctx = useRef<{ac: AudioContext; voice: GainNode; fx: GainNode; dest: MediaStreamAudioDestinationNode; buf?: AudioBuffer; src?: AudioBufferSourceNode; analyser: AnalyserNode} | null>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [dur, setDur] = useState(DURATION);
  const [vol, setVol] = useState(0.9);
  const [fxVol, setFxVol] = useState(0.55);
  const [words, setWords] = useState<Word[]>(WORDS);
  const [wordsSrc, setWordsSrc] = useState('Tiempos medidos (faster-whisper) del audio original');
  const [offset, setOffset] = useState(0);
  const [customAudio, setCustomAudio] = useState(false);
  const [detail, setDetail] = useState(1);
  const [fps, setFps] = useState(0);
  const [status, setStatus] = useState<Status>(null);
  const [rec, setRec] = useState<{on: boolean; blob?: Blob; mime?: string; size?: number}>({on: false});
  const recRef = useRef<{mr: MediaRecorder; canvas: HTMLCanvasElement; busy: boolean} | null>(null);
  const [subs, setSubs] = useState(true);

  const cues: Cue[] = useMemo(() => buildCues(words.map((w) => ({...w, start: w.start + offset, end: w.end + offset}))), [words, offset]);

  // ------------------------------------------------ audio graph (voz intacta + pista de efectos sincronizada)
  const ensureCtx = useCallback(async () => {
    if (ctx.current) {
      if (ctx.current.ac.state === 'suspended') await ctx.current.ac.resume();
      return ctx.current;
    }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    const ac: AudioContext = new AC();
    const src = ac.createMediaElementSource(audio.current!);
    const voice = ac.createGain();
    const fx = ac.createGain();
    const master = ac.createGain();
    const analyser = ac.createAnalyser();
    analyser.fftSize = 1024;
    const dest = ac.createMediaStreamDestination();
    src.connect(voice).connect(master);
    src.connect(analyser);
    fx.connect(master);
    master.connect(ac.destination);
    master.connect(dest);
    ctx.current = {ac, voice, fx, dest, analyser};
    try {
      const r = await fetch('fx.mp4');
      if (!r.ok) throw new Error(String(r.status));
      ctx.current.buf = await ac.decodeAudioData(await r.arrayBuffer());
    } catch (e) {
      setStatus({kind: 'error', text: 'No se pudo cargar la pista de efectos y música (fx.mp4). La voz sigue funcionando.'});
    }
    return ctx.current;
  }, []);

  const stopFx = () => {
    const c = ctx.current;
    if (c?.src) {
      try {
        c.src.stop();
      } catch {}
      c.src.disconnect();
      c.src = undefined;
    }
  };
  const startFx = useCallback(() => {
    const c = ctx.current;
    const a = audio.current;
    if (!c?.buf || !a || customAudio) return;
    stopFx();
    const s = c.ac.createBufferSource();
    s.buffer = c.buf;
    s.connect(c.fx);
    const at = a.currentTime;
    if (at < c.buf.duration) s.start(0, at);
    c.src = s;
  }, [customAudio]);

  useEffect(() => {
    if (ctx.current) {
      ctx.current.voice.gain.value = vol;
      ctx.current.fx.gain.value = customAudio ? 0 : fxVol * vol;
    }
    if (audio.current && !ctx.current) audio.current.volume = vol;
  }, [vol, fxVol, customAudio, playing]);

  // ------------------------------------------------ transporte
  const play = useCallback(async () => {
    const a = audio.current!;
    try {
      await ensureCtx();
      if (a.ended || a.currentTime >= (a.duration || DURATION) - 0.02) a.currentTime = 0;
      await a.play();
    } catch (e) {
      setStatus({kind: 'error', text: 'El navegador bloqueó la reproducción: pulsa de nuevo ▶.'});
    }
  }, [ensureCtx]);
  const pause = () => audio.current?.pause();
  const restart = async () => {
    const a = audio.current!;
    a.currentTime = 0;
    setT(0);
    if (!a.paused) startFx();
  };
  const seek = (v: number) => {
    const a = audio.current!;
    a.currentTime = v;
    setT(v);
  };

  useEffect(() => {
    const a = audio.current!;
    const onPlay = () => {
      setPlaying(true);
      startFx();
    };
    const onPause = () => {
      setPlaying(false);
      stopFx();
    };
    const onSeeked = () => {
      setT(a.currentTime);
      if (!a.paused) startFx();
    };
    const onMeta = () => setDur(a.duration || DURATION);
    const onErr = () => setStatus({kind: 'error', text: 'No se pudo cargar el audio. Usa «Cargar MP3» para elegir el archivo.'});
    const onEnd = () => {
      setPlaying(false);
      stopFx();
      if (recRef.current) stopRec();
    };
    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    a.addEventListener('seeked', onSeeked);
    a.addEventListener('loadedmetadata', onMeta);
    a.addEventListener('error', onErr);
    a.addEventListener('ended', onEnd);
    return () => {
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('seeked', onSeeked);
      a.removeEventListener('loadedmetadata', onMeta);
      a.removeEventListener('error', onErr);
      a.removeEventListener('ended', onEnd);
    };
  }, [startFx]);

  // ------------------------------------------------ bucle: reloj = audio.currentTime; detalle adaptativo por FPS medido
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let frames = 0;
    let lastSet = 0;
    const loop = (now: number) => {
      const a = audio.current;
      if (a && !a.paused) setT(a.currentTime);
      const dt = now - last;
      last = now;
      if (a && !a.paused && dt < 500) {
        acc += dt;
        frames++;
        if (acc > 1000) {
          const f = (frames * 1000) / acc;
          setFps(Math.round(f));
          if (!recRef.current && now - lastSet > 1500) {
            if (f < 40) setDetail((d) => Math.max(0.25, +(d - 0.15).toFixed(2)));
            else if (f > 56) setDetail((d) => Math.min(1, +(d + 0.1).toFixed(2)));
            lastSet = now;
          }
          acc = 0;
          frames = 0;
        }
      }
      const r = recRef.current;
      if (r && !r.busy && svg.current) drawToCanvas(r);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ------------------------------------------------ grabación (SVG → canvas → MediaRecorder); sin controles en la imagen
  const drawToCanvas = (r: {canvas: HTMLCanvasElement; busy: boolean}) => {
    r.busy = true;
    const xml = new XMLSerializer().serializeToString(svg.current!);
    const img = new Image();
    const url = URL.createObjectURL(new Blob([xml], {type: 'image/svg+xml'}));
    img.onload = () => {
      r.canvas.getContext('2d')!.drawImage(img, 0, 0, 1080, 1920);
      URL.revokeObjectURL(url);
      r.busy = false;
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      r.busy = false;
    };
    img.src = url;
  };
  const startRec = async () => {
    if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
      setStatus({kind: 'error', text: 'Este navegador no permite grabar el lienzo (MediaRecorder/captureStream).'});
      return;
    }
    const c = await ensureCtx();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const vs = canvas.captureStream(30);
    const stream = new MediaStream([...vs.getVideoTracks(), ...c.dest.stream.getAudioTracks()]);
    const types = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    const mime = types.find((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) {
      setStatus({kind: 'error', text: 'Ningún formato de grabación compatible en este navegador.'});
      return;
    }
    const chunks: Blob[] = [];
    const mr = new MediaRecorder(stream, {mimeType: mime, videoBitsPerSecond: 12_000_000});
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      const blob = new Blob(chunks, {type: mime.split(';')[0]});
      setRec({on: false, blob, mime: mime.split(';')[0], size: blob.size});
    };
    setDetail(1);
    recRef.current = {mr, canvas, busy: false};
    audio.current!.currentTime = 0;
    mr.start(500);
    setRec({on: true});
    setStatus({kind: 'info', text: `Grabando desde el inicio en ${mime.includes('webm') ? 'WebM' : 'MP4'} hasta el final del audio…`});
    await play();
  };
  const stopRec = () => {
    const r = recRef.current;
    recRef.current = null;
    if (r && r.mr.state !== 'inactive') r.mr.stop();
    audio.current?.pause();
    setStatus(null);
  };

  // ------------------------------------------------ importación
  const onMp3 = (f?: File) => {
    if (!f) return;
    const a = audio.current!;
    a.src = URL.createObjectURL(f);
    a.load();
    setCustomAudio(true);
    setT(0);
    setStatus({kind: 'info', text: `Audio cargado: ${f.name}. La pista de efectos (hecha para el audio original) queda en silencio. Carga también sus tiempos de palabra.`});
  };
  const onJson = async (f?: File) => {
    if (!f) return;
    try {
      const w = parseWords(JSON.parse(await f.text()));
      setWords(w);
      setWordsSrc(`Importado: ${f.name} (${w.length} palabras)`);
      setStatus({kind: 'info', text: `Tiempos de palabra importados: ${w.length} palabras.`});
    } catch (e: any) {
      setStatus({kind: 'error', text: `JSON no válido: ${e.message}`});
    }
  };
  const exportJson = () => {
    const data = {source: wordsSrc + (offset ? ` · desplazamiento manual ${offset.toFixed(2)} s` : ''), words: words.map((w) => ({text: w.text, start: +(w.start + offset).toFixed(3), end: +(w.end + offset).toFixed(3)}))};
    saveFile('tiempos-palabras.json', new Blob([JSON.stringify(data, null, 1)], {type: 'application/json'})).then((m) => setStatus({kind: 'info', text: m}));
  };
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.current!.requestFullscreen();
    } catch {
      setStatus({kind: 'error', text: 'Pantalla completa no disponible aquí.'});
    }
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        audio.current!.paused ? play() : pause();
      } else if (e.key === 'ArrowRight') seek(Math.min(dur, audio.current!.currentTime + 2));
      else if (e.key === 'ArrowLeft') seek(Math.max(0, audio.current!.currentTime - 2));
      else if (e.key === 'f') fullscreen();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [play, dur]);

  // gancho de control de calidad: pinta un instante concreto sin depender del audio
  useEffect(() => {
    (window as any).__film = {setT, setDetail};
  }, []);
  const si = sceneIndex(t);
  return (
    <div className="app">
      <audio ref={audio} src="roque.mp3" preload="auto" />
      <div className="stage" ref={stage} onClick={() => (playing ? pause() : play())}>
        <FilmFrame t={t} detail={detail} cues={cues} showSubs={subs} svgRef={svg} head={<style>{FONT_CSS}</style>} />
        {!playing && !rec.on && (
          <button className="big" aria-label="Reproducir" onClick={(e) => (e.stopPropagation(), play())}>
            <svg viewBox="0 0 24 24" width="40" height="40"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>
          </button>
        )}
      </div>
      <div className="panel">
        <h1>Dentro de la ballena azul</h1>
        <p className="sub">Mundo Insólito Documentales · narración de Roque · {SCENES[si].n}/8 {SCENES[si].title.toLowerCase()}</p>
        <div className="row">
          <button id="b-play" onClick={() => (playing ? pause() : play())} disabled={rec.on}>{playing ? 'Pausa' : 'Reproducir'}</button>
          <button id="b-restart" onClick={restart} disabled={rec.on}>Reiniciar</button>
          <button id="b-fs" onClick={fullscreen}>Pantalla completa</button>
        </div>
        <label className="seek">
          <span>{fmt(t)}</span>
          <input id="seek" type="range" min={0} max={dur} step={0.01} value={t} onChange={(e) => seek(+e.target.value)} disabled={rec.on} />
          <span>{fmt(dur)}</span>
        </label>
        <div className="marks">
          {SCENES.map((s) => (
            <button key={s.n} className={s.n - 1 === si ? 'on' : ''} onClick={() => seek(s.a + 0.01)} disabled={rec.on} title={s.title}>
              {s.n}
            </button>
          ))}
        </div>
        <label className="sl">
          Volumen <input id="vol" type="range" min={0} max={1} step={0.01} value={vol} onChange={(e) => setVol(+e.target.value)} />
        </label>
        <label className="sl">
          Música y efectos <input id="fxvol" type="range" min={0} max={1} step={0.01} value={fxVol} onChange={(e) => setFxVol(+e.target.value)} disabled={customAudio} />
        </label>
        <label className="chk">
          <input id="subs" type="checkbox" checked={subs} onChange={(e) => setSubs(e.target.checked)} /> Subtítulos
        </label>

        <h2>Sincronización</h2>
        <p className="note">{wordsSrc}. Ningún tiempo se reparte de forma uniforme: si cargas otro audio, importa sus tiempos reales.</p>
        <label className="sl">
          Ajuste manual {offset >= 0 ? '+' : ''}
          {offset.toFixed(2)} s
          <input id="offset" type="range" min={-1} max={1} step={0.01} value={offset} onChange={(e) => setOffset(+e.target.value)} />
        </label>
        <div className="row">
          <label className="file">
            Cargar MP3
            <input id="f-mp3" type="file" accept="audio/*" onChange={(e) => onMp3(e.target.files?.[0])} />
          </label>
          <label className="file">
            Cargar JSON
            <input id="f-json" type="file" accept="application/json,.json" onChange={(e) => onJson(e.target.files?.[0])} />
          </label>
          <button id="b-export" onClick={exportJson}>Exportar JSON</button>
        </div>

        <h2>Grabación</h2>
        <p className="note">Graba la imagen (sin controles) y la mezcla de audio en tiempo real. El formato es WebM en Chrome y Firefox; no es MP4.</p>
        <div className="row">
          {!rec.on ? <button id="b-rec" onClick={startRec}>Grabar video</button> : <button id="b-stop" onClick={stopRec}>Detener</button>}
          {rec.blob && (
            <button id="b-dl" onClick={() => saveFile(`dentro-de-la-ballena-azul.${rec.mime?.includes('mp4') ? 'mp4' : 'webm'}`, rec.blob!).then((m) => setStatus({kind: 'info', text: m}))}>
              Descargar {rec.mime?.includes('mp4') ? 'MP4' : 'WebM'} ({((rec.size || 0) / 1e6).toFixed(1)} MB)
            </button>
          )}
        </div>
        <p className="perf">
          {fps ? `${fps} fps medidos · ` : ''}detalle {Math.round(detail * 100)}%{detail < 1 ? ' (reducido automáticamente)' : ''}
        </p>
        {status && <p className={`status ${status.kind}`} role="status">{status.text}</p>}

        <h2>Datos verificados</h2>
        <ul className="src">
          <li>Frecuencia cardíaca en inmersión: típica 4–8 latidos/min, mínima registrada 2. Goldbogen et al., PNAS 2019 (doi 10.1073/pnas.1914273116).</li>
          <li>Peso del corazón: ≈319 kg es una estimación del mismo estudio para una ballena de 70 t. La narración compara con una motocicleta; la cifra de 180 kg del guion no se pudo verificar y no se muestra.</li>
          <li>Mioglobina: almacena oxígeno en el músculo; en la ballena azul su concentración es baja comparada con otros mamíferos marinos (≈0,8 g/100 g, mismo estudio).</li>
          <li>Longitud hasta unos 33 m (110 pies), alimentación casi exclusiva de kril, pliegues ventrales y barbas que filtran: NOAA Fisheries.</li>
          <li>Ilustración educativa: la anatomía, el flujo y la escena microscópica son esquemas simplificados, no a escala.</li>
        </ul>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<App />);
