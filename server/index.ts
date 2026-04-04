import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { jsxRenderer } from 'hono/jsx-renderer';

// We will implement full sub-routers based on the project plan, but for now
// we start with a skeleton.
const app = new Hono<{
  Bindings: {
    TURSO_DATABASE_URL: string;
    TURSO_AUTH_TOKEN: string;
    JWT_SECRET: string;
    HF_TOKEN: string;
    HF_REPO_ID: string;
    OPENAI_COMPAT_BASE_URL: string;
    OPENAI_COMPAT_API_KEY: string;
    OPENAI_COMPAT_MODEL: string;
    GEMINI_API_KEY: string;
    GEMINI_LIVE_MODEL: string;
  }
}>();

app.use('*', cors());

import { verifyToken } from './lib/auth';
import { authRouter } from './routes/auth';
import { progressRouter } from './routes/progress';
import { adminRouter } from './routes/admin';
import { leaderboardRouter } from './routes/leaderboard';
import { geminiProxyRouter } from './routes/gemini-proxy';
import { filesRouter } from './routes/files';

// Auth Middleware Hook
const authMiddleware = async (c: any, next: any) => {
  const authHeader = c.req.header('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const payload = await verifyToken(token, c.env.JWT_SECRET);
      c.set('user', payload);
    } catch(e) {
      // invalid token, just leave user undefined
    }
  }
  await next();
};

app.use('*', authMiddleware);

// Mount routers
app.route('/api/auth', authRouter);
app.route('/api/progress', progressRouter);
app.route('/api/admin', adminRouter);
app.route('/api/leaderboard', leaderboardRouter);
app.route('/api/files', filesRouter);
app.route('/gemini-proxy', geminiProxyRouter);

app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date() }));

app.get('/api/config/public', (c) => c.json({
  needsOnboarding: false,
  features: {
    sync: true,
    huggingfaceBlob: true,
  }
}));

app.get('/debug', (c) => {
  return c.text('Fluent API running on Cloudflare Workers (Full routers enabled)');
});

app.get('/debug', (c) => {
  return c.text('Fluent API running on Cloudflare Workers');
});

// Proxy for AI standard endpoints
app.post('/api/ai/chat/completions', async (c) => {
  const body = await c.req.json();
  const res = await fetch(`${c.env.OPENAI_COMPAT_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${c.env.OPENAI_COMPAT_API_KEY}`
    },
    body: JSON.stringify({
      ...body,
      model: c.env.OPENAI_COMPAT_MODEL || body.model
    })
  });
  
  const data = await res.json();
  return c.json(data, res.status as any);
});

export default app;
