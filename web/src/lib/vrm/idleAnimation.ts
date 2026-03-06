import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { VRM } from '@pixiv/three-vrm';

interface IdleAnimationState {
  blinkTimer: number;
  nextBlinkTime: number;
  isBlinking: boolean;
  blinkProgress: number;
  breathTimer: number;
}

const BLINK_DURATION = 0.15; // seconds
const MIN_BLINK_INTERVAL = 2;
const MAX_BLINK_INTERVAL = 5;
const BREATH_CYCLE = 4; // seconds per breath cycle

function getRandomBlinkInterval(): number {
  return MIN_BLINK_INTERVAL + Math.random() * (MAX_BLINK_INTERVAL - MIN_BLINK_INTERVAL);
}

export function useIdleAnimation(vrmRef: React.MutableRefObject<VRM | null>) {
  const stateRef = useRef<IdleAnimationState>({
    blinkTimer: 0,
    nextBlinkTime: getRandomBlinkInterval(),
    isBlinking: false,
    blinkProgress: 0,
    breathTimer: 0,
  });

  useFrame((_, delta) => {
    const vrm = vrmRef.current;
    if (!vrm) return;

    const state = stateRef.current;

    // Update blink animation
    updateBlink(vrm, state, delta);

    // Update breathing animation
    updateBreathing(vrm, state, delta);
  });
}

function updateBlink(vrm: VRM, state: IdleAnimationState, delta: number): void {
  state.blinkTimer += delta;

  if (!state.isBlinking) {
    // Check if it's time to blink
    if (state.blinkTimer >= state.nextBlinkTime) {
      state.isBlinking = true;
      state.blinkProgress = 0;
      state.blinkTimer = 0;
      state.nextBlinkTime = getRandomBlinkInterval();
    }
  } else {
    // Animate blink
    state.blinkProgress += delta / BLINK_DURATION;

    if (state.blinkProgress >= 1) {
      state.isBlinking = false;
      state.blinkProgress = 0;
      vrm.expressionManager?.setValue('blink', 0);
    } else {
      // Ease in-out for natural blink
      const blinkWeight = calculateBlinkWeight(state.blinkProgress);
      vrm.expressionManager?.setValue('blink', blinkWeight);
    }
  }
}

function calculateBlinkWeight(progress: number): number {
  // Fast close, slower open
  if (progress < 0.3) {
    // Closing eyes (fast)
    return easeInQuad(progress / 0.3);
  } else {
    // Opening eyes (slower)
    return 1 - easeOutQuad((progress - 0.3) / 0.7);
  }
}

function easeInQuad(t: number): number {
  return t * t;
}

function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function updateBreathing(vrm: VRM, state: IdleAnimationState, delta: number): void {
  state.breathTimer += delta;

  // Calculate breath phase (0 to 2π)
  const breathPhase = (state.breathTimer / BREATH_CYCLE) * Math.PI * 2;

  // Subtle chest movement using spine bone if available
  const spine = vrm.humanoid?.getNormalizedBoneNode('spine');
  if (spine) {
    // Very subtle rotation for breathing effect
    const breathAmount = Math.sin(breathPhase) * 0.01;
    spine.rotation.x = breathAmount;
  }

  // Reset timer to prevent overflow
  if (state.breathTimer > BREATH_CYCLE) {
    state.breathTimer -= BREATH_CYCLE;
  }
}

// Additional idle movements that can be enabled
export function addSubtleHeadMovement(vrm: VRM, time: number): void {
  const head = vrm.humanoid?.getNormalizedBoneNode('head');
  if (head) {
    // Very subtle random head movement
    head.rotation.y = Math.sin(time * 0.5) * 0.02;
    head.rotation.x = Math.sin(time * 0.3) * 0.01;
  }
}
