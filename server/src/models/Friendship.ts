import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface FriendshipDocument extends Document {
  requesterId: Types.ObjectId;
  recipientId: Types.ObjectId;
  status: 'pending' | 'accepted';
  source: 'request' | 'referral';
  createdAt: Date;
  updatedAt: Date;
}

const FriendshipSchema = new Schema<FriendshipDocument>(
  {
    requesterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'accepted'], default: 'pending' },
    source: { type: String, enum: ['request', 'referral'], default: 'request' },
  },
  { timestamps: true }
);

FriendshipSchema.index({ requesterId: 1, recipientId: 1 }, { unique: true });
FriendshipSchema.index({ recipientId: 1, status: 1 });

export const FriendshipModel = mongoose.model<FriendshipDocument>('Friendship', FriendshipSchema);
