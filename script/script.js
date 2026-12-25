// ─────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────
// Host disamakan dengan halaman web, karena cookie login tidak dikirim
// dari localhost ke 127.0.0.1 atau sebaliknya.
const API_URL = `http://${window.location.hostname === "localhost" ? "localhost" : "127.0.0.1"}:8000`;

// ─────────────────────────────────────────────
// SYMPTOM LIST
// ─────────────────────────────────────────────
const ALL_SYMPTOMS = [
  "abdominal_pain","abnormal_menstruation","acidity","acute_liver_failure",
  "altered_sensorium","anxiety","back_pain","belly_pain","blackheads",
  "bladder_discomfort","blister","blood_in_sputum","bloody_stool",
  "blurred_and_distorted_vision","breathlessness","brittle_nails","bruising",
  "burning_micturition","chest_pain","chills","cold_hands_and_feets","coma",
  "congestion","constipation","continuous_feel_of_urine","continuous_sneezing",
  "cough","cramps","dark_urine","dehydration","depression","diarrhoea",
  "dischromic_patches","distention_of_abdomen","dizziness",
  "drying_and_tingling_lips","enlarged_thyroid","excessive_hunger",
  "extra_marital_contacts","family_history","fast_heart_rate","fatigue",
  "fluid_overload","foul_smell_of_urine","headache","high_fever",
  "hip_joint_pain","history_of_alcohol_consumption","increased_appetite",
  "indigestion","inflammatory_nails","internal_itching","irregular_sugar_level",
  "irritability","irritation_in_anus","itching","joint_pain","knee_pain",
  "lack_of_concentration","lethargy","loss_of_appetite","loss_of_balance",
  "loss_of_smell","malaise","mild_fever","mood_swings","movement_stiffness",
  "mucoid_sputum","muscle_pain","muscle_wasting","muscle_weakness","nausea",
  "neck_pain","nodal_skin_eruptions","obesity","pain_behind_the_eyes",
  "pain_during_bowel_movements","pain_in_anal_region","painful_walking",
  "palpitations","passage_of_gases","patches_in_throat","phlegm","polyuria",
  "prominent_veins_on_calf","puffy_face_and_eyes","pus_filled_pimples",
  "receiving_blood_transfusion","receiving_unsterile_injections",
  "red_sore_around_nose","red_spots_over_body","redness_of_eyes","restlessness",
  "runny_nose","rusty_sputum","scurring","shivering","silver_like_dusting",
  "sinus_pressure","skin_peeling","skin_rash","slurred_speech",
  "small_dents_in_nails","spinning_movements","spotting_urination","stiff_neck",
  "stomach_bleeding","stomach_pain","sunken_eyes","sweating","swelled_lymph_nodes",
  "swelling_joints","swelling_of_stomach","swollen_blood_vessels",
  "swollen_extremeties","swollen_legs","throat_irritation","toxic_look_typhos",
  "ulcers_on_tongue","unsteadiness","visual_disturbances","vomiting",
  "watering_from_eyes","weakness_in_limbs","weakness_of_one_body_side",
  "weight_gain","weight_loss","yellow_crust_ooze","yellow_urine",
  "yellowing_of_eyes","yellowish_skin"
];

let selectedSymptoms = new Set();

// Teks dari pengguna atau server harus lewat sini sebelum masuk ke innerHTML
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

// ─────────────────────────────────────────────
// SYMPTOM PICKER
// ─────────────────────────────────────────────
function formatLabel(s) {
  const text = s.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function injectSymptomModal() {
  if (document.getElementById('symptomModal')) return;
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="symptomModal" aria-labelledby="pickerTitle">
      <div class="picker-head">
        <div class="dialog-head">
          <h2 id="pickerTitle">Pick your symptoms</h2>
          <button type="button" class="icon-btn" aria-label="Close" onclick="closeSymptomModal()">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
          </button>
        </div>
        <input id="symptomSearch" type="search" class="text-input" aria-label="Search symptoms" placeholder="Search symptoms" oninput="filterSymptoms()">
        <p class="picker-count" id="selectedCount" role="status"></p>
      </div>
      <div class="picker-grid" id="symptomGrid"></div>
      <div class="picker-foot dialog-actions">
        <button type="button" class="btn btn-outline" onclick="clearSymptoms()">Clear</button>
        <button type="button" class="btn btn-primary" onclick="applySymptoms()">Add to my story</button>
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
    `<button type="button" class="picker-option" data-symptom="${s}" aria-pressed="${selectedSymptoms.has(s)}"
      onclick="toggleSymptom('${s}')">${formatLabel(s)}</button>`
  ).join('') || '<p>No symptoms found. Try another word, or write it in your story.</p>';
}

function toggleSymptom(s) {
  selectedSymptoms.has(s) ? selectedSymptoms.delete(s) : selectedSymptoms.add(s);
  document.querySelector(`[data-symptom="${s}"]`)?.setAttribute('aria-pressed', selectedSymptoms.has(s));
  updateSelectedCount();
}

function updateSelectedCount() {
  const names = [...selectedSymptoms].map(formatLabel);
  document.getElementById('selectedCount').textContent = names.length
    ? `${names.length} selected: ${names.join(', ')}`
    : 'Nothing selected yet.';
}

function filterSymptoms() {
  const q = document.getElementById('symptomSearch').value.trim().toLowerCase().replace(/\s+/g, '_');
  renderSymptomGrid(ALL_SYMPTOMS.filter(s => s.includes(q)));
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
  _pickedLine = [...selectedSymptoms].map(s => s.replace(/_/g, ' ')).join(', ');
  box.value = [story, _pickedLine].filter(Boolean).join('\n');
  box.dispatchEvent(new Event('input'));
  closeSymptomModal();
  box.focus();
}

// ─────────────────────────────────────────────
// STORY BOX
// ─────────────────────────────────────────────
function initStoryBox() {
  const box = document.getElementById('mainSearch');
  const fitHeight = () => {
    box.style.height = 'auto';
    box.style.height = `${box.scrollHeight + 2}px`;
  };

  // Cerita disimpan di tab ini saja, supaya tidak hilang saat pindah ke halaman login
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
// ANALYSIS
// ─────────────────────────────────────────────
const DISCLAIMER = 'This is an AI estimate, not a medical diagnosis. Please talk to a doctor.';

// Hasil terakhir, dipakai saat menyimpan PDF
let _lastResult = null;

async function postJson(path, body) {
  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return response;
}

const SYMPTOM_NAMES = new Set(ALL_SYMPTOMS.map(s => s.replace(/_/g, ' ')));

// Pisahkan nama gejala bahasa Inggris (dari daftar pilihan) dari cerita bebas
function splitStory(text) {
  const story = [];
  const symptoms = [];
  for (const line of text.split('\n')) {
    const names = line.toLowerCase().split(',').map(name => name.trim()).filter(Boolean);
    if (names.length && names.every(name => SYMPTOM_NAMES.has(name))) symptoms.push(...names);
    else story.push(line);
  }
  return { story: story.join('\n').trim(), symptoms };
}

async function predictFromSymptoms(symptoms) {
  const response = await postJson('/predict', { symptoms, model: 'lr_tfidf', top_n: 5 });
  if (!response.ok) throw new Error(`Server error: ${response.status}`);
  return { status: 'ok', predictions: (await response.json()).top_predictions };
}

// Model curhat hanya paham bahasa Indonesia, sedangkan daftar gejala berbahasa Inggris
// dan dikenali oleh /predict. Cerita didahulukan, daftar gejala jadi cadangannya.
async function fetchPredictions(text) {
  const { story, symptoms } = splitStory(text);
  if (!story) return { ...await predictFromSymptoms(symptoms), basis: 'symptoms' };

  const response = await postJson('/predict-text', { text: story, top_n: 5 });
  // Backend lama belum punya /predict-text
  if (response.status === 404) return { ...await predictFromSymptoms([text]), basis: 'old-model' };
  if (!response.ok) throw new Error(`Server error: ${response.status}`);

  const data = await response.json();
  if (!symptoms.length) return data;
  if (data.status === 'need_more_detail') return { ...await predictFromSymptoms(symptoms), basis: 'symptoms' };
  return { ...data, basis: 'story' };
}

const RESULT_NOTES = {
  'old-model': 'The current model only understands symptom names in English, such as headache or high fever. Results for other text are not reliable.',
  symptoms: 'This result uses only the symptoms you picked from the list.',
  story: 'This result uses only the story you wrote. The symptoms you picked from the list are read by a different model and were not added.'
};

async function handleSearch() {
  const text = document.getElementById('mainSearch').value.trim();
  if (!text) {
    showStoryError('Please write how you feel first.');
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
  button.textContent = 'Analyzing...';
  area.innerHTML = '<h2 tabindex="-1">Reading your story</h2><p class="result-lead result-wait">This usually takes a moment.</p>';

  try {
    const data = await fetchPredictions(text);
    if (data.status === 'need_more_detail') renderNeedMoreDetail(area, data.message);
    else renderResult(area, text, data);
  } catch (err) {
    console.error(err);
    area.innerHTML = `
      <h2 tabindex="-1">The analysis did not run</h2>
      <p class="result-lead">We could not get an answer from the server. Your story is still in the box, so you can try again in a moment.</p>`;
  } finally {
    button.disabled = false;
    button.textContent = 'Analyze my symptoms';
  }
  area.scrollIntoView({ block: 'start' });
  area.querySelector('h2').focus({ preventScroll: true });
}

function renderNeedMoreDetail(area, message) {
  area.innerHTML = `
    <h2 tabindex="-1">Tell us a little more</h2>
    <p class="result-lead">${escapeHtml(message)}</p>
    <button type="button" class="btn btn-primary" style="margin-top: var(--space-4)" onclick="editStory()">Add more detail</button>`;
}

function editStory() {
  const box = document.getElementById('mainSearch');
  box.scrollIntoView({ block: 'center' });
  box.focus({ preventScroll: true });
}

function renderResult(area, text, data) {
  const predictions = data.predictions.slice(0, 5);
  _lastResult = { text, predictions, recs: {} };

  const items = predictions.map((p, i) => `
    <li>
      <h3>
        <button type="button" class="result-toggle" aria-expanded="false" aria-controls="condition-${i}" onclick="toggleCondition(${i})">
          <span class="result-name">${escapeHtml(p.disease)}</span>
          <span class="result-value">${Number(p.confidence).toFixed(1)}%</span>
          <svg class="result-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          <span class="result-bar"><span style="width: ${Math.min(Number(p.confidence), 100)}%"></span></span>
        </button>
      </h3>
      <div class="result-detail" id="condition-${i}" hidden></div>
    </li>`).join('');

  area.innerHTML = `
    <h2 tabindex="-1">Conditions that may fit your story</h2>
    <p class="result-lead">${escapeHtml(data.disclaimer || DISCLAIMER)}</p>
    ${data.basis ? `<p class="notice">${RESULT_NOTES[data.basis]}</p>` : ''}
    <div class="result-layout">
      <ol class="result-list">${items}</ol>
      <div class="result-aside">
        <h3>How to read this</h3>
        <p>The percentage is how strongly the model leans toward each condition. The rest is spread over other conditions, so the numbers do not add up to 100%.</p>
        <button type="button" class="btn btn-outline btn-wide" onclick="saveResultAsPDF()">Save as PDF</button>
        <button type="button" class="btn btn-outline btn-wide" onclick="editStory()">Change my story</button>
      </div>
    </div>`;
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

async function toggleCondition(i) {
  const panel = document.getElementById(`condition-${i}`);
  const button = document.querySelector(`[aria-controls="condition-${i}"]`);
  panel.hidden = !panel.hidden;
  button.setAttribute('aria-expanded', !panel.hidden);
  if (panel.hidden || panel.dataset.loaded) return;

  panel.innerHTML = '<p>Loading details...</p>';
  try {
    const rec = await loadRecommendation(_lastResult, _lastResult.predictions[i].disease);
    panel.innerHTML = `
      <p>${escapeHtml(rec.description)}</p>
      <h4>What you can do</h4>
      <ul>${rec.precautions.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
      <h4>Usual severity</h4>
      <p>${escapeHtml(rec.severity_label)}</p>`;
    panel.dataset.loaded = 'true';
  } catch (err) {
    console.warn('Recommendation not available:', err.message);
    panel.innerHTML = '<p>Details for this condition are not available right now.</p>';
  }
}

// ─────────────────────────────────────────────
// SAVE RESULT AS PDF
// ─────────────────────────────────────────────
async function saveResultAsPDF() {
    // PDF tetap dibuat walau penjelasan penyakitnya gagal dimuat
    await loadRecommendation(_lastResult, _lastResult.predictions[0].disease).catch(() => {});
    if (!window.jspdf) {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        s.onload = _generatePDF;
        document.head.appendChild(s);
    } else {
        _generatePDF();
    }
}

function _generatePDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const [top1, ...others] = _lastResult.predictions;
    const rec = _lastResult.recs[top1.disease];
    const now = new Date();
    const dateStr = now.toLocaleDateString('id-ID', { day:'2-digit', month:'long', year:'numeric' });
    const timeStr = now.toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' });
    const email = localStorage.getItem('userEmail') || '—';
    const W = 210, M = 18;
    let y = 51;
    const ensureSpace = height => { if (y + height > 280) { doc.addPage(); y = 22; } };

    // Header bar
    doc.setFillColor(11, 99, 119);
    doc.rect(0, 0, W, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('Gnosia', M, 12);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('AI-Powered Health Triage Platform', M, 19);
    doc.text(`Generated: ${dateStr}  ${timeStr}`, W - M, 12, { align: 'right' });
    doc.text(`User: ${email}`, W - M, 19, { align: 'right' });

    // Title
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('Conditions that may fit your story', M, 40);
    doc.setDrawColor(11, 99, 119);
    doc.setLineWidth(0.8);
    doc.line(M, 43, W - M, 43);

    // Symptoms
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Your story:', M, 51);
    doc.setTextColor(15, 23, 42);
    const sympText = doc.splitTextToSize(_lastResult.text, W - M * 2 - 28);
    doc.text(sympText, M + 28, 51);

    y += sympText.length * 5 + 6;

    // Top prediction box
    doc.setFillColor(224, 238, 239);
    doc.roundedRect(M, y, W - M * 2, 24, 3, 3, 'F');
    doc.setFillColor(11, 99, 119);
    doc.roundedRect(M, y, 3, 24, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('BEST MATCH', M + 8, y + 7);
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(top1.disease, M + 8, y + 17);
    doc.setTextColor(11, 99, 119);
    doc.setFontSize(12);
    doc.text(`${top1.confidence}%`, W - M - 5, y + 17, { align: 'right' });

    // Progress bar
    y += 26;
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(M, y, W - M * 2, 4, 2, 2, 'F');
    doc.setFillColor(11, 99, 119);
    const barW = ((W - M * 2) * Math.min(top1.confidence, 100)) / 100;
    doc.roundedRect(M, y, barW, 4, 2, 2, 'F');

    y += 12;

    // Other possibilities
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('OTHER POSSIBILITIES', M, y);
    y += 7;

    others.forEach(p => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(55, 65, 81);
        doc.text(p.disease, M, y);
        doc.setTextColor(107, 114, 128);
        doc.text(`${p.confidence}%`, W - M, y, { align: 'right' });
        doc.setDrawColor(241, 245, 249);
        doc.setLineWidth(0.3);
        doc.line(M, y + 2.5, W - M, y + 2.5);
        y += 9;
    });

    y += 5;

    // Disease info
    if (rec) {
        ensureSpace(90);
        const sc = rec.severity_label === 'Mild'     ? [16, 185, 129]
                 : rec.severity_label === 'Moderate' ? [245, 158, 11] : [239, 68, 68];

        doc.setDrawColor(...sc);
        doc.setLineWidth(0.7);
        doc.line(M, y, W - M, y);
        y += 8;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text(`About ${rec.disease}`, M, y);
        y += 8;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(107, 114, 128);
        const descLines = doc.splitTextToSize(rec.description, W - M * 2);
        doc.text(descLines, M, y);
        y += descLines.length * 5 + 6;

        // Severity badge
        doc.setFillColor(sc[0], sc[1], sc[2]);
        doc.roundedRect(M, y - 4, 40, 8, 3, 3, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text(`${rec.severity_label} Severity`, M + 20, y + 1, { align: 'center' });
        y += 12;

        // Precautions
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text('Precautions:', M, y);
        y += 7;

        rec.precautions.forEach(p => {
            doc.setFillColor(11, 99, 119);
            doc.circle(M + 2, y - 1.5, 1.2, 'F');
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(55, 65, 81);
            const lines = doc.splitTextToSize(p, W - M * 2 - 8);
            ensureSpace(lines.length * 5 + 2);
            doc.text(lines, M + 7, y);
            y += lines.length * 5 + 2;
        });
    }

    y += 6;
    ensureSpace(18);

    // Disclaimer
    doc.setFillColor(255, 251, 235);
    doc.roundedRect(M, y, W - M * 2, 16, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(146, 64, 14);
    doc.text('Disclaimer', M + 5, y + 6);
    doc.setFont('helvetica', 'normal');
    const disc = doc.splitTextToSize(
        'This result is AI-generated and NOT a substitute for professional medical diagnosis. Always consult a licensed doctor.',
        W - M * 2 - 10);
    doc.text(disc, M + 5, y + 11);

    // Footer
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text('© 2026 Gnosia Team  |  Not for clinical use', W / 2, 290, { align: 'center' });

    doc.save(`Gnosia_${top1.disease.replace(/\s/g, '_')}_${now.getTime()}.pdf`);
}

// ─────────────────────────────────────────────
// AUTH HANDLER — Login & Register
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
                ? data.detail : "Please check your details and try again.");
            return null;
        }
        return data;
    } catch (err) {
        showAuthError(form, "Could not connect to the server. Make sure the backend is running.");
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

// Fungsi logout — panggil saat tombol Log Out diklik
async function handleLogout() {
    try {
        const response = await fetch(`${API_URL}/auth/logout`, { method: "POST", credentials: "include" });
        if (!response.ok) throw new Error(`Server error: ${response.status}`);
    } catch (err) {
        alert("Could not log out because the server is not responding. Please try again.");
        return;
    }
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
// HEALTH STORE — PRODUCT INFO MODAL
// ─────────────────────────────────────────────
const PRODUCT_DATA = {
  'weight-dv': {
    badge:'Weight Management', name:'DV Weight Loss for Women',
    komposisi:'Green tea extract 400mg, Garcinia cambogia 200mg, L-carnitine 150mg, Vitamin B6 2mg, Chromium 100mcg',
    indikasi:'Mendukung penurunan berat badan pada wanita dewasa, membantu metabolisme lemak dan kontrol nafsu makan',
    dosis:'2 kapsul per hari',
    aturan:'Diminum pagi hari sebelum makan bersama segelas air putih. Tidak dianjurkan dikonsumsi malam hari karena mengandung kafein',
    alternatif:'Nutri Shake (meal replacement), Lean Shake Burn (thermogenic)',
    efek:'Insomnia, peningkatan detak jantung, mual, sakit kepala ringan pada pengguna sensitif kafein'
  },
  'weight-nutrishake': {
    badge:'Weight Management', name:'Nutri Shake',
    komposisi:'Whey protein isolat 20g, Serat psyllium 5g, MCT oil 3g, Vitamin & mineral mix, Stevia',
    indikasi:'Pengganti makan untuk manajemen kalori, mendukung rasa kenyang lebih lama dan asupan nutrisi harian',
    dosis:'1 sachet (50g) dicampur 250ml air atau susu rendah lemak',
    aturan:'Gunakan sebagai pengganti sarapan atau makan siang. Tidak disarankan mengganti lebih dari 2 kali makan per hari',
    alternatif:'DV Weight Loss (suplemen), Lean Shake Burn (protein tinggi)',
    efek:'Kembung, gas berlebih pada minggu pertama penggunaan, kemungkinan alergi laktosa'
  },
  'weight-lean': {
    badge:'Weight Management', name:'Lean Shake Burn',
    komposisi:'Whey protein concentrate 25g, CLA 500mg, Green coffee extract 200mg, L-theanine 100mg, Vitamin B complex',
    indikasi:'Mendukung komposisi tubuh lean, meningkatkan metabolisme basal saat program latihan fisik intensif',
    dosis:'1 scoop (40g) per sajian, maksimal 2 sajian per hari',
    aturan:'Konsumsi 30 menit sebelum latihan atau sebagai sarapan. Hindari penggunaan >2x/hari atau bersamaan dengan stimulan lain',
    alternatif:'Nutri Shake (untuk non-atlet), 100% Pure Whey Protein (tanpa thermogenic)',
    efek:'Peningkatan suhu tubuh, keringat berlebih, tremor ringan, tidak cocok untuk penderita hipertensi'
  },
  'med-theraflu': {
    badge:'Medications', name:'Theraflu-D Nighttime Severe Cold',
    komposisi:'Acetaminophen 650mg, Diphenhydramine HCl 25mg, Phenylephrine HCl 10mg per dosis',
    indikasi:'Meredakan gejala flu berat malam hari: demam, nyeri tubuh, hidung tersumbat, bersin, dan batuk',
    dosis:'Dewasa dan anak >12 tahun: 1 sachet dilarutkan dalam 240ml air panas, setiap 4 jam, maks. 5 sachet/24 jam',
    aturan:'Minum menjelang tidur. Jangan mengemudi setelah konsumsi. Tidak boleh dikombinasikan dengan obat lain yang mengandung acetaminophen atau antihistamin',
    alternatif:'Paracetamol + CTM (lebih terjangkau), Mucinex DM (tanpa antihistamin)',
    efek:'Kantuk, mulut kering, retensi urin, konstipasi, peningkatan tekanan darah. Overdosis acetaminophen berbahaya bagi hati'
  },
  'med-gaviscon': {
    badge:'Medications', name:'Gaviscon',
    komposisi:'Sodium alginate 500mg, Sodium bicarbonate 267mg, Calcium carbonate 160mg per 10ml',
    indikasi:'Meredakan heartburn, refluks asam lambung (GERD), dan rasa tidak nyaman di dada setelah makan',
    dosis:'Dewasa: 10–20ml (2–4 sendok teh) setelah makan dan sebelum tidur, maks. 4 kali/hari',
    aturan:'Kocok sebelum digunakan. Minum segera setelah makan atau saat gejala muncul. Jangan melebihi dosis yang dianjurkan',
    alternatif:'Antasida (Mylanta, Promag) untuk gejala ringan, Omeprazole (PPI) untuk GERD kronis',
    efek:'Perut kembung, mual ringan. Kandungan natrium tinggi — hati-hati pada pasien hipertensi atau diet rendah garam'
  },
  'med-mucinex': {
    badge:'Medications', name:'Mucinex DM Extended Release',
    komposisi:'Guaifenesin 600mg + Dextromethorphan HBr 30mg (extended release)',
    indikasi:'Mengencerkan dahak pada batuk produktif dan menekan batuk kering akibat infeksi saluran napas atas',
    dosis:'Dewasa & anak >12 tahun: 1–2 tablet setiap 12 jam, maks. 4 tablet/24 jam',
    aturan:'Telan utuh, jangan dikunyah atau dibelah. Minum dengan banyak air putih. Hindari alkohol selama konsumsi',
    alternatif:'OBH Combi (sirup ekspektoran), Bisolvon (ambroxol) untuk pengenceran dahak saja',
    efek:'Mual, pusing, kantuk ringan. Dextromethorphan dapat menyebabkan efek disosiatif jika overdosis'
  },
  'mental-moodjoy': {
    badge:'Mental Health', name:'Bio Nutrition Mood Joy',
    komposisi:'5-HTP 50mg, St. John\'s Wort 300mg, Ashwagandha 200mg, L-theanine 100mg, Vitamin B12 500mcg',
    indikasi:'Mendukung keseimbangan emosional, mengurangi stres ringan-sedang, dan meningkatkan suasana hati secara alami',
    dosis:'1 kapsul, 2 kali sehari',
    aturan:'Minum pagi dan siang setelah makan. Dibutuhkan 2–4 minggu untuk efek optimal. TIDAK boleh dikombinasikan dengan antidepresan (SSRI/MAOI)',
    alternatif:'Sleep Formula 5-HTP (untuk masalah tidur), Moringa Pure (untuk energi umum)',
    efek:'Mual, diare ringan, sakit kepala. St. John\'s Wort dapat mengurangi efektivitas kontrasepsi oral dan obat HIV'
  },
  'mental-moringa': {
    badge:'Mental Health', name:'BioPro Wellness Moringa Pure 2400',
    komposisi:'Moringa oleifera leaf extract 2400mg, Vitamin A 500IU, Vitamin C 40mg, Iron 2mg, Calcium 100mg',
    indikasi:'Meningkatkan energi dan kejernihan mental, mendukung sistem imun, sumber antioksidan alami harian',
    dosis:'2 kapsul per hari',
    aturan:'Minum pagi hari setelah sarapan. Dapat dikonsumsi jangka panjang sebagai suplemen nutrisi harian',
    alternatif:'Spirulina (antioksidan serupa), Multivitamin Naturelo (lebih lengkap)',
    efek:'Umumnya aman. Konsumsi berlebihan dapat menyebabkan diare. Hindari dosis tinggi pada ibu hamil (efek uterotonik pada dosis sangat tinggi)'
  },
  'mental-sleep': {
    badge:'Mental Health', name:'Sleep Formula 5-HTP',
    komposisi:'5-HTP (Griffonia simplicifolia) 100mg, Melatonin 1mg, Magnesium glycinate 200mg, L-theanine 150mg',
    indikasi:'Mendukung kualitas tidur, mempersingkat waktu onset tidur, mengurangi kecemasan menjelang tidur',
    dosis:'1 kapsul, 30–60 menit sebelum tidur',
    aturan:'Hanya dikonsumsi malam hari. Mulai dengan 1 kapsul. Hindari bersamaan dengan alkohol atau obat penenang. TIDAK boleh dikombinasikan dengan antidepresan',
    alternatif:'Melatonin saja (dosis lebih rendah), Bio Nutrition Mood Joy (untuk stres siang hari)',
    efek:'Kantuk berlebih keesokan hari (jika dosis terlalu tinggi), mimpi vivid, mual ringan, sakit kepala'
  },
  'vit-naturelo': {
    badge:'Vitamins', name:'Naturelo One Daily Multivitamin',
    komposisi:'Vitamin A, C, D3, E, K2, B-complex, Folate, Biotin, Zinc, Selenium, Magnesium, Iodine — semua berbasis whole-food',
    indikasi:'Memenuhi kebutuhan vitamin dan mineral harian, mencegah defisiensi nutrisi, mendukung energi dan imunitas',
    dosis:'1 kapsul per hari',
    aturan:'Konsumsi setelah makan terbesar dalam sehari untuk penyerapan optimal. Tidak perlu dikonsumsi bersama suplemen vitamin lain',
    alternatif:'Solgar Vitamin D3 (jika hanya butuh D3), XXL Omega-3 (untuk kesehatan jantung spesifik)',
    efek:'Urine berwarna kuning cerah (normal, dari riboflavin), mual jika dikonsumsi perut kosong. Jarang terjadi reaksi alergi'
  },
  'vit-omega3': {
    badge:'Vitamins', name:'XXL Nutrition Omega 3',
    komposisi:'Fish oil 1000mg (EPA 180mg + DHA 120mg per softgel), Vitamin E 5IU sebagai antioksidan',
    indikasi:'Mendukung kesehatan kardiovaskular, fungsi otak dan memori, mengurangi inflamasi, kesehatan sendi',
    dosis:'2–3 softgel per hari',
    aturan:'Minum bersama makanan untuk mengurangi mual. Simpan di tempat sejuk. Pasien dengan pengencer darah harus konsultasi dokter',
    alternatif:'Flaxseed oil (vegan), Krill oil (bioavailabilitas lebih tinggi), Nordic Naturals Omega-3',
    efek:'Bau ikan pada napas/sendawa, diare dosis tinggi, dapat meningkatkan risiko perdarahan pada dosis >3g/hari'
  },
  'vit-d3': {
    badge:'Vitamins', name:'Solgar Vitamin D3 2000 IU',
    komposisi:'Cholecalciferol (Vitamin D3) 2000 IU (50mcg) dalam minyak olive oil sebagai carrier',
    indikasi:'Mencegah dan mengatasi defisiensi Vitamin D, mendukung kepadatan tulang, imunitas, dan metabolisme kalsium',
    dosis:'1 softgel per hari, atau sesuai anjuran dokter berdasarkan hasil tes darah 25(OH)D',
    aturan:'Konsumsi bersama makanan berlemak untuk penyerapan optimal. Cek kadar vitamin D secara berkala saat konsumsi rutin',
    alternatif:'Vitamin D3 + K2 combo (untuk kesehatan tulang optimal), Naturelo Multivitamin (sudah mengandung D3)',
    efek:'Jarang pada dosis 2000 IU. Overdosis kronis (>10.000 IU/hari) dapat menyebabkan hiperkalsemia, mual, lemah otot'
  },
  'immune-canprev': {
    badge:'Oncology & Immune', name:'CanPrev Pro-Biotik',
    komposisi:'10 strain probiotik 25 Billion CFU (Lactobacillus acidophilus, Bifidobacterium longum, dll.), FOS prebiotic 100mg',
    indikasi:'Menjaga keseimbangan mikrobioma usus selama terapi, mendukung imunitas mukosa, mengurangi diare akibat antibiotik/kemoterapi',
    dosis:'1 kapsul per hari',
    aturan:'Simpan di kulkas setelah dibuka. Minum 2 jam setelah antibiotik (jangan bersamaan). Konsumsi sebelum makan',
    alternatif:'Lacto-B (probiotik dasar), Biokul (yogurt probiotik alami), Enterogermina',
    efek:'Kembung dan gas pada minggu pertama (normal). Pada pasien immunocompromised berat — konsultasi dokter sebelum konsumsi'
  },
  'immune-progressive': {
    badge:'Oncology & Immune', name:'Progressive Immuno Daily Support',
    komposisi:'Vitamin C 500mg, Vitamin D3 1000 IU, Zinc 15mg, Selenium 100mcg, Elderberry extract 300mg, Echinacea 200mg',
    indikasi:'Dukungan imunologi harian untuk pasien dalam perawatan jangka panjang, pemulihan pasca-penyakit serius',
    dosis:'2 kapsul per hari',
    aturan:'Minum pagi hari setelah makan. Untuk pasien kemoterapi — gunakan hanya atas rekomendasi oncologist (beberapa antioksidan dapat mengganggu terapi)',
    alternatif:'CanPrev Pro-Biotik (fokus gut immunity), Promera Immune Support (dengan colostrum)',
    efek:'Umumnya aman. Echinacea tidak direkomendasikan untuk penyakit autoimun. Zinc dosis tinggi jangka panjang dapat mengganggu absorpsi tembaga'
  },
  'immune-promera': {
    badge:'Oncology & Immune', name:'Promera Health Immune Support',
    komposisi:'Bovine colostrum 500mg, IgG concentrate 200mg, Lactoferrin 100mg, Vitamin C 250mg, Zinc 10mg',
    indikasi:'Mendukung pertahanan imun selama masa pemulihan, meningkatkan kadar imunoglobulin, integritas lapisan usus',
    dosis:'2 kapsul, 2 kali sehari',
    aturan:'Minum 30 menit sebelum makan di pagi dan sore hari. Hindari konsumsi bersamaan dengan susu pasteurisasi panas',
    alternatif:'Progressive Immuno (tanpa produk susu), CanPrev Pro-Biotik (untuk masalah usus)',
    efek:'Kemungkinan reaksi pada alergi susu sapi, kembung ringan. Tidak cocok untuk vegan/vegetarian'
  },
  'sport-whey': {
    badge:'Sport & Fitness', name:'100% Pure Whey Protein',
    komposisi:'Whey protein concentrate 80% — 24g protein per scoop, BCAA alami ~5g, Glutamine ~4g, Laktosa <5%',
    indikasi:'Mendukung pemulihan dan pertumbuhan otot pasca latihan, memenuhi kebutuhan protein harian atlet',
    dosis:'1–2 scoop (25–50g) per hari',
    aturan:'Konsumsi dalam 30 menit setelah latihan dicampur 200–300ml air dingin atau susu. Tidak menggantikan makanan utuh',
    alternatif:'Whey Isolate (untuk intoleransi laktosa), Plant-based protein (untuk vegan), Creatine (untuk kekuatan)',
    efek:'Kembung/gas pada sensitif laktosa, jerawat (pada sebagian pengguna), tekanan ginjal jika konsumsi berlebihan tanpa cukup air'
  },
  'sport-nitric': {
    badge:'Sport & Fitness', name:'Nitric Boost Ultra',
    komposisi:'L-Citrulline 3g, L-Arginine 2g, Beetroot extract 500mg, Vitamin B3 (Niacin) 20mg, Magnesium 100mg',
    indikasi:'Meningkatkan produksi nitric oxide untuk aliran darah, performa latihan, dan "pump" otot saat olahraga',
    dosis:'1 serving (1 scoop) 30 menit sebelum latihan',
    aturan:'Jangan dikonsumsi bersamaan dengan obat hipotensi atau Viagra/sildenafil. Tidak untuk penggunaan sehari-hari tanpa olahraga',
    alternatif:'Pre-workout dengan kafein (lebih stimulan), Creatine (untuk kekuatan murni), Beetroot juice alami',
    efek:'Penurunan tekanan darah, kemerahan kulit (dari niacin), sakit kepala, gangguan pencernaan ringan'
  },
  'sport-creatine': {
    badge:'Sport & Fitness', name:'Creatine Monohydrate Pure Powder',
    komposisi:'Creatine monohydrate 100% micronized, 5g per serving. Tanpa tambahan apapun',
    indikasi:'Meningkatkan kekuatan dan output tenaga pada latihan intensitas tinggi, mempercepat pemulihan antar set',
    dosis:'Loading phase: 20g/hari (4x5g) selama 5–7 hari. Maintenance: 3–5g/hari',
    aturan:'Larutkan dalam air atau minuman karbohidrat. Minum banyak air (minimal 3L/hari). Aman dikonsumsi jangka panjang tanpa cycling',
    alternatif:'Creatine HCl (lebih larut, dosis kecil), Nitric Boost (untuk pump), Beta-alanine (untuk endurance)',
    efek:'Peningkatan berat badan 1–2kg dari retensi air (normal), kram ringan jika kurang minum. Aman untuk ginjal sehat'
  },
  'routine-diabetes': {
    badge:'Routine Medication', name:'Nature Made Diabetes Health Pack',
    komposisi:'Alpha lipoic acid 200mg, Chromium picolinate 200mcg, Magnesium 250mg, Vitamin D3 1000IU, Omega-3 1000mg per pack',
    indikasi:'Mendukung metabolisme glukosa, sensitivitas insulin, kesehatan saraf perifer, dan komplikasi diabetes ringan',
    dosis:'1 pack (4 kapsul) per hari bersama makanan terbesar',
    aturan:'BUKAN pengganti obat diabetes dari dokter (Metformin/insulin). Gunakan sebagai terapi komplementer. Pantau gula darah secara rutin',
    alternatif:'Konsumsi masing-masing suplemen secara terpisah, Gymnema sylvestre herbal',
    efek:'Mual jika perut kosong. Alpha lipoic acid dapat menurunkan gula darah berlebih jika dikombinasikan dengan obat antidiabetes'
  },
  'routine-bp': {
    badge:'Routine Medication', name:'BPH Blood Pressure Health',
    komposisi:'Aged garlic extract 600mg, Hawthorn berry 300mg, CoQ10 100mg, Magnesium 150mg, Potassium 99mg',
    indikasi:'Mendukung tekanan darah dalam kisaran normal, kesehatan pembuluh darah, dan fungsi jantung',
    dosis:'2 kapsul per hari',
    aturan:'BUKAN pengganti obat antihipertensi dari dokter. Konsultasi dokter sebelum digunakan bersamaan dengan obat hipertensi. Pantau tekanan darah rutin',
    alternatif:'DASH diet supplement, Magnesium standalone, Hibiscus tea extract',
    efek:'Garlic extract dapat menyebabkan bau mulut/tubuh. Hawthorn dapat memperkuat efek obat jantung (digoxin). Jangan stop obat dokter tanpa konsultasi'
  },
  'routine-cholesterol': {
    badge:'Routine Medication', name:'Choles-T Cholesterol Support',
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
        <h2 id="loginDialogTitle" style="font-size: var(--text-title)">Sign in to continue</h2>
        <p>${escapeHtml(message)} No account yet? <a href="register.html">Create one for free</a>.</p>
        <div class="dialog-actions">
            <button type="button" class="btn btn-outline">Not now</button>
            <a href="loqin.html" class="btn btn-primary">Sign in</a>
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
    showLoginDialog("Product details and ingredients are for members.");
}

function guardedGfitNav(event, page) {
    if (localStorage.getItem("isLoggedIn")) return;
    event.preventDefault();
    localStorage.setItem("redirectAfterLogin", page);
    showLoginDialog("The full workout, meal and meditation guides are for members.");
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
