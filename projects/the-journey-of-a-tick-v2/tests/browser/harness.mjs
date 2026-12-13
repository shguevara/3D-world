// Shared by the browser tests, the screenshots and the benchmark.
// They all run against the production build, served locally, in a real GPU-backed browser.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { arch, cpus, release, totalmem, version } from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const DOCS = `${ROOT}docs/evidence/`;

/** Set BROWSER=chrome to use an installed Google Chrome instead of Microsoft Edge. */
const channel = process.env.BROWSER ?? 'msedge';
const gpuFlags = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-gpu', '--ignore-gpu-blocklist'];

export async function serveBuild() {
  if (!process.env.SKIP_BUILD || !existsSync(`${ROOT}dist/index.html`)) await build({ root: ROOT, logLevel: 'warn' });
  const server = await preview({ root: ROOT, logLevel: 'warn', preview: { port: 4179, strictPort: false, open: false } });
  return { url: server.resolvedUrls.local[0], close: () => server.close() };
}

export const launch = (extra = {}) => chromium.launch({ channel, args: gpuFlags, ...extra });

export async function open(browser, url, options = {}) {
  const { init, route, ready = true, ...context } = options;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...context });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 400)));
  page.on('pageerror', (e) => errors.push(`uncaught: ${e.message.slice(0, 400)}`));
  if (init) await page.addInitScript(init);
  if (route) await route(page);
  const started = Date.now();
  await page.goto(url);
  if (ready) await page.waitForFunction(() => window.journey?.ready, null, { timeout: 60_000 });
  return { ctx, page, errors, readyMs: Date.now() - started };
}

/** Let the renderer catch up with the state. */
export const frames = (page, n = 3) => page.evaluate((k) => new Promise((done) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : done()); f(); }), n);

/** Wait until camera and layers have arrived. */
export const settled = async (page) => {
  await page.waitForFunction(() => !window.journey.stage || !window.journey.stage.travelling, null, { timeout: 15_000 });
  await page.waitForTimeout(900);
};

export const snapshot = (page) => page.evaluate(() => ({ ...window.journey.mech.snapshot() }));

export async function environment(page) {
  const gpu = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const e = gl?.getExtension('WEBGL_debug_renderer_info');
    return { renderer: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unavailable', userAgent: navigator.userAgent, devicePixelRatio, screen: `${screen.width}x${screen.height}` };
  });
  let adapters = 'unavailable';
  if (process.platform === 'win32') {
    try {
      adapters = execFileSync('powershell', ['-NoProfile', '-Command', "(Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name + ' (driver ' + $_.DriverVersion + ')' }) -join '; '"], { encoding: 'utf8' }).trim();
    } catch {
      // Left as unavailable.
    }
  }
  const pkg = (name) => JSON.parse(readFileSync(`${ROOT}node_modules/${name}/package.json`, 'utf8')).version;
  return {
    date: new Date().toISOString(),
    os: `${version()} ${release()} ${arch()}`,
    cpu: `${cpus()[0].model.trim()} (${cpus().length} logical cores)`,
    memoryGB: +(totalmem() / 2 ** 30).toFixed(1),
    displayAdapters: adapters,
    webglRenderer: gpu.renderer,
    browser: `${channel} ${page.context().browser().version()}`,
    userAgent: gpu.userAgent,
    node: process.version,
    three: pkg('three'),
    vite: pkg('vite'),
    playwright: pkg('playwright-core'),
  };
}
