import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMLoaderPlugin } from '@pixiv/three-vrm';

export interface VRMLoadProgress {
  loaded: number;
  total: number;
  percent: number;
}

export type VRMLoadProgressCallback = (progress: VRMLoadProgress) => void;

export async function loadVRM(
  url: string,
  onProgress?: VRMLoadProgressCallback
): Promise<VRM> {
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const vrm = gltf.userData.vrm as VRM;
        if (!vrm) {
          reject(new Error('Failed to load VRM: No VRM data found'));
          return;
        }

        // VRM 0.x models face backward by default, need to rotate 180 degrees
        // VRM 1.0 models face forward by default
        // We rotate by Math.PI to make the model face the camera
        vrm.scene.rotation.y = Math.PI;

        resolve(vrm);
      },
      (progress) => {
        if (onProgress && progress.total > 0) {
          onProgress({
            loaded: progress.loaded,
            total: progress.total,
            percent: Math.round((progress.loaded / progress.total) * 100),
          });
        }
      },
      (error) => {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    );
  });
}

export function disposeVRM(vrm: VRM): void {
  vrm.scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      if (object.geometry) {
        object.geometry.dispose();
      }
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach((material) => material.dispose());
        } else {
          object.material.dispose();
        }
      }
    }
  });
}
