import { Router, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env.js';
import { isDBConnected } from '../db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { NotificationModel } from '../models/Notification.js';

const router = Router();

function getAuthUserId(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as { userId?: string };
    return payload.userId ?? null;
  } catch {
    return null;
  }
}

router.use((_req, res, next) => {
  if (!isDBConnected()) {
    res.status(503).json({ ok: false, error: 'Database not connected.' });
    return;
  }
  next();
});

// List notifications + unread count
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }

  const [rows, unreadCount] = await Promise.all([
    NotificationModel.find({ userId }).sort({ createdAt: -1 }).limit(30).lean(),
    NotificationModel.countDocuments({ userId, read: false }),
  ]);

  res.json({
    ok: true,
    unreadCount,
    notifications: rows.map((n) => ({
      id: String(n._id),
      type: n.type,
      title: n.title,
      body: n.body,
      read: n.read,
      actionData: n.actionData,
      createdAt: n.createdAt,
    })),
  });
}));

// Mark one or all notifications as read
router.post('/read', asyncHandler(async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }

  if (req.body?.all === true) {
    await NotificationModel.updateMany({ userId, read: false }, { $set: { read: true } });
  } else if (req.body?.notificationId) {
    await NotificationModel.updateOne(
      { _id: String(req.body.notificationId), userId },
      { $set: { read: true } }
    );
  }

  const unreadCount = await NotificationModel.countDocuments({ userId, read: false });
  res.json({ ok: true, unreadCount });
}));

// Clear all notifications
router.delete('/', asyncHandler(async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }

  await NotificationModel.deleteMany({ userId });
  res.json({ ok: true, unreadCount: 0 });
}));

// Dismiss a notification
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }

  await NotificationModel.deleteOne({ _id: req.params.id, userId });
  const unreadCount = await NotificationModel.countDocuments({ userId, read: false });
  res.json({ ok: true, unreadCount });
}));

export default router;
