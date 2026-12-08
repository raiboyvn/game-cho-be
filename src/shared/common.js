// Âm thanh tạo bằng WebAudio (không cần file), giọng đọc tiếng Việt, hiệu ứng confetti.
const Sound = (() => {
  let ctx;
  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur = 0.15, type = 'sine', vol = 0.2, slide = 0) {
    try {
      const c = ac(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + dur);
    } catch (e) { /* trình duyệt không hỗ trợ âm thanh */ }
  }
  function noise(dur = 0.35, vol = 0.3) {
    try {
      const c = ac(), len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.value = vol;
      src.buffer = buf;
      src.connect(f).connect(g).connect(c.destination);
      src.start();
    } catch (e) { /* bỏ qua */ }
  }
  const later = (fn, ms) => setTimeout(fn, ms);
  return {
    unlock: () => { try { ac(); } catch (e) {} },
    pop: () => tone(500, 0.12, 'triangle', 0.25, 700),
    good: () => { tone(523, 0.12, 'triangle'); later(() => tone(659, 0.12, 'triangle'), 110); later(() => tone(784, 0.22, 'triangle'), 220); },
    oops: () => tone(320, 0.25, 'sine', 0.15, -140),
    shoot: () => tone(880, 0.09, 'square', 0.06, -600),
    boom: () => noise(0.4, 0.35),
    hurt: () => { tone(200, 0.3, 'sawtooth', 0.1, -120); },
    star: () => { tone(988, 0.08, 'triangle', 0.18); later(() => tone(1319, 0.14, 'triangle', 0.18), 70); },
    flip: () => tone(700, 0.06, 'triangle', 0.12),
    win: () => [523, 659, 784, 1047].forEach((f, i) => later(() => tone(f, 0.22, 'triangle', 0.2), i * 130)),
    say(text) {
      try {
        if (!('speechSynthesis' in window)) return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'vi-VN'; u.rate = 0.9; u.pitch = 1.1;
        const vi = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('vi'));
        if (vi) u.voice = vi;
        speechSynthesis.speak(u);
      } catch (e) { /* bỏ qua */ }
    },
  };
})();

const Fx = {
  confetti(n = 80) {
    const colors = ['#ff5a5f', '#3fa9f5', '#3cbf63', '#ffc83d', '#9b6bff', '#ff9a3c'];
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div');
      el.className = 'confetti';
      el.style.left = Math.random() * 100 + 'vw';
      el.style.background = colors[i % colors.length];
      el.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
      el.style.animationDelay = Math.random() * 0.5 + 's';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 4000);
    }
  },
};

const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = randInt(0, i); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
