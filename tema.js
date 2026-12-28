// ============================================================
// TEMA GELAP - Digimalz.id
// Taruh di bagian paling bawah index.html (boleh di mana saja di antara script lain)
// ============================================================
(function () {
  "use strict";

  // ====== STATUS BUKA / TUTUP (otomatis, jam WIB) ======
  const STATUS_TOKO = true;  // false = pil Buka/Tutup tidak ditampilkan
  const BUKA_JAM = 7;        // buka jam 07.00 WIB
  const TUTUP_JAM = 23;      // tutup jam 24.00 (tengah malam) WIB
  const PESAN_TUTUP = "Slow respon, diluar jam operasional kami"; // strip di bawah navbar saat tutup
  const FILE_STATUS = "/status.json";  // tutup mendadak: cukup edit file ini ("" = fitur mati)
  const PESAN_SEMENTARA = ""; // dipakai kalau "pesan" di file kosong. Isi "" = tanpa strip
  // =======================================================

  const KEY = "dgm_tema";
  const root = document.documentElement;
  let tombol = null;
  let statusEl = null;
  let barEl = null;
  let navbarEl = null;
  let darurat = null;   // diisi dari status.json saat tutup mendadak aktif

  const IKON =
    // bulan (tampil saat tema terang)
    '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
    // matahari (tampil saat tema gelap)
    '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>' +
      '<line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>' +
      '<line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>' +
      '<line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';

  // Jam sekarang di WIB, apa pun zona waktu HP pengunjung
  function jamWib() {
    try {
      const bagian = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "numeric", hourCycle: "h23" })
        .formatToParts(new Date());
      return Number(bagian.find(function (x) { return x.type === "hour"; }).value);
    } catch (e) {
      return (new Date().getUTCHours() + 7) % 24;
    }
  }

  // tutup mendadak aktif? (berhenti sendiri kalau lewat waktu "sampai")
  function daruratAktif() {
    return !!(darurat && (!darurat.sampai || Date.now() < darurat.sampai));
  }

  function sedangBuka() {
    if (daruratAktif()) return false;   // tutup mendadak menang atas jadwal
    const h = jamWib();
    const tutup = TUTUP_JAM % 24;
    return BUKA_JAM < tutup ? (h >= BUKA_JAM && h < tutup) : (h >= BUKA_JAM || h < tutup);
  }

  // Strip menempel tepat di bawah navbar, jadi posisinya mengikuti tinggi navbar
  function selarasBar() {
    if (barEl && navbarEl) barEl.style.top = navbarEl.offsetHeight + "px";
  }

  function perbaruiStatus() {
    if (!statusEl) return;
    const buka = sedangBuka();
    statusEl.textContent = buka ? "Buka" : "Tutup";
    statusEl.className = "status-toko " + (buka ? "buka" : "tutup");
    if (barEl) {
      const teks = daruratAktif() ? darurat.pesan : PESAN_TUTUP;
      barEl.textContent = teks;
      // teks kosong ("") = strip tidak ditampilkan, pil Tutup tetap ada
      barEl.className = "bar-tutup" + (!buka && teks ? " show" : "");
      selarasBar();
    }
  }

  // Baca status.json lalu perbarui tampilan. Gagal baca = pakai jadwal biasa.
  function cekDarurat() {
    if (!FILE_STATUS || typeof fetch !== "function") {
      perbaruiStatus();
      return Promise.resolve();
    }
    return fetch(FILE_STATUS + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.tutup === true) {
          const sampai = d.sampai ? new Date(d.sampai).getTime() : 0;
          darurat = {
            pesan: (d.pesan && String(d.pesan).trim()) || PESAN_SEMENTARA,
            sampai: isNaN(sampai) ? 0 : sampai
          };
        } else {
          darurat = null;
        }
      })
      .catch(function () { /* offline: pertahankan keadaan terakhir */ })
      .then(perbaruiStatus);
  }

  function pilihanTersimpan() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function terapkan(gelap) {
    if (gelap) root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");

    // warna bilah alamat browser di HP
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = gelap ? "#121923" : "#FFFFFF";

    if (tombol) {
      tombol.setAttribute("aria-pressed", gelap ? "true" : "false");
      tombol.setAttribute("aria-label", gelap ? "Ganti ke tema terang" : "Ganti ke tema gelap");
    }
  }

  function pasangTombol() {
    const menuBtn = document.getElementById("menuBtn");
    if (!menuBtn || !menuBtn.parentNode) return;

    // bungkus tombol bulan + hamburger supaya selalu berdampingan di kanan
    const bungkus = document.createElement("div");
    bungkus.className = "nav-actions";

    tombol = document.createElement("button");
    tombol.type = "button";
    tombol.className = "theme-btn";
    tombol.innerHTML = IKON;

    const navbar = menuBtn.parentNode;
    navbar.insertBefore(bungkus, menuBtn);

    if (STATUS_TOKO) {
      // strip kecil di bawah navbar, hanya tampil saat tutup
      barEl = document.createElement("div");
      barEl.textContent = PESAN_TUTUP;
      navbar.insertAdjacentElement("afterend", barEl);
      navbarEl = navbar;
      selarasBar();
      window.addEventListener("resize", selarasBar);
      window.addEventListener("load", selarasBar);

      statusEl = document.createElement("button");
      statusEl.type = "button";
      statusEl.addEventListener("click", function () {
        if (typeof showToast === "function") {
          const f = function (n) { return ("0" + (n % 24)).slice(-2) + ".00"; };
          showToast("Buka " + f(BUKA_JAM) + " - " + f(TUTUP_JAM) + " WIB");
        }
      });
      bungkus.appendChild(statusEl);
      perbaruiStatus();   // tampil dulu sesuai jadwal
      cekDarurat();       // lalu cek status.json
      setInterval(cekDarurat, 30000);
      document.addEventListener("visibilitychange", cekDarurat);
    }

    bungkus.appendChild(tombol);
    bungkus.appendChild(menuBtn);

    terapkan(root.getAttribute("data-theme") === "dark");

    tombol.addEventListener("click", function () {
      const gelap = root.getAttribute("data-theme") !== "dark";
      terapkan(gelap);
      try { localStorage.setItem(KEY, gelap ? "dark" : "light"); } catch (e) {}
    });
  }

  // tema yang tersimpan langsung dipakai
  terapkan(pilihanTersimpan() === "dark");

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pasangTombol);
  else pasangTombol();
})();
