"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// core/services/socket.service.ts
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const user_model_1 = __importDefault(require("../../modules/users/user.model"));
const origins_1 = require("../config/origins");
const utils_1 = require("../utils");
class SocketService {
    constructor() {
        this.io = null;
        this.userSockets = new Map(); // userId -> socketId
        this.socketUsers = new Map(); // socketId -> userId
    }
    initialize(server) {
        this.io = new socket_io_1.Server(server, {
            cors: {
                origin: (0, origins_1.allowedOrigins)(),
                credentials: true,
                methods: ['GET', 'POST']
            },
            transports: ['websocket', 'polling']
        });
        this.io.use(async (socket, next) => {
            try {
                const token = socket.handshake.auth?.token;
                if (typeof token !== 'string')
                    throw new Error('Authentication required');
                const payload = jsonwebtoken_1.default.verify(token, process.env.JWT_TOKEN_SECRET, { algorithms: ['HS256'] });
                const user = await user_model_1.default.findOne({ userId: payload.id }).select('userId');
                if (!user)
                    throw new Error('User not found');
                socket.data.userId = user.userId;
                next();
            }
            catch {
                next(new Error('Authentication required'));
            }
        });
        this.io.on('connection', (socket) => {
            const userId = socket.data.userId;
            const oldId = this.userSockets.get(userId);
            this.userSockets.set(userId, socket.id);
            this.socketUsers.set(socket.id, userId);
            if (oldId && oldId !== socket.id) {
                this.socketUsers.delete(oldId);
                this.io?.sockets.sockets.get(oldId)?.disconnect(true);
            }
            this.broadcastOnlineUsers();
            // Realtime message notifications are emitted only after the REST API saves a message.
            const typing = (active) => async (data) => {
                if (!data || typeof data.to !== 'string' || !this.socketUsers.has(socket.id))
                    return;
                try {
                    const sender = await user_model_1.default.findOne({ userId, friends: data.to }).select('userId');
                    if (sender)
                        this.emitToUser(data.to, 'typing:receive', { from: userId, isTyping: active });
                }
                catch (error) {
                    utils_1.Logger.error(error);
                }
            };
            socket.on('typing:start', typing(true));
            socket.on('typing:stop', typing(false));
            // Xử lý khi socket disconnect
            socket.on('disconnect', () => {
                const userId = this.socketUsers.get(socket.id);
                if (userId) {
                    if (this.userSockets.get(userId) === socket.id)
                        this.userSockets.delete(userId);
                    this.socketUsers.delete(socket.id);
                    utils_1.Logger.info(` User ${userId} disconnected (socket ${socket.id})`);
                    // Broadcast lại danh sách online users
                    this.broadcastOnlineUsers();
                }
            });
        });
        utils_1.Logger.info('Socket.IO initialized');
    }
    // Broadcast danh sách users online
    broadcastOnlineUsers() {
        if (!this.io)
            return;
        const onlineUserIds = Array.from(this.userSockets.keys());
        this.io.emit('users:online', onlineUserIds);
        utils_1.Logger.info(` Broadcasted online users: [${onlineUserIds.join(', ')}]`);
    }
    // Lấy danh sách users online
    getOnlineUsers() {
        return Array.from(this.userSockets.keys());
    }
    // Kiểm tra user có online không
    isUserOnline(userId) {
        return this.userSockets.has(userId);
    }
    // Gửi event đến một user cụ thể
    emitToUser(userId, event, data) {
        const socketId = this.userSockets.get(userId);
        if (socketId && this.io) {
            this.io.to(socketId).emit(event, data);
        }
    }
    //Gửi thông báo kết bạn real-time đến người nhận
    notifyFriendRequest(receiverId, requestData) {
        this.emitToUser(receiverId, 'friend:request:received', requestData);
    }
    //thông báo chấp nhận
    notifyFriendRequestAccepted(senderId, accepterData) {
        this.emitToUser(senderId, 'friend:request:accepted', accepterData);
    }
    //thông báo từ chối
    notifyFriendRequestRejected(senderId, rejecterId) {
        this.emitToUser(senderId, 'friend:request:rejected', { userId: rejecterId });
    }
    //thông báo huỷ
    notifyFriendRequestCancelled(receiverId, requestId) {
        this.emitToUser(receiverId, 'friend:request:cancelled', { requestId });
    }
    //thông báo xoá bạn
    notifyFriendRemoved(userId, removerId) {
        this.emitToUser(userId, 'friend:removed', { userId: removerId });
    }
    getIO() {
        return this.io;
    }
}
exports.default = new SocketService();
