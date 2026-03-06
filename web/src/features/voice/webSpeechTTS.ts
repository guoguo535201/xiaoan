export interface TTSConfig {
  rate: number; // 0.1 - 10
  pitch: number; // 0 - 2
  volume: number; // 0 - 1
  voice?: SpeechSynthesisVoice;
  lang: string;
}

export interface TTSCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onError?: (error: Error) => void;
  onBoundary?: (charIndex: number) => void;
}

const DEFAULT_CONFIG: TTSConfig = {
  rate: 1,
  pitch: 1,
  volume: 1,
  lang: 'zh-CN',
};

class WebSpeechTTS {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private isSpeaking = false;

  private getSynth(): SpeechSynthesis | null {
    if (typeof window === 'undefined') return null;
    if (!this.synth) {
      this.synth = window.speechSynthesis;
    }
    return this.synth;
  }

  isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return 'speechSynthesis' in window;
  }

  getVoices(): SpeechSynthesisVoice[] {
    return this.getSynth()?.getVoices() || [];
  }

  getChineseVoices(): SpeechSynthesisVoice[] {
    return this.getVoices().filter(
      (voice) => voice.lang.startsWith('zh') || voice.lang.includes('Chinese')
    );
  }

  speak(
    text: string,
    config: Partial<TTSConfig> = {},
    callbacks: TTSCallbacks = {}
  ): void {
    const synth = this.getSynth();
    if (!synth || !this.isSupported()) {
      callbacks.onError?.(new Error('Web Speech TTS is not supported'));
      return;
    }

    this.stop();

    const cfg = { ...DEFAULT_CONFIG, ...config };
    const utterance = new SpeechSynthesisUtterance(text);

    utterance.rate = cfg.rate;
    utterance.pitch = cfg.pitch;
    utterance.volume = cfg.volume;
    utterance.lang = cfg.lang;

    if (cfg.voice) {
      utterance.voice = cfg.voice;
    } else {
      const chineseVoices = this.getChineseVoices();
      if (chineseVoices.length > 0) {
        utterance.voice = chineseVoices[0];
      }
    }

    utterance.onstart = () => {
      this.isSpeaking = true;
      console.log('WebSpeechTTS: Started speaking');
      callbacks.onStart?.();
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.currentUtterance = null;
      console.log('WebSpeechTTS: Finished speaking');
      callbacks.onEnd?.();
    };

    utterance.onpause = () => callbacks.onPause?.();
    utterance.onresume = () => callbacks.onResume?.();

    utterance.onerror = (event) => {
      this.isSpeaking = false;
      callbacks.onError?.(new Error(event.error));
    };

    utterance.onboundary = (event) => {
      callbacks.onBoundary?.(event.charIndex);
    };

    this.currentUtterance = utterance;
    synth.speak(utterance);
  }

  stop(): void {
    const synth = this.getSynth();
    if (synth) {
      synth.cancel();
    }
    this.isSpeaking = false;
    this.currentUtterance = null;
  }

  pause(): void {
    this.getSynth()?.pause();
  }

  resume(): void {
    this.getSynth()?.resume();
  }

  getIsSpeaking(): boolean {
    const synth = this.getSynth();
    return this.isSpeaking || (synth?.speaking ?? false);
  }
}

export const webSpeechTTS = new WebSpeechTTS();
