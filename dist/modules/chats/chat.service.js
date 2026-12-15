"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const attachment_service_1 = require("../attachments/attachment.service");
const socket_1 = __importDefault(require("../../core/socket/socket"));
const exceptions_1 = require("../../core/exceptions");
const users_1 = require("../users");
const chat_model_1 = __importDefault(require("./chat.model"));
class ChatService {
    async sendMessage(userId, dto) {
        if (typeof dto.to !== 'string' || (dto.text !== undefined && typeof dto.text !== 'string') || (!dto.text?.trim() && !dto.attachments?.length) || (dto.text?.length || 0) > 10000) {
            throw new exceptions_1.httpException(400, "Thiếu dữ liệu gửi tin nhắn");
        }
        // Không cho gửi cho chính mình
        if (userId === dto.to) {
            throw new exceptions_1.httpException(400, "Không thể gửi tin nhắn cho chính mình");
        }
        // Lấy user gửi
        const user = await users_1.UserSchema.findOne({ userId: userId }).select("-password").exec();
        if (!user)
            throw new exceptions_1.httpException(400, "Không có user");
        //  Lấy user nhận 
        const toUser = await users_1.UserSchema.findOne({ userId: dto.to }).select("-password").exec();
        if (!toUser)
            throw new exceptions_1.httpException(400, "Không có user để gửi");
        if (!user.friends?.includes(dto.to))
            throw new exceptions_1.httpException(403, 'Chỉ có thể nhắn tin với bạn bè');
        const attachments = await (0, attachment_service_1.ownedAttachments)(dto.attachments, userId, 'chat', dto.to);
        // gộp cặp user
        const ids = [userId, dto.to].sort();
        const user1 = ids[0];
        const user2 = ids[1];
        //ạo message
        const message = {
            from: userId,
            to: dto.to,
            text: dto.text?.trim() || '',
            attachments,
            read: false,
            date: new Date(),
            show_on_from: true,
            show_on_to: true,
        };
        const update = {
            $setOnInsert: { user1, user2, start_date: new Date() },
            $set: { recent_date: new Date() },
            $push: { messages: { $each: [message], $position: 0 } },
        };
        let chat;
        try {
            chat = await chat_model_1.default.findOneAndUpdate({ user1, user2 }, update, { new: true, upsert: true, runValidators: true });
        }
        catch (error) {
            if (error.code !== 11000)
                throw error;
            chat = await chat_model_1.default.findOneAndUpdate({ user1, user2 }, update, { new: true, runValidators: true });
        }
        if (!chat)
            throw new exceptions_1.httpException(500, 'Không thể lưu tin nhắn');
        await (0, attachment_service_1.retainAttachments)(attachments);
        socket_1.default.emitToUser(dto.to, 'message:receive', { from: userId, message: dto.text, chatId: chat._id, timestamp: message.date });
        return chat;
    }
    async getChat(userId) {
        const user = await users_1.UserSchema.findOne({ userId: userId }).select("-password").exec();
        if (!user)
            throw new exceptions_1.httpException(400, "Không có user");
        const chat = await chat_model_1.default.find({ $or: [{ user1: userId }, { user2: userId }], }).sort({ recent_date: -1 }).exec();
        return chat;
    }
}
exports.default = ChatService;
