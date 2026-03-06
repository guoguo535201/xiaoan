import * as faceapi from 'face-api.js';
import { FACE_DETECTION_OPTIONS, areModelsLoaded } from './faceApiLoader';

export interface FaceDetectionResult {
  detected: boolean;
  count: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  landmarks?: faceapi.FaceLandmarks68;
}

export async function detectFace(
  input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
): Promise<FaceDetectionResult> {
  if (!areModelsLoaded()) {
    return { detected: false, count: 0 };
  }

  try {
    const detections = await faceapi
      .detectAllFaces(input, FACE_DETECTION_OPTIONS)
      .withFaceLandmarks();

    if (detections.length === 0) {
      return { detected: false, count: 0 };
    }

    // Use the largest face (by area)
    const largestFace = detections.reduce((prev, current) => {
      const prevArea = prev.detection.box.width * prev.detection.box.height;
      const currentArea = current.detection.box.width * current.detection.box.height;
      return currentArea > prevArea ? current : prev;
    });

    const box = largestFace.detection.box;

    return {
      detected: true,
      count: detections.length,
      boundingBox: {
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
      },
      landmarks: largestFace.landmarks,
    };
  } catch (error) {
    console.error('Face detection error:', error);
    return { detected: false, count: 0 };
  }
}

export function drawFaceDetection(
  canvas: HTMLCanvasElement,
  result: FaceDetectionResult
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx || !result.boundingBox) return;

  ctx.strokeStyle = '#00ff00';
  ctx.lineWidth = 2;
  ctx.strokeRect(
    result.boundingBox.x,
    result.boundingBox.y,
    result.boundingBox.width,
    result.boundingBox.height
  );
}
