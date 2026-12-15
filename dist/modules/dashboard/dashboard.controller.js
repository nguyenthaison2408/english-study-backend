"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const analytics_1 = require("./analytics");
const user_model_1 = __importDefault(require("../users/user.model"));
const quiz_model_1 = __importDefault(require("../quiz/quiz.model"));
const quiz_result_model_1 = __importDefault(require("../quiz/quiz_result.model"));
const post_model_1 = __importDefault(require("../posts/post.model"));
const transaction_model_1 = __importDefault(require("../vnpay/transaction.model"));
const vocal_model_1 = __importDefault(require("../vocal/vocal.model"));
class DashboardController {
    constructor() {
        this.getStats = async (req, res, next) => {
            try {
                const [totalUsers, totalAdmins, totalQuizzes, totalResults, totalPosts, totalVocabularies, quizzes, recentResults, payments] = await Promise.all([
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
                        .populate("quizId", "title part"),
                    transaction_model_1.default.find({ status: 'success' }).select('userId amount txnRef').lean()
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
                const uniquePayments = [...new Map(payments.map(p => [p.txnRef, p])).values()];
                const totalBuyers = new Set(uniquePayments.map(p => p.userId)).size;
                const totalRevenue = uniquePayments.reduce((sum, p) => sum + p.amount, 0);
                const ids = recentResults.map(r => String(r.userId));
                const students = await user_model_1.default.find({ $or: [{ userId: { $in: ids } }, { _id: { $in: ids } }] }).select('userId name email avatar level');
                const studentMap = new Map();
                students.forEach(u => { studentMap.set(String(u._id), u); studentMap.set(u.userId, u); });
                quizzes.forEach((q) => {
                    const partKey = q.part === 0 ? "Full Test" : `Part ${q.part}`;
                    if (partCounts[partKey] !== undefined) {
                        partCounts[partKey]++;
                    }
                });
                const partDistribution = Object.keys(partCounts).map((key) => ({
                    part: key,
                    count: partCounts[key]
                }));
                // Format recent activities
                const formattedRecent = recentResults.map((r) => ({
                    id: r._id,
                    userId: studentMap.get(String(r.userId))?.userId || String(r.userId),
                    userLevel: studentMap.get(String(r.userId))?.level || 1,
                    userName: studentMap.get(String(r.userId))?.name || studentMap.get(String(r.userId))?.email || "Học viên",
                    userEmail: studentMap.get(String(r.userId))?.email || "",
                    quizTitle: r.quizSnapshot?.title || r.quizId?.title || "Bài kiểm tra",
                    part: (r.quizSnapshot?.part ?? r.quizId?.part) === 0 ? "Full Test" : `Part ${r.quizSnapshot?.part ?? r.quizId?.part ?? ""}`,
                    score: r.score,
                    timeSpent: r.timeSpent,
                    completedAt: r.completedAt
                }));
                res.status(200).json({
                    success: true,
                    data: {
                        growth: await (0, analytics_1.growthAnalytics)(Number(req.query.days) || 14),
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
