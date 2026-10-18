"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const exceptions_1 = require("../../core/exceptions");
const quiz_model_1 = __importDefault(require("./quiz.model"));
const quiz_result_model_1 = __importDefault(require("./quiz_result.model"));
const users_1 = require("../users");
class QuizService {
    constructor() {
        this.quizSchema = quiz_model_1.default;
        this.userSchema = users_1.UserSchema;
        this.quizResultSchema = quiz_result_model_1.default;
    }
    //dữ liệu đầu vào 
    normalizeToModelStructure(quizDto) {
        const inputData = quizDto;
        let finalQuestions = [];
        // Câu hỏi rời
        if (inputData.questions && Array.isArray(inputData.questions)) {
            const processedSimpleQuestions = inputData.questions.map((q) => ({
                questionText: Array.isArray(q.questionText) ? q.questionText : [q.questionText || "No Content"],
                questionImage: q.questionImage || "",
                questionAudio: q.questionAudio || "",
                options: q.options || [],
                correctAnswer: q.correctAnswer || "",
                explanation: q.explanation || "",
                point: q.point || 1
            }));
            finalQuestions = [...finalQuestions, ...processedSimpleQuestions];
        }
        // 2. Câu hỏi nhóm (Bài đọc/nghe)
        if (inputData.data && Array.isArray(inputData.data)) {
            for (const group of inputData.data) {
                const passages = Array.isArray(group.passageText) ? group.passageText : [group.passageText || ""];
                if (group.questions && Array.isArray(group.questions)) {
                    for (const q of group.questions) {
                        finalQuestions.push({
                            questionText: [...passages, q.description || q.questionText || `Question ${q.number}`],
                            questionImage: "",
                            questionAudio: "",
                            options: q.options || [],
                            correctAnswer: q.correctAnswer || "",
                            explanation: q.explanation || "",
                            point: q.point || 1
                        });
                    }
                }
            }
        }
        return finalQuestions;
    }
    async createQuiz(quizDto) {
        const existingQuiz = await this.quizSchema.findOne({ title: quizDto.title }).exec();
        if (existingQuiz)
            throw new exceptions_1.httpException(400, "Tên bài thi đã tồn tại");
        const formattedQuestions = this.normalizeToModelStructure(quizDto);
        if (formattedQuestions.length === 0)
            throw new exceptions_1.httpException(400, "Quiz phải có ít nhất 1 câu hỏi");
        const newQuiz = new this.quizSchema({
            title: quizDto.title,
            description: quizDto.description,
            audio: quizDto.audio,
            part: quizDto.part,
            level: quizDto.level,
            timeLimit: quizDto.timeLimit,
            questions: formattedQuestions,
            totalQuestions: formattedQuestions.length,
            maxScore: formattedQuestions.reduce((sum, q) => sum + (q.point || 1), 0)
        });
        return await newQuiz.save();
    }
    //UPDATE 
    async updateQuiz(quizId, quizDto) {
        if (!mongoose_1.default.isValidObjectId(quizId))
            throw new exceptions_1.httpException(400, "ID không hợp lệ");
        const formattedQuestions = this.normalizeToModelStructure(quizDto);
        if (formattedQuestions.length === 0)
            throw new exceptions_1.httpException(400, "Quiz phải có ít nhất 1 câu hỏi");
        const updatedQuiz = await this.quizSchema.findByIdAndUpdate(quizId, {
            $set: {
                title: quizDto.title,
                description: quizDto.description,
                audio: quizDto.audio,
                part: quizDto.part,
                level: quizDto.level,
                timeLimit: quizDto.timeLimit,
                questions: formattedQuestions,
                totalQuestions: formattedQuestions.length,
                maxScore: formattedQuestions.reduce((sum, q) => sum + (q.point || 1), 0)
            }
        }, { new: true, runValidators: true }).exec();
        if (!updatedQuiz)
            throw new exceptions_1.httpException(404, "Quiz không tồn tại");
        return updatedQuiz;
    }
    //GET & DELETE
    async getQuizById(id) {
        if (!mongoose_1.default.isValidObjectId(id))
            throw new exceptions_1.httpException(400, "ID không hợp lệ");
        const quiz = await this.quizSchema.findById(id);
        if (!quiz)
            throw new exceptions_1.httpException(404, "Quiz không tồn tại");
        return quiz;
    }
    async getAllQUiz() {
        return await this.quizSchema.find().sort({ createdAt: -1 });
    }
    async deleteQuiz(id) {
        if (!mongoose_1.default.isValidObjectId(id))
            throw new exceptions_1.httpException(400, "ID không hợp lệ");
        const deleted = await this.quizSchema.findByIdAndDelete(id);
        if (!deleted)
            throw new exceptions_1.httpException(404, "Quiz không tồn tại");
        return deleted;
    }
    //  SUBMIT 
    async submitQuiz(userId, submitData) {
        const quiz = await this.quizSchema.findById(submitData.quizId);
        if (!quiz)
            throw new exceptions_1.httpException(404, "Quiz not found");
        let totalScore = 0;
        const processedAnswers = [];
        for (const question of quiz.questions) {
            const qIdString = question._id.toString();
            const userAnswer = submitData.answers.find(a => a.questionId === qIdString);
            const selectedOption = userAnswer ? userAnswer.selectedOption : null;
            let isCorrect = false;
            if (selectedOption) {
                const userText = selectedOption.trim().toLowerCase();
                const correctText = question.correctAnswer?.trim().toLowerCase() || "";
                if (userText === correctText && userText !== "")
                    isCorrect = true;
            }
            const point = isCorrect ? (question.point || 1) : 0;
            if (isCorrect)
                totalScore += point;
            processedAnswers.push({
                questionId: qIdString,
                selectedOption: selectedOption,
                isCorrect: isCorrect,
                point: point
            });
        }
        const result = new this.quizResultSchema({
            userId,
            quizId: submitData.quizId,
            answers: processedAnswers,
            score: totalScore,
            timeSpent: submitData.timeSpent
        });
        return await result.save();
    }
    //  RESULT & HISTORY 
    async getQuizResultById(id) {
        if (!mongoose_1.default.isValidObjectId(id))
            throw new exceptions_1.httpException(400, "Result ID invalid");
        const result = await this.quizResultSchema.findById(id)
            .populate('userId', 'username email')
            .populate('quizId', 'title questions description level');
        if (!result)
            throw new exceptions_1.httpException(404, "Result not found");
        return result;
    }
    async getHistoryByUserId(userId) {
        return await this.quizResultSchema.find({ userId: userId })
            .populate('quizId', 'title level part')
            .sort({ createdAt: -1 });
    }
}
exports.default = QuizService;
