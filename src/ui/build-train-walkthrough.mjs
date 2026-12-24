import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const HTML_FILE = path.join(ROOT, 'dist', 'azuma-demo.html');
const SCRIPT_FILE = path.join(HERE, 'train-walkthrough.js');
const STYLE_FILE = path.join(HERE, 'train-walkthrough.css');
const SURVEY_START = '<!-- AZUMA SURVEY EXPLORER: START -->';
const SURVEY_END = '<!-- AZUMA SURVEY EXPLORER: END -->';
const START = '<!-- AZUMA TRAIN WALKTHROUGH: START -->';
const END = '<!-- AZUMA TRAIN WALKTHROUGH: END -->';
const AUTO_TOUR = 'new URLSearchParams(location.search).has("notour")||k.start(!0)';
const MANUAL_TOUR = 'new URLSearchParams(location.search).has("notour")||window.__azumaWalkthroughEnabled||k.start(!0)';
const WALKTHROUGH_FLAG = '<script>window.__azumaWalkthroughEnabled=true;</script>';
const IMPORT_MAP = '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/"}}</script>';
const SHORT_WALK_CAMERA = 'y:1.72,z:0,minX:';
const STANDING_WALK_CAMERA = 'y:2.8,z:0,minX:';
const PANTO_CAMERA_OLD = 'panto:{label:"Pantograph",key:"9",tx:m_,ty:4.3,tz:0,az:142,el:7,d:17,fov:34}';
const PANTO_CAMERA_NEW = 'panto:{label:"Pantograph",key:"9",tx:-41.85,ty:4.8,tz:0,az:142,el:26,d:8.5,fov:38}';

function regionFor(start, end) {
  return new RegExp(`${start.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${end.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
}

let html = fs.readFileSync(HTML_FILE, 'utf8');
if (!html.includes('"three/addons/"')) {
  const head = html.match(/<head\b[^>]*>/i);
  if (!head) throw new Error('Cannot find the head tag for the Three.js import map.');
  html = html.replace(head[0], `${head[0]}\n${IMPORT_MAP}`);
}
if (!html.includes(WALKTHROUGH_FLAG)) {
  const head = html.match(/<head\b[^>]*>/i);
  if (!head) throw new Error('Cannot find the head tag for the walkthrough startup flag.');
  html = html.replace(head[0], `${head[0]}\n${WALKTHROUGH_FLAG}`);
}

if (html.includes(AUTO_TOUR)) html = html.replace(AUTO_TOUR, MANUAL_TOUR);
else if (!html.includes(MANUAL_TOUR)) {
  throw new Error('Cannot find the default auto-tour startup code in the standalone demo.');
}

if (html.includes(SHORT_WALK_CAMERA)) html = html.replace(SHORT_WALK_CAMERA, STANDING_WALK_CAMERA);
else if (!html.includes(STANDING_WALK_CAMERA)) {
  throw new Error('Cannot find the interior camera height in the standalone demo.');
}

if (html.includes(PANTO_CAMERA_OLD)) html = html.replace(PANTO_CAMERA_OLD, PANTO_CAMERA_NEW);
else if (!html.includes(PANTO_CAMERA_NEW)) {
  throw new Error('Cannot find the pantograph inspection camera preset in the standalone demo.');
}

const oldSurveyRegion = regionFor(SURVEY_START, SURVEY_END);
if (oldSurveyRegion.test(html)) html = html.replace(oldSurveyRegion, '');
else if (html.includes(SURVEY_START) || html.includes(SURVEY_END)) {
  throw new Error('The previous survey integration markers are incomplete; refusing to alter the demo.');
}

const glbPath = path.join(ROOT, 'tripo_projects', 'pantograph', 'export', 'pantograph_realistic.glb');
const glbBase64 = fs.readFileSync(glbPath).toString('base64');

const bogieGlbPath = path.join(ROOT, 'tripo_projects', 'bogie', 'export', 'bogie_wheel_rigged.glb');
const bogieGlbBase64 = fs.readFileSync(bogieGlbPath).toString('base64');

const dellnerCouplerGlbPath = path.join(ROOT, 'tripo_projects', 'dellner_coupler', 'export', 'dellner_coupler_part.glb');
const dellnerCouplerGlbBase64 = fs.readFileSync(dellnerCouplerGlbPath).toString('base64');

let script = fs.readFileSync(SCRIPT_FILE, 'utf8');
if (!script.includes('__PANTOGRAPH_GLB_BASE64__')) {
  throw new Error('Cannot find the pantograph GLB placeholder in train-walkthrough.js.');
}
script = script.replace('__PANTOGRAPH_GLB_BASE64__', glbBase64);

if (!script.includes('__BOGIE_GLB_BASE64__')) {
  throw new Error('Cannot find the Bogie GLB placeholder.');
}

script = script.replace('__BOGIE_GLB_BASE64__', bogieGlbBase64);

if (!script.includes('__DELLNER_COUPLER_GLB_BASE64__')) {
  throw new Error('Cannot find the Dellner coupler GLB placeholder in train-walkthrough.js.');
}

script = script.replace('__DELLNER_COUPLER_GLB_BASE64__', dellnerCouplerGlbBase64);

const engineGlbPath = path.join(ROOT, 'tripo_projects', 'engine', 'export', '12v1600engine_refined.glb');
const engineGlbBase64 = fs.readFileSync(engineGlbPath).toString('base64');
if (!script.includes('__ENGINE_GLB_BASE64__')) {
  throw new Error('Cannot find the engine GLB placeholder in train-walkthrough.js.');
}
script = script.replace('__ENGINE_GLB_BASE64__', engineGlbBase64);
const block = `${START}\n<style>\n${fs.readFileSync(STYLE_FILE, 'utf8')}\n</style>\n<script>\n${script}\n</script>\n${END}`;
const walkthroughRegion = regionFor(START, END);
if (walkthroughRegion.test(html)) html = html.replace(walkthroughRegion, block);
else if (html.includes(START) || html.includes(END)) {
  throw new Error('The walkthrough integration markers are incomplete.');
} else if (html.includes('</body>')) {
  html = html.replace('</body>', `${block}\n</body>`);
} else {
  throw new Error('Cannot find the closing body tag in the existing Azuma demo.');
}

fs.writeFileSync(HTML_FILE, html);
console.log(`Enhanced the existing Azuma demo with train-first coach and cab walkthrough navigation.`);
