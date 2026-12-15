import { ownedAttachments, retainAttachments } from '../attachments/attachment.service';
import SocketService from '../../core/socket/socket';
import { httpException } from "../../core/exceptions";
import { UserSchema } from "../users";
import { IChat, IMessages } from "./chat.interface";
import SendMessageDto from "./dtos/send.message.dto";
import ChatSchema from "./chat.model";

export default class ChatService {
  public async sendMessage(userId: string, dto: SendMessageDto): Promise<IChat> {
    
    if (typeof dto.to !== 'string' || (dto.text !== undefined && typeof dto.text !== 'string') || (!dto.text?.trim() && !dto.attachments?.length) || (dto.text?.length || 0) > 10000) {
      throw new httpException(400, "Thiếu dữ liệu gửi tin nhắn");
    }

    // Không cho gửi cho chính mình
    if (userId === dto.to) {
      throw new httpException(400, "Không thể gửi tin nhắn cho chính mình");
    }

    // Lấy user gửi
    const user = await UserSchema.findOne({ userId: userId }).select("-password").exec();
    if (!user) throw new httpException(400, "Không có user");

    //  Lấy user nhận 
    const toUser = await UserSchema.findOne({ userId: dto.to }).select("-password").exec();
    if (!toUser) throw new httpException(400, "Không có user để gửi");

    if (!user.friends?.includes(dto.to)) throw new httpException(403, 'Chỉ có thể nhắn tin với bạn bè');

    const attachments = await ownedAttachments(dto.attachments, userId, 'chat', dto.to);
    // gộp cặp user
    const ids = [userId, dto.to].sort();
    const user1 = ids[0];
    const user2 = ids[1];

    //ạo message
    const message: IMessages = {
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
      $setOnInsert: {user1, user2, start_date: new Date()},
      $set: {recent_date: new Date()},
      $push: {messages: {$each: [message], $position: 0}},
    };
    let chat;
    try {
      chat = await ChatSchema.findOneAndUpdate({user1, user2}, update, {new: true, upsert: true, runValidators: true});
    } catch (error: any) {
      if (error.code !== 11000) throw error;
      chat = await ChatSchema.findOneAndUpdate({user1, user2}, update, {new: true, runValidators: true});
    }
    if (!chat) throw new httpException(500, 'Không thể lưu tin nhắn');
    await retainAttachments(attachments);
    SocketService.emitToUser(dto.to, 'message:receive', {from: userId, message: dto.text, chatId: chat._id, timestamp: message.date});
    return chat;
  }



  public async getChat(userId: string) : Promise<IChat[]> {
    const user = await UserSchema.findOne({userId: userId}).select("-password").exec();

    if (!user) throw new httpException(400, "Không có user");

    const chat = await ChatSchema.find({$or: [{ user1: userId }, { user2: userId }],}).sort({ recent_date: -1 }).exec();
     return chat;
  }
}
