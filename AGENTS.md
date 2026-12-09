# AGENTS.md — Sprout (`sprout-web`)

Guide for AI agents working on **Sprout** (`sprout-web`), a Frontend-first, Local-first Digital Terrarium web app powered by **Floragen Engine**.

## 1. Architecture & Constraints
- **Frontend-first, Local-first:** No backend required for MVP. Persist `PlantState`, history, and `lastUpdatedAt` in **IndexedDB**; store lightweight preferences (theme, settings) in `localStorage`.
- **2.5D Isometric Rendering:** Use **SVG + CSS 3D Transforms** with layered parallax and direct mouse interactions. Keep `<PlantViewport />` decoupled from simulation logic so it can be swapped or upgraded later.
- **Offline Simulation:** Never rely solely on `setInterval` for elapsed time. Compute elapsed time from `lastUpdatedAt` on app open / `Page Visibility API` resume and step **Floragen** accordingly.
- **Package Installation:** Do not run `npm install` / `pnpm install` inside the sandboxed environment if network access is restricted; provide the exact install command to the user.

## 2. Tech Stack
- **Core:** React 19, TypeScript, Vite
- **Styling & UI:** Tailwind CSS v4, shadcn/ui, Lucide React
- **State:** Zustand
- **Simulation:** Floragen Engine
- **Testing:** Vitest, React Testing Library, Playwright

## 3. Project Structure
- `src/components/terrarium/` — 2.5D Isometric SVG/CSS viewport & animations
- `src/components/controls/` — Care controls, stats panel, event log
- `src/components/ui/` — shadcn/ui components
- `src/store/` — Zustand stores
- `src/services/` — Floragen simulation integration & IndexedDB storage
- `src/types/` — UI-specific TypeScript types
- `tests/` — Unit and E2E tests
