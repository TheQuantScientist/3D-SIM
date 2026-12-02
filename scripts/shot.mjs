// Screenshots of the built demo for review (headless Chromium via Playwright).
//   node scripts/shot.mjs out.png                         one shot after load
//   node scripts/shot.mjs --plan plan.json                several shots: [{"eval": "APP.view('side')", "wait": 1500, "out": "a.png"}, ...]
//   options: --size 1600x900  --wait 2500  --eval "<js>"  --url <query string, e.g. ?notour>
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};
const [W, H] = opt('--size', '1600x900').split('x').map(Number);
const plan = opt('--plan') ? JSON.parse(fs.readFileSync(opt('--plan'), 'utf8')) : [{eval: opt('--eval'), wait: Number(opt('--wait', 2500)), out: args.find((a) => a.endsWith('.png')) || 'shot.png'}];
const browser = await chromium.launch({args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport: {width: W, height: H}, deviceScaleFactor: Number(opt('--dpr', 1))});
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto(pathToFileURL(path.join(ROOT, 'dist/azuma-demo.html')).href + opt('--url', ''));
await page.waitForFunction(() => window.APP && window.APP.ready, null, {timeout: 60000}).catch(() => logs.push('APP not ready'));
for (const s of plan) {
  if (s.eval) await page.evaluate(s.eval);
  await page.waitForTimeout(s.wait ?? 1500);
  await page.screenshot({path: s.out});
  console.log('wrote', s.out);
}
const info = await page.evaluate(() => window.APP?.info?.()).catch(() => null);
if (info) console.log(JSON.stringify(info));
for (const l of logs.slice(0, 30)) console.log(l);
await browser.close();
