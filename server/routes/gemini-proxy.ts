import { Hono } from 'hono';

export const geminiProxyRouter = new Hono<{
  Bindings: {
    GEMINI_API_KEY: string;
  }
}>();

geminiProxyRouter.get('/', async (c) => {
  const upgradeHeader = c.req.header('Upgrade');
  if (!upgradeHeader || upgradeHeader !== 'websocket') {
    return c.text('Expected Upgrade: websocket', 426);
  }

  // Cloudflare implementation of WebSocket
  try {
    // @ts-ignore - Cloudflare specific global
    const webSocketPair = new WebSocketPair();
    const client = webSocketPair[0];
    const server = webSocketPair[1];

    server.accept();

    // Connect to actual Gemini Server
    const geminiWs = new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${c.env.GEMINI_API_KEY}`);

    server.addEventListener('message', (event: any) => {
      // Pass from Client to Gemini
      if (geminiWs.readyState === WebSocket.OPEN) {
        geminiWs.send(event.data);
      }
    });

    geminiWs.addEventListener('message', (event: any) => {
      // Pass from Gemini to Client
      server.send(event.data);
    });

    server.addEventListener('close', () => geminiWs.close());
    geminiWs.addEventListener('close', () => server.close());

    return new Response(null, {
      status: 101,
      webSocket: client,
    } as any);
  } catch (e: any) {
    return c.json({ error: 'WebSocket Proxy Failed', details: e.message }, 500);
  }
});
