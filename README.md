# HR Career Quest — IMHR Academy

An interactive 10-level HR operations simulation game by **IMHR Academy** ([www.imhracademy.com](https://www.imhracademy.com)). Screen resumes, print ID badges, reconcile payroll, handle live escalations, seat hires at 113 desks, and rise from HR Intern to CHRO.

## Local Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

## Custom Logo

Drop your `imhr-logo.png` into the project root (or `assets/imhr-logo.png`) at any time. If no PNG is present, the app automatically displays the crisp IMHR Academy SVG badge.

## Production Build & Hostinger Deployment

```bash
npm run build
```

This generates:
- `dist/` — standard Vite production build
- `deploy-hostinger/` — ready-to-upload Hostinger bundle using relative paths (`base: './'`)

### Deploying to Hostinger
1. Open Hostinger **File Manager** → `public_html/`.
2. Create (or open) the subfolder `play-hr-quest/` (`public_html/play-hr-quest/`).
3. Upload the entire contents of `deploy-hostinger/` (`index.html`, `bundle/`, and `assets/`) into `public_html/play-hr-quest/`.
4. Paste `elementor-embed.html` into an Elementor **HTML** widget on `www.imhracademy.com`.
