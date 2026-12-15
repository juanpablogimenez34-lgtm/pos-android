// Empaqueta el reproductor de «Dentro de la ballena azul · PREMIUM» en una sola página HTML (React + motor SVG inline).
// Uso: node scripts/build-ballena-artifact.mjs  →  out/ballena-premium-artifact/{index.html, roque.mp3, fx.m4a}
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'out/ballena-premium-artifact');
fs.mkdirSync(outDir, {recursive: true});
const r = await build({
  entryPoints: [path.join(root, 'src/episodes/ballena-azul-premium/artifact/main.tsx')],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  target: ['es2019'],
  jsx: 'automatic',
  loader: {'.woff2': 'base64', '.json': 'json'},
  define: {'process.env.NODE_ENV': '"production"'},
  legalComments: 'none',
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = `
:root{color-scheme:dark;--bg:#020a12;--panel:#06141f;--ink:#eaf6ff;--dim:#9fbad0;--acc:#ffd23f;--line:#163247}
:root[data-theme=light]{--bg:#e8f3fa;--panel:#ffffff;--ink:#05202f;--dim:#3d5f74;--line:#c6dbe8;color-scheme:light}
@media (prefers-color-scheme: light){:root:not([data-theme=dark]){--bg:#e8f3fa;--panel:#ffffff;--ink:#05202f;--dim:#3d5f74;--line:#c6dbe8;color-scheme:light}}
*{box-sizing:border-box;min-width:0}
html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 Montserrat,system-ui,sans-serif;overflow-x:clip}
.app{display:grid;grid-template-columns:minmax(0,auto) minmax(0,380px);gap:24px;justify-content:center;align-items:start;padding-block:20px;padding-left:max(3vw,16px,env(safe-area-inset-left,0px));padding-right:max(3vw,16px,env(safe-area-inset-right,0px))}
.stage{position:relative;aspect-ratio:9/16;height:min(calc(100vh - 40px),1100px);max-width:100%;background:#000;border-radius:14px;overflow:hidden;cursor:pointer;box-shadow:0 20px 60px #0008}
.stage:fullscreen{height:100vh;width:auto;margin:auto;border-radius:0;background:#000}
.big{position:absolute;inset:0;margin:auto;width:96px;height:96px;border-radius:50%;border:0;background:#ffd23fee;color:#05202f;display:grid;place-items:center;cursor:pointer}
.panel{display:flex;flex-direction:column;gap:12px}
h1{font-size:30px;line-height:1.05;margin:4px 0 0;font-weight:900}
h2{font-size:17px;margin:14px 0 0;font-weight:800}
.sub,.note,.perf{color:var(--dim);margin:0;font-size:14px}
.row{display:flex;flex-wrap:wrap;gap:8px}
button,.file,.dl{min-height:44px;padding:10px 16px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font:700 15px Montserrat,system-ui,sans-serif;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
#b-play,#b-rec{background:var(--acc);color:#05202f;border-color:var(--acc)}
button:disabled{opacity:.45;cursor:default}
button:focus-visible,input:focus-visible,.file:focus-within{outline:3px solid var(--acc);outline-offset:2px}
.file input{position:absolute;width:1px;height:1px;opacity:0}
.file{position:relative}
.seek{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;font-variant-numeric:tabular-nums;font-size:14px}
input[type=range]{width:100%;accent-color:var(--acc);height:28px}
.sl{display:grid;gap:2px;font-size:14px;color:var(--dim)}
.chk{display:flex;gap:8px;align-items:center;font-size:15px}
.chk input{width:20px;height:20px;accent-color:var(--acc)}
.marks{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
.marks button{padding:0;min-height:36px;justify-content:center;font-size:14px}
.marks .on{background:var(--acc);color:#05202f;border-color:var(--acc)}
.status{margin:0;padding:10px 12px;border-radius:10px;font-size:14px}
.status.error{background:#5a1018;color:#ffe2e5}
.status.info{background:#0d3048;color:#dff2ff}
.src{margin:0;padding-left:18px;color:var(--dim);font-size:13.5px;display:grid;gap:6px}
@media (max-width:820px){.app{grid-template-columns:minmax(0,1fr)}.stage{height:auto;width:100%;max-height:none}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
`;
const html = `<title>Dentro de la ballena azul</title>
<meta name="claude:search" content="Documental animado vertical sobre la ballena azul con la narración de Roque: corazón, anatomía, circulación, mioglobina, alimentación con kril y filtración por barbas. Reproductor con subtítulos sincronizados, búsqueda por escenas, volumen, pantalla completa, importación de MP3 y JSON de tiempos y grabación en WebM. Estilo cinematográfico submarino en 9:16.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;800;900&display=swap" rel="stylesheet">
<style>${css}</style>
<div id="root"><p style="padding:24px">Cargando el documental…</p></div>
<script>${js}</script>
`;
fs.writeFileSync(path.join(outDir, 'index.html'), html);
fs.copyFileSync(path.join(root, 'public/audio/ballena-premium/roque.mp3'), path.join(outDir, 'roque.mp3'));
fs.copyFileSync(path.join(root, 'public/audio/ballena-premium/fx.m4a'), path.join(outDir, 'fx.m4a'));
console.log('✔', path.relative(root, outDir), `index.html ${(html.length / 1e3).toFixed(0)} KB`);
