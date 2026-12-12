import { playSound, setMuted, unlockAudio } from './audio.js';
import { createRenderer } from './render.js';
import { burst, createLevel, goTo, tick, timeBonus, updateParticles } from './run.js';
import { cellId, distance, maxMazeSize, route } from './world.js';

const elements = Object.fromEntries(
  [...document.querySelectorAll('[id]')].map(element => [element.id, element]),
);
const params = new URLSearchParams(location.search);
const shot = ['start', 'play', 'end'].includes(params.get('shot')) ? params.get('shot') : null;
const seed = params.get('seed') || (shot ? '1' : String(crypto.getRandomValues(new Uint32Array(1))[0]));
const renderer = createRenderer(elements.maze, elements.map);
const held = new Set();
const mapped = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ShiftLeft', 'ShiftRight']);
const recordKey = 'lantern-deep-records-v1';
let state = createLevel(seed);
let mode = 'title';
let muted = false;
let clock = 0;
let records = readRecords();
let dirty = true;

function readRecords() {
  try {
    const value = JSON.parse(localStorage.getItem(recordKey));
    return {
      score: Number.isFinite(value?.score) ? value.score : 0,
      times: value?.times && typeof value.times === 'object' ? value.times : {},
    };
  } catch {
    return { score: 0, times: {} };
  }
}

function saveRecords(cleared) {
  if (shot) return;
  records = readRecords();
  records.score = Math.max(state.score, records.score);
  if (cleared) {
    records.times[state.level] = Math.min(state.time, records.times[state.level] || Infinity);
  }
  try {
    localStorage.setItem(recordKey, JSON.stringify(records));
  } catch {
    // Play continues if the browser blocks storage.
  }
}

function timeText(seconds) {
  const whole = Math.floor(seconds);
  return String(Math.floor(whole / 60)).padStart(2, '0') + ':' + String(whole % 60).padStart(2, '0');
}

function results() {
  const values = [['Time', timeText(state.time)], ['Steps', String(state.steps)], ['Score', String(state.score)]];
  elements.results.replaceChildren(...values.map(([label, value]) => {
    const wrap = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    wrap.append(term, detail);
    return wrap;
  }));
}

const screens = {
  title: {
    eyebrow: 'A lantern in the dark',
    heading: 'Lantern <em>Deep</em>',
    description: 'Find three ember keys to open the gate. Keep your lantern close and watch for shadow wisps.',
    action: 'Start expedition',
  },
  paused: {
    eyebrow: 'Expedition paused',
    heading: 'Take a breath',
    description: 'Your lantern will be here when you return.',
    action: 'Resume expedition',
  },
  cleared: {
    eyebrow: 'Gate unsealed',
    heading: 'Depth cleared',
    description: 'The next passage leads into a larger maze.',
    action: 'Descend to the next depth',
  },
  lost: {
    eyebrow: 'Expedition ended',
    heading: 'The lantern fades',
    description: 'The shadow wisps claimed your last heart.',
    action: 'Start again',
  },
};

function setMode(next) {
  mode = next;
  held.clear();
  if (mode !== 'play') state.player.walking = false;
  elements.overlay.hidden = mode === 'play';
  elements.pause.disabled = mode !== 'play' && mode !== 'paused';
  elements.pause.setAttribute('aria-label', mode === 'paused' ? 'Resume' : 'Pause');
  elements.pause.textContent = mode === 'paused' ? '▶' : 'Ⅱ';
  if (mode !== 'play') {
    const screen = screens[mode];
    const showResults = mode === 'cleared' || mode === 'lost';
    elements.overlay.classList.toggle('title-screen', mode === 'title');
    elements.overlay.classList.toggle('clear-screen', mode === 'cleared');
    elements.eyebrow.textContent = screen.eyebrow;
    elements.heading.innerHTML = screen.heading;
    elements.description.textContent = mode === 'cleared' && state.world.size === maxMazeSize
      ? 'The next passage leads into a new maze.'
      : screen.description;
    elements.action.textContent = screen.action;
    elements.results.hidden = !showResults;
    if (showResults) results();
    const bestScore = 'Best score ' + records.score.toLocaleString('en-US');
    const bestTime = records.times[state.level];
    if (mode === 'title') {
      elements.note.textContent = records.score
        ? 'Enter to start · ' + bestScore
        : 'Enter to start · Move with WASD, arrows, or click';
    } else if (mode === 'paused') {
      elements.note.textContent = 'Press P or Esc to resume';
    } else {
      elements.note.textContent = bestScore + (bestTime == null ? '' : ' · Best depth time ' + timeText(bestTime));
    }
    if (mode !== 'title' && !shot) elements.action.focus({ preventScroll: true });
  } else if (document.activeElement === elements.action) {
    elements.action.blur();
  }
  dirty = true;
}

function launch() {
  unlockAudio();
  if (mode === 'paused') {
    setMode('play');
    return;
  }
  if (mode === 'lost') state = createLevel(seed);
  if (mode === 'cleared') state = createLevel(seed, state.level + 1, state.score);
  setMode('play');
  playSound('start');
}

function togglePause() {
  if (mode === 'play') setMode('paused');
  else if (mode === 'paused') setMode('play');
}

function toggleMute() {
  muted = !muted;
  setMuted(muted);
  elements.mute.setAttribute('aria-pressed', String(muted));
  elements.mute.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
  elements.mute.title = muted ? 'Unmute (M)' : 'Mute (M)';
  elements.mute.textContent = muted ? '♪̸' : '♪';
}

function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function updateHud() {
  setText(elements.depth, String(state.level).padStart(2, '0'));
  setText(elements.time, timeText(state.time));
  setText(elements.steps, String(state.steps).padStart(3, '0'));
  setText(elements.count, state.keys + ' / 3');
  setText(elements['key-icons'], ['◆', '◆', '◆'].map((icon, index) => index < state.keys ? icon : '◇').join(' '));
  setText(elements.explored, Math.round(state.visited.size / state.totalFloor * 100) + '% EXPLORED');
  setText(elements['heart-label'], state.hearts + ' / 3');
  if (elements.hearts.dataset.count !== String(state.hearts)) {
    elements.hearts.dataset.count = state.hearts;
    elements.hearts.setAttribute('aria-label', state.hearts + ' of 3 hearts');
    elements.hearts.innerHTML = Array.from({ length: 3 }, (_, index) =>
      index < state.hearts ? '<span aria-hidden="true">♥</span>' : '<span class="lost" aria-hidden="true">♡</span>').join('');
  }
  const stamina = String(Math.ceil(state.stamina));
  elements.stamina.style.width = stamina + '%';
  setText(elements['stamina-value'], stamina + '%');
  elements['stamina-meter'].setAttribute('aria-valuenow', stamina);

  if (mode === 'cleared') {
    setText(elements.objective, 'Gate crossed');
    setText(elements.hint, 'The next depth awaits beyond the gate.');
  } else if (state.keys === 3) {
    setText(elements.objective, 'The gate is open');
    setText(elements.hint, 'Follow the violet diamond on the survey map.');
  } else if (state.keys > 0) {
    setText(elements.objective, 'Exit marked');
    setText(elements.hint, 'Find ' + (3 - state.keys === 1 ? 'one more ember key' : 'two more ember keys') + ' to unseal it.');
  } else {
    setText(elements.objective, 'The sealed gate');
    setText(elements.hint, 'Find three ember keys in the maze’s dead ends.');
  }
}

function notify(event) {
  playSound(event);
  if (event === 'key') {
    elements.status.textContent = state.keys === 3
      ? 'All three keys found. The gate is open.'
      : 'Ember key found. ' + state.keys + ' of 3. The exit is on your survey map.';
    saveRecords(false);
  }
  if (event === 'hurt') elements.status.textContent = 'A wisp hit you. Hearts remaining: ' + state.hearts;
  if (event === 'open' || event === 'end') {
    saveRecords(event === 'open');
    setMode(event === 'open' ? 'cleared' : 'lost');
  }
}

function preparePreview(state, scene) {
  const { world, player } = state;
  const survey = route(world, world.start);
  const cellNear = (x, y, avoid = null) => {
    const goal = { x, y };
    return survey.order.map(([col, row]) => ({ x: col + .5, y: row + .5 }))
      .filter(cell => !avoid || distance(cell, avoid) > 1)
      .reduce((nearest, cell) => distance(cell, goal) < distance(nearest, goal) ? cell : nearest);
  };
  if (scene === 'title') {
    Object.assign(world.exit, cellNear(world.size * .69, world.size * .46), { open: false });
    Object.assign(player, cellNear(world.exit.x - 2.25, world.exit.y + 1.6, world.exit));
    world.wisps = [];
    world.keys = [];
    if (shot) {
      const trail = route(world, world.start, player).path;
      for (const step of trail) state.visited.add(cellId(world, step));
    }
    state.visited.add(cellId(world, player));
    return;
  }

  const end = scene === 'cleared';
  const scenicKey = world.keys.reduce((closest, key) =>
    distance(key, world.exit) < distance(closest, world.exit) ? key : closest);
  const [first, second] = world.keys.filter(key => key !== scenicKey);
  const vantage = cellNear(scenicKey.x * .63 + world.exit.x * .37 - 1,
    scenicKey.y * .63 + world.exit.y * .37);
  Object.assign(player, end ? world.exit : vantage);
  const itinerary = [world.start, first, ...(end ? [second, scenicKey] : []), player];
  const walked = itinerary.slice(1).flatMap((stop, index) => route(world, itinerary[index], stop).path);
  state.visited = new Set([cellId(world, world.start), ...walked.map(cell => cellId(world, cell))]);
  state.steps = walked.length;
  state.time = end ? 94.6 : 47.3;
  state.keys = end ? 3 : 1;
  state.hearts = 2;
  state.stamina = end ? 89 : 68;
  state.score = end ? 750 + timeBonus(state) : 250;
  first.taken = true;
  if (end) {
    second.taken = scenicKey.taken = world.exit.open = true;
    burst(state, player.x, player.y, true);
    updateParticles(state, .46);
  } else {
    const wisp = cellNear(player.x - 2.1, player.y + .35, player);
    Object.assign(world.wisps[0], wisp);
    burst(state, player.x - .24, player.y + .28);
    updateParticles(state, .71);
  }
}

elements.seed.textContent = 'Seed ' + seed;
elements.action.addEventListener('click', launch);
elements.mute.addEventListener('click', toggleMute);
elements.pause.addEventListener('click', togglePause);
elements.maze.addEventListener('pointerdown', event => {
  if (shot || mode !== 'play' || event.button !== 0) return;
  unlockAudio();
  const bounds = elements.maze.getBoundingClientRect();
  const target = renderer.toWorld(event.clientX - bounds.left, event.clientY - bounds.top);
  if (target && distance(target, state.player) <= 6) goTo(state, target);
});
window.addEventListener('keydown', event => {
  if (shot) return;
  if (mapped.has(event.code)) {
    if (mode === 'play') {
      event.preventDefault();
      held.add(event.code);
    }
    return;
  }
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'KeyM') toggleMute();
  if (event.code === 'Escape' || event.code === 'KeyP') togglePause();
  if (event.code === 'KeyR') {
    event.preventDefault();
    state = createLevel(seed);
    setMode('play');
    unlockAudio();
    playSound('start');
  }
  if (event.code === 'Enter' && mode !== 'play' &&
      (!document.activeElement?.matches('button') || document.activeElement === elements.action)) {
    event.preventDefault();
    launch();
  }
});
window.addEventListener('keyup', event => held.delete(event.code));
window.addEventListener('blur', () => {
  held.clear();
  if (!shot && mode === 'play') togglePause();
});

const titleState = shot ? state : createLevel(seed);
const openingMode = shot === 'end' ? 'cleared' : shot === 'play' ? 'play' : 'title';
preparePreview(openingMode === 'title' ? titleState : state, openingMode);
if (shot) {
  records = openingMode === 'cleared' ? { score: state.score, times: { 1: state.time } } : { score: 0, times: {} };
}
setMode(openingMode);

function draw() {
  updateHud();
  renderer.render(mode === 'title' ? titleState : state, shot ? 6.35 : clock, mode);
}

if (shot) {
  for (const button of document.querySelectorAll('button')) button.disabled = true;
  draw();
  new ResizeObserver(draw).observe(elements.stage);
} else {
  let last = performance.now();
  const pressed = (a, b) => Number(held.has(a) || held.has(b));
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (mode !== 'paused') clock += dt;
    if (mode === 'play') {
      const input = {
        x: pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft'),
        y: pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp'),
        sprint: Boolean(pressed('ShiftLeft', 'ShiftRight')),
      };
      const slices = Math.max(1, Math.ceil(dt * 90));
      for (let i = 0; i < slices && mode === 'play'; i++) tick(state, input, dt / slices, notify);
    } else if (mode === 'cleared' || mode === 'lost') {
      updateParticles(state, dt);
    }
    if (mode !== 'paused' || dirty) draw();
    dirty = false;
    requestAnimationFrame(frame);
  }
  new ResizeObserver(() => { dirty = true; }).observe(elements.stage);
  requestAnimationFrame(frame);
}
