"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const route_param_1 = require("../../core/utils/route-param");
const quiz_service_1 = __importDefault(require("./quiz.service"));
class QuizController {
    constructor() {
        this.quizService = new quiz_service_1.default();
        // Create
        this.createQuiz = async (req, res, next) => {
            try {
                const result = await this.quizService.createQuiz(req.body);
                res.status(201).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        // Update
        this.updateQuiz = async (req, res, next) => {
            try {
                const result = await this.quizService.updateQuiz((0, route_param_1.routeParam)(req, 'id'), req.body);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        // Get All
        this.getAllQuiz = async (req, res, next) => {
            try {
                const result = await this.quizService.getAllQUiz(req.user);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        // Get One
        this.getQuizById = async (req, res, next) => {
            try {
                const result = await this.quizService.getQuizById((0, route_param_1.routeParam)(req, 'id'), req.user);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        // Delete
        this.deleteQuiz = async (req, res, next) => {
            try {
                const result = await this.quizService.deleteQuiz((0, route_param_1.routeParam)(req, 'id'));
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        // Submit
        this.submitQuiz = async (req, res, next) => {
            try {
                const userId = req.user.id; // Lấy ID từ Token (authMiddleware)
                const result = await this.quizService.submitQuiz(userId, req.body);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        // Get Result Detail
        this.getQuizResultById = async (req, res, next) => {
            try {
                const result = await this.quizService.getQuizResultById((0, route_param_1.routeParam)(req, 'id'), req.user);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        // Get User History
        this.getHistory = async (req, res, next) => {
            try {
                const userId = req.user.id;
                const history = await this.quizService.getHistoryByUserId(userId);
                res.status(200).json(history);
            }
            catch (error) {
                next(error);
            }
        };
    }
}
exports.default = QuizController;
