"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const vocal_controller_1 = __importDefault(require("./vocal.controller"));
const create_vocal_dtos_1 = __importDefault(require("./dtos/create_vocal.dtos"));
const middleware_1 = require("../../core/middleware");
class VocalRoute {
    constructor() {
        this.path = "/api/vocals";
        this.router = (0, express_1.Router)();
        this.vocalController = new vocal_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        // post data lên http://localhost:5000/api/users
        this.router.post(this.path, (0, middleware_1.validationMiddleware)(create_vocal_dtos_1.default, true), this.vocalController.createVocal);
        this.router.put(this.path + '/:id', (0, middleware_1.validationMiddleware)(create_vocal_dtos_1.default, true), this.vocalController.updateVoval);
        //            // this.router.get(this.path + '/paging/:page/:keyword?', this.usersController.getAllUserPaging); 
        //                        //http://localhost:5000/api/users/paging?page=1&keyword=huy8  nếu tìm tên
        //                        //http://localhost:5000/api/users/paging?page=4    nếu phân trang
        //         this.router.get(this.path + '/paging', this.usersController.getAllUserPaging);
        this.router.get(this.path, this.vocalController.getAllVoc);
        this.router.get(this.path + '/:id', this.vocalController.getVocById);
        this.router.delete(this.path + '/:id', this.vocalController.deleteVoc);
        //                // Thêm XP cho user
        //   this.router.post(this.path + '/:id/xp', authMiddleware, this.usersController.addXP);
        //   // Lấy tiến trình học tập
        //   this.router.get(this.path + '/:id/progress', authMiddleware, this.usersController.getUserProgress);
    }
}
exports.default = VocalRoute;
