# Snake Lab

A modern, mobile-friendly Snake game built with React, TypeScript, Vite, and Canvas.

## Play

- Choose one of five themes: **Garden**, **Sunset**, **Nebula**, **Arctic**, or **Inferno**.
- Each theme has **three levels**, and every level has its own speed.
- Eat fruit to add exactly one segment and earn 10 points. There is no fruit limit.
- **Fill all 400 board squares** to clear a level. Hitting a wall or your own body ends the run.
- Use **arrow keys / WASD** on desktop, or swipe the board / use the direction pad on mobile.
- Press **Space** to pause or resume and **R** to restart.
- Open **How to play** and switch between the dedicated **Desktop guide** and **Mobile guide** tabs.
- Your best score is saved in your browser.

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
- `src/game.ts` — themes, 15 levels, movement rules, and Canvas rendering
- `src/HowToPlay.tsx` — separate desktop and mobile guides
- `src/index.css` — responsive arcade styling and mobile layouts
