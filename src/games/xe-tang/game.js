// Game xe tăng: lái xe tăng xanh, bắn xe tăng đồ chơi, nhặt sao và tim.
const cv = document.getElementById('cv');
const g = cv.getContext('2d');
const $ = id => document.getElementById(id);

const MAX_LIVES = 5;
const ENEMY_COLORS = ['#ff5a5f', '#9b6bff', '#ff9a3c', '#3fa9f5'];
const BRICK = 44;

let W = 0, H = 0;
let player, enemies, bullets, bricks, parts, pickups;
let wave = 1, score = 0, lives = 3, state = 'intro', invuln = 0;

// ---------- Điều khiển ----------
const keys = {};
const touchDir = { up: false, down: false, left: false, right: false };
let touchFire = false;

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if ((e.code === 'Enter' || e.code === 'Space') && state !== 'play') $('ovBtn').click();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function bindHold(el, on, off) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); on(); });
  const end = () => { el.classList.remove('on'); off(); };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', end);
}
document.querySelectorAll('#dpad .tbtn').forEach(b => {
  const d = b.dataset.dir;
  bindHold(b, () => { touchDir[d] = true; }, () => { touchDir[d] = false; });
});
bindHold($('fireBtn'), () => { touchFire = true; }, () => { touchFire = false; });
if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) {
  $('dpad').classList.add('show');
  $('firepad').classList.add('show');
  $('ovKeys').hidden = true;
}

// ---------- Kích thước ----------
function resize() {
  W = cv.width = cv.clientWidth;
  H = cv.height = cv.clientHeight;
}
addEventListener('resize', () => { resize(); if (player) clampToStage(player); });

function clampToStage(t) {
  t.x = Math.max(t.r, Math.min(W - t.r, t.x));
  t.y = Math.max(t.r, Math.min(H - t.r, t.y));
}

// ---------- Tạo màn ----------
function makeBricks() {
  const list = [];
  const cols = Math.floor(W / BRICK), rows = Math.floor(H / BRICK);
  const count = Math.min(14, Math.floor(cols * rows / 12));
  let tries = 0;
  while (list.length < count && tries++ < 300) {
    const c = randInt(1, cols - 2), r = randInt(Math.floor(rows * 0.3), Math.floor(rows * 0.7));
    const b = { x: c * BRICK, y: r * BRICK, w: BRICK, h: BRICK, hp: 2 };
    if (!list.some(o => o.x === b.x && o.y === b.y)) list.push(b);
  }
  return list;
}

function startWave(n) {
  wave = n;
  bullets = []; parts = []; pickups = [];
  bricks = makeBricks();
  player = { x: W / 2, y: H - 50, a: -Math.PI / 2, ta: -Math.PI / 2, r: 20, cool: 0 };
  enemies = [];
  const count = Math.min(2 + n, 8);
  for (let i = 0; i < count; i++) {
    const e = {
      x: rand(50, W - 50), y: rand(40, H * 0.25), a: Math.PI / 2, ta: Math.PI / 2, r: 20,
      hp: n >= 4 && i % 2 === 0 ? 2 : 1,
      speed: 0.7 + Math.min(n, 8) * 0.08,
      cool: rand(120, 240), tx: 0, ty: 0,
      color: ENEMY_COLORS[i % ENEMY_COLORS.length],
    };
    newTarget(e);
    enemies.push(e);
  }
  invuln = 90;
  updateHud();
  state = 'play';
}

function newTarget(e) {
  e.tx = rand(40, W - 40);
  e.ty = rand(40, H * 0.75);
}

// ---------- Va chạm ----------
function circleRect(x, y, r, b) {
  const cx = Math.max(b.x, Math.min(x, b.x + b.w));
  const cy = Math.max(b.y, Math.min(y, b.y + b.h));
  return (x - cx) ** 2 + (y - cy) ** 2 < r * r;
}
function blocked(t, x, y) {
  if (x < t.r || x > W - t.r || y < t.r || y > H - t.r) return true;
  return bricks.some(b => circleRect(x, y, t.r - 2, b));
}
// Di chuyển, trả về false nếu bị chặn hoàn toàn.
function moveTank(t, dx, dy) {
  let moved = false;
  if (dx && !blocked(t, t.x + dx, t.y)) { t.x += dx; moved = true; }
  if (dy && !blocked(t, t.x, t.y + dy)) { t.y += dy; moved = true; }
  return moved;
}

// ---------- Bắn ----------
function fire(t, angle, speed, owner) {
  bullets.push({
    x: t.x + Math.cos(angle) * 30, y: t.y + Math.sin(angle) * 30,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, owner, r: owner === 'p' ? 6 : 7,
  });
}

function burst(x, y, colors, n = 18, power = 4) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), s = rand(1, power);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: randInt(25, 45), color: pick(colors), size: rand(3, 7) });
  }
}

// ---------- Cập nhật ----------
function update() {
  if (state !== 'play') { updateParts(); return; }

  // Người chơi
  let dx = 0, dy = 0;
  if (keys.ArrowLeft || keys.KeyA || touchDir.left) dx -= 1;
  if (keys.ArrowRight || keys.KeyD || touchDir.right) dx += 1;
  if (keys.ArrowUp || keys.KeyW || touchDir.up) dy -= 1;
  if (keys.ArrowDown || keys.KeyS || touchDir.down) dy += 1;
  if (dx || dy) {
    const len = Math.hypot(dx, dy), sp = 3;
    player.a = Math.atan2(dy, dx);
    player.ta = player.a;
    moveTank(player, dx / len * sp, dy / len * sp);
  }
  if (player.cool > 0) player.cool--;
  if ((keys.Space || touchFire) && player.cool === 0) {
    fire(player, player.ta, 8, 'p');
    player.cool = 16;
    Sound.shoot();
  }
  if (invuln > 0) invuln--;

  // Địch
  for (const e of enemies) {
    const ang = Math.atan2(e.ty - e.y, e.tx - e.x);
    e.a = ang;
    const ok = moveTank(e, Math.cos(ang) * e.speed, Math.sin(ang) * e.speed);
    if (!ok || Math.hypot(e.tx - e.x, e.ty - e.y) < 10) newTarget(e);
    e.ta = Math.atan2(player.y - e.y, player.x - e.x);
    if (--e.cool <= 0) {
      fire(e, e.ta, 2.4 + Math.min(wave, 6) * 0.15, 'e');
      e.cool = Math.max(110, rand(170, 300) - wave * 10);
    }
  }

  // Đạn
  for (const b of bullets) {
    b.x += b.vx; b.y += b.vy;
    if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) { b.dead = true; continue; }
    const brick = bricks.find(k => circleRect(b.x, b.y, b.r, k));
    if (brick) {
      b.dead = true;
      brick.hp--;
      burst(b.x, b.y, ['#c0603a', '#e8a07a'], 8, 2.5);
      if (brick.hp <= 0) { brick.dead = true; Sound.boom(); }
      continue;
    }
    if (b.owner === 'p') {
      const e = enemies.find(t => Math.hypot(t.x - b.x, t.y - b.y) < t.r + b.r);
      if (e) {
        b.dead = true;
        e.hp--;
        burst(b.x, b.y, ['#fff', '#ffc83d'], 8, 2.5);
        if (e.hp <= 0) {
          e.dead = true;
          score += 10;
          Sound.boom();
          burst(e.x, e.y, ['#ffc83d', '#ff9a3c', '#fff', e.color], 30, 5);
          if (Math.random() < 0.5) pickups.push({ x: e.x, y: e.y, kind: Math.random() < 0.2 ? 'heart' : 'star', t: 0 });
        }
      }
    } else if (invuln === 0 && Math.hypot(player.x - b.x, player.y - b.y) < player.r + b.r) {
      b.dead = true;
      lives--;
      invuln = 120;
      Sound.hurt();
      burst(player.x, player.y, ['#ff5a5f', '#fff'], 20, 4);
      if (lives <= 0) return gameOver();
    }
  }
  // Đạn ta chạm đạn địch thì cả hai biến mất
  for (const a of bullets) {
    if (a.dead || a.owner !== 'p') continue;
    for (const c of bullets) {
      if (!c.dead && c.owner === 'e' && Math.hypot(a.x - c.x, a.y - c.y) < a.r + c.r + 2) {
        a.dead = c.dead = true;
        burst(c.x, c.y, ['#fff', '#ffc83d'], 10, 3);
        score += 1;
        break;
      }
    }
  }
  bullets = bullets.filter(b => !b.dead);
  bricks = bricks.filter(b => !b.dead);
  enemies = enemies.filter(e => !e.dead);

  // Quà
  for (const p of pickups) {
    p.t++;
    if (Math.hypot(player.x - p.x, player.y - p.y) < player.r + 18) {
      p.dead = true;
      if (p.kind === 'star') { score += 5; } else { lives = Math.min(MAX_LIVES, lives + 1); }
      Sound.star();
    }
    if (p.t > 600) p.dead = true;
  }
  pickups = pickups.filter(p => !p.dead);

  updateParts();
  updateHud();

  if (enemies.length === 0) waveClear();
}

function updateParts() {
  for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.94; p.life--; }
  parts = parts.filter(p => p.life > 0);
}

// ---------- Vẽ ----------
function rr(x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
  g.fill();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}
function drawTank(t, color, isPlayer) {
  g.save(); g.translate(t.x, t.y); g.rotate(t.a);
  g.fillStyle = '#3b3b3b'; rr(-22, -21, 44, 11, 5); rr(-22, 10, 44, 11, 5);
  g.fillStyle = '#666';
  for (let i = -18; i <= 16; i += 8) { g.fillRect(i, -19, 3, 7); g.fillRect(i, 12, 3, 7); }
  g.fillStyle = color; rr(-18, -13, 36, 26, 8);
  g.restore();

  g.save(); g.translate(t.x, t.y); g.rotate(t.ta);
  g.fillStyle = '#2b2b2b'; rr(4, -4, 26, 8, 3);
  g.fillStyle = shade(color, 0.8); g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.fill();
  g.restore();

  g.save(); g.translate(t.x, t.y);
  if (isPlayer) {
    g.fillStyle = '#ffc83d'; g.font = '14px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('★', 0, 1);
  } else {
    // Mắt ngộ nghĩnh cho xe tăng đồ chơi
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(-4, -2, 3.5, 0, 7); g.arc(4, -2, 3.5, 0, 7); g.fill();
    g.fillStyle = '#222';
    g.beginPath(); g.arc(-4, -2, 1.6, 0, 7); g.arc(4, -2, 1.6, 0, 7); g.fill();
    if (t.hp > 1) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 25, 0, Math.PI * 2); g.stroke(); }
  }
  g.restore();
}

function draw() {
  g.clearRect(0, 0, W, H);
  // Cỏ
  g.fillStyle = '#93cb6c';
  for (let x = 20; x < W; x += 60) for (let y = 20; y < H; y += 60) { g.beginPath(); g.arc(x + (y % 120 ? 30 : 0), y, 3, 0, 7); g.fill(); }

  for (const b of bricks) {
    g.fillStyle = b.hp > 1 ? '#c0603a' : '#d98a62'; rr(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 6);
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(b.x + 4, b.y + b.h / 2); g.lineTo(b.x + b.w - 4, b.y + b.h / 2);
    g.moveTo(b.x + b.w / 2, b.y + 4); g.lineTo(b.x + b.w / 2, b.y + b.h / 2); g.stroke();
  }

  for (const p of pickups) {
    const s = 1 + Math.sin(p.t / 8) * 0.12;
    if (p.t > 480 && Math.floor(p.t / 8) % 2) continue;
    g.save(); g.translate(p.x, p.y); g.scale(s, s);
    g.font = '30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(p.kind === 'star' ? '⭐' : '❤️', 0, 0);
    g.restore();
  }

  for (const e of enemies) drawTank(e, e.color, false);
  if (player && state !== 'intro' && !(invuln > 0 && Math.floor(invuln / 6) % 2)) drawTank(player, '#3cbf63', true);

  for (const b of bullets) {
    g.fillStyle = b.owner === 'p' ? '#ffe14d' : '#ffffff';
    g.strokeStyle = b.owner === 'p' ? '#b8860b' : '#ff5a5f'; g.lineWidth = 2;
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  for (const p of parts) {
    g.globalAlpha = Math.min(1, p.life / 20);
    g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.size, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}

// ---------- HUD & trạng thái ----------
function updateHud() {
  $('wave').textContent = 'Màn ' + wave;
  $('lives').textContent = '❤️'.repeat(Math.max(0, lives)) || '💔';
  $('score').textContent = '⭐ ' + score;
}

function showOverlay(title, text, btn) {
  $('ovTitle').textContent = title;
  $('ovText').textContent = text;
  $('ovBtn').textContent = btn;
  $('ov').hidden = false;
}

function waveClear() {
  state = 'between';
  Sound.win();
  Fx.confetti(60);
  Sound.say('Giỏi quá! Qua màn ' + wave);
  showOverlay('🎉 Giỏi quá!', 'Con đã thắng màn ' + wave + '. Sẵn sàng màn tiếp theo chưa?', 'Màn tiếp ▶');
}

function gameOver() {
  state = 'over';
  Sound.oops();
  Sound.say('Không sao, mình chơi lại nhé');
  showOverlay('💪 Cố lên nào!', 'Con được ' + score + ' điểm, tới màn ' + wave + '. Chơi lại nhé!', 'Chơi lại');
}

$('ovBtn').addEventListener('click', () => {
  Sound.unlock();
  $('ov').hidden = true;
  for (const k in keys) keys[k] = false;
  if (state === 'between') { startWave(wave + 1); return; }
  score = 0; lives = 3;
  startWave(1);
});

// ---------- Vòng lặp (bước cố định 60 lần/giây) ----------
let last = performance.now(), acc = 0;
const STEP = 1000 / 60;
function loop(now) {
  acc = Math.min(acc + (now - last), 200);
  last = now;
  while (acc >= STEP) { update(); acc -= STEP; }
  draw();
  requestAnimationFrame(loop);
}

resize();
bullets = []; parts = []; pickups = []; enemies = []; bricks = [];
updateHud();
requestAnimationFrame(loop);
