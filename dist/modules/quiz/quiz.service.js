"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const exceptions_1 = require("../../core/exceptions");
const quiz_model_1 = __importDefault(require("./quiz.model"));
const mongoose_1 = __importDefault(require("mongoose"));
const users_1 = require("../users");
const quiz_result_model_1 = __importDefault(require("./quiz_result.model"));
class QuizService {
    constructor() {
        this.quizSchema = quiz_model_1.default;
        this.userSchema = users_1.UserSchema;
        this.quizResultSchema = quiz_result_model_1.default;
        // private createToken(user: IUser): TokenData {
        //     const dataInToken: DataStoredInToken = {id: user.userId};
        //     const secret: string = process.env.JWT_TOKEN_SECRET!;
        //     const expiresIn: number = 120;
        //     return {
        //          token: jwt.sign(dataInToken,secret, {expiresIn:expiresIn}),
        //     }
        // }
    }
    async createQuiz(quizDto) {
        try {
            // Kiểm tra quiz đã tồn tại chưa
            const existingQuiz = await this.quizSchema.findOne({
                title: quizDto.title
            }).exec();
            if (existingQuiz) {
                throw new exceptions_1.httpException(400, "Quiz đã tồn tại");
            }
            // Validate số lượng câu hỏi
            if (!quizDto.questions || quizDto.questions.length === 0) {
                throw new exceptions_1.httpException(400, "Quiz phải có ít nhất 1 câu hỏi");
            }
            // Validate từng câu hỏi
            for (const question of quizDto.questions) {
                if (!question.options || question.options.length < 2) {
                    throw new exceptions_1.httpException(400, `Câu hỏi "${question.questionText}" phải có ít nhất 2 lựa chọn`);
                }
                // Validate correctAnswer phải tồn tại trong options
                const optionExists = question.options.some(opt => opt.text === question.correctAnswer);
                if (!optionExists) {
                    throw new exceptions_1.httpException(400, `Đáp án đúng không tồn tại trong các lựa chọn của câu hỏi "${question.questionText}"`);
                }
            }
            // Tạo quiz mới
            const newQuiz = new quiz_model_1.default({
                title: quizDto.title,
                description: quizDto.description,
                part: quizDto.part,
                level: quizDto.level,
                timeLimit: quizDto.timeLimit,
                questions: quizDto.questions.map((q, index) => ({
                    _id: new mongoose_1.default.Types.ObjectId(),
                    questionText: q.questionText,
                    questionImage: q.questionImage,
                    questionAudio: q.questionAudio,
                    options: (q.options || []).map((opt, optIndex) => ({
                        _id: new mongoose_1.default.Types.ObjectId(),
                        text: opt.text,
                        image: opt.image
                    })),
                    correctAnswer: q.correctAnswer,
                    explanation: q.explanation,
                    point: q.point || 1
                }))
            });
            const quiz = await newQuiz.save();
            return quiz;
        }
        catch (error) {
            if (error instanceof exceptions_1.httpException) {
                throw error;
            }
            throw new exceptions_1.httpException(500, "Lỗi khi tạo quiz");
        }
    }
    async updateQuiz(quizId, quizDto) {
        try {
            //kiểm tra id
            if (!mongoose_1.default.isValidObjectId(quizId)) {
                throw new exceptions_1.httpException(400, "ID không hợp lệ");
            }
            //kiểm tra quiz có tồn tại ko
            const existingQuiz = await this.quizSchema.findById(quizId).exec();
            if (!existingQuiz) {
                throw new exceptions_1.httpException(404, "Không tìm thấy quiz");
            }
            // Kiểm tra trùng title
            if (quizDto.title !== existingQuiz.title) {
                const duplicateQuiz = await this.quizSchema.findOne({
                    title: quizDto.title
                }).exec();
                if (duplicateQuiz) {
                    throw new exceptions_1.httpException(400, "Tiêu đề quiz đã tồn tại");
                }
            }
            //số lượng câu hỏi
            if (!quizDto.questions || quizDto.questions.length === 0) {
                throw new exceptions_1.httpException(400, "Quiz phải có ít nhất 1 câu hỏi");
            }
            //số lượng từng optino trong câu hỏi
            for (const question of quizDto.questions) {
                if (!question || question.options.length < 2) {
                    throw new exceptions_1.httpException(400, `Câu hỏi "${question.questionText}" phải có ít nhất 2 lựa chọn`);
                }
                //câu đúng
                const optionExists = question.options.some(opt => opt.text === question.correctAnswer);
                if (!optionExists) {
                    throw new exceptions_1.httpException(400, `Đáp án đúng không tồn tại trong các lựa chọn của câu hỏi "${question.questionText}"`);
                }
            }
            const updateData = {
                title: quizDto.title,
                description: quizDto.description,
                part: quizDto.part,
                level: quizDto.level,
                timeLimit: quizDto.timeLimit,
                questions: quizDto.questions.map((q, index) => ({
                    questionText: q.questionText,
                    questionImage: q.questionImage,
                    questionAudio: q.questionAudio,
                    options: (q.options || []).map((opt, optIndex) => ({
                        text: opt.text,
                        image: opt.image
                    })),
                    correctAnswer: q.correctAnswer,
                    explanation: q.explanation,
                    point: q.point || 1
                })),
                // Tính lại totalQuestions và maxScore
                totalQuestions: quizDto.questions.length,
                maxScore: quizDto.questions.reduce((sum, q) => sum + (q.point || 1), 0)
            };
            // update
            const updateQuiz = await this.quizSchema.findByIdAndUpdate(quizId, { $set: updateData }, { new: true, runValidators: true }).exec();
            if (!updateQuiz) {
                throw new exceptions_1.httpException(404, "Không tìm thấy quiz để update");
            }
            return updateQuiz;
        }
        catch (error) {
            if (error instanceof exceptions_1.httpException) {
                throw error;
            }
            throw new exceptions_1.httpException(500, "Lỗi khi tạo quiz");
        }
    }
    async getQuizById(quizId) {
        //kiểm tra email tồn tại chưa
        // const user = await  this.userSchema.findOne(userId: userId);
        //vì t tạo thêm cái userID nên không dùng findbyId để tìm theo _id được
        //  const user = await this.userSchema.findOne({ userId: userId });
        const quiz = await this.quizSchema.findById(quizId);
        if (!quiz) {
            throw new exceptions_1.httpException(404, `voc không tồn tại nha cu`);
        }
        return quiz;
    }
    async getAllQUiz() {
        //kiểm tra email tồn tại chưa
        // const user = await  this.userSchema.findOne(userId: userId);
        //vì t tạo thêm cái userID nên không dùng findbyId để tìm theo _id được
        const quiz = await this.quizSchema.find();
        return quiz;
    }
    // public async getAllUserPaging(keyword: string, page: number): Promise<IPagination<IUser>> {
    //     const pageSize: number = Number(process.env.PAGE_SIZE) || 10;
    //     const skip = (page - 1) * pageSize;
    //    // console.log(` SEARCH: keyword="${keyword}", page=${page}, pageSize=${pageSize}, skip=${skip}`);
    //     let baseQuery = this.userSchema.find();
    //     if (keyword) {
    //         baseQuery = baseQuery.where('name', new RegExp(keyword, 'i'));
    //      //   console.log(`Applied filter: name contains "${keyword}"`);
    //     }
    //     const [users, total] = await Promise.all([
    //         baseQuery.clone()
    //             .sort({ createdAt: -1, _id: -1 })
    //             .skip(skip)
    //             .limit(pageSize)
    //             .exec(),
    //         baseQuery.countDocuments().exec()
    //     ]);
    //    // console.log(`RESULTS: total=${total}, found=${users.length} users`);
    //   //  console.log(` Users found:`, users.map(user => ({ name: user.name, email: user.email })));
    //     return {
    //         total: total,
    //         page: page,
    //         pageSize: pageSize,
    //         totalPages: Math.ceil(total / pageSize),
    //         items: users
    //     } as unknown as IPagination<IUser>;
    // }
    async deleteQuiz(quizId) {
        const deleteQuiz = await this.quizSchema.findByIdAndDelete(quizId).exec();
        if (!deleteQuiz) {
            throw new exceptions_1.httpException(409, "không tìm thấyvoc");
        }
        return deleteQuiz;
    }
    //nộp quiz
    async submitQuiz(userId, submitData) {
        try {
            //kiểm tra user
            const user = await users_1.UserSchema.findOne({ userId: userId }).select('-password').exec();
            if (!user) {
                throw new exceptions_1.httpException(404, "Không tìm thấy user");
            }
            //kiểm tra bài quiz
            const quiz = await this.quizSchema.findById(submitData.quizId).exec();
            if (!quiz) {
                throw new exceptions_1.httpException(404, "Không tìm thấy quiz");
            }
            //đếm số lần m đã làm 
            const previousAttempts = await quiz_result_model_1.default.countDocuments({ userId: userId, quizId: submitData.quizId }).exec();
            //+ số lần làm 
            const attemptNumber = previousAttempts + 1;
            // 3. Tính điểm
            const { userAnswers, totalScore, correctCount } = await this.calculateScore(quiz, submitData.answers);
            const quizResult = new quiz_result_model_1.default({
                userId: userId,
                quizId: submitData.quizId,
                answers: userAnswers,
                score: totalScore,
                timeSpent: submitData.timeSpent,
                completedAt: new Date()
            });
            const savedResult = await quizResult.save();
            return savedResult;
        }
        catch (error) {
            if (error instanceof exceptions_1.httpException)
                throw error;
            throw new exceptions_1.httpException(500, "Lỗi khi nộp bài quiz");
        }
    }
    async calculateScore(quiz, userAnswers) {
        let totalScore = 0; //điểm
        let correctCount = 0; //số câu đúng
        const processedAnswers = []; //câu trả lời của m
        for (const question of quiz.questions) {
            const userAnswer = userAnswers.find(answer => answer.questionId === question._id.toString());
            // Kiểm tra đúng/sai
            const isCorrect = userAnswer ?
                userAnswer.selectedOption === question.correctAnswer :
                false;
            // Tính điểm
            const pointEarned = isCorrect ? question.point : 0;
            totalScore += pointEarned;
            if (isCorrect)
                correctCount++;
            // lưu câu trả lời
            processedAnswers.push({
                questionId: question._id.toString(),
                selectedOption: userAnswer?.selectedOption || '',
                isCorrect: isCorrect,
                point: pointEarned
            });
        }
        return {
            userAnswers: processedAnswers,
            totalScore: totalScore,
            correctCount: correctCount
        };
    }
    //  public async getAllQuiz() : Promise<IQuiz[]> {
    //    const quizzes = await QuizResultSchema.find().sort({ createdAt: -1, _id: -1}).exec();
    //    return quizzes;
    //  }
    async getQuizResultById(quizId) {
        const quiz = await quiz_result_model_1.default.findById(quizId).exec();
        if (!quiz)
            throw new exceptions_1.httpException(404, " lỗi không có bài viết đã nộp");
        return quiz;
    }
}
exports.default = QuizService;
