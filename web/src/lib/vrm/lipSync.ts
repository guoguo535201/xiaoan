import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { VRM, VRMExpressionPresetName } from '@pixiv/three-vrm';

// All possible viseme/mouth expressions (VRM 0.x and 1.0)
const ALL_MOUTH_EXPRESSIONS = [
  'aa', 'ih', 'ou', 'ee', 'oh',  // Standard VRM
  'a', 'i', 'u', 'e', 'o',       // Alternative names
  'A', 'I', 'U', 'E', 'O',       // Uppercase
  'Fcl_MTH_A', 'Fcl_MTH_I', 'Fcl_MTH_U', 'Fcl_MTH_E', 'Fcl_MTH_O', // VRoid format
];

interface LipSyncState {
  currentVisemeIndex: number;
  targetWeight: number;
  currentWeight: number;
  time: number;
  availableVisemes: string[];
  lastSpeakingState: boolean;
}

const TRANSITION_SPEED = 12;
const VISEME_CHANGE_INTERVAL = 0.08; // seconds - faster mouth movement

export function useLipSync(
  vrmRef: React.MutableRefObject<VRM | null>,
  isSpeaking: boolean = false,
  audioData?: Float32Array
) {
  const stateRef = useRef<LipSyncState>({
    currentVisemeIndex: 0,
    targetWeight: 0,
    currentWeight: 0,
    time: 0,
    availableVisemes: [],
    lastSpeakingState: false,
  });
  const initializedRef = useRef(false);
  // Use ref to track the latest isSpeaking value to avoid stale closure
  const isSpeakingRef = useRef(isSpeaking);

  // Update isSpeaking ref when prop changes
  useEffect(() => {
    const wasSpeak = isSpeakingRef.current;
    isSpeakingRef.current = isSpeaking;

    // When speaking stops, immediately close mouth
    if (wasSpeak && !isSpeaking) {
      console.log('LipSync: Speaking stopped, closing mouth');
      const vrm = vrmRef.current;
      if (vrm?.expressionManager) {
        stateRef.current.targetWeight = 0;
        stateRef.current.currentWeight = 0;
        stateRef.current.availableVisemes.forEach((viseme) => {
          try {
            vrm.expressionManager?.setValue(viseme as VRMExpressionPresetName, 0);
          } catch {
            // Ignore errors
          }
        });
      }
    }
  }, [isSpeaking, vrmRef]);

  // Detect available visemes when VRM loads
  useEffect(() => {
    const vrm = vrmRef.current;
    if (!vrm?.expressionManager || initializedRef.current) return;

    const availableExpressions = vrm.expressionManager.expressions?.map(e => e.expressionName) || [];

    // Find which mouth expressions are available
    const availableVisemes = ALL_MOUTH_EXPRESSIONS.filter(v =>
      availableExpressions.includes(v)
    );

    if (availableVisemes.length > 0) {
      stateRef.current.availableVisemes = availableVisemes;
      console.log('LipSync: Available visemes:', availableVisemes);
      initializedRef.current = true;
    } else {
      console.log('LipSync: No viseme expressions found in model');
    }
  }, [vrmRef.current]);

  useFrame((_, delta) => {
    const vrm = vrmRef.current;
    if (!vrm?.expressionManager) return;

    const state = stateRef.current;
    state.time += delta;

    // Use ref value instead of closure value
    const currentlySpeaking = isSpeakingRef.current;
    const wasSpeaking = state.lastSpeakingState;
    state.lastSpeakingState = currentlySpeaking;

    // Reset when starting to speak
    if (currentlySpeaking && !wasSpeaking) {
      state.currentVisemeIndex = 0;
      state.time = 0;
      console.log('LipSync: Started speaking');
    }

    // When stopped speaking, close mouth (redundant safety check)
    if (!currentlySpeaking && wasSpeaking) {
      state.targetWeight = 0;
      state.currentWeight = 0;
      state.availableVisemes.forEach((viseme) => {
        try {
          vrm.expressionManager?.setValue(viseme as VRMExpressionPresetName, 0);
        } catch {
          // Ignore errors
        }
      });
      console.log('LipSync: Stopped speaking, mouth closed');
      return;
    }

    // If not speaking, ensure mouth is closed
    if (!currentlySpeaking) {
      if (state.currentWeight > 0.01) {
        state.targetWeight = 0;
        state.currentWeight = Math.max(0, state.currentWeight - TRANSITION_SPEED * delta);
        state.availableVisemes.forEach((viseme) => {
          try {
            vrm.expressionManager?.setValue(viseme as VRMExpressionPresetName, 0);
          } catch {
            // Ignore errors
          }
        });
      }
      return;
    }

    if (state.availableVisemes.length > 0) {
      // Calculate target weight from audio data or use default
      if (audioData && audioData.length > 0) {
        const amplitude = calculateAmplitude(audioData);
        state.targetWeight = Math.min(1, amplitude * 2.5);
      } else {
        // Simulate natural lip movement without audio data
        const variation = Math.sin(state.time * 15) * 0.3 + Math.sin(state.time * 8) * 0.2;
        state.targetWeight = 0.5 + variation;
      }

      // Change viseme periodically for more natural movement
      if (state.time > VISEME_CHANGE_INTERVAL) {
        state.time = 0;
        // Random next viseme for natural variation
        state.currentVisemeIndex = Math.floor(Math.random() * state.availableVisemes.length);
      }
    }

    // Smooth transition
    if (Math.abs(state.currentWeight - state.targetWeight) > 0.01) {
      const diff = state.targetWeight - state.currentWeight;
      const change = Math.sign(diff) * Math.min(Math.abs(diff), TRANSITION_SPEED * delta);
      state.currentWeight += change;
    } else {
      state.currentWeight = state.targetWeight;
    }

    // Reset all mouth expressions first
    state.availableVisemes.forEach((viseme) => {
      try {
        vrm.expressionManager?.setValue(viseme as VRMExpressionPresetName, 0);
      } catch {
        // Ignore errors
      }
    });

    // Apply current viseme with weight only if speaking
    if (state.currentWeight > 0.01 && state.availableVisemes.length > 0) {
      const viseme = state.availableVisemes[state.currentVisemeIndex];
      try {
        vrm.expressionManager?.setValue(viseme as VRMExpressionPresetName, state.currentWeight);
      } catch {
        // Ignore errors
      }
    }
  });
}

function calculateAmplitude(audioData: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < audioData.length; i++) {
    sum += Math.abs(audioData[i]);
  }
  return sum / audioData.length;
}

// Utility to analyze audio and extract viseme data
export function analyzeAudioForLipSync(analyser: AnalyserNode): Float32Array {
  const dataArray = new Float32Array(analyser.frequencyBinCount);
  analyser.getFloatTimeDomainData(dataArray);
  return dataArray;
}

export function createAudioAnalyser(audioContext: AudioContext): AnalyserNode {
  const analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.5;
  return analyser;
}
