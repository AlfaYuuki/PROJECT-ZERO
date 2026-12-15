import { createServer } from 'vite';

export default async function startSmokeTestServer() {
  const server = await createServer({
    configFile: false,
    optimizeDeps: {
      include: [
        'three',
        'three/addons/loaders/GLTFLoader.js',
        'three/addons/utils/SkeletonUtils.js',
      ],
    },
    server: {
      host: '127.0.0.1',
      port: 4173,
      strictPort: true,
    },
  });

  await server.listen();
  await server.environments.client.depsOptimizer?.scanProcessing;

  return async () => {
    await server.close();
  };
}
