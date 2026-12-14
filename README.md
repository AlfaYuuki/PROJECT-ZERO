# PROJECT ZERO

The World That Remembers - a browser-based 3D prototype.

## Getting started

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

## Project checks

```sh
npm run typecheck
npm test
npm run build
npm run test:browser
```

Install a browser once with `npx playwright install chromium` before running the browser smoke test.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for runtime ownership, lifecycle, physics choice, asset paths, and prototype controls. The approved core direction and provisional decisions are in [docs/GAME_DESIGN_DOCUMENT.md](docs/GAME_DESIGN_DOCUMENT.md).
