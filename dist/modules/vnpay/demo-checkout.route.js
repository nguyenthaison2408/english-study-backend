"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const crypto_1 = require("crypto");
const middleware_1 = require("../../core/middleware");
const exceptions_1 = require("../../core/exceptions");
const quiz_model_1 = __importDefault(require("../quiz/quiz.model"));
const payment_order_model_1 = __importDefault(require("./payment-order.model"));
// Explicitly marked demo quizzes only. Never used to settle a VNPay order.
const router = (0, express_1.Router)();
router.post('/api/vnpay/demo', middleware_1.authMiddleware, async (req, res, next) => {
    try {
        if (!mongoose_1.default.isValidObjectId(req.body.quizId))
            throw new exceptions_1.httpException(400, 'Đề thi không hợp lệ.');
        const quiz = await quiz_model_1.default.findById(req.body.quizId);
        if (!quiz || !quiz.demoPayment || quiz.walletOnly || quiz.vip !== '1')
            throw new exceptions_1.httpException(403, 'Chỉ mô phỏng với đề minh họa được chỉ định.');
        const order = await payment_order_model_1.default.create({ txnRef: 'DEMO' + (0, crypto_1.randomUUID)().replace(/-/g, ''), userId: req.user.id, quizId: String(quiz._id), amount: quiz.price || 50000, mode: 'demo', expiresAt: new Date(Date.now() + 15 * 60000) });
        res.status(201).json({ id: order.txnRef, mode: 'demo', amount: order.amount, expiresAt: order.expiresAt, qrPayload: 'THS ENGLISH - DEMO ONLY - NO TRANSFER - ' + order.txnRef });
    }
    catch (error) {
        next(error);
    }
});
router.post('/api/vnpay/demo/:id/confirm', middleware_1.authMiddleware, async (req, res, next) => {
    const session = await mongoose_1.default.startSession();
    try {
        let quizId = '';
        await session.withTransaction(async () => {
            const order = await payment_order_model_1.default.findOne({ txnRef: req.params.id, userId: req.user.id, mode: 'demo' }).session(session);
            if (!order)
                throw new exceptions_1.httpException(404, 'Không tìm thấy đơn mô phỏng của bạn.');
            const quiz = await quiz_model_1.default.findById(order.quizId).session(session);
            if (!quiz?.demoPayment || quiz.walletOnly || quiz.vip !== '1')
                throw new exceptions_1.httpException(403, 'Đề này không hỗ trợ mô phỏng.');
            if (order.status !== 'success' && order.expiresAt.getTime() < Date.now())
                throw new exceptions_1.httpException(410, 'Mã QR đã hết hạn, hãy tạo lại.');
            quizId = String(quiz._id);
            if (order.status === 'success')
                return;
            if (order.status !== 'pending')
                throw new exceptions_1.httpException(409, 'Đơn không còn hiệu lực.');
            await payment_order_model_1.default.updateOne({ _id: order._id, mode: 'demo', status: 'pending' }, { $set: { status: 'success' } }, { session });
            await quiz_model_1.default.updateOne({ _id: quiz._id, demoPayment: true }, { $addToSet: { userPay: req.user.id } }, { session });
        });
        res.json({ success: true, mode: 'demo', quizId, message: 'Đã mở khóa đề minh họa. Không có giao dịch tiền thật.' });
    }
    catch (error) {
        next(error);
    }
    finally {
        await session.endSession();
    }
});
exports.default = router;
