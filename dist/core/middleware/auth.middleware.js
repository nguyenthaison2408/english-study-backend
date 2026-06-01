"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const authMiddleware = (req, res, next) => {
    const token = req.header('x-auth-token');
    if (!token) {
        return res.status(401).json({ message: "không có token cu ơi" });
    }
    try {
        // debug
        console.log("JWT_SECRET:", process.env.JWT_SECRET);
        const user = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        if (!req.user)
            req.user = { id: "" };
        req.user.id = user.id;
        next();
    }
    catch (error) {
        return res.status(401).json({ message: "token is not valid" });
    }
};
exports.default = authMiddleware;
