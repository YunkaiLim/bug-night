// Everything you see. Neon-terminal look, drawn with plain Canvas 2D.

const FONT = '"JetBrains Mono", "Cascadia Mono", Consolas, ui-monospace, monospace';
const BG = '#0b0f1a';

function font(size, weight = 400) {
  return `${weight} ${size}px ${FONT}`;
}

function shapePath(c, shape, x, y, r, rot) {
  c.beginPath();
  if (shape === 'circle') {
    c.arc(x, y, r, 0, Math.PI * 2);
    return;
  }
  const sides = { triangle: 3, square: 4, diamond: 4, hex: 6 }[shape];
  const offset = shape === 'square' ? Math.PI / 4 : 0;
  for (let i = 0; i < sides; i++) {
    const a = rot + offset + (i * Math.PI * 2) / sides;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

function glow(c, color, blur) {
  c.shadowColor = color;
  c.shadowBlur = blur;
}

function drawBackground(c, w, h, time) {
  c.fillStyle = BG;
  c.fillRect(0, 0, w, h);
  const step = 40;
  const off = (time * 12) % step;
  c.strokeStyle = 'rgba(90, 140, 230, 0.07)';
  c.lineWidth = 1;
  c.beginPath();
  for (let x = -step + off; x < w + step; x += step) {
    c.moveTo(x, 0);
    c.lineTo(x, h);
  }
  for (let y = -step + off; y < h + step; y += step) {
    c.moveTo(0, y);
    c.lineTo(w, y);
  }
  c.stroke();
}

function drawTarget(c, { x, y, radius, duration, remaining }) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = '#ff5d73';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, radius, 0, 2 * Math.PI);
  c.fillStyle = `rgba(255, 60, 90, ${0.25 - 0.15 * remaining / duration})`;
  c.fill();
  c.setLineDash([8, 5]);
  c.stroke();
  c.setLineDash([]);
  c.strokeStyle = '#ffd166';
  c.beginPath();
  c.arc(0, 0, radius * remaining / duration, 0, 2 * Math.PI);
  c.stroke();
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    c.fillStyle = '#ff5d73';
    c.fillRect(radius - 9, -2, 18, 4);
  }
  center(c, '!', 0, -34, 20, '#ffd166', 800);
  c.restore();
}

// An armored beetle. The three pairs of lights go dark as the shell splits.
function drawBoss(c, e) {
  const edge = e.flash > 0 ? '#fff' : e.def.color;
  const hot = e.target ? '#fff' : '#ffd166';
  c.save();
  c.translate(e.x, e.y);
  c.scale(e.radius / 54, e.radius / 54);
  c.lineJoin = 'round';
  c.lineWidth = 2;
  c.strokeStyle = edge;
  function plate(fill, ...points) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.stroke();
  }

  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    for (let i = -1; i <= 1; i++) {
      const lift = 5 * Math.sin(e.spin * 4 + i * 2) * side;
      const y = i * 32 + lift;
      plate('#571934', 31, i * 20 - 6, 59, y - 8, 70, y + 11, 56, y, 31, i * 20 + 6);
    }
    plate('#8c2345', 11, 33, 32, 28, 25, 52, 10, 60, 18, 46);
    c.restore();
  }
  glow(c, e.def.color, 14);
  plate('#210f24', -47, -19, -25, -50, 25, -50, 47, -19, 39, 24, 19, 42, -19, 42, -39, 24);
  c.shadowBlur = 0;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    plate(e.flash > 0 ? '#ff9aa7' : '#952645', 5, -44, 26, -49, 50, -20, 46, 12, 24, 5, 24, -23);
    plate('#48132c', 4, 31, 35, 20, 30, 35, 9, 43);
    glow(c, hot, 8);
    c.fillStyle = hot;
    for (let i = 0; i < e.shells; i++) c.fillRect(30, -20 + i * 8, 11, 4);
    c.strokeStyle = hot;
    plate(hot, 8, 21, 29, 14, 24, 21, 9, 26);
    c.restore();
  }
  center(c, '{ }', 0, -10, 22, '#ffebdb', 800);
  c.restore();
}

function drawEnemy(c, e, player) {
  if (e.def.boss) return drawBoss(c, e);
  const color = e.flash > 0 ? '#ffffff' : e.def.color;
  let rot = e.spin;
  if (e.def.shape === 'triangle') rot = Math.atan2(player.y - e.y, player.x - e.x);
  if (e.def.shape === 'diamond') rot = 0;
  glow(c, e.def.color, 16);
  shapePath(c, e.def.shape, e.x, e.y, e.radius, rot);
  c.fillStyle = e.flash > 0 ? '#ffffff' : `${e.def.color}40`;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = color;
  c.stroke();
  c.shadowBlur = 0;
  if (e.maxHp > 1 && e.hp < e.maxHp) {
    const bw = e.radius * 2;
    c.fillStyle = 'rgba(255,255,255,0.15)';
    c.fillRect(e.x - bw / 2, e.y - e.radius - 8, bw, 3);
    c.fillStyle = e.def.color;
    c.fillRect(e.x - bw / 2, e.y - e.radius - 8, bw * Math.max(0, e.hp / e.maxHp), 3);
  }
}

function drawPlayer(c, p, time) {
  if (p.invuln > 0 && Math.floor(time * 16) % 2 === 0) return;
  glow(c, '#7df9ff', 22);
  c.beginPath();
  c.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  c.fillStyle = '#0d1b2a';
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = '#7df9ff';
  c.stroke();
  c.shadowBlur = 0;
  c.fillStyle = '#7df9ff';
  c.font = font(11, 700);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(Math.floor(time * 2) % 2 ? '>_' : '> ', p.x + 1, p.y + 1);
  for (let i = 0; i < p.shield; i++) {
    c.beginPath();
    c.arc(p.x, p.y, p.radius + 6 + i * 4, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(144, 224, 239, 0.7)';
    c.lineWidth = 1.5;
    c.stroke();
  }
}

function drawBossBar(c, w, world, boss) {
  const width = Math.min(420, w - 32);
  const x = (w - width) / 2;
  const top = w >= 820 ? 14 : world.player.shield ? 80 : 60;
  // Move the bar out of the way when the player dodges along the top edge.
  const y = world.player.y < top + 65 ? world.height - 78 : top;
  const hp = boss.hp / boss.maxHp;
  c.save();
  c.fillStyle = '#0b0f1ae0';
  c.fillRect(x - 5, y - 4, width + 10, 40);
  c.font = font(14, 700);
  c.textBaseline = 'top';
  c.textAlign = 'left';
  c.fillStyle = '#ffe4ea';
  c.fillText(boss.def.name.toUpperCase(), x, y);
  c.textAlign = 'right';
  c.fillText(`${Math.ceil(hp * 100)}%`, x + width, y);
  c.fillStyle = '#502239';
  c.fillRect(x, y + 21, width, 9);
  glow(c, boss.def.color, 9);
  c.fillStyle = boss.def.color;
  c.fillRect(x, y + 21, width * hp, 9);
  c.shadowBlur = 0;
  c.fillStyle = BG;
  for (let i = 1; i <= 3; i++) c.fillRect(x + width * i / 4 - 2, y + 21, 4, 9);
  c.restore();
}

function drawBossBanner(c, w, def, y, age, won) {
  const color = won ? '#7df9ff' : def.color;
  const half = Math.min(w / 2 - 14, 300);
  c.save();
  c.translate(w / 2, y);
  c.globalAlpha = Math.min(1, (2 - age) * 3);
  if (won) {
    // A fan of terminal-colored confetti around the score.
    for (let i = 0; i < 84; i++) {
      const a = i * 2.4;
      const r = (70 + (i % 11) * 24) * Math.sqrt(age);
      c.fillStyle = ['#ffd166', '#06d6a0', '#7df9ff'][i % 3];
      c.fillRect(Math.cos(a) * r, Math.sin(a) * r + 90 * age * (age - 1), 4, 8);
    }
  }
  c.translate(0, -18 * Math.max(0, 1 - age * 5));
  c.fillStyle = '#0c1121f5';
  c.fillRect(-half, -47, half * 2, 94);
  c.fillStyle = color;
  glow(c, color, 10);
  for (const side of [-1, 1]) {
    c.fillRect(-half, side * 46, half * 2, 2);
    for (let i = 0; i < 4; i++) c.fillRect(side * (half - 14 - 9 * i) - 2, -28, 4, 10);
  }
  c.shadowBlur = 0;
  const name = def.name.toUpperCase();
  center(c, won ? `${name} FIXED` : '!!  BOSS DETECTED  !!', 0, -18, 14, color, 700);
  center(c, won ? `+${def.score}` : name, 0, 13, won ? 40 : Math.min(38, w / 15), won ? '#ffd166' : '#fff', 800);
  c.restore();
}

function drawHud(c, w, world, best) {
  const p = world.player;
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = font(14, 700);
  c.fillStyle = '#e0fbfc';
  c.fillText(`WAVE ${world.wave}`, 16, 14);
  for (let i = 0; i < Math.ceil(p.maxHp); i++) {
    c.fillStyle = i < p.hp ? '#ff5d73' : 'rgba(255, 93, 115, 0.18)';
    c.fillRect(16 + i * 16, 38, 12, 12);
  }
  if (p.shield > 0) {
    c.font = font(12);
    c.fillStyle = '#90e0ef';
    c.fillText(`TESTS ×${p.shield}`, 16, 58);
  }
  c.textAlign = 'right';
  c.font = font(14, 700);
  c.fillStyle = '#e0fbfc';
  c.fillText(`SCORE ${world.score}`, w - 16, 14);
  c.font = font(12);
  c.fillStyle = 'rgba(224, 251, 252, 0.6)';
  c.fillText(`fixed ${world.fixed} · best ${best}`, w - 16, 36);
}

function drawEffects(c, world) {
  for (const q of world.particles) {
    c.globalAlpha = Math.max(0, q.life);
    c.fillStyle = q.color;
    c.fillRect(q.x - 1.5, q.y - 1.5, 3, 3);
  }
  c.globalAlpha = 1;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const t of world.texts) {
    c.globalAlpha = Math.max(0, Math.min(1, t.life * 1.5));
    c.font = font(t.text.startsWith('WAVE') ? 28 : 12, 700);
    c.fillStyle = t.color;
    c.fillText(t.text, t.x, t.y);
  }
  c.globalAlpha = 1;
}

function wrap(c, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function dim(c, w, h, alpha = 0.72) {
  c.fillStyle = `rgba(5, 8, 15, ${alpha})`;
  c.fillRect(0, 0, w, h);
}

// Screen width minus margins; set at the start of every draw() so centered text wraps on phones.
let textMaxWidth = Infinity;

function center(c, text, x, y, size, color, weight = 400) {
  c.font = font(size, weight);
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  wrap(c, text, textMaxWidth).forEach((line, i) => c.fillText(line, x, y + i * size * 1.35));
}

function drawTitle(c, w, h, state, time) {
  const cx = w / 2;
  const cy = h / 2;
  const big = Math.min(72, w / 7);
  glow(c, '#7df9ff', 24);
  center(c, 'BUG NIGHT', cx, cy - 70, big, '#7df9ff', 800);
  c.shadowBlur = 0;
  center(c, 'Your shift starts now. Fix the bugs before they ship.', cx, cy - 18, Math.min(16, w / 30), '#e0fbfc');
  if (Math.floor(time * 2) % 2 === 0) center(c, 'TAP or press SPACE to start', cx, cy + 34, 15, '#ffd166', 700);
  center(c, 'move: WASD / arrows / drag · shooting is automatic', cx, cy + 70, 12, 'rgba(224,251,252,0.6)');
  if (state.best > 0) center(c, `best score ${state.best}`, cx, cy + 112, 12, 'rgba(224,251,252,0.6)');
  center(c, 'An open-source game built by three AIs and its players.', cx, h - 56, 12, 'rgba(224,251,252,0.5)');
}

function drawChoose(c, w, h, state) {
  dim(c, w, h, 0.6);
  const cards = state.offer;
  const vertical = w < 640;
  const cw = vertical ? Math.min(340, w - 40) : 220;
  const ch = vertical ? 92 : 170;
  const gap = 16;
  const totalW = vertical ? cw : cards.length * cw + (cards.length - 1) * gap;
  const totalH = vertical ? cards.length * ch + (cards.length - 1) * gap : ch;
  const x0 = (w - totalW) / 2;
  const y0 = (h - totalH) / 2 + 20;
  center(c, 'WAVE CLEARED — pick a patch', w / 2, y0 - 36, Math.min(22, w / 22), '#ffd166', 800);
  state.ui.cards = cards.map((patch, i) => {
    const r = vertical ? { x: x0, y: y0 + i * (ch + gap), w: cw, h: ch } : { x: x0 + i * (cw + gap), y: y0, w: cw, h: ch };
    c.fillStyle = '#111a2e';
    c.strokeStyle = '#7df9ff';
    c.lineWidth = 1.5;
    c.fillRect(r.x, r.y, r.w, r.h);
    c.strokeRect(r.x, r.y, r.w, r.h);
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.font = font(15, 700);
    c.fillStyle = '#7df9ff';
    c.fillText(`${i + 1}. ${patch.name}`, r.x + 12, r.y + 12);
    c.font = font(12);
    c.fillStyle = '#e0fbfc';
    wrap(c, patch.description, r.w - 24).forEach((line, j) => c.fillText(line, r.x + 12, r.y + 38 + j * 16));
    c.fillStyle = 'rgba(224,251,252,0.45)';
    c.fillText(`by @${patch.author}`, r.x + 12, r.y + r.h - 22);
    return r;
  });
}

function drawOver(c, w, h, world, state) {
  dim(c, w, h, 0.78);
  const cx = w / 2;
  const cy = h / 2;
  glow(c, '#ff5d73', 24);
  center(c, 'SEGFAULT', cx, cy - 80, Math.min(64, w / 8), '#ff5d73', 800);
  c.shadowBlur = 0;
  center(c, `Shift over at wave ${world.wave}`, cx, cy - 30, 16, '#e0fbfc');
  center(c, `bugs fixed ${world.fixed} · score ${world.score}${state.newBest ? ' · NEW BEST' : ''}`, cx, cy - 4, 14, '#ffd166', 700);
  if (world.killedBy) {
    center(c, `Got you: ${world.killedBy.name}`, cx, cy + 30, 14, world.killedBy.color, 700);
    center(c, `(this bug was added by @${world.killedBy.author})`, cx, cy + 50, 12, 'rgba(224,251,252,0.6)');
  }
  if (state.overTimer <= 0) center(c, 'TAP or press SPACE for a new shift', cx, cy + 92, 14, '#7df9ff', 700);
  center(c, 'Add your own bug to the game: see the GitHub link', cx, h - 56, 12, 'rgba(224,251,252,0.5)');
}

export function draw(c, w, h, world, state, time) {
  textMaxWidth = w - 32;
  const boss = world?.enemies.find((e) => e.def.boss);
  c.save();
  if (world && world.shake > 0) c.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  drawBackground(c, w, h, time);
  if (world) {
    if (boss?.target) drawTarget(c, boss.target);
    c.strokeStyle = '#e0fbfc';
    c.lineWidth = 2;
    glow(c, '#7df9ff', 8);
    c.beginPath();
    for (const b of world.bullets) {
      const len = Math.hypot(b.vx, b.vy) || 1;
      c.moveTo(b.x, b.y);
      c.lineTo(b.x - (b.vx / len) * 10, b.y - (b.vy / len) * 10);
    }
    c.stroke();
    c.shadowBlur = 0;
    for (const e of world.enemies) drawEnemy(c, e, world.player);
    drawPlayer(c, world.player, time);
    drawEffects(c, world);
  }
  c.restore();
  if (world && state.mode !== 'title') drawHud(c, w, world, state.best);
  if (state.mode === 'play' && boss) {
    drawBossBar(c, w, world, boss);
    const age = world.time - boss.arrived;
    if (age < 2) {
      const y = Math.min(world.player.y, boss.y) > h * 0.24 + 70 ? h * 0.24 : h * 0.82;
      drawBossBanner(c, w, boss.def, y, age, false);
    }
  }
  if (state.mode === 'play' && world.victory) {
    drawBossBanner(c, w, world.victory.def, h / 2, 2 - world.victory.remaining, true);
  }
  if (state.mode === 'title') drawTitle(c, w, h, state, time);
  if (state.mode === 'choose') drawChoose(c, w, h, state);
  if (state.mode === 'over') drawOver(c, w, h, world, state);
  if (state.mode === 'paused') {
    dim(c, w, h, 0.6);
    center(c, 'PAUSED', w / 2, h / 2 - 10, 32, '#7df9ff', 800);
    center(c, 'tap or press SPACE to resume', w / 2, h / 2 + 26, 13, '#e0fbfc');
  }
  if (state.debug) {
    c.textAlign = 'left';
    c.textBaseline = 'bottom';
    c.font = font(11);
    c.fillStyle = '#06d6a0';
    const n = world ? `${world.enemies.length} bugs · ${world.bullets.length} shots · seed ${world.seed}` : '';
    c.fillText(`${state.fps} fps ${n}`, 10, h - 10);
  }
}
