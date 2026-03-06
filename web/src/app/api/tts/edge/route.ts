import { NextRequest, NextResponse } from 'next/server';

// 使用OpenAI兼容的TTS API（通过LY API代理）
const LY_API_BASE = 'https://lyapi.com/v1';
const LY_API_KEY = 'sk-DQD0T1qcgE18Go4ZHBbrOhMa5IwhDDJryLATXRSRfUHrtp63';

// TTS API 超时时间（毫秒）- 超过此时间回退到浏览器TTS
const TTS_TIMEOUT = 5000;

// 语音映射：Edge TTS语音名 -> OpenAI TTS语音名
const VOICE_MAP: Record<string, string> = {
  'zh-CN-XiaoxiaoNeural': 'nova',      // 女声，温柔
  'zh-CN-XiaoyiNeural': 'shimmer',     // 女声，活泼
  'zh-CN-XiaohanNeural': 'nova',       // 女声，知性
  'zh-CN-XiaomengNeural': 'shimmer',   // 女声，甜美
  'zh-CN-YunxiNeural': 'echo',         // 男声，青年
  'zh-CN-YunjianNeural': 'onyx',       // 男声，播音
  'zh-CN-YunyangNeural': 'alloy',      // 男声，新闻
};

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { text, voice = 'zh-CN-XiaoxiaoNeural', rate = 0 } = await request.json();

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    // 将rate从百分比转换为OpenAI的speed（0.25-4.0）
    const speed = 1 + (rate / 100);

    // 获取OpenAI兼容的语音名
    const openaiVoice = VOICE_MAP[voice] || 'nova';

    // 创建 AbortController 用于超时控制
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TTS_TIMEOUT);

    try {
      // 调用LY API的TTS端点
      const response = await fetch(`${LY_API_BASE}/audio/speech`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${LY_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini-tts',
          input: text,
          voice: openaiVoice,
          speed: Math.max(0.25, Math.min(4.0, speed)),
          response_format: 'mp3',
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('TTS API error:', response.status, errorText);

        // 如果LY API失败，返回fallback标记让客户端使用浏览器TTS
        return NextResponse.json({
          fallback: true,
          message: 'TTS API unavailable, using browser TTS'
        }, { status: 503 });
      }

      const audioBuffer = await response.arrayBuffer();
      console.log(`TTS completed in ${Date.now() - startTime}ms`);

      return new NextResponse(audioBuffer, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'no-cache',
        },
      });
    } catch (fetchError) {
      clearTimeout(timeoutId);

      // 检查是否是超时
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        console.log(`TTS API timeout after ${TTS_TIMEOUT}ms, falling back to browser TTS`);
        return NextResponse.json({
          fallback: true,
          message: 'TTS API timeout, using browser TTS'
        }, { status: 503 });
      }

      throw fetchError;
    }
  } catch (error) {
    console.error('TTS error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'TTS failed', fallback: true },
      { status: 500 }
    );
  }
}
