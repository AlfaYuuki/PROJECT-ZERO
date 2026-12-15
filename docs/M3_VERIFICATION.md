# M3 Verification Record

Date: 2026-12-15  
Branch: `feature/m3-alfa-yuuki-character`  
Base: `32126cc56cc25937182b5c81b6507bf478cbedc0` (`main` / M3 branch before work)

## Blender and asset validation

- Blender 5.3.1 was run from background mode. `bpy.app.background` was `True`, mesh operators were available, and a temporary save probe produced a valid `.blend` that was removed after inspection.
- The authored project `blender/characters/alfa_yuuki.blend` was reopened in background mode. Its four actions were exported and then re-imported from the GLB.
- Re-imported animation channels: `Alfa | Idle`, `Alfa | Walk`, `Alfa | Run`, and `Alfa | Jump`; each contained 200 transform channels and 400 keyframes.
- Measured character mesh: 30,432 triangles, 15,576 vertices, approximately 1.98 m tall, 15 material primitives, and a packed 512 × 512 hoodie cloth texture.
- `public/assets/characters/alfa-yuuki.glb`: 1,650,568 bytes. `blender/characters/alfa_yuuki.blend`: 820,046 bytes.
- Front, side, back, and in-game previews are in `docs/evidence/m3/`.

## Code verification

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed. |
| `npm test` | Passed; 6 test files, 14 tests. |
| `npm run build` | Passed; Vite 8.4.2. Existing Rapier chunk warning remains (4,334.69 kB, 1,670.00 kB gzip). |
| `npm run test:browser` | Passed; 1 Playwright Chromium gameplay smoke test using Google Chrome 158.0.8127.108. |

The browser check verified that the GLB and all four named clips load, idle starts, movement selects the run action, jump selects the jump action, WASD changes the rendered frame, input recovers after window blur, camera zoom/orbit remain responsive, and no browser runtime, console, or network errors occur. Controller unit tests verify the jump's vertical translation; animation unit coverage separately checks the walk-to-run state transition and animation crossfades.

The browser test dispatches a synthetic `window` blur event; it does not automate switching to another operating-system window. `fall` reuses the authored jump pose cycle. There is no facial expression UI or facial animation clip; head and brow rig controls are provided as a posing foundation. Further art refinement can improve the connected silhouette and facial detail beyond this stylized game-ready pass.

[GitHub Actions run #6](https://github.com/AlfaYuuki/PROJECT-ZERO/actions/runs/49500703742) passed on this implementation: dependency installation, typecheck, unit tests, production build, Chromium installation, browser gameplay smoke, and evidence upload all succeeded.
