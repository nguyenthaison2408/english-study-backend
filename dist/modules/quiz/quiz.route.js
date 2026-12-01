"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const quiz_controller_1 = __importDefault(require("./quiz.controller"));
const middleware_1 = require("../../core/middleware"); // Middleware kiểm tra đăng nhập
const auth_middleware_1 = require("../../core/middleware/auth.middleware");
class QuizRoute {
    constructor() {
        this.path = "/api/quizzes";
        this.router = (0, express_1.Router)();
        this.quizController = new quiz_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        this.router.post(`${this.path}/submit`, middleware_1.authMiddleware, this.quizController.submitQuiz);
        this.router.get(`${this.path}/submit`, middleware_1.authMiddleware, this.quizController.getHistory);
        this.router.get(`${this.path}/submit/:id`, middleware_1.authMiddleware, this.quizController.getQuizResultById);
        this.router.post(this.path, middleware_1.authMiddleware, middleware_1.adminMiddleware, this.quizController.createQuiz);
        this.router.get(this.path, auth_middleware_1.optionalAuth, this.quizController.getAllQuiz);
        this.router.get(`${this.path}/:id`, middleware_1.authMiddleware, this.quizController.getQuizById);
        this.router.put(`${this.path}/:id`, middleware_1.authMiddleware, middleware_1.adminMiddleware, this.quizController.updateQuiz);
        this.router.delete(`${this.path}/:id`, middleware_1.authMiddleware, middleware_1.adminMiddleware, this.quizController.deleteQuiz);
    }
}
exports.default = QuizRoute;
