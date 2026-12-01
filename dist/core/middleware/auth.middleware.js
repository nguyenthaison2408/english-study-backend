"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.optionalAuth = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const user_model_1 = __importDefault(require("../../modules/users/user.model"));
const authMiddleware = async (req, res, next) => {
    const token = req.header('x-auth-token');
    if (!token)
        return res.status(401).json({ message: 'Vui lòng đăng nhập' });
    let id;
    try {
        const payload = jsonwebtoken_1.default.verify(token, process.env.JWT_TOKEN_SECRET, { algorithms: ['HS256'] });
        if (typeof payload === 'string' || typeof payload.id !== 'string')
            throw new Error('Invalid token');
        id = payload.id;
    }
    catch {
        return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' });
    }
    try {
        const user = await user_model_1.default.findOne({ userId: id }).select('_id userId role');
        if (!user)
            return res.status(401).json({ message: 'Tài khoản không còn tồn tại' });
        req.user = { id: user.userId, _id: String(user._id), role: user.role };
        next();
    }
    catch (error) {
        next(error);
    }
};
const optionalAuth = (req, res, next) => req.header('x-auth-token') ? authMiddleware(req, res, next) : next();
exports.optionalAuth = optionalAuth;
exports.default = authMiddleware;
