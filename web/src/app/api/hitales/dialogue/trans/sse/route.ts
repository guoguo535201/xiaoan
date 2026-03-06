import { NextRequest, NextResponse } from 'next/server';

// Hitales backend configuration
// The backend URL should be the actual youyou backend server
const HITALES_BACKEND_URL = process.env.HITALES_BACKEND_URL || 'https://test.huihaohealth.com';
const HITALES_API_PATH = '/api/v1/xh/dialogue/trans/sse';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Build the request matching the youyou frontend format
    const requestBody = {
      message: body.message,
      session_id: body.sessionId || `session_${Date.now()}`,
      patient_seq_no: body.patientSeqNo || 1,
      sse_uuid: `sse_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
      require_voice: false,
      client: 1, // Web client
      persona: body.persona ?? 1, // 0=干练, 1=温情
      product_info_name: body.productInfoName || '小安',
      // History format for the backend
      history: body.history || [],
    };

    console.log('Hitales request:', JSON.stringify(requestBody, null, 2));

    // Forward the request to the Hitales backend
    const response = await fetch(`${HITALES_BACKEND_URL}${HITALES_API_PATH}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
        // Forward authorization if present
        ...(request.headers.get('authorization')
          ? { 'Authorization': request.headers.get('authorization')! }
          : {}),
        ...(request.headers.get('api-token')
          ? { 'api-token': request.headers.get('api-token')! }
          : {}),
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      console.error('Hitales API error:', response.status, response.statusText);
      const errorText = await response.text();
      console.error('Error body:', errorText);
      return NextResponse.json(
        { error: `Backend error: ${response.status} - ${errorText}` },
        { status: response.status }
      );
    }

    // Forward the SSE stream
    const reader = response.body?.getReader();
    if (!reader) {
      return NextResponse.json({ error: 'No response body' }, { status: 500 });
    }

    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            // Forward the chunk as-is
            controller.enqueue(value);
          }
        } catch (error) {
          console.error('Stream error:', error);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Hitales API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
