import { NextRequest, NextResponse } from 'next/server';

// Azure Speech Service 配置
// 从环境变量获取，或使用默认值（开发用）
const AZURE_SPEECH_KEY = process.env.AZURE_SPEECH_KEY || '';
const AZURE_SPEECH_REGION = process.env.AZURE_SPEECH_REGION || 'eastasia';

// Azure 神经网络语音列表（中文）
export const AZURE_VOICES = {
  // 女声
  'zh-CN-XiaoxiaoNeural': '晓晓（温柔甜美）',
  'zh-CN-XiaoyiNeural': '晓依（活泼可爱）',
  'zh-CN-XiaohanNeural': '晓涵（知性优雅）',
  'zh-CN-XiaomengNeural': '晓梦（温暖治愈）',
  'zh-CN-XiaomoNeural': '晓墨（情感丰富）',
  'zh-CN-XiaoxuanNeural': '晓萱（自然流畅）',
  'zh-CN-XiaoruiNeural': '晓睿（理性专业）',
  'zh-CN-XiaozhenNeural': '晓甄（成熟稳重）',
  // 男声
  'zh-CN-YunxiNeural': '云希（阳光青年）',
  'zh-CN-YunjianNeural': '云健（标准播音）',
  'zh-CN-YunyangNeural': '云扬（新闻播报）',
  'zh-CN-YunzeNeural': '云泽（沉稳大气）',
  'zh-CN-YunhaoNeural': '云皓（自然亲切）',
  'zh-CN-YunfengNeural': '云枫（温暖磁性）',
};

export const DEFAULT_AZURE_VOICE = 'zh-CN-XiaoxiaoNeural';

// TTS API 超时时间
const TTS_TIMEOUT = 8000;

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { text, voice = DEFAULT_AZURE_VOICE, rate = 0, pitch = 0, style } = await request.json();

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    if (!AZURE_SPEECH_KEY) {
      console.log('Azure Speech Key not configured, falling back to browser TTS');
      return NextResponse.json({
        fallback: true,
        message: 'Azure Speech Key not configured'
      }, { status: 503 });
    }

    // 构建 SSML
    const ssml = buildSSML(text, voice, rate, pitch, style);

    // 创建 AbortController 用于超时控制
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TTS_TIMEOUT);

    try {
      const response = await fetch(
        `https://${AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
        {
          method: 'POST',
          headers: {
            'Ocp-Apim-Subscription-Key': AZURE_SPEECH_KEY,
            'Content-Type': 'application/ssml+xml',
            'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3',
            'User-Agent': 'XiaoAn-HealthAssistant',
          },
          body: ssml,
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Azure TTS error:', response.status, errorText);
        return NextResponse.json({
          fallback: true,
          message: 'Azure TTS API error'
        }, { status: 503 });
      }

      const audioBuffer = await response.arrayBuffer();
      console.log(`Azure TTS completed in ${Date.now() - startTime}ms, size: ${audioBuffer.byteLength} bytes`);

      return new NextResponse(audioBuffer, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'no-cache',
        },
      });
    } catch (fetchError) {
      clearTimeout(timeoutId);

      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        console.log(`Azure TTS timeout after ${TTS_TIMEOUT}ms`);
        return NextResponse.json({
          fallback: true,
          message: 'Azure TTS timeout'
        }, { status: 503 });
      }

      throw fetchError;
    }
  } catch (error) {
    console.error('Azure TTS error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'TTS failed', fallback: true },
      { status: 500 }
    );
  }
}

function buildSSML(
  text: string,
  voice: string,
  rate: number = 0,
  pitch: number = 0,
  style?: string
): string {
  // rate: -50 到 +100 转换为 Azure 的百分比格式
  const rateStr = rate >= 0 ? `+${rate}%` : `${rate}%`;
  // pitch: -50 到 +50 转换为 Hz 格式
  const pitchStr = pitch >= 0 ? `+${pitch}Hz` : `${pitch}Hz`;

  // 清理文本中的特殊字符
  const cleanText = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  // 构建 SSML
  let expressAs = '';
  if (style) {
    // 支持的 style: cheerful, sad, angry, fearful, gentle, serious, friendly, etc.
    expressAs = `<mstts:express-as style="${style}">`;
  }

  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis"
    xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="zh-CN">
    <voice name="${voice}">
      <prosody rate="${rateStr}" pitch="${pitchStr}">
        ${expressAs}${cleanText}${expressAs ? '</mstts:express-as>' : ''}
      </prosody>
    </voice>
  </speak>`;

  return ssml;
}

// GET 请求返回可用的语音列表
export async function GET() {
  return NextResponse.json({
    voices: AZURE_VOICES,
    defaultVoice: DEFAULT_AZURE_VOICE,
    configured: !!AZURE_SPEECH_KEY,
  });
}
