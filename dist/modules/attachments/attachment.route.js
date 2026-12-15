"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importDefault(require("mongoose"));
const auth_middleware_1 = __importStar(require("../../core/middleware/auth.middleware"));
const exceptions_1 = require("../../core/exceptions");
const user_model_1 = __importDefault(require("../users/user.model"));
const post_model_1 = __importDefault(require("../posts/post.model"));
const chat_model_1 = __importDefault(require("../chats/chat.model"));
const attachment_model_1 = __importDefault(require("./attachment.model"));
const attachment_service_1 = require("./attachment.service");
const router = express_1.default.Router();
router.post('/', auth_middleware_1.default, express_1.default.raw({ type: () => true, limit: '5mb' }), async (req, res, next) => {
    try {
        const data = req.body;
        if (!Buffer.isBuffer(data) || !data.length)
            throw new exceptions_1.httpException(400, 'Chọn tệp cần tải lên.');
        const scope = req.query.scope;
        if (scope !== 'post' && scope !== 'chat')
            throw new exceptions_1.httpException(400, 'Phạm vi tệp không hợp lệ.');
        let name;
        try {
            name = decodeURIComponent(req.header('x-file-name') || '');
        }
        catch {
            throw new exceptions_1.httpException(400, 'Tên tệp không hợp lệ.');
        }
        name = name.replace(/[\\/\x00-\x1f\x7f"<>]/g, '-').trim().slice(0, 120);
        if (!name)
            throw new exceptions_1.httpException(400, 'Tên tệp không hợp lệ.');
        const mime = (0, attachment_service_1.detectFile)(name, data);
        const recipient = scope === 'chat' && typeof req.query.recipient === 'string' ? req.query.recipient : undefined;
        if (scope === 'chat') {
            const user = await user_model_1.default.findOne({ userId: req.user.id }).select('friends');
            if (!recipient || !user?.friends?.includes(recipient))
                throw new exceptions_1.httpException(403, 'Chỉ đính kèm tệp trong cuộc trò chuyện với bạn bè.');
        }
        const [usage] = await attachment_model_1.default.aggregate([{ $match: { owner: req.user.id } }, { $group: { _id: null, bytes: { $sum: '$size' } } }]);
        if ((usage?.bytes || 0) + data.length > 50 * 1024 * 1024)
            throw new exceptions_1.httpException(413, 'Tài khoản đã dùng hết 50 MB dung lượng đính kèm.');
        const doc = await attachment_model_1.default.create({ owner: req.user.id, scope, recipient, name, mime, size: data.length, data, expiresAt: new Date(Date.now() + 86400000) });
        res.status(201).json((0, attachment_service_1.fileMeta)(doc));
    }
    catch (error) {
        next(error);
    }
});
router.get('/:id', auth_middleware_1.optionalAuth, async (req, res, next) => {
    try {
        if (!mongoose_1.default.isValidObjectId(String(req.params.id)))
            throw new exceptions_1.httpException(404, 'Không tìm thấy tệp.');
        const file = await attachment_model_1.default.findById(req.params.id);
        if (!file)
            throw new exceptions_1.httpException(404, 'Không tìm thấy tệp.');
        const publicPost = file.scope === 'post' && await post_model_1.default.exists({ 'attachments.id': String(file._id) });
        const actor = req.user?.id;
        const privateRecipient = file.scope === 'chat' && actor === file.recipient && await chat_model_1.default.exists({ $or: [{ user1: actor }, { user2: actor }], 'messages.attachments.id': String(file._id) });
        if (!publicPost && actor !== file.owner && !privateRecipient)
            throw new exceptions_1.httpException(actor ? 403 : 401, 'Bạn không có quyền xem tệp này.');
        const binary = await attachment_model_1.default.findById(file._id).select('+data');
        if (!binary?.data)
            throw new exceptions_1.httpException(404, 'Không tìm thấy nội dung tệp.');
        res.setHeader('Content-Type', file.mime);
        res.setHeader('Content-Disposition', `attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(file.name)}`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', publicPost ? 'public, max-age=3600' : 'private, no-store');
        res.send(binary.data);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
