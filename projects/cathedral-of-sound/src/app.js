// Visitor, playback and interface. Time continues when the interface or sound is off.
'use strict';
const $ = (id) => document.getElementById(id);
const world = $('world'),
  camera = home(),
  journey = new Journey();
let engine,
  instrument,
  soundOn = false,
  hidden = false,
  menu = null,
  notifyTimer;
let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches,
  cinema = false,
  pathStart = null;
let motion = reduced ? 0.14 : 1,
  dragging = null,
  requested = 0;
const volume = $('volume'),
  seek = $('seek');
const frameMode = new URLSearchParams(location.search).has('test');
const pressed = new Set(),
  vel = { x: 0, z: 0, turn: 0, tilt: 0 };
const format = (t) =>
  String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const state = (id, value) => $(id).setAttribute('aria-checked', String(value));
const use = (id, name) =>
  $(id)
    .querySelector('use')
    .setAttribute('href', '#' + name);
function announce(msg) {
  const a = $('notice');
  a.textContent = msg;
  a.classList.add('visible');
  clearTimeout(notifyTimer);
  notifyTimer = setTimeout(() => a.classList.remove('visible'), 2400);
}
function fault(error) {
  $('fault').textContent = error.message;
  $('fault').hidden = false;
  console.error(error);
}
function emblem(id) {
  let paths = '';
  if (id === 0)
    for (let j = 0; j < 12; j++)
      paths += '<ellipse rx="8.6" ry="23" cy="-6" transform="rotate(' + j * 30 + ')" />';
  if (id === 1) for (let j = 0; j < 6; j++) paths += '<circle r="' + (6 + j * 4.4) + '"/>';
  if (id === 2)
    for (let j = 0; j < 4; j++)
      paths += '<path d="M0-30 16 0 0 30-16 0Z" transform="rotate(' + 45 * j + ')" />';
  if (id === 3)
    for (let j = 0; j < 6; j++) paths += '<ellipse rx="12" ry="29" transform="rotate(' + j * 30 + ')" />';
  if (id === 4)
    for (let j = 0; j < 8; j++)
      paths += '<path d="M0-29 9-15 0 0-9-15Z" transform="rotate(' + j * 45 + ')" />';
  return (
    '<svg aria-hidden="true" viewBox="-34 -34 68 68" fill="none" stroke="currentColor" stroke-width="1.08"><circle r="3.5" fill="currentColor"/>' +
    paths +
    '</svg>'
  );
}
function setMenu(panel) {
  if (menu === panel) panel = null;
  for (const [id, button] of [
    ['library', 'experiences'],
    ['settings', 'prefs'],
  ]) {
    $(id).hidden = id !== panel;
    $(button).setAttribute('aria-expanded', String(id === panel));
  }
  menu = panel;
}
function toggleUI(value = !hidden) {
  setMenu(null);
  hidden = value;
  document.body.classList.toggle('away', value);
  $('ui').inert = value;
  if (value) announce('Press H or click to show controls');
  else $('notice').classList.remove('visible');
}
function syncSelection() {
  $('piece').textContent = scores[requested].name;
  $('sigil').innerHTML = emblem(requested);
  for (const [j, b] of [...$('pieces').children].entries()) b.setAttribute('aria-pressed', j === requested);
  state('auto', journey.auto);
}
function select(id) {
  setMenu(null);
  journey.auto = false;
  // Resolve any pending frame time against the outgoing mix before setting a new clock.
  if (!frameMode) tick(performance.now());
  requested = id;
  journey.select(id);
  if (!engine.geometries.has(id)) buildNext();
  syncSelection();
}
for (const [id, s] of scores.entries()) {
  const b = document.createElement('button');
  const tint = ['#efcf93', '#f4a25e', '#b9eaff', '#8fcbd8', '#e39d86'][id];
  b.innerHTML = emblem(id) + '<span>' + s.name + '</span><svg class="icon"><use href="#check"/></svg>';
  b.firstChild.style.color = tint;
  b.onclick = () => select(id);
  $('pieces').append(b);
}
for (const at of starts.slice(1, -1)) {
  const mark = document.createElement('i');
  mark.style.left = at / 1.8 + '%';
  $('markers').append(mark);
}
function updateHUD() {
  const t = journey.times[journey.target] % 180,
    stage = phases[phaseIndex(t)];
  if (journey.target !== requested) {
    requested = journey.target;
    syncSelection();
  }
  if (hidden) return;
  $('stage').textContent = journey.morph ? 'Transforming' : stage;
  $('elapsed').textContent = format(t);
  $('cycle').style.setProperty('--progress', t / 1.8 + '%');
  if (!seeking) seek.value = t;
  seek.setAttribute('aria-valuetext', stage + ' ' + format(t));
  for (const [i, el] of [...$('markers').children].entries()) el.classList.toggle('lit', t >= starts[i + 1]);
}
$('experiences').onclick = () => setMenu('library');
$('prefs').onclick = () => setMenu('settings');
for (const x of document.querySelectorAll('.dismiss')) x.onclick = () => setMenu(null);
$('auto').onclick = () => {
  journey.auto = !journey.auto;
  state('auto', journey.auto);
  if (journey.auto) buildNext();
};
let seeking = false;
seek.onpointerdown = () => {
  seeking = true;
  if (!frameMode) tick(performance.now(), true);
};
seek.onpointermove = (e) => {
  let rect = seek.getBoundingClientRect(),
    t = clamp((e.clientX - rect.left) / rect.width) * 179.99;
  $('peek').textContent = phases[phaseIndex(t)] + '  ·  ' + format(t);
};
seek.oninput = () => {
  journey.seek(+seek.value);
  if (!frameMode) tick(performance.now(), true);
  updateHUD();
};
function finishSeek() {
  if (!seeking) return;
  seeking = false;
  playback.reset(performance.now());
  if (!frameMode) tick(performance.now(), true);
}
window.addEventListener('pointerup', finishSeek);
window.addEventListener('pointercancel', finishSeek);
function syncVolume() {
  const active = soundOn && +volume.value > 0;
  const label = active ? 'Mute sound' : 'Enable sound';
  $('audioLabel').textContent = active ? 'Sound on' : 'Enable sound';
  $('audio').setAttribute('aria-pressed', active);
  $('audio').setAttribute('aria-label', label);
  $('audio').title = label + ' (M)';
  $('speakerButton').setAttribute('aria-label', label);
  use('speakerButton', active ? 'speaker' : 'muted');
  document.querySelector('output').value = volume.value + '%';
  if (instrument) instrument.volume(active ? +volume.value / 100 : 0);
}
async function audioToggle(force) {
  soundOn = typeof force === 'boolean' ? force : !(soundOn && +volume.value > 0);
  if (soundOn) {
    if (+volume.value === 0) volume.value = 57;
    try {
      if (!instrument) {
        const ctx = new AudioContext();
        instrument = new Instrument(ctx);
      }
      if (instrument.ctx.state !== 'running') await instrument.ctx.resume();
      if (frameMode) instrument.update(journey.fields(), camera);
      else tick(performance.now(), true);
    } catch (e) {
      soundOn = false;
      announce('Audio unavailable. Check browser sound permissions.');
    }
  }
  syncVolume();
}
$('audio').onclick = $('speakerButton').onclick = () => audioToggle();
volume.oninput = () => {
  if (+volume.value && !soundOn) audioToggle(true);
  else syncVolume();
};
async function fullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch (e) {
    announce('Fullscreen unavailable in this window');
  }
}
document.addEventListener('fullscreenchange', () => {
  let active = !!document.fullscreenElement;
  use('fullscreen', active ? 'shrink' : 'expand');
  let label = active ? 'Exit fullscreen' : 'Enter fullscreen';
  $('fullscreen').title = label + ' (F)';
  $('fullscreen').setAttribute('aria-label', label);
});
$('fullscreen').onclick = fullscreen;
$('hideUI').onclick = $('hideAll').onclick = () => toggleUI();
$('reduced').onclick = () => {
  reduced = !reduced;
  state('reduced', reduced);
  if (reduced) setCinematic(false);
};
function stopMoving() {
  pressed.clear();
  for (const axis in vel) vel[axis] = 0;
}
function setCinematic(enabled) {
  if (enabled === cinema) return;
  cinema = enabled;
  state('cinema', cinema);
  if (cinema) {
    stopMoving();
    pathStart = { ...camera, age: 0 };
  }
}
$('cinema').onclick = () => setCinematic(!cinema);
function reset() {
  stopMoving();
  setCinematic(false);
  Object.assign(camera, home());
  setMenu(null);
}
$('reset').onclick = reset;
for (const b of $('quality').children)
  b.onclick = () => {
    for (const a of $('quality').children) a.setAttribute('aria-pressed', a === b);
    engine.quality = b.textContent;
    engine.adaptive = 1;
    times.length = 0;
  };
function control(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.tagName === 'INPUT' && e.key.startsWith('Arrow')) return;
  const k = e.key.toLowerCase();
  if (['w', 's', 'a', 'd', 'shift', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'].includes(k)) {
    e.preventDefault();
    setCinematic(false);
    pressed.add(k);
    return;
  }
  if (e.repeat) return;
  if (k === 'escape') {
    if (hidden) toggleUI(false);
    else setMenu(null);
  }
  if (k === 'm') audioToggle();
  if (k === 'h') toggleUI();
  if (k === 'e') {
    if (hidden) toggleUI(false);
    setMenu('library');
  }
  if (k === 'r') reset();
  if (k === 'c') setCinematic(!cinema);
  if (k === 'f') fullscreen();
  if (k >= '1' && k <= '5' && k.length === 1) select(+k - 1);
}
window.addEventListener('keydown', control);
window.addEventListener('keyup', (e) => pressed.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => {
  stopMoving();
  dragging = null;
  finishSeek();
});
world.onpointerdown = (e) => {
  if (e.button !== 0 || dragging) return;
  setMenu(null);
  document.activeElement.blur();
  world.setPointerCapture(e.pointerId);
  dragging = { x: e.clientX, y: e.clientY, id: e.pointerId, travel: 0 };
};
world.onpointermove = (e) => {
  if (!dragging || dragging.id !== e.pointerId) return;
  let dx = e.clientX - dragging.x,
    dy = e.clientY - dragging.y;
  dragging.travel += Math.abs(dx) + Math.abs(dy);
  dragging.x = e.clientX;
  dragging.y = e.clientY;
  if (dragging.travel > 2) setCinematic(false);
  const rate = (reduced ? 1.13 : 1.89) / Math.max(510, innerHeight);
  camera.yaw -= dx * rate;
  camera.pitch = clamp(camera.pitch + dy * rate, -1.567, 1.567);
};
world.onpointerup = (e) => {
  if (dragging && dragging.id === e.pointerId) {
    if (dragging.travel < 4 && hidden) toggleUI(false);
    dragging = null;
  }
};
world.onpointercancel = () => {
  dragging = null;
};
world.onwheel = (e) => {
  e.preventDefault();
  setCinematic(false);
  const amount = clamp(e.deltaY * (e.deltaMode === 1 ? 0.58 : 0.021), -4, 4) * (reduced ? 0.38 : 1);
  vel.x -= sin(camera.yaw) * amount;
  vel.z += cos(camera.yaw) * amount;
};
function walk(dt) {
  const held = (k) => Number(pressed.has(k)),
    speed = (held('shift') ? 9 : 4.8) * (reduced ? 0.68 : 1);
  const front = held('w') - held('s'),
    lateral = held('d') - held('a'),
    step = speed / Math.max(1, Math.hypot(front, lateral));
  const yaw = camera.yaw,
    f = 1 - Math.exp(-dt * 10),
    turnSpeed = reduced ? 0.51 : 0.93;
  if (cinema) {
    const a = pathStart,
      t = (a.age += dt) * (reduced ? 0.36 : 1);
    const curve = 1 - cos(t * 0.047),
      stride = 14 * (1 - cos(t * 0.037));
    camera.x = a.x + curve * 8 * cos(a.yaw) + stride * sin(a.yaw);
    camera.z = a.z + curve * 8 * sin(a.yaw) - stride * cos(a.yaw);
    camera.yaw = a.yaw - 0.15 * curve + 0.095 * sin(t * 0.077);
    camera.pitch = clamp(a.pitch + 0.155 * (1 - cos(t * 0.059)), -1.565, 1.565);
  } else {
    vel.x = mix(vel.x, step * (front * sin(yaw) + lateral * cos(yaw)), f);
    vel.z = mix(vel.z, step * (lateral * sin(yaw) - front * cos(yaw)), f);
    vel.turn = mix(vel.turn, turnSpeed * (held('arrowright') - held('arrowleft')), f);
    vel.tilt = mix(vel.tilt, turnSpeed * (held('arrowup') - held('arrowdown')), f);
    camera.x += vel.x * dt;
    camera.z += vel.z * dt;
    camera.yaw += vel.turn * dt;
    camera.pitch = clamp(camera.pitch + vel.tilt * dt, -1.567, 1.567);
  }
  camera.x = clamp(camera.x, -81, 81);
  camera.z = clamp(camera.z, -164, 154);
}
// Generate each score once. Compilation of a new field never resets the listener.
let worker = null,
  building = false;
function buildNext() {
  if (building || frameMode || engine.geometries.size === scores.length) return;
  const id = !engine.geometries.has(journey.target)
    ? journey.target
    : scores.findIndex((_, i) => !engine.geometries.has(i));
  if (id < 0) return;
  building = true;
  function done(packed) {
    engine.upload(id, packed);
    building = false;
    if (engine.geometries.size === scores.length) {
      worker?.terminate();
      worker = null;
    } else setTimeout(buildNext, 430);
  }
  function local() {
    // Browsers commonly prohibit file: workers. Yield between successive bays.
    const g = new Loom(721 + id * 139),
      s = scores[id],
      it = nave(g, s, id);
    function next() {
      if (it.next().done) {
        completeField(g, s, id);
        done(pack(g));
      } else setTimeout(next, 16);
    }
    next();
  }
  if (
    location.protocol === 'file:' ||
    document.documentElement.hasAttribute('data-standalone') ||
    !window.Worker
  ) {
    local();
    return;
  }
  try {
    if (!worker) worker = new Worker('src/build.js');
    worker.onmessage = (e) => done(e.data);
    worker.onerror = () => {
      worker.terminate();
      worker = null;
      local();
    };
    worker.postMessage(id);
  } catch (e) {
    local();
  }
}
const playback = new PlaybackClock();
let rendered = 0,
  refresh = 1 / 60,
  lastAudio = 0,
  times = [];
function tick(now, forceAudio = false) {
  if (document.hidden) return;
  // Notes advance in samples. Input and the mix slider keep their real-time
  // durations even if the audio device stalls under load.
  const scoreDelta = playback.elapsed(now, instrument?.ctx);
  const dt = playback.wallDelta;
  if (!seeking) {
    if (engine.geometries.has(journey.target)) journey.advance(scoreDelta, motion, dt);
    else {
      // An early selection can beat the background builder. Keep all audible fields
      // alive and start the full twenty-second crossfade once the new mesh arrives.
      journey.flow += scoreDelta * motion;
      journey.weights.forEach((weight, i) => {
        if (weight > 0) journey.times[i] += scoreDelta;
      });
    }
  }
  let left = Math.min(0.27, dt);
  while (left > 0) {
    const part = Math.min(0.025, left);
    walk(part);
    left -= part;
  }
  motion = mix(motion, reduced ? 0.14 : 1, 1 - Math.exp(-dt * 3));
  if (instrument && (forceAudio || now - lastAudio >= 24)) {
    instrument.update(journey.fields(), camera, playback.audioTime ?? instrument.ctx.currentTime, seeking);
    lastAudio = now;
  }
}
function draw() {
  const offset =
    frameMode || seeking || !instrument
      ? 0
      : playback.presentationOffset(instrument.ctx, performance.now(), refresh);
  engine.render(camera, journey.fields(offset), motion);
  updateHUD();
}
function animate(now) {
  tick(performance.now());
  const interval = (now - rendered) / 1000;
  if (rendered && interval > 0.003 && interval < 0.022) refresh = mix(refresh, interval, 0.2);
  if (engine.quality === 'Auto' && rendered > 0) {
    times.push(now - rendered);
    if (times.length >= 26 || (times.length >= 4 && Math.min(...times) > 82)) {
      const ms = times.sort((a, b) => a - b)[Math.floor(times.length / 2)];
      if (ms > 82) engine.adaptive = Math.min(engine.adaptive, 0.76);
      else if (ms > 32) engine.adaptive = Math.max(0.71, engine.adaptive - 0.17);
      times.length = 0;
    }
  }
  rendered = now;
  draw();
  requestAnimationFrame(animate);
}
document.addEventListener('visibilitychange', () => {
  playback.reset(performance.now());
  if (!document.hidden && !frameMode) tick(performance.now(), true);
  if (instrument) instrument.volume(document.hidden || !soundOn ? 0 : +volume.value / 100);
});
world.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  announce('Restoring the resonance field…');
});
world.addEventListener('webglcontextrestored', () => location.reload());
try {
  engine = new Sanctuary(world);
  engine.quality = frameMode ? 'Balanced' : 'Auto';
  syncSelection();
  syncVolume();
  state('reduced', reduced);
  draw();
  if (!frameMode) {
    playback.reset(performance.now());
    setInterval(() => tick(performance.now()), 40);
    requestAnimationFrame(animate);
    setTimeout(buildNext, 850);
  }
} catch (error) {
  fault(error);
}
