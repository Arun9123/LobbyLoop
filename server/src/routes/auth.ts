import { Router, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { JWT_SECRET } from '../config/env.js';
import { isDBConnected } from '../db.js';
import { BADGE_CATALOG } from '../config/badges.js';
import { FriendshipModel } from '../models/Friendship.js';
import { TransactionModel } from '../models/Transaction.js';
import { UserModel, type UserDocument } from '../models/User.js';
import {
  ECONOMY_REWARDS,
  applyReferralReward,
  awardBadgesAndNotify,
  awardMatchXp,
  claimDailyStreak,
  creditRubies,
  getLevelInfo,
  getLocalDateString,
  resolveValidTimeZone,
} from '../services/economy.js';

const router = Router();

const RP_NAME = 'LobbyLoop';
const RP_ID = process.env.RP_ID || 'localhost';
const RP_ORIGIN = process.env.RP_ORIGIN || process.env.CLIENT_URL || 'http://localhost:5173';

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

const REFERRAL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

async function generateReferralCode(username: string): Promise<string> {
  const prefix = username.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'LLP';
  for (let attempt = 0; attempt < 20; attempt++) {
    let rand = '';
    for (let i = 0; i < 3; i++) {
      rand += REFERRAL_ALPHABET[Math.floor(Math.random() * REFERRAL_ALPHABET.length)];
    }
    const candidate = `${prefix}${rand}`;
    const exists = await UserModel.exists({ referralCode: candidate });
    if (!exists) return candidate;
  }
  // Fallback: 6-char fully random code
  let fallback = '';
  for (let i = 0; i < 6; i++) {
    fallback += REFERRAL_ALPHABET[Math.floor(Math.random() * REFERRAL_ALPHABET.length)];
  }
  return fallback;
}

function signToken(user: UserDocument): string {
  return jwt.sign({ userId: String(user._id), username: user.username }, JWT_SECRET);
}

function toPublicProfile(user: UserDocument) {
  const validTz = resolveValidTimeZone(user.timezone);
  const today = getLocalDateString(validTz);
  const dailyStreak = user.dailyStreak ?? { current: 0, best: 0, totalDaysActive: 0 };
  return {
    id: String(user._id),
    username: user.username,
    displayName: user.displayName,
    avatarId: user.avatarId,
    timezone: validTz,
    authProvider: user.authProvider ?? (user.googleId ? 'google' : user.passwordHash ? 'password' : 'passkey'),
    referralCode: user.referralCode,
    referredBy: user.referredBy,
    referralCount: user.referralCount,
    wallet: user.wallet ?? { balance: 0, lifetimeEarned: 0 },
    xp: {
      ...getLevelInfo(user.xp?.total ?? 0),
      levelUnlockedAt: (() => {
        const out: Record<string, string> = {};
        if (user.createdAt) {
          out['1'] = new Date(user.createdAt).toISOString();
        }
        const raw = user.xp?.levelUnlockedAt;
        if (raw instanceof Map) {
          for (const [k, v] of raw.entries()) {
            if (v) out[k] = new Date(v).toISOString();
          }
        } else if (raw && typeof raw === 'object') {
          for (const [k, v] of Object.entries(raw)) {
            if (v) out[k] = new Date(v as string | Date).toISOString();
          }
        }
        return out;
      })(),
    },
    createdAt: user.createdAt,
    dailyStreak: {
      current: dailyStreak.current ?? 0,
      best: dailyStreak.best ?? 0,
      lastClaimedDate: dailyStreak.lastClaimedDate,
      totalDaysActive: dailyStreak.totalDaysActive ?? 0,
      claimedToday: dailyStreak.lastClaimedDate === today,
    },
    stats: user.stats,
    badges: user.badges,
    preferences: user.preferences ?? { soundEnabled: true, darkMode: false, accentColor: 'blue' },
  };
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

    const user = await UserModel.create({
      username: rawUsername,
      displayName,
      avatarId,
      authProvider: 'passkey',
      referralCode: await generateReferralCode(rawUsername),
      passkeys: [
        {
          credentialID: regCred.id,
          publicKey: Buffer.from(regCred.publicKey).toString('base64url'),
          counter: regCred.counter,
          transports: credential?.response?.transports,
        },
      ],
    });

    await creditRubies(
      user,
      ECONOMY_REWARDS.SIGNUP_BONUS,
      'signup_bonus',
      `signup:${String(user._id)}`
    );
    await user.save();

    const requestedTz = typeof req.body?.timeZone === 'string' ? req.body.timeZone : undefined;
    if (requestedTz) {
      user.timezone = resolveValidTimeZone(requestedTz);
      await user.save();
    }

    if (referralInput) {
      await applyReferralReward(user, referralInput);
    }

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

// 5. Get Current Profile (auto-claims daily streak on app open)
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

  const requestedTz = typeof req.query.timeZone === 'string' ? req.query.timeZone : undefined;
  if (requestedTz) {
    const resolved = resolveValidTimeZone(requestedTz);
    if (user.timezone !== resolved) {
      user.timezone = resolved;
      await user.save();
    }
  }

  res.json({
    ok: true,
    token: signToken(user),
    user: toPublicProfile(user),
    dailyStreakAwarded: null,
  });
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
  if (typeof req.body?.timezone === 'string' && req.body.timezone.trim()) {
    user.timezone = resolveValidTimeZone(req.body.timezone);
  }
  if (req.body?.preferences && typeof req.body.preferences === 'object') {
    if (typeof req.body.preferences.soundEnabled === 'boolean') {
      user.preferences.soundEnabled = req.body.preferences.soundEnabled;
    }
    if (typeof req.body.preferences.darkMode === 'boolean') {
      user.preferences.darkMode = req.body.preferences.darkMode;
    }
    if (typeof req.body.preferences.accentColor === 'string') {
      user.preferences.accentColor = req.body.preferences.accentColor;
    }
  }

  await user.save();
  res.json({ ok: true, token: signToken(user), user: toPublicProfile(user) });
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
  const gameId = typeof req.body?.gameId === 'string' ? req.body.gameId.trim() : '';
  const durationSeconds = Math.max(0, Math.min(3600, Number(req.body?.durationSeconds) || 0));

  // Multiplayer match stats/rewards are recorded authoritatively by the socket server
  if (req.body?.mode === 'multiplayer') {
    res.status(403).json({
      ok: false,
      error: 'Multiplayer matches are recorded automatically by the server.',
    });
    return;
  }

  user.stats.gamesPlayed += 1;
  user.stats.totalTimeSeconds += durationSeconds;
  if (won) {
    user.stats.gamesWon += 1;
    user.stats.currentStreak += 1;
    user.stats.bestStreak = Math.max(user.stats.bestStreak, user.stats.currentStreak);
  } else {
    user.stats.currentStreak = 0;
  }

  if (gameId) {
    if (!user.stats.perGame) {
      user.stats.perGame = new Map();
    }
    const prev = user.stats.perGame.get(gameId) ?? { played: 0, won: 0 };
    user.stats.perGame.set(gameId, {
      played: prev.played + 1,
      won: prev.won + (won ? 1 : 0),
    });
  }

  const matchRubies =
    ECONOMY_REWARDS.MATCH_PLAYED + (won ? ECONOMY_REWARDS.MATCH_WON_BONUS : 0);
  await creditRubies(user, matchRubies, 'match_reward', undefined, { gameId, won });
  const matchMode = req.body?.mode === 'multiplayer' ? 'multiplayer' : 'local';
  const xpEarned = awardMatchXp(user, won, matchMode);

  const requestedTz = typeof req.body?.timeZone === 'string' ? req.body.timeZone : undefined;
  const streakResult = await claimDailyStreak(user, requestedTz);
  const newlyUnlockedBadges = await awardBadgesAndNotify(user);
  await user.save();
  res.json({
    ok: true,
    token: signToken(user),
    user: toPublicProfile(user),
    xpEarned,
    dailyStreakAwarded: streakResult.alreadyClaimed
      ? null
      : { current: streakResult.current, reward: streakResult.reward },
    rubiesEarned: matchRubies + newlyUnlockedBadges.reduce((s, b) => s + b.rubyReward, 0),
    newlyUnlockedBadges: newlyUnlockedBadges.map((b) => ({
      id: b.id,
      title: b.title,
      level: b.level,
      rubyReward: b.rubyReward,
    })),
  });
});

// 8. Username + Password Register
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), derived);
}

router.post('/password/register', async (req: Request, res: Response) => {
  try {
    const rawUsername = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.displayName || rawUsername).trim().slice(0, 20) || rawUsername;
    const avatarId = req.body?.avatarId ? String(req.body.avatarId) : undefined;
    const referralInput = String(req.body?.referralCode || '').trim().toUpperCase();
    const securityQuestion = String(req.body?.securityQuestion || '').trim();
    const securityAnswer = String(req.body?.securityAnswer || '').trim().toLowerCase();

    if (rawUsername.length < 3 || rawUsername.length > 20 || !/^[a-z0-9_]+$/.test(rawUsername)) {
      res.status(400).json({ ok: false, error: 'Username must be 3–20 characters (letters, numbers, underscores).' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ ok: false, error: 'Password must be at least 6 characters.' });
      return;
    }
    if (!securityQuestion || securityAnswer.length < 2) {
      res.status(400).json({ ok: false, error: 'Please choose a security question and provide an answer.' });
      return;
    }

    const existing = await UserModel.findOne({ username: rawUsername });
    if (existing) {
      res.status(409).json({ ok: false, error: 'Username is already taken.' });
      return;
    }

    const user = await UserModel.create({
      username: rawUsername,
      displayName,
      avatarId,
      authProvider: 'password',
      passwordHash: hashPassword(password),
      securityQuestion,
      securityAnswerHash: hashPassword(securityAnswer),
      referralCode: await generateReferralCode(rawUsername),
    });

    await creditRubies(
      user,
      ECONOMY_REWARDS.SIGNUP_BONUS,
      'signup_bonus',
      `signup:${String(user._id)}`
    );
    await user.save();

    const requestedTz = typeof req.body?.timeZone === 'string' ? req.body.timeZone : undefined;
    if (requestedTz) {
      user.timezone = resolveValidTimeZone(requestedTz);
      await user.save();
    }

    if (referralInput) {
      await applyReferralReward(user, referralInput);
    }

    res.json({ ok: true, token: signToken(user), user: toPublicProfile(user) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Registration failed.' });
  }
});

// 9. Username + Password Login
router.post('/password/login', async (req: Request, res: Response) => {
  try {
    const rawUsername = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const user = await UserModel.findOne({ username: rawUsername });
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ ok: false, error: 'Invalid username or password.' });
      return;
    }

    res.json({ ok: true, token: signToken(user), user: toPublicProfile(user) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Login failed.' });
  }
});

// 9b. Password Recovery via Security Question
router.post('/password/reset-question', async (req: Request, res: Response) => {
  const rawUsername = String(req.body?.username || '').trim().toLowerCase();
  const user = await UserModel.findOne({ username: rawUsername });
  if (!user || !user.securityQuestion) {
    res.status(404).json({ ok: false, error: 'No security question found for that username.' });
    return;
  }
  res.json({ ok: true, securityQuestion: user.securityQuestion });
});

router.post('/password/reset', async (req: Request, res: Response) => {
  const rawUsername = String(req.body?.username || '').trim().toLowerCase();
  const securityAnswer = String(req.body?.securityAnswer || '').trim().toLowerCase();
  const newPassword = String(req.body?.newPassword || '');

  if (newPassword.length < 6) {
    res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
    return;
  }

  const user = await UserModel.findOne({ username: rawUsername });
  if (!user || !user.securityAnswerHash || !verifyPassword(securityAnswer, user.securityAnswerHash)) {
    res.status(401).json({ ok: false, error: 'Incorrect security answer.' });
    return;
  }

  user.passwordHash = hashPassword(newPassword);
  await user.save();
  res.json({ ok: true, token: signToken(user), user: toPublicProfile(user) });
});

// 10. Google OAuth Start & Callback
router.get('/google', (req: Request, res: Response) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    res.status(503).send('Google login is not configured on this server.');
    return;
  }
  const serverBase = `${req.protocol}://${req.get('host')}`;
  const redirectUri = `${serverBase}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid profile email',
    prompt: 'select_account',
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

router.get('/google/callback', async (req: Request, res: Response) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const code = String(req.query.code || '');
  const clientOrigin = RP_ORIGIN.split(',')[0].trim();

  if (!clientId || !clientSecret || !code) {
    res.redirect(`${clientOrigin}/profile?authError=google_failed`);
    return;
  }

  try {
    const serverBase = `${req.protocol}://${req.get('host')}`;
    const redirectUri = `${serverBase}/api/auth/google/callback`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      res.redirect(`${clientOrigin}/profile?authError=google_failed`);
      return;
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const gUser = (await userRes.json()) as { id?: string; name?: string; email?: string };
    if (!gUser.id) {
      res.redirect(`${clientOrigin}/profile?authError=google_failed`);
      return;
    }

    let user = await UserModel.findOne({ googleId: gUser.id });
    if (!user) {
      const base = (gUser.name || gUser.email?.split('@')[0] || 'player')
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, 14) || 'player';
      let candidate = base;
      while (await UserModel.findOne({ username: candidate })) {
        candidate = `${base}_${Math.floor(10 + Math.random() * 90)}`;
      }
      user = await UserModel.create({
        username: candidate,
        displayName: (gUser.name || candidate).slice(0, 20),
        authProvider: 'google',
        googleId: gUser.id,
        referralCode: await generateReferralCode(candidate),
      });
      await creditRubies(
        user,
        ECONOMY_REWARDS.SIGNUP_BONUS,
        'signup_bonus',
        `signup:${String(user._id)}`
      );
      await user.save();
    }

    const token = signToken(user);
    res.redirect(`${clientOrigin}/profile?token=${encodeURIComponent(token)}`);
  } catch {
    res.redirect(`${clientOrigin}/profile?authError=google_failed`);
  }
});

// 11. Claim Referral Code (for Google OAuth or post-signup claim)
router.post('/referral/claim', async (req: Request, res: Response) => {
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

  if (user.referredBy) {
    res.status(409).json({ ok: false, error: 'Referral code already claimed.' });
    return;
  }

  const code = String(req.body?.referralCode || '').trim().toUpperCase();
  if (!code) {
    res.status(400).json({ ok: false, error: 'Please enter a referral code.' });
    return;
  }

  const result = await applyReferralReward(user, code);
  if (!result.applied) {
    res.status(404).json({ ok: false, error: 'Invalid or self referral code.' });
    return;
  }

  res.json({ ok: true, referrerUsername: result.referrerUsername, user: toPublicProfile(user) });
});

// 12. List Referred Users
router.get('/referrals', async (req: Request, res: Response) => {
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

  const referredUsers = await UserModel.find({ referredBy: String(user._id) })
    .select('username displayName avatarId createdAt')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.json({
    ok: true,
    referralCode: user.referralCode,
    referralCount: user.referralCount,
    referrals: referredUsers.map((u) => ({
      id: String(u._id),
      username: u.username,
      displayName: u.displayName,
      avatarId: u.avatarId,
      joinedAt: u.createdAt,
    })),
  });
});

// 13. Claim Daily Streak Bonus
router.post('/daily-streak/claim', async (req: Request, res: Response) => {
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

  const requestedTz = typeof req.body?.timeZone === 'string' ? req.body.timeZone : undefined;
  const result = await claimDailyStreak(user, requestedTz);
  res.json({ ok: true, ...result, user: toPublicProfile(user) });
});

// 14. Ruby Transaction History
router.get('/transactions', async (req: Request, res: Response) => {
  const userId = getAuthUserId(req);
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized.' });
    return;
  }

  const rows = await TransactionModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.json({
    ok: true,
    transactions: rows.map((t) => ({
      id: String(t._id),
      type: t.type,
      amount: t.amount,
      reason: t.reason,
      balanceAfter: t.balanceAfter,
      meta: t.meta,
      createdAt: t.createdAt,
    })),
  });
});

// 15. Full Badge Catalog with User Progress
router.get('/badges', async (req: Request, res: Response) => {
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

  const friendCount = await FriendshipModel.countDocuments({
    $or: [{ requesterId: user._id }, { recipientId: user._id }],
    status: 'accepted',
  });

  const unlockedMap = new Map(user.badges.map((b) => [b.id, b.unlockedAt]));
  const badges = BADGE_CATALOG.map((def) => {
    const unlockedAt = unlockedMap.get(def.id) ?? null;
    const progress = Math.min(def.target, def.getProgress(user, { friendCount }));
    return {
      id: def.id,
      category: def.category,
      level: def.level,
      title: def.title,
      description: def.description,
      target: def.target,
      progress,
      rubyReward: def.rubyReward,
      unlocked: Boolean(unlockedAt),
      unlockedAt,
    };
  });

  res.json({ ok: true, badges });
});

export default router;
