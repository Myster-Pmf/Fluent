import { Hono } from 'hono';
import { getDb } from '../db';
import { recordings } from '../db/schema';
import { uploadAudioToHF, getHuggingFaceUrl } from '../lib/huggingface';

export const filesRouter = new Hono<{
  Bindings: {
    HF_TOKEN: string;
    HF_REPO_ID: string;
    TURSO_DATABASE_URL: string;
    TURSO_AUTH_TOKEN: string;
  };
  Variables: {
    user: any;
  };
}>();

// Note: Ensure auth middleware protects this
filesRouter.post('/upload', async (c) => {
  const userPayload = c.get('user');
  if (!userPayload) return c.json({ error: 'Unauthorized' }, 401);

  const db = getDb(c.env);
  try {
    const formData = await c.req.formData();
    const file = formData.get('file');
    const type = formData.get('type') as string;
    const durationSeconds = formData.get('durationSeconds') as string || '0';
    
    if (!file || !(file instanceof File)) {
      return c.json({ error: 'Invalid file upload' }, 400);
    }
    
    // Upload to huggingface
    const filename = `${userPayload.id}-${Date.now()}-${file.name}`;
    await uploadAudioToHF(c.env.HF_REPO_ID, filename, file, c.env.HF_TOKEN);
    const storageUrl = getHuggingFaceUrl(c.env.HF_REPO_ID, filename);
    
    // Save to Turso DB
    const recordingId = `rec_${Date.now()}`;
    await db.insert(recordings).values({
      id: recordingId,
      userId: userPayload.id,
      storageUrl,
      durationSeconds: parseInt(durationSeconds, 10),
      type: type || 'custom',
      createdAt: new Date()
    });
    
    return c.json({ success: true, url: storageUrl, id: recordingId });
  } catch(e: any) {
    return c.json({ error: 'Upload failed: ' + e.message }, 500);
  }
});
