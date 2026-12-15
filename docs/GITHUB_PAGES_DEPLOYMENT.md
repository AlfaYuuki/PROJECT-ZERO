# GitHub Pages deployment

Project Zero is a Vite application deployed to the GitHub Pages project URL `https://alfayuuki.github.io/PROJECT-ZERO/`.

## Blank-screen incident

The deployed HTML was the repository-root `index.html`, not Vite's production output. It referenced `/src/main.ts`, which resolves to `https://alfayuuki.github.io/src/main.ts` and returns 404; the source file exists only beneath `/PROJECT-ZERO/` and is raw TypeScript. The repository had no Pages deployment workflow. Production model URLs also lacked the project prefix.

## Build and publish

Vite uses `/PROJECT-ZERO/` as its production base. This makes the generated entry script, styles, and `AssetManager` model requests resolve beneath the repository path. The `Deploy GitHub Pages` workflow builds the application, verifies the generated paths and required character GLB, and uploads only `dist/` as the Pages artifact.

The workflow deploys on pushes to `main` and can be started manually. Pull requests run verification but do not publish a deployment.

## Repository setup

For the custom deployment workflow to publish, open **Settings → Pages → Build and deployment** and choose **GitHub Actions** as the source. The current live site still serves the source-tree `index.html`; the Pages API did not expose a Pages configuration to this checkout. The workflow will publish after the Pages source is switched and the fix reaches `main`.

## Local production verification

Run `npm run test:pages`. It builds the production output, verifies local HTML asset paths and the GLB under `dist/`, then opens the production preview at `/PROJECT-ZERO/` in Chromium and checks that the game and character load without failed network requests.
