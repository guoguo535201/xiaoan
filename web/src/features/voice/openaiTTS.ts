import OpenAI from 'openai';
import { TTSCallbacks } from './webSpeechTTS';

export type OpenAIVoice = 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';

interface OpenAITTSConfig {
  apiKey: string;
  voice?: OpenAIVoice;
  model?: 'tts-1' | 'tts-1-hd';
  speed?: number; // 0.25 - 4.0
}

class OpenAITTS {
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private isSpeaking = false;

  async speak(
    text: string,
    config: OpenAITTSConfig,
    callbacks: TTSCallbacks = {}
  ): Promise<void> {
    const client = new OpenAI({
      apiKey: config.apiKey,
      dangerouslyAllowBrowser: true,
    });

    try {
      callbacks.onStart?.();
      this.isSpeaking = true;

      const response = await client.audio.speech.create({
        model: config.model || 'tts-1',
        voice: config.voice || 'nova',
        input: text,
        speed: config.speed || 1.0,
      });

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

  getAvailableVoices(): Array<{ id: OpenAIVoice; name: string; description: string }> {
    return [
      { id: 'alloy', name: 'Alloy', description: '中性、平衡' },
      { id: 'echo', name: 'Echo', description: '男性、沉稳' },
      { id: 'fable', name: 'Fable', description: '英式、温暖' },
      { id: 'onyx', name: 'Onyx', description: '男性、深沉' },
      { id: 'nova', name: 'Nova', description: '女性、友好' },
      { id: 'shimmer', name: 'Shimmer', description: '女性、柔和' },
    ];
  }
}

export const openaiTTS = new OpenAITTS();
