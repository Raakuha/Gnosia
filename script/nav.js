// Menu yang sama di semua halaman: tombol Masuk untuk tamu, nama akun untuk yang sudah masuk.
(function () {
    const nav = document.querySelector(".site-nav");
    if (!nav) return;

    const loggedIn = Boolean(localStorage.getItem("isLoggedIn"));
    nav.querySelector(".nav-guest").hidden = loggedIn;
    nav.querySelector(".nav-user").hidden = !loggedIn;

    const name = localStorage.getItem("userName") || (localStorage.getItem("userEmail") || "").split("@")[0];
    if (loggedIn && name) nav.querySelector(".nav-greeting").textContent = name;
})();
