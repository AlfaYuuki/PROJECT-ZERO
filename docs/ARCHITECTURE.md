# M1 Architecture

The M1 prototype keeps ownership explicit and limits the runtime to a small set of cooperating modules.

## Runtime flow

`src/main.ts` creates the viewport shell, constructs `GameApplication`, and reports startup errors. `GameApplication` owns the renderer, active world, camera controls, input listeners, animation loop, resize observer, and shutdown sequence. `SceneManager` tracks the active Three.js scene so future scene transitions have a clear home.

`createDemoScene()` builds a deterministic placeholder environment and player. `createGameCamera()` and `createRenderer()` hold rendering defaults. `AssetManager` is the shared GLB/glTF loading entry point; runtime assets belong under `public/assets/` and are addressed by URL (for example `/assets/characters/alfa-yuuki.glb`).

The `src/physics/` directory remains intentionally unimplemented. M1 has no collision or rigid-body requirements, so physics selection should follow a separate benchmark against the target browser/device range and gameplay needs.

## Lifecycle and performance

- One animation loop is managed through `WebGLRenderer.setAnimationLoop`.
- Device pixel ratio is capped at 2 to avoid excessive render-target allocation on dense displays.
- The viewport uses `ResizeObserver`; camera projection and drawing buffer are updated together.
- `GameApplication.dispose()` is idempotent. It stops rendering, disconnects observers, removes input handlers, disposes controls, traverses and disposes scene GPU resources, clears the scene, and disposes the renderer.
- Asset loading rejects with a path-specific error, allowing the UI to present a recoverable startup failure.
- No physics engine, UI framework, state library, or character asset is bundled in M1.

## Commands

- `npm install` — install dependencies.
- `npm run dev` — start the Vite development server.
- `npm run typecheck` — run strict TypeScript checking.
- `npm test` — run the Vitest suite once.
- `npm run build` — type-check and create the production bundle in `dist/`.
- `npm run preview` — serve the production bundle locally.

## Controls

- `W`, `A`, `S`, `D` or arrow keys move the placeholder character.
- Drag to orbit the camera; scroll to zoom.

## Compatibility

Vite 8 requires Node.js 20.19+ or 22.12+. Use a currently supported Node.js LTS release meeting that requirement for local development and CI.
