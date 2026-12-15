import express from 'express';
import mongoose from 'mongoose';
import authMiddleware, { optionalAuth } from '../../core/middleware/auth.middleware';
import { httpException } from '../../core/exceptions';
import User from '../users/user.model';
import Post from '../posts/post.model';
import Chat from '../chats/chat.model';
import Attachment from './attachment.model';
import { detectFile, fileMeta } from './attachment.service';

const router = express.Router();
router.post('/', authMiddleware, express.raw({ type: () => true, limit: '5mb' }), async (req, res, next) => {
  try {
    const data = req.body;
    if (!Buffer.isBuffer(data) || !data.length) throw new httpException(400, 'Chọn tệp cần tải lên.');
    const scope = req.query.scope;
    if (scope !== 'post' && scope !== 'chat') throw new httpException(400, 'Phạm vi tệp không hợp lệ.');
    let name: string;
    try { name = decodeURIComponent(req.header('x-file-name') || ''); } catch { throw new httpException(400, 'Tên tệp không hợp lệ.'); }
    name = name.replace(/[\\/\x00-\x1f\x7f"<>]/g, '-').trim().slice(0, 120);
    if (!name) throw new httpException(400, 'Tên tệp không hợp lệ.');
    const mime = detectFile(name, data);
    const recipient = scope === 'chat' && typeof req.query.recipient === 'string' ? req.query.recipient : undefined;
    if (scope === 'chat') {
      const user = await User.findOne({ userId: req.user.id }).select('friends');
      if (!recipient || !user?.friends?.includes(recipient)) throw new httpException(403, 'Chỉ đính kèm tệp trong cuộc trò chuyện với bạn bè.');
    }
    const [usage] = await Attachment.aggregate([{ $match: { owner: req.user.id } }, { $group: { _id: null, bytes: { $sum: '$size' } } }]);
    if ((usage?.bytes || 0) + data.length > 50 * 1024 * 1024) throw new httpException(413, 'Tài khoản đã dùng hết 50 MB dung lượng đính kèm.');
    const doc = await Attachment.create({ owner: req.user.id, scope, recipient, name, mime, size: data.length, data, expiresAt: new Date(Date.now() + 86400000) });
    res.status(201).json(fileMeta(doc));
  } catch (error) { next(error); }
});
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(String(req.params.id))) throw new httpException(404, 'Không tìm thấy tệp.');
    const file = await Attachment.findById(req.params.id);
    if (!file) throw new httpException(404, 'Không tìm thấy tệp.');
    const publicPost = file.scope === 'post' && await Post.exists({ 'attachments.id': String(file._id) });
    const actor = req.user?.id;
    const privateRecipient = file.scope === 'chat' && actor === file.recipient && await Chat.exists({ $or: [{ user1: actor }, { user2: actor }], 'messages.attachments.id': String(file._id) });
    if (!publicPost && actor !== file.owner && !privateRecipient) throw new httpException(actor ? 403 : 401, 'Bạn không có quyền xem tệp này.');
    const binary = await Attachment.findById(file._id).select('+data');
    if (!binary?.data) throw new httpException(404, 'Không tìm thấy nội dung tệp.');
    res.setHeader('Content-Type', file.mime!);
    res.setHeader('Content-Disposition', `attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(file.name!)}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', publicPost ? 'public, max-age=3600' : 'private, no-store');
    res.send(binary.data);
  } catch (error) { next(error); }
});
export default router;
