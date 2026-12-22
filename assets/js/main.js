/* MIROS — shared header, footer, navigation and form handling. */

const CONFIG = {
  // Where the forms (contacto, reporta, mochilas) are sent.
  // Leave empty to fall back to opening the visitor's email app addressed to `email`.
  // Set it to a form backend URL (Formspree, Google Apps Script, etc.) that accepts multipart POSTs.
  formEndpoint: "",
  email: "contacto@miroslavaterrazas.com",
  instagram: "https://www.instagram.com/miroslava.terrazas/",
  facebook: "https://www.facebook.com/miroslava.terrazasr",
};

const NAV = [
  { href: "index.html", label: "Inicio" },
  { href: "historia.html", label: "Mi Historia" },
  { href: "impacto.html", label: "Impacto Real" },
  { href: "encuesta.html", label: "¿Qué te mueve?", highlight: true },
  { href: "reporta.html", label: "Reporta un Bache" },
  { href: "mochilas.html", label: "Mochilas" },
  { href: "sumate.html", label: "Súmate" },
];

const ICONS = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>',
};

function currentPage() {
  const file = location.pathname.split("/").pop();
  return file === "" ? "index.html" : file;
}

function renderHeader() {
  const host = document.querySelector("[data-header]");
  if (!host) return;
  const page = currentPage();
  host.outerHTML = `
  <a class="skip-link" href="#main">Saltar al contenido</a>
  <header class="site-header">
    <nav class="container nav" aria-label="Principal">
      <a class="brand" href="index.html">
        <img src="assets/img/logo.jpeg" alt="MIROS" width="51" height="34">
        <span>Miroslava Terrazas</span>
      </a>
      <button class="nav-toggle" aria-expanded="false" aria-controls="nav-links" aria-label="Abrir menú">${ICONS.menu}</button>
      <ul class="nav-links" id="nav-links">
        ${NAV.map((n) => `<li><a href="${n.href}" class="${n.highlight ? "highlight" : ""}"${n.href === page ? ' aria-current="page"' : ""}>${n.label}</a></li>`).join("")}
      </ul>
    </nav>
  </header>`;

  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

function socialLinks() {
  return `<div class="socials">
    <a class="ig" href="${CONFIG.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${ICONS.instagram}</a>
    <a class="fb" href="${CONFIG.facebook}" target="_blank" rel="noopener" aria-label="Facebook">${ICONS.facebook}</a>
  </div>`;
}

function renderFooter() {
  const host = document.querySelector("[data-footer]");
  if (!host) return;
  host.outerHTML = `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <h4>Miroslava Terrazas</h4>
          <p>Empresaria, Activista y Mamá. Construyendo un Tijuana mejor para todos.</p>
          ${socialLinks()}
        </div>
        <div>
          <h4>Navegación</h4>
          <ul>${NAV.map((n) => `<li><a href="${n.href}">${n.label}</a></li>`).join("")}</ul>
        </div>
        <div>
          <h4>Conecta</h4>
          <p>Únete al movimiento por un Tijuana más justo, próspero y sustentable.</p>
          <a class="btn btn-primary" href="sumate.html">Contáctame</a>
        </div>
      </div>
      <div class="footer-bottom">Hecho con <span class="heart" aria-label="amor">♥</span> para Tijuana © ${new Date().getFullYear()}</div>
    </div>
  </footer>`;
}

function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach((el) => io.observe(el));
}

/* ---------- Forms ----------
   <form data-form="contacto" data-success="#id-of-success-panel"> */
function initForms() {
  document.querySelectorAll("form[data-form]").forEach((form) => {
    const error = form.querySelector(".form-error");
    const submit = form.querySelector('[type="submit"]');

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (error) error.classList.remove("show", "info");

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const data = new FormData(form);
      data.append("formType", form.dataset.form);
      submit.disabled = true;

      try {
        if (CONFIG.formEndpoint) {
          const res = await fetch(CONFIG.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
          if (!res.ok) throw new Error(res.status);
        } else {
          // No backend yet: hand the message to the visitor's email app and say so plainly.
          openMailFallback(form, data);
          if (error) {
            error.textContent = "Se abrió tu app de correo con tu mensaje. Envíalo desde ahí para completar.";
            error.classList.add("show", "info");
          }
          return;
        }
        form.reset();
        form.querySelectorAll(".dropzone").forEach(resetDropzone);
        const done = document.querySelector(form.dataset.success);
        if (done) {
          form.hidden = true;
          done.hidden = false;
          done.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      } catch {
        if (error) {
          error.textContent = "Hubo un error al enviar. Por favor intenta de nuevo.";
          error.classList.add("show");
        }
      } finally {
        submit.disabled = false;
      }
    });
  });

  document.querySelectorAll(".dropzone").forEach((zone) => {
    const input = zone.querySelector("input[type=file]");
    zone.dataset.empty = zone.innerHTML;
    input.addEventListener("change", () => {
      const file = input.files[0];
      if (!file) return;
      const old = zone.querySelector("img");
      if (old) old.remove();
      const img = document.createElement("img");
      img.alt = "Vista previa de la foto";
      img.src = URL.createObjectURL(file);
      zone.querySelectorAll(":scope > :not(input)").forEach((el) => (el.hidden = true));
      zone.appendChild(img);
    });
  });
}

function resetDropzone(zone) {
  const img = zone.querySelector("img");
  if (img) img.remove();
  zone.querySelectorAll(":scope > *").forEach((el) => (el.hidden = false));
}

function openMailFallback(form, data) {
  const subject = form.dataset.subject || "Mensaje desde el sitio";
  const lines = [];
  for (const [key, value] of data.entries()) {
    if (value instanceof File || key === "formType") continue;
    const label = form.querySelector(`[name="${key}"]`)?.dataset.label || key;
    lines.push(`${label}: ${value}`);
  }
  if (form.querySelector("input[type=file]")) lines.push("", "(Adjunta aquí la foto)");
  location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

/* ---------- Easter egg: ¡Tapa el Bache! ----------
   Three hidden ways in: tap the home hero photo 5 times, type "bache", or open a page with #bache.
   The game script is only downloaded when one of them is used. */
function openBacheGame() {
  if (window.BacheGame) return window.BacheGame.open();
  if (document.querySelector("script[data-bache]")) return;
  const s = document.createElement("script");
  s.src = "assets/js/bache-game.js";
  s.dataset.bache = "";
  s.onload = () => window.BacheGame.open();
  document.head.appendChild(s);
}

function initEasterEgg() {
  const photo = document.querySelector(".hero-photo");
  if (photo) {
    let taps = [];
    photo.addEventListener("click", () => {
      const now = Date.now();
      taps = taps.filter((t) => now - t < 2500);
      taps.push(now);
      if (taps.length >= 5) { taps = []; openBacheGame(); }
    });
  }

  const secret = "bache";
  let typed = "";
  document.addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.key.length !== 1) return;
    if (ev.target.closest("input, textarea, select, [contenteditable]")) return;
    typed = (typed + ev.key.toLowerCase()).slice(-secret.length);
    if (typed === secret) { typed = ""; openBacheGame(); }
  });

  const checkHash = () => { if (location.hash === "#bache") openBacheGame(); };
  window.addEventListener("hashchange", checkHash);
  checkHash();
}

renderHeader();
renderFooter();
initReveal();
initForms();
initEasterEgg();
