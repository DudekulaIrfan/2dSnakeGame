# Snake Lab

A polished, mobile-friendly Snake game built with React, TypeScript, Vite, and Canvas.

## Play

- Choose one of five themed worlds: **Garden**, **Sunset**, **Nebula**, **Arctic**, or **Inferno**.
- Eat the fruit goal to clear a level and unlock the next run.
- Golden fruit is worth extra points. Your best score is saved in your browser.
- Use **arrow keys / WASD**, swipe on the board, or use the on-screen direction pad on mobile.
- Press **Space** to pause/resume and **R** to restart.
- Open **How to play** for a quick visual guide and a small strategy hint.

## Development

```bash
npm install
npm run dev
```

The dev server listens on `0.0.0.0:3000` and accepts Arena preview hostnames.

```bash
npm run typecheck
npm run build
```

## Project structure

- `src/App.tsx` — game UI, controls, level flow, and persistent scores
- `src/game.ts` — level themes, grid logic helpers, and Canvas rendering
- `src/index.css` — responsive arcade styling and mobile layouts
