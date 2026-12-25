// Transisi antarhalaman. Sebelum pindah, tirai kabut menutup layar dan menyebut ruang tujuan;
// di halaman tujuan tirai itu sudah menutup sejak gambar pertama, lalu membuka.
// Sambungan di antara dua halaman dihaluskan lewat View Transitions (lihat Assets/gnosia.css).
// Dipasang di <head> supaya tirainya ada sebelum isi halaman tergambar.
(function () {
    const root = document.documentElement;
    const KEY = "pindah";
    const NAMA = {
        "": "Ruang medis",
        "index.html": "Ruang medis",
        "peta.html": "Peta kapal",
        "gfit.html": "Pusat Gfit",
        "gfit-workout.html": "Ruang latihan",
        "gfit-meditation.html": "Ruang tenang",
        "mealplan.html": "Dapur",
        "health-store.html": "Gudang obat",
        "Chat.html": "Ruang komunikasi",
        "profile.html": "Kabin kru",
        "loqin.html": "Pintu masuk",
        "register.html": "Daftar jadi kru",
        "forgot-password.html": "Atur ulang sandi"
    };
    const KELAS = ["pergi", "pergi-geser", "pergi-peta", "tiba", "tiba-geser", "tiba-peta"];
    const diam = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    const halaman = url => decodeURIComponent(url.pathname.split("/").pop());
    const bersihkan = () => root.classList.remove(...KELAS);
    const bersihkanTiba = () => root.classList.remove("tiba", "tiba-geser", "tiba-peta");

    // Datang dari halaman lain lewat transisi: buka tirainya. Kelasnya baru dilepas setelah
    // tirai DAN isi halaman selesai bergerak; kalau dilepas di tengah, isi halaman meloncat.
    try {
        const info = JSON.parse(sessionStorage.getItem(KEY) || "null");
        sessionStorage.removeItem(KEY);
        if (info && Date.now() - info.t < 5000 && !diam()) {
            root.dataset.tujuan = info.nama;
            root.classList.add("tiba", info.cara === "peta" ? "tiba-peta" : "tiba-geser");
            // Penting: pendengar ini dilepas setelah selesai, dan hanya kelas "tiba" yang dilepas.
            // Dulu pendengarnya tertinggal, jadi saat tirai "pergi" berikutnya selesai menutup,
            // tirainya ikut dihapus dan halaman lama muncul lagi sekejap sebelum pindah (kedipan).
            const sisa = new Set(["tirai", "isi"]);
            let cadangan = 0;
            const selesai = () => {
                root.removeEventListener("animationend", dengar);
                clearTimeout(cadangan);
                bersihkanTiba();
            };
            const dengar = e => {
                if (e.target === root && e.pseudoElement === "::before" && /^(tirai-buka|kabut-keluar)$/.test(e.animationName)) sisa.delete("tirai");
                else if (e.target.tagName === "MAIN" && /^isi-/.test(e.animationName)) sisa.delete("isi");
                if (!sisa.size) selesai();
            };
            root.addEventListener("animationend", dengar);
            // Cadangan kalau animationend tidak datang (tab di latar, atau halaman tanpa <main>).
            cadangan = setTimeout(selesai, 2400);
        }
    } catch (e) { /* sessionStorage bisa ditolak di mode privat */ }

    function ke(href, pilihan = {}) {
        const url = new URL(href, location.href);
        if (diam()) { location.href = url.href; return; }
        const cara = pilihan.cara === "peta" ? "peta" : "geser";
        const nama = pilihan.nama || NAMA[halaman(url)] || "";
        try { sessionStorage.setItem(KEY, JSON.stringify({ nama, cara, t: Date.now() })); } catch (e) { /* tetap pindah */ }
        root.classList.remove(...KELAS);
        root.dataset.tujuan = nama;
        root.classList.add("pergi", `pergi-${cara}`);
        // Pindah tepat setelah tirai menutup penuh, supaya tidak ada celah halaman lama yang
        // sempat terlihat lalu hilang. Timer hanya cadangan.
        let jalan = false;
        const pindah = () => { if (!jalan) { jalan = true; location.href = url.href; } };
        const tutup = e => {
            if (e.target === root && e.pseudoElement === "::before" && /^(tirai-tutup|kabut-masuk)$/.test(e.animationName)) {
                root.removeEventListener("animationend", tutup);
                requestAnimationFrame(pindah);
            }
        };
        root.addEventListener("animationend", tutup);
        setTimeout(pindah, (cara === "peta" ? 420 : 380) + 200);
    }

    window.Pindah = { ke, nama: NAMA };

    // Gambar Nara di tirai disiapkan di awal, supaya tidak telat muncul saat tirai menutup.
    // (Beranda tidak memakai Nara chibi, jadi tidak di-preload di <head>-nya.)
    const CHIBI = "Assets/gnosia/nara-chibi.webp?v=1";
    const siapkan = () => { const img = new Image(); img.src = CHIBI; img.decode().catch(() => {}); };
    if (root.classList.contains("tiba")) siapkan();
    else if ("requestIdleCallback" in window) requestIdleCallback(siapkan, { timeout: 1500 });
    else setTimeout(siapkan, 600);

    // View Transitions bisa dibatalkan browser (misalnya tab sedang tersembunyi). Itu tidak
    // apa-apa, halamannya tetap terbuka; janjinya ditangkap supaya tidak jadi error di konsol.
    const tangkap = e => {
        const vt = e.viewTransition;
        if (vt) [vt.ready, vt.finished, vt.updateCallbackDone].forEach(janji => janji && janji.catch(() => {}));
    };
    addEventListener("pagereveal", tangkap);
    addEventListener("pageswap", tangkap);

    // Tautan biasa di halaman ini ikut memakai transisi. Tautan yang sudah dicegat
    // skrip lain (misalnya dialog "Masuk dulu") dibiarkan.
    document.addEventListener("click", e => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target.closest("a[href]");
        if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin || !/(\.html|\/)$/.test(url.pathname)) return;
        if (url.pathname === location.pathname && url.search === location.search) return;
        e.preventDefault();
        ke(url.href);
    });

    // Kembali lewat tombol Back: halaman lama bisa dipulihkan lengkap dengan tirainya.
    window.addEventListener("pageshow", e => { if (e.persisted) bersihkan(); });
})();
