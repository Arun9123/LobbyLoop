import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type TransactionType = 'credit' | 'debit';

export type TransactionReason =
  | 'signup_bonus'
  | 'referral_referrer'
  | 'referral_referee'
  | 'daily_streak'
  | 'badge_unlock'
  | 'match_reward'
  | 'shop_purchase';

export interface TransactionDocument extends Document {
  userId: Types.ObjectId;
  type: TransactionType;
  amount: number;
  reason: TransactionReason;
  referenceId?: string;
  balanceAfter: number;
  meta?: Record<string, unknown>;
  createdAt: Date;
}

const TransactionSchema = new Schema<TransactionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true, min: 1 },
    reason: {
      type: String,
      enum: [
        'signup_bonus',
        'referral_referrer',
        'referral_referee',
        'daily_streak',
        'badge_unlock',
        'match_reward',
        'shop_purchase',
      ],
      required: true,
    },
    referenceId: { type: String, unique: true, sparse: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

TransactionSchema.index({ userId: 1, createdAt: -1 });

export const TransactionModel = mongoose.model<TransactionDocument>('Transaction', TransactionSchema);
