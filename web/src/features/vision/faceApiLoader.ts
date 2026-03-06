import * as faceapi from 'face-api.js';

let modelsLoaded = false;
let loadProgress = 0;

export async function loadFaceApiModels(
  onProgress?: (progress: number) => void
): Promise<void> {
  if (modelsLoaded) return;

  const MODEL_URL = '/models/face-api';

  try {
    // Load models sequentially and track progress
    onProgress?.(0);

    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    onProgress?.(33);
    loadProgress = 33;

    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
    onProgress?.(66);
    loadProgress = 66;

    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    onProgress?.(100);
    loadProgress = 100;

    modelsLoaded = true;
  } catch (error) {
    throw new Error(`Failed to load face-api models: ${error}`);
  }
}

export function areModelsLoaded(): boolean {
  return modelsLoaded;
}

export function getLoadProgress(): number {
  return loadProgress;
}

// Face detection options
export const FACE_DETECTION_OPTIONS = new faceapi.TinyFaceDetectorOptions({
  inputSize: 224,
  scoreThreshold: 0.5,
});
