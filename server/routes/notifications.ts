import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

// GET /api/notifications
router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const notifications = db.getNotifications(req.user!.id);
    res.json({ success: true, data: notifications });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const ok = db.markNotificationRead(req.params.id, req.user!.id);
    res.json({ success: ok });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    db.markAllNotificationsRead(req.user!.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
