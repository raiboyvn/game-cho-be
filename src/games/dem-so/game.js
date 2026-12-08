// Đếm số: đếm hình (1–10) rồi chọn số đúng.
const THINGS = [
  { e: '🍎', name: 'quả táo' }, { e: '🐟', name: 'con cá' }, { e: '⭐', name: 'ngôi sao' },
  { e: '🐶', name: 'con chó' }, { e: '🚗', name: 'chiếc ô tô' }, { e: '🌸', name: 'bông hoa' },
  { e: '🐥', name: 'chú gà con' }, { e: '🍌', name: 'quả chuối' }, { e: '🦋', name: 'con bướm' },
  { e: '🚀', name: 'tên lửa' },
];
const $ = id => document.getElementById(id);
let score = 0, answer = 0, lastN = 0, locked = false;

function nextRound() {
  locked = false;
  let n;
  do { n = randInt(1, score < 5 ? 5 : 10); } while (n === lastN);
  lastN = answer = n;
  const thing = pick(THINGS);
  $('question').textContent = `Có bao nhiêu ${thing.name}?`;
  $('items').innerHTML = '';
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.textContent = thing.e;
    s.style.animationDelay = i * 0.06 + 's';
    $('items').appendChild(s);
  }
  const opts = new Set([n]);
  while (opts.size < 3) {
    const o = n + randInt(-3, 3);
    if (o >= 1 && o <= 10) opts.add(o);
  }
  $('answers').innerHTML = '';
  shuffle([...opts]).forEach(v => {
    const b = document.createElement('button');
    b.className = 'btn ans';
    b.textContent = v;
    b.addEventListener('click', () => choose(b, v));
    $('answers').appendChild(b);
  });
  Sound.say(`Có bao nhiêu ${thing.name}?`);
}

function choose(btn, v) {
  if (locked) return;
  if (v === answer) {
    locked = true;
    btn.classList.add('right');
    score++;
    $('score').textContent = '⭐ ' + score;
    Sound.good();
    Sound.say('Đúng rồi! ' + v);
    if (score % 5 === 0) Fx.confetti(70);
    setTimeout(nextRound, 1500);
  } else {
    btn.disabled = true;
    btn.classList.add('shake');
    Sound.oops();
    Sound.say('Đếm lại nhé');
  }
}

$('startBtn').addEventListener('click', () => {
  Sound.unlock();
  $('ov').hidden = true;
  nextRound();
});
