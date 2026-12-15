# Alfa Yuuki — Character Art and Runtime Specification

## Identity and silhouette

Alfa is an original, anime-inspired male protagonist with a youthful face, large sapphire irises, uneven blue-black fringe and swept crown tufts, and a black hoodie carrying a raised `ALFA` chest mark. His front silhouette is defined by the fringe, broad hood shoulders, chest wordmark, tapered trousers, and low-top sneakers. In profile, the forehead fringe and nape locks break the head outline; the hood sits behind the head. From the rear, the hood shell, shoulder yoke, hem seam, and blue signature mark make the hoodie design readable without relying on the chest logo.

The authored Blender character height is approximately 1.98 m. Its palette is midnight cloth, graphite trousers, warm porcelain skin, blue-black hair, sapphire eyes, and restrained electric-blue garment accents. The hoodie uses a packed 512 × 512 cloth image; the rest of the model uses named physically based materials and geometry details.

## Source and export

- Editable Blender source: `blender/characters/alfa_yuuki.blend`.
- Reproducible Blender authoring/export script: `blender/characters/create_alfa_yuuki.py`.
- Browser asset: `public/assets/characters/alfa-yuuki.glb`.
- Studio views: `docs/evidence/m3/alfa-yuuki-front.png`, `alfa-yuuki-side.png`, and `alfa-yuuki-back.png`.
- Runtime Run and Jump evidence: `docs/evidence/m3/alfa-yuuki-run.png` and `alfa-yuuki-jump.png`.
- In-game third-person view: `docs/evidence/m3/alfa-yuuki-in-game.png`.
- Blender workflow: Blender 5.3.1 background mode; procedurally authored mesh components and UVs; humanoid rig and animation actions; binary glTF export with packed image texture and clips.

Measured export: 30,432 triangles, 15,576 vertices, 15 material primitives, and a packed 512 × 512 texture. The GLB is 1,667,596 bytes; the editable `.blend` is 820,132 bytes. Blender exports the joined skinned character as 15 glTF material primitives.

## Rig, clips, and controller ownership

The humanoid armature has root, pelvis, spine, chest, neck, head, bilateral upper/lower arms and hands, thighs, shins, feet, and brow pose controls. Its clips and verified GLB durations are:

| Clip | Duration | Playback |
| --- | ---: | --- |
| `Alfa | Idle` | 2.0 s | Seamless repeat |
| `Alfa | Walk` | 1.0 s | Seamless repeat |
| `Alfa | Run` | 0.75 s | Seamless repeat |
| `Alfa | Jump` | 0.75 s | One-shot, clamped at the authored tucked final pose |

The shipped GLB is tested in Chromium by advancing each clip with Three.js `AnimationMixer` and measuring bone transforms and skinned vertex positions. Idle, Walk, Run, and Jump each change the armature and deform the skinned mesh; locomotion start/end pose deltas are checked at the loop boundary. The head and brow bones provide a facial-pose foundation; there is no runtime facial-expression UI or face animation clip in this milestone.

The Three.js character root is a child of the physics-owned player transform. Rapier's capsule remains independent of the mesh. `CharacterMotionController` continues to determine translation and grounded/jump states; its horizontal speed classifies walk versus run. `CharacterAnimator` crossfades the matching GLTF clip and advances the mixer. Animation does not author root motion or alter physics. Jump is played once and held through Fall until grounded locomotion resumes.

## Preview evidence

![Front view](evidence/m3/alfa-yuuki-front.png)

![Side view](evidence/m3/alfa-yuuki-side.png)

![Back view](evidence/m3/alfa-yuuki-back.png)

![Run playback](evidence/m3/alfa-yuuki-run.png)

![Jump playback](evidence/m3/alfa-yuuki-jump.png)

![In-game third-person view](evidence/m3/alfa-yuuki-in-game.png)
