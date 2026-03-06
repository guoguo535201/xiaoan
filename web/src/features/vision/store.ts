import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { loadFaceApiModels, areModelsLoaded } from './faceApiLoader';
import { cameraManager } from './camera';
import {
  detectExpression,
  ExpressionResult,
  FaceExpression,
  expressionToContextString,
} from './expressionRecognition';

interface VisionState {
  // Settings
  isEnabled: boolean;
  showPreview: boolean;

  // Status
  isModelLoaded: boolean;
  modelLoadProgress: number;
  isCameraRunning: boolean;
  cameraPermission: 'granted' | 'denied' | 'prompt';

  // Detection results
  faceDetected: boolean;
  currentExpression: FaceExpression | null;
  expressionConfidence: number;
  lastDetectionResult: ExpressionResult | null;

  // Actions
  setEnabled: (enabled: boolean) => void;
  setShowPreview: (show: boolean) => void;
  loadModels: () => Promise<void>;
  startCamera: (videoElement: HTMLVideoElement) => Promise<void>;
  stopCamera: () => void;
  detectFrame: (videoElement: HTMLVideoElement) => Promise<ExpressionResult | null>;
  getExpressionContext: () => string;
  requestCameraPermission: () => Promise<boolean>;
}

export const useVisionStore = create<VisionState>()(
  persist(
    (set, get) => ({
      // Default settings
      isEnabled: false,
      showPreview: true,

      // Status
      isModelLoaded: false,
      modelLoadProgress: 0,
      isCameraRunning: false,
      cameraPermission: 'prompt',

      // Detection
      faceDetected: false,
      currentExpression: null,
      expressionConfidence: 0,
      lastDetectionResult: null,

      setEnabled: (enabled) => {
        set({ isEnabled: enabled });
        if (!enabled) {
          get().stopCamera();
        }
      },

      setShowPreview: (show) => {
        set({ showPreview: show });
      },

      loadModels: async () => {
        if (areModelsLoaded()) {
          set({ isModelLoaded: true, modelLoadProgress: 100 });
          return;
        }

        try {
          await loadFaceApiModels((progress) => {
            set({ modelLoadProgress: progress });
          });
          set({ isModelLoaded: true });
        } catch (error) {
          console.error('Failed to load face-api models:', error);
        }
      },

      startCamera: async (videoElement) => {
        try {
          await cameraManager.start(videoElement);
          set({ isCameraRunning: true, cameraPermission: 'granted' });
        } catch (error) {
          set({ cameraPermission: 'denied' });
          throw error;
        }
      },

      stopCamera: () => {
        cameraManager.stop();
        set({
          isCameraRunning: false,
          faceDetected: false,
          currentExpression: null,
        });
      },

      detectFrame: async (videoElement) => {
        if (!get().isEnabled || !get().isModelLoaded) {
          return null;
        }

        try {
          const result = await detectExpression(videoElement);

          if (result) {
            set({
              faceDetected: true,
              currentExpression: result.expression,
              expressionConfidence: result.confidence,
              lastDetectionResult: result,
            });
          } else {
            set({ faceDetected: false });
          }

          return result;
        } catch (error) {
          console.error('Detection error:', error);
          return null;
        }
      },

      getExpressionContext: () => {
        const { lastDetectionResult, faceDetected } = get();
        if (!faceDetected || !lastDetectionResult) {
          return '';
        }
        return expressionToContextString(lastDetectionResult);
      },

      requestCameraPermission: async () => {
        const granted = await cameraManager.requestPermission();
        set({ cameraPermission: granted ? 'granted' : 'denied' });
        return granted;
      },
    }),
    {
      name: 'vision-store',
      partialize: (state) => ({
        isEnabled: state.isEnabled,
        showPreview: state.showPreview,
      }),
    }
  )
);
