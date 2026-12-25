// Peta kapal 3D. Lantai, dinding, dan perabot dibangun dari bidang CSS 3D.
// Memilih ruang membuat kamera menukik ke ruang itu, lalu tirai kabut (script/pindah.js)
// membawa pengguna ke halamannya.
(function () {
    const view = document.getElementById("petaView");
    const dek = document.getElementById("petaDek");
    const daftar = document.getElementById("petaDaftar");
    const kata = document.getElementById("pemanduKata");
    if (!view || !dek) return;

    const W = 1200, H = 760, TINGGI = 34;
    const diam = matchMedia("(prefers-reduced-motion: reduce)");
    const sudahMasuk = Boolean(localStorage.getItem("isLoggedIn"));
    const BUTUH_AKUN = new Set(["Chat.html", "gfit-workout.html", "gfit-meditation.html", "mealplan.html", "profile.html"]);
    const SAPA = "Pilih ruangnya, nanti aku antar ke sana.";
    const C = {
        white: "#e9f4f4", grey: "#9fb4b9", dark: "#34505b", orange: "#f29701", sky: "#7bc8ce",
        leaf: "#6ab960", lilac: "#a29fc2", teal: "#2ea7ab", signal: "#dfe000"
    };

    // Ruang: kotak di denah (px). Perabot: [x, y, lebar, dalam, tinggi, warna, alas].
    const RUANG = {
        medis: {
            nama: "Ruang medis", page: "index.html", x: 520, y: 118, w: 280, h: 212, pintu: "s", kode: "MED-01", warna: C.teal,
            kata: "Ceritain keluhanmu ke aku. Nanti kubantu cek kemungkinan penyakitnya.",
            perabot: [[22, 26, 46, 92, 14, C.white], [28, 30, 34, 18, 6, C.sky, 14], [84, 26, 46, 92, 14, C.white], [90, 30, 34, 18, 6, C.sky, 14],
                [168, 14, 40, 40, 60, C.sky], [220, 14, 40, 40, 60, C.sky], [176, 126, 84, 34, 20, C.white], [200, 130, 34, 6, 22, C.dark, 20],
                [16, 150, 30, 50, 38, C.grey]]
        },
        gudang: {
            nama: "Gudang obat", page: "health-store.html", x: 815, y: 124, w: 160, h: 206, pintu: "s", kode: "OBT-02", warna: C.orange,
            kata: "Obat, vitamin, sama alat kesehatan ada di sini. Lihat-lihat dulu juga boleh.",
            perabot: [[14, 14, 132, 22, 44, C.grey], [20, 17, 26, 16, 12, C.orange, 44], [58, 17, 22, 16, 9, C.white, 44], [96, 17, 30, 16, 14, C.orange, 44],
                [14, 66, 132, 22, 44, C.grey], [24, 69, 30, 16, 10, C.white, 44], [74, 69, 26, 16, 14, C.orange, 44],
                [14, 118, 100, 22, 44, C.grey], [30, 121, 26, 16, 12, C.orange, 44], [118, 158, 32, 30, 22, C.orange]]
        },
        komunikasi: {
            nama: "Ruang komunikasi", page: "Chat.html", x: 305, y: 118, w: 200, h: 212, pintu: "s", kode: "KOM-03", warna: C.sky,
            kata: "Ini contoh ruang chat dokter. Belum ada dokter beneran yang bales, ya.",
            perabot: [[14, 14, 172, 30, 18, C.white], [24, 18, 42, 4, 34, C.sky, 18], [80, 18, 42, 4, 34, C.sky, 18], [136, 18, 42, 4, 34, C.sky, 18],
                [36, 62, 18, 18, 12, C.dark], [92, 62, 18, 18, 12, C.dark], [148, 62, 18, 18, 12, C.dark],
                [70, 118, 60, 60, 12, C.white], [94, 142, 12, 12, 34, C.sky, 12]]
        },
        kabin: {
            nama: "Kabin kru", page: "profile.html", x: 112, y: 128, w: 178, h: 202, pintu: "s", kode: "KRU-04", warna: C.lilac,
            kata: "Ini kamarmu. Atur profil sama akunmu di sini.",
            perabot: [[14, 14, 50, 100, 16, C.lilac], [18, 18, 42, 18, 6, C.white, 16], [76, 14, 50, 100, 16, C.lilac], [80, 18, 42, 18, 6, C.white, 16],
                [142, 14, 24, 84, 50, C.grey], [18, 146, 46, 32, 16, C.white]]
        },
        gfit: {
            nama: "Pusat Gfit", page: "gfit.html", x: 815, y: 430, w: 160, h: 204, pintu: "n", kode: "GFT-05", warna: C.leaf,
            kata: "Semua panduan hidup sehat ngumpul di sini. Mulai dari sini kalau bingung.",
            perabot: [[50, 62, 60, 60, 14, C.white], [74, 86, 12, 12, 42, C.leaf, 14], [16, 170, 128, 18, 10, C.leaf], [16, 132, 6, 30, 40, C.white]]
        },
        latihan: {
            nama: "Ruang latihan", page: "gfit-workout.html", x: 520, y: 430, w: 280, h: 204, pintu: "n", kode: "GFT-06", warna: C.leaf,
            kata: "Olahraga 30 menit di rumah. Nggak perlu alat, cukup niat.",
            perabot: [[24, 40, 60, 112, 3, C.leaf], [100, 40, 60, 112, 3, C.leaf], [188, 160, 78, 22, 24, C.grey],
                [196, 163, 12, 16, 10, C.dark, 24], [218, 163, 12, 16, 10, C.dark, 24], [240, 163, 12, 16, 10, C.dark, 24],
                [200, 36, 28, 84, 12, C.dark], [242, 30, 26, 92, 16, C.white]]
        },
        dapur: {
            nama: "Dapur", page: "mealplan.html", x: 305, y: 430, w: 200, h: 204, pintu: "n", kode: "GFT-07", warna: C.leaf,
            kata: "Yuk atur isi piringmu biar seimbang.",
            perabot: [[12, 162, 176, 30, 20, C.white], [30, 166, 40, 22, 3, C.dark, 20], [120, 168, 30, 16, 6, C.sky, 20],
                [12, 102, 30, 40, 54, C.grey], [78, 64, 72, 46, 16, C.orange],
                [72, 46, 14, 14, 10, C.dark], [126, 46, 14, 14, 10, C.dark], [72, 114, 14, 14, 10, C.dark], [126, 114, 14, 14, 10, C.dark]]
        },
        tenang: {
            nama: "Ruang tenang", page: "gfit-meditation.html", x: 112, y: 430, w: 178, h: 200, pintu: "n", kode: "GFT-08", warna: C.leaf,
            kata: "Tarik napas dulu. Meditasi 10 menit, cocok buat pemula.",
            perabot: [[22, 44, 40, 60, 3, C.lilac], [116, 44, 40, 60, 3, C.lilac], [22, 124, 40, 60, 3, C.lilac], [116, 124, 40, 60, 3, C.lilac],
                [79, 104, 20, 20, 14, C.white], [75, 100, 28, 28, 22, C.leaf, 14]]
        }
    };
    const HIASAN = [
        [1040, 334, 24, 92, 18, C.white], [1060, 340, 4, 80, 28, C.sky, 18], [1004, 368, 22, 22, 14, C.dark],
        [62, 284, 34, 52, 40, C.grey], [62, 424, 34, 52, 40, C.grey], [66, 300, 26, 20, 4, C.orange, 40], [66, 440, 26, 20, 4, C.orange, 40]
    ];
    const LAMBUNG = [[150, 80], [960, 80], [1150, 300], [1150, 460], [960, 680], [150, 680], [50, 580], [50, 180]];

    // ── Kamera ──
    const rest = { rx: 54, rz: -32, s: 1, cx: W / 2, cy: H / 2 + 10 };
    let kini = { ...rest };
    const kamera = c => `rotateX(${c.rx}deg) rotateZ(${c.rz}deg) scale3d(${c.s}, ${c.s}, ${c.s}) translate3d(${-c.cx}px, ${-c.cy}px, 0)`;
    const pasang = c => { kini = c; dek.style.transform = kamera(c); };

    // ── Bidang dan warna ──
    function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    function terang(hex, k) { return `rgb(${rgb(hex).map(v => Math.round(Math.min(255, v * k))).join(",")})`; }
    // Cahaya datang dari kiri bawah layar; sisi yang menghadap ke sana paling terang.
    function teduh(sudut) { return 0.62 + 0.3 * Math.cos((sudut + rest.rz - 120) * Math.PI / 180); }

    function bidang(kelas, css) {
        const el = document.createElement("i");
        el.className = `f ${kelas}`;
        Object.assign(el.style, css);
        return el;
    }
    // Dinding tegak dari (x1,y1) ke (x2,y2) setinggi t, mulai dari ketinggian z.
    function dinding(x1, y1, x2, y2, t, z, kelas, warna) {
        const len = Math.hypot(x2 - x1, y2 - y1), sudut = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
        const el = bidang(kelas, {
            width: `${len}px`, height: `${t}px`,
            transform: `translate3d(${x1}px, ${y1}px, ${z}px) rotateZ(${sudut}deg) rotateX(90deg)`
        });
        if (warna) el.style.background = terang(warna, teduh(sudut - 90));
        return el;
    }
    function balok([x, y, w, d, t, warna, alas = 0], ox, oy) {
        const g = document.createElement("b");
        g.className = "balok";
        x += ox; y += oy;
        const titik = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
        titik.forEach((p, i) => { const q = titik[(i + 1) % 4]; g.append(dinding(p[0], p[1], q[0], q[1], t, alas, "sisi", warna)); });
        g.append(bidang("atas", { width: `${w}px`, height: `${d}px`, background: warna, transform: `translate3d(${x}px, ${y}px, ${alas + t}px)` }));
        return g;
    }

    // ── Lantai (SVG) ──
    function lantai() {
        const pts = LAMBUNG.map(p => p.join(",")).join(" ");
        const ruang = Object.entries(RUANG).map(([id, r]) => `
            <rect class="lantai-ruang" data-ruang="${id}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" style="--mark:${r.warna}"/>
            <text class="kode" x="${r.x + 10}" y="${r.pintu === "s" ? r.y + r.h - 10 : r.y + 22}">${r.kode}</text>`).join("");
        return `<svg class="lantai" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
            <defs><pattern id="kisi" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#fff" stroke-opacity=".16"/></pattern>
            <clipPath id="badan"><polygon points="${pts}"/></clipPath></defs>
            <polygon points="${pts}" fill="#2eb7bd"/>
            <rect width="${W}" height="${H}" fill="url(#kisi)" clip-path="url(#badan)"/>
            <rect x="58" y="345" width="1086" height="70" fill="#c6e9e7"/>
            <path d="M80 380H1120" stroke="#dfe000" stroke-width="3" stroke-dasharray="18 14"/>
            <path d="M58 345H1144M58 415H1144" stroke="#fff" stroke-width="2"/>
            ${[200, 420, 680, 900].map(x => `<path d="M${x} 368l14 12-14 12" fill="none" stroke="#2ea7ab" stroke-width="4"/>`).join("")}
            <text class="zona" x="118" y="666">SAYAP GFIT</text>
            <text class="zona" x="1000" y="500">ANJUNGAN</text>
            <text class="zona" x="58" y="274">MESIN</text>
            ${ruang}
            <polygon points="${pts}" fill="none" stroke="#fff" stroke-width="3"/>
        </svg>`;
    }

    // ── Bangun dek ──
    function bangun() {
        dek.innerHTML = `<div class="dek-pendar"></div>${lantai()}`;
        // sisi tebal pelat dan pagar lambung
        LAMBUNG.forEach((p, i) => {
            const q = LAMBUNG[(i + 1) % LAMBUNG.length];
            dek.append(dinding(p[0], p[1], q[0], q[1], 30, -30, "pelat", "#1a7f88"));
            dek.append(dinding(p[0], p[1], q[0], q[1], 14, 0, "pagar"));
        });
        HIASAN.forEach(b => dek.append(balok(b, 0, 0)));

        Object.entries(RUANG).forEach(([id, r]) => {
            const g = document.createElement("div");
            g.className = "ruang";
            g.dataset.ruang = id;
            g.style.setProperty("--mark", r.warna);
            const { x, y, w, h } = r, pintu = 46;
            const sisi = [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]];
            sisi.forEach(([x1, y1, x2, y2], i) => {
                const hadapLorong = (r.pintu === "n" && i === 0) || (r.pintu === "s" && i === 2);
                if (!hadapLorong) { g.append(dinding(x1, y1, x2, y2, TINGGI, 0, "tembok")); return; }
                const mx = (x1 + x2) / 2, arah = Math.sign(x2 - x1);
                g.append(dinding(x1, y1, mx - arah * pintu / 2, y1, TINGGI, 0, "tembok"));
                g.append(dinding(mx + arah * pintu / 2, y1, x2, y2, TINGGI, 0, "tembok"));
            });
            r.perabot.forEach(b => g.append(balok(b, x, y)));

            const label = document.createElement("span");
            label.className = "dek-label";
            label.dataset.ruang = id;
            const kunci = BUTUH_AKUN.has(r.page) && !sudahMasuk;
            // Satu baris saja (gembok kecil, bukan tulisan kedua) supaya label tetangga tidak
            // bertumpuk. Kalau masih bertumpuk, rapikanLabel() menaikkan salah satunya.
            label.innerHTML = `<span>${kunci ? `<svg class="gembok" viewBox="0 0 10 12" aria-hidden="true"><path d="M2.5 5V3.5a2.5 2.5 0 0 1 5 0V5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="0.5" y="5" width="9" height="6.5" fill="currentColor"/></svg>` : ""}${r.nama}${kunci ? '<span class="sr-only">, perlu akun</span>' : ""}</span>`;
            label.style.setProperty("--x", `${x + w / 2}px`);
            label.style.setProperty("--y", `${y + h / 2}px`);
            g.append(label);
            dek.append(g);
        });

        const kamu = document.createElement("span");
        kamu.className = "dek-kamu";
        kamu.innerHTML = "<span>Kamu</span>";
        dek.append(kamu);
    }

    // ── Langit: bintang jauh yang kecil dan redup, beberapa berkelip ──
    const langit = document.getElementById("petaLangit");
    function bintang() {
        if (!langit) return;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        const w = langit.clientWidth, h = langit.clientHeight;
        langit.width = Math.round(w * dpr); langit.height = Math.round(h * dpr);
        const g = langit.getContext("2d");
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const bg = g.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, Math.max(w, h) * 0.75);
        bg.addColorStop(0, "#0b1220"); bg.addColorStop(0.55, "#060a13"); bg.addColorStop(1, "#020308");
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        let seed = 7;
        const acak = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const warna = ["255,255,255", "214,228,255", "255,236,214", "200,240,240"];
        const n = Math.round(w * h / 1700);
        for (let i = 0; i < n; i++) {
            const x = acak() * w, y = acak() * h, k = acak();
            const r = k < 0.72 ? 0.3 + acak() * 0.35 : k < 0.96 ? 0.6 + acak() * 0.4 : 1 + acak() * 0.5;
            const a = k < 0.72 ? 0.25 + acak() * 0.4 : 0.55 + acak() * 0.4;
            const c = warna[Math.floor(acak() * warna.length)];
            if (r > 1) {
                const glow = g.createRadialGradient(x, y, 0, x, y, r * 4);
                glow.addColorStop(0, `rgba(${c},${a * 0.5})`); glow.addColorStop(1, `rgba(${c},0)`);
                g.fillStyle = glow; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
            }
            g.fillStyle = `rgba(${c},${a})`;
            g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
        view.querySelectorAll(".peta-kelip").forEach(el => el.remove());
        if (diam.matches) return;
        for (let i = 0; i < 14; i++) {
            const el = document.createElement("i");
            el.className = "peta-kelip";
            el.style.left = `${(acak() * 100).toFixed(2)}%`;
            el.style.top = `${(acak() * 100).toFixed(2)}%`;
            el.style.animationDelay = `${(-acak() * 3.2).toFixed(2)}s`;
            el.style.animationDuration = `${(2.4 + acak() * 2.4).toFixed(2)}s`;
            view.insertBefore(el, langit.nextSibling);
        }
    }

    // ── Ukuran pas layar ──
    // Label yang bertumpuk di layar dinaikkan (dengan garis penunjuk ke ruangnya) sampai lepas.
    // Penanda "Kamu" tidak ikut digeser. Diukur saat kamera di posisi diam.
    function rapikanLabel() {
        const label = [...dek.querySelectorAll(".dek-label")];
        const kamu = dek.querySelector(".dek-kamu span");
        label.forEach(l => l.style.setProperty("--naik", "0px"));
        for (let putaran = 0; putaran < 10; putaran++) {
            const kotak = label.map(l => l.firstElementChild.getBoundingClientRect());
            const lain = [...kotak.map((k, j) => [j, k]), [-1, kamu.getBoundingClientRect()]];
            let ada = false;
            kotak.forEach((a, i) => {
                const kena = lain.find(([j, b]) => {
                    if (j === i) return false;
                    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                    const diAtas = j === -1 || a.top < b.top || (a.top === b.top && i < j);
                    return x > 2 && y > -3 && diAtas;
                });
                if (!kena) return;
                const naik = parseFloat(label[i].style.getPropertyValue("--naik")) + a.bottom - kena[1].top + 5;
                label[i].style.setProperty("--naik", `${Math.min(naik, 140).toFixed(1)}px`);
                ada = true;
            });
            if (!ada) break;
        }
    }

    function ukur() {
        // Bagian atas peta dipakai papan logo dan akun (--atas di gnosia.css); kapal ditaruh di bawahnya.
        const atas = parseFloat(getComputedStyle(view).getPropertyValue("--atas")) || 0;
        const vw = view.clientWidth, vh = view.clientHeight - atas;
        const potret = vw / vh < 0.95;
        rest.rz = potret ? -82 : -32;
        rest.rx = potret ? 46 : 54;
        dek.getAnimations().forEach(a => a.cancel());
        dek.querySelectorAll(".ruang").forEach(g => g.getAnimations().forEach(a => a.finish()));
        pasang({ ...rest, s: 1 });
        const b = dek.getBoundingClientRect();
        rest.s = Math.min(vw * (potret ? 1.02 : 0.98) / b.width, vh * (potret ? 0.9 : 0.94) / b.height);
        dek.style.setProperty("--inv", (1 / rest.s).toFixed(4));
        // Kapal yang digambar kecil (jendela sempit) memakai label yang lebih ringkas.
        dek.classList.toggle("label-kecil", rest.s < 0.75);
        dek.style.setProperty("--rx", `${rest.rx}deg`);
        dek.style.setProperty("--rz", `${rest.rz}deg`);
        pasang({ ...rest });
        rapikanLabel();
    }

    // ── Sorot ruang ──
    let aktif = null, sibuk = false;
    function sorot(id) {
        if (sibuk || id === aktif) return;
        aktif = id;
        dek.querySelectorAll(".ruang, .lantai-ruang").forEach(el => el.classList.toggle("aktif", el.dataset.ruang === id));
        daftar.querySelectorAll("a").forEach(a => a.classList.toggle("aktif", a.dataset.ruang === id));
        const r = RUANG[id];
        kata.textContent = !r ? SAPA : (BUTUH_AKUN.has(r.page) && !sudahMasuk ? `${r.kata} Tapi masuk dulu, ya.` : r.kata);
    }

    function pilih(id) {
        const r = RUANG[id];
        if (!r || sibuk) return;
        sorot(id);
        sibuk = true;
        const kunci = BUTUH_AKUN.has(r.page) && !sudahMasuk;
        if (kunci) localStorage.setItem("redirectAfterLogin", r.page);
        const url = kunci ? "loqin.html" : r.page;
        const nama = kunci ? "Pintu masuk" : r.nama;
        kata.textContent = kunci ? "Ruang ini khusus kru. Masuk dulu, ya, nanti kuantar." : `Oke, ke ${r.nama}. Ikut aku!`;
        const pergi = () => (window.Pindah ? Pindah.ke(url, { nama, cara: "peta" }) : location.assign(url));
        if (diam.matches) { pergi(); return; }

        dek.classList.add("memilih");
        const akhir = { rx: 34, rz: kini.rz + 12, s: rest.s * 3.4, cx: r.x + r.w / 2, cy: r.y + r.h / 2 };
        dek.animate([{ transform: kamera(kini) }, { transform: kamera(akhir) }],
            { duration: 1150, easing: "cubic-bezier(0.55, 0, 0.25, 1)", fill: "forwards" });
        setTimeout(pergi, 720);
    }

    // ── Gerak kecil mengikuti kursor ──
    let tuju = { x: 0, y: 0 }, geser = { x: 0, y: 0 }, jalan = false;
    function ikut() {
        geser.x += (tuju.x - geser.x) * 0.08;
        geser.y += (tuju.y - geser.y) * 0.08;
        view.style.setProperty("--px", geser.x.toFixed(4));
        view.style.setProperty("--py", geser.y.toFixed(4));
        if (!sibuk && !dek.getAnimations().length) pasang({ ...rest, rz: rest.rz + geser.x * 4, rx: rest.rx - geser.y * 3 });
        jalan = Math.abs(tuju.x - geser.x) + Math.abs(tuju.y - geser.y) > 0.002;
        if (jalan) requestAnimationFrame(ikut);
    }
    view.addEventListener("pointermove", e => {
        if (diam.matches || e.pointerType !== "mouse") return;
        const b = view.getBoundingClientRect();
        tuju = { x: (e.clientX - b.left) / b.width - 0.5, y: (e.clientY - b.top) / b.height - 0.5 };
        if (!jalan) { jalan = true; requestAnimationFrame(ikut); }
    });

    // ── Masuk ke peta ──
    function buka() {
        if (diam.matches) return;
        const tunda = document.documentElement.classList.contains("tiba") ? 260 : 0;
        dek.animate([{ transform: kamera({ ...rest, rx: 14, rz: rest.rz - 26, s: rest.s * 0.8 }) }, { transform: kamera(rest) }],
            { duration: 1400, delay: tunda, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" });
        dek.querySelectorAll(".ruang").forEach((g, i) => {
            g.animate([{ transform: "translateZ(120px)" }, { transform: "none" }],
                { duration: 760, delay: tunda + 380 + i * 70, easing: "cubic-bezier(0.34, 1.36, 0.64, 1)", fill: "backwards" });
        });
    }

    // ── Sambungkan ──
    bangun();
    ukur();
    bintang();
    buka();
    let ubah = 0;
    addEventListener("resize", () => {
        if (!sibuk) ukur();
        clearTimeout(ubah);
        ubah = setTimeout(bintang, 150);
    });

    daftar.querySelectorAll("a").forEach(a => {
        const r = RUANG[a.dataset.ruang];
        a.style.setProperty("--mark", r.warna);
        a.querySelector(".kunci").hidden = !(BUTUH_AKUN.has(r.page) && !sudahMasuk);
        a.addEventListener("pointerenter", () => sorot(a.dataset.ruang));
        a.addEventListener("focus", () => sorot(a.dataset.ruang));
        a.addEventListener("click", e => { e.preventDefault(); pilih(a.dataset.ruang); });
    });
    daftar.addEventListener("pointerleave", () => sorot(null));
    dek.addEventListener("pointerover", e => { const g = e.target.closest("[data-ruang]"); sorot(g ? g.dataset.ruang : null); });
    dek.addEventListener("pointerleave", () => sorot(null));
    dek.addEventListener("click", e => { const g = e.target.closest("[data-ruang]"); if (g) pilih(g.dataset.ruang); });

    // Kembali dengan tombol Back: kamera kembali ke posisi awal.
    addEventListener("pageshow", e => {
        if (!e.persisted) return;
        sibuk = false;
        dek.classList.remove("memilih");
        sorot(null);
        ukur();
    });
})();
