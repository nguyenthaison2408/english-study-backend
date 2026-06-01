"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
const auth_middleware_1 = __importDefault(require("../../core/middleware/auth.middleware"));
exports.authMiddleware = auth_middleware_1.default;
