import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db } from '../db/index.js';
import { StoredUser } from '../db/seedData.js';
import { Item, Claim } from '../../src/types.js';

const JWT_SECRET = process.env.JWT_SECRET;

const resolvedJwtSecret =
  JWT_SECRET ||
  (process.env.NODE_ENV === 'test'
    ? 'campusfind-test-secret'
    : crypto.randomBytes(32).toString('hex'));

export interface AuthenticatedRequest extends Request {
  user?: StoredUser;
}

export function generateToken(user: StoredUser): string {
  const payload = {
    userId: user.id,
    role: user.role,
    email: user.email,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const dataStr = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', resolvedJwtSecret)
    .update(dataStr)
    .digest('base64url');
  return `${dataStr}.${signature}`;
}

export function verifyToken(token: string): { userId: string; role: string; email: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [dataStr, signature] = parts;
    const expectedSignature = crypto
      .createHmac('sha256', resolvedJwtSecret)
      .update(dataStr)
      .digest('base64url');

    if (signature !== expectedSignature) return null;

    const payload = JSON.parse(Buffer.from(dataStr, 'base64url').toString('utf-8'));
    if (payload.exp && Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Strips confidential credentials and tokens before sending user object to client
 */
export function toSafeUser(user: StoredUser) {
  const { passwordHash, salt, verificationToken, verificationTokenExpires, ...safe } = user;
  return safe;
}

/**
 * Optional authentication: attaches req.user if a valid token is provided
 */
export async function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const verified = verifyToken(token);
      if (verified) {
        const user = await db.getUserById(verified.userId);
        if (user) {
          req.user = user;
        }
      }
    }
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Required authentication middleware.
 * Verifies bearer token, ensures account exists, and enforces email verification.
 */
export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'Authentication required. Please log in.' });
      return;
    }

    const token = authHeader.substring(7);
    const verified = verifyToken(token);
    if (!verified) {
      res.status(401).json({ success: false, error: 'Your session has expired. Please log in again.' });
      return;
    }

    const user = await db.getUserById(verified.userId);
  if (!user) {
    res.status(401).json({ success: false, error: 'User account not found.' });
    return;
  }

  // Enforce email verification on protected routes
  if (user.emailVerified === false) {
    res.status(403).json({
      success: false,
      unverified: true,
      error: 'Please verify your email address before continuing.',
    });
    return;
  }

  req.user = user;
  next();
  } catch (err) {
    next(err);
  }
}

/**
 * Admin role requirement middleware.
 * Guarantees that only users with the ADMIN role can execute admin requests.
 */
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'ADMIN') {
      console.warn(
        `[CampusFind Security Audit] 403 Forbidden: User "${req.user?.id || 'unauthenticated'}" (${req.user?.email || 'no-email'}) attempted to access admin endpoint: ${req.method} ${req.originalUrl}`
      );
      res.status(403).json({
        success: false,
        error: 'Access denied: You do not have permission to perform this action.',
      });
      return;
    }
    next();
  });
}

/**
 * Privacy filter for Items:
 * Public views of FOUND items should NOT expose secret identifying features
 * unless the requester is an ADMIN or the person who reported it.
 */
export function sanitizeItemForViewer(item: Item, viewer?: StoredUser): Item {
  const isOwner = viewer && viewer.id === item.userId;
  const isAdmin = viewer && viewer.role === 'ADMIN';

  if (!isOwner && !isAdmin) {
    return {
      ...item,
      identifyingFeatures: item.identifyingFeatures
        ? 'Protected verification details (kept confidential for verified ownership proof)'
        : undefined,
      userEmail:
        item.contactPreference === 'IN_APP'
          ? undefined
          : item.userEmail,
    };
  }

  return item;
}

/**
 * Privacy filter for Claims:
 * Sensitive ownership verification details can only be viewed by the claimant or an ADMIN.
 */
export function sanitizeClaimForViewer(claim: Claim, viewer?: StoredUser): Claim | null {
  if (!viewer) return null;
  const isClaimant = viewer.id === claim.claimantId;
  const isAdmin = viewer.role === 'ADMIN';

  if (!isClaimant && !isAdmin) {
    return null;
  }
  return claim;
}
