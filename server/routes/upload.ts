import { Router } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { storeImageBase64 } from '../services/storage.js';

const router = Router();

// POST /api/upload - securely store an image asset
router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { image, filename } = req.body;
    if (!image) {
      res.status(400).json({ success: false, error: 'No image data provided' });
      return;
    }

    const result = await storeImageBase64(image, filename);
    res.json({
      success: true,
      data: result,
    });
  } catch (err: any) {
    console.error('Upload error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to upload image' });
  }
});

export default router;
