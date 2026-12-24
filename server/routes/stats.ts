import { Router } from 'express';
import { db } from '../db/index.js';
import { calculatePublicStats } from '../services/platformStats.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    res.json({
      success: true,
      data: calculatePublicStats(await db.getItems()),
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: 'Public statistics are temporarily unavailable.',
    });
  }
});

export default router;
