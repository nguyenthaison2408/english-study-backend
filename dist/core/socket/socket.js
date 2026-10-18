"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// core/services/socket.service.ts
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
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
                origin: true,
                credentials: true,
                methods: ['GET', 'POST']
            },
            transports: ['websocket', 'polling']
        });
        this.io.on('connection', (socket) => {
            utils_1.Logger.info(`Socket connected: ${socket.id}`);
            // Xử lý khi user kết nối và gửi thông tin xác thực
            socket.on('user:connect', ({ userId, token }) => {
                try {
                    // Xác thực token
                    const verified = jsonwebtoken_1.default.verify(token, process.env.JWT_TOKEN_SECRET);
                    if (verified.id === userId) {
                        // Xóa socket cũ nếu user đã kết nối từ device khác
                        const oldSocketId = this.userSockets.get(userId);
                        if (oldSocketId && oldSocketId !== socket.id) {
                            this.socketUsers.delete(oldSocketId);
                            utils_1.Logger.info(` User ${userId} reconnected. Removed old socket ${oldSocketId}`);
                        }
                        // Lưu mapping mới
                        this.userSockets.set(userId, socket.id);
                        this.socketUsers.set(socket.id, userId);
                        utils_1.Logger.info(` User authenticated: ${userId} with socket ${socket.id}`);
                        // Gửi danh sách users online cho tất cả clients
                        this.broadcastOnlineUsers();
                    }
                }
                catch (error) {
                    utils_1.Logger.error(` Socket authentication failed: ${error}`);
                    socket.emit('auth:error', { message: 'Invalid token' });
                    socket.disconnect();
                }
            });
            // Xử lý khi gửi tin nhắn
            socket.on('message:send', (data) => {
                const recipientSocketId = this.userSockets.get(data.to);
                if (recipientSocketId) {
                    // Gửi tin nhắn real-time cho người nhận
                    this.io?.to(recipientSocketId).emit('message:receive', {
                        from: data.from,
                        message: data.message,
                        chatId: data.chatId,
                        timestamp: new Date()
                    });
                    utils_1.Logger.info(` Message sent from ${data.from} to ${data.to}`);
                }
            });
            // Xử lý khi user typing
            socket.on('typing:start', (data) => {
                const recipientSocketId = this.userSockets.get(data.to);
                if (recipientSocketId) {
                    this.io?.to(recipientSocketId).emit('typing:receive', {
                        from: data.from,
                        isTyping: true
                    });
                }
            });
            socket.on('typing:stop', (data) => {
                const recipientSocketId = this.userSockets.get(data.to);
                if (recipientSocketId) {
                    this.io?.to(recipientSocketId).emit('typing:receive', {
                        from: data.from,
                        isTyping: false
                    });
                }
            });
            // Xử lý khi socket disconnect
            socket.on('disconnect', () => {
                const userId = this.socketUsers.get(socket.id);
                if (userId) {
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
