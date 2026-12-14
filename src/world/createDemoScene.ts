import {
  Color,
  CylinderGeometry,
  Fog,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  DirectionalLight,
  HemisphereLight,
} from 'three';
import { createPlaceholderPlayer } from '../characters/createPlaceholderPlayer';

export interface DemoWorld {
  scene: Scene;
  player: Group;
}

export function createDemoScene(): DemoWorld {
  const scene = new Scene();
  scene.background = new Color('#101b2a');
  scene.fog = new Fog('#17263a', 22, 76);

  const ambient = new HemisphereLight('#c8ddff', '#253043', 1.65);
  scene.add(ambient);

  const moonlight = new DirectionalLight('#d4e7ff', 3.2);
  moonlight.position.set(-8, 13, 6);
  moonlight.castShadow = true;
  moonlight.shadow.mapSize.set(1024, 1024);
  moonlight.shadow.camera.left = -18;
  moonlight.shadow.camera.right = 18;
  moonlight.shadow.camera.top = 18;
  moonlight.shadow.camera.bottom = -18;
  moonlight.shadow.bias = -0.0003;
  scene.add(moonlight);

  const ground = new Mesh(
    new PlaneGeometry(110, 110),
    new MeshStandardMaterial({ color: '#263445', roughness: 0.94, metalness: 0.02 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const path = new Mesh(
    new PlaneGeometry(4.2, 64),
    new MeshStandardMaterial({ color: '#6d7180', roughness: 0.88 }),
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.012, -13);
  path.receiveShadow = true;
  scene.add(path);

  const archMaterial = new MeshStandardMaterial({ color: '#344f68', roughness: 0.55, metalness: 0.2 });
  const arch = new Group();
  const postGeometry = new CylinderGeometry(0.16, 0.22, 4.2, 10);
  const leftPost = new Mesh(postGeometry, archMaterial);
  leftPost.position.set(-2.55, 2.1, -13);
  const rightPost = new Mesh(postGeometry, archMaterial);
  rightPost.position.set(2.55, 2.1, -13);
  const lintel = new Mesh(new CylinderGeometry(0.18, 0.18, 5.3, 10), archMaterial);
  lintel.rotation.z = Math.PI / 2;
  lintel.position.set(0, 4.15, -13);
  arch.add(leftPost, rightPost, lintel);
  arch.traverse((object) => {
    if (object instanceof Mesh) object.castShadow = true;
  });
  scene.add(arch);

  const memoryRing = new Mesh(
    new TorusGeometry(0.72, 0.035, 8, 48),
    new MeshStandardMaterial({ color: '#77ddff', emissive: '#2088bb', emissiveIntensity: 1.6, roughness: 0.35 }),
  );
  memoryRing.position.set(0, 2.2, -12.82);
  memoryRing.rotation.x = Math.PI / 2;
  scene.add(memoryRing);

  const ruinMaterial = new MeshStandardMaterial({ color: '#374153', roughness: 0.9 });
  const ruinPositions = [new Vector3(-8, 0, -17), new Vector3(8, 0, -20), new Vector3(-12, 0, -7), new Vector3(11, 0, -8)];
  for (const [index, position] of ruinPositions.entries()) {
    const ruin = new Mesh(
      new CylinderGeometry(index % 2 ? 0.65 : 0.9, index % 2 ? 0.9 : 1.15, 2.5 + (index % 3), 6),
      ruinMaterial,
    );
    ruin.position.copy(position);
    ruin.position.y = 1.25 + (index % 3) * 0.5;
    ruin.rotation.z = (index % 2 ? 1 : -1) * 0.12;
    ruin.castShadow = true;
    ruin.receiveShadow = true;
    scene.add(ruin);
  }

  const moon = new Mesh(
    new SphereGeometry(1.15, 20, 16),
    new MeshStandardMaterial({ color: '#d6e7f7', emissive: '#758ca9', emissiveIntensity: 0.8, roughness: 0.45 }),
  );
  moon.position.set(15, 18, -38);
  scene.add(moon);

  const player = createPlaceholderPlayer();
  player.position.set(0, 0, 2.5);
  scene.add(player);

  return { scene, player };
}
