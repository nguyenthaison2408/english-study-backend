"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = __importDefault(require("../../core/middleware/auth.middleware"));
const rate_limit_middleware_1 = __importDefault(require("../../core/middleware/rate-limit.middleware"));
const gemini_controller_1 = require("./gemini.controller");
class GeminiRoute {
    constructor() {
        this.path = "/api/gemini";
        this.router = (0, express_1.Router)();
        this.geminiController = new gemini_controller_1.GeminiController();
        this.initializeRoutes();
    }
    initializeRoutes() {
        this.router.post(`${this.path}/support`, (0, rate_limit_middleware_1.default)(5), this.geminiController.support);
        // POST http://localhost:PORT/api/gemini/explain
        this.router.post(`${this.path}/explain`, auth_middleware_1.default, (0, rate_limit_middleware_1.default)(5), this.geminiController.explainQuestion);
        this.router.post(`${this.path}/chat`, auth_middleware_1.default, (0, rate_limit_middleware_1.default)(10), this.geminiController.chat);
    }
}
exports.default = GeminiRoute;
