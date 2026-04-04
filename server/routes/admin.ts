import { Hono } from 'hono';
import { getDb } from '../db';
import { users, userProgress, recordings, sessions } from '../db/schema';
import { eq, count, sum } from 'drizzle-orm';

export const adminRouter = new Hono<{
  Bindings: { TURSO_DATABASE_URL: string; TURSO_AUTH_TOKEN: string };
  Variables: { user: any };
}>();

adminRouter.get('/stats', async (c) => {
  const userPayload = c.get('user');
  if (!userPayload || userPayload.role !== 'admin') {
    return c.json({ error: 'Unauthorized - Admin access required' }, 403);
  }

  const db = getDb(c.env);
  try {
    const totalUsersRet = await db.select({ count: count() }).from(users);
    const totalSessionsRet = await db.select({ count: count() }).from(sessions);
    // In SQLite, sum might return null if the table is empty
    const totalStorageMinutesRet = await db.select({ sum: sum(recordings.durationSeconds) }).from(recordings);

    const totalUsers = totalUsersRet[0].count;
    const totalSessions = totalSessionsRet[0].count;
    const durationSum = Number(totalStorageMinutesRet[0].sum || 0);

    return c.json({
      users: totalUsers,
      sessions: totalSessions,
      // Rough estimate of storage MB based on webm PCM (1 minute ~ 1MB)
      storageMB: Math.round(durationSum / 60), 
      activeToday: 0 // Would require a datetime query matching today
    });
  } catch (e: any) {
    return c.json({ error: 'Failed to fetch admin stats' }, 500);
  }
});
