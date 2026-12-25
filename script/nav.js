// Menu atas yang sama di semua halaman: status login, sapaan, dan menu HP.
(function () {
    const nav = document.querySelector(".site-nav");
    if (!nav) return;

    const toggle = nav.querySelector(".nav-toggle");
    const loggedIn = Boolean(localStorage.getItem("isLoggedIn"));

    nav.querySelector(".nav-guest").hidden = loggedIn;
    nav.querySelector(".nav-user").hidden = !loggedIn;

    const name = localStorage.getItem("userName") || (localStorage.getItem("userEmail") || "").split("@")[0];
    if (loggedIn && name) nav.querySelector(".nav-greeting").textContent = "Hello, " + name;

    function setOpen(open) {
        nav.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    document.addEventListener("click", (e) => { if (!nav.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && nav.classList.contains("is-open")) {
            setOpen(false);
            toggle.focus();
        }
    });

    nav.querySelector(".nav-logout").addEventListener("click", () => {
        // Cerita keluhan bersifat pribadi, jadi ikut dihapus saat keluar.
        sessionStorage.removeItem("symptomDraft");
        handleLogout();
    });
})();
