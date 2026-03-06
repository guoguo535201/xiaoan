import { STTResult, STTCallbacks } from './webSpeechSTT';

type TransformersModule = typeof import('@xenova/transformers');
type WhisperPipeline = Awaited<ReturnType<TransformersModule['pipeline']>>;

class WhisperSTT {
  private transcriber: WhisperPipeline | null = null;
  private isLoading = false;
  private loadProgress = 0;
  private transformers: TransformersModule | null = null;

  private async getTransformers(): Promise<TransformersModule> {
    if (this.transformers) return this.transformers;

    // Dynamic import to avoid SSR issues
    this.transformers = await import('@xenova/transformers');
    this.transformers.env.allowLocalModels = false;
    this.transformers.env.useBrowserCache = true;
    return this.transformers;
  }

  async load(onProgress?: (progress: number) => void): Promise<void> {
    if (this.transcriber || this.isLoading) return;

    this.isLoading = true;
    this.loadProgress = 0;

    try {
      const { pipeline } = await this.getTransformers();

      this.transcriber = await pipeline(
        'automatic-speech-recognition',
        'Xenova/whisper-tiny',
        {
          progress_callback: (progress: { progress: number }) => {
            this.loadProgress = progress.progress * 100;
            onProgress?.(this.loadProgress);
          },
        }
      );
    } finally {
      this.isLoading = false;
    }
  }

  isLoaded(): boolean {
    return this.transcriber !== null;
  }

  getLoadProgress(): number {
    return this.loadProgress;
  }

  async transcribe(audioData: Float32Array): Promise<STTResult> {
    if (!this.transcriber) {
      throw new Error('Whisper model not loaded. Call load() first.');
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await (this.transcriber as any)(audioData, {
      language: 'chinese',
      task: 'transcribe',
    });

    return {
      text: (result as { text: string }).text || '',
      confidence: 0.9,
      isFinal: true,
    };
  }

  async transcribeFromMicrophone(
    callbacks: STTCallbacks,
    durationMs = 5000
  ): Promise<void> {
    if (!this.transcriber) {
      throw new Error('Whisper model not loaded');
    }

    try {
      callbacks.onStart?.();

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new AudioContext({ sampleRate: 16000 });
      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);

      const audioChunks: Float32Array[] = [];

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        audioChunks.push(new Float32Array(inputData));
      };

      source.connect(processor);
      processor.connect(audioContext.destination);

      await new Promise((resolve) => setTimeout(resolve, durationMs));

      processor.disconnect();
      source.disconnect();
      stream.getTracks().forEach((track) => track.stop());

      const totalLength = audioChunks.reduce((sum, chunk) => sum + chunk.length, 0);
      const audioData = new Float32Array(totalLength);
      let offset = 0;
      for (const chunk of audioChunks) {
        audioData.set(chunk, offset);
        offset += chunk.length;
      }

      const result = await this.transcribe(audioData);
      callbacks.onResult?.(result);
      callbacks.onEnd?.();
    } catch (error) {
      callbacks.onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  }
}

export const whisperSTT = new WhisperSTT();
