import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type NotificationType =
  | 'friend_request'
  | 'friend_accepted'
  | 'referral_joined'
  | 'reward_earned'
  | 'badge_unlocked'
  | 'game_invite';

export interface NotificationActionData {
  friendshipId?: string;
  fromUserId?: string;
  fromUsername?: string;
  fromDisplayName?: string;
  roomCode?: string;
  gameId?: string;
  badgeId?: string;
  amount?: number;
}

export interface NotificationDocument extends Document {
  userId: Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  actionData?: NotificationActionData;
  expiresAt?: Date;
  createdAt: Date;
}

const NotificationSchema = new Schema<NotificationDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'friend_request',
        'friend_accepted',
        'referral_joined',
        'reward_earned',
        'badge_unlocked',
        'game_invite',
      ],
      required: true,
    },
    title: { type: String, required: true },
    body: { type: String, required: true },
    read: { type: Boolean, default: false },
    actionData: { type: Schema.Types.Mixed },
    expiresAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const NotificationModel = mongoose.model<NotificationDocument>('Notification', NotificationSchema);
