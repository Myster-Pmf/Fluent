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

app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date() }));

app.get('/api/config/public', (c) => c.json({
  needsOnboarding: false,
  features: {
    sync: true,
    huggingfaceBlob: true,
  }
}));

// Placeholder Auth
app.post('/api/auth/login', async (c) => {
  const body = await c.req.json();
  if (body.email && body.password) {
    return c.json({
      token: 'mock_jwt_token',
      user: { id: 'mock_user', displayName: 'Cloud User', email: body.email, role: 'user' }
    });
  }
  return c.json({ error: 'Invalid config' }, 400);
});

// Mock Progress
app.get('/api/progress', (c) => {
  return c.json({
    id: 'mock_user',
    totalXp: 1200,
    currentStreak: 3,
    longestStreak: 5,
    totalSessionsCompleted: 10,
    totalMinutesPracticed: 180,
    level: 3,
    lastSessionDate: new Date().toISOString().split('T')[0],
    updatedAt: new Date()
  });
});

app.get('/api/sessions/today', (c) => {
  return c.json(null); // No session today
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
