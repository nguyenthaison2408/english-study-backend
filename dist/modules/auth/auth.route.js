"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const rate_limit_middleware_1 = __importDefault(require("../../core/middleware/rate-limit.middleware"));
const auth_controller_1 = __importDefault(require("./auth.controller"));
const auth_middleware_1 = __importDefault(require("../../core/middleware/auth.middleware"));
class AuthRoute {
    constructor() {
        this.path = "/api/auth";
        this.router = (0, express_1.Router)();
        this.authController = new auth_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        // post data lên http://localhost:5000/api/auth
        this.router.post(this.path, (0, rate_limit_middleware_1.default)(15), this.authController.login);
        this.router.get(this.path, auth_middleware_1.default, this.authController.getCurrentLoginUser);
    }
}
exports.default = AuthRoute;
