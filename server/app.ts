import express from 'express';
import path from 'path';
import 'dotenv/config';
import authRouter from './routes/auth.js';
import itemsRouter from './routes/items.js';
import claimsRouter from './routes/claims.js';
import matchesRouter from './routes/matches.js';
import notificationsRouter from './routes/notifications.js';
import adminRouter from './routes/admin.js';
import uploadRouter from './routes/upload.js';
import usersRouter from './routes/users.js';
import statsRouter from './routes/stats.js';

export const app = express();

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );
  next();
});

// Static uploads serving (local fallback when not using Vercel Blob)
if (!process.env.BLOB_READ_WRITE_TOKEN) {
  const uploadsDir = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(process.cwd(), 'public', 'uploads');
  app.use('/uploads', express.static(uploadsDir));
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'CampusFind API',
    database: process.env.DATABASE_URL || process.env.POSTGRES_URL ? 'postgres' : 'json',
    storage: process.env.BLOB_READ_WRITE_TOKEN ? 'vercel-blob' : 'local',
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRouter);
app.use('/api/items', itemsRouter);
app.use('/api/claims', claimsRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/users', usersRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/stats', statsRouter);

// Global API error handler
app.use('/api/*', (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('API Error:', err);
  res.status(500).json({
    success: false,
    error:
      process.env.NODE_ENV === 'production'
        ? 'Internal Server Error'
        : err.message || 'Internal Server Error',
  });
});

export default app;
