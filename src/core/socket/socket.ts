// core/services/socket.service.ts
import { Server as SocketServer, Socket } from 'socket.io';
import { Server } from 'http';
import jwt from 'jsonwebtoken';
import User from '../../modules/users/user.model';
import { allowedOrigins } from '../config/origins';
import { DataStoredInToken } from '../../modules/auth/auth.interface';
import { Logger } from '../utils';

interface UserSocket {
  socketId: string;
  userId: string;
}

class SocketService {
  private io: SocketServer | null = null;
  private userSockets: Map<string, string> = new Map(); // userId -> socketId
  private socketUsers: Map<string, string> = new Map(); // socketId -> userId

  public initialize(server: Server) {
    this.io = new SocketServer(server, {
      cors: {
        origin: allowedOrigins(),
        credentials: true,
        methods: ['GET', 'POST']
      },
      transports: ['websocket', 'polling']
    });

    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth?.token;
        if (typeof token !== 'string') throw new Error('Authentication required');
        const payload = jwt.verify(token, process.env.JWT_TOKEN_SECRET!, {algorithms: ['HS256']}) as DataStoredInToken;
        const user = await User.findOne({userId: payload.id}).select('userId');
        if (!user) throw new Error('User not found');
        socket.data.userId = user.userId;
        next();
      } catch { next(new Error('Authentication required')); }
    });
    this.io.on('connection', (socket: Socket) => {
      const userId: string = socket.data.userId;
      const oldId = this.userSockets.get(userId);
      this.userSockets.set(userId, socket.id);
      this.socketUsers.set(socket.id, userId);
      if (oldId && oldId !== socket.id) {
        this.socketUsers.delete(oldId);
        this.io?.sockets.sockets.get(oldId)?.disconnect(true);
      }
      this.broadcastOnlineUsers();
      // Realtime message notifications are emitted only after the REST API saves a message.
      const typing = (active: boolean) => async (data: any) => {
        if (!data || typeof data.to !== 'string' || !this.socketUsers.has(socket.id)) return;
        try {
          const sender = await User.findOne({userId, friends: data.to}).select('userId');
          if (sender) this.emitToUser(data.to, 'typing:receive', {from: userId, isTyping: active});
        } catch (error) { Logger.error(error); }
      };
      socket.on('typing:start', typing(true));
      socket.on('typing:stop', typing(false));

      // Xử lý khi socket disconnect
      socket.on('disconnect', () => {
        const userId = this.socketUsers.get(socket.id);
        
        if (userId) {
          if (this.userSockets.get(userId) === socket.id) this.userSockets.delete(userId);
          this.socketUsers.delete(socket.id);
          
          Logger.info(` User ${userId} disconnected (socket ${socket.id})`);
          
          // Broadcast lại danh sách online users
          this.broadcastOnlineUsers();
        }
      });
    });

    Logger.info('Socket.IO initialized');
  }

  // Broadcast danh sách users online
  private broadcastOnlineUsers() {
    if (!this.io) return;

    const onlineUserIds = Array.from(this.userSockets.keys());
    this.io.emit('users:online', onlineUserIds);
    
    Logger.info(` Broadcasted online users: [${onlineUserIds.join(', ')}]`);
  }

  // Lấy danh sách users online
  public getOnlineUsers(): string[] {
    return Array.from(this.userSockets.keys());
  }

  // Kiểm tra user có online không
  public isUserOnline(userId: string): boolean {
    return this.userSockets.has(userId);
  }

  // Gửi event đến một user cụ thể
  public emitToUser(userId: string, event: string, data: any) {
    const socketId = this.userSockets.get(userId);
    if (socketId && this.io) {
      this.io.to(socketId).emit(event, data);
    }
  }

   //Gửi thông báo kết bạn real-time đến người nhận
  public notifyFriendRequest(receiverId: string, requestData: {
    _id: string;
    senderId: string;
    senderName: string;
    senderAvatar: string | null;
    mutual: number;
  }) {
    this.emitToUser(receiverId, 'friend:request:received', requestData);
  }

//thông báo chấp nhận
  public notifyFriendRequestAccepted(senderId: string, accepterData: {
    userId: string;
    name: string;
    avatar: string | null;
  }) {
    this.emitToUser(senderId, 'friend:request:accepted', accepterData);
  }

//thông báo từ chối
  public notifyFriendRequestRejected(senderId: string, rejecterId: string) {
    this.emitToUser(senderId, 'friend:request:rejected', { userId: rejecterId });
  }

 //thông báo huỷ
  public notifyFriendRequestCancelled(receiverId: string, requestId: string) {
    this.emitToUser(receiverId, 'friend:request:cancelled', { requestId });
  }

  //thông báo xoá bạn
  public notifyFriendRemoved(userId: string, removerId: string) {
    this.emitToUser(userId, 'friend:removed', { userId: removerId });
  }

  public getIO(): SocketServer | null {
    return this.io;
  }
}

export default new SocketService();