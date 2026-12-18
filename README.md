# MIROS — Miroslava Terrazas

Static website for Miroslava Terrazas (Empresaria, Activista y Mamá — Tijuana). Content, images and brand
palette were taken from https://miroslavaterrazas.com/.

No build step: open `index.html`, or serve the folder with any static host
(`python3 -m http.server` in the repository root, GitHub Pages, Netlify, …).

## Pages

| File | Page |
| --- | --- |
| `index.html` | Inicio |
| `historia.html` | Mi Historia |
| `impacto.html` | Impacto Real |
| `encuesta.html` | ¿Qué te mueve? (3-question quiz: Constructor / Guardián / Corazón) |
| `reporta.html` | Reporta un Bache (photo + location form) |
| `mochilas.html` | Mochilas escolares registration (max 2 per family) |
| `sumate.html` | Súmate — contact info, contact form, Caliso Coffee |

The header and footer are rendered by `assets/js/main.js`, so navigation is edited in one place (`NAV`).

## Forms

Set `CONFIG.formEndpoint` in `assets/js/main.js` to a form backend (Formspree, Google Apps Script, etc.)
that accepts multipart `POST`s. Each submission includes a `formType` field: `contacto`, `bache` or `mochila`.
Until it is set, forms open the visitor's email app addressed to `contacto@miroslavaterrazas.com`
(the pothole photo then has to be attached by hand).
