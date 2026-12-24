import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db/index.js';
import {
  requireAuth,
  requireAdmin,
  AuthenticatedRequest,
  sanitizeClaimForViewer,
  sanitizeItemForViewer,
} from '../middleware/auth.js';
import { Claim, ClaimStatus, ItemStatus } from '../../src/types.js';

const router = Router();

// POST /api/claims - submit ownership claim
router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { itemId, verificationDetails } = req.body;

    if (!itemId || !verificationDetails) {
      res.status(400).json({ success: false, error: 'Item ID and verification details are required.' });
      return;
    }

    if (!verificationDetails.uniqueIdentifyingDetail || verificationDetails.uniqueIdentifyingDetail.trim().length < 5) {
      res.status(400).json({
        success: false,
        error: 'Please provide detailed unique identifying marks, serial numbers, or proof of ownership.',
      });
      return;
    }

    const item = await db.getItemById(itemId);
    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    if (item.userId === user.id) {
      res.status(400).json({ success: false, error: 'You reported this item yourself.' });
      return;
    }

    // Check if user already submitted a pending/review claim for this item
    const existingClaims = await db.getClaimsByItemId(itemId);
    const userExisting = existingClaims.find(
      (c) => c.claimantId === user.id && (c.status === 'Pending' || c.status === 'Under Review')
    );
    if (userExisting) {
      res.status(409).json({
        success: false,
        error: 'You already have an active claim under review for this item.',
      });
      return;
    }

    const newClaim: Claim = {
      id: `claim-${crypto.randomUUID().slice(0, 8)}`,
      itemId: item.id,
      claimantId: user.id,
      claimantName: user.name,
      claimantEmail: user.email,
      claimantRole: user.role,
      verificationDetails: {
        uniqueIdentifyingDetail: verificationDetails.uniqueIdentifyingDetail.trim(),
        approximatePurchaseDate: verificationDetails.approximatePurchaseDate?.trim() || '',
        additionalDescription: verificationDetails.additionalDescription?.trim() || '',
        supportingInformation: verificationDetails.supportingInformation?.trim() || '',
      },
      status: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.addClaim(newClaim);

    // Update item status to CLAIMED
    if (item.status === 'FOUND' || item.status === 'MATCHED') {
      await db.updateItem(item.id, { status: 'CLAIMED' });
    }

    // Notify admins of new claim
    const allUsers = await db.getUsers();
    const adminUsers = allUsers.filter((u) => u.role === 'ADMIN');
    for (const admin of adminUsers) {
      await db.addNotification({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: admin.id,
        type: 'CLAIM_SUBMITTED',
        title: 'New Ownership Claim Submitted',
        message: `${user.name} filed an ownership claim on "${item.title}". Verification is required.`,
        linkItemId: item.id,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    // Notify claimant
    await db.addNotification({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      type: 'CLAIM_SUBMITTED',
      title: 'Claim Submitted Successfully',
      message: `Your ownership claim for "${item.title}" has been received. Campus Safety will review your proof within 24-48 hours.`,
      linkItemId: item.id,
      read: false,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      success: true,
      data: newClaim,
      message: 'Claim submitted successfully. Our safety officers will review your verification proof.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/claims/my - my submitted claims
router.get('/my', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const claims = await db.getClaimsByClaimantId(req.user!.id);
    const populated = await Promise.all(
      claims.map(async (c) => {
        const item = await db.getItemById(c.itemId);
        return {
          ...c,
          item: item ? sanitizeItemForViewer(item, req.user) : undefined,
        };
      })
    );
    res.json({ success: true, data: populated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/claims/item/:itemId - get claims on an item (admin or item reporter)
router.get('/item/:itemId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await db.getItemById(req.params.itemId);
    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    const isAdmin = req.user!.role === 'ADMIN';
    const isOwner = req.user!.id === item.userId;

    if (!isAdmin && !isOwner) {
      res.status(403).json({ success: false, error: 'Not authorized to view claims for this item' });
      return;
    }

    const claims = await db.getClaimsByItemId(item.id);

    // If reporter is not admin, hide sensitive answers to avoid collusion
    const sanitizedClaims = claims.map((claim) => {
      if (isAdmin) return claim;
      return {
        ...claim,
        verificationDetails: {
          uniqueIdentifyingDetail: '[Confidential - Viewable by Campus Safety Admins only]',
          approximatePurchaseDate: '[Confidential]',
          additionalDescription: '[Confidential]',
          supportingInformation: '[Confidential]',
        },
      };
    });

    res.json({ success: true, data: sanitizedClaims });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/claims/:id/status - admin review claim
router.put('/:id/status', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { status, adminRemarks } = req.body as { status: ClaimStatus; adminRemarks?: string };
    const validStatuses: ClaimStatus[] = [
      'Pending',
      'Under Review',
      'Approved',
      'Rejected',
      'Completed',
    ];
    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({ success: false, error: 'A valid claim status is required.' });
      return;
    }

    const claim = await db.getClaimById(req.params.id);
    if (!claim) {
      res.status(404).json({ success: false, error: 'Claim not found' });
      return;
    }

    const updatedClaim = await db.updateClaim(claim.id, {
      status,
      adminRemarks: adminRemarks?.trim() || claim.adminRemarks,
    });

    const item = await db.getItemById(claim.itemId);

    // Sync Item status based on Claim state
    if (item) {
      let newItemStatus: ItemStatus = item.status;
      if (status === 'Approved') {
        newItemStatus = 'VERIFIED';
      } else if (status === 'Completed') {
        newItemStatus = 'RETURNED';
      } else if (status === 'Rejected') {
        // If rejected and no other approved claims, revert to FOUND
        const itemClaims = await db.getClaimsByItemId(item.id);
        const otherClaims = itemClaims.filter((c) => c.id !== claim.id);
        const hasOtherActive = otherClaims.some((c) => c.status === 'Pending' || c.status === 'Under Review' || c.status === 'Approved');
        if (!hasOtherActive) {
          newItemStatus = 'FOUND';
        }
      }
      await db.updateItem(item.id, { status: newItemStatus });
    }

    // Send notification to claimant
    let notifTitle = `Claim Update: ${status}`;
    let notifMsg = `Your claim for "${item?.title || 'item'}" is now marked as "${status}".`;
    if (status === 'Approved') {
      notifTitle = 'Claim Approved! Ready for Pick-up';
      notifMsg = `Congratulations! Your ownership has been verified for "${item?.title}". Please bring your student/staff ID to Campus Safety to retrieve it. Remarks: ${adminRemarks || 'None'}`;
    } else if (status === 'Rejected') {
      notifTitle = 'Claim Verification Not Approved';
      notifMsg = `Your claim for "${item?.title}" could not be verified with the provided details. Remarks: ${adminRemarks || 'Details did not match item features.'}`;
    } else if (status === 'Completed') {
      notifTitle = 'Item Successfully Returned';
      notifMsg = `Item "${item?.title}" has been recorded as picked up and returned to you.`;
    }

    await db.addNotification({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: claim.claimantId,
      type: 'CLAIM_STATUS',
      title: notifTitle,
      message: notifMsg,
      linkItemId: claim.itemId,
      read: false,
      createdAt: new Date().toISOString(),
    });

    res.json({ success: true, data: updatedClaim, itemStatus: item?.status });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
