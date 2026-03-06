import { TTSCallbacks, webSpeechTTS } from './webSpeechTTS';

export interface AzureTTSConfig {
  voice?: string;
  rate?: number;    // -50 to +100, default 0
  pitch?: number;   // -50 to +50, default 0
  style?: string;   // cheerful, sad, gentle, serious, friendly, etc.
}

// Azure 神经网络语音选项（中文）
export const AZURE_TTS_VOICES = {
  // 女声 - 更适合心理支持场景
  'zh-CN-XiaoxiaoNeural': '晓晓（温柔甜美）',
  'zh-CN-XiaomengNeural': '晓梦（温暖治愈）',
  'zh-CN-XiaomoNeural': '晓墨（情感丰富）',
  'zh-CN-XiaohanNeural': '晓涵（知性优雅）',
  'zh-CN-XiaoxuanNeural': '晓萱（自然流畅）',
  'zh-CN-XiaoyiNeural': '晓依（活泼可爱）',
  // 男声
  'zh-CN-YunxiNeural': '云希（阳光青年）',
  'zh-CN-YunhaoNeural': '云皓（自然亲切）',
  'zh-CN-YunfengNeural': '云枫（温暖磁性）',
  'zh-CN-YunjianNeural': '云健（标准播音）',
};

// 推荐用于心理支持的语音
export const RECOMMENDED_VOICES = [
  'zh-CN-XiaoxiaoNeural',  // 最自然，适合日常对话
  'zh-CN-XiaomengNeural',  // 温暖治愈，适合心理支持
  'zh-CN-XiaomoNeural',    // 情感丰富，适合共情
  'zh-CN-YunhaoNeural',    // 男声自然亲切
];

export const DEFAULT_AZURE_VOICE = 'zh-CN-XiaoxiaoNeural';

// 语音风格（部分语音支持）
export const VOICE_STYLES = {
  'gentle': '温柔',
  'friendly': '友好',
  'cheerful': '愉快',
  'sad': '悲伤',
  'serious': '严肃',
  'affectionate': '深情',
  'calm': '平静',
  'empathetic': '共情',
};

class AzureTTS {
  private currentAudio: HTMLAudioElement | null = null;
  private isSpeaking = false;

  async speak(
    text: string,
    config: AzureTTSConfig = {},
    callbacks: TTSCallbacks = {}
  ): Promise<void> {
    this.stop();

    const voice = config.voice || DEFAULT_AZURE_VOICE;
    const rate = config.rate ?? 0;
    const pitch = config.pitch ?? 0;
    const style = config.style;

    try {
      const response = await fetch('/api/tts/azure', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          voice,
          rate,
          pitch,
          style,
        }),
      });

      // 检查是否需要回退
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (data.fallback) {
          console.log('Azure TTS unavailable, falling back to Web Speech');
          this.fallbackToWebSpeech(text, callbacks);
          return;
        }
        throw new Error(`Azure TTS API error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const data = await response.json();
        if (data.fallback) {
          console.log('Azure TTS returned fallback flag');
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
      console.error('Azure TTS error:', error);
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

export const azureTTS = new AzureTTS();