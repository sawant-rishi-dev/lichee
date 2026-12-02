import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { getPool } from './db';
import {
  UPLOADS_BUCKET,
  uploadObject,
  getPresignedDownloadUrl,
  listBucketObjects,
  deleteBucketObject,
} from './storage';

const app = express();
app.use(express.json({ limit: '5mb' }));

// CORS for Website, Capacitor APK, and Tauri/Electron desktop apps
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-lichee-user');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

// Health check: verifies Lakebase Postgres + Object Storage + Neon Auth config
app.get('/api/health', async (_req, res) => {
  try {
    const pool = getPool();
    const dbRes = await pool.query('SELECT NOW() AS now, current_database() AS db');
    const objects = await listBucketObjects();
    res.json({
      ok: true,
      branch: process.env.NEON_BRANCH || 'unknown',
      database: dbRes.rows[0]?.db,
      dbTime: dbRes.rows[0]?.now,
      authConfigured: Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_JWKS_URL),
      objectStorageBucket: UPLOADS_BUCKET,
      objectCount: objects.length,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

// Public Neon Auth config (no secrets)
app.get('/api/auth/config', (_req, res) => {
  res.json({
    authBaseUrl: process.env.NEON_AUTH_BASE_URL || null,
    branch: process.env.NEON_BRANCH || null,
  });
});

// Cross-device state sync backed by Lakebase Postgres
app.get('/api/state', async (req, res) => {
  try {
    const userId = (req.header('x-lichee-user') || 'default').slice(0, 128);
    const pool = getPool();
    const { rows } = await pool.query(
      'SELECT state_json, updated_at FROM public.lichee_user_state WHERE user_id = $1',
      [userId],
    );
    if (!rows[0]) {
      res.json({ exists: false, state: null, updatedAt: null });
      return;
    }
    res.json({ exists: true, state: rows[0].state_json, updatedAt: rows[0].updated_at });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.put('/api/state', async (req, res) => {
  try {
    const userId = (req.header('x-lichee-user') || 'default').slice(0, 128);
    const { state } = req.body as { state?: unknown };
    if (!state || typeof state !== 'object') {
      res.status(400).json({ error: 'Missing state object' });
      return;
    }
    const pool = getPool();
    const { rows } = await pool.query(
      `INSERT INTO public.lichee_user_state (user_id, state_json, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
       RETURNING updated_at`,
      [userId, JSON.stringify(state)],
    );
    res.json({ ok: true, updatedAt: rows[0]?.updated_at });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

// Notes CRUD backed by Lakebase Postgres
app.get('/api/notes', async (_req, res) => {
  try {
    const pool = getPool();
    const { rows } = await pool.query(
      'SELECT id, title, content, created_at, updated_at FROM public.lichee_notes ORDER BY updated_at DESC LIMIT 50',
    );
    res.json({ notes: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/notes', async (req, res) => {
  try {
    const { title, content } = req.body as { title?: string; content?: string };
    const pool = getPool();
    const { rows } = await pool.query(
      'INSERT INTO public.lichee_notes (title, content) VALUES ($1, $2) RETURNING id, title, content, created_at, updated_at',
      [title?.trim() || 'Untitled Note', content?.trim() || ''],
    );
    res.status(201).json({ note: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

// Object Storage upload + Postgres attachment metadata
app.post('/api/uploads', async (req, res) => {
  try {
    const { filename, content, contentType } = req.body as {
      filename?: string;
      content?: string;
      contentType?: string;
    };
    const safeName = (filename || `note-${Date.now()}.txt`).replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `lichee/${Date.now()}-${safeName}`;
    const body = Buffer.from(content || '', 'utf8');

    await uploadObject(key, body, contentType || 'text/plain');
    const url = await getPresignedDownloadUrl(key, 3600);

    const pool = getPool();
    const { rows } = await pool.query(
      'INSERT INTO public.lichee_attachments (bucket, object_key, content_type, size_bytes) VALUES ($1, $2, $3, $4) RETURNING id, bucket, object_key, size_bytes, created_at',
      [UPLOADS_BUCKET, key, contentType || 'text/plain', body.byteLength],
    );

    res.status(201).json({ attachment: rows[0], presignedUrl: url });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.delete('/api/uploads/:id', async (req, res) => {
  try {
    const pool = getPool();
    const { rows } = await pool.query(
      'DELETE FROM public.lichee_attachments WHERE id = $1 RETURNING object_key',
      [req.params.id],
    );
    if (rows[0]?.object_key) {
      await deleteBucketObject(rows[0].object_key);
    }
    res.json({ deleted: Boolean(rows[0]) });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const port = Number(process.env.PORT || process.env.API_PORT || 3001);
app.listen(port, () => {
  console.log(`Lichee Neon API server listening on http://localhost:${port}`);
});
