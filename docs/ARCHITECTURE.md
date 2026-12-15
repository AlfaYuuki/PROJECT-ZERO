# M1–M2 Architecture

The prototype keeps ownership explicit and limits the runtime to a small set of cooperating modules.

## Runtime flow

`src/main.ts` creates the viewport shell, constructs `GameApplication`, and reports startup errors. `GameApplication` owns the renderer, active world, character controller, follow camera, input listeners, animation loop, resize observer, and shutdown sequence. `SceneManager` tracks the active Three.js scene so future scene transitions have a clear home.

`createDemoScene()` builds a deterministic environment and a physics-independent player transform. `GameApplication` loads Alfa Yuuki through `AssetManager` and parents the animated GLB under that transform. `createGameCamera()` and `createRenderer()` hold rendering defaults. `CharacterMotionController` owns acceleration, braking, jump and gravity state; it produces a desired translation without depending on Three.js or Rapier. `PhysicsWorld` applies that translation through Rapier's kinematic character controller and synchronizes only the player transform; the visual mesh never replaces or reshapes the capsule. `CharacterAnimator` crossfades authored GLTF clips from controller state and does not apply root motion. `ThirdPersonCamera` owns camera orbit, zoom, damping, and scene-ray obstruction correction. Runtime assets belong under `public/assets/` and are addressed by URL.

## Physics decision

M2 uses `@dimforge/rapier3d-compat` 0.21 for browser physics. Rapier provides a kinematic character controller with move-and-slide collision handling, grounded-state queries, slope limits, autostep, and snap-to-ground. Its compatibility distribution embeds the WASM payload, avoiding a separate runtime WASM URL/configuration step in Vite. The tradeoff is a larger initial physics download than a hand-written ground-only solution; reliable capsule collision against the demo obstacles justifies that cost for this vertical slice. Rapier is initialized once during application startup. A fixed-step simulation is used for stable controller updates, while rendering remains frame-driven.

The character is kinematic and receives gravity/jump motion from gameplay code; Rapier resolves collisions against static colliders for the ground, gate, and ruin obstacles. This keeps movement responsive and avoids treating the character as a fully dynamic rigid body. M2 does not add dynamic-world simulation.

## Lifecycle and performance

- One render loop is managed through `WebGLRenderer.setAnimationLoop`; controller/physics updates use a fixed-timestep accumulator.
- The visual character uses one skinned GLB, a packed cloth texture, and an `AnimationMixer`; mixer time advances from render delta while gameplay motion remains fixed-step.
- Device pixel ratio is capped at 2 to avoid excessive render-target allocation on dense displays.
- The viewport uses `ResizeObserver`; camera projection and drawing buffer are updated together.
- Input is cleared on window blur and document visibility loss. Keyboard input is ignored while an editable or interactive UI element has focus.
- Camera orbit uses pointer dragging and wheel zoom on the game canvas only. A scene raycast shortens the camera arm when geometry blocks its preferred position.
- `GameApplication.dispose()` is idempotent. It stops rendering, disconnects observers, removes input handlers, disposes controls and physics resources, traverses and disposes scene GPU resources, clears the scene, and disposes the renderer.
- Asset loading rejects with a path-specific error, allowing the UI to present a recoverable startup failure.
- No UI framework, state library, animation clips, or final character asset is bundled.

## Commands

- `npm install` — install dependencies.
- `npm run dev` — start the Vite development server.
- `npm run typecheck` — run strict TypeScript checking.
- `npm test` — run the Vitest suite once.
- `npm run test:browser` — run the Playwright Chromium gameplay smoke test (install Chromium with `npx playwright install chromium`).
- `npm run build` — type-check and create the production bundle in `dist/`.
- `npm run preview` — serve the production bundle locally.

## Controls

- `W`, `A`, `S`, `D` or arrow keys move Alfa Yuuki relative to camera facing.
- `Space` jumps.
- Drag on the game viewport to orbit; scroll on it to zoom.

## Compatibility

Vite 8 requires Node.js 20.19+ or 22.12+. Use a currently supported Node.js LTS release meeting that requirement for local development and CI. Rapier's compatibility package embeds WASM and initializes asynchronously before the scene starts.
