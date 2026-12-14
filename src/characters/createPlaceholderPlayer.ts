import { CapsuleGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';

/** Simple temporary silhouette. Replace with Alfa Yuuki's GLB when ready. */
export function createPlaceholderPlayer(): Group {
  const player = new Group();
  const bodyMaterial = new MeshStandardMaterial({ color: '#18293f', roughness: 0.78 });
  const accentMaterial = new MeshStandardMaterial({ color: '#66d9ff', emissive: '#14799c', emissiveIntensity: 0.42 });
  const skinMaterial = new MeshStandardMaterial({ color: '#e8c6b1', roughness: 0.82 });

  const body = new Mesh(new CapsuleGeometry(0.36, 0.82, 5, 10), bodyMaterial);
  body.position.y = 0.98;
  body.castShadow = true;
  player.add(body);

  const head = new Mesh(new SphereGeometry(0.28, 16, 12), skinMaterial);
  head.position.set(0, 1.78, 0);
  head.castShadow = true;
  player.add(head);

  const scarf = new Mesh(new SphereGeometry(0.115, 12, 8), accentMaterial);
  scarf.scale.set(1.6, 0.55, 0.9);
  scarf.position.set(0, 1.57, 0.02);
  player.add(scarf);

  return player;
}
