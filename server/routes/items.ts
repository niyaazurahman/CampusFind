import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db/index.js';
import {
  requireAuth,
  optionalAuth,
  AuthenticatedRequest,
  sanitizeItemForViewer,
} from '../middleware/auth.js';
import { findMatchesForNewItem, calculateMatchScore } from '../services/matcher.js';
import { Item, ItemStatus, ItemType, ItemCategory, ContactPreference } from '../../src/types.js';

const router = Router();

// GET /api/items - browse with filters and search
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    let items = await db.getItems();

    const {
      type,
      category,
      location,
      status,
      search,
      sortBy = 'newest',
      userId,
    } = req.query as Record<string, string>;

    // Filter by type
    if (type && type !== 'ALL') {
      items = items.filter((i) => i.type === type.toUpperCase());
    }

    // Filter by category
    if (category && category !== 'ALL') {
      items = items.filter((i) => i.category.toLowerCase() === category.toLowerCase());
    }

    // Filter by status
    if (status && status !== 'ALL') {
      items = items.filter((i) => i.status.toUpperCase() === status.toUpperCase());
    }

    // Filter by campus location
    if (location && location !== 'ALL') {
      items = items.filter((i) =>
        i.location.toLowerCase().includes(location.toLowerCase())
      );
    }

    // Filter by specific user
    if (userId) {
      if (userId === 'ME') {
        if (!req.user) {
          res.status(401).json({
            success: false,
            error: 'Authentication required to access your reports.',
          });
          return;
        }
        items = items.filter((item) => item.userId === req.user!.id);
      } else if (req.user?.role === 'ADMIN') {
        items = items.filter((item) => item.userId === userId);
      } else {
        res.status(403).json({
          success: false,
          error: 'Access denied: You cannot query another user’s reports.',
        });
        return;
      }
    }

    // Search query across title, description, brand, color, location
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.brand.toLowerCase().includes(q) ||
          i.color.toLowerCase().includes(q) ||
          i.location.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q)
      );
    }

    // Sorting
    items.sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      // default newest
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    // Sanitize sensitive features for public view
    const sanitized = items.map((item) => sanitizeItemForViewer(item, req.user));

    res.json({
      success: true,
      data: sanitized,
      total: sanitized.length,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to fetch items' });
  }
});

// GET /api/items/:id - single item details
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await db.getItemById(req.params.id);
    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    const sanitized = sanitizeItemForViewer(item, req.user);
    const matches = await db.getMatchesForItem(item.id);

    res.json({
      success: true,
      data: {
        ...sanitized,
        matchesCount: matches.length,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/items - report lost or found item
router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const {
      type,
      title,
      category,
      description,
      image,
      color,
      brand,
      location,
      specificLocation,
      date,
      lostDate,
      approximateTime,
      timeUnknown,
      identifyingFeatures,
      currentCustody,
      status,
      contactPreference = 'CAMPUS_EMAIL',
    } = req.body;

    const itemDate = date || lostDate;

    if (!type || !title || !category || !description || !location || !itemDate) {
      res.status(400).json({
        success: false,
        error: 'Type, title, category, description, campus location, and date are required.',
      });
      return;
    }

    const defaultStatus = status || (type === 'LOST' ? 'Searching' : 'FOUND');

    const newItem: Item = {
      id: `item-${type.toLowerCase()}-${crypto.randomUUID().slice(0, 8)}`,
      type: type.toUpperCase() as ItemType,
      title: title.trim(),
      category: category as ItemCategory,
      description: description.trim(),
      image:
        image ||
        (type === 'LOST'
          ? 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=800&q=80'
          : 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80'),
      color: color?.trim() || 'Unspecified',
      brand: brand?.trim() || 'Unspecified',
      location: location.trim(),
      specificLocation: specificLocation?.trim() || '',
      date: itemDate,
      lostDate: itemDate,
      approximateTime: approximateTime?.trim() || '',
      timeUnknown: !!timeUnknown,
      identifyingFeatures: identifyingFeatures?.trim() || '',
      currentCustody: currentCustody?.trim() || (type === 'LOST' ? 'Unknown (Lost)' : 'Reporter Custody'),
      status: defaultStatus as ItemStatus,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      userEmail: user.email,
      contactPreference: contactPreference as ContactPreference,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.addItem(newItem);

    // Run Smart Matching against candidate items
    const allItems = await db.getItems();
    const potentialMatches = findMatchesForNewItem(newItem, allItems);

    for (const match of potentialMatches) {
      await db.addMatch(match);

      // Find the opposite item and alert its reporter
      const oppositeItemId = match.lostItemId === newItem.id ? match.foundItemId : match.lostItemId;
      const oppositeItem = await db.getItemById(oppositeItemId);

      if (oppositeItem && oppositeItem.userId !== user.id) {
        await db.addNotification({
          id: `notif-${crypto.randomUUID().slice(0, 8)}`,
          userId: oppositeItem.userId,
          type: 'MATCH_FOUND',
          title: `Smart Match Detected (${match.matchScore}%)`,
          message: `A new ${newItem.type.toLowerCase()} report ("${newItem.title}") potentially matches your item "${oppositeItem.title}".`,
          linkItemId: newItem.id,
          read: false,
          createdAt: new Date().toISOString(),
        });
      }

      // Also alert current user if high match found
      await db.addNotification({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        type: 'MATCH_FOUND',
        title: `Potential Match Identified (${match.matchScore}%)`,
        message: `Your new report for "${newItem.title}" matches an existing ${oppositeItem?.type.toLowerCase() || 'campus'} record.`,
        linkItemId: oppositeItemId,
        read: false,
        createdAt: new Date().toISOString(),
      });

      // Update statuses to MATCHED if still in original state
      if (newItem.status === 'LOST' || newItem.status === 'FOUND') {
        newItem.status = 'MATCHED';
        await db.updateItem(newItem.id, { status: 'MATCHED' });
      }
      if (oppositeItem && (oppositeItem.status === 'LOST' || oppositeItem.status === 'FOUND')) {
        await db.updateItem(oppositeItem.id, { status: 'MATCHED' });
      }
    }

    res.status(201).json({
      success: true,
      data: newItem,
      matchesGenerated: potentialMatches.length,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Could not create report' });
  }
});

// PUT /api/items/:id - update item
router.put('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await db.getItemById(req.params.id);
    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    const isOwner = req.user!.id === item.userId;
    const isAdmin = req.user!.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      console.warn(
        `[CampusFind Security Audit] 403 Forbidden: User "${req.user!.id}" (${req.user!.email}) attempted to edit item "${item.id}" owned by "${item.userId}"`
      );
      res.status(403).json({ success: false, error: 'Access denied: You do not have permission to perform this action.' });
      return;
    }

    const allowedFields = [
      'title',
      'category',
      'description',
      'image',
      'color',
      'brand',
      'location',
      'specificLocation',
      'date',
      'lostDate',
      'approximateTime',
      'timeUnknown',
      'identifyingFeatures',
      'currentCustody',
      'status',
      'contactPreference',
    ];

    const updates: Partial<Item> = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        (updates as any)[key] = req.body[key];
      }
    }

    const updated = await db.updateItem(item.id, updates);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/items/:id
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await db.getItemById(req.params.id);
    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    const isOwner = req.user!.id === item.userId;
    const isAdmin = req.user!.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      console.warn(
        `[CampusFind Security Audit] 403 Forbidden: User "${req.user!.id}" (${req.user!.email}) attempted to delete item "${item.id}" owned by "${item.userId}"`
      );
      res.status(403).json({ success: false, error: 'Access denied: You are only allowed to delete your own report.' });
      return;
    }

    await db.deleteItem(item.id);
    res.json({ success: true, message: 'Item listing removed' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/items/:id/matches - potential matches for a specific item
router.get('/:id/matches', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await db.getItemById(req.params.id);
    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    const allMatches = await db.getMatchesForItem(item.id);
    const populated = await Promise.all(
      allMatches.map(async (match) => {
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

// POST /api/items/:id/report - flag inappropriate item
router.post('/:id/report', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await db.getItemById(req.params.id);
    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    const { reason } = req.body;
    if (!reason) {
      res.status(400).json({ success: false, error: 'Reason is required' });
      return;
    }

    const report = {
      id: `report-${crypto.randomUUID().slice(0, 8)}`,
      reporterId: req.user!.id,
      reporterName: req.user!.name,
      itemId: item.id,
      itemTitle: item.title,
      reason: reason.trim(),
      status: 'PENDING' as const,
      createdAt: new Date().toISOString(),
    };

    await db.addReport(report);
    res.status(201).json({ success: true, message: 'Report submitted for administrator review' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
