import { hash, random } from './random.js';
import { cellId, distance, generate, move, route } from './world.js';

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

export function createLevel(seed, level = 1, score = 0) {
  const world = generate(seed, level);
  return {
    world, level, score, time: 0, steps: 0, keys: 0, hearts: 3, stamina: 100,
    player: { ...world.start, facing: 1, walking: false },
    visited: new Set([cellId(world, world.start)]),
    totalFloor: route(world, world.start).order.length,
    invulnerable: 0, knockback: { x: 0, y: 0 }, exhausted: false,
    mousePath: [], particles: [], rng: random(hash(seed + ':fx:' + level)),
  };
}

export function goTo(state, target) {
  const { world, player } = state;
  const col = Math.floor(target.x);
  const row = Math.floor(target.y);
  if (world.grid[row]?.[col] !== 0) return;
  state.mousePath = [
    { x: Math.floor(player.x) + .5, y: Math.floor(player.y) + .5 },
    ...route(world, player, target).path,
  ];
}

export function burst(state, x, y, purple = false) {
  const colors = purple ? ['#c1a0ff', '#f2c4ff', '#a265dd'] : ['#ffe0a0', '#fda663', '#e96c59'];
  for (let i = 0; i < 28; i++) {
    const angle = state.rng() * Math.PI * 2;
    const speed = .5 + state.rng() * 3.3;
    const life = .35 + state.rng() * .9;
    state.particles.push({
      x, y, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
      life, maxLife: life, size: .024 + state.rng() * .057, color: colors[i % colors.length],
    });
  }
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.dx * dt;
    p.y += p.dy * dt;
    p.dy += 1.1 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter(p => p.life > 0);
}

export function timeBonus(state) {
  return Math.max(0, Math.ceil(60 + state.totalFloor * .9 - state.time)) * 5;
}

function advanceWisp(world, wisp, player, dt) {
  const gap = distance(wisp, player);
  const chase = gap < 4.15 ? route(world, wisp, player).path : null;
  const chasing = chase && chase.length <= 6;
  if (distance(wisp, wisp.target) < .08) {
    wisp.returning = !wisp.returning;
    wisp.target = wisp.returning ? wisp.home : wisp.patrolEnd;
    wisp.path = [];
  }
  const target = chasing ? player : wisp.target;
  const goal = cellId(world, target);
  if (goal !== wisp.goal) {
    const anchor = wisp.path[0] ?? { x: Math.floor(wisp.x) + .5, y: Math.floor(wisp.y) + .5 };
    wisp.path = [anchor, ...route(world, anchor, target).path];
    wisp.goal = goal;
  }
  if (wisp.path.length && distance(wisp, wisp.path[0]) < .035) wisp.path.shift();
  const next = wisp.path[0] ?? target;
  const dx = next.x - wisp.x;
  const dy = next.y - wisp.y;
  const length = Math.hypot(dx, dy);
  if (length > 0) {
    const speed = Math.min(length, dt * (chasing ? 2.43 : 1.28));
    move(world, wisp, dx / length * speed, dy / length * speed, .15);
  }
}

export function tick(state, input, dt, notify) {
  const { world, player, knockback } = state;
  state.time += dt;
  state.invulnerable = Math.max(0, state.invulnerable - dt);
  let { x, y } = input;
  if (x || y) state.mousePath = [];
  const target = state.mousePath[0];
  if (target) {
    x = target.x - player.x;
    y = target.y - player.y;
  }
  const length = Math.hypot(x, y);
  const sprint = input.sprint && length > .02 && !state.exhausted;
  state.stamina = Math.min(100, Math.max(0, state.stamina + dt * (sprint ? -36 : 23)));
  if (state.stamina === 0) state.exhausted = true;
  if (state.stamina >= 30) state.exhausted = false;

  const previous = cellId(world, player);
  const startX = player.x;
  const startY = player.y;
  if (length > 0) {
    const budget = (sprint ? 5.6 : 3.55) * dt;
    const step = target ? Math.min(length, budget) : budget;
    const dx = x / length * step;
    const dy = y / length * step;
    move(world, player, dx, dy);
    // Guide cardinal input back to the corridor center if a corner blocks it.
    if (!target && player.x === startX && player.y === startY && Boolean(x) !== Boolean(y)) {
      const driftX = y ? Math.floor(player.x) + .5 - player.x : 0;
      const driftY = x ? Math.floor(player.y) + .5 - player.y : 0;
      const nextCol = Math.floor(player.x) + Math.sign(x);
      const nextRow = Math.floor(player.y) + Math.sign(y);
      if (world.grid[nextRow]?.[nextCol] === 0) {
        move(world, player, clamp(driftX, budget), clamp(driftY, budget));
        move(world, player, dx, dy);
      }
    }
    if (Math.abs(x) > .03) player.facing = Math.sign(x);
  }
  if (target && distance(player, target) < .035) state.mousePath.shift();
  move(world, player, knockback.x * dt, knockback.y * dt);
  knockback.x *= Math.exp(-dt * 9);
  knockback.y *= Math.exp(-dt * 9);
  player.walking = distance(player, { x: startX, y: startY }) > .005;
  const cell = cellId(world, player);
  if (cell !== previous) {
    state.visited.add(cell);
    state.steps++;
  }

  for (const key of world.keys) {
    if (key.taken || distance(key, player) > .45) continue;
    key.taken = true;
    state.keys++;
    state.score += 250;
    burst(state, key.x, key.y);
    world.exit.open = state.keys === world.keys.length;
    notify('key');
  }
  if (world.exit.open && distance(world.exit, player) < .52) {
    state.score += timeBonus(state);
    burst(state, world.exit.x, world.exit.y, true);
    notify('open');
    return;
  }

  for (const wisp of world.wisps) {
    advanceWisp(world, wisp, player, dt);
    const gap = distance(wisp, player);
    if (gap >= .38 || state.invulnerable > 0) continue;
    state.hearts--;
    state.invulnerable = 1.7;
    state.mousePath = [];
    knockback.x = gap > .001 ? (player.x - wisp.x) / gap * 6.7 : -player.facing * 6.7;
    knockback.y = gap > .001 ? (player.y - wisp.y) / gap * 6.7 : 0;
    burst(state, player.x, player.y, true);
    notify(state.hearts ? 'hurt' : 'end');
  }
  updateParticles(state, dt);
}
