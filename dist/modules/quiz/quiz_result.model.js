"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// quiz_result.model.ts
const mongoose_1 = __importDefault(require("mongoose"));
const UserAnswerSchema = new mongoose_1.default.Schema({
    questionId: { type: String, required: true },
    selectedOption: { type: String, required: true },
    isCorrect: { type: Boolean, required: true },
    point: { type: Number, required: true }
});
const QuizResultSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    quizId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Quiz",
        required: true
    },
    answers: [UserAnswerSchema],
    score: { type: Number, required: true },
    timeSpent: { type: Number, required: true }, // giây
    completedAt: { type: Date, default: Date.now }
}, {
    collection: "quiz_results",
});
exports.default = mongoose_1.default.model("QuizResult", QuizResultSchema);
