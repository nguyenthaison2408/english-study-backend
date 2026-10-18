"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../core/middleware");
const chat_controller_1 = __importDefault(require("./chat.controller"));
const send_message_dto_1 = __importDefault(require("./dtos/send.message.dto"));
class ChatRoute {
    constructor() {
        this.path = "/api/chats";
        this.router = (0, express_1.Router)();
        this.chatController = new chat_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        // post data lên http://localhost:5000/api/chats
        this.router.post(this.path, middleware_1.authMiddleware, (0, middleware_1.validationMiddleware)(send_message_dto_1.default, true), this.chatController.createChat);
        this.router.get(this.path, middleware_1.authMiddleware, this.chatController.getChat);
    }
}
exports.default = ChatRoute;
