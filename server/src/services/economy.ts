import type { Types } from 'mongoose';
import type { Server } from 'socket.io';
import { evaluateNewBadges, type BadgeDefinition } from '../config/badges.js';
import { FriendshipModel } from '../models/Friendship.js';
import {
  NotificationModel,
  type NotificationActionData,
  type NotificationType,
} from '../models/Notification.js';
import { TransactionModel, type TransactionReason } from '../models/Transaction.js';
import { UserModel, type UserDocument } from '../models/User.js';

export const ECONOMY_REWARDS = {
  SIGNUP_BONUS: 100,
  REFERRAL_REFERRER: 150,
  REFERRAL_REFEREE: 150,
  MATCH_PLAYED: 10,
  MATCH_WON_BONUS: 15, // Total 25 Rubies on a win
  DAILY_STREAK_SCHEDULE: [10, 15, 20, 30, 40, 50, 100] as const,
  XP_LOCAL_PLAYED: 5,
  XP_LOCAL_WON_BONUS: 10, // Total 15 XP on a local win
  XP_MULTI_PLAYED: 15,
  XP_MULTI_WON_BONUS: 35, // Total 50 XP on a multiplayer win
  XP_DAILY_CAP: 300,
};

export function getLevelInfo(totalXp: number) {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const level = Math.floor(Math.sqrt(safeXp / 250)) + 1;
  const currentLevelXp = (level - 1) * (level - 1) * 250;
  const nextLevelXp = level * level * 250;
  return {
    total: safeXp,
    level,
    progressXp: safeXp - currentLevelXp,
    neededXp: nextLevelXp - currentLevelXp,
  };
}

export function awardMatchXp(
  user: UserDocument,
  won: boolean,
  mode: 'local' | 'multiplayer' = 'local'
): number {
  const validTz = resolveValidTimeZone(user.timezone);
  const today = getLocalDateString(validTz);

  if (!user.xp) {
    user.xp = { total: 0, dailyEarned: 0 };
  }
  if (user.xp.dailyDate !== today) {
    user.xp.dailyDate = today;
    user.xp.dailyEarned = 0;
  }

  const base =
    mode === 'multiplayer' ? ECONOMY_REWARDS.XP_MULTI_PLAYED : ECONOMY_REWARDS.XP_LOCAL_PLAYED;
  const winBonus = won
    ? mode === 'multiplayer'
      ? ECONOMY_REWARDS.XP_MULTI_WON_BONUS
      : ECONOMY_REWARDS.XP_LOCAL_WON_BONUS
    : 0;
  const rawXp = base + winBonus;
  const remaining = Math.max(0, ECONOMY_REWARDS.XP_DAILY_CAP - user.xp.dailyEarned);
  const granted = Math.min(rawXp, remaining);

  const prevLevel = getLevelInfo(user.xp.total).level;
  user.xp.total += granted;
  user.xp.dailyEarned += granted;
  const newLevel = getLevelInfo(user.xp.total).level;
  if (newLevel > prevLevel) {
    const now = new Date();
    const map =
      user.xp.levelUnlockedAt instanceof Map
        ? user.xp.levelUnlockedAt
        : new Map<string, Date>(Object.entries(user.xp.levelUnlockedAt ?? {}));
    for (let lvl = prevLevel + 1; lvl <= newLevel; lvl += 1) {
      if (!map.has(String(lvl))) {
        map.set(String(lvl), now);
      }
    }
    user.xp.levelUnlockedAt = map;
  }
  return granted;
}

export function resolveValidTimeZone(timeZone?: string): string {
  const candidate = (timeZone || '').trim();
  if (!candidate) return 'UTC';
  try {
    Intl.DateTimeFormat('en-CA', { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return 'UTC';
  }
}

export function getLocalDateString(timeZone?: string, date = new Date()): string {
  const validTz = resolveValidTimeZone(timeZone);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: validTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getPreviousDateString(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() - 1);
  return utc.toISOString().slice(0, 10);
}

let ioInstance: Server | null = null;

export function setEconomyIO(io: Server): void {
  ioInstance = io;
}

export async function createNotification(
  userId: Types.ObjectId | string,
  payload: {
    type: NotificationType;
    title: string;
    body: string;
    actionData?: NotificationActionData;
    expiresAt?: Date;
  }
): Promise<void> {
  await NotificationModel.create({
    userId,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    actionData: payload.actionData,
    expiresAt: payload.expiresAt,
  });
  ioInstance?.to(`user:${String(userId)}`).emit('notifications:updated');
}

export async function creditRubies(
  user: UserDocument,
  amount: number,
  reason: TransactionReason,
  referenceId?: string,
  meta?: Record<string, unknown>
): Promise<{ credited: boolean; balance: number }> {
  if (amount <= 0) {
    return { credited: false, balance: user.wallet?.balance ?? 0 };
  }

  if (referenceId) {
    const existing = await TransactionModel.findOne({ referenceId }).lean();
    if (existing) {
      return { credited: false, balance: user.wallet?.balance ?? 0 };
    }
  }

  if (!user.wallet) {
    user.wallet = { balance: 0, lifetimeEarned: 0 };
  }
  user.wallet.balance += amount;
  user.wallet.lifetimeEarned += amount;

  try {
    await TransactionModel.create({
      userId: user._id,
      type: 'credit',
      amount,
      reason,
      referenceId,
      balanceAfter: user.wallet.balance,
      meta,
    });
  } catch (err: unknown) {
    // Handle duplicate referenceId race safely
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: number }).code === 11000) {
      user.wallet.balance -= amount;
      user.wallet.lifetimeEarned -= amount;
      return { credited: false, balance: user.wallet.balance };
    }
    throw err;
  }

  return { credited: true, balance: user.wallet.balance };
}

export async function debitRubies(
  user: UserDocument,
  amount: number,
  reason: TransactionReason,
  referenceId?: string,
  meta?: Record<string, unknown>
): Promise<{ ok: boolean; balance: number; error?: string }> {
  if (amount <= 0) {
    return { ok: false, balance: user.wallet?.balance ?? 0, error: 'Invalid amount.' };
  }
  const currentBalance = user.wallet?.balance ?? 0;
  if (currentBalance < amount) {
    return { ok: false, balance: currentBalance, error: 'Not enough Rubies.' };
  }

  user.wallet.balance = currentBalance - amount;
  await TransactionModel.create({
    userId: user._id,
    type: 'debit',
    amount,
    reason,
    referenceId,
    balanceAfter: user.wallet.balance,
    meta,
  });

  return { ok: true, balance: user.wallet.balance };
}

export async function awardBadgesAndNotify(
  user: UserDocument,
  includeFriendCount = false
): Promise<BadgeDefinition[]> {
  let friendCount: number | undefined;
  if (includeFriendCount) {
    friendCount = await FriendshipModel.countDocuments({
      $or: [{ requesterId: user._id }, { recipientId: user._id }],
      status: 'accepted',
    });
  }

  const newlyUnlocked = evaluateNewBadges(user, { friendCount });
  for (const badge of newlyUnlocked) {
    await creditRubies(
      user,
      badge.rubyReward,
      'badge_unlock',
      `badge:${String(user._id)}:${badge.id}`,
      { badgeId: badge.id, title: badge.title }
    );
    await createNotification(user._id, {
      type: 'badge_unlocked',
      title: `Badge Unlocked: ${badge.title}`,
      body: `You earned +${badge.rubyReward} Rubies for unlocking "${badge.title}".`,
      actionData: { badgeId: badge.id, amount: badge.rubyReward },
    });
  }
  return newlyUnlocked;
}

export async function applyReferralReward(
  newUser: UserDocument,
  referralCode: string
): Promise<{ applied: boolean; referrerUsername?: string }> {
  const code = referralCode.trim().toUpperCase();
  if (!code || newUser.referredBy) {
    return { applied: false };
  }

  const referrer = await UserModel.findOne({ referralCode: code });
  if (!referrer || String(referrer._id) === String(newUser._id)) {
    return { applied: false };
  }

  newUser.referredBy = String(referrer._id);
  referrer.referralCount += 1;

  // Credit both parties idempotently
  await creditRubies(
    referrer,
    ECONOMY_REWARDS.REFERRAL_REFERRER,
    'referral_referrer',
    `ref:referrer:${String(referrer._id)}:${String(newUser._id)}`,
    { referredUserId: String(newUser._id), referredUsername: newUser.username }
  );

  await creditRubies(
    newUser,
    ECONOMY_REWARDS.REFERRAL_REFEREE,
    'referral_referee',
    `ref:referee:${String(newUser._id)}`,
    { referrerId: String(referrer._id), referrerUsername: referrer.username }
  );

  // Auto-create accepted friendship between referrer and referee
  await FriendshipModel.findOneAndUpdate(
    {
      $or: [
        { requesterId: referrer._id, recipientId: newUser._id },
        { requesterId: newUser._id, recipientId: referrer._id },
      ],
    },
    {
      $setOnInsert: {
        requesterId: referrer._id,
        recipientId: newUser._id,
        status: 'accepted',
        source: 'referral',
      },
    },
    { upsert: true, new: true }
  );

  await awardBadgesAndNotify(referrer, true);
  await awardBadgesAndNotify(newUser, true);
  await referrer.save();
  await newUser.save();

  await createNotification(referrer._id, {
    type: 'referral_joined',
    title: 'Referral Joined!',
    body: `@${newUser.username} joined with your code. You earned +${ECONOMY_REWARDS.REFERRAL_REFERRER} Rubies and are now friends!`,
    actionData: {
      fromUserId: String(newUser._id),
      fromUsername: newUser.username,
      fromDisplayName: newUser.displayName,
      amount: ECONOMY_REWARDS.REFERRAL_REFERRER,
    },
  });

  await createNotification(newUser._id, {
    type: 'reward_earned',
    title: 'Referral Bonus!',
    body: `You received +${ECONOMY_REWARDS.REFERRAL_REFEREE} Rubies and became friends with @${referrer.username}.`,
    actionData: {
      fromUserId: String(referrer._id),
      fromUsername: referrer.username,
      fromDisplayName: referrer.displayName,
      amount: ECONOMY_REWARDS.REFERRAL_REFEREE,
    },
  });

  return { applied: true, referrerUsername: referrer.username };
}

export async function claimDailyStreak(
  user: UserDocument,
  requestedTimeZone?: string
): Promise<{
  alreadyClaimed: boolean;
  current: number;
  best: number;
  reward: number;
  claimedDate: string;
  timeZone: string;
}> {
  const validTz = resolveValidTimeZone(requestedTimeZone || user.timezone);
  user.timezone = validTz;

  const today = getLocalDateString(validTz);
  const yesterday = getPreviousDateString(today);

  if (!user.dailyStreak) {
    user.dailyStreak = { current: 0, best: 0, totalDaysActive: 0 };
  }

  if (user.dailyStreak.lastClaimedDate === today) {
    return {
      alreadyClaimed: true,
      current: user.dailyStreak.current,
      best: user.dailyStreak.best,
      reward: 0,
      claimedDate: today,
      timeZone: validTz,
    };
  }

  const nextStreak =
    user.dailyStreak.lastClaimedDate === yesterday ? user.dailyStreak.current + 1 : 1;

  user.dailyStreak.current = nextStreak;
  user.dailyStreak.best = Math.max(user.dailyStreak.best, nextStreak);
  user.dailyStreak.lastClaimedDate = today;
  user.dailyStreak.lastClaimedAt = new Date();
  user.dailyStreak.totalDaysActive += 1;

  const schedule = ECONOMY_REWARDS.DAILY_STREAK_SCHEDULE;
  const reward = schedule[Math.min(nextStreak - 1, schedule.length - 1)];

  await creditRubies(
    user,
    reward,
    'daily_streak',
    `daily:${String(user._id)}:${today}`,
    { streakDay: nextStreak }
  );

  await awardBadgesAndNotify(user);
  await user.save();

  return {
    alreadyClaimed: false,
    current: user.dailyStreak.current,
    best: user.dailyStreak.best,
    reward,
    claimedDate: today,
    timeZone: validTz,
  };
}
