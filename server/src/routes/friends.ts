import { Router, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import { isDBConnected } from '../db.js';
import { FriendshipModel } from '../models/Friendship.js';
import { UserModel } from '../models/User.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'lobbyloop-dev-secret-change-in-prod';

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

// List friends and pending requests
router.get('/', async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }

  const rows = await FriendshipModel.find({
    $or: [{ requesterId: userId }, { recipientId: userId }],
  })
    .populate('requesterId', 'username displayName avatarId stats.gamesWon')
    .populate('recipientId', 'username displayName avatarId stats.gamesWon');

  const friends: Array<{ friendshipId: string; id: string; username: string; displayName: string; avatarId?: string; wins: number }> = [];
  const incoming: Array<{ friendshipId: string; id: string; username: string; displayName: string; avatarId?: string }> = [];
  const outgoing: Array<{ friendshipId: string; id: string; username: string; displayName: string; avatarId?: string }> = [];

  for (const row of rows) {
    const reqUser = row.requesterId as unknown as { _id: unknown; username: string; displayName: string; avatarId?: string; stats?: { gamesWon?: number } };
    const recUser = row.recipientId as unknown as { _id: unknown; username: string; displayName: string; avatarId?: string; stats?: { gamesWon?: number } };
    if (!reqUser || !recUser) continue;

    const isRequester = String(reqUser._id) === userId;
    const other = isRequester ? recUser : reqUser;

    if (row.status === 'accepted') {
      friends.push({
        friendshipId: String(row._id),
        id: String(other._id),
        username: other.username,
        displayName: other.displayName,
        avatarId: other.avatarId,
        wins: other.stats?.gamesWon ?? 0,
      });
    } else if (isRequester) {
      outgoing.push({
        friendshipId: String(row._id),
        id: String(other._id),
        username: other.username,
        displayName: other.displayName,
        avatarId: other.avatarId,
      });
    } else {
      incoming.push({
        friendshipId: String(row._id),
        id: String(other._id),
        username: other.username,
        displayName: other.displayName,
        avatarId: other.avatarId,
      });
    }
  }

  res.json({ ok: true, friends, incoming, outgoing });
});

// Send friend request by username
router.post('/request', async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }

  const targetUsername = String(req.body?.username || '').trim().toLowerCase();
  const target = await UserModel.findOne({ username: targetUsername });
  if (!target) {
    res.status(404).json({ ok: false, error: `User "@${targetUsername}" not found.` });
    return;
  }

  if (String(target._id) === userId) {
    res.status(400).json({ ok: false, error: 'You cannot add yourself.' });
    return;
  }

  const existing = await FriendshipModel.findOne({
    $or: [
      { requesterId: userId, recipientId: target._id },
      { requesterId: target._id, recipientId: userId },
    ],
  });

  if (existing) {
    res.status(409).json({
      ok: false,
      error: existing.status === 'accepted' ? 'Already friends!' : 'Request already pending.',
    });
    return;
  }

  await FriendshipModel.create({ requesterId: userId, recipientId: target._id, status: 'pending' });
  res.json({ ok: true });
});

// Accept friend request
router.post('/accept', async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }

  const friendshipId = String(req.body?.friendshipId || '');
  const row = await FriendshipModel.findOne({ _id: friendshipId, recipientId: userId, status: 'pending' });
  if (!row) {
    res.status(404).json({ ok: false, error: 'Friend request not found.' });
    return;
  }

  row.status = 'accepted';
  await row.save();
  res.json({ ok: true });
});

// Remove friend or decline/cancel request
router.delete('/:id', async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }

  await FriendshipModel.deleteOne({
    _id: req.params.id,
    $or: [{ requesterId: userId }, { recipientId: userId }],
  });
  res.json({ ok: true });
});

export default router;
