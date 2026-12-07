import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface FriendshipDocument extends Document {
  requesterId: Types.ObjectId;
  recipientId: Types.ObjectId;
  status: 'pending' | 'accepted';
  createdAt: Date;
  updatedAt: Date;
}

const FriendshipSchema = new Schema<FriendshipDocument>(
  {
    requesterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'accepted'], default: 'pending' },
  },
  { timestamps: true }
);

FriendshipSchema.index({ requesterId: 1, recipientId: 1 }, { unique: true });

export const FriendshipModel = mongoose.model<FriendshipDocument>('Friendship', FriendshipSchema);
