"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_model_1 = __importDefault(require("../users/user.model"));
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const middleware_1 = require("../../core/middleware");
const rate_limit_middleware_1 = __importDefault(require("../../core/middleware/rate-limit.middleware"));
const exceptions_1 = require("../../core/exceptions");
const quiz_model_1 = __importDefault(require("../quiz/quiz.model"));
const wallet_model_1 = require("./wallet.model");
const router = (0, express_1.Router)();
router.use('/api/wallet', middleware_1.authMiddleware, async (req, res, next) => { try {
    if (!await user_model_1.default.exists({ userId: req.user.id }))
        throw new exceptions_1.httpException(401, 'Tài khoản không tồn tại');
    if (req.method !== 'GET') {
        if (req.body == null)
            req.body = {};
        if (typeof req.body !== 'object' || Array.isArray(req.body))
            throw new exceptions_1.httpException(400, 'Dữ liệu không hợp lệ');
    }
    next();
}
catch (e) {
    next(e);
} });
const enabled = () => mongoose_1.default.connection.name === 'doan4_demo_render' || process.env.DEMO_WALLET_ENABLED === 'true';
function assertDemo() { if (!enabled())
    throw new exceptions_1.httpException(403, 'Ví mô phỏng chưa được bật trên môi trường này.'); }
function requestKey(value) { if (typeof value !== 'string' || !/^[a-zA-Z0-9-]{12,80}$/.test(value))
    throw new exceptions_1.httpException(400, 'Mã yêu cầu không hợp lệ'); return value; }
async function snapshot(userId) { const [account, transactions] = await Promise.all([wallet_model_1.WalletAccount.findOne({ userId }).lean(), wallet_model_1.WalletEntry.find({ userId }).sort({ createdAt: -1, _id: -1 }).limit(30).select('-userId -requestKey').lean()]); return { mode: 'demo', enabled: enabled(), currency: 'VND', balance: account?.balance || 0, transactions }; }
router.get('/api/wallet', middleware_1.authMiddleware, async (req, res, next) => { try {
    res.json(await snapshot(req.user.id));
}
catch (e) {
    next(e);
} });
router.post('/api/wallet/deposits', middleware_1.authMiddleware, (0, rate_limit_middleware_1.default)(10), async (req, res, next) => {
    try {
        assertDemo();
        const key = requestKey(req.body.requestKey), amount = req.body.amount;
        if (!Number.isSafeInteger(amount) || amount < 1000 || amount > 5000000)
            throw new exceptions_1.httpException(400, 'Số tiền nạp từ 1.000đ đến 5.000.000đ, không dùng số lẻ.');
        let order = await wallet_model_1.WalletDeposit.findOne({ userId: req.user.id, requestKey: key });
        if (order && order.amount !== amount)
            throw new exceptions_1.httpException(409, 'Mã yêu cầu đã dùng với số tiền khác.');
        try {
            await wallet_model_1.WalletAccount.updateOne({ userId: req.user.id }, { $setOnInsert: { balance: 0, mode: 'demo' } }, { upsert: true });
        }
        catch (e) {
            if (e.code !== 11000)
                throw e;
        }
        if (!order) {
            try {
                order = await wallet_model_1.WalletDeposit.create({ userId: req.user.id, requestKey: key, amount, expiresAt: new Date(Date.now() + 15 * 60000) });
            }
            catch (e) {
                if (e.code !== 11000)
                    throw e;
                order = await wallet_model_1.WalletDeposit.findOne({ userId: req.user.id, requestKey: key });
                if (order?.amount !== amount)
                    throw new exceptions_1.httpException(409, 'Mã yêu cầu đã dùng với số tiền khác.');
            }
        }
        res.status(201).json({ id: String(order._id), amount: order.amount, status: order.status, expiresAt: order.expiresAt, mode: 'demo', qrPayload: 'THS ENGLISH DEMO WALLET - NO TRANSFER - ' + order._id });
    }
    catch (e) {
        next(e);
    }
});
router.post('/api/wallet/deposits/:id/confirm', middleware_1.authMiddleware, (0, rate_limit_middleware_1.default)(15), async (req, res, next) => {
    const session = await mongoose_1.default.startSession();
    try {
        assertDemo();
        if (!mongoose_1.default.isValidObjectId(String(req.params.id)))
            throw new exceptions_1.httpException(400, 'Mã nạp không hợp lệ');
        await session.withTransaction(async () => {
            const order = await wallet_model_1.WalletDeposit.findOne({ _id: req.params.id, userId: req.user.id }).session(session);
            if (!order)
                throw new exceptions_1.httpException(404, 'Không tìm thấy yêu cầu nạp của bạn.');
            if (order.status === 'credited')
                return;
            if (order.expiresAt.getTime() < Date.now())
                throw new exceptions_1.httpException(410, 'Mã nạp đã hết hạn.');
            await wallet_model_1.WalletAccount.updateOne({ userId: req.user.id }, { $setOnInsert: { balance: 0, mode: 'demo' } }, { upsert: true, session });
            const account = await wallet_model_1.WalletAccount.findOneAndUpdate({ userId: req.user.id, balance: { $lte: 1000000000 - order.amount } }, { $inc: { balance: order.amount } }, { session, new: true });
            if (!account)
                throw new exceptions_1.httpException(409, 'Số dư ví mô phỏng đã đạt giới hạn.');
            await wallet_model_1.WalletEntry.create([{ userId: req.user.id, kind: 'deposit', reference: String(order._id), requestKey: 'deposit-' + order._id, amount: order.amount, balanceAfter: account.balance, title: 'Nạp ví mô phỏng' }], { session });
            order.status = 'credited';
            await order.save({ session });
        });
        res.json({ success: true, ...await snapshot(req.user.id) });
    }
    catch (e) {
        next(e);
    }
    finally {
        await session.endSession();
    }
});
router.post('/api/wallet/purchases', middleware_1.authMiddleware, (0, rate_limit_middleware_1.default)(15), async (req, res, next) => {
    const session = await mongoose_1.default.startSession();
    try {
        assertDemo();
        const key = requestKey(req.body.requestKey), quizId = req.body.quizId;
        if (typeof quizId !== "string" || !mongoose_1.default.isValidObjectId(quizId))
            throw new exceptions_1.httpException(400, 'Đề thi không hợp lệ');
        let alreadyPurchased = false;
        await session.withTransaction(async () => {
            alreadyPurchased = false;
            const replay = await wallet_model_1.WalletEntry.findOne({ userId: req.user.id, requestKey: key }).session(session);
            if (replay) {
                if (replay.kind !== 'purchase' || replay.quizId !== quizId)
                    throw new exceptions_1.httpException(409, 'Mã yêu cầu đã dùng cho giao dịch khác.');
                alreadyPurchased = true;
                return;
            }
            const quiz = await quiz_model_1.default.findById(quizId).session(session);
            if (!quiz || quiz.vip !== '1' || !quiz.demoPayment)
                throw new exceptions_1.httpException(403, 'Ví mô phỏng chỉ mua được đề trả phí minh họa.');
            if (quiz.userPay?.includes(req.user.id)) {
                alreadyPurchased = true;
                return;
            }
            const price = quiz.price;
            if (!Number.isSafeInteger(price) || !price || price < 1000)
                throw new exceptions_1.httpException(400, 'Đề thi chưa có giá hợp lệ');
            const account = await wallet_model_1.WalletAccount.findOneAndUpdate({ userId: req.user.id, balance: { $gte: price } }, { $inc: { balance: -price } }, { session, new: true });
            if (!account)
                throw new exceptions_1.httpException(409, 'Số dư chưa đủ. Hãy nạp thêm vào ví mô phỏng.');
            await quiz_model_1.default.updateOne({ _id: quiz._id }, { $addToSet: { userPay: req.user.id } }, { session });
            await wallet_model_1.WalletEntry.create([{ userId: req.user.id, kind: 'purchase', reference: req.user.id + ':' + quizId, requestKey: key, quizId, amount: -price, balanceAfter: account.balance, title: quiz.title }], { session });
        });
        res.json({ success: true, alreadyPurchased, quizId, ...await snapshot(req.user.id) });
    }
    catch (e) {
        next(e);
    }
    finally {
        await session.endSession();
    }
});
exports.default = router;
