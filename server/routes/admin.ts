import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAdmin, AuthenticatedRequest } from '../middleware/auth.js';
import { PlatformStats } from '../../src/types.js';
import { calculatePlatformStats } from '../services/platformStats.js';

const router = Router();

// All routes here require ADMIN role
router.use(requireAdmin);

// GET /api/admin/stats - Campus platform statistics
router.get('/stats', async (req: AuthenticatedRequest, res) => {
  try {
    const [users, items, claims] = await Promise.all([
      db.getUsers(),
      db.getItems(),
      db.getClaims(),
    ]);

    const stats: PlatformStats = calculatePlatformStats(users, items, claims);

    res.json({ success: true, data: stats });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/users - User directory
router.get('/users', async (req: AuthenticatedRequest, res) => {
  try {
    const allUsers = await db.getUsers();
    const users = allUsers.map(({ passwordHash, salt, ...safe }) => safe);
    res.json({ success: true, data: users });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/admin/users/:id/role
router.put('/users/:id/role', async (req: AuthenticatedRequest, res) => {
  try {
    const { role } = req.body;
    if (!['STUDENT', 'STAFF', 'ADMIN'].includes(role)) {
      res.status(400).json({ success: false, error: 'Invalid role' });
      return;
    }

    const updated = await db.updateUser(req.params.id, { role });
    if (!updated) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const { passwordHash, salt, ...safe } = updated;
    res.json({ success: true, data: safe });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/claims - All claims with full verification details
router.get('/claims', async (req: AuthenticatedRequest, res) => {
  try {
    const claims = await db.getClaims();
    const populated = await Promise.all(
      claims.map(async (c) => {
        const item = await db.getItemById(c.itemId);
        return {
          ...c,
          item,
        };
      })
    );
    res.json({ success: true, data: populated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/items - All items (unfiltered, for admin inspection)
router.get('/items', async (req: AuthenticatedRequest, res) => {
  try {
    const items = await db.getItems();
    res.json({ success: true, data: items });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/admin/items/:id - Admin-only item removal
router.delete('/items/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const item = await db.getItemById(req.params.id);
    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    await db.deleteItem(item.id);
    console.log(`[CampusFind Admin Audit] Item ${item.id} ("${item.title}") deleted by Administrator ${req.user?.name} (${req.user?.id})`);
    res.json({ success: true, message: 'Item deleted by administrator.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/reports - Flagged items
router.get('/reports', async (req: AuthenticatedRequest, res) => {
  try {
    const reports = await db.getReports();
    res.json({ success: true, data: reports });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/admin/reports/:id
router.put('/reports/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { status } = req.body;
    const updated = await db.updateReport(req.params.id, { status });
    if (!updated) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/reset-database
router.post('/reset-database', async (req: AuthenticatedRequest, res) => {
  try {
    await db.resetToSeed();
    res.json({ success: true, message: 'Campus database reset to initial verified seed state.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/clear-reports
router.post('/clear-reports', async (req: AuthenticatedRequest, res) => {
  try {
    await db.clearAllReports();
    res.json({ success: true, message: 'All lost and found reports, claims, matches, and notifications have been cleared.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
