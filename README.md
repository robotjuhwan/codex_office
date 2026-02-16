# Codex Office MVP

Codex Office is a local-first startup simulation web app. You act as investor while a deterministic team (CEO, CTO, Co-Founder, Engineer, Coder) runs the company day by day.

## MVP Features

- React + TypeScript + Vite app scaffold
- Deterministic simulation engine (seeded RNG)
- 5 fixed roles with static 2D avatars
- `Next Day` progression + auto-run toggle
- Daily standups + weekly reviews
- GitHub-style collaboration simulation (issues, commits, PR open/merge lifecycle)
- 2D workflow board (Todo → In Progress → In Review → Done)
- Team messenger feed (>=3 daily messages)
- Investor goals (max 3 active)
- Weekly achievement scoring by role
- KPI dashboard for users, MRR, runway
- Zustand store with localStorage persistence + migration-safe restore
- Unit/integration/acceptance tests with Vitest + Testing Library

## Scripts

```bash
npm install
npm run dev
npm run test
npm run build
```

## Project Structure

- `src/domain/*`: deterministic simulation core
- `src/store/*`: app store + commands
- `src/infrastructure/persistence/*`: localStorage adapter + migrations
- `src/components/*`: UI panels
- `src/adapters/text/fallbackMessage.ts`: message fallback path
- `src/app/useAutoRun.ts`: interval-driven simulation progression

## Deploy to GitHub Pages

This repo includes `.github/workflows/deploy-pages.yml` for static deployment via GitHub Pages.

1. Push the project to GitHub.
2. In **Settings → Pages**, set **Build and deployment** source to **GitHub Actions**.
3. Ensure workflow permissions allow read/write for Pages (default for public repos).
4. Push to `main` (or run the workflow manually from Actions).  
   The workflow builds with `npm ci && npm run build` and publishes `dist/`.

## Determinism Notes

Simulation does not require external APIs. Given the same seed and the same action sequence, state progression is deterministic.
