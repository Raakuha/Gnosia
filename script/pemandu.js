// Nara versi chibi: menyapa di pojok kanan bawah tiap halaman, lalu pergi supaya tidak
// menutupi isi halaman. Setelah itu Nara bisa dipanggil lagi lewat tombol kecil di menu atas.
// Sapaan otomatis hanya sekali per halaman dalam satu sesi.
(function () {
    const KATA = {
        "gfit.html": "Ini Pusat Gfit. Pilih panduan yang pengin kamu coba duluan, ya.",
        "gfit-workout.html": "Pemanasan dulu sebelum mulai biar nggak cedera. Aku temenin sampai selesai!",
        "gfit-meditation.html": "Cari posisi yang nyaman, terus ikuti timernya pelan-pelan aja.",
        "mealplan.html": "Lihat contoh isi piringnya, terus sesuaikan sama menu kamu sehari-hari.",
        "health-store.html": "Klik produknya buat lihat dosis dan aturan pakainya. Baca dulu sebelum beli, ya.",
        "Chat.html": "Ini masih contoh, belum ada dokter yang bales. Kalau keadaannya gawat, langsung telepon 119.",
        "profile.html": "Ini kabinmu. Nama dan data akunmu bisa diubah di sini.",
        "loqin.html": "Masuk dulu, ya. Habis itu aku antar lagi ke tempat tadi.",
        "register.html": "Halo, kru baru! Isi datanya, terus kita mulai keliling kapal.",
        "forgot-password.html": "Tenang, sandi yang lupa bisa diatur ulang lewat email."
    };
    const page = decodeURIComponent(location.pathname.split("/").pop()) || "index.html";
    const kata = KATA[page];
    if (!kata) return;

    const diam = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const CHIBI = "Assets/gnosia/nara-chibi.webp?v=1";
    const el = document.createElement("aside");
    el.className = "pemandu-mini";
    el.id = "pemanduMini";
    el.setAttribute("aria-label", "Nara, pemandu kapal");
    el.hidden = true;
    el.innerHTML = `
        <div class="pm-kata">
            <p class="pm-nama">Nara</p>
            <p class="pm-isi"><span class="sr-only" role="status"></span><span class="pm-ketik" aria-hidden="true"></span></p>
            <a href="peta.html" class="pm-peta">Mau ke ruang lain? Buka peta</a>
            <button type="button" class="pm-tutup" aria-label="Tutup pesan Nara"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2.5"/></svg></button>
        </div>
        <img class="pm-nara" src="${CHIBI}" width="307" height="640" alt="">`;
    document.body.append(el);

    // Tombol pemanggil: di menu atas, atau di sampul halaman masuk/daftar yang tidak punya menu.
    const dok = document.createElement("button");
    dok.type = "button";
    dok.className = "pm-dok";
    dok.setAttribute("aria-controls", "pemanduMini");
    dok.setAttribute("aria-expanded", "false");
    dok.setAttribute("aria-label", "Panggil Nara");
    dok.title = "Panggil Nara";
    dok.innerHTML = `<img src="${CHIBI}" width="307" height="640" alt="">`;
    const nav = document.querySelector(".site-nav");
    if (nav) nav.insertBefore(dok, nav.querySelector(".nav-account"));
    else document.querySelector(".auth-cover")?.append(dok);

    const ketik = el.querySelector(".pm-ketik");
    let tunggu = 0, huruf = 0, sejak = 0;

    function tulis() {
        clearInterval(huruf);
        el.querySelector('[role="status"]').textContent = kata;
        if (diam) { ketik.textContent = kata; return; }
        let i = 0;
        ketik.textContent = "";
        huruf = setInterval(() => {
            i += 1;
            ketik.textContent = kata.slice(0, i);
            if (i >= kata.length) clearInterval(huruf);
        }, 26);
    }
    // Pilih pojok yang paling sedikit menutupi isi halaman: kanan bawah dulu, lalu kanan atas
    // (di bawah menu), lalu kiri bawah; tiap pojok dicoba dengan balon biasa lalu balon sempit.
    // Tombol dan kolom isian dihitung lebih berat dari teks.
    const POSISI = ["kanan-bawah", "kanan-atas", "kiri-bawah"];
    const PENTING = "a[href], button, input, textarea, select, [role='button']";
    function tempatkan() {
        const menu = document.querySelector(".site-nav");
        el.style.setProperty("--pm-atas", `${Math.max(0, menu ? menu.getBoundingClientRect().bottom : 0) + 12}px`);
        const sasaran = [];
        document.querySelectorAll(`main :is(${PENTING}, .msg, h1, h2, h3, p, li, img)`).forEach(e => {
            if (e.closest("[aria-hidden='true'], .pemandu-mini, .pm-dok")) return;
            const r = e.getBoundingClientRect();
            if (r.width && r.height && r.bottom > 0 && r.top < innerHeight) sasaran.push([r, e.matches(PENTING) && !e.matches(".logo") ? 10 : 1]);
        });
        el.classList.add("pm-ukur");
        let terbaik = [POSISI[0], false], skor = Infinity;
        cari: for (const pos of POSISI) for (const sempit of [false, true]) {
            el.dataset.posisi = pos;
            el.classList.toggle("pm-sempit", sempit);
            const kotak = [el.querySelector(".pm-kata"), el.querySelector(".pm-nara")].map(e => e.getBoundingClientRect());
            let s = 0;
            for (const [r, berat] of sasaran) for (const k of kotak) {
                const x = Math.min(r.right, k.right) - Math.max(r.left, k.left);
                const y = Math.min(r.bottom, k.bottom) - Math.max(r.top, k.top);
                if (x > 0 && y > 0) s += x * y * berat;
            }
            if (s < skor) { skor = s; terbaik = [pos, sempit]; }
            if (!s) break cari;
        }
        el.dataset.posisi = terbaik[0];
        el.classList.toggle("pm-sempit", terbaik[1]);
        el.classList.remove("pm-ukur");
    }
    function buka(otomatis) {
        clearTimeout(tunggu);
        el.hidden = false;
        el.classList.remove("pergi");
        tempatkan();
        dok.setAttribute("aria-expanded", "true");
        sejak = scrollY;
        tulis();
        if (otomatis) tunggu = setTimeout(tutup, 4500 + kata.length * 26);
    }
    function tutup() {
        clearTimeout(tunggu);
        clearInterval(huruf);
        if (el.hidden) return;
        dok.setAttribute("aria-expanded", "false");
        if (diam) { el.hidden = true; return; }
        el.classList.add("pergi");
        setTimeout(() => { if (el.classList.contains("pergi")) el.hidden = true; }, 260);
    }

    let dilihat = [];
    try { dilihat = JSON.parse(sessionStorage.getItem("naraSapa") || "[]"); } catch (e) { /* abaikan */ }
    if (!dilihat.includes(page)) {
        try { sessionStorage.setItem("naraSapa", JSON.stringify([...dilihat, page])); } catch (e) { /* abaikan */ }
        const tiba = document.documentElement.classList.contains("tiba");
        setTimeout(() => buka(true), tiba ? 900 : 400);
    }

    dok.addEventListener("click", () => (el.hidden ? buka(false) : tutup()));
    el.querySelector(".pm-tutup").addEventListener("click", () => { tutup(); dok.focus(); });
    // Ketuk balonnya (selain tautan peta) juga menutup, seperti notifikasi biasa.
    el.querySelector(".pm-kata").addEventListener("click", e => { if (!e.target.closest("a, button")) tutup(); });
    el.addEventListener("pointerenter", () => clearTimeout(tunggu));
    el.addEventListener("focusin", () => clearTimeout(tunggu));

    // Begitu pengguna mulai memakai halaman, Nara menyingkir.
    document.addEventListener("pointerdown", e => { if (!el.contains(e.target) && !dok.contains(e.target)) tutup(); });
    document.addEventListener("focusin", e => { if (!el.contains(e.target) && e.target !== dok && e.target.matches("input, textarea, select")) tutup(); });
    addEventListener("scroll", () => { if (!el.hidden && Math.abs(scrollY - sejak) > 80) tutup(); }, { passive: true });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !el.hidden) tutup(); });
})();
