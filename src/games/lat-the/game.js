// Lật thẻ: tìm 6 cặp con vật giống nhau.
const ANIMALS = ['🐶', '🐱', '🐰', '🐻', '🐼', '🦁', '🐸', '🐵', '🐷', '🐮', '🐯', '🐨'];
const board = document.getElementById('board');
let open = [], found = 0, moves = 0, busy = false;

function newGame() {
  board.innerHTML = '';
  open = []; found = 0; moves = 0; busy = false;
  document.getElementById('moves').textContent = 'Lượt: 0';
  const set = shuffle([...ANIMALS]).slice(0, 6);
  shuffle([...set, ...set]).forEach(a => {
    const c = document.createElement('div');
    c.className = 'card';
    c.dataset.a = a;
    c.innerHTML = `<div class="inner"><div class="face back-face">?</div><div class="face front-face">${a}</div></div>`;
    c.addEventListener('click', () => flip(c));
    board.appendChild(c);
  });
}

function flip(c) {
  Sound.unlock();
  if (busy || c.classList.contains('open') || c.classList.contains('done')) return;
  c.classList.add('open');
  Sound.flip();
  open.push(c);
  if (open.length < 2) return;

  moves++;
  document.getElementById('moves').textContent = 'Lượt: ' + moves;
  const [a, b] = open;
  open = [];
  if (a.dataset.a === b.dataset.a) {
    setTimeout(() => {
      a.classList.replace('open', 'done');
      b.classList.replace('open', 'done');
      Sound.good();
      if (++found === 6) win();
    }, 350);
  } else {
    busy = true;
    setTimeout(() => {
      a.classList.remove('open');
      b.classList.remove('open');
      busy = false;
    }, 900);
  }
}

function win() {
  Sound.win();
  Fx.confetti(100);
  Sound.say('Tuyệt vời! Con tìm được hết rồi');
  document.getElementById('winText').textContent = `Con đã tìm đủ 6 cặp sau ${moves} lượt!`;
  setTimeout(() => { document.getElementById('ov').hidden = false; }, 600);
}

document.getElementById('againBtn').addEventListener('click', () => {
  document.getElementById('ov').hidden = true;
  newGame();
});

newGame();
