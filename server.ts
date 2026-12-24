import express from 'express';
import path from 'path';
import 'dotenv/config';
import { app } from './server/app.js';

const PORT = Number(process.env.PORT || 3000);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  console.error('[CampusFind] PORT must be a valid TCP port.');
  process.exit(1);
}

if (
  process.env.NODE_ENV === 'production' &&
  (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
) {
  console.error('[CampusFind] JWT_SECRET is required and must contain at least 32 characters in production.');
  process.exit(1);
}

if (process.env.NODE_ENV === 'production' && !process.env.APP_URL) {
  console.error('[CampusFind] APP_URL is required in production.');
  process.exit(1);
}

// Vite middleware for development / static serving for production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CampusFind] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CampusFind server:', err);
  process.exit(1);
});
