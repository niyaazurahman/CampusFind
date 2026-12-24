import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth, AuthenticatedRequest, sanitizeItemForViewer } from '../middleware/auth.js';
import { Match } from '../../src/types.js';

const router = Router();

// GET /api/matches/my - get matches for current user's items
router.get('/my', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const allItems = await db.getItems();
    const userItems = allItems.filter((i) => i.userId === userId);
    const userItemIds = new Set(userItems.map((i) => i.id));

    const allMatches = await db.getMatches();
    const matches = allMatches.filter(
      (m) => userItemIds.has(m.lostItemId) || userItemIds.has(m.foundItemId)
    );

    const populated = await Promise.all(
      matches.map(async (match) => {
        const lostItem = await db.getItemById(match.lostItemId);
        const foundItem = await db.getItemById(match.foundItemId);
        return {
          ...match,
          lostItem: lostItem ? sanitizeItemForViewer(lostItem, req.user) : undefined,
          foundItem: foundItem ? sanitizeItemForViewer(foundItem, req.user) : undefined,
        };
      })
    );

    res.json({ success: true, data: populated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/matches/:id/status - update match status (CONFIRMED or DISMISSED)
router.put('/:id/status', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { status } = req.body;
    if (!['POTENTIAL', 'CONFIRMED', 'DISMISSED'].includes(status)) {
      res.status(400).json({ success: false, error: 'Invalid match status' });
      return;
    }

    const matches = await db.getMatches();
    const match = matches.find((m) => m.id === req.params.id);
    if (!match) {
      res.status(404).json({ success: false, error: 'Match not found' });
      return;
    }

    const lostItem = await db.getItemById(match.lostItemId);
    const foundItem = await db.getItemById(match.foundItemId);
    if (!lostItem || !foundItem) {
      res.status(404).json({ success: false, error: 'One or more matched items no longer exist' });
      return;
    }

    const ownsMatchedItem =
      req.user!.id === lostItem.userId || req.user!.id === foundItem.userId;
    if (!ownsMatchedItem && req.user!.role !== 'ADMIN') {
      res.status(403).json({
        success: false,
        error: 'Access denied: You do not own either item in this match.',
      });
      return;
    }

    const updated = await db.updateMatchStatus(match.id, status as Match['status']);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
