import { hash, random } from './random.js';

export const maxMazeSize = 49;

const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const center = ([x, y]) => ({ x: x + 0.5, y: y + 0.5 });

export function generate(seed, level) {
  const rng = random(hash(seed + ':' + level));
  const size = Math.min(maxMazeSize, 21 + (level - 1) * 4);
  const grid = Array.from({ length: size }, () => new Uint8Array(size).fill(1));
  const start = center([1, 1]);
  const stack = [[1, 1]];
  grid[1][1] = 0;

  while (stack.length) {
    const [x, y] = stack.at(-1);
    const choices = directions.filter(([dx, dy]) =>
      grid[y + dy * 2]?.[x + dx * 2] === 1);
    if (!choices.length) {
      stack.pop();
      continue;
    }
    const [dx, dy] = choices[Math.floor(rng() * choices.length)];
    grid[y + dy][x + dx] = 0;
    grid[y + dy * 2][x + dx * 2] = 0;
    stack.push([x + dx * 2, y + dy * 2]);
  }

  const world = { grid, size, start };
  // Supplement sparse trees with side passages that end between a room and a parallel hall.
  const deadEnds = () => route(world, start).order.filter(([x, y]) =>
    (x !== 1 || y !== 1) &&
    directions.filter(([dx, dy]) => grid[y + dy][x + dx] === 0).length === 1);
  let leaves = deadEnds();
  if (leaves.length < 5) {
    for (let y = 2; y < size - 1; y += 2) {
      for (let x = 2; x < size - 1; x += 2) {
        if (directions.filter(([dx, dy]) => grid[y + dy][x + dx] === 0).length === 1) {
          grid[y][x] = 0;
        }
      }
    }
    leaves = deadEnds();
  }

  const exitCell = leaves.pop();
  const far = leaves.slice(Math.floor(leaves.length / 4));
  const keys = [];
  for (let index = 0; index < 3; index++) {
    const pool = far.length ? far : leaves.filter(cell => !keys.includes(cell));
    const [cell] = pool.splice(Math.floor(rng() * pool.length), 1);
    keys.push(cell);
  }
  world.exit = center(exitCell);
  world.exit.open = false;
  world.keys = keys.map(cell => ({ ...center(cell), taken: false }));

  const candidates = route(world, start).order.slice(18)
    .filter(cell => (cell[0] !== exitCell[0] || cell[1] !== exitCell[1]) && !world.keys.some(key =>
      key.x === cell[0] + 0.5 && key.y === cell[1] + 0.5));
  world.wisps = Array.from({ length: Math.min(9, level + 2) }, () => {
    const [cell] = candidates.splice(Math.floor(rng() * candidates.length), 1);
    const home = center(cell);
    const nearby = route(world, home).order.slice(4, 16);
    const target = center(nearby[Math.floor(rng() * nearby.length)]);
    return { ...home, home, target, patrolEnd: target, returning: false, phase: rng() * 6.28, path: [] };
  });
  return world;
}

export function route(world, from, to) {
  const { grid, size } = world;
  const start = Math.floor(from.y) * size + Math.floor(from.x);
  const end = to ? Math.floor(to.y) * size + Math.floor(to.x) : -1;
  const parents = new Int32Array(size * size).fill(-1);
  const queue = [start];
  const order = [];
  parents[start] = start;
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    const x = cell % size;
    const y = Math.floor(cell / size);
    order.push([x, y]);
    if (cell === end) {
      const path = [];
      for (let step = end; step !== start; step = parents[step]) {
        path.push(center([step % size, Math.floor(step / size)]));
      }
      return { order, path: path.reverse() };
    }
    for (const [dx, dy] of directions) {
      const next = cell + dx + dy * size;
      if (grid[y + dy]?.[x + dx] === 0 && parents[next] === -1) {
        parents[next] = cell;
        queue.push(next);
      }
    }
  }
  return { order, path: [] };
}

export function move(world, actor, dx, dy, radius = 0.21) {
  const clear = (x, y) => {
    for (let row = Math.floor(y - radius); row <= Math.floor(y + radius); row++) {
      for (let col = Math.floor(x - radius); col <= Math.floor(x + radius); col++) {
        if (world.grid[row]?.[col] !== 0) return false;
      }
    }
    return true;
  };
  if (clear(actor.x + dx, actor.y)) actor.x += dx;
  if (clear(actor.x, actor.y + dy)) actor.y += dy;
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const cellId = (world, actor) => Math.floor(actor.y) * world.size + Math.floor(actor.x);
