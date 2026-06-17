import mongoose, { Document, Schema } from 'mongoose';

export interface ISession extends Document {
  userId: mongoose.Types.ObjectId;
  sessionId: string;
  refreshToken: string;
  refreshTokenExpires: Date;
  userAgent: string;
  browser: string;
  os: string;
  device: string;
  ip: string;
  fingerprint: string;
  isActive: boolean;
  lastAccessedAt: Date;
  createdAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      unique: true,
    },
    refreshToken: {
      type: String,
      required: true,
    },
    refreshTokenExpires: {
      type: Date,
      required: true,
    },
    userAgent: {
      type: String,
      required: true,
    },
    browser: String,
    os: String,
    device: String,
    ip: String,
    fingerprint: String,
    isActive: {
      type: Boolean,
      default: true,
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

sessionSchema.index({ userId: 1, isActive: 1 });
sessionSchema.index({ refreshTokenExpires: 1 }, { expireAfterSeconds: 0 });

export const Session = mongoose.model<ISession>('Session', sessionSchema);
