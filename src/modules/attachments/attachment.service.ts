import mongoose from 'mongoose';
import { httpException } from '../../core/exceptions';
import Attachment, { AttachmentMeta } from './attachment.model';

export function detectFile(name: string, data: Buffer): string {
  const ext = name.split('.').pop()?.toLowerCase();
  const head = data.subarray(0, 16);
  if (ext === 'png' && head.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'image/png';
  if (['jpg','jpeg'].includes(ext || '') && head[0] === 255 && head[1] === 216 && head[2] === 255) return 'image/jpeg';
  if (ext === 'gif' && /^GIF8[79]a/.test(head.toString('ascii'))) return 'image/gif';
  if (ext === 'webp' && head.toString('ascii',0,4) === 'RIFF' && head.toString('ascii',8,12) === 'WEBP') return 'image/webp';
  if (ext === 'pdf' && head.toString('ascii',0,5) === '%PDF-') return 'application/pdf';
  if (ext === 'txt' && !data.includes(0)) { try { new TextDecoder('utf-8', { fatal: true }).decode(data); return 'text/plain'; } catch {} }
  const office: Record<string,string> = {docx:'wordprocessingml.document',xlsx:'spreadsheetml.sheet',pptx:'presentationml.presentation'};
  if (office[ext || ''] && head[0] === 80 && head[1] === 75 && head[2] === 3 && head[3] === 4) return 'application/vnd.openxmlformats-officedocument.' + office[ext!];
  if (ext === 'wav' && head.toString('ascii',0,4) === 'RIFF' && head.toString('ascii',8,12) === 'WAVE') return 'audio/wav';
  if (ext === 'mp3' && (head.toString('ascii',0,3) === 'ID3' || (head[0] === 255 && (head[1] & 224) === 224))) return 'audio/mpeg';
  throw new httpException(415, 'Tệp không được hỗ trợ hoặc nội dung không khớp định dạng. Chọn ảnh, PDF, TXT, DOCX, XLSX, PPTX, MP3 hoặc WAV.');
}
export function fileMeta(doc: any): AttachmentMeta { return { id: String(doc._id), name: doc.name, mime: doc.mime, size: doc.size }; }
export async function ownedAttachments(value: unknown, owner: string, scope: 'post' | 'chat', recipient?: string): Promise<AttachmentMeta[]> {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 3 || new Set(value).size !== value.length || value.some(id => typeof id !== 'string' || !mongoose.isValidObjectId(id))) throw new httpException(400, 'Tối đa 3 tệp hợp lệ cho mỗi bài viết hoặc tin nhắn.');
  const docs = await Attachment.find({ _id: { $in: value }, owner, scope, ...(scope === 'chat' ? { recipient } : {}) });
  if (docs.length !== value.length) throw new httpException(403, 'Tệp không thuộc tài khoản hoặc cuộc trò chuyện này.');
  return value.map(id => fileMeta(docs.find(d => String(d._id) === id)));
}
export async function retainAttachments(files: AttachmentMeta[]) {
  if (files.length) await Attachment.updateMany({ _id: { $in: files.map(f => f.id) } }, { $unset: { expiresAt: 1 } });
}
