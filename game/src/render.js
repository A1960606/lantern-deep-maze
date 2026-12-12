import { random } from './random.js';

const TAU = Math.PI * 2;

function fit(canvas) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(canvas.clientWidth * ratio);
  const h = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return { w, h, ratio };
}

function pool(ctx, x, y, radius, rgb, opacity) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, 'rgba(' + rgb + ',' + opacity + ')');
  glow.addColorStop(1, 'rgba(' + rgb + ',0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function diamond(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * .7, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * .7, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function makeTile(wall, variation) {
  const image = document.createElement('canvas');
  image.width = image.height = 96;
  const ctx = image.getContext('2d');
  const rng = random(variation * 1039 + Number(wall));
  const tint = variation * 1.2;
  const shade = (r, g, b) => 'rgb(' + (r + tint) + ',' + (g + tint) + ',' + (b + tint) + ')';
  ctx.fillStyle = wall ? '#171522' : shade(32, 30, 46);
  ctx.fillRect(0, 0, 96, 96);
  if (wall) {
    ctx.fillStyle = '#211a2a';
    ctx.fillRect(1, 69, 94, 25);
    for (let column = 0; column < 2; column++) {
      const x = column * 48 + 3;
      ctx.fillStyle = column ? '#554b66' : '#55485e';
      ctx.fillRect(x, 74, 43, 5);
      ctx.fillStyle = '#2b2538';
      ctx.fillRect(x, 79, 43, 11);
    }
    ctx.fillStyle = '#0e0d19';
    ctx.fillRect(0, 93, 96, 3);
    ctx.fillStyle = shade(88, 75, 103);
    ctx.fillRect(1, 1, 94, 70);
    const face = ctx.createLinearGradient(0, 4, 87, 74);
    face.addColorStop(0, shade(75, 69, 92));
    face.addColorStop(.55, shade(54, 49, 72));
    face.addColorStop(1, shade(44, 39, 57));
    ctx.fillStyle = face;
    ctx.fillRect(4, 5, 87, 62);
    ctx.fillStyle = '#1c1928';
    ctx.fillRect(4, 67, 87, 4);
    ctx.fillRect(91, 4, 3, 65);
    ctx.strokeStyle = '#282336';
    ctx.lineWidth = 1.35;
    const seam = 30 + rng() * 23;
    ctx.beginPath();
    ctx.moveTo(seam, 5);
    ctx.lineTo(seam - 4, 23);
    ctx.lineTo(seam + 1, 31);
    ctx.lineTo(seam - 7, 43);
    ctx.lineTo(seam - 6, 67);
    ctx.moveTo(seam, 31);
    ctx.lineTo(68, 35);
    ctx.lineTo(82, 31);
    ctx.lineTo(91, 32);
    ctx.stroke();
    ctx.strokeStyle = '#82718c60';
    ctx.beginPath();
    ctx.moveTo(8, 9);
    ctx.lineTo(seam - 8, 9);
    ctx.moveTo(seam + 9, 36);
    ctx.lineTo(62, 39);
    ctx.lineTo(83, 36);
    ctx.stroke();
  } else {
    for (let row = 0; row < 3; row++) {
      for (let col = -1; col < 3; col++) {
        const x = col * 37 + (row % 2) * 19;
        const y = row * 32;
        ctx.fillStyle = shade(34 + rng() * 6, 32 + rng() * 5, 48 + rng() * 6);
        ctx.fillRect(x + 1, y + 1, 35, 30);
        ctx.fillStyle = '#17162280';
        ctx.fillRect(x + 1, y + 30, 35, 2);
        ctx.fillStyle = '#72677c38';
        ctx.fillRect(x + 2, y + 1, 33, 1);
      }
    }
  }
  // A repeating grain pattern gives both the masonry and flagstones a worn surface.
  const grain = document.createElement('canvas');
  grain.width = grain.height = 48;
  const brush = grain.getContext('2d');
  for (let i = 0; i < 190; i++) {
    brush.fillStyle = i % 3 ? '#14102032' : '#ddd0de24';
    brush.fillRect(rng() * 48, rng() * 48, rng() * 2 + .4, rng() * 1.7 + .5);
  }
  ctx.fillStyle = ctx.createPattern(grain, 'repeat');
  ctx.fillRect(0, 0, 96, 96);
  return image;
}

function drawPortal(ctx, exit, time, featured) {
  const size = featured ? 1.38 : exit.open ? 1.18 : 1;
  const open = exit.open;
  ctx.save();
  ctx.translate(exit.x, exit.y + .05);
  ctx.scale(size, size);
  ctx.scale(1, .67);
  ctx.rotate(time * .28);
  pool(ctx, 0, 0, 1.7, '151,89,248', open || featured ? .56 : .33);
  for (let ring = 0; ring < 3; ring++) {
    ctx.strokeStyle = ['#debdff', '#a867e2', '#8d65c6'][ring];
    ctx.lineWidth = [.017, .045, .012][ring];
    ctx.beginPath();
    ctx.arc(0, 0, .35 + ring * .067, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate(i * TAU / 8);
    diamond(ctx, .47, 0, i % 2 ? .035 : .061, '#d0adff');
    ctx.restore();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(exit.x, exit.y + .16);
  ctx.beginPath();
  ctx.moveTo(-.35 * size, .06);
  ctx.lineTo(-.35 * size, -.43 * size);
  ctx.quadraticCurveTo(-.34 * size, -.72 * size, 0, -.87 * size);
  ctx.quadraticCurveTo(.34 * size, -.72 * size, .35 * size, -.43 * size);
  ctx.lineTo(.35 * size, .06);
  ctx.closePath();
  const stream = ctx.createLinearGradient(-.4, 0, .35, -.65);
  stream.addColorStop(0, '#2d194b');
  stream.addColorStop(.53, open ? '#b67cf5' : '#653e9b');
  stream.addColorStop(1, '#352044');
  ctx.fillStyle = stream;
  ctx.fill();
  ctx.strokeStyle = '#503870';
  ctx.lineWidth = .144 * size;
  ctx.stroke();
  ctx.strokeStyle = '#bb94e9';
  ctx.lineWidth = .037 * size;
  ctx.stroke();

  ctx.save();
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(-.38 * size, (-.9 + i * .12) * size);
    ctx.quadraticCurveTo(Math.sin(time * 2 + i) * .28, (i * .1 - .46) * size, .38 * size, (i * .12 - .86) * size);
    ctx.strokeStyle = i % 2 ? '#ccabff65' : '#eacfff9a';
    ctx.lineWidth = .016;
    ctx.stroke();
  }
  if (!open) {
    ctx.strokeStyle = '#281d3a';
    ctx.lineWidth = .04;
    for (const x of [-.19, 0, .19]) {
      ctx.beginPath();
      ctx.moveTo(x * size, -.9 * size);
      ctx.lineTo(x * size, .1);
      ctx.stroke();
    }
  }
  ctx.restore();
  diamond(ctx, 0, -.88 * size, .104 * size, '#fae3ff');
  if (!open) diamond(ctx, 0, -.41 * size, .107 * size, '#efc8ff');
  ctx.restore();
}

function drawKey(ctx, key, time) {
  const y = key.y - .09 + Math.sin(time * 3 + key.x) * .07;
  pool(ctx, key.x, y, .83, '255,138,46', .75);
  diamond(ctx, key.x, y, .26, '#d55d3c');
  diamond(ctx, key.x, y - .02, .208, '#ffb660');
  diamond(ctx, key.x - .035, y - .085, .106, '#fff0b3');
  ctx.fillStyle = '#f7aa5f';
  ctx.fillRect(key.x - .045, y + .16, .09, .16);
  ctx.fillRect(key.x, y + .26, .13, .052);
  for (let i = 0; i < 4; i++) {
    const angle = time + i * TAU / 4;
    diamond(ctx, key.x + Math.cos(angle) * .39, y + Math.sin(angle) * .26, .032, '#f9c189');
  }
}

function drawWisp(ctx, wisp, time) {
  const y = wisp.y - .1 + Math.sin(time * 4 + wisp.phase) * .07;
  pool(ctx, wisp.x, y, .87, '180,100,255', .66);
  ctx.save();
  ctx.translate(wisp.x, y);
  for (let i = 0; i < 5; i++) {
    const angle = time * 1.9 + i * 1.25;
    diamond(ctx, Math.cos(angle) * .42, Math.sin(angle) * .35, .032 + i * .005, '#dba3fc');
  }
  ctx.beginPath();
  ctx.moveTo(-.27, .13);
  ctx.bezierCurveTo(-.38, -.19, -.11, -.35, 0, -.31);
  ctx.bezierCurveTo(.17, -.39, .39, -.14, .26, .11);
  ctx.quadraticCurveTo(.24, .25, .38, .3);
  ctx.quadraticCurveTo(.13, .39, .04, .24);
  ctx.quadraticCurveTo(-.11, .37, -.27, .13);
  ctx.fillStyle = '#332044';
  ctx.fill();
  ctx.strokeStyle = '#bf8cf2';
  ctx.lineWidth = .031;
  ctx.stroke();
  diamond(ctx, -.1, -.055, .063, '#efd8ff');
  diamond(ctx, .092, -.055, .063, '#efd8ff');
  ctx.restore();
}

function drawPlayer(ctx, player, time, invulnerable) {
  const sway = player.walking ? Math.sin(time * 19) * .044 : 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  if (invulnerable && Math.floor(time * 16) % 2) ctx.globalAlpha = .47;
  ctx.beginPath();
  ctx.ellipse(0, .21, .35, .14, 0, 0, TAU);
  ctx.fillStyle = '#130f1aab';
  ctx.fill();
  ctx.translate(0, sway);
  ctx.fillStyle = '#302340';
  ctx.fillRect(-.13, .15, .083, .15);
  ctx.fillRect(.048, .15, .083, .15);
  ctx.fillStyle = '#4f384e';
  ctx.strokeStyle = '#e39c75';
  ctx.lineWidth = .024;
  ctx.beginPath();
  ctx.moveTo(-.138, -.12);
  ctx.quadraticCurveTo(-.25, .01, -.235, .23);
  ctx.quadraticCurveTo(0, .33, .23, .195);
  ctx.quadraticCurveTo(.16, -.04, .12, -.12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-.18, -.095);
  ctx.quadraticCurveTo(-.21, -.37, 0, -.42);
  ctx.quadraticCurveTo(.21, -.35, .185, -.095);
  ctx.quadraticCurveTo(0, .05, -.18, -.095);
  ctx.fillStyle = '#a25d67';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(player.facing * .049, -.18, .113, .09, 0, 0, TAU);
  ctx.fillStyle = '#38273d';
  ctx.fill();
  ctx.fillStyle = '#f9ce9c';
  ctx.fillRect(player.facing * .05 - .061, -.183, .033, .022);
  ctx.fillRect(player.facing * .05 + .029, -.183, .033, .022);
  const lanternX = player.facing * .29;
  pool(ctx, lanternX, .023, .42, '255,159,62', .7);
  ctx.strokeStyle = '#fad39c';
  ctx.strokeRect(lanternX - .046, -.105, .092, .067);
  ctx.fillStyle = '#a95242';
  ctx.fillRect(lanternX - .095, -.062, .19, .225);
  ctx.fillStyle = '#fff2ae';
  ctx.fillRect(lanternX - .057, -.035, .114, .155);
  ctx.restore();
}

export function createRenderer(canvas, minimap) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const map = minimap.getContext('2d');
  const fog = document.createElement('canvas');
  const mask = fog.getContext('2d');
  const tiles = [false, true].map(wall =>
    Array.from({ length: 8 }, (_, index) => makeTile(wall, index)));
  const dustRng = random(429);
  const dust = Array.from({ length: 130 }, () => [dustRng(), dustRng(), dustRng()]);
  let projection;

  function render(state, time, scene) {
    const { world, player, particles, invulnerable } = state;
    const { w, h, ratio } = fit(canvas);
    if (!w || !h) return;
    const feature = scene === 'title';
    const scale = Math.max(w / (feature ? 15 : 16.2), h / 10.7, 37 * ratio);
    const ref = feature ? world.exit : player;
    const cinematic = feature || scene === 'cleared';
    const edge = .55 * scale;
    const offset = (ideal, dimension) =>
      Math.min(edge, Math.max(dimension - world.size * scale - edge, ideal));
    const ox = offset(w * (cinematic ? .74 : .5) - ref.x * scale, w);
    const oy = offset(h * (feature ? .49 : .52) - ref.y * scale, h);
    projection = { ox, oy, scale, ratio };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#10101d';
    ctx.fillRect(0, 0, w, h);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    const firstY = Math.max(0, Math.floor(-oy / scale));
    const lastY = Math.min(world.size, Math.ceil((h - oy) / scale));
    const firstX = Math.max(0, Math.floor(-ox / scale));
    const lastX = Math.min(world.size, Math.ceil((w - ox) / scale));
    for (let y = firstY; y < lastY; y++) {
      for (let x = firstX; x < lastX; x++) {
        const variant = (Math.imul(x + 131, y + 73) ^ (x << 3) ^ (y << 4)) & 7;
        ctx.drawImage(tiles[world.grid[y][x]][variant], x, y, 1.012, 1.012);
      }
    }

    const px = player.x + .25 * player.facing;
    const py = player.y;
    const portalVisible = feature || Math.hypot(world.exit.x - px, world.exit.y - py) < 5.9;
    pool(ctx, px, py, 5.8, '239,140,70', feature ? .37 : .44);
    if (portalVisible) {
      pool(ctx, world.exit.x, world.exit.y, feature ? 6.1 : cinematic ? 4.7 : 2.1, '155,84,245', cinematic ? .49 : .29);
      drawPortal(ctx, world.exit, time, feature);
    }
    for (const key of world.keys) if (!key.taken) drawKey(ctx, key, time);
    for (const wisp of world.wisps) drawWisp(ctx, wisp, time);
    drawPlayer(ctx, player, time, invulnerable);
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      diamond(ctx, p.x, p.y, p.size, p.color);
    }
    ctx.globalAlpha = 1;
    if (state.mousePath?.length && !feature) {
      const target = state.mousePath.at(-1);
      for (const step of state.mousePath) {
        if (Math.hypot(step.x - player.x, step.y - player.y) < 4) {
          diamond(ctx, step.x, step.y, step === target ? .082 : .031, '#ffe1a1a8');
        }
      }
    }

    if (fog.width !== w || fog.height !== h) {
      fog.width = w;
      fog.height = h;
    }
    mask.setTransform(1, 0, 0, 1, 0, 0);
    mask.globalCompositeOperation = 'source-over';
    mask.clearRect(0, 0, w, h);
    mask.fillStyle = cinematic ? '#121120af' : '#0b0c18ec';
    mask.fillRect(0, 0, w, h);
    mask.globalCompositeOperation = 'destination-out';
    mask.setTransform(scale, 0, 0, scale, ox, oy);
    pool(mask, px, py, (feature ? 6.9 : 5.55) + Math.sin(time * 3.1) * .12, '0,0,0', 1);
    pool(mask, px, py, feature ? 4.9 : 4.15, '0,0,0', .91);
    if (portalVisible) pool(mask, world.exit.x, world.exit.y, feature ? 7.6 : cinematic ? 5.6 : 1.55, '0,0,0', cinematic ? .94 : .65);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fog, 0, 0);
    const vignette = ctx.createRadialGradient(w * .55, h * .49, h * .23, w * .54, h * .49, Math.max(w, h) * .66);
    vignette.addColorStop(0, '#0d0d1c00');
    vignette.addColorStop(1, '#0d0d1c82');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    for (const [rx, ry, phase] of dust) {
      const x = ((rx + time * .007 * (phase + .25)) % 1) * w;
      const y = (ry + Math.sin(time * .45 + phase * TAU) * .022) * h;
      const near = 1 - Math.hypot((x - ox) / scale - px, (y - oy) / scale - py) / (feature ? 9 : 4.8);
      if (near <= 0) continue;
      ctx.globalAlpha = near * (.27 + phase * .61);
      const size = (phase + .25) * ratio * 1.4;
      ctx.fillStyle = phase > .55 ? '#ffd0a3' : '#b395ed';
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
    drawMap(state);
  }

  function drawMap({ world, player, visited, keys }) {
    const { w, h } = fit(minimap);
    if (!w || !h) return;
    const scale = Math.min(w, h) / (world.size + 2);
    map.setTransform(1, 0, 0, 1, 0, 0);
    map.fillStyle = '#10101d';
    map.fillRect(0, 0, w, h);
    map.setTransform(scale, 0, 0, scale, (w - world.size * scale) / 2, (h - world.size * scale) / 2);
    for (let y = 0; y < world.size; y++) {
      for (let x = 0; x < world.size; x++) {
        map.fillStyle = '#242137';
        map.fillRect(x + .42, y + .42, .16, .16);
      }
    }
    map.fillStyle = '#766386';
    for (const cell of visited) {
      map.fillRect(cell % world.size + .06, Math.floor(cell / world.size) + .06, .9, .9);
    }
    if (keys > 0) {
      pool(map, world.exit.x, world.exit.y, 2.3, '170,130,255', .65);
      diamond(map, world.exit.x, world.exit.y, .85, '#cbb5ff');
    }
    map.fillStyle = '#ffd091';
    map.beginPath();
    map.arc(player.x, player.y, .61, 0, TAU);
    map.fill();
    map.fillStyle = '#fff2ce';
    map.beginPath();
    map.arc(player.x, player.y, .31, 0, TAU);
    map.fill();
  }

  function toWorld(x, y) {
    if (!projection) return null;
    const { ox, oy, scale, ratio } = projection;
    return { x: (x * ratio - ox) / scale, y: (y * ratio - oy) / scale };
  }

  return { render, toWorld };
}
