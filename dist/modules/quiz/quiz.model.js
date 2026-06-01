"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// quiz.model.ts
const mongoose_1 = __importDefault(require("mongoose"));
const OptionSchema = new mongoose_1.default.Schema({
    text: { type: String, required: true },
    image: { type: String }
});
const QuestionSchema = new mongoose_1.default.Schema({
    questionText: { type: String, required: true },
    questionImage: String,
    questionAudio: String,
    options: { type: [OptionSchema], required: true },
    correctAnswer: { type: String, required: true },
    explanation: String,
    point: { type: Number, required: true, default: 1 }
});
const QuizSchema = new mongoose_1.default.Schema({
    title: { type: String, required: true },
    description: String,
    part: {
        type: Number,
        required: true,
        enum: [1, 2, 3, 4, 5, 6, 7]
    },
    level: {
        type: String,
        required: true,
        enum: ["Easy", "Medium", "Hard"],
        default: "Medium"
    },
    timeLimit: { type: Number, required: true },
    questions: { type: [QuestionSchema], required: true },
    totalQuestions: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 }
}, {
    timestamps: true, // auto tạo createdAt + updatedAt
    collection: "quizzes"
});
// Auto tính totalQuestions & maxScore
QuizSchema.pre("save", function (next) {
    this.totalQuestions = this.questions.length;
    this.maxScore = this.questions.reduce((sum, q) => sum + q.point, 0);
    next();
});
exports.default = mongoose_1.default.model("Quiz", QuizSchema);
