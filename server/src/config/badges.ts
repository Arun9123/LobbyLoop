import type { BadgeCategory, BadgeLevel, UserDocument } from '../models/User.js';

export interface BadgeDefinition {
  id: string;
  category: BadgeCategory;
  level: BadgeLevel;
  title: string;
  description: string;
  target: number;
  rubyReward: number;
  getProgress: (user: UserDocument, extra?: { friendCount?: number }) => number;
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  // Wins
  {
    id: 'wins_5',
    category: 'wins',
    level: 'bronze',
    title: 'First Blood',
    description: 'Win 5 matches across any game.',
    target: 5,
    rubyReward: 25,
    getProgress: (u) => u.stats.gamesWon,
  },
  {
    id: 'wins_25',
    category: 'wins',
    level: 'silver',
    title: 'Contender',
    description: 'Win 25 matches across any game.',
    target: 25,
    rubyReward: 75,
    getProgress: (u) => u.stats.gamesWon,
  },
  {
    id: 'wins_100',
    category: 'wins',
    level: 'gold',
    title: 'Grand Champion',
    description: 'Win 100 matches across any game.',
    target: 100,
    rubyReward: 250,
    getProgress: (u) => u.stats.gamesWon,
  },

  // Win Streaks
  {
    id: 'streak_3',
    category: 'streak',
    level: 'bronze',
    title: 'Hat Trick',
    description: 'Reach a 3-win streak.',
    target: 3,
    rubyReward: 30,
    getProgress: (u) => u.stats.bestStreak,
  },
  {
    id: 'streak_5',
    category: 'streak',
    level: 'silver',
    title: 'On Fire',
    description: 'Reach a 5-win streak.',
    target: 5,
    rubyReward: 75,
    getProgress: (u) => u.stats.bestStreak,
  },
  {
    id: 'streak_10',
    category: 'streak',
    level: 'gold',
    title: 'Unstoppable',
    description: 'Reach a 10-win streak.',
    target: 10,
    rubyReward: 200,
    getProgress: (u) => u.stats.bestStreak,
  },

  // Daily Streaks
  {
    id: 'daily_3',
    category: 'daily_streak',
    level: 'bronze',
    title: 'Regular',
    description: 'Check in 3 days in a row.',
    target: 3,
    rubyReward: 30,
    getProgress: (u) => u.dailyStreak?.best ?? 0,
  },
  {
    id: 'daily_7',
    category: 'daily_streak',
    level: 'silver',
    title: 'Weekly Warrior',
    description: 'Check in 7 days in a row.',
    target: 7,
    rubyReward: 100,
    getProgress: (u) => u.dailyStreak?.best ?? 0,
  },
  {
    id: 'daily_30',
    category: 'daily_streak',
    level: 'ruby',
    title: 'Dedicated Legend',
    description: 'Check in 30 days in a row.',
    target: 30,
    rubyReward: 500,
    getProgress: (u) => u.dailyStreak?.best ?? 0,
  },

  // Games Played
  {
    id: 'played_10',
    category: 'games_played',
    level: 'bronze',
    title: 'Warming Up',
    description: 'Play 10 matches.',
    target: 10,
    rubyReward: 25,
    getProgress: (u) => u.stats.gamesPlayed,
  },
  {
    id: 'played_50',
    category: 'games_played',
    level: 'silver',
    title: 'Table Regular',
    description: 'Play 50 matches.',
    target: 50,
    rubyReward: 100,
    getProgress: (u) => u.stats.gamesPlayed,
  },
  {
    id: 'played_200',
    category: 'games_played',
    level: 'gold',
    title: 'Arcade Veteran',
    description: 'Play 200 matches.',
    target: 200,
    rubyReward: 300,
    getProgress: (u) => u.stats.gamesPlayed,
  },

  // Explorer (distinct games played)
  {
    id: 'explorer_5',
    category: 'explorer',
    level: 'bronze',
    title: 'Curious Mind',
    description: 'Try 5 different games.',
    target: 5,
    rubyReward: 40,
    getProgress: (u) => u.stats.perGame?.size ?? 0,
  },
  {
    id: 'explorer_10',
    category: 'explorer',
    level: 'silver',
    title: 'All-Rounder',
    description: 'Try 10 different games.',
    target: 10,
    rubyReward: 120,
    getProgress: (u) => u.stats.perGame?.size ?? 0,
  },

  // Time Played
  {
    id: 'time_1h',
    category: 'time',
    level: 'bronze',
    title: 'Hourglass',
    description: 'Spend 1 hour in matches.',
    target: 3600,
    rubyReward: 40,
    getProgress: (u) => u.stats.totalTimeSeconds,
  },
  {
    id: 'time_5h',
    category: 'time',
    level: 'silver',
    title: 'Night Owl',
    description: 'Spend 5 hours in matches.',
    target: 18000,
    rubyReward: 150,
    getProgress: (u) => u.stats.totalTimeSeconds,
  },

  // Referrals
  {
    id: 'ref_1',
    category: 'referral',
    level: 'bronze',
    title: 'Squad Starter',
    description: 'Refer 1 friend to LobbyLoop.',
    target: 1,
    rubyReward: 50,
    getProgress: (u) => u.referralCount,
  },
  {
    id: 'ref_5',
    category: 'referral',
    level: 'gold',
    title: 'Community Builder',
    description: 'Refer 5 friends to LobbyLoop.',
    target: 5,
    rubyReward: 250,
    getProgress: (u) => u.referralCount,
  },

  // Social (Friends)
  {
    id: 'social_1',
    category: 'social',
    level: 'bronze',
    title: 'Friendly Face',
    description: 'Make your first friend.',
    target: 1,
    rubyReward: 25,
    getProgress: (_u, extra) => extra?.friendCount ?? 0,
  },
  {
    id: 'social_5',
    category: 'social',
    level: 'silver',
    title: 'Inner Circle',
    description: 'Have 5 friends on LobbyLoop.',
    target: 5,
    rubyReward: 100,
    getProgress: (_u, extra) => extra?.friendCount ?? 0,
  },
];

export function evaluateNewBadges(
  user: UserDocument,
  extra?: { friendCount?: number }
): BadgeDefinition[] {
  const existing = new Set(user.badges.map((b) => b.id));
  const newlyUnlocked: BadgeDefinition[] = [];

  for (const def of BADGE_CATALOG) {
    if (existing.has(def.id)) continue;
    const progress = def.getProgress(user, extra);
    if (progress >= def.target) {
      user.badges.push({
        id: def.id,
        category: def.category,
        level: def.level,
        unlockedAt: new Date(),
      });
      existing.add(def.id);
      newlyUnlocked.push(def);
    }
  }

  return newlyUnlocked;
}
