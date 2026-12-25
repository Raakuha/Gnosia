// ─────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────
// Host disamakan dengan halaman web, karena cookie login tidak dikirim
// dari localhost ke 127.0.0.1 atau sebaliknya.
const API_URL = `http://${window.location.hostname === "localhost" ? "localhost" : "127.0.0.1"}:8000`;

// ─────────────────────────────────────────────
// DAFTAR GEJALA
// ─────────────────────────────────────────────
// Ditulis dalam bahasa Indonesia karena langsung digabung ke cerita untuk /predict-text
const ALL_SYMPTOMS = [
  'ada riwayat penyakit di keluarga', 'asam lambung naik', 'BAB berdarah', 'badan gemetar',
  'badan kaku saat bergerak', 'badan tidak enak', 'batuk', 'bekas luka jerawat', 'benjolan di kulit',
  'berat badan naik', 'berat badan turun', 'bercak di tenggorokan', 'bercak kulit berubah warna', 'berdahak',
  'berkeringat banyak', 'bersin terus-menerus', 'bibir kering dan kesemutan', 'bicara pelo',
  'bintik merah di badan', 'buang air kecil menetes', 'cekungan kecil di kuku', 'cemas', 'dahak berdarah',
  'dahak berlendir', 'dahak kecokelatan', 'dehidrasi', 'demam ringan', 'demam tinggi', 'detak jantung cepat',
  'diare', 'gagal hati akut', 'gangguan pencernaan', 'gangguan penglihatan', 'gatal', 'gatal di dalam tubuh',
  'gelisah', 'gula darah tidak stabil', 'haid tidak teratur', 'hidung tersumbat', 'hubungan seksual berisiko',
  'ingin buang air kecil terus', 'iritasi di anus', 'jalan sempoyongan', 'jantung berdebar',
  'jerawat bernanah', 'kaki bengkak', 'kandung kemih tidak nyaman', 'kehilangan keseimbangan',
  'kelenjar getah bening bengkak', 'kepala berputar', 'kesadaran menurun', 'koma', 'komedo', 'kram',
  'kuku meradang', 'kuku rapuh', 'kulit bersisik keperakan', 'kulit melepuh', 'kulit mengelupas',
  'kulit menguning', 'leher bengkak karena gondok', 'leher kaku', 'lemah di satu sisi tubuh', 'lesu',
  'luka berkerak kuning', 'luka merah di sekitar hidung', 'mata berair', 'mata cekung', 'mata kuning',
  'mata merah', 'menggigil', 'mual', 'mudah lelah', 'mudah marah', 'mudah memar', 'muntah',
  'murung berkepanjangan', 'nafsu makan meningkat', 'nyeri dada', 'nyeri di belakang mata',
  'nyeri di sekitar anus', 'nyeri lambung', 'nyeri otot', 'nyeri perut', 'nyeri sendi', 'nyeri sendi pinggul',
  'obesitas', 'otot lemah', 'otot mengecil', 'pembuluh darah bengkak', 'penglihatan kabur',
  'perdarahan lambung', 'perih saat buang air kecil', 'pernah disuntik jarum tidak steril',
  'pernah transfusi darah', 'perut bengkak', 'perut membuncit', 'pilek', 'pusing', 'ruam kulit',
  'sakit kepala', 'sakit leher', 'sakit lutut', 'sakit perut', 'sakit punggung', 'sakit saat BAB',
  'sakit saat berjalan', 'sariawan di lidah', 'sembelit', 'sendi bengkak', 'sering buang air kecil',
  'sering kentut', 'sering merasa lapar', 'sering minum alkohol', 'sesak napas', 'suasana hati berubah-ubah',
  'sulit konsentrasi', 'tangan dan kaki bengkak', 'tangan dan kaki dingin', 'tangan dan kaki lemah',
  'tenggorokan gatal', 'tidak bisa mencium bau', 'tidak nafsu makan', 'tubuh bengkak karena cairan',
  'urat betis menonjol', 'urine berbau menyengat', 'urine gelap', 'urine kuning pekat',
  'wajah dan mata bengkak', 'wajah tampak sangat sakit', 'wajah terasa tertekan di area sinus'
];

let selectedSymptoms = new Set();

// Teks dari pengguna atau server harus lewat sini sebelum masuk ke innerHTML
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

const CLOSE_ICON = '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

// ─────────────────────────────────────────────
// PILIHAN GEJALA
// ─────────────────────────────────────────────
function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function injectSymptomModal() {
  if (document.getElementById('symptomModal')) return;
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="symptomModal" aria-labelledby="pickerTitle">
      <div class="picker-head">
        <div class="dialog-head">
          <h2 id="pickerTitle">Pilih yang kamu rasakan</h2>
          <button type="button" class="icon-btn" aria-label="Tutup" onclick="closeSymptomModal()">${CLOSE_ICON}</button>
        </div>
        <input id="symptomSearch" type="search" class="text-input" aria-label="Cari gejala" placeholder="Cari gejala, misalnya demam" oninput="filterSymptoms()">
        <p class="picker-count" id="selectedCount" role="status"></p>
      </div>
      <div class="picker-grid" id="symptomGrid"></div>
      <div class="picker-foot dialog-actions">
        <button type="button" class="act" onclick="clearSymptoms()">Kosongkan</button>
        <button type="button" class="act act-main" onclick="applySymptoms()">Masukkan ke cerita</button>
      </div>
    </dialog>
  `);
  closeOnBackdrop(document.getElementById('symptomModal'));
  filterSymptoms();
  updateSelectedCount();
}

function closeOnBackdrop(dialog) {
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
}

function renderSymptomGrid(list) {
  document.getElementById('symptomGrid').innerHTML = list.map(s =>
    `<button type="button" class="key" data-symptom="${s}" aria-pressed="${selectedSymptoms.has(s)}"
      onclick="toggleSymptom(this.dataset.symptom)">${capitalize(s)}</button>`
  ).join('') || '<p>Gejalanya nggak ada di daftar. Coba kata lain, atau tulis langsung di ceritamu aja.</p>';
}

function toggleSymptom(s) {
  selectedSymptoms.has(s) ? selectedSymptoms.delete(s) : selectedSymptoms.add(s);
  document.querySelector(`[data-symptom="${s}"]`)?.setAttribute('aria-pressed', selectedSymptoms.has(s));
  updateSelectedCount();
}

function updateSelectedCount() {
  const names = [...selectedSymptoms];
  document.getElementById('selectedCount').textContent = names.length
    ? `${names.length} dipilih: ${names.join(', ')}`
    : 'Belum ada yang kamu pilih.';
}

function filterSymptoms() {
  const q = document.getElementById('symptomSearch').value.trim().toLowerCase();
  renderSymptomGrid(ALL_SYMPTOMS.filter(s => s.toLowerCase().includes(q)));
}

function openSymptomPicker() {
  injectSymptomModal();
  document.getElementById('symptomModal').showModal();
}

function closeSymptomModal() {
  document.getElementById('symptomModal').close();
}

function clearSymptoms() {
  selectedSymptoms.clear();
  filterSymptoms();
  updateSelectedCount();
}

// Baris gejala terakhir yang ditambahkan, supaya bisa diganti tanpa menghapus cerita
let _pickedLine = '';

function applySymptoms() {
  const box = document.getElementById('mainSearch');
  const story = (_pickedLine ? box.value.replace(_pickedLine, '') : box.value).trim();
  _pickedLine = [...selectedSymptoms].join(', ');
  box.value = [story, _pickedLine].filter(Boolean).join('\n');
  box.dispatchEvent(new Event('input'));
  closeSymptomModal();
  box.focus();
}

// ─────────────────────────────────────────────
// KOTAK CERITA
// ─────────────────────────────────────────────
function initStoryBox() {
  const date = document.getElementById('sceneDate');
  date.textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
  date.hidden = false;
  const box = document.getElementById('mainSearch');
  const fitHeight = () => {
    box.style.height = 'auto';
    box.style.height = `${box.scrollHeight + 4}px`;
  };

  // Cerita disimpan di tab ini saja, supaya tidak hilang saat pindah ke halaman masuk
  box.value = sessionStorage.getItem('symptomDraft') || '';
  fitHeight();
  box.addEventListener('input', () => {
    sessionStorage.setItem('symptomDraft', box.value);
    showStoryError('');
    fitHeight();
  });
  document.getElementById('storyForm').addEventListener('submit', event => {
    event.preventDefault();
    handleSearch();
  });
}

function showStoryError(message) {
  document.getElementById('storyError').textContent = message;
  document.getElementById('mainSearch').setAttribute('aria-invalid', Boolean(message));
}

// ─────────────────────────────────────────────
// CEK GEJALA
// ─────────────────────────────────────────────
const DISCLAIMER = 'Ini perkiraan AI, bukan diagnosis dokter. Periksakan diri ke dokter untuk kepastian.';

// Hasil terakhir, dipakai saat menyimpan PDF
let _lastResult = null;

async function fetchPredictions(text) {
  const response = await fetch(`${API_URL}/predict-text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, top_n: 5 })
  });
  if (!response.ok) throw new Error(`Server error: ${response.status}`);
  return response.json();
}

async function handleSearch() {
  const text = document.getElementById('mainSearch').value.trim();
  if (!text) {
    showStoryError('Tulis dulu apa yang kamu rasain, ya.');
    document.getElementById('mainSearch').focus();
    return;
  }
  if (!localStorage.getItem('isLoggedIn')) {
    localStorage.setItem('redirectAfterLogin', 'index.html');
    window.location.href = 'loqin.html';
    return;
  }

  const area = document.getElementById('searchResult');
  const button = document.getElementById('analyzeBtn');
  button.disabled = true;
  button.textContent = 'Sebentar...';
  area.innerHTML = `<h2 tabindex="-1">Lagi baca ceritamu</h2>${naraReply('<div class="reading-bar"></div>')}`;
  startNaraReply(area, 'pikir', 'Sebentar ya, kubaca dulu ceritamu.');
  showResultArea(area);

  try {
    const data = await fetchPredictions(text);
    if (data.status === 'need_more_detail') renderNeedMoreDetail(area, data.message);
    else renderResult(area, text, data);
  } catch (err) {
    console.error(err);
    area.innerHTML = `
      <h2 tabindex="-1">Ceritamu belum kebaca</h2>
      ${naraReply()}`;
    startNaraReply(area, 'serius', 'Server-nya lagi nggak jawab. Ceritamu masih aman di kotak, coba lagi sebentar lagi, ya.');
  } finally {
    button.disabled = false;
    button.textContent = 'Cek gejalaku';
  }
  showResultArea(area);
}

// Di HP hasil ada di bawah kotak cerita, jadi gulir ke sana
function showResultArea(area) {
  if (area.getBoundingClientRect().top > window.innerHeight / 2 || area.getBoundingClientRect().top < 0) {
    area.scrollIntoView({ block: 'start' });
  }
  area.querySelector('h2').focus({ preventScroll: true });
}

function renderNeedMoreDetail(area, message) {
  area.innerHTML = `
    <h2 tabindex="-1">Ceritain sedikit lagi, dong</h2>
    ${naraReply()}
    <div class="result-actions"><button type="button" class="act act-main" onclick="editStory()">Tambah cerita</button></div>`;
  startNaraReply(area, 'sapa', message);
}

function editStory() {
  const box = document.getElementById('mainSearch');
  box.scrollIntoView({ block: 'center' });
  box.focus({ preventScroll: true });
}

function formatPercent(value) {
  return Number(value).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
}

// `disease` adalah label model untuk /recommend, `name` adalah nama untuk dibaca
function displayName(item) {
  return item.name || item.disease;
}

function renderResult(area, text, data) {
  const predictions = data.predictions.slice(0, 5);
  _lastResult = { text, predictions, recs: {} };

  const items = predictions.map((p, i) => `
    <li>
      <h3>
        <button type="button" class="result-toggle" aria-expanded="false" aria-controls="condition-${i}" onclick="toggleCondition(${i})">
          <span class="result-name">${escapeHtml(displayName(p))}</span>
          <span class="result-value">${formatPercent(p.confidence)}</span>
          <svg width="24" height="24" class="result-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>
          <span class="result-bar" aria-hidden="true" style="--v: ${Math.min(Number(p.confidence), 100)}%"></span>
        </button>
      </h3>
      <div class="result-detail cut" id="condition-${i}" hidden></div>
    </li>`).join('');

  area.innerHTML = `
    <p class="ghost" aria-hidden="true">Status</p>
    <h2 tabindex="-1">Lima kemungkinan dari ceritamu</h2>
    ${naraReply(`
        <p class="reply-note">${escapeHtml(data.disclaimer || DISCLAIMER)}</p>
        ${data.low_confidence ? `<p class="notice">${escapeHtml(data.message)}</p>` : ''}`)}
    <div class="result-grid">
    <ol class="result-list">${items}</ol>
    <div class="result-side">
    <div class="result-actions">
      <button type="button" class="act act-main" onclick="saveResultAsPDF()">Simpan PDF</button>
      <button type="button" class="act" onclick="editStory()">Ubah cerita</button>
    </div>
    <p class="story-error" id="pdfError" role="alert"></p>
    <p class="result-how">Persennya nunjukin seberapa cocok ceritamu sama tiap penyakit menurut model. Sisanya kebagi ke penyakit lain.</p>
    </div></div>`;
  // Peringatan dan tanda IGD tampil langsung, hanya kalimat pembuka Nara yang diketik
  startNaraReply(area, 'serius', `Dari ceritamu, yang paling mendekati ${displayName(predictions[0])}. Baca dulu penjelasannya, ya.`);
  toggleCondition(0);
}

async function loadRecommendation(result, disease) {
  if (!result.recs[disease]) {
    const response = await fetch(`${API_URL}/recommend/${encodeURIComponent(disease)}`);
    if (!response.ok) throw new Error(`Server error: ${response.status}`);
    result.recs[disease] = await response.json();
  }
  return result.recs[disease];
}

// Isi kartu penyakit, juga dipakai PDF. Penyakit berat mendahulukan tanda ke IGD.
function adviceSections(rec) {
  const aid = { kind: 'aid', title: 'Pertolongan pertama', items: rec.first_aid || [], ordered: true };
  const danger = { kind: 'danger', title: 'Segera ke IGD kalau', items: rec.emergency_signs || [] };
  const daily = { kind: 'daily', title: 'Perawatan sehari-hari', items: rec.precautions || [] };
  const order = rec.severity_level === 'severe' ? [danger, aid, daily] : [aid, danger, daily];
  return order.filter(section => section.items.length);
}

function renderAdvice({ kind, title, items, ordered }) {
  const tag = ordered ? 'ol' : 'ul';
  return `
    <section class="advice advice-${kind}">
      <h4>${title}</h4>
      <${tag}>${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</${tag}>
    </section>`;
}

function renderSources(rec) {
  const links = (rec.sources || []).filter(source => /^https:\/\//.test(source.url));
  if (!links.length && !rec.review_note) return '';
  return `
    <div class="result-sources">
      ${rec.review_note ? `<p>${escapeHtml(rec.review_note)}</p>` : ''}
      ${links.length ? `<ul>${links.map(source =>
        `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener">${escapeHtml(source.title)}</a></li>`).join('')}</ul>` : ''}
    </div>`;
}

async function toggleCondition(i) {
  const panel = document.getElementById(`condition-${i}`);
  const button = document.querySelector(`[aria-controls="condition-${i}"]`);
  // Di layar lebar penjelasan tampil di samping daftar, jadi selalu ada satu yang terbuka
  if (!panel.hidden && window.matchMedia('(min-width: 961px)').matches) return;
  document.querySelectorAll('.result-detail').forEach(other => { if (other !== panel) other.hidden = true; });
  panel.hidden = !panel.hidden;
  document.querySelectorAll('.result-toggle').forEach(other => other.setAttribute('aria-expanded', other === button && !panel.hidden));
  if (panel.hidden || panel.dataset.loaded) return;

  panel.innerHTML = '<p>Lagi ambil penjelasannya...</p>';
  try {
    const rec = await loadRecommendation(_lastResult, _lastResult.predictions[i].disease);
    const level = ['mild', 'moderate', 'severe'].includes(rec.severity_level) ? rec.severity_level : 'moderate';
    panel.innerHTML = `
      <p class="severity severity-${level}">Tingkat keparahan umumnya: ${escapeHtml(rec.severity_label)}</p>
      <p>${escapeHtml(rec.description)}</p>
      ${adviceSections(rec).map(renderAdvice).join('')}
      ${renderSources(rec)}`;
    panel.dataset.loaded = 'true';
  } catch (err) {
    console.warn('Penjelasan penyakit gagal dimuat:', err.message);
    panel.innerHTML = '<p>Penjelasannya belum bisa dimuat. Tutup terus buka lagi buat coba ulang.</p>';
  }
}

// ─────────────────────────────────────────────
// SIMPAN HASIL SEBAGAI PDF
// ─────────────────────────────────────────────
function loadPdfLibrary() {
  if (window.jspdf) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('jsPDF gagal dimuat'));
    document.head.appendChild(script);
  });
}

async function saveResultAsPDF() {
  const error = document.getElementById('pdfError');
  error.textContent = '';
  const result = _lastResult;
  // PDF tetap dibuat walau ada penjelasan penyakit yang gagal dimuat
  await Promise.allSettled(result.predictions.map(p => loadRecommendation(result, p.disease)));
  try {
    await loadPdfLibrary();
    generatePDF(result);
  } catch (err) {
    console.error(err);
    error.textContent = 'PDF-nya belum bisa dibuat. Cek koneksi internetmu, terus coba lagi.';
  }
}

function generatePDF(result) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const LEFT = 20, WIDTH = 170, BOTTOM = 278;
  const INK = [26, 31, 61], MUTED = [76, 83, 116], SUN = [255, 206, 43], RED = [179, 32, 44], LEAF = [23, 105, 74];
  const now = new Date();
  let y = 44;

  const ensureSpace = height => { if (y + height > BOTTOM) { doc.addPage(); y = 22; } };
  // Font bawaan PDF hanya mengenal huruf Latin dasar
  const plain = text => String(text).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/≥/g, '>=').replace(/≤/g, '<=');
  const write = (text, { size = 10, bold = false, color = INK, indent = 0, after = 2 } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lineHeight = size * 0.48;
    doc.splitTextToSize(plain(text), WIDTH - indent).forEach(line => {
      ensureSpace(lineHeight);
      doc.text(line, LEFT + indent, y);
      y += lineHeight;
    });
    y += after;
  };

  doc.setFillColor(...SUN);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Gnosia', LEFT, 19);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const name = localStorage.getItem('userName') || localStorage.getItem('userEmail') || '';
  doc.text(plain(name), 190, 14, { align: 'right' });
  doc.text(now.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }), 190, 20, { align: 'right' });

  write('Cerita', { size: 12, bold: true });
  write(result.text, { after: 6 });
  write('Lima kemungkinan penyakit', { size: 12, bold: true });
  write(DISCLAIMER, { size: 9, color: MUTED, after: 4 });

  result.predictions.forEach((p, i) => {
    ensureSpace(24);
    write(`${i + 1}. ${displayName(p)} (${formatPercent(p.confidence)})`, { size: 13, bold: true, after: 0 });
    doc.setDrawColor(...INK);
    doc.setFillColor(...SUN);
    doc.rect(LEFT, y, WIDTH * Math.min(Number(p.confidence), 100) / 100, 2.5, 'F');
    doc.rect(LEFT, y, WIDTH, 2.5, 'S');
    y += 9;

    const rec = result.recs[p.disease];
    if (!rec) return;
    write(`Tingkat keparahan umumnya: ${rec.severity_label}`, { color: MUTED });
    write(rec.description, { after: 3 });
    adviceSections(rec).forEach(({ kind, title, items, ordered }) => {
      ensureSpace(12);
      write(title, { bold: true, color: kind === 'danger' ? RED : kind === 'aid' ? LEAF : INK, after: 0.5 });
      items.forEach((item, n) => write(`${ordered ? `${n + 1}.` : '-'} ${item}`, { indent: 4, after: 1 }));
      y += 2;
    });
    if (rec.review_note) write(rec.review_note, { size: 8, color: MUTED });
    y += 5;
  });

  doc.save(`Gnosia_${now.toISOString().slice(0, 10)}.pdf`);
}

// ─────────────────────────────────────────────
// AKUN: MASUK, DAFTAR, KELUAR
// ─────────────────────────────────────────────
const PROFILE_KEYS = ["userPhone", "userGender", "userAge", "userHeight", "userWeight"];

// Salinan data akun untuk tampilan. Yang menentukan login tetap sesi di backend.
function saveUser(user) {
    // Jangan tampilkan data profil milik akun sebelumnya di browser yang sama
    const owner = localStorage.getItem("profileOwner");
    if (owner && owner !== user.email) PROFILE_KEYS.forEach(k => localStorage.removeItem(k));
    localStorage.setItem("profileOwner", user.email);
    localStorage.setItem("isLoggedIn", "true");
    localStorage.setItem("userEmail", user.email);
    localStorage.setItem("userName", user.name);
}

function clearUser() {
    ["isLoggedIn", "userEmail", "userName"].forEach(k => localStorage.removeItem(k));
}

function showAuthError(form, message) {
    let box = form.querySelector('[role="alert"]');
    if (!box) {
        box = document.createElement("p");
        box.setAttribute("role", "alert");
        box.className = "story-error";
        form.querySelector('button[type="submit"]').before(box);
    }
    box.textContent = message;
}

// Kirim isi form ke /auth/<action>. Kalau gagal, tampilkan pesannya dan kembalikan null.
async function postAuth(event, action) {
    event.preventDefault();
    const form = event.target;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
        const response = await fetch(`${API_URL}/auth/${action}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        const data = await response.json();
        if (!response.ok) {
            showAuthError(form, typeof data.detail === "string"
                ? data.detail : "Cek lagi isianmu, terus coba sekali lagi.");
            return null;
        }
        return data;
    } catch (err) {
        showAuthError(form, "Server-nya nggak jawab. Pastiin backend udah nyala, ya.");
        return null;
    } finally {
        button.disabled = false;
    }
}

// Dipakai form login, daftar, dan reset; data-auth pada form berisi nama aksinya
async function handleAuth(event) {
    const user = await postAuth(event, event.target.dataset.auth);
    if (!user) return;
    saveUser(user);

    // Kembali ke halaman asal kalau ada, atau ke beranda
    const redirect = localStorage.getItem("redirectAfterLogin");
    localStorage.removeItem("redirectAfterLogin");
    window.location.href = redirect || "index.html";
}

// Dipanggil tombol Keluar di halaman profil
async function handleLogout() {
    try {
        const response = await fetch(`${API_URL}/auth/logout`, { method: "POST", credentials: "include" });
        if (!response.ok) throw new Error(`Server error: ${response.status}`);
    } catch (err) {
        alert("Belum bisa keluar karena server-nya nggak jawab. Coba lagi sebentar lagi, ya.");
        return;
    }
    // Cerita keluhan bersifat pribadi, jadi ikut dihapus saat keluar
    sessionStorage.removeItem("symptomDraft");
    clearUser();
    window.location.href = "index.html";
}

// Cocokkan status login di browser dengan sesi di backend. Kalau sesinya sudah
// tidak berlaku, muat ulang supaya penjaga halaman mengarahkan ke login.
async function syncSession() {
    if (!localStorage.getItem("isLoggedIn")) return;
    let response;
    try {
        response = await fetch(`${API_URL}/auth/me`, { credentials: "include" });
    } catch (err) {
        return; // backend mati: biarkan tampilan apa adanya
    }
    if (response.status === 401) {
        clearUser();
        window.location.reload();
    }
}
syncSession();

// ─────────────────────────────────────────────
// TOKO SEHAT: INFO PRODUK
// ─────────────────────────────────────────────
const PRODUCT_DATA = {
  'weight-dv': {
    badge:'Atur berat badan', name:'DV Weight Loss for Women',
    komposisi:'Green tea extract 400mg, Garcinia cambogia 200mg, L-carnitine 150mg, Vitamin B6 2mg, Chromium 100mcg',
    indikasi:'Mendukung penurunan berat badan pada wanita dewasa, membantu metabolisme lemak dan kontrol nafsu makan',
    dosis:'2 kapsul per hari',
    aturan:'Diminum pagi hari sebelum makan bersama segelas air putih. Tidak dianjurkan dikonsumsi malam hari karena mengandung kafein',
    alternatif:'Nutri Shake (meal replacement), Lean Shake Burn (thermogenic)',
    efek:'Insomnia, peningkatan detak jantung, mual, sakit kepala ringan pada pengguna sensitif kafein'
  },
  'weight-nutrishake': {
    badge:'Atur berat badan', name:'Nutri Shake',
    komposisi:'Whey protein isolat 20g, Serat psyllium 5g, MCT oil 3g, Vitamin & mineral mix, Stevia',
    indikasi:'Pengganti makan untuk manajemen kalori, mendukung rasa kenyang lebih lama dan asupan nutrisi harian',
    dosis:'1 sachet (50g) dicampur 250ml air atau susu rendah lemak',
    aturan:'Gunakan sebagai pengganti sarapan atau makan siang. Tidak disarankan mengganti lebih dari 2 kali makan per hari',
    alternatif:'DV Weight Loss (suplemen), Lean Shake Burn (protein tinggi)',
    efek:'Kembung, gas berlebih pada minggu pertama penggunaan, kemungkinan alergi laktosa'
  },
  'weight-lean': {
    badge:'Atur berat badan', name:'Lean Shake Burn',
    komposisi:'Whey protein concentrate 25g, CLA 500mg, Green coffee extract 200mg, L-theanine 100mg, Vitamin B complex',
    indikasi:'Mendukung komposisi tubuh lean, meningkatkan metabolisme basal saat program latihan fisik intensif',
    dosis:'1 scoop (40g) per sajian, maksimal 2 sajian per hari',
    aturan:'Konsumsi 30 menit sebelum latihan atau sebagai sarapan. Hindari penggunaan >2x/hari atau bersamaan dengan stimulan lain',
    alternatif:'Nutri Shake (untuk non-atlet), 100% Pure Whey Protein (tanpa thermogenic)',
    efek:'Peningkatan suhu tubuh, keringat berlebih, tremor ringan, tidak cocok untuk penderita hipertensi'
  },
  'med-theraflu': {
    badge:'Obat', name:'Theraflu-D Nighttime Severe Cold',
    komposisi:'Acetaminophen 650mg, Diphenhydramine HCl 25mg, Phenylephrine HCl 10mg per dosis',
    indikasi:'Meredakan gejala flu berat malam hari: demam, nyeri tubuh, hidung tersumbat, bersin, dan batuk',
    dosis:'Dewasa dan anak >12 tahun: 1 sachet dilarutkan dalam 240ml air panas, setiap 4 jam, maks. 5 sachet/24 jam',
    aturan:'Minum menjelang tidur. Jangan mengemudi setelah konsumsi. Tidak boleh dikombinasikan dengan obat lain yang mengandung acetaminophen atau antihistamin',
    alternatif:'Paracetamol + CTM (lebih terjangkau), Mucinex DM (tanpa antihistamin)',
    efek:'Kantuk, mulut kering, retensi urin, konstipasi, peningkatan tekanan darah. Overdosis acetaminophen berbahaya bagi hati'
  },
  'med-gaviscon': {
    badge:'Obat', name:'Gaviscon',
    komposisi:'Sodium alginate 500mg, Sodium bicarbonate 267mg, Calcium carbonate 160mg per 10ml',
    indikasi:'Meredakan heartburn, refluks asam lambung (GERD), dan rasa tidak nyaman di dada setelah makan',
    dosis:'Dewasa: 10–20ml (2–4 sendok teh) setelah makan dan sebelum tidur, maks. 4 kali/hari',
    aturan:'Kocok sebelum digunakan. Minum segera setelah makan atau saat gejala muncul. Jangan melebihi dosis yang dianjurkan',
    alternatif:'Antasida (Mylanta, Promag) untuk gejala ringan, Omeprazole (PPI) untuk GERD kronis',
    efek:'Perut kembung, mual ringan. Kandungan natrium tinggi — hati-hati pada pasien hipertensi atau diet rendah garam'
  },
  'med-mucinex': {
    badge:'Obat', name:'Mucinex DM Extended Release',
    komposisi:'Guaifenesin 600mg + Dextromethorphan HBr 30mg (extended release)',
    indikasi:'Mengencerkan dahak pada batuk produktif dan menekan batuk kering akibat infeksi saluran napas atas',
    dosis:'Dewasa & anak >12 tahun: 1–2 tablet setiap 12 jam, maks. 4 tablet/24 jam',
    aturan:'Telan utuh, jangan dikunyah atau dibelah. Minum dengan banyak air putih. Hindari alkohol selama konsumsi',
    alternatif:'OBH Combi (sirup ekspektoran), Bisolvon (ambroxol) untuk pengenceran dahak saja',
    efek:'Mual, pusing, kantuk ringan. Dextromethorphan dapat menyebabkan efek disosiatif jika overdosis'
  },
  'mental-moodjoy': {
    badge:'Pikiran dan tidur', name:'Bio Nutrition Mood Joy',
    komposisi:'5-HTP 50mg, St. John\'s Wort 300mg, Ashwagandha 200mg, L-theanine 100mg, Vitamin B12 500mcg',
    indikasi:'Mendukung keseimbangan emosional, mengurangi stres ringan-sedang, dan meningkatkan suasana hati secara alami',
    dosis:'1 kapsul, 2 kali sehari',
    aturan:'Minum pagi dan siang setelah makan. Dibutuhkan 2–4 minggu untuk efek optimal. TIDAK boleh dikombinasikan dengan antidepresan (SSRI/MAOI)',
    alternatif:'Sleep Formula 5-HTP (untuk masalah tidur), Moringa Pure (untuk energi umum)',
    efek:'Mual, diare ringan, sakit kepala. St. John\'s Wort dapat mengurangi efektivitas kontrasepsi oral dan obat HIV'
  },
  'mental-moringa': {
    badge:'Pikiran dan tidur', name:'BioPro Wellness Moringa Pure 2400',
    komposisi:'Moringa oleifera leaf extract 2400mg, Vitamin A 500IU, Vitamin C 40mg, Iron 2mg, Calcium 100mg',
    indikasi:'Meningkatkan energi dan kejernihan mental, mendukung sistem imun, sumber antioksidan alami harian',
    dosis:'2 kapsul per hari',
    aturan:'Minum pagi hari setelah sarapan. Dapat dikonsumsi jangka panjang sebagai suplemen nutrisi harian',
    alternatif:'Spirulina (antioksidan serupa), Multivitamin Naturelo (lebih lengkap)',
    efek:'Umumnya aman. Konsumsi berlebihan dapat menyebabkan diare. Hindari dosis tinggi pada ibu hamil (efek uterotonik pada dosis sangat tinggi)'
  },
  'mental-sleep': {
    badge:'Pikiran dan tidur', name:'Sleep Formula 5-HTP',
    komposisi:'5-HTP (Griffonia simplicifolia) 100mg, Melatonin 1mg, Magnesium glycinate 200mg, L-theanine 150mg',
    indikasi:'Mendukung kualitas tidur, mempersingkat waktu onset tidur, mengurangi kecemasan menjelang tidur',
    dosis:'1 kapsul, 30–60 menit sebelum tidur',
    aturan:'Hanya dikonsumsi malam hari. Mulai dengan 1 kapsul. Hindari bersamaan dengan alkohol atau obat penenang. TIDAK boleh dikombinasikan dengan antidepresan',
    alternatif:'Melatonin saja (dosis lebih rendah), Bio Nutrition Mood Joy (untuk stres siang hari)',
    efek:'Kantuk berlebih keesokan hari (jika dosis terlalu tinggi), mimpi vivid, mual ringan, sakit kepala'
  },
  'vit-naturelo': {
    badge:'Vitamin', name:'Naturelo One Daily Multivitamin',
    komposisi:'Vitamin A, C, D3, E, K2, B-complex, Folate, Biotin, Zinc, Selenium, Magnesium, Iodine — semua berbasis whole-food',
    indikasi:'Memenuhi kebutuhan vitamin dan mineral harian, mencegah defisiensi nutrisi, mendukung energi dan imunitas',
    dosis:'1 kapsul per hari',
    aturan:'Konsumsi setelah makan terbesar dalam sehari untuk penyerapan optimal. Tidak perlu dikonsumsi bersama suplemen vitamin lain',
    alternatif:'Solgar Vitamin D3 (jika hanya butuh D3), XXL Omega-3 (untuk kesehatan jantung spesifik)',
    efek:'Urine berwarna kuning cerah (normal, dari riboflavin), mual jika dikonsumsi perut kosong. Jarang terjadi reaksi alergi'
  },
  'vit-omega3': {
    badge:'Vitamin', name:'XXL Nutrition Omega 3',
    komposisi:'Fish oil 1000mg (EPA 180mg + DHA 120mg per softgel), Vitamin E 5IU sebagai antioksidan',
    indikasi:'Mendukung kesehatan kardiovaskular, fungsi otak dan memori, mengurangi inflamasi, kesehatan sendi',
    dosis:'2–3 softgel per hari',
    aturan:'Minum bersama makanan untuk mengurangi mual. Simpan di tempat sejuk. Pasien dengan pengencer darah harus konsultasi dokter',
    alternatif:'Flaxseed oil (vegan), Krill oil (bioavailabilitas lebih tinggi), Nordic Naturals Omega-3',
    efek:'Bau ikan pada napas/sendawa, diare dosis tinggi, dapat meningkatkan risiko perdarahan pada dosis >3g/hari'
  },
  'vit-d3': {
    badge:'Vitamin', name:'Solgar Vitamin D3 2200 IU',
    komposisi:'Cholecalciferol (Vitamin D3) 2200 IU (55mcg) per kapsul nabati',
    indikasi:'Mencegah dan mengatasi defisiensi Vitamin D, mendukung kepadatan tulang, imunitas, dan metabolisme kalsium',
    dosis:'1 kapsul per hari, atau sesuai anjuran dokter berdasarkan hasil tes darah 25(OH)D',
    aturan:'Konsumsi bersama makanan berlemak untuk penyerapan optimal. Cek kadar vitamin D secara berkala saat konsumsi rutin',
    alternatif:'Vitamin D3 + K2 combo (untuk kesehatan tulang optimal), Naturelo Multivitamin (sudah mengandung D3)',
    efek:'Jarang pada dosis 2200 IU. Overdosis kronis (>10.000 IU/hari) dapat menyebabkan hiperkalsemia, mual, lemah otot'
  },
  'immune-canprev': {
    badge:'Daya tahan tubuh', name:'CanPrev Pro-Biotik',
    komposisi:'10 strain probiotik 25 Billion CFU (Lactobacillus acidophilus, Bifidobacterium longum, dll.), FOS prebiotic 100mg',
    indikasi:'Menjaga keseimbangan mikrobioma usus selama terapi, mendukung imunitas mukosa, mengurangi diare akibat antibiotik/kemoterapi',
    dosis:'1 kapsul per hari',
    aturan:'Simpan di kulkas setelah dibuka. Minum 2 jam setelah antibiotik (jangan bersamaan). Konsumsi sebelum makan',
    alternatif:'Lacto-B (probiotik dasar), Biokul (yogurt probiotik alami), Enterogermina',
    efek:'Kembung dan gas pada minggu pertama (normal). Pada pasien immunocompromised berat — konsultasi dokter sebelum konsumsi'
  },
  'immune-progressive': {
    badge:'Daya tahan tubuh', name:'Progressive Immuno Daily Support',
    komposisi:'Vitamin C 500mg, Vitamin D3 1000 IU, Zinc 15mg, Selenium 100mcg, Elderberry extract 300mg, Echinacea 200mg',
    indikasi:'Dukungan imunologi harian untuk pasien dalam perawatan jangka panjang, pemulihan pasca-penyakit serius',
    dosis:'2 kapsul per hari',
    aturan:'Minum pagi hari setelah makan. Untuk pasien kemoterapi — gunakan hanya atas rekomendasi oncologist (beberapa antioksidan dapat mengganggu terapi)',
    alternatif:'CanPrev Pro-Biotik (fokus gut immunity), Promera Immune Support (dengan colostrum)',
    efek:'Umumnya aman. Echinacea tidak direkomendasikan untuk penyakit autoimun. Zinc dosis tinggi jangka panjang dapat mengganggu absorpsi tembaga'
  },
  'immune-promera': {
    badge:'Daya tahan tubuh', name:'Promera Health Immune Support',
    komposisi:'Bovine colostrum 500mg, IgG concentrate 200mg, Lactoferrin 100mg, Vitamin C 250mg, Zinc 10mg',
    indikasi:'Mendukung pertahanan imun selama masa pemulihan, meningkatkan kadar imunoglobulin, integritas lapisan usus',
    dosis:'2 kapsul, 2 kali sehari',
    aturan:'Minum 30 menit sebelum makan di pagi dan sore hari. Hindari konsumsi bersamaan dengan susu pasteurisasi panas',
    alternatif:'Progressive Immuno (tanpa produk susu), CanPrev Pro-Biotik (untuk masalah usus)',
    efek:'Kemungkinan reaksi pada alergi susu sapi, kembung ringan. Tidak cocok untuk vegan/vegetarian'
  },
  'sport-whey': {
    badge:'Olahraga', name:'100% Pure Whey Protein',
    komposisi:'Whey protein concentrate 80% — 24g protein per scoop, BCAA alami ~5g, Glutamine ~4g, Laktosa <5%',
    indikasi:'Mendukung pemulihan dan pertumbuhan otot pasca latihan, memenuhi kebutuhan protein harian atlet',
    dosis:'1–2 scoop (25–50g) per hari',
    aturan:'Konsumsi dalam 30 menit setelah latihan dicampur 200–300ml air dingin atau susu. Tidak menggantikan makanan utuh',
    alternatif:'Whey Isolate (untuk intoleransi laktosa), Plant-based protein (untuk vegan), Creatine (untuk kekuatan)',
    efek:'Kembung/gas pada sensitif laktosa, jerawat (pada sebagian pengguna), tekanan ginjal jika konsumsi berlebihan tanpa cukup air'
  },
  'sport-nitric': {
    badge:'Olahraga', name:'Nitric Boost Ultra',
    komposisi:'L-Citrulline 3g, L-Arginine 2g, Beetroot extract 500mg, Vitamin B3 (Niacin) 20mg, Magnesium 100mg',
    indikasi:'Meningkatkan produksi nitric oxide untuk aliran darah, performa latihan, dan "pump" otot saat olahraga',
    dosis:'1 serving (1 scoop) 30 menit sebelum latihan',
    aturan:'Jangan dikonsumsi bersamaan dengan obat hipotensi atau Viagra/sildenafil. Tidak untuk penggunaan sehari-hari tanpa olahraga',
    alternatif:'Pre-workout dengan kafein (lebih stimulan), Creatine (untuk kekuatan murni), Beetroot juice alami',
    efek:'Penurunan tekanan darah, kemerahan kulit (dari niacin), sakit kepala, gangguan pencernaan ringan'
  },
  'sport-creatine': {
    badge:'Olahraga', name:'Creatine Monohydrate Pure Powder',
    komposisi:'Creatine monohydrate 100% micronized, 5g per serving. Tanpa tambahan apapun',
    indikasi:'Meningkatkan kekuatan dan output tenaga pada latihan intensitas tinggi, mempercepat pemulihan antar set',
    dosis:'Loading phase: 20g/hari (4x5g) selama 5–7 hari. Maintenance: 3–5g/hari',
    aturan:'Larutkan dalam air atau minuman karbohidrat. Minum banyak air (minimal 3L/hari). Aman dikonsumsi jangka panjang tanpa cycling',
    alternatif:'Creatine HCl (lebih larut, dosis kecil), Nitric Boost (untuk pump), Beta-alanine (untuk endurance)',
    efek:'Peningkatan berat badan 1–2kg dari retensi air (normal), kram ringan jika kurang minum. Aman untuk ginjal sehat'
  },
  'routine-diabetes': {
    badge:'Pendamping rutin', name:'Nature Made Diabetes Health Pack',
    komposisi:'Alpha lipoic acid 200mg, Chromium picolinate 200mcg, Magnesium 250mg, Vitamin D3 1000IU, Omega-3 1000mg per pack',
    indikasi:'Mendukung metabolisme glukosa, sensitivitas insulin, kesehatan saraf perifer, dan komplikasi diabetes ringan',
    dosis:'1 pack (4 kapsul) per hari bersama makanan terbesar',
    aturan:'BUKAN pengganti obat diabetes dari dokter (Metformin/insulin). Gunakan sebagai terapi komplementer. Pantau gula darah secara rutin',
    alternatif:'Konsumsi masing-masing suplemen secara terpisah, Gymnema sylvestre herbal',
    efek:'Mual jika perut kosong. Alpha lipoic acid dapat menurunkan gula darah berlebih jika dikombinasikan dengan obat antidiabetes'
  },
  'routine-bp': {
    badge:'Pendamping rutin', name:'BPH Blood Pressure Health',
    komposisi:'Aged garlic extract 600mg, Hawthorn berry 300mg, CoQ10 100mg, Magnesium 150mg, Potassium 99mg',
    indikasi:'Mendukung tekanan darah dalam kisaran normal, kesehatan pembuluh darah, dan fungsi jantung',
    dosis:'2 kapsul per hari',
    aturan:'BUKAN pengganti obat antihipertensi dari dokter. Konsultasi dokter sebelum digunakan bersamaan dengan obat hipertensi. Pantau tekanan darah rutin',
    alternatif:'DASH diet supplement, Magnesium standalone, Hibiscus tea extract',
    efek:'Garlic extract dapat menyebabkan bau mulut/tubuh. Hawthorn dapat memperkuat efek obat jantung (digoxin). Jangan stop obat dokter tanpa konsultasi'
  },
  'routine-cholesterol': {
    badge:'Pendamping rutin', name:'Choles-T Cholesterol Support',
    komposisi:'Plant sterols 800mg, Psyllium husk 500mg, Red yeast rice 300mg, Niacin 20mg, CoQ10 50mg',
    indikasi:'Membantu menurunkan LDL kolesterol, meningkatkan HDL, mendukung kesehatan kardiovaskular',
    dosis:'2 kapsul, 2 kali sehari bersama makan',
    aturan:'Konsumsi bersama makanan berlemak untuk penyerapan plant sterol optimal. Red yeast rice mirip statin — TIDAK boleh dikombinasikan dengan obat statin dari dokter',
    alternatif:'Omega-3 (untuk trigliserida), Niacin standalone, Berberine (alternatif alami)',
    efek:'Red yeast rice dapat menyebabkan nyeri otot (miopati), kerusakan hati pada dosis tinggi — efek serupa statin. Cek enzim hati jika konsumsi >3 bulan'
  }
};

// ─────────────────────────────────────────────
// PINTU MASUK UNTUK TAMU
// ─────────────────────────────────────────────
function showLoginDialog(message) {
    const dialog = document.createElement("dialog");
    dialog.className = "dialog-small";
    dialog.setAttribute("aria-labelledby", "loginDialogTitle");
    dialog.innerHTML = `
        <h2 id="loginDialogTitle">Masuk dulu, ya</h2>
        <p>${escapeHtml(message)} Belum punya akun? <a href="register.html">Daftar gratis</a>.</p>
        <div class="dialog-actions">
            <button type="button" class="act">Nanti aja</button>
            <a href="loqin.html" class="act act-main">Masuk</a>
        </div>`;
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => dialog.remove());
    closeOnBackdrop(dialog);
    document.body.appendChild(dialog);
    dialog.showModal();
}

function guardedProductModal(productId) {
    if (localStorage.getItem("isLoggedIn")) {
        openProductModal(productId);
        return;
    }
    localStorage.setItem("redirectAfterLogin", "health-store.html");
    showLoginDialog("Info lengkap produknya khusus buat yang udah punya akun.");
}

function guardedGfitNav(event, page) {
    if (localStorage.getItem("isLoggedIn")) return;
    event.preventDefault();
    localStorage.setItem("redirectAfterLogin", page);
    showLoginDialog("Panduan lengkapnya khusus buat yang udah punya akun.");
}

function openProductModal(id) {
  const p = PRODUCT_DATA[id];
  if (!p) return;
  const fields = { badge: p.badge, name: p.name, komposisi: p.komposisi, indikasi: p.indikasi,
                   dosis: p.dosis, aturan: p.aturan, alternatif: p.alternatif, efek: p.efek };
  Object.entries(fields).forEach(([key, value]) => {
    document.getElementById(`pm-${key}`).textContent = value;
  });
  const modal = document.getElementById('productModal');
  modal.showModal();
  modal.scrollTop = 0;
}

function closeProductModal() {
  document.getElementById('productModal').close();
}

const productModal = document.getElementById('productModal');
if (productModal) closeOnBackdrop(productModal);
