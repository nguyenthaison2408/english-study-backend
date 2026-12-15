import mongoose from 'mongoose';

export interface AttachmentMeta { id: string; name: string; mime: string; size: number; }
export const attachmentFields = {
  id: { type: String, required: true }, name: { type: String, required: true },
  mime: { type: String, required: true }, size: { type: Number, required: true },
};
const schema = new mongoose.Schema({
  owner: { type: String, required: true, index: true },
  scope: { type: String, enum: ['post', 'chat'], required: true },
  recipient: { type: String },
  name: { type: String, required: true }, mime: { type: String, required: true },
  size: { type: Number, required: true }, data: { type: Buffer, required: true, select: false },
  expiresAt: { type: Date },
}, { timestamps: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.model('Attachment', schema);
