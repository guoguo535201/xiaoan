'use client';

import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { VRM } from '@pixiv/three-vrm';
import * as THREE from 'three';
import { loadVRM, VRMLoadProgress } from '@/lib/vrm/loader';
import { useExpressionController } from '@/lib/vrm/expression';
import { useLipSync } from '@/lib/vrm/lipSync';
import { useIdleAnimation } from '@/lib/vrm/idleAnimation';

interface VRMAvatarSceneProps {
  vrm: VRM;
  emotion?: string;
  isSpeaking?: boolean;
  audioData?: Float32Array;
}

// Component to auto-adjust camera based on model bounds
function CameraController({ vrm }: { vrm: VRM }) {
  const { camera } = useThree();

  useEffect(() => {
    // Calculate model bounding box
    const box = new THREE.Box3().setFromObject(vrm.scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // Calculate optimal camera position based on model height
    const modelHeight = size.y;
    const headY = center.y + modelHeight * 0.35; // Approximate head position

    // Position camera to frame the upper body/head
    const distance = Math.max(1.2, modelHeight * 0.8);
    camera.position.set(0, headY, distance);
    camera.lookAt(0, headY, 0);

    console.log('Model bounds:', { height: modelHeight, headY, distance });
  }, [vrm, camera]);

  return null;
}

// Adaptive OrbitControls that adjusts to model bounds
function AdaptiveOrbitControls({ vrm }: { vrm: VRM }) {
  const targetY = useMemo(() => {
    const box = new THREE.Box3().setFromObject(vrm.scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    return center.y + size.y * 0.35;
  }, [vrm]);

  return (
    <OrbitControls
      target={[0, targetY, 0]}
      enablePan={false}
      minDistance={0.5}
      maxDistance={3}
      minPolarAngle={Math.PI / 4}
      maxPolarAngle={Math.PI / 2}
    />
  );
}

function VRMAvatarScene({ vrm, emotion, isSpeaking, audioData }: VRMAvatarSceneProps) {
  const { scene } = useThree();
  const vrmRef = useRef<VRM>(vrm);

  useExpressionController(vrmRef, emotion);
  useLipSync(vrmRef, isSpeaking, audioData);
  useIdleAnimation(vrmRef);

  useEffect(() => {
    vrmRef.current = vrm;
    scene.add(vrm.scene);

    return () => {
      scene.remove(vrm.scene);
    };
  }, [vrm, scene]);

  useFrame((_, delta) => {
    if (vrmRef.current) {
      vrmRef.current.update(delta);
    }
  });

  return <CameraController vrm={vrm} />;
}

interface VRMAvatarProps {
  modelUrl: string;
  emotion?: string;
  isSpeaking?: boolean;
  audioData?: Float32Array;
  onLoadProgress?: (progress: VRMLoadProgress) => void;
  onLoadComplete?: () => void;
  onLoadError?: (error: Error) => void;
  className?: string;
}

export function VRMAvatar({
  modelUrl,
  emotion = 'neutral',
  isSpeaking = false,
  audioData,
  onLoadProgress,
  onLoadComplete,
  onLoadError,
  className,
}: VRMAvatarProps) {
  const [vrm, setVrm] = useState<VRM | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);

  const loadModel = useCallback(async () => {
    console.log('VRMAvatar: Loading model from URL:', modelUrl);
    try {
      setIsLoading(true);
      setError(null);
      setLoadProgress(0);

      const loadedVrm = await loadVRM(modelUrl, (progress) => {
        setLoadProgress(progress.percent);
        onLoadProgress?.(progress);
      });
      console.log('VRMAvatar: Model loaded successfully');
      setVrm(loadedVrm);
      setIsLoading(false);
      onLoadComplete?.();
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('VRMAvatar: Failed to load model:', error.message);
      setError(error);
      setIsLoading(false);
      onLoadError?.(error);
    }
  }, [modelUrl, onLoadProgress, onLoadComplete, onLoadError]);

  useEffect(() => {
    console.log('VRMAvatar: modelUrl changed to:', modelUrl);
    loadModel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelUrl]);

  // 加载中状态
  if (isLoading && !error && !vrm) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-b from-blue-50 to-blue-100 ${className}`}>
        <div className="text-center p-6">
          {/* 加载动画 */}
          <div className="w-24 h-24 mx-auto mb-4 relative">
            <div className="absolute inset-0 rounded-full border-4 border-blue-200"></div>
            <div
              className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"
            ></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-blue-600 font-semibold">{loadProgress}%</span>
            </div>
          </div>
          <p className="text-gray-600">正在加载3D模型...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-b from-blue-50 to-blue-100 ${className}`}>
        <div className="text-center p-6 max-w-md">
          {/* 占位符头像 */}
          <div className="w-32 h-32 mx-auto mb-4 rounded-full bg-gradient-to-br from-blue-200 to-blue-300 flex items-center justify-center shadow-lg">
            <svg className="w-16 h-16 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/>
            </svg>
          </div>

          <h3 className="text-lg font-semibold text-gray-800 mb-2">需要VRM模型</h3>
          <p className="text-gray-600 text-sm mb-4">
            请下载VRM模型并放置到 <code className="bg-gray-200 px-1 rounded">public/models/default.vrm</code>
          </p>

          <div className="text-left bg-white rounded-lg p-4 shadow-sm mb-4">
            <p className="text-sm font-medium text-gray-700 mb-2">推荐下载地址：</p>
            <ul className="text-xs text-gray-600 space-y-1">
              <li>• <a href="https://hub.vroid.com/" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">VRoid Hub</a> (免费模型)</li>
              <li>• <a href="https://github.com/madjin/vrm-samples" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">GitHub VRM Samples</a></li>
            </ul>
          </div>

          <button
            onClick={loadModel}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <Canvas
        camera={{ position: [0, 1.5, 1.5], fov: 30 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[1, 1, 1]} intensity={0.8} />
        <directionalLight position={[-1, 1, -1]} intensity={0.4} />

        {vrm && (
          <>
            <VRMAvatarScene
              vrm={vrm}
              emotion={emotion}
              isSpeaking={isSpeaking}
              audioData={audioData}
            />
            <AdaptiveOrbitControls vrm={vrm} />
          </>
        )}
      </Canvas>
    </div>
  );
}

export default VRMAvatar;
