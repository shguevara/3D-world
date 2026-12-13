// Takes the evidence screenshots from the production build. Run: npm run screenshots
import { mkdirSync } from 'node:fs';
import { DOCS, frames, launch, open, serveBuild, settled } from './harness.mjs';

const DESKTOP = { width: 1672, height: 941 };

/** Put the model at a chosen place in a beat, so the picture can be taken again exactly. */
const at = (pallet, phase, progress) => `
  const j = window.journey;
  if (j.mech.snapshot().transport === 'playing') j.togglePlay();
  for (let i = 0; i < 4000; i++) {
    const s = j.mech.snapshot();
    if (s.activePallet === '${pallet}' && s.phase === '${phase}' && s.phaseProgress >= ${progress}) break;
    j.mech.advance(0.0005);
  }`;

const SHOTS = [
  ['01-opening-hero', DESKTOP, ''],
  ['02-revealed-movement', DESKTOP, `window.journey.toggleSeparated();`],
  ['03-beneath-the-dial', DESKTOP, `window.journey.chapter(2);`],
  ['04-mainspring-cutaway', DESKTOP, `window.journey.chapter(3);`],
  ['05-gear-train', DESKTOP, `window.journey.chapter(4);`],
  ['06-escapement-entry-pallet', DESKTOP, `window.journey.chapter(5);${at('entry', 'impulse', 0.45)}`],
  ['07-escapement-exit-pallet', DESKTOP, `window.journey.chapter(5);${at('exit', 'impulse', 0.45)}`],
  ['08-final-complete-watch', DESKTOP, `window.journey.chapter(6);`],
  ['09-behind-the-hands', DESKTOP, `window.journey.chapter(6);window.journey.seeThrough();`],
  ['10-rate-experiment', DESKTOP, `window.journey.chapter(6);window.journey.rateExperiment();`],
  ['11-narrow-layout', { width: 390, height: 844 }, `window.journey.chapter(5);${at('entry', 'impulse', 0.45)}`],
  ['12-narrow-opening', { width: 390, height: 844 }, ''],
  ['13-diagram-mode', DESKTOP, `window.journey.setPref('diagram', true);window.journey.chapter(5);${at('entry', 'impulse', 0.45)}`],
];

mkdirSync(DOCS, { recursive: true });
const server = await serveBuild();
const browser = await launch();
let failed = 0;
for (const [name, viewport, script] of SHOTS) {
  const { ctx, page, errors } = await open(browser, server.url, { viewport, hasTouch: viewport.width < 900 });
  if (script) await page.evaluate(`(() => {${script}})()`);
  await settled(page);
  await frames(page);
  await page.screenshot({ path: `${DOCS}${name}.png` });
  console.log(name, errors.length ? `ERRORS: ${errors.join(' | ')}` : 'ok');
  failed += errors.length;
  await ctx.close();
}
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
