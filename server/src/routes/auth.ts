import { Router, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { isDBConnected } from '../db.js';
import { UserModel, type UserBadge, type UserDocument } from '../models/User.js';

const router = Router();

const RP_NAME = 'LobbyLoop';
const RP_ID = process.env.RP_ID || 'localhost';
const RP_ORIGIN = process.env.RP_ORIGIN || process.env.CLIENT_URL || 'http://localhost:5173';
const JWT_SECRET = process.env.JWT_SECRET || 'lobbyloop-dev-secret-change-in-prod';

// In-memory challenge store (short-lived, 5 min TTL)
const challenges = new Map<string, { challenge: string; expiresAt: number }>();

function setChallenge(key: string, challenge: string) {
  challenges.set(key, { challenge, expiresAt: Date.now() + 5 * 60 * 1000 });
}

function consumeChallenge(key: string): string | null {
  const entry = challenges.get(key);
  challenges.delete(key);
  if (!entry || entry.expiresAt < Date.now()) return null;
  return entry.challenge;
}

function generateReferralCode(username: string): string {
  const prefix = username.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'LLP';
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${prefix}${rand}`;
}

function signToken(user: UserDocument): string {
  return jwt.sign({ userId: String(user._id), username: user.username }, JWT_SECRET, {
    expiresIn: '30d',
  });
}

function toPublicProfile(user: UserDocument) {
  return {
    id: String(user._id),
    username: user.username,
    displayName: user.displayName,
    avatarId: user.avatarId,
    referralCode: user.referralCode,
    referralCount: user.referralCount,
    stats: user.stats,
    badges: user.badges,
  };
}

function evaluateBadges(user: UserDocument): void {
  const existing = new Set(user.badges.map((b) => b.id));
  const add = (id: string, category: UserBadge['category'], level: UserBadge['level']) => {
    if (!existing.has(id)) {
      user.badges.push({ id, category, level, unlockedAt: new Date() });
      existing.add(id);
    }
  };

  if (user.stats.gamesWon >= 5) add('wins_5', 'wins', 'bronze');
  if (user.stats.gamesWon >= 25) add('wins_25', 'wins', 'silver');
  if (user.stats.gamesWon >= 100) add('wins_100', 'wins', 'gold');

  if (user.stats.bestStreak >= 3) add('streak_3', 'streak', 'bronze');
  if (user.stats.bestStreak >= 5) add('streak_5', 'streak', 'silver');
  if (user.stats.bestStreak >= 10) add('streak_10', 'streak', 'gold');

  if (user.stats.totalTimeSeconds >= 3600) add('time_1h', 'time', 'bronze');
  if (user.stats.totalTimeSeconds >= 18000) add('time_5h', 'time', 'silver');

  if (user.referralCount >= 1) add('ref_1', 'referral', 'bronze');
  if (user.referralCount >= 5) add('ref_5', 'referral', 'silver');
}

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
    res.status(503).json({
      ok: false,
      error: 'Profile database is not configured on this server yet.',
    });
    return;
  }
  next();
});

// 1. Passkey Registration Options
router.post('/passkey/register-options', async (req: Request, res: Response) => {
  try {
    const rawUsername = String(req.body?.username || '').trim().toLowerCase();
    if (rawUsername.length < 3 || rawUsername.length > 20 || !/^[a-z0-9_]+$/.test(rawUsername)) {
      res.status(400).json({
        ok: false,
        error: 'Username must be 3–20 characters (letters, numbers, underscores).',
      });
      return;
    }

    const existing = await UserModel.findOne({ username: rawUsername });
    if (existing) {
      res.status(409).json({ ok: false, error: 'Username is already taken.' });
      return;
    }

    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID: RP_ID,
      userName: rawUsername,
      attestationType: 'none',
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
    });

    setChallenge(`reg:${rawUsername}`, options.challenge);
    res.json({ ok: true, options });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to start registration.' });
  }
});

// 2. Passkey Registration Verify
router.post('/passkey/register-verify', async (req: Request, res: Response) => {
  try {
    const rawUsername = String(req.body?.username || '').trim().toLowerCase();
    const displayName = String(req.body?.displayName || rawUsername).trim().slice(0, 20) || rawUsername;
    const avatarId = req.body?.avatarId ? String(req.body.avatarId) : undefined;
    const referralInput = String(req.body?.referralCode || '').trim().toUpperCase();
    const credential = req.body?.credential;

    const expectedChallenge = consumeChallenge(`reg:${rawUsername}`);
    if (!expectedChallenge) {
      res.status(400).json({ ok: false, error: 'Registration challenge expired. Please try again.' });
      return;
    }

    const verification = await verifyRegistrationResponse({
      response: credential,
      expectedChallenge,
      expectedOrigin: RP_ORIGIN,
      expectedRPID: RP_ID,
    });

    if (!verification.verified || !verification.registrationInfo) {
      res.status(400).json({ ok: false, error: 'Passkey verification failed.' });
      return;
    }

    const { credential: regCred } = verification.registrationInfo;

    let referredBy: string | undefined;
    if (referralInput) {
      const referrer = await UserModel.findOne({ referralCode: referralInput });
      if (referrer) {
        referredBy = String(referrer._id);
        referrer.referralCount += 1;
        evaluateBadges(referrer);
        await referrer.save();
      }
    }

    const user = await UserModel.create({
      username: rawUsername,
      displayName,
      avatarId,
      referralCode: generateReferralCode(rawUsername),
      referredBy,
      passkeys: [
        {
          credentialID: regCred.id,
          publicKey: Buffer.from(regCred.publicKey).toString('base64url'),
          counter: regCred.counter,
          transports: credential?.response?.transports,
        },
      ],
    });

    const token = signToken(user);
    res.json({ ok: true, token, user: toPublicProfile(user) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Registration failed.' });
  }
});

// 3. Passkey Login Options
router.post('/passkey/login-options', async (req: Request, res: Response) => {
  try {
    const rawUsername = String(req.body?.username || '').trim().toLowerCase();
    const user = await UserModel.findOne({ username: rawUsername });
    if (!user || user.passkeys.length === 0) {
      res.status(404).json({ ok: false, error: 'No passkey found for that username.' });
      return;
    }

    const options = await generateAuthenticationOptions({
      rpID: RP_ID,
      allowCredentials: user.passkeys.map((pk) => ({
        id: pk.credentialID,
      })),
      userVerification: 'preferred',
    });

    setChallenge(`login:${rawUsername}`, options.challenge);
    res.json({ ok: true, options });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to start login.' });
  }
});

// 4. Passkey Login Verify
router.post('/passkey/login-verify', async (req: Request, res: Response) => {
  try {
    const rawUsername = String(req.body?.username || '').trim().toLowerCase();
    const credential = req.body?.credential;

    const user = await UserModel.findOne({ username: rawUsername });
    if (!user) {
      res.status(404).json({ ok: false, error: 'User not found.' });
      return;
    }

    const expectedChallenge = consumeChallenge(`login:${rawUsername}`);
    if (!expectedChallenge) {
      res.status(400).json({ ok: false, error: 'Login challenge expired. Please try again.' });
      return;
    }

    const passkey = user.passkeys.find((pk) => pk.credentialID === credential?.id);
    if (!passkey) {
      res.status(400).json({ ok: false, error: 'Passkey not recognized.' });
      return;
    }

    const verification = await verifyAuthenticationResponse({
      response: credential,
      expectedChallenge,
      expectedOrigin: RP_ORIGIN,
      expectedRPID: RP_ID,
      credential: {
        id: passkey.credentialID,
        publicKey: Buffer.from(passkey.publicKey, 'base64url'),
        counter: passkey.counter,
      },
    });

    if (!verification.verified) {
      res.status(401).json({ ok: false, error: 'Passkey authentication failed.' });
      return;
    }

    passkey.counter = verification.authenticationInfo.newCounter;
    await user.save();

    const token = signToken(user);
    res.json({ ok: true, token, user: toPublicProfile(user) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Login failed.' });
  }
});

// 5. Get Current Profile
router.get('/me', async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }
  const user = await UserModel.findById(userId);
  if (!user) {
    res.status(404).json({ ok: false, error: 'User not found.' });
    return;
  }
  res.json({ ok: true, user: toPublicProfile(user) });
});

// 6. Update Profile (displayName, avatarId)
router.patch('/me', async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }
  const user = await UserModel.findById(userId);
  if (!user) {
    res.status(404).json({ ok: false, error: 'User not found.' });
    return;
  }

  if (typeof req.body?.displayName === 'string' && req.body.displayName.trim()) {
    user.displayName = req.body.displayName.trim().slice(0, 20);
  }
  if (typeof req.body?.avatarId === 'string') {
    user.avatarId = req.body.avatarId;
  }

  await user.save();
  res.json({ ok: true, user: toPublicProfile(user) });
});

// 7. Record Match Stats & Unlock Badges
router.post('/record-match', async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }
  const user = await UserModel.findById(userId);
  if (!user) {
    res.status(404).json({ ok: false, error: 'User not found.' });
    return;
  }

  const won = Boolean(req.body?.won);
  const durationSeconds = Math.max(0, Math.min(3600, Number(req.body?.durationSeconds) || 0));

  user.stats.gamesPlayed += 1;
  user.stats.totalTimeSeconds += durationSeconds;
  if (won) {
    user.stats.gamesWon += 1;
    user.stats.currentStreak += 1;
    user.stats.bestStreak = Math.max(user.stats.bestStreak, user.stats.currentStreak);
  } else {
    user.stats.currentStreak = 0;
  }

  evaluateBadges(user);
  await user.save();
  res.json({ ok: true, user: toPublicProfile(user) });
});

export default router;
