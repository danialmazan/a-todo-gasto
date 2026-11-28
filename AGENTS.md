# AGENTS.md — A todo gasto

- Read `docs/PLAN.md` (agreed decisions), `docs/METODOLOGIA.md` and `docs/SITE_DESIGN_GUIDELINES.md` before working.
- Never create a remote repository, push, publish, deploy or modify other projects without the user's explicit authorization in chat.
- Every number shown on the site must trace to an official dataset recorded in `data/sources.lock.json`. No interpolation, estimates or fabricated values; missing data is shown as missing, never zero.
- Only consolidated general government expenditure (S13). Never add subsectors together.
- Keep language descriptive and politically neutral: no causal claims, no value judgements, never equate more spending with better services. Distinguish % from percentage points.
- Template for site conventions (header, footer, ES/EN entries, theme, share, social images, analytics, support footer): `../decreto_ley`.
- Pipeline: Python 3.12 stdlib-first; raw downloads in `data/raw` (git-ignored); run any code that reads downloads with `python3 -I`.
- Record non-original assets (fonts, flags, icons) and their licences in `docs/ASSETS.md`.
- Dev URL (once scaffolded): `http://127.0.0.1:5173/a-todo-gasto/`.
- Git commits: use the user's configured identity; no AI co-author or attribution lines.
