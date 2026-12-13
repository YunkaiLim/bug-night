// Everything you see. Neon-terminal look, drawn with plain Canvas 2D.

import { BANNER_TIME, ENRAGE_AT, VICTORY_TIME } from './boss.js';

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

function drawEnemy(c, e, player) {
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

// --- Boss -----------------------------------------------------------------------

// Line lengths and indents of the "code" scrolling inside the boss. Fixed, so it never flickers.
const CODE_LINES = [0.62, 0.38, 0.8, 0.5, 0.26, 0.7, 0.44, 0.58, 0.32, 0.74, 0.2, 0.66];
const CODE_INDENT = [0, 1, 1, 2, 2, 1, 0, 1, 2, 3, 1, 0];

/** The Legacy Codebase: a giant source file with a dog-eared corner, endless code and angry eyes. */
function drawBoss(c, e, boss, player, time, white = false) {
  const enraged = boss.enraged;
  const flash = white || e.flash > 0;
  const s = e.radius * (enraged ? 1 + Math.sin(time * 14) * 0.04 : 1 + Math.sin(time * 3) * 0.015);
  const fold = s * 0.4;
  const accent = enraged ? '#ff5d73' : e.def.color;
  c.save();
  c.translate(e.x, e.y);
  c.rotate(Math.sin(time * 1.6) * (enraged ? 0.1 : 0.05));
  const outline = () => {
    c.beginPath();
    c.moveTo(-s, -s);
    c.lineTo(s - fold, -s);
    c.lineTo(s, -s + fold);
    c.lineTo(s, s);
    c.lineTo(-s, s);
    c.closePath();
  };
  glow(c, accent, enraged ? 36 : 26);
  outline();
  c.fillStyle = flash ? '#ffffff' : '#1c1408';
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = flash ? '#ffffff' : accent;
  c.stroke();
  c.shadowBlur = 0;
  if (!flash) {
    // Code that never stops scrolling. It scrolls faster when it is angry.
    c.save();
    outline();
    c.clip();
    const lh = 8;
    const t = time * (enraged ? 46 : 14);
    const first = Math.floor(t / lh);
    for (let i = 0; i * lh < s * 2 + lh; i++) {
      const k = (first + i) % CODE_LINES.length;
      const y = -s + 6 + i * lh - (t % lh);
      const x = -s + 8 + CODE_INDENT[k] * 8;
      c.fillStyle = k % 5 === 3 ? '#ff5d7399' : `${e.def.color}66`;
      c.fillRect(x, y, (s * 2 - 16 - CODE_INDENT[k] * 8) * CODE_LINES[k], 3);
    }
    c.restore();
    // Eyes that follow you around.
    const [lx, ly] = [player.x - e.x, player.y - e.y];
    const len = Math.hypot(lx, ly) || 1;
    for (const side of [-1, 1]) {
      const ex = side * s * 0.36;
      const ey = -s * 0.12;
      c.fillStyle = '#0b0f1a';
      c.fillRect(ex - s * 0.2, ey - s * 0.13, s * 0.4, s * 0.26);
      glow(c, accent, 10);
      c.fillStyle = enraged ? '#ff5d73' : '#ffd166';
      c.beginPath();
      c.arc(ex + (lx / len) * s * 0.07, ey + (ly / len) * s * 0.05, s * 0.08, 0, Math.PI * 2);
      c.fill();
      c.shadowBlur = 0;
      // Angry brows, tilted toward the middle.
      c.strokeStyle = accent;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(ex - s * 0.2 * side, ey - s * 0.24);
      c.lineTo(ex + s * 0.18 * side, ey - s * (enraged ? 0.12 : 0.16));
      c.stroke();
    }
  }
  // The dog-eared corner.
  c.beginPath();
  c.moveTo(s - fold, -s);
  c.lineTo(s - fold, -s + fold);
  c.lineTo(s, -s + fold);
  c.lineWidth = 2;
  c.strokeStyle = flash ? '#ffffff' : accent;
  c.stroke();
  c.restore();
}

/** Expanding ring where the boss was fixed. */
function drawShockwave(c, boss) {
  if (boss.phase !== 'defeated' || !boss.enemy) return;
  const t = VICTORY_TIME - boss.timer;
  if (t > 0.9) return;
  c.globalAlpha = Math.max(0, 1 - t / 0.9);
  glow(c, '#ffd166', 24);
  c.strokeStyle = '#ffd166';
  c.lineWidth = 6 * (1 - t / 0.9) + 1;
  c.beginPath();
  c.arc(boss.enemy.x, boss.enemy.y, boss.enemy.radius + t * 600, 0, Math.PI * 2);
  c.stroke();
  c.shadowBlur = 0;
  c.globalAlpha = 1;
}

/** Name and health bar, pinned under the HUD for the whole fight. */
function drawBossBar(c, w, boss) {
  if (!boss.enemy || (boss.phase !== 'fight' && boss.phase !== 'defeated')) return;
  const e = boss.enemy;
  const bw = Math.min(520, w - 32);
  const x = (w - bw) / 2;
  const y = 98;
  const bh = 10;
  const share = Math.max(0, e.hp / e.maxHp);
  const accent = boss.enraged ? '#ff5d73' : e.def.color;
  c.globalAlpha = boss.phase === 'defeated' ? Math.max(0, Math.min(1, boss.timer / 0.8)) : 1;
  c.font = font(12, 800);
  c.textBaseline = 'bottom';
  c.textAlign = 'left';
  c.fillStyle = accent;
  c.fillText(boss.def.boss.title, x, y - 5);
  c.textAlign = 'right';
  c.fillStyle = '#e0fbfc';
  const status = boss.phase === 'defeated' ? 'FIXED' : `${boss.enraged ? 'SPAGHETTI MODE · ' : ''}${Math.ceil(share * 100)}%`;
  c.fillText(status, x + bw, y - 5);
  c.fillStyle = 'rgba(255, 255, 255, 0.1)';
  c.fillRect(x, y, bw, bh);
  c.fillStyle = 'rgba(255, 255, 255, 0.55)'; // damage trail
  c.fillRect(x, y, bw * Math.max(0, boss.trailHp / e.maxHp), bh);
  glow(c, accent, 12);
  c.fillStyle = e.flash > 0 ? '#ffffff' : accent;
  c.fillRect(x, y, bw * share, bh);
  c.shadowBlur = 0;
  c.fillStyle = '#0b0f1a'; // the enrage line
  c.fillRect(x + bw * ENRAGE_AT - 1, y, 2, bh);
  c.strokeStyle = 'rgba(224, 251, 252, 0.5)';
  c.lineWidth = 1;
  c.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);
  c.globalAlpha = 1;
}

/** Diagonal warning stripes that crawl sideways. */
function hazardStripes(c, w, y, height, color, time) {
  c.save();
  c.beginPath();
  c.rect(0, y, w, height);
  c.clip();
  c.fillStyle = color;
  for (let x = -24 + ((time * 40) % 24); x < w + 24; x += 24) {
    c.beginPath();
    c.moveTo(x, y + height);
    c.lineTo(x + 12, y + height);
    c.lineTo(x + 12 + height, y);
    c.lineTo(x + height, y);
    c.fill();
  }
  c.restore();
}

/** Font size (px) that fits `text` on one line in `maxWidth`, capped at `max`. */
function fitSize(c, text, maxWidth, max, weight) {
  c.font = font(max, weight);
  return Math.min(max, (max * maxWidth) / Math.max(1, c.measureText(text).width));
}

/** Middle of the boss banners: a bit above center, but always below the HUD and boss bar. */
const bannerY = (h) => Math.round(Math.max(h * 0.36, 200));

/** WARNING band with the boss's name, while it arrives. */
function drawBossBanner(c, w, h, boss, time) {
  if (boss.banner <= 0) return;
  const t = BANNER_TIME - boss.banner;
  const bandH = Math.min(160, Math.max(130, h * 0.2));
  const cy = bannerY(h);
  const top = cy - bandH / 2;
  const color = boss.def.color;
  c.globalAlpha = Math.max(0, Math.min(1, t / 0.25, boss.banner / 0.5));
  c.fillStyle = 'rgba(5, 8, 15, 0.85)';
  c.fillRect(0, top, w, bandH);
  hazardStripes(c, w, top, 8, color, time);
  hazardStripes(c, w, top + bandH - 8, 8, color, -time);
  if (Math.floor(t * 4) % 2 === 0) center(c, '!! WARNING: BOSS INCOMING !!', w / 2, top + 26, 13, '#ff5d73', 800);
  // The name slides in from the right and lands in the middle.
  const slide = Math.max(0, 1 - t / 0.4);
  const title = boss.def.boss.title;
  const size = fitSize(c, title, w - 48, 44, 800);
  glow(c, color, 22);
  center(c, title, w / 2 + slide * slide * w, cy + 4, size, color, 800);
  c.shadowBlur = 0;
  if (boss.def.boss.subtitle) center(c, boss.def.boss.subtitle, w / 2, cy + size / 2 + 22, 12, 'rgba(224, 251, 252, 0.75)');
  c.globalAlpha = 1;
}

/** The payoff: a white flash while the game freezes, then a big REFACTORED! and the points. */
function drawVictory(c, w, h, boss, frozen) {
  if (boss.phase !== 'defeated') return;
  if (frozen) {
    c.fillStyle = 'rgba(255, 255, 255, 0.22)';
    c.fillRect(0, 0, w, h);
    return;
  }
  const t = VICTORY_TIME - boss.timer;
  const cy = bannerY(h);
  c.globalAlpha = Math.max(0, Math.min(1, boss.timer / 0.6));
  // Zooms up to full size; never bigger, so it never runs off a phone screen.
  const pop = t < 0.3 ? 0.6 + 0.4 * (t / 0.3) : 1;
  const size = fitSize(c, 'REFACTORED!', w - 56, 60, 800);
  glow(c, '#ffd166', 30);
  center(c, 'REFACTORED!', w / 2, cy, size * pop, '#ffd166', 800);
  c.shadowBlur = 0;
  center(c, `${boss.def.name} fixed · tech debt paid`, w / 2, cy + size * 0.7 + 10, 13, '#e0fbfc', 700);
  glow(c, '#06d6a0', 16);
  center(c, `+${boss.reward} POINTS`, w / 2, cy + size * 0.7 + 42, 24, '#06d6a0', 800);
  c.shadowBlur = 0;
  c.globalAlpha = 1;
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

function drawHud(c, w, world, best) {
  const p = world.player;
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = font(14, 700);
  c.fillStyle = '#e0fbfc';
  c.fillText(`WAVE ${world.wave}${world.boss ? ' · BOSS' : ''}`, 16, 14);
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
    c.font = font(t.size ?? (t.text.startsWith('WAVE') ? 28 : 12), 700);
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
  c.save();
  if (world && world.shake > 0) c.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  drawBackground(c, w, h, time);
  if (world) {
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
    const boss = world.boss;
    for (const e of world.enemies) {
      if (boss && e === boss.enemy) drawBoss(c, e, boss, world.player, time);
      else drawEnemy(c, e, world.player);
    }
    // Impact frame: the fixed boss stays on screen, white, while the game freezes.
    if (boss && boss.phase === 'defeated' && world.hitStop > 0) drawBoss(c, boss.enemy, boss, world.player, time, true);
    if (boss) drawShockwave(c, boss);
    drawPlayer(c, world.player, time);
    drawEffects(c, world);
  }
  c.restore();
  if (world && state.mode !== 'title') drawHud(c, w, world, state.best);
  if (world && world.boss && state.mode !== 'title') {
    drawBossBar(c, w, world.boss);
    drawBossBanner(c, w, h, world.boss, time);
    drawVictory(c, w, h, world.boss, world.hitStop > 0);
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
