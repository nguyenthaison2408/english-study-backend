"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const quiz_controller_1 = __importDefault(require("./quiz.controller"));
const create_quiz_dtos_1 = __importDefault(require("./dtos/create_quiz.dtos"));
const middleware_1 = require("../../core/middleware");
class QuizRoute {
    constructor() {
        this.path = "/api/quizzes";
        this.router = (0, express_1.Router)();
        this.quizController = new quiz_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        this.router.post(this.path, (req, res, next) => {
            this.quizController.createQuiz(req, res, next);
        });
        this.router.put(this.path + '/:id', (0, middleware_1.validationMiddleware)(create_quiz_dtos_1.default, true), this.quizController.updateQuiz);
        //            // this.router.get(this.path + '/paging/:page/:keyword?', this.usersController.getAllUserPaging); 
        //                        //http://localhost:5000/api/users/paging?page=1&keyword=huy8  nếu tìm tên
        //                        //http://localhost:5000/api/users/paging?page=4    nếu phân trang
        //         this.router.get(this.path + '/paging', this.usersController.getAllUserPaging);
        this.router.get(this.path, this.quizController.getAllQuiz);
        this.router.get(this.path + '/:id', this.quizController.getQuizById);
        this.router.delete(this.path + '/:id', this.quizController.deleteQuiz);
        this.router.get(this.path + '/submit/:id', this.quizController.getQuizResultById);
        //                // Thêm XP cho user
        //   this.router.post(this.path + '/:id/xp', authMiddleware, this.usersController.addXP);
        //   // Lấy tiến trình học tập
        //   this.router.get(this.path + '/:id/progress', authMiddleware, this.usersController.getUserProgress);
        //submit
        this.router.post(this.path + '/submit', middleware_1.authMiddleware, this.quizController.submitQuiz);
    }
}
exports.default = QuizRoute;
