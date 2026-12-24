import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth, AuthenticatedRequest, toSafeUser, sanitizeItemForViewer } from '../middleware/auth.js';

const router = Router();

/**
 * GET /api/users/:id
 * Retrieve user profile.
 * STRICT RBAC: A normal student/staff user can ONLY access their own profile.
 * Only ADMINs can view profiles of other users.
 */
router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUser = req.user!;

    // Check authorization: User can only view their own profile or must be an ADMIN
    if (currentUser.id !== targetUserId && currentUser.role !== 'ADMIN') {
      console.warn(
        `[CampusFind Security Audit] 403 Forbidden: User "${currentUser.id}" (${currentUser.email}) attempted to access another user's profile: "${targetUserId}"`
      );
      res.status(403).json({
        success: false,
        error: 'Access denied: You do not have permission to access another user’s profile.',
      });
      return;
    }

    const targetUser = await db.getUserById(targetUserId);
    if (!targetUser) {
      res.status(404).json({
        success: false,
        error: 'User not found.',
      });
      return;
    }

    res.json({
      success: true,
      data: toSafeUser(targetUser),
    });
  } catch (err: any) {
    console.error('[CampusFind User Route Error]', err);
    res.status(500).json({ success: false, error: 'Failed to retrieve profile data.' });
  }
});

/**
 * GET /api/users/:id/reports
 * Retrieve a user's reports management data.
 * STRICT RBAC: Normal users can only view their own reports management list.
 */
router.get('/:id/reports', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUser = req.user!;

    if (currentUser.id !== targetUserId && currentUser.role !== 'ADMIN') {
      console.warn(
        `[CampusFind Security Audit] 403 Forbidden: User "${currentUser.id}" attempted to access reports management for: "${targetUserId}"`
      );
      res.status(403).json({
        success: false,
        error: 'Access denied: You do not have permission to view another user’s reports management.',
      });
      return;
    }

    const allItems = await db.getItems();
    const userItems = allItems.filter((i) => i.userId === targetUserId);
    const sanitized = userItems.map((item) => sanitizeItemForViewer(item, currentUser));

    res.json({
      success: true,
      data: sanitized,
    });
  } catch (err: any) {
    console.error('[CampusFind User Reports Route Error]', err);
    res.status(500).json({ success: false, error: 'Failed to retrieve user reports.' });
  }
});

/**
 * GET /api/users/:id/claims
 * Retrieve a user's submitted claims.
 * STRICT RBAC: Normal users can only view their own claims.
 */
router.get('/:id/claims', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUser = req.user!;

    if (currentUser.id !== targetUserId && currentUser.role !== 'ADMIN') {
      console.warn(
        `[CampusFind Security Audit] 403 Forbidden: User "${currentUser.id}" attempted to access claims for: "${targetUserId}"`
      );
      res.status(403).json({
        success: false,
        error: 'Access denied: You do not have permission to view another user’s claims.',
      });
      return;
    }

    const claims = await db.getClaimsByClaimantId(targetUserId);
    const populated = await Promise.all(
      claims.map(async (c) => {
        const item = await db.getItemById(c.itemId);
        return {
          ...c,
          item: item ? sanitizeItemForViewer(item, currentUser) : undefined,
        };
      })
    );

    res.json({
      success: true,
      data: populated,
    });
  } catch (err: any) {
    console.error('[CampusFind User Claims Route Error]', err);
    res.status(500).json({ success: false, error: 'Failed to retrieve claims.' });
  }
});

export default router;
