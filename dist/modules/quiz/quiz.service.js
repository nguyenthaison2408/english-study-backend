"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const progress_1 = require("../progress/progress");
const mongoose_1 = __importDefault(require("mongoose"));
const exceptions_1 = require("../../core/exceptions");
const quiz_model_1 = __importDefault(require("./quiz.model"));
const quiz_result_model_1 = __importDefault(require("./quiz_result.model"));
const users_1 = require("../users");
const snapshot = (quiz) => ({
    _id: quiz._id, title: quiz.title, description: quiz.description,
    level: quiz.level, part: quiz.part, questions: quiz.questions,
});
const normalizeAnswer = (value) => value.trim().replace(/^\(([A-D])\)$/i, '$1').toLowerCase();
const answerLabel = (value, options = []) => {
    const normalized = normalizeAnswer(value);
    if (/^[a-d]$/.test(normalized))
        return normalized;
    const index = options.findIndex(option => normalizeAnswer(option.text) === normalized);
    return index >= 0 ? ['a', 'b', 'c', 'd'][index] : undefined;
};
class QuizService {
    constructor() {
        this.quizSchema = quiz_model_1.default;
        this.userSchema = users_1.UserSchema;
        this.quizResultSchema = quiz_result_model_1.default;
    }
    normalizeToModelStructure(input, previous = []) {
        let questions = Array.isArray(input.questions) ? input.questions : [];
        if (Array.isArray(input.data)) {
            questions = questions.concat(input.data.flatMap((group) => {
                const passages = Array.isArray(group.passageText) ? group.passageText : [group.passageText || ''];
                return (group.questions || []).map((q) => ({ ...q,
                    questionText: [...passages, q.description || q.questionText || `Question ${q.number}`],
                    questionAudio: q.questionAudio || group.audio || '',
                }));
            }));
        }
        if (!questions.length || questions.length > 300)
            throw new exceptions_1.httpException(400, 'Số câu hỏi không hợp lệ');
        const ids = new Set();
        return questions.map((q, index) => {
            if (!q || typeof q.correctAnswer !== 'string' || !q.correctAnswer.trim() ||
                !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4 ||
                q.options.some((o) => !o || typeof o.text !== 'string' || !o.text.trim())) {
                throw new exceptions_1.httpException(400, `Câu ${index + 1}: câu hỏi hoặc đáp án không hợp lệ`);
            }
            const answer = normalizeAnswer(q.correctAnswer);
            const labels = ['a', 'b', 'c', 'd'].slice(0, q.options.length);
            if (!labels.includes(answer) && !q.options.some((o) => normalizeAnswer(o.text) === answer)) {
                throw new exceptions_1.httpException(400, `Câu ${index + 1}: đáp án đúng không thuộc các lựa chọn`);
            }
            const id = q._id || previous[index]?._id;
            if (id && (!mongoose_1.default.isValidObjectId(id) || ids.has(String(id))))
                throw new exceptions_1.httpException(400, 'ID câu hỏi không hợp lệ hoặc trùng lặp');
            if (id)
                ids.add(String(id));
            const point = q.point ?? 1;
            if (typeof point !== 'number' || !Number.isFinite(point) || point <= 0 || point > 100)
                throw new exceptions_1.httpException(400, 'Điểm câu hỏi không hợp lệ');
            const texts = Array.isArray(q.questionText) ? q.questionText : [q.questionText || 'Listen and choose the best answer.'];
            if (texts.some((text) => typeof text !== 'string'))
                throw new exceptions_1.httpException(400, 'Nội dung câu hỏi không hợp lệ');
            return {
                ...(id ? { _id: id } : {}), questionText: texts, questionImage: q.questionImage || '',
                questionAudio: q.questionAudio || '', options: q.options.map((o) => ({ text: o.text, image: o.image })),
                correctAnswer: q.correctAnswer, explanation: q.explanation || '', point,
            };
        });
    }
    buildData(dto, previous) {
        const input = dto;
        if (typeof input.title !== 'string' || !input.title.trim() || !Number.isInteger(input.part) || input.part < 0 || input.part > 7 ||
            typeof input.timeLimit !== 'number' || !Number.isFinite(input.timeLimit) || input.timeLimit <= 0 || input.timeLimit > 300) {
            throw new exceptions_1.httpException(400, 'Tên đề, Part hoặc thời gian không hợp lệ');
        }
        const questions = this.normalizeToModelStructure(dto, previous?.questions);
        const vip = input.vip ?? previous?.vip ?? '0';
        const price = input.price ?? previous?.price ?? 50000;
        if (!['0', '1'].includes(vip) || !Number.isSafeInteger(price) || price < 1000 || price > 100000000)
            throw new exceptions_1.httpException(400, 'Giá hoặc trạng thái VIP không hợp lệ');
        return {
            title: input.title.trim(), description: input.description, audio: input.audio,
            contentVersion: (previous?.contentVersion || 0) + 1,
            part: input.part, type: input.part === 0 ? 'FULL_TEST' : 'PART_TEST',
            level: input.level, timeLimit: input.timeLimit, vip, price, questions,
            totalQuestions: questions.length, maxScore: questions.reduce((sum, q) => sum + q.point, 0),
        };
    }
    async createQuiz(dto) {
        const data = this.buildData(dto);
        if (await this.quizSchema.findOne({ title: data.title }))
            throw new exceptions_1.httpException(409, 'Tên bài thi đã tồn tại');
        return new this.quizSchema(data).save();
    }
    async updateQuiz(id, dto) {
        if (!mongoose_1.default.isValidObjectId(id))
            throw new exceptions_1.httpException(400, 'ID không hợp lệ');
        const previous = await this.quizSchema.findById(id);
        if (!previous)
            throw new exceptions_1.httpException(404, 'Quiz không tồn tại');
        const data = this.buildData(dto, previous);
        await this.quizResultSchema.updateMany({ quizId: id, quizSnapshot: { $exists: false } }, { $set: { quizSnapshot: snapshot(previous) } });
        const updated = await this.quizSchema.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true });
        if (!updated)
            throw new exceptions_1.httpException(404, 'Quiz không tồn tại');
        return updated;
    }
    assertAccess(quiz, actor) {
        if (!actor)
            throw new exceptions_1.httpException(401, 'Vui lòng đăng nhập');
        if (actor.role !== 'admin' && quiz.vip === '1' && !quiz.userPay?.includes(actor.id)) {
            throw new exceptions_1.httpException(403, 'Bạn cần mua đề trước khi làm bài');
        }
    }
    async getQuizById(id, actor) {
        if (!mongoose_1.default.isValidObjectId(id))
            throw new exceptions_1.httpException(400, 'ID không hợp lệ');
        const quiz = await this.quizSchema.findById(id);
        if (!quiz)
            throw new exceptions_1.httpException(404, 'Quiz không tồn tại');
        this.assertAccess(quiz, actor);
        if (actor?.role === 'admin')
            return quiz;
        const result = quiz.toObject();
        delete result.userPay;
        result.questions = result.questions.map((q) => {
            const { correctAnswer, explanation, ...safe } = q;
            return safe;
        });
        return result;
    }
    async getAllQUiz(actor) {
        const quizzes = await this.quizSchema.find().select('-questions -audio').sort({ createdAt: -1 }).lean();
        return quizzes.map(quiz => {
            const { userPay, ...safe } = quiz;
            return { ...safe, hasPaid: !!actor && (actor.role === 'admin' || !!userPay?.includes(actor.id)) };
        });
    }
    async deleteQuiz(id) {
        if (!mongoose_1.default.isValidObjectId(id))
            throw new exceptions_1.httpException(400, 'ID không hợp lệ');
        const quiz = await this.quizSchema.findById(id);
        if (!quiz)
            throw new exceptions_1.httpException(404, 'Quiz không tồn tại');
        await this.quizResultSchema.updateMany({ quizId: id, quizSnapshot: { $exists: false } }, { $set: { quizSnapshot: snapshot(quiz) } });
        await this.quizSchema.findByIdAndDelete(id);
        return quiz;
    }
    async submitQuiz(userId, data) {
        if (data.attemptKey != null && (typeof data.attemptKey !== 'string' || !/^[a-zA-Z0-9-]{12,80}$/.test(data.attemptKey))) {
            throw new exceptions_1.httpException(400, 'Mã lượt làm bài không hợp lệ');
        }
        if (!mongoose_1.default.isValidObjectId(data.quizId) || !Array.isArray(data.answers) || data.answers.length > 300 ||
            !Number.isFinite(data.timeSpent) || data.timeSpent < 0 || data.answers.some(a => !a || typeof a.questionId !== 'string' ||
            (a.selectedOption != null && typeof a.selectedOption !== 'string')))
            throw new exceptions_1.httpException(400, 'Dữ liệu nộp bài không hợp lệ');
        const [quiz, user] = await Promise.all([this.quizSchema.findById(data.quizId), this.userSchema.findOne({ userId })]);
        if (!user)
            throw new exceptions_1.httpException(401, 'Tài khoản không tồn tại');
        if (data.attemptKey) {
            const previous = await this.quizResultSchema.findOne({ userId: user._id, attemptKey: data.attemptKey });
            if (previous) {
                if (String(previous.quizId) !== data.quizId)
                    throw new exceptions_1.httpException(409, 'Mã lượt làm bài đã được dùng cho đề khác');
                return previous;
            }
        }
        if (!quiz)
            throw new exceptions_1.httpException(404, 'Quiz không tồn tại');
        this.assertAccess(quiz, { id: userId, role: user.role });
        const questionIds = new Set(quiz.questions.map(q => String(q._id)));
        const answerIds = new Set(data.answers.map(a => a.questionId));
        if (answerIds.size !== data.answers.length || [...answerIds].some(id => !questionIds.has(id)))
            throw new exceptions_1.httpException(400, 'Câu trả lời không thuộc đề thi hoặc bị trùng');
        const answers = quiz.questions.map(question => {
            const selected = data.answers.find(a => a.questionId === String(question._id))?.selectedOption ?? null;
            const expected = answerLabel(question.correctAnswer || '', question.options);
            const isCorrect = !!selected && !!expected && answerLabel(selected, question.options) === expected;
            return { questionId: String(question._id), selectedOption: selected, isCorrect, point: isCorrect ? question.point || 1 : 0 };
        });
        const session = await mongoose_1.default.startSession();
        try {
            let saved;
            await session.withTransaction(async () => {
                if (data.attemptKey) {
                    const previous = await this.quizResultSchema.findOne({ userId: user._id, attemptKey: data.attemptKey }).session(session);
                    if (previous) {
                        if (String(previous.quizId) !== data.quizId)
                            throw new exceptions_1.httpException(409, 'Mã lượt làm bài đã dùng cho đề khác');
                        saved = previous;
                        return;
                    }
                }
                const points = Math.min(100, answers.filter(answer => answer.isCorrect).length * 5);
                const awardedXP = await (0, progress_1.awardXP)(userId, 'quizRewards', String(quiz._id), points, session);
                saved = await new this.quizResultSchema({ userId: user._id, quizId: quiz._id, quizSnapshot: snapshot(quiz),
                    ...(data.attemptKey ? { attemptKey: data.attemptKey } : {}), awardedXP,
                    answers, score: answers.reduce((sum, a) => sum + a.point, 0), timeSpent: Math.min(data.timeSpent, quiz.timeLimit * 60) }).save({ session });
            });
            if (saved.awardedXP > 0)
                await (0, progress_1.notifyProgress)(userId);
            return saved;
        }
        catch (error) {
            if (error.code === 11000 && data.attemptKey) {
                const previous = await this.quizResultSchema.findOne({ userId: user._id, quizId: quiz._id, attemptKey: data.attemptKey });
                if (previous)
                    return previous;
            }
            throw error;
        }
        finally {
            await session.endSession();
        }
    }
    async getQuizResultById(id, actor) {
        if (!mongoose_1.default.isValidObjectId(id))
            throw new exceptions_1.httpException(400, 'ID không hợp lệ');
        const result = await this.quizResultSchema.findById(id).lean();
        if (!result)
            throw new exceptions_1.httpException(404, 'Không tìm thấy kết quả');
        if (actor.role !== 'admin' && ![actor.id, actor._id].includes(String(result.userId)))
            throw new exceptions_1.httpException(403, 'Bạn không có quyền xem kết quả này');
        result.quizId = result.quizSnapshot || await this.quizSchema.findById(result.quizId).select('title questions description level part').lean();
        delete result.quizSnapshot;
        return result;
    }
    async getHistoryByUserId(userId) {
        const user = await this.userSchema.findOne({ userId });
        if (!user)
            throw new exceptions_1.httpException(401, 'Tài khoản không tồn tại');
        const results = await this.quizResultSchema.find({ userId: { $in: [user._id, userId] } })
            .populate('quizId', 'title level part').sort({ createdAt: -1 }).lean();
        return results.map(r => {
            if (r.quizSnapshot) {
                const { _id, title, level, part } = r.quizSnapshot;
                r.quizId = { _id, title, level, part };
            }
            delete r.quizSnapshot;
            return r;
        });
    }
}
exports.default = QuizService;
