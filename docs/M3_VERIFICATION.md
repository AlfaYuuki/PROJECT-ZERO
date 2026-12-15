# M3 Verification Record

Date: 2026-12-15  
Branch: `feature/m3-alfa-yuuki-character`  
Base: `32126cc56cc25937182b5c81b6507bf478cbedc0` (`main`)

## Blender, source, and exported asset

Blender 5.3.1 was run in background mode. The editable project `blender/characters/alfa_yuuki.blend` was reopened, and its action ranges and export were checked. The procedural source was corrected to key from frame 0 through each action's declared final frame; the GLB now reports exact durations without the previous extra frame:

| Clip | Source frames | Duration | Runtime behavior |
| --- | ---: | ---: | --- |
| `Alfa | Idle` | 0–48 | 2.0 s | Repeat; matching start/end pose and phase slope |
| `Alfa | Walk` | 0–24 | 1.0 s | Repeat; matching start/end pose and phase slope |
| `Alfa | Run` | 0–18 | 0.75 s | Repeat; matching start/end pose and phase slope |
| `Alfa | Jump` | 0–18 | 0.75 s | Play once; clamp on the authored tucked final pose until grounded locomotion resumes |

The exporter now evaluates the armature in Pose position. Before this correction, the clips were present by name but their skeletal channels exported as constant rest-pose data.

The exported character contains 30,432 triangles, 15,576 vertices, 15 material primitives, and a packed 512 × 512 hoodie texture. The source Blender file is 820,132 bytes; `public/assets/characters/alfa-yuuki.glb` is 1,667,596 bytes. Blender splits the joined skinned mesh into 15 glTF material primitives.

## Automated skeletal verification

The Playwright browser test independently loads the shipped GLB with Three.js `GLTFLoader`, clones its armature, advances each `AnimationMixer` clip, and measures both local bone transforms and CPU-evaluated skinned vertex positions. It asserts non-zero motion for every clip, requires a skinned vertex displacement above 0.0005 m, and checks each locomotion clip's pose delta across the loop seam is below 0.02 (Jump is explicitly non-looping). Chromium measured:

| Clip | Bones changed | Max bone delta | Loop boundary delta | Max skinned vertex delta | Skinned vertices sampled |
| --- | ---: | ---: | ---: | ---: | ---: |
| Idle | 4 | 0.047298 | 0.000357 | 0.031988 m | 19,010 |
| Walk | 5 | 0.420000 | 0.001493 | 0.378895 m | 19,010 |
| Run | 7 | 0.699840 | 0.005399 | 0.606197 m | 19,010 |
| Jump | 7 | 0.445110 | One-shot | 0.278951 m | 19,010 |

The real Jump clip was also configured in `AnimationMixer` as `LoopOnce` with `clampWhenFinished`; after advancing 0.2 seconds past its 0.75-second endpoint, the maximum bone delta from its final pose was 0.000580, passing the < 0.001 hold threshold.

`CharacterAnimator` repeats Idle, Walk, and Run. Jump is `LoopOnce` with `clampWhenFinished`; Fall retains the same Jump action and does not restart it. The physics controller remains the sole owner of movement and grounded state.

## Visual inspection

The source renders front, side, and back turntable views. Browser captures show the actual character during Run and Jump playback in `docs/evidence/m3/alfa-yuuki-run.png` and `docs/evidence/m3/alfa-yuuki-jump.png`. Visual inspection found the sleeves, hands, leg sections, shoes, hood, and hair remained attached during these sampled poses; the jump capture shows the feet above the floor. The test checks actual deformation but does not exhaustively sample every animation frame or every transition blend.

## Verification commands

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed (`tsc --noEmit`) |
| `npm test` | Passed; 6 files, 15 tests |
| `npm run build` | Passed; Vite 8.4.2. Existing Rapier chunk warning remains (4,334.69 kB, 1,670.00 kB gzip). |
| `npm run test:browser` | Passed; 1 Playwright Chromium gameplay and skeletal-animation smoke test. |
| GitHub Actions | Project verification run [#8](https://github.com/AlfaYuuki/PROJECT-ZERO/actions/runs/49519652100) passed on implementation commit `70575c92c4d2221e7e58df56ac392498c8056730`. The documentation-bearing follow-up commit is checked by its own CI run. |

The browser smoke also verifies character load, all four named runtime clips, movement, jump, movement recovery after a dispatched blur event, camera zoom/orbit, and absence of browser runtime, console, and network errors. The blur check dispatches a synthetic browser event; it does not switch operating-system windows.

