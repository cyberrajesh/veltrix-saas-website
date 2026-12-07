# Veltrix AI — SaaS Website for Customers, Software & AI Websites

A modern, responsive SaaS business and landing website with a zero-dependency Node.js backend API, built with semantic HTML5, CSS3, and vanilla JavaScript.

## Project Structure

- `index.html` — Full landing page (Hero + interactive AI Studio preview, Solutions, AI Studio tabs, Workflow, Monthly/Annual Pricing, Testimonials, Security & Compliance, FAQ, and Trial/Demo/Sign-In modals).
- `styles.css` — Dark-mode SaaS design system with responsive breakpoints and accessible focus/contrast states.
- `app.js` — Client-side interactivity wired to `/api/*` endpoints with XSS-safe DOM updates.
- `server.js` — Hardened Node.js server (`127.0.0.1:3005` default) with strict file allowlist (`PUBLIC_FILES`), CSP & security headers, same-origin checks, and per-IP rate limiting.
- `data/` — Runtime JSON storage (`leads.json`, `newsletter.json`, `signin_requests.json`). **Excluded from Git via `.gitignore`** so user submissions remain private.

## Running Locally

```bash
cd "D:\HOMEMADE CRAFT\website"
npm start
```

Open `http://localhost:3005` in your browser.

## API Endpoints

- `GET /api/health` — Service health status
- `POST /api/leads` — Trial and demo request capture (`name`, `email`, `useCase`, `plan`, `type`)
- `POST /api/newsletter` — Deduplicated newsletter subscriptions (`email`)
- `POST /api/auth/magic-link` — Queues magic sign-in requests storing only SHA-256 token digests

## Pushing to GitHub

1. Create a new repository on GitHub (e.g., `https://github.com/cyberrajesh/veltrix-saas-website`).
2. Ensure `.gitignore` is present so `data/` and `.env` are **not** pushed.
3. From `D:\HOMEMADE CRAFT\website`, run:

```bash
git init -b main
git add .
git status   # Verify data/ is NOT listed
git commit -m "Initial commit: Veltrix AI SaaS website"
git remote add origin https://github.com/cyberrajesh/veltrix-saas-website.git
git push -u origin main
```

If deploying to **GitHub Pages** (static frontend only), note that the Node.js `/api/*` backend in `server.js` requires a Node host (e.g., Render, Railway, Fly.io, or a VPS) or serverless functions.
