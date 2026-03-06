import { TTSCallbacks } from './webSpeechTTS';

interface ElevenLabsConfig {
  apiKey: string;
  voiceId?: string;
  modelId?: string;
  stability?: number;
  similarityBoost?: number;
}

const DEFAULT_VOICE_ID = '21m00Tcm4TlvDq8ikWAM'; // Rachel - a friendly voice
const DEFAULT_MODEL_ID = 'eleven_multilingual_v2';

class ElevenLabsTTS {
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private isSpeaking = false;

  async speak(
    text: string,
    config: ElevenLabsConfig,
    callbacks: TTSCallbacks = {}
  ): Promise<void> {
    const voiceId = config.voiceId || DEFAULT_VOICE_ID;
    const modelId = config.modelId || DEFAULT_MODEL_ID;

    try {
      callbacks.onStart?.();
      this.isSpeaking = true;

      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': config.apiKey,
          },
          body: JSON.stringify({
            text,
            model_id: modelId,
            voice_settings: {
              stability: config.stability ?? 0.5,
              similarity_boost: config.similarityBoost ?? 0.75,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`ElevenLabs API error: ${response.status}`);
      }

      const audioData = await response.arrayBuffer();
      await this.playAudio(audioData, callbacks);
    } catch (error) {
      this.isSpeaking = false;
      callbacks.onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private async playAudio(
    audioData: ArrayBuffer,
    callbacks: TTSCallbacks
  ): Promise<void> {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }

    const audioBuffer = await this.audioContext.decodeAudioData(audioData);
    this.currentSource = this.audioContext.createBufferSource();
    this.currentSource.buffer = audioBuffer;
    this.currentSource.connect(this.audioContext.destination);

    this.currentSource.onended = () => {
      this.isSpeaking = false;
      this.currentSource = null;
      callbacks.onEnd?.();
    };

    this.currentSource.start();
  }

  stop(): void {
    if (this.currentSource) {
      this.currentSource.stop();
      this.currentSource = null;
    }
    this.isSpeaking = false;
  }

  getIsSpeaking(): boolean {
    return this.isSpeaking;
  }

  async getVoices(apiKey: string): Promise<Array<{ voice_id: string; name: string }>> {
    try {
      const response = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: { 'xi-api-key': apiKey },
      });

      if (!response.ok) return [];

      const data = await response.json();
      return data.voices || [];
    } catch {
      return [];
    }
  }
}

export const elevenLabsTTS = new ElevenLabsTTS();
