/* Start-up timing of the PRODUCTION build (`npm run build` first): `vite-node scripts/boot-time.ts [runs=3]`. Serves dist/ with vite preview (own process), loads the page in Chrome SwiftShader
 * and prints, best / median of N: main script fetched + evaluated (resource timing), splash hidden (the game is drawn). SwiftShader makes the renderer slow: read it as a relative number. */
import { spawn } from 'node:child_process';
import { launch } from './lib/harness';
const runs = Number(process.argv[2] ?? 3), port = 4791;
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const br = await launch();
try {
  await sleep(2500);
  const rows: Array<{ js: number; ready: number; dcl: number }> = [];
  for (let i = 0; i < runs; i++) {
    const ctx = await br.createBrowserContext(); const page = await ctx.newPage(); await page.setViewport({ width: 1280, height: 800 });
    await page.goto(`http://localhost:${port}/?size=64&seed=61`, { waitUntil: 'domcontentloaded' });
    const t0 = Date.now();
    await page.waitForFunction(() => !document.getElementById('splash') || document.getElementById('splash')!.classList.contains('done'), { timeout: 60000, polling: 50 });
    const ready = Date.now() - t0;
    const m = await page.evaluate(() => { const r = performance.getEntriesByType('resource').filter((e) => /assets\/index-.*\.js/.test(e.name))[0] as PerformanceResourceTiming | undefined; const n = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming; return { js: r ? r.responseEnd : -1, dcl: n.domContentLoadedEventEnd }; });
    rows.push({ js: Math.round(m.js), ready: Math.round(ready + m.dcl), dcl: Math.round(m.dcl) });
    await ctx.close();
  }
  const med = (k: 'js' | 'ready' | 'dcl') => rows.map((r) => r[k]).sort((a, b) => a - b)[rows.length >> 1];
  console.log(JSON.stringify(rows)); console.log(`main js fetched at ${med('js')} ms, DOMContentLoaded ${med('dcl')} ms, splash done at ~${med('ready')} ms (median of ${runs})`);
} finally { await br.close(); srv.kill(); }
