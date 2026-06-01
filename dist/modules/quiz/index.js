"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuizResultSchema = exports.QuizSchema = exports.QuizRoute = exports.QuizService = void 0;
const quiz_service_1 = __importDefault(require("./quiz.service"));
exports.QuizService = quiz_service_1.default;
const quiz_route_1 = __importDefault(require("./quiz.route"));
exports.QuizRoute = quiz_route_1.default;
const quiz_model_1 = __importDefault(require("./quiz.model"));
exports.QuizSchema = quiz_model_1.default;
const quiz_result_model_1 = __importDefault(require("./quiz_result.model"));
exports.QuizResultSchema = quiz_result_model_1.default;
