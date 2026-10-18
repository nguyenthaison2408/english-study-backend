"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const chat_service_1 = __importDefault(require("./chat.service"));
class ChatController {
    constructor() {
        this.chatService = new chat_service_1.default();
        this.createChat = async (req, res, next) => {
            try {
                const model = req.body;
                const userId = req.user.id;
                const result = await this.chatService.sendMessage(userId, model);
                res.status(201).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        this.getChat = async (req, res, next) => {
            try {
                const userId = req.user.id;
                const result = await this.chatService.getChat(userId);
                res.status(201).json(result);
            }
            catch (error) {
                next(error);
            }
        };
    }
}
exports.default = ChatController;
