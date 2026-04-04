import { Hono } from 'hono';
import { getDb } from '../db';
import { users, userProgress } from '../db/schema';
import { desc, eq } from 'drizzle-orm';

export const leaderboardRouter = new Hono<{
  Bindings: { TURSO_DATABASE_URL: string; TURSO_AUTH_TOKEN: string };
}>();

leaderboardRouter.get('/', async (c) => {
  const db = getDb(c.env);
  try {
    const topUsersQuery = await db.select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      totalXp: userProgress.totalXp,
      currentStreak: userProgress.currentStreak
    })
    .from(users)
    .innerJoin(userProgress, eq(users.id, userProgress.userId))
    .orderBy(desc(userProgress.totalXp))
    .limit(50); // Get top 50 users

    // Map into proper LeaderboardEntry types
    const entries = topUsersQuery.map((u: any, i: number) => ({
      ...u,
      rank: i + 1,
      rankChange: 0, // Mock rank change for now
      allTimeXp: u.totalXp,
      weeklyXp: Math.floor(u.totalXp * 0.2), // Mock weekly XP split 
    }));

    return c.json(entries);
  } catch(e) {
    return c.json({ error: 'Failed to find leaderboard stats' }, 500);
  }
});
