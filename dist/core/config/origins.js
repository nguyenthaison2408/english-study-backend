"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.allowedOrigins = exports.frontendUrl = void 0;
const frontendUrl = () => (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
exports.frontendUrl = frontendUrl;
const allowedOrigins = () => (process.env.CORS_ORIGINS || (0, exports.frontendUrl)()).split(',').map(s => s.trim()).filter(Boolean);
exports.allowedOrigins = allowedOrigins;
