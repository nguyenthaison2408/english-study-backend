"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_model_1 = __importDefault(require("../users/user.model"));
const quiz_model_1 = __importDefault(require("../quiz/quiz.model"));
const quiz_result_model_1 = __importDefault(require("../quiz/quiz_result.model"));
const post_model_1 = __importDefault(require("../posts/post.model"));
const vocal_model_1 = __importDefault(require("../vocal/vocal.model"));
class DashboardController {
    constructor() {
        this.getStats = async (req, res, next) => {
            try {
                const [totalUsers, totalAdmins, totalQuizzes, totalResults, totalPosts, totalVocabularies, quizzes, recentResults] = await Promise.all([
                    user_model_1.default.countDocuments(),
                    user_model_1.default.countDocuments({ role: "admin" }),
                    quiz_model_1.default.countDocuments(),
                    quiz_result_model_1.default.countDocuments(),
                    post_model_1.default.countDocuments(),
                    vocal_model_1.default.countDocuments(),
                    quiz_model_1.default.find({}, { part: 1, isPaid: 1, price: 1, userPay: 1, title: 1 }),
                    quiz_result_model_1.default.find({})
                        .sort({ completedAt: -1 })
                        .limit(6)
                        .populate("userId", "name email avatar")
                        .populate("quizId", "title part")
                ]);
                // Thống kê đề theo từng Part
                const partCounts = {
                    "Part 1": 0,
                    "Part 2": 0,
                    "Part 3": 0,
                    "Part 4": 0,
                    "Part 5": 0,
                    "Part 6": 0,
                    "Part 7": 0,
                    "Full Test": 0
                };
                let totalBuyers = 0;
                let totalRevenue = 0;
                quizzes.forEach((q) => {
                    const partKey = q.part === 0 ? "Full Test" : `Part ${q.part}`;
                    if (partCounts[partKey] !== undefined) {
                        partCounts[partKey]++;
                    }
                    if (Array.isArray(q.userPay)) {
                        totalBuyers += q.userPay.length;
                        const price = q.price || 50000;
                        totalRevenue += q.userPay.length * price;
                    }
                });
                const partDistribution = Object.keys(partCounts).map((key) => ({
                    part: key,
                    count: partCounts[key]
                }));
                // Format recent activities
                const formattedRecent = recentResults.map((r) => ({
                    id: r._id,
                    userName: r.userId?.name || r.userId?.email || "Học viên",
                    userEmail: r.userId?.email || "",
                    quizTitle: r.quizId?.title || "Bài kiểm tra",
                    part: r.quizId?.part === 0 ? "Full Test" : `Part ${r.quizId?.part || ""}`,
                    score: r.score,
                    timeSpent: r.timeSpent,
                    completedAt: r.completedAt
                }));
                res.status(200).json({
                    success: true,
                    data: {
                        overview: {
                            totalUsers,
                            totalStudents: totalUsers - totalAdmins,
                            totalAdmins,
                            totalQuizzes,
                            totalResults,
                            totalPosts,
                            totalVocabularies,
                            totalBuyers,
                            totalRevenue
                        },
                        partDistribution,
                        recentActivities: formattedRecent
                    }
                });
            }
            catch (error) {
                console.error("Dashboard Stats Error:", error);
                next(error);
            }
        };
    }
}
exports.default = DashboardController;
