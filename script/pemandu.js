// Nara versi chibi: menyapa di pojok tiap halaman, lalu mengecil jadi tombol kecil.
// Sapaan penuh hanya sekali per halaman dalam satu sesi; setelah itu cukup tombolnya.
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
    const el = document.createElement("aside");
    el.className = "pemandu-mini";
    el.setAttribute("aria-label", "Nara, pemandu kapal");
    el.innerHTML = `
        <div class="pm-kata" id="pmKata">
            <p class="pm-nama">Nara</p>
            <p class="pm-isi"><span class="sr-only" role="status"></span><span class="pm-ketik" aria-hidden="true"></span></p>
            <a href="peta.html" class="pm-peta">Mau ke ruang lain? Buka peta</a>
            <button type="button" class="pm-tutup" aria-label="Tutup pesan Nara"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2.5"/></svg></button>
        </div>
        <button type="button" class="pm-nara" aria-controls="pmKata" aria-label="Nara, pemandu kapal">
            <img class="pm-penuh" src="Assets/gnosia/nara-chibi.webp?v=1" width="307" height="640" alt="">
        </button>`;
    document.body.append(el);

    const tombol = el.querySelector(".pm-nara");
    const ketik = el.querySelector(".pm-ketik");
    let tunggu = 0, huruf = 0;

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
    function atur(buka) {
        clearTimeout(tunggu);
        el.classList.toggle("buka", buka);
        tombol.setAttribute("aria-expanded", String(buka));
        if (buka) tulis();
    }

    let dilihat = [];
    try { dilihat = JSON.parse(sessionStorage.getItem("naraSapa") || "[]"); } catch (e) { /* abaikan */ }
    const sapa = !dilihat.includes(page);
    atur(false);
    if (sapa) {
        try { sessionStorage.setItem("naraSapa", JSON.stringify([...dilihat, page])); } catch (e) { /* abaikan */ }
        const tiba = document.documentElement.classList.contains("tiba");
        setTimeout(() => {
            atur(true);
            tunggu = setTimeout(() => atur(false), 7000 + kata.length * 26);
        }, tiba ? 900 : 400);
    }

    tombol.addEventListener("click", () => atur(!el.classList.contains("buka")));
    el.querySelector(".pm-tutup").addEventListener("click", () => { atur(false); tombol.focus(); });
    el.addEventListener("focusin", () => clearTimeout(tunggu));
    el.addEventListener("pointerenter", () => clearTimeout(tunggu));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && el.classList.contains("buka")) atur(false); });
})();
