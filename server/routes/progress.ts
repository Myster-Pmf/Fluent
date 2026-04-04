import { Hono } from 'hono';
import { getDb } from '../db';
import { userProgress } from '../db/schema';
import { eq } from 'drizzle-orm';

export const progressRouter = new Hono<{
  Bindings: { TURSO_DATABASE_URL: string; TURSO_AUTH_TOKEN: string };
  Variables: { user: any };
}>();

// Note: Ensure auth middleware mounts user payload into c.get('user')
 progressRouter.get('/', async (c) => {
  const userPayload = c.get('user');
  if (!userPayload) return c.json({ error: 'Unauthorized' }, 401);

  const db = getDb(c.env);
  const stats = await db.select().from(userProgress).where(eq(userProgress.userId, userPayload.id)).limit(1);
  if (!stats[0]) {
    // Return empty stats safely
    return c.json({
      totalXp: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalSessionsCompleted: 0,
      totalMinutesPracticed: 0,
      level: 1,
      lastSessionDate: null,
      updatedAt: new Date()
    });
  }

  return c.json(stats[0]);
});

progressRouter.post('/xp', async (c) => {
  const userPayload = c.get('user');
  if (!userPayload) return c.json({ error: 'Unauthorized' }, 401);

  const { amount, action } = await c.req.json();
  if (typeof amount !== 'number') return c.json({ error: 'Invalid amount' }, 400);

  const db = getDb(c.env);
  const stats = await db.select().from(userProgress).where(eq(userProgress.userId, userPayload.id)).limit(1);
  
  if (stats[0]) {
    // Recalculate level simplistic naive logic (matching frontend LEVELS in real prod)
    const newTotal = stats[0].totalXp + amount;
    
    await db.update(userProgress)
      .set({ 
        totalXp: newTotal,
        updatedAt: new Date()
      })
      .where(eq(userProgress.userId, userPayload.id));
      
    return c.json({ success: true, newTotal });
  }

  return c.json({ error: 'User progress mapping not found' }, 404);
});
