import { TTSCallbacks, webSpeechTTS } from './webSpeechTTS';

export interface EdgeTTSConfig {
  voice?: string;
  rate?: number; // -50% to +100%, default 0
  pitch?: string; // e.g., "+0Hz"
  volume?: string; // e.g., "+0%"
}

// 中文语音选项（映射到OpenAI TTS语音）
export const EDGE_TTS_VOICES = {
  // 女声
  'zh-CN-XiaoxiaoNeural': '晓晓（女，温柔）',
  'zh-CN-XiaoyiNeural': '晓依（女，活泼）',
  'zh-CN-XiaohanNeural': '晓涵（女，知性）',
  'zh-CN-XiaomengNeural': '晓梦（女，甜美）',
  // 男声
  'zh-CN-YunxiNeural': '云希（男，青年）',
  'zh-CN-YunjianNeural': '云健（男，播音）',
  'zh-CN-YunyangNeural': '云扬（男，新闻）',
};

export const DEFAULT_EDGE_VOICE = 'zh-CN-XiaoxiaoNeural';

class EdgeTTS {
  private currentAudio: HTMLAudioElement | null = null;
  private isSpeaking = false;

  async speak(
    text: string,
    config: EdgeTTSConfig = {},
    callbacks: TTSCallbacks = {}
  ): Promise<void> {
    this.stop();

    const voice = config.voice || DEFAULT_EDGE_VOICE;
    const rate = config.rate ?? 0;

    try {
      // 调用API获取音频
      const response = await fetch('/api/tts/edge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          voice,
          rate,
        }),
      });

      // 检查是否需要回退到浏览器TTS
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (data.fallback) {
          console.log('TTS API unavailable, falling back to Web Speech');
          this.fallbackToWebSpeech(text, callbacks);
          return;
        }
        throw new Error(`TTS API error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const data = await response.json();
        if (data.fallback) {
          console.log('TTS API returned fallback flag');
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
        // 回退到浏览器TTS
        console.log('Audio playback failed, falling back to Web Speech');
        this.fallbackToWebSpeech(text, callbacks);
      };

      await this.currentAudio.play();
    } catch (error) {
      console.error('Edge TTS error:', error);
      // 回退到浏览器TTS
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

export const edgeTTS = new EdgeTTS();
