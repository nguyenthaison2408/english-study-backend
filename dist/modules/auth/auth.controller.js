"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const auth_service_1 = __importDefault(require("./auth.service"));
const socket_1 = __importDefault(require("../../core/socket/socket"));
class AuthController {
    constructor() {
        this.authService = new auth_service_1.default();
        this.login = async (req, res, next) => {
            try {
                const model = req.body;
                const tokenData = await this.authService.login(model);
                res.status(200).json(tokenData);
            }
            catch (error) {
                next(error);
            }
        };
        this.getCurrentLoginUser = async (req, res, next) => {
            try {
                const user = await this.authService.getCurrentLoginUser(req.user.id);
                res.status(200).json(user);
            }
            catch (error) {
                next(error);
            }
        };
        this.getOnlineUsers = async (req, res, next) => {
            try {
                const onlineUsers = socket_1.default.getOnlineUsers();
                res.status(200).json({
                    success: true,
                    data: onlineUsers
                });
            }
            catch (error) {
                next(error);
            }
        };
    }
}
exports.default = AuthController;
