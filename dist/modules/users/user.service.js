"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const exceptions_1 = require("../../core/exceptions");
const utils_1 = require("../../core/utils");
const user_model_1 = __importDefault(require("./user.model"));
const friendRequest_model_1 = __importDefault(require("./friendRequest.model"));
const gravatar_1 = __importDefault(require("gravatar"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const mongoose_1 = __importDefault(require("mongoose"));
const socket_1 = __importDefault(require("../../core/socket/socket"));
class UserService {
    constructor() {
        this.userSchema = user_model_1.default;
        this.friendRequestSchema = friendRequest_model_1.default;
    }
    async getFriendStatus(userId, targetId) {
        const user = await this.userSchema.findOne({ userId }).select('friends');
        if (!user)
            throw new exceptions_1.httpException(401, 'Tài khoản không tồn tại');
        if (user.friends?.includes(targetId))
            return { status: 'friends' };
        const request = await this.friendRequestSchema.findOne({ status: 'pending', $or: [
                { senderId: userId, receiverId: targetId }, { senderId: targetId, receiverId: userId }
            ] }).sort({ createdAt: -1 });
        return request ? { status: request.senderId === userId ? 'sent' : 'pending', requestId: request._id } : { status: 'none' };
    }
    // --- AUTH METHODS ---
    async createUser(model) {
        if ((0, utils_1.isEmptyObj)(model))
            throw new exceptions_1.httpException(400, 'Lỗi: Dữ liệu đăng ký rỗng');
        const user = await this.userSchema.findOne({ email: model.email });
        if (user)
            throw new exceptions_1.httpException(409, `Email ${model.email} đã tồn tại`);
        const avatar = gravatar_1.default.url(model.email || '', { size: '200', rating: 'g', default: 'mm' });
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(model.password, salt);
        const userId = new mongoose_1.default.Types.ObjectId().toString();
        const createUser = await this.userSchema.create({
            userId,
            email: model.email,
            name: model.name,
            password: hashedPassword,
            avatar: avatar,
            createdAt: Date.now(),
            xpPoints: 0,
            level: 1,
            role: "user",
        });
        return this.createToken(createUser);
    }
    async createAdmin(model) {
        const user = await this.userSchema.findOne({ email: model.email });
        if (user)
            throw new exceptions_1.httpException(409, `Email ${model.email} đã tồn tại`);
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(model.password, salt);
        const createAdmin = await this.userSchema.create({
            userId: new mongoose_1.default.Types.ObjectId().toString(),
            email: model.email,
            name: model.name,
            password: hashedPassword,
            role: "admin",
            xpPoints: 0,
            level: 1
        });
        return this.createToken(createAdmin);
    }
    async login(loginData) {
        if (!loginData || typeof loginData.email !== 'string' || typeof loginData.password !== 'string')
            throw new exceptions_1.httpException(400, 'Thông tin đăng nhập không hợp lệ');
        const user = await this.userSchema.findOne({ email: loginData.email }).select('+password');
        if (!user)
            throw new exceptions_1.httpException(409, `Email hoặc mật khẩu không đúng`);
        const isMatch = await bcryptjs_1.default.compare(loginData.password, user.password);
        if (!isMatch)
            throw new exceptions_1.httpException(409, `Email hoặc mật khẩu không đúng`);
        const tokenData = this.createToken(user);
        return { token: tokenData.token, user };
    }
    // --- USER MANAGEMENT METHODS ---
    async updateUser(userID, model) {
        const user = await this.userSchema.findById(userID);
        if (!user)
            throw new exceptions_1.httpException(400, `Không tìm thấy User ID`);
        const updateData = {};
        if (model.name !== undefined)
            updateData.name = model.name;
        if (model.avatar !== undefined) {
            updateData.avatar = model.avatar;
        }
        if (model.password) {
            const salt = await bcryptjs_1.default.genSalt(10);
            updateData.password = await bcryptjs_1.default.hash(model.password, salt);
        }
        const updatedUser = await this.userSchema.findByIdAndUpdate(userID, updateData, { new: true, runValidators: true }).exec();
        if (!updatedUser)
            throw new exceptions_1.httpException(404, 'Update thất bại');
        return updatedUser;
    }
    async getUserById(userId) {
        const user = await this.userSchema.findById(userId).select('_id userId name avatar level role');
        if (!user)
            throw new exceptions_1.httpException(404, `User không tồn tại`);
        return user;
    }
    async getAllUser() {
        return await this.userSchema.find().select('_id userId name avatar level role');
    }
    async getAllUserPaging(keyword, page) {
        const pageSize = Number(process.env.PAGE_SIZE) || 10;
        const skip = (page - 1) * pageSize;
        let baseQuery = this.userSchema.find();
        if (!Number.isSafeInteger(page) || page < 1)
            throw new exceptions_1.httpException(400, 'Trang không hợp lệ');
        keyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (keyword)
            baseQuery = baseQuery.where('name', new RegExp(keyword, 'i'));
        const [users, total] = await Promise.all([
            baseQuery.clone().sort({ createdAt: -1 }).skip(skip).limit(pageSize).exec(),
            baseQuery.countDocuments().exec()
        ]);
        return { total, page, pageSize, totalPages: Math.ceil(total / pageSize), items: users };
    }
    async deleteUser(userId) {
        const deleted = await this.userSchema.findByIdAndDelete(userId).exec();
        if (!deleted)
            throw new exceptions_1.httpException(409, "Không tìm thấy người dùng");
        return deleted;
    }
    async addXP(userId, xp) {
        const user = await this.userSchema.findById(userId);
        if (!user)
            throw new exceptions_1.httpException(404, 'User not found');
        if (!Number.isSafeInteger(xp) || xp < 1 || xp > 1000)
            throw new exceptions_1.httpException(400, 'XP không hợp lệ');
        user.xpPoints += xp;
        // Tăng level: 100 XP cho mỗi level 
        const newLevel = Math.floor(user.xpPoints / 100 + 1);
        if (newLevel > user.level) {
            user.level = newLevel;
            // Có thể thêm logic thông báo lên level ở đây
        }
        return await user.save();
    }
    async getUserProgress(userId) {
        const user = await this.userSchema.findById(userId);
        if (!user)
            throw new exceptions_1.httpException(404, 'User not found');
        return {
            xpPoints: user.xpPoints,
            level: user.level,
            xpToNextLevel: (user.level * 100) - user.xpPoints // XP cần để lên level tiếp theo
        };
    }
    async sendFriendRequest(senderId, receiverId) {
        // Kiểm tra xem có phải tự gửi cho mình không
        if (senderId === receiverId) {
            throw new exceptions_1.httpException(400, "Bạn không thể gửi yêu cầu kết bạn cho chính mình");
        }
        // Tìm receiver và sender bằng userId
        const receiver = await this.userSchema.findOne({ userId: receiverId });
        const senderUser = await this.userSchema.findOne({ userId: senderId });
        if (!receiver || !senderUser) {
            throw new exceptions_1.httpException(404, "Người dùng không tồn tại");
        }
        // Kiểm tra xem đã là bạn bè chưa
        if (senderUser.friends?.some(friendId => friendId.toString() === receiver.userId)) {
            throw new exceptions_1.httpException(400, "Đã là bạn bè");
        }
        // Kiểm tra xem đã có request chưa
        const existingRequest = await this.friendRequestSchema.findOne({
            status: { $in: ['pending', 'accepted'] },
            $or: [
                { senderId, receiverId },
                { senderId: receiverId, receiverId: senderId }
            ]
        });
        if (existingRequest) {
            if (existingRequest.status === 'pending') {
                throw new exceptions_1.httpException(400, "Đã gửi yêu cầu kết bạn trước đó");
            }
            if (existingRequest.status === 'accepted') {
                throw new exceptions_1.httpException(400, "Đã là bạn bè");
            }
        }
        // Tạo yêu cầu kết bạn
        // Reuse a rejected request: senderId/receiverId have a unique index.
        const reusedRequest = await this.friendRequestSchema.findOneAndUpdate({ senderId, receiverId, status: 'rejected' }, { $set: { status: 'pending', updatedAt: new Date() } }, { new: true, runValidators: true });
        const friendRequest = reusedRequest || await this.friendRequestSchema.create({
            senderId,
            receiverId,
            status: 'pending'
        });
        // Cập nhật danh sách request của người dùng
        await this.userSchema.findByIdAndUpdate(senderUser._id, {
            $addToSet: { sentRequests: receiver._id }
        });
        await this.userSchema.findByIdAndUpdate(receiver._id, {
            $addToSet: { pendingRequests: senderUser._id }
        });
        //  GỬI THÔNG BÁO SOCKET REAL-TIME
        const mutualFriends = await this.getMutualFriendsCount(senderId, receiverId);
        // Gửi notification qua SocketService
        socket_1.default.notifyFriendRequest(receiverId, {
            _id: friendRequest._id.toString(),
            senderId: senderUser.userId,
            senderName: senderUser.name || 'Người dùng',
            senderAvatar: senderUser.avatar ?? null,
            mutual: mutualFriends
        });
        return friendRequest;
    }
    async acceptFriendRequest(requestId, userId) {
        const request = await this.friendRequestSchema.findById(requestId);
        if (!request) {
            throw new exceptions_1.httpException(404, "Yêu cầu kết bạn không tồn tại");
        }
        // So sánh userId
        if (request.receiverId !== userId) {
            throw new exceptions_1.httpException(403, "Bạn không có quyền chấp nhận yêu cầu này");
        }
        if (request.status !== 'pending') {
            throw new exceptions_1.httpException(400, "Yêu cầu kết bạn không còn hiệu lực");
        }
        // Cập nhật trạng thái request
        request.status = 'accepted';
        request.updatedAt = new Date();
        await request.save();
        // Tìm user bằng userId để lấy _id
        const receiverUser = await this.userSchema.findOne({ userId: request.receiverId });
        const senderUser = await this.userSchema.findOne({ userId: request.senderId });
        if (!receiverUser || !senderUser) {
            throw new exceptions_1.httpException(404, "User not found");
        }
        // Thêm userId vào mảng friends
        await this.userSchema.findByIdAndUpdate(senderUser._id, {
            $addToSet: {
                friends: request.receiverId // Lưu userId của receiver
            },
            $pull: {
                sentRequests: receiverUser._id // Xóa _id của receiver
            }
        });
        await this.userSchema.findByIdAndUpdate(receiverUser._id, {
            $addToSet: {
                friends: request.senderId // Lưu userId của sender
            },
            $pull: {
                pendingRequests: senderUser._id // Xóa _id của sender
            }
        });
        // GỬI THÔNG BÁO SOCKET: Người gửi request được biết đã được chấp nhận
        socket_1.default.notifyFriendRequestAccepted(request.senderId, {
            userId: receiverUser.userId,
            name: receiverUser.name || 'Người dùng',
            avatar: receiverUser.avatar ?? null
        });
        return receiverUser;
    }
    async rejectFriendRequest(requestId, userId) {
        const request = await this.friendRequestSchema.findById(requestId);
        if (!request) {
            throw new exceptions_1.httpException(404, "Yêu cầu kết bạn không tồn tại");
        }
        if (request.receiverId !== userId) {
            throw new exceptions_1.httpException(403, "Bạn không có quyền từ chối yêu cầu này");
        }
        if (request.status !== 'pending') {
            throw new exceptions_1.httpException(400, "Yêu cầu kết bạn không còn hiệu lực");
        }
        // Cập nhật trạng thái request
        request.status = 'rejected';
        request.updatedAt = new Date();
        await request.save();
        // Tìm user để xóa khỏi danh sách pending
        const receiverUser = await this.userSchema.findOne({ userId: request.receiverId });
        const senderUser = await this.userSchema.findOne({ userId: request.senderId });
        if (receiverUser && senderUser) {
            await this.userSchema.findByIdAndUpdate(receiverUser._id, {
                $pull: { pendingRequests: senderUser._id }
            });
            await this.userSchema.findByIdAndUpdate(senderUser._id, {
                $pull: { sentRequests: receiverUser._id }
            });
            // GỬI THÔNG BÁO SOCKET
            socket_1.default.notifyFriendRequestRejected(request.senderId, request.receiverId);
        }
    }
    async cancelFriendRequest(requestId, userId) {
        const request = await this.friendRequestSchema.findById(requestId);
        if (!request) {
            throw new exceptions_1.httpException(404, "Yêu cầu kết bạn không tồn tại");
        }
        if (request.senderId !== userId) {
            throw new exceptions_1.httpException(403, "Bạn không có quyền hủy yêu cầu này");
        }
        if (request.status !== 'pending') {
            throw new exceptions_1.httpException(400, "Yêu cầu kết bạn không còn hiệu lực");
        }
        await this.friendRequestSchema.findByIdAndDelete(requestId);
        // Tìm user để xóa khỏi danh sách
        const receiverUser = await this.userSchema.findOne({ userId: request.receiverId });
        const senderUser = await this.userSchema.findOne({ userId: request.senderId });
        if (receiverUser && senderUser) {
            await this.userSchema.findByIdAndUpdate(receiverUser._id, {
                $pull: { pendingRequests: senderUser._id }
            });
            await this.userSchema.findByIdAndUpdate(senderUser._id, {
                $pull: { sentRequests: receiverUser._id }
            });
            //  GỬI THÔNG BÁO SOCKET
            socket_1.default.notifyFriendRequestCancelled(request.receiverId, requestId);
        }
    }
    async removeFriend(userId, friendId) {
        // Kiểm tra xem có phải bạn bè không
        const user = await this.userSchema.findOne({ userId });
        if (!user?.friends?.includes(friendId)) {
            throw new exceptions_1.httpException(400, "Người này không phải là bạn bè");
        }
        // Xóa khỏi danh sách bạn bè của cả hai
        await this.userSchema.findOneAndUpdate({ userId }, {
            $pull: { friends: friendId }
        });
        await this.userSchema.findOneAndUpdate({ userId: friendId }, {
            $pull: { friends: userId }
        });
        // Xóa hoặc cập nhật friend request tương ứng
        await this.friendRequestSchema.findOneAndDelete({
            $or: [
                { senderId: userId, receiverId: friendId },
                { senderId: friendId, receiverId: userId }
            ],
            status: 'accepted'
        });
        // GỬI THÔNG BÁO SOCKET
        socket_1.default.notifyFriendRemoved(friendId, userId);
        return await this.userSchema.findOne({ userId });
    }
    async getPendingRequests(userId) {
        const requests = await this.friendRequestSchema.find({
            receiverId: userId,
            status: 'pending'
        }).sort({ createdAt: -1 });
        // Lấy thông tin chi tiết của người gửi
        const requestsWithDetails = await Promise.all(requests.map(async (req) => {
            const sender = await this.userSchema.findOne({ userId: req.senderId });
            const mutualFriends = await this.getMutualFriendsCount(userId, req.senderId);
            return {
                _id: req._id,
                senderId: req.senderId,
                name: sender?.name || 'Người dùng',
                avatar: sender?.avatar || null,
                level: sender?.level || 1,
                mutual: mutualFriends,
                createdAt: req.createdAt
            };
        }));
        return requestsWithDetails;
    }
    async getFriends(userId) {
        const user = await this.userSchema.findOne({ userId });
        if (!user || !user.friends || user.friends.length === 0) {
            return [];
        }
        const friends = await this.userSchema.find({
            userId: { $in: user.friends }
        }).select('_id userId name avatar level role');
        return friends;
    }
    // Helper: Đếm số bạn chung
    async getMutualFriendsCount(userId1, userId2) {
        const user1 = await this.userSchema.findOne({ userId: userId1 });
        const user2 = await this.userSchema.findOne({ userId: userId2 });
        if (!user1 || !user2)
            return 0;
        const friends1 = user1.friends || [];
        const friends2 = user2.friends || [];
        const mutualCount = friends1.filter(f => friends2.includes(f)).length;
        return mutualCount;
    }
    createToken(user) {
        const dataInToken = { id: user.userId };
        const secret = process.env.JWT_TOKEN_SECRET;
        const expiresIn = 259200;
        return { token: jsonwebtoken_1.default.sign(dataInToken, secret, { expiresIn }) };
    }
}
exports.default = UserService;
