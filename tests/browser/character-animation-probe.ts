import { AnimationMixer, Bone, LoopOnce, LoopRepeat, SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export interface CharacterClipPlaybackResult {
  name: string;
  durationSeconds: number;
  changedBoneCount: number;
  maxBoneDelta: number;
  loopBoundaryDelta: number | null;
  maxSkinnedVertexDelta: number;
  skinnedVertexCount: number;
  finalPoseHoldDelta: number | null;
}

/** Loads the shipped GLB independently and measures its actual skeletal skinning. */
export async function inspectAlfaClipPlayback(): Promise<CharacterClipPlaybackResult[]> {
  const gltf = await new GLTFLoader().loadAsync('/assets/characters/alfa-yuuki.glb');
  const results: CharacterClipPlaybackResult[] = [];

  for (const clip of gltf.animations) {
    const root = clone(gltf.scene);
    const mixer = new AnimationMixer(root);
    const bones: Bone[] = [];
    const skinnedMeshes: SkinnedMesh[] = [];
    root.traverse((object) => {
      if ((object as Bone).isBone) bones.push(object as Bone);
      if ((object as SkinnedMesh).isSkinnedMesh) skinnedMeshes.push(object as SkinnedMesh);
    });
    root.updateMatrixWorld(true);
    for (const mesh of skinnedMeshes) mesh.skeleton.update();

    const before = new Map(bones.map((bone) => [bone.name, {
      position: bone.position.clone(),
      quaternion: bone.quaternion.clone(),
    }]));
    const beforeSkinnedPositions = new Map<SkinnedMesh, Float32Array>();
    const scratch = new Vector3();
    for (const mesh of skinnedMeshes) {
      const position = mesh.geometry.getAttribute('position');
      const values = new Float32Array(position.count * 3);
      for (let index = 0; index < position.count; index += 1) {
        mesh.getVertexPosition(index, scratch);
        values[index * 3] = scratch.x;
        values[index * 3 + 1] = scratch.y;
        values[index * 3 + 2] = scratch.z;
      }
      beforeSkinnedPositions.set(mesh, values);
    }

    const action = mixer.clipAction(clip);
    let finalPoseHoldDelta: number | null = null;
    if (clip.name !== 'Alfa | Jump') {
      action.setLoop(LoopRepeat, Infinity);
      action.play();
      const capturePose = () => new Map(bones.map((bone) => [bone.name, {
        position: bone.position.clone(),
        quaternion: bone.quaternion.clone(),
      }]));
      mixer.setTime(0.001);
      root.updateMatrixWorld(true);
      const startPose = capturePose();
      mixer.setTime(Math.max(0, clip.duration - 0.001));
      root.updateMatrixWorld(true);
      let boundaryDelta = 0;
      for (const bone of bones) {
        const start = startPose.get(bone.name);
        if (!start) continue;
        boundaryDelta = Math.max(boundaryDelta,
          start.position.distanceTo(bone.position),
          start.quaternion.angleTo(bone.quaternion));
      }
      action.stop();
      mixer.setTime(0);
      results.push({
        name: clip.name,
        durationSeconds: clip.duration,
        changedBoneCount: 0,
        maxBoneDelta: 0,
        loopBoundaryDelta: boundaryDelta,
        maxSkinnedVertexDelta: 0,
        skinnedVertexCount: 0,
        finalPoseHoldDelta: null,
      });
    } else {
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
      mixer.setTime(clip.duration);
      root.updateMatrixWorld(true);
      const finalPose = new Map(bones.map((bone) => [bone.name, {
        position: bone.position.clone(),
        quaternion: bone.quaternion.clone(),
      }]));
      mixer.update(0.2);
      root.updateMatrixWorld(true);
      for (const bone of bones) {
        const final = finalPose.get(bone.name);
        if (!final) continue;
        finalPoseHoldDelta = Math.max(finalPoseHoldDelta ?? 0,
          final.position.distanceTo(bone.position),
          final.quaternion.angleTo(bone.quaternion));
      }
      action.stop();
      mixer.setTime(0);
    }
    action.reset().play();
    mixer.update(clip.duration * 0.25);
    root.updateMatrixWorld(true);
    for (const mesh of skinnedMeshes) mesh.skeleton.update();

    let changedBoneCount = 0;
    let maxBoneDelta = 0;
    for (const bone of bones) {
      const initial = before.get(bone.name);
      if (!initial) continue;
      const delta = Math.max(
        initial.position.distanceTo(bone.position),
        initial.quaternion.angleTo(bone.quaternion),
      );
      maxBoneDelta = Math.max(maxBoneDelta, delta);
      if (delta > 0.001) changedBoneCount += 1;
    }

    let maxSkinnedVertexDelta = 0;
    let skinnedVertexCount = 0;
    for (const mesh of skinnedMeshes) {
      const position = mesh.geometry.getAttribute('position');
      const initial = beforeSkinnedPositions.get(mesh);
      if (!initial) continue;
      skinnedVertexCount += position.count;
      for (let index = 0; index < position.count; index += 1) {
        mesh.getVertexPosition(index, scratch);
        const offset = index * 3;
        maxSkinnedVertexDelta = Math.max(maxSkinnedVertexDelta, Math.hypot(
          scratch.x - initial[offset],
          scratch.y - initial[offset + 1],
          scratch.z - initial[offset + 2],
        ));
      }
    }

    const measured: CharacterClipPlaybackResult = {
      name: clip.name,
      durationSeconds: clip.duration,
      changedBoneCount,
      maxBoneDelta,
      loopBoundaryDelta: results.find((result) => result.name === clip.name)?.loopBoundaryDelta ?? null,
      maxSkinnedVertexDelta,
      skinnedVertexCount,
      finalPoseHoldDelta,
    };
    const previous = results.findIndex((result) => result.name === clip.name);
    if (previous >= 0) results[previous] = measured;
    else results.push(measured);
    mixer.stopAllAction();
  }

  return results;
}
