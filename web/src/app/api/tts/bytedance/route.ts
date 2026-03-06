import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';

// 字节跳动火山引擎 TTS 配置
const BYTEDANCE_APP_ID = process.env.BYTEDANCE_TTS_APP_ID || '5517591397';
const BYTEDANCE_ACCESS_TOKEN = process.env.BYTEDANCE_TTS_ACCESS_TOKEN || 'WPZFAdfbubg4iDVOSM6yRPXxUsuWTktK';
const BYTEDANCE_TTS_URL = process.env.BYTEDANCE_TTS_URL || 'https://openspeech.bytedance.com/api/v1/tts';

// 火山引擎语音列表
export const BYTEDANCE_VOICES = {
  // 推荐用于心理支持的语音
  'zh_female_yuanqinvyou_moon_bigtts': '元气女友（推荐）',
  // 通用女声
  'zh_female_tianmei_moon_bigtts': '甜美女声',
  'zh_female_qingxin_moon_bigtts': '清新女声',
  'zh_female_wanwan_moon_bigtts': '温婉女声',
  'zh_female_wenrou_moon_bigtts': '温柔女声',
  // 通用男声
  'zh_male_yangguang_moon_bigtts': '阳光男声',
  'zh_male_chunhou_moon_bigtts': '醇厚男声',
  'zh_male_wenhe_moon_bigtts': '温和男声',
};

export const DEFAULT_BYTEDANCE_VOICE = 'zh_female_yuanqinvyou_moon_bigtts';

const TTS_TIMEOUT = 8000;

interface TtsRequest {
  app: {
    appid: string;
    token: string;
    cluster: string;
  };
  user: {
    uid: string;
  };
  audio: {
    voice_type: string;
    encoding: string;
    speed_ratio?: number;
    volume_ratio?: number;
    pitch_ratio?: number;
  };
  request: {
    reqid: string;
    text: string;
    operation: string;
  };
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { text, voice = DEFAULT_BYTEDANCE_VOICE, rate = 1, pitch = 1, volume = 1 } = await request.json();

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    if (!BYTEDANCE_APP_ID || !BYTEDANCE_ACCESS_TOKEN) {
      console.log('Bytedance TTS not configured, falling back');
      return NextResponse.json({
        fallback: true,
        message: 'Bytedance TTS not configured'
      }, { status: 503 });
    }

    // 构建请求体
    const ttsRequest: TtsRequest = {
      app: {
        appid: BYTEDANCE_APP_ID,
        token: BYTEDANCE_ACCESS_TOKEN,
        cluster: 'volcano_tts',
      },
      user: {
        uid: randomUUID(),
      },
      audio: {
        voice_type: voice,
        encoding: 'mp3',
        speed_ratio: rate,
        volume_ratio: volume,
        pitch_ratio: pitch,
      },
      request: {
        reqid: randomUUID(),
        text: text,
        operation: 'query',
      },
    };

    // 创建 AbortController 用于超时控制
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TTS_TIMEOUT);

    try {
      const response = await fetch(BYTEDANCE_TTS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Authorization': `Bearer; ${BYTEDANCE_ACCESS_TOKEN}`,
        },
        body: JSON.stringify(ttsRequest),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Bytedance TTS error:', response.status, errorText);
        return NextResponse.json({
          fallback: true,
          message: 'Bytedance TTS API error'
        }, { status: 503 });
      }

      const result = await response.json();

      // 检查返回码
      if (result.code && result.code !== 3000) {
        console.error('Bytedance TTS error:', result.code, result.message);
        return NextResponse.json({
          fallback: true,
          message: result.message || 'Bytedance TTS error'
        }, { status: 503 });
      }

      // 解码 Base64 音频数据
      if (!result.data) {
        return NextResponse.json({
          fallback: true,
          message: 'No audio data returned'
        }, { status: 503 });
      }

      const audioBuffer = Buffer.from(result.data, 'base64');
      console.log(`Bytedance TTS completed in ${Date.now() - startTime}ms, size: ${audioBuffer.length} bytes`);

      return new NextResponse(audioBuffer, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'no-cache',
        },
      });
    } catch (fetchError) {
      clearTimeout(timeoutId);

      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        console.log(`Bytedance TTS timeout after ${TTS_TIMEOUT}ms`);
        return NextResponse.json({
          fallback: true,
          message: 'Bytedance TTS timeout'
        }, { status: 503 });
      }

      throw fetchError;
    }
  } catch (error) {
    console.error('Bytedance TTS error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'TTS failed', fallback: true },
      { status: 500 }
    );
  }
}

// GET 请求返回可用的语音列表
export async function GET() {
  return NextResponse.json({
    voices: BYTEDANCE_VOICES,
    defaultVoice: DEFAULT_BYTEDANCE_VOICE,
    configured: !!(BYTEDANCE_APP_ID && BYTEDANCE_ACCESS_TOKEN),
  });
}
