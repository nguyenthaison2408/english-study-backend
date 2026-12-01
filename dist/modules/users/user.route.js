"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = __importDefault(require("./user.controller"));
const register_dtos_1 = __importDefault(require("./dtos/register.dtos"));
const middleware_1 = require("../../core/middleware");
const owner_middleware_1 = __importDefault(require("../../core/middleware/owner.middleware"));
const rate_limit_middleware_1 = __importDefault(require("../../core/middleware/rate-limit.middleware"));
const sendFriendRequest_dto_1 = __importDefault(require("./dtos/sendFriendRequest.dto"));
class UserRoute {
    constructor() {
        this.path = "/api/users";
        this.router = (0, express_1.Router)();
        this.usersController = new user_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        this.router.post(this.path, (0, rate_limit_middleware_1.default)(10), (0, middleware_1.validationMiddleware)(register_dtos_1.default), this.usersController.register);
        // Đăng ký Admin: POST /api/users/admin/register
        this.router.post(`${this.path}/admin/register`, middleware_1.authMiddleware, middleware_1.adminMiddleware, (0, rate_limit_middleware_1.default)(10), (0, middleware_1.validationMiddleware)(register_dtos_1.default), this.usersController.registerAdmin);
        this.router.get(`${this.path}/friend-status/:userId`, middleware_1.authMiddleware, this.usersController.getFriendStatus);
        // Đăng nhập: POST /api/users/login
        this.router.post(`${this.path}/login`, (0, rate_limit_middleware_1.default)(15), this.usersController.login);
        // Lấy danh sách bạn bè: GET /api/users/my-friends
        this.router.get(`${this.path}/my-friends`, middleware_1.authMiddleware, this.usersController.getFriends);
        // Lấy danh sách yêu cầu chờ: GET /api/users/friend-requests/pending
        this.router.get(`${this.path}/friend-requests/pending`, middleware_1.authMiddleware, this.usersController.getPendingRequests);
        // Phân trang: GET /api/users/paging
        this.router.get(`${this.path}/paging`, middleware_1.authMiddleware, middleware_1.adminMiddleware, this.usersController.getAllUserPaging);
        // Lấy tất cả user: GET /api/users
        this.router.get(this.path, middleware_1.authMiddleware, this.usersController.getAllUser);
        // Gửi yêu cầu kết bạn: POST /api/users/friend-request
        this.router.post(`${this.path}/friend-request`, middleware_1.authMiddleware, (0, middleware_1.validationMiddleware)(sendFriendRequest_dto_1.default, true), this.usersController.sendFriendRequest);
        // Chấp nhận kết bạn
        this.router.post(`${this.path}/friend-request/:requestId/accept`, middleware_1.authMiddleware, this.usersController.acceptFriendRequest);
        // Từ chối kết bạn
        this.router.post(`${this.path}/friend-request/:requestId/reject`, middleware_1.authMiddleware, this.usersController.rejectFriendRequest);
        // Hủy yêu cầu đã gửi
        this.router.delete(`${this.path}/friend-request/:requestId`, middleware_1.authMiddleware, this.usersController.cancelFriendRequest);
        // Xóa bạn bè
        this.router.delete(`${this.path}/friends/:friendId`, middleware_1.authMiddleware, this.usersController.removeFriend);
        // Thêm XP cho user
        this.router.post(`${this.path}/:id/xp`, middleware_1.authMiddleware, middleware_1.adminMiddleware, this.usersController.addXP);
        // Lấy tiến trình học tập
        this.router.get(`${this.path}/:id/progress`, middleware_1.authMiddleware, owner_middleware_1.default, this.usersController.getUserProgress);
        // Lấy user theo ID
        this.router.get(`${this.path}/:id`, middleware_1.authMiddleware, this.usersController.getUserById);
        // Cập nhật User
        this.router.put(`${this.path}/:id`, middleware_1.authMiddleware, owner_middleware_1.default, (0, middleware_1.validationMiddleware)(register_dtos_1.default, true), this.usersController.updateUser);
        // Xóa User (Admin)
        this.router.delete(`${this.path}/:id`, middleware_1.authMiddleware, middleware_1.adminMiddleware, this.usersController.deleteUser);
    }
}
exports.default = UserRoute;
