// Nara bicara seperti di visual novel: teks muncul berurutan, mulut dan mata bergerak.
// Mengganti gambar Nara cukup di NARA_FRAMES. Semua gambar satu ekspresi harus berukuran sama.
const NARA_PATH = 'Assets/gnosia/nara-';
const NARA_FRAMES = {
  sapa: { idle: 'sapa-diam', blink: 'sapa-kedip', talk: ['sapa-setengah', 'sapa-buka'] },
  serius: { idle: 'serius-diam', blink: 'serius-kedip', talk: ['serius-setengah', 'serius-buka'] },
  pikir: { idle: 'pikir-diam', talk: ['pikir-setengah', 'pikir-buka'] }
};

const LETTER_MS = 34;
const COMMA_MS = 170;
const STOP_MS = 330;
const MOUTH_MS = 95;
const NEXT_LINE_MS = 1500;

const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Menumpuk semua gambar satu ekspresi, lalu menampilkan satu per satu supaya tidak berkedip saat berganti
function createNara(element, mood) {
  const { idle, blink, talk } = NARA_FRAMES[mood];
  const images = {};
  let mouthTimer = null;

  [idle, blink, ...talk].filter(Boolean).forEach(name => {
    const image = new Image();
    image.src = `${NARA_PATH}${name}.webp`;
    image.alt = '';
    images[name] = image;
  });
  element.replaceChildren(...Object.values(images));

  function show(name) {
    Object.entries(images).forEach(([key, image]) => image.classList.toggle('is-on', key === name));
  }

  function openMouth() {
    if (mouthTimer) return;
    let step = 0;
    mouthTimer = setInterval(() => {
      const frames = [idle, talk[0], talk[1], talk[0]];
      step = (step + 1 + (Math.random() < 0.25 ? 1 : 0)) % frames.length;
      show(frames[step]);
    }, MOUTH_MS);
  }

  function closeMouth() {
    clearInterval(mouthTimer);
    mouthTimer = null;
    show(idle);
  }

  function blinkLater() {
    setTimeout(() => {
      if (!element.isConnected) return;
      if (!mouthTimer && !calmMotion.matches) {
        show(blink);
        setTimeout(() => { if (!mouthTimer) show(idle); }, 130);
      }
      blinkLater();
    }, 2400 + Math.random() * 3600);
  }

  show(idle);
  if (blink) blinkLater();
  return { openMouth, closeMouth };
}

// Menampilkan `lines` satu per satu di `target`. Pembaca layar langsung mendapat kalimat terakhir.
// skip(): lengkapi kalimat, atau lanjut kalau kalimatnya sudah lengkap. finish(): langsung ke akhir.
function speak(target, nara, lines, { onLine, onEnd } = {}) {
  const spoken = document.createElement('span');
  const pending = document.createElement('span');
  const visible = document.createElement('span');
  const readable = document.createElement('span');
  pending.className = 'unsaid';
  visible.setAttribute('aria-hidden', 'true');
  visible.append(spoken, pending);
  readable.className = 'sr-only';
  readable.textContent = lines[lines.length - 1];
  target.replaceChildren(readable, visible);

  let line = 0;
  let letter = 0;
  let timer = null;
  let done = false;

  function draw() {
    spoken.textContent = lines[line].slice(0, letter);
    pending.textContent = lines[line].slice(letter);
  }

  function completeLine() {
    clearTimeout(timer);
    letter = lines[line].length;
    draw();
    nara.closeMouth();
    if (line < lines.length - 1) timer = setTimeout(nextLine, NEXT_LINE_MS);
    else end();
  }

  function nextLine() {
    clearTimeout(timer);
    line += 1;
    letter = 0;
    if (onLine) onLine(line);
    type();
  }

  function type() {
    // Teks bisa diganti saat Nara masih bicara, misalnya hasil sudah datang
    if (!target.isConnected) { nara.closeMouth(); return; }
    letter += 1;
    draw();
    if (letter >= lines[line].length) { completeLine(); return; }
    const last = lines[line][letter - 1];
    const nextIsSpace = lines[line][letter] === ' ';
    const pause = nextIsSpace && /[.?!]/.test(last) ? STOP_MS : nextIsSpace && /[,:]/.test(last) ? COMMA_MS : LETTER_MS;
    if (pause === LETTER_MS) nara.openMouth();
    else nara.closeMouth();
    timer = setTimeout(type, pause);
  }

  function finish() {
    if (done) return;
    line = lines.length - 1;
    completeLine();
  }

  function end() {
    if (done) return;
    done = true;
    if (onEnd) onEnd();
  }

  function skip() {
    if (done) return;
    if (letter < lines[line].length) completeLine();
    else nextLine();
  }

  if (calmMotion.matches) finish();
  else type();
  return { skip, finish };
}

// Sapaan di Beranda. Perkenalan hanya sekali per tab, sesudah itu langsung pertanyaannya.
function startNaraScene() {
  const talkBox = document.querySelector('.talk');
  const line = document.getElementById('storyTitle');
  const nextButton = document.getElementById('talkNext');
  const box = document.getElementById('mainSearch');
  const nara = createNara(document.getElementById('nara'), 'sapa');
  const question = line.textContent.trim();
  const introduced = sessionStorage.getItem('naraIntroduced') || box.value;
  const lines = introduced ? [question] : ['Hai, aku Nara, petugas medis di kapal ini.', question];

  sessionStorage.setItem('naraIntroduced', 'true');
  nextButton.hidden = false;
  const speech = speak(line, nara, lines, { onEnd: () => { nextButton.hidden = true; } });

  talkBox.addEventListener('click', event => {
    if (!event.target.closest('textarea, label, .act')) speech.skip();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target === document.body) speech.skip();
  });
  box.addEventListener('focus', speech.finish);
}

// Balon kecil Nara di layar hasil. Klik balon untuk menampilkan teksnya langsung.
function startNaraReply(area, mood, text) {
  const nara = createNara(area.querySelector('.reply-face'), mood);
  const speech = speak(area.querySelector('.reply-line'), nara, [text]);
  area.querySelector('.reply-text').addEventListener('click', speech.skip);
}

function naraReply(extra = '') {
  return `
    <div class="reply">
      <div class="reply-face" aria-hidden="true"></div>
      <div class="reply-text cut"><i></i>
        <p class="reply-line"></p>
        ${extra}
      </div>
    </div>`;
}
