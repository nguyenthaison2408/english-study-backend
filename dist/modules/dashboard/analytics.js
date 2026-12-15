"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.growthAnalytics = growthAnalytics;
const user_model_1 = __importDefault(require("../users/user.model"));
const quiz_result_model_1 = __importDefault(require("../quiz/quiz_result.model"));
const wallet_model_1 = require("../wallet/wallet.model");
async function growthAnalytics(days) {
    const count = [7, 14, 30].includes(days) ? days : 14, offset = 7 * 3600000, now = new Date(), local = new Date(now.getTime() + offset);
    const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - offset, start = new Date(midnight - (count - 1) * 86400000);
    const groupDate = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Ho_Chi_Minh' } };
    const [results, registrations, wallet, balances, leaders] = await Promise.all([
        quiz_result_model_1.default.aggregate([{ $match: { createdAt: { $gte: start, $lte: now } } }, { $group: { _id: groupDate, attempts: { $sum: 1 }, accuracy: { $avg: { $cond: [{ $gt: [{ $size: { $ifNull: ['$answers', []] } }, 0] }, { $multiply: [100, { $divide: [{ $size: { $filter: { input: '$answers', as: 'answer', cond: '$$answer.isCorrect' } } }, { $size: '$answers' }] }] }, null] } } } }]),
        user_model_1.default.aggregate([{ $match: { role: 'user', createdAt: { $gte: start, $lte: now } } }, { $group: { _id: groupDate, registrations: { $sum: 1 } } }]),
        wallet_model_1.WalletEntry.aggregate([{ $match: { mode: 'demo', createdAt: { $gte: start, $lte: now } } }, { $group: { _id: null, topups: { $sum: { $cond: [{ $eq: ['$kind', 'deposit'] }, '$amount', 0] } }, spending: { $sum: { $cond: [{ $eq: ['$kind', 'purchase'] }, { $multiply: ['$amount', -1] }, 0] } }, topupCount: { $sum: { $cond: [{ $eq: ['$kind', 'deposit'] }, 1, 0] } }, purchaseCount: { $sum: { $cond: [{ $eq: ['$kind', 'purchase'] }, 1, 0] } } } }]),
        wallet_model_1.WalletAccount.aggregate([{ $group: { _id: null, balance: { $sum: '$balance' }, accounts: { $sum: 1 } } }]),
        user_model_1.default.find({ role: 'user' }).sort({ xpPoints: -1, createdAt: 1 }).limit(5).select('userId name avatar level xpPoints').lean()
    ]);
    const byDay = new Map(results.map(row => [row._id, row])), byRegistration = new Map(registrations.map(row => [row._id, row]));
    const series = Array.from({ length: count }, (_, i) => { const date = new Date(start.getTime() + i * 86400000 + offset).toISOString().slice(0, 10), result = byDay.get(date); return { date, attempts: result?.attempts || 0, registrations: byRegistration.get(date)?.registrations || 0, accuracy: result?.accuracy == null ? null : Math.round(result.accuracy) }; });
    return { days: count, timezone: 'Asia/Ho_Chi_Minh', series, totals: { attempts: series.reduce((n, r) => n + r.attempts, 0), registrations: series.reduce((n, r) => n + r.registrations, 0) }, walletDemo: { topups: wallet[0]?.topups || 0, spending: wallet[0]?.spending || 0, topupCount: wallet[0]?.topupCount || 0, purchaseCount: wallet[0]?.purchaseCount || 0, currentBalance: balances[0]?.balance || 0, accounts: balances[0]?.accounts || 0 }, leaders };
}
