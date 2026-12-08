// Bóng bay: chạm bóng đúng màu được yêu cầu.
const COLORS = [
  { name: 'ĐỎ', say: 'màu đỏ', hex: '#ff4b55' },
  { name: 'XANH DƯƠNG', say: 'màu xanh dương', hex: '#3a8ff0' },
  { name: 'XANH LÁ', say: 'màu xanh lá', hex: '#35b85a' },
  { name: 'VÀNG', say: 'màu vàng', hex: '#ffcc1f' },
  { name: 'TÍM', say: 'màu tím', hex: '#9b5cf0' },
];
const sky = document.getElementById('sky');
const scoreEl = document.getElementById('score');

let target = COLORS[0], score = 0, streak = 0, balloons = [], running = false, spawnTimer = 0;

function setTarget() {
  const others = COLORS.filter(c => c !== target);
  target = pick(others);
  document.getElementById('colorName').textContent = target.name;
  document.getElementById('swatch').style.background = target.hex;
  Sound.say('Chạm bóng ' + target.say);
}

function spawn() {
  const color = Math.random() < 0.45 ? target : pick(COLORS);
  const el = document.createElement('div');
  el.className = 'balloon';
  el.style.background = color.hex;
  el.style.borderBottomColor = color.hex; // dùng cho nút thắt (::before)
  const w = sky.clientWidth;
  const b = { el, color, x: rand(10, Math.max(20, w - 100)), y: sky.clientHeight + 20, speed: rand(0.9, 1.7), sway: rand(0, 6) };
  el.style.transform = `translate(${b.x}px, ${b.y}px)`;
  el.addEventListener('pointerdown', e => { e.preventDefault(); popBalloon(b); });
  sky.appendChild(el);
  balloons.push(b);
}

function popBalloon(b) {
  if (b.dead) return;
  b.dead = true;
  const puff = document.createElement('div');
  puff.className = 'puff';
  puff.style.left = b.x + 20 + 'px';
  puff.style.top = b.y + 20 + 'px';
  b.el.remove();
  if (b.color === target) {
    score++; streak++;
    puff.textContent = '⭐';
    Sound.pop();
    if (score % 10 === 0) { Sound.win(); Fx.confetti(70); Sound.say('Giỏi quá! ' + score + ' quả bóng'); }
    if (streak >= 5) { streak = 0; setTimeout(setTarget, 600); }
  } else {
    puff.textContent = '💨';
    Sound.oops();
  }
  scoreEl.textContent = '🎈 ' + score;
  sky.appendChild(puff);
  setTimeout(() => puff.remove(), 500);
}

let last = performance.now();
function loop(now) {
  const k = Math.min((now - last) / 16.67, 3);
  last = now;
  if (running) {
    spawnTimer -= k;
    if (spawnTimer <= 0) { spawn(); spawnTimer = rand(45, 70); }
    for (const b of balloons) {
      if (b.dead) continue;
      b.y -= b.speed * k;
      b.sway += 0.03 * k;
      b.el.style.transform = `translate(${b.x + Math.sin(b.sway) * 12}px, ${b.y}px)`;
      if (b.y < -180) { b.dead = true; b.el.remove(); }
    }
    balloons = balloons.filter(b => !b.dead);
  }
  requestAnimationFrame(loop);
}

// Bóng được đặt bằng transform, nên vị trí gốc là (0,0)
document.getElementById('startBtn').addEventListener('click', () => {
  Sound.unlock();
  document.getElementById('ov').hidden = true;
  running = true;
  target = COLORS[4];
  setTarget();
});

requestAnimationFrame(loop);
