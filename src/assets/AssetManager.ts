import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Central GLB/glTF loading entry point. Assets are served from public/assets. */
export class AssetManager {
  private readonly gltfLoader = new GLTFLoader();

  loadModel(path: string): Promise<GLTF> {
    const normalizedPath = path.startsWith('/') ? path : `/assets/${path}`;
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(
        normalizedPath,
        resolve,
        undefined,
        (error) => reject(new Error(`Unable to load 3D asset at ${normalizedPath}`, { cause: error })),
      );
    });
  }
}
