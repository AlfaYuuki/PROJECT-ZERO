import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Central GLB/glTF loading entry point. Assets are served from public/assets. */
export class AssetManager {
  private readonly gltfLoader = new GLTFLoader();

  loadModel(path: string): Promise<GLTF> {
    const baseUrl = import.meta.env.BASE_URL.endsWith('/')
      ? import.meta.env.BASE_URL
      : `${import.meta.env.BASE_URL}/`;
    const assetPath = path.replace(/^\/+/, '').replace(/^assets\//, '');
    const normalizedPath = `${baseUrl}assets/${assetPath}`;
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
