# STARK Financial OS 3.0

A mobile-first personal finance system rebuild. This package is designed for a **new repository** named `stark-financial-os-v3`.

## Safety guarantees
- V3 uses a separate storage namespace: `stark_financial_os_v3`.
- It does not read, overwrite, clear, or migrate V2 storage automatically.
- Import is explicit and preview-oriented; this starter build only imports a V3 JSON backup.
- No real personal financial data is bundled. Demo records are synthetic.
- Do not point production GitHub Pages at this repository until acceptance tests pass.

## Upload
1. Create GitHub repository `stark-financial-os-v3`.
2. Set visibility to Private (recommended).
3. Download and extract this ZIP.
4. Upload the **contents** of this folder to the repository root (not the enclosing folder).
5. Commit to `main`.
6. Enable GitHub Pages only after review: Settings → Pages → Deploy from a branch → `main` → `/ (root)`.

## Local preview
Open `index.html` in a modern browser. For best results, serve the folder with a static local server.

## Package contents
- `index.html`: app shell and dashboard.
- `assets/css/stark.css`: complete visual system and responsive layout.
- `assets/js/app.js`: navigation, transaction entry, calculations, backup/restore.
- `docs/`: product, accounting, architecture, migration and deployment specs.
- `tests/`: acceptance and regression tests.

This is a safe V3 foundation, not a claim that V2 data has already been migrated.
