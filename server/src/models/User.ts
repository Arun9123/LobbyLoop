import mongoose, { Schema, type Document } from 'mongoose';

export interface PasskeyCredential {
  credentialID: string;
  publicKey: string; // base64url
  counter: number;
  transports?: string[];
}

export type BadgeCategory =
  | 'wins'
  | 'streak'
  | 'daily_streak'
  | 'time'
  | 'referral'
  | 'games_played'
  | 'explorer'
  | 'social';

export type BadgeLevel = 'bronze' | 'silver' | 'gold' | 'ruby';

export interface UserBadge {
  id: string;
  category: BadgeCategory;
  level: BadgeLevel;
  unlockedAt: Date;
}

export interface UserWallet {
  balance: number;
  lifetimeEarned: number;
}

export interface UserDailyStreak {
  current: number;
  best: number;
  lastClaimedDate?: string;
  lastClaimedAt?: Date;
  totalDaysActive: number;
}

export interface UserXp {
  total: number;
  dailyEarned: number;
  dailyDate?: string;
  levelUnlockedAt?: Map<string, Date> | Record<string, Date>;
}

export interface UserDocument extends Document {
  username: string;
  displayName: string;
  avatarId?: string;
  timezone?: string;
  referralCode: string;
  referredBy?: string;
  referralCount: number;
  authProvider: 'google' | 'passkey' | 'password';
  passwordHash?: string;
  securityQuestion?: string;
  securityAnswerHash?: string;
  googleId?: string;
  passkeys: PasskeyCredential[];
  wallet: UserWallet;
  dailyStreak: UserDailyStreak;
  xp: UserXp;
  stats: {
    totalTimeSeconds: number;
    gamesPlayed: number;
    gamesWon: number;
    currentStreak: number;
    bestStreak: number;
    perGame?: Map<string, { played: number; won: number }>;
  };
  badges: UserBadge[];
  preferences: {
    soundEnabled: boolean;
    darkMode: boolean;
    accentColor: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const PasskeySchema = new Schema<PasskeyCredential>(
  {
    credentialID: { type: String, required: true },
    publicKey: { type: String, required: true },
    counter: { type: Number, required: true, default: 0 },
    transports: [{ type: String }],
  },
  { _id: false }
);

const BadgeSchema = new Schema<UserBadge>(
  {
    id: { type: String, required: true },
    category: {
      type: String,
      enum: ['wins', 'streak', 'daily_streak', 'time', 'referral', 'games_played', 'explorer', 'social'],
      required: true,
    },
    level: { type: String, enum: ['bronze', 'silver', 'gold', 'ruby'], required: true },
    unlockedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const UserSchema = new Schema<UserDocument>(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, required: true, trim: true },
    avatarId: { type: String },
    timezone: { type: String, default: 'UTC' },
    referralCode: { type: String, required: true, unique: true, uppercase: true },
    referredBy: { type: String },
    referralCount: { type: Number, default: 0 },
    authProvider: { type: String, enum: ['google', 'passkey', 'password'], default: 'passkey' },
    passwordHash: { type: String },
    securityQuestion: { type: String },
    securityAnswerHash: { type: String },
    googleId: { type: String, sparse: true, unique: true },
    passkeys: { type: [PasskeySchema], default: [] },
    wallet: {
      balance: { type: Number, default: 0, min: 0 },
      lifetimeEarned: { type: Number, default: 0 },
    },
    dailyStreak: {
      current: { type: Number, default: 0 },
      best: { type: Number, default: 0 },
      lastClaimedDate: { type: String },
      lastClaimedAt: { type: Date },
      totalDaysActive: { type: Number, default: 0 },
    },
    xp: {
      total: { type: Number, default: 0, min: 0 },
      dailyEarned: { type: Number, default: 0, min: 0 },
      dailyDate: { type: String },
      levelUnlockedAt: { type: Map, of: Date, default: () => ({}) },
    },
    stats: {
      totalTimeSeconds: { type: Number, default: 0 },
      gamesPlayed: { type: Number, default: 0 },
      gamesWon: { type: Number, default: 0 },
      currentStreak: { type: Number, default: 0 },
      bestStreak: { type: Number, default: 0 },
      perGame: {
        type: Map,
        of: new Schema(
          {
            played: { type: Number, default: 0 },
            won: { type: Number, default: 0 },
          },
          { _id: false }
        ),
        default: {},
      },
    },
    badges: { type: [BadgeSchema], default: [] },
    preferences: {
      soundEnabled: { type: Boolean, default: true },
      darkMode: { type: Boolean, default: false },
      accentColor: { type: String, default: 'blue' },
    },
  },
  { timestamps: true }
);

export const UserModel = mongoose.model<UserDocument>('User', UserSchema);
