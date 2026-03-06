'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { useVisionStore } from '@/features/vision/store';
import { FaceExpression } from '@/features/vision/expressionRecognition';

interface FaceCaptureProps {
  onExpressionChange?: (expression: FaceExpression | null) => void;
  isEnabled: boolean;
  showPreview?: boolean;
}

export function FaceCapture({
  onExpressionChange,
  isEnabled,
  showPreview = true,
}: FaceCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const animationRef = useRef<number | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const initializingRef = useRef(false);

  const visionStore = useVisionStore();

  // Initialize models and camera
  const initialize = useCallback(async () => {
    if (!videoRef.current || initializingRef.current) return;

    initializingRef.current = true;
    setIsInitializing(true);
    setInitError(null);

    try {
      // Load models if not loaded
      if (!visionStore.isModelLoaded) {
        console.log('FaceCapture: Loading face-api models...');
        await Promise.race([
          visionStore.loadModels(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('模型加载超时')), 30000))
        ]);
      }

      // Start camera
      console.log('FaceCapture: Starting camera...');
      await Promise.race([
        visionStore.startCamera(videoRef.current),
        new Promise((_, reject) => setTimeout(() => reject(new Error('摄像头启动超时')), 10000))
      ]);

      // Enable detection
      visionStore.setEnabled(true);

      console.log('FaceCapture: Initialized successfully');
    } catch (error) {
      console.error('FaceCapture: Initialization failed:', error);
      setInitError(error instanceof Error ? error.message : '初始化失败');
    } finally {
      initializingRef.current = false;
      setIsInitializing(false);
    }
  }, [visionStore]);

  // Detection loop
  const detectLoop = useCallback(async () => {
    if (!videoRef.current || !visionStore.isEnabled || !visionStore.isCameraRunning) {
      return;
    }

    const result = await visionStore.detectFrame(videoRef.current);

    if (result) {
      onExpressionChange?.(result.expression);
    } else {
      onExpressionChange?.(null);
    }

    // Continue loop
    animationRef.current = requestAnimationFrame(() => {
      // Throttle detection to ~10fps for performance
      setTimeout(detectLoop, 100);
    });
  }, [visionStore, onExpressionChange]);

  // Start/stop based on isEnabled prop
  useEffect(() => {
    if (isEnabled) {
      initialize();
    } else {
      visionStore.stopCamera();
      visionStore.setEnabled(false);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      initializingRef.current = false;
      setIsInitializing(false);
      setInitError(null);
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isEnabled, initialize, visionStore]);

  // Start detection loop when camera is running
  useEffect(() => {
    if (visionStore.isCameraRunning && visionStore.isEnabled) {
      detectLoop();
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [visionStore.isCameraRunning, visionStore.isEnabled, detectLoop]);

  if (!isEnabled) {
    return null;
  }

  // 显示错误状态
  if (initError) {
    return (
      <div className={`relative ${showPreview ? '' : 'sr-only'}`}>
        <div className="relative rounded-xl overflow-hidden bg-red-900 shadow-lg w-32 h-24 flex items-center justify-center">
          <div className="text-white text-xs text-center p-2">
            {initError}
            <button
              onClick={() => {
                setInitError(null);
                initialize();
              }}
              className="block mt-1 text-blue-300 underline"
            >
              重试
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${showPreview ? '' : 'sr-only'}`}>
      {/* Video preview */}
      <div className="relative rounded-xl overflow-hidden bg-black shadow-lg">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-32 h-24 object-cover transform -scale-x-100"
        />

        {/* Loading overlay */}
        {(isInitializing || (!visionStore.isModelLoaded && !visionStore.isCameraRunning)) && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <div className="text-white text-xs text-center">
              {!visionStore.isModelLoaded
                ? `加载模型 ${visionStore.modelLoadProgress}%`
                : '启动摄像头...'}
            </div>
          </div>
        )}

        {/* Expression indicator */}
        {visionStore.faceDetected && visionStore.currentExpression && (
          <div className="absolute bottom-1 left-1 right-1">
            <div className="bg-black/60 rounded px-1.5 py-0.5 text-xs text-white text-center">
              {getExpressionEmoji(visionStore.currentExpression)}{' '}
              {getExpressionLabel(visionStore.currentExpression)}
            </div>
          </div>
        )}

        {/* No face detected */}
        {!visionStore.faceDetected && visionStore.isCameraRunning && !isInitializing && (
          <div className="absolute bottom-1 left-1 right-1">
            <div className="bg-black/60 rounded px-1.5 py-0.5 text-xs text-white text-center">
              未检测到人脸
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function getExpressionEmoji(expression: FaceExpression): string {
  const emojis: Record<FaceExpression, string> = {
    neutral: '😐',
    happy: '😊',
    sad: '😢',
    angry: '😠',
    fearful: '😨',
    disgusted: '😖',
    surprised: '😮',
  };
  return emojis[expression] || '😐';
}

function getExpressionLabel(expression: FaceExpression): string {
  const labels: Record<FaceExpression, string> = {
    neutral: '平静',
    happy: '开心',
    sad: '难过',
    angry: '生气',
    fearful: '担忧',
    disgusted: '不适',
    surprised: '惊讶',
  };
  return labels[expression] || '平静';
}

export default FaceCapture;
