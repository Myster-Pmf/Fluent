import { Hono } from 'hono';
import { getDb } from '../db';
import { users, userProgress } from '../db/schema';
import { eq } from 'drizzle-orm';
import { hashPassword, verifyPassword, signToken } from '../lib/auth';

export const authRouter = new Hono<{
  Bindings: {
    JWT_SECRET: string;
    TURSO_DATABASE_URL: string;
    TURSO_AUTH_TOKEN: string;
  };
  Variables: {
    user: any;
  };
}>();

authRouter.post('/login', async (c) => {
  const db = getDb(c.env);
  const { email, password } = await c.req.json();
  const dbUsers = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = dbUsers[0];
  
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return c.json({ error: 'Invalid credentials' }, 401);
  }
  
  const token = await signToken(
    { id: user.id, role: user.role }, 
    c.env.JWT_SECRET
  );
  
  return c.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      username: user.username,
      role: user.role
    }
  });
});

authRouter.post('/register', async (c) => {
  const db = getDb(c.env);
  const { email, password, displayName, username } = await c.req.json();
  if (!email || !password || !displayName || !username) {
    return c.json({ error: 'Missing required fields' }, 400);
  }

  try {
    const hash = await hashPassword(password);
    const id = `usr_${Date.now()}`;
    
    await db.insert(users).values({
      id,
      email,
      passwordHash: hash,
      displayName,
      username,
      role: 'user',
      createdAt: new Date()
    });
    
    // Initialize user progress properly for charts and dashboards
    await db.insert(userProgress).values({
      userId: id,
      totalXp: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalSessionsCompleted: 0,
      totalMinutesPracticed: 0,
      level: 1,
      lastSessionDate: null,
      updatedAt: new Date()
    });
    
    const token = await signToken({ id, role: 'user' }, c.env.JWT_SECRET);
    
    return c.json({
      token,
      user: { id, email, displayName, username, role: 'user' }
    });
  } catch (e: any) {
    return c.json({ error: e.message || 'Failed to register. Username or email might be taken.' }, 400);
  }
});

authRouter.get('/me', async (c) => {
  const userPayload = c.get('user');
  if (!userPayload) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const db = getDb(c.env);
  const dbUsers = await db.select().from(users).where(eq(users.id, userPayload.id)).limit(1);
  if (!dbUsers[0]) return c.json({ error: 'User not found' }, 404);

  const { passwordHash, ...safeUser } = dbUsers[0];
  return c.json(safeUser);
});
