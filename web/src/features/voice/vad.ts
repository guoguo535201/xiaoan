export interface VADConfig {
  threshold: number; // Volume threshold (0-1)
  silenceDelay: number; // ms to wait after silence before stopping
  minSpeechDuration: number; // minimum ms of speech to trigger
}

export interface VADCallbacks {
  onSpeechStart?: () => void;
  onSpeechEnd?: () => void;
  onVolumeChange?: (volume: number) => void;
}

const DEFAULT_CONFIG: VADConfig = {
  threshold: 0.02,
  silenceDelay: 1500,
  minSpeechDuration: 300,
};

class VoiceActivityDetector {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private isRunning = false;
  private isSpeaking = false;
  private silenceTimer: NodeJS.Timeout | null = null;
  private speechStartTime = 0;

  async start(callbacks: VADCallbacks, config: Partial<VADConfig> = {}): Promise<void> {
    const cfg = { ...DEFAULT_CONFIG, ...config };

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioContext = new AudioContext();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;

      const source = this.audioContext.createMediaStreamSource(this.stream);
      source.connect(this.analyser);

      this.isRunning = true;
      this.detectActivity(callbacks, cfg);
    } catch (error) {
      throw new Error(`Failed to access microphone: ${error}`);
    }
  }

  private detectActivity(callbacks: VADCallbacks, config: VADConfig): void {
    if (!this.analyser || !this.isRunning) return;

    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(dataArray);

    // Calculate volume (RMS)
    const sum = dataArray.reduce((acc, val) => acc + val * val, 0);
    const volume = Math.sqrt(sum / dataArray.length) / 255;

    callbacks.onVolumeChange?.(volume);

    if (volume > config.threshold) {
      // Voice detected
      if (!this.isSpeaking) {
        this.speechStartTime = Date.now();
        this.isSpeaking = true;
        callbacks.onSpeechStart?.();
      }

      // Clear silence timer
      if (this.silenceTimer) {
        clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }
    } else if (this.isSpeaking) {
      // Silence detected after speaking
      if (!this.silenceTimer) {
        this.silenceTimer = setTimeout(() => {
          const speechDuration = Date.now() - this.speechStartTime;
          if (speechDuration >= config.minSpeechDuration) {
            callbacks.onSpeechEnd?.();
          }
          this.isSpeaking = false;
          this.silenceTimer = null;
        }, config.silenceDelay);
      }
    }

    // Continue detection loop
    if (this.isRunning) {
      requestAnimationFrame(() => this.detectActivity(callbacks, config));
    }
  }

  stop(): void {
    this.isRunning = false;
    this.isSpeaking = false;

    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }

    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    this.analyser = null;
  }

  getIsSpeaking(): boolean {
    return this.isSpeaking;
  }
}

export const vad = new VoiceActivityDetector();
