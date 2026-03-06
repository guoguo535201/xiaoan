import { TTSCallbacks, webSpeechTTS } from './webSpeechTTS';

export interface BytedanceTTSConfig {
  voice?: string;
  rate?: number;    // 0.5 - 2.0, default 1
  pitch?: number;   // 0.5 - 2.0, default 1
  volume?: number;  // 0.5 - 2.0, default 1
}

// 火山引擎语音选项
export const BYTEDANCE_TTS_VOICES = {
  // 推荐用于心理支持的语音
  'zh_female_yuanqinvyou_moon_bigtts': '元气女友（推荐）',
  // 女声
  'zh_female_tianmei_moon_bigtts': '甜美女声',
  'zh_female_qingxin_moon_bigtts': '清新女声',
  'zh_female_wanwan_moon_bigtts': '温婉女声',
  'zh_female_wenrou_moon_bigtts': '温柔女声',
  // 男声
  'zh_male_yangguang_moon_bigtts': '阳光男声',
  'zh_male_chunhou_moon_bigtts': '醇厚男声',
  'zh_male_wenhe_moon_bigtts': '温和男声',
};

export const DEFAULT_BYTEDANCE_VOICE = 'zh_female_yuanqinvyou_moon_bigtts';

class BytedanceTTS {
  private currentAudio: HTMLAudioElement | null = null;
  private isSpeaking = false;

  async speak(
    text: string,
    config: BytedanceTTSConfig = {},
    callbacks: TTSCallbacks = {}
  ): Promise<void> {
    this.stop();

    const voice = config.voice || DEFAULT_BYTEDANCE_VOICE;
    const rate = config.rate ?? 1;
    const pitch = config.pitch ?? 1;
    const volume = config.volume ?? 1;

    try {
      const response = await fetch('/api/tts/bytedance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          voice,
          rate,
          pitch,
          volume,
        }),
      });

      // 检查是否需要回退
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (data.fallback) {
          console.log('Bytedance TTS unavailable, falling back to Web Speech');
          this.fallbackToWebSpeech(text, callbacks);
          return;
        }
        throw new Error(`Bytedance TTS API error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const data = await response.json();
        if (data.fallback) {
          console.log('Bytedance TTS returned fallback flag');
          this.fallbackToWebSpeech(text, callbacks);
          return;
        }
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);

      this.currentAudio = new Audio(audioUrl);

      this.currentAudio.onplay = () => {
        this.isSpeaking = true;
        callbacks.onStart?.();
      };

      this.currentAudio.onended = () => {
        this.isSpeaking = false;
        this.cleanup();
        callbacks.onEnd?.();
      };

      this.currentAudio.onerror = () => {
        this.isSpeaking = false;
        this.cleanup();
        console.log('Audio playback failed, falling back to Web Speech');
        this.fallbackToWebSpeech(text, callbacks);
      };

      await this.currentAudio.play();
    } catch (error) {
      console.error('Bytedance TTS error:', error);
      this.fallbackToWebSpeech(text, callbacks);
    }
  }

  private fallbackToWebSpeech(text: string, callbacks: TTSCallbacks): void {
    this.isSpeaking = false;
    webSpeechTTS.speak(
      text,
      {
        rate: 1,
        pitch: 1,
        volume: 1,
        lang: 'zh-CN',
      },
      {
        onStart: () => {
          this.isSpeaking = true;
          callbacks.onStart?.();
        },
        onEnd: () => {
          this.isSpeaking = false;
          callbacks.onEnd?.();
        },
        onError: callbacks.onError,
      }
    );
  }

  stop(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.cleanup();
    }
    webSpeechTTS.stop();
    this.isSpeaking = false;
  }

  private cleanup(): void {
    if (this.currentAudio) {
      const src = this.currentAudio.src;
      this.currentAudio = null;
      if (src.startsWith('blob:')) {
        URL.revokeObjectURL(src);
      }
    }
  }

  getIsSpeaking(): boolean {
    return this.isSpeaking;
  }
}

export const bytedanceTTS = new BytedanceTTS();
