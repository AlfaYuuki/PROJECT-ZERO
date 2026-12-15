# Alfa Yuuki — Character Art and Runtime Specification

## Identity and silhouette

Alfa is an original, anime-inspired male protagonist with a youthful face, large sapphire irises, uneven blue-black fringe and swept crown tufts, and a black hoodie carrying a raised `ALFA` chest mark. His front silhouette is defined by the fringe, broad hood shoulders, chest wordmark, tapered trousers, and low-top sneakers. In profile, the forehead fringe and nape locks break the head outline; the hood sits behind the head. From the rear, the hood shell, shoulder yoke, hem seam, and blue signature mark make the hoodie design readable without relying on the chest logo.

The authored Blender character height is approximately 1.98 m. Its production palette is midnight cloth, graphite trousers, warm porcelain skin, blue-black hair, sapphire eyes, and restrained electric-blue garment accents. The hoodie uses a packed 512 × 512 cloth image; the rest of the model uses named physically based materials and geometry details.

## Source and export

- Editable Blender source: `blender/characters/alfa_yuuki.blend`.
- Reproducible Blender authoring/export script: `blender/characters/create_alfa_yuuki.py`.
- Browser asset: `public/assets/characters/alfa-yuuki.glb`.
- Studio views: `docs/evidence/m3/alfa-yuuki-front.png`, `alfa-yuuki-side.png`, and `alfa-yuuki-back.png`.
- In-engine evidence: `docs/evidence/m3/alfa-yuuki-in-game.png`.
- Blender workflow: Blender 5.3.1 background mode, authored procedural mesh components and UVs, rigged and animated in the saved `.blend`, then exported as a binary glTF with packed image texture and animation actions.

Measured export at this revision: 30,432 triangles, 15,576 vertices, one skinned character mesh, 15 material slots, and a packed 512 × 512 texture. The GLB is approximately 1.65 MB (1,650,568 bytes); the editable `.blend` is approximately 0.82 MB (823,401 bytes). Blender export splits the multi-material mesh into 15 glTF primitives.

## Rig, clips, and controller ownership

The humanoid armature has root, pelvis, spine, chest, neck, head, bilateral upper/lower arms and hands, thighs, shins, feet, and brow pose controls. Its clips are `Alfa | Idle`, `Alfa | Walk`, `Alfa | Run`, and `Alfa | Jump`. The head and brow bones provide a facial-pose foundation; there is no runtime facial-expression UI or face animation clip in this milestone.

The Three.js character root is a child of the physics-owned player transform. Rapier's capsule remains independent of the mesh. `CharacterMotionController` continues to determine translation and grounded/jump states; its horizontal speed classifies walk versus run. `CharacterAnimator` crossfades the matching GLTF clip and advances the mixer. Animation does not author root motion or alter physics.

## Preview evidence

![Front view](evidence/m3/alfa-yuuki-front.png)

![Side view](evidence/m3/alfa-yuuki-side.png)

![Back view](evidence/m3/alfa-yuuki-back.png)

![In-game third-person view](evidence/m3/alfa-yuuki-in-game.png)
