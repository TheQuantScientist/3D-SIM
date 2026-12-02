// Bundles src/main.js into one self-contained, offline HTML file: dist/azuma-demo.html (three.js, fonts and CSS inlined).
// Also writes dist/azuma-data.json: the normalized data layer (train, vehicles, systems, devices, stations, sources).
//   node scripts/build.mjs           production build (minified)
//   SIMS_DEBUG=1 node scripts/...    unminified, for debugging
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import * as esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const NM = path.join(ROOT, 'node_modules');

const b64 = (f) => fs.readFileSync(path.join(NM, f)).toString('base64');
const FONTS = [
  `@font-face{font-family:'Inter';font-weight:100 900;font-style:normal;font-display:block;src:url(data:font/woff2;base64,${b64('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')}) format('woff2');}`,
  ...[400, 600].map((w) => `@font-face{font-family:'JetBrains Mono';font-weight:${w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${b64(`@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${w}-normal.woff2`)}) format('woff2');}`),
].join('\n');

export async function build({minify = !process.env.SIMS_DEBUG, quiet = false} = {}) {
  const t0 = Date.now();
  fs.mkdirSync(DIST, {recursive: true});
  const res = await esbuild.build({
    entryPoints: [path.join(ROOT, 'src/main.js')],
    bundle: true,
    format: 'esm',
    minify,
    write: false,
    target: 'es2022',
    legalComments: 'none',
    logLevel: 'warning',
  });
  const js = res.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const css = fs.readFileSync(path.join(ROOT, 'src/ui/style.css'), 'utf8');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Azuma · Class 801 Interactive Product Demo</title>
<meta name="description" content="Interactive 3D demo of the Hitachi Class 801 Azuma: exterior, formation, systems, devices, monitoring and ECML stations.">
<style>
${FONTS}
${css}
</style>
</head>
<body>
<div id="app"></div>
<script type="module">
${js}
</script>
</body>
</html>
`;
  const out = path.join(DIST, 'azuma-demo.html');
  fs.writeFileSync(out, html);
  // the data layer as JSON, for traceability and reuse by other tools
  const imp = (f) => import(pathToFileURL(path.join(ROOT, 'src/data', f)).href + `?t=${Date.now()}`);
  try {
    const [{SOURCES, CONFIDENCE}, {TRAIN, SPECS, GEOM, VEHICLES}, {SYSTEMS}, {DEVICES, DEVICE_TYPES, CATEGORIES}, {STATIONS, CONTEXT_PLACES, ROUTE}] = await Promise.all(
      ['sources.js', 'train.js', 'systems.js', 'devices.js', 'stations.js'].map(imp),
    );
    const data = {generated: new Date().toISOString(), sources: SOURCES, confidence: CONFIDENCE, train: TRAIN, specs: SPECS, geometry: GEOM, vehicles: VEHICLES, systems: SYSTEMS, deviceTypes: DEVICE_TYPES, categories: CATEGORIES, devices: DEVICES, stations: STATIONS, contextPlaces: CONTEXT_PLACES, route: ROUTE};
    fs.writeFileSync(path.join(DIST, 'azuma-data.json'), JSON.stringify(data, null, 2));
  } catch (e) {
    console.warn('data export skipped:', e.message);
  }
  if (!quiet) console.log(`${path.relative(ROOT, out)}  ${(html.length / 1024).toFixed(0)} KB  ${Date.now() - t0} ms`);
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await build();
