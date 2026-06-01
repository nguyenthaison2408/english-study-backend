"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = __importDefault(require("./user.controller"));
const register_dtos_1 = __importDefault(require("./dtos/register.dtos"));
const middleware_1 = require("../../core/middleware");
class UserRoute {
    constructor() {
        this.path = "/api/users";
        this.router = (0, express_1.Router)();
        this.usersController = new user_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        // post data lên http://localhost:5000/api/users
        this.router.post(this.path, (0, middleware_1.validationMiddleware)(register_dtos_1.default, true), this.usersController.register);
        this.router.put(this.path + '/:id', middleware_1.authMiddleware, (0, middleware_1.validationMiddleware)(register_dtos_1.default, true), this.usersController.updateUser);
        // this.router.get(this.path + '/paging/:page/:keyword?', this.usersController.getAllUserPaging); 
        //http://localhost:5000/api/users/paging?page=1&keyword=huy8  nếu tìm tên
        //http://localhost:5000/api/users/paging?page=4    nếu phân trang
        this.router.get(this.path + '/paging', this.usersController.getAllUserPaging);
        this.router.get(this.path, this.usersController.getAllUser);
        this.router.get(this.path + '/:id', this.usersController.getUserById);
        this.router.delete(this.path + '/:id', middleware_1.authMiddleware, middleware_1.adminMiddleware, this.usersController.deleteUser);
        // Thêm XP cho user
        this.router.post(this.path + '/:id/xp', middleware_1.authMiddleware, this.usersController.addXP);
        // Lấy tiến trình học tập
        this.router.get(this.path + '/:id/progress', middleware_1.authMiddleware, this.usersController.getUserProgress);
    }
}
exports.default = UserRoute;
