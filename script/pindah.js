// Transisi antarhalaman. Sebelum pindah, tirai kabut menutup layar dan menyebut ruang tujuan;
// di halaman tujuan tirai itu sudah menutup sejak gambar pertama, lalu membuka.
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

    // Datang dari halaman lain lewat transisi: buka tirainya.
    try {
        const info = JSON.parse(sessionStorage.getItem(KEY) || "null");
        sessionStorage.removeItem(KEY);
        if (info && Date.now() - info.t < 5000 && !diam()) {
            root.dataset.tujuan = info.nama;
            root.classList.add("tiba", info.cara === "peta" ? "tiba-peta" : "tiba-geser");
            root.addEventListener("animationend", e => { if (e.pseudoElement === "::before") bersihkan(); });
            setTimeout(bersihkan, 1600);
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
        setTimeout(() => { location.href = url.href; }, cara === "peta" ? 420 : 380);
    }

    window.Pindah = { ke, nama: NAMA };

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
