"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const route_param_1 = require("../../core/utils/route-param");
const mongoose_1 = __importDefault(require("mongoose"));
const crypto_1 = require("crypto");
const vnpay_1 = require("vnpay");
const vnpay_service_1 = __importDefault(require("./vnpay.service"));
const quiz_model_1 = __importDefault(require("../quiz/quiz.model"));
const user_model_1 = __importDefault(require("../users/user.model"));
const transaction_model_1 = __importDefault(require("./transaction.model"));
const payment_order_model_1 = __importDefault(require("./payment-order.model"));
const origins_1 = require("../../core/config/origins");
const exceptions_1 = require("../../core/exceptions");
class VnPayController {
    constructor() {
        this.vnPayService = new vnpay_service_1.default();
        this.createQrVnPay = async (req, res, next) => {
            try {
                const quizId = req.body.quizId;
                if (typeof quizId !== 'string' || !mongoose_1.default.isValidObjectId(quizId))
                    throw new exceptions_1.httpException(400, 'Quiz ID không hợp lệ');
                const quiz = await quiz_model_1.default.findById(quizId);
                if (!quiz)
                    throw new exceptions_1.httpException(404, 'Không tìm thấy bài thi');
                if (quiz.walletOnly)
                    throw new exceptions_1.httpException(403, 'Đề minh họa này chỉ mua bằng ví mô phỏng.');
                if (quiz.vip !== '1')
                    throw new exceptions_1.httpException(400, 'Bài thi này không cần thanh toán');
                if (quiz.userPay?.includes(req.user.id))
                    throw new exceptions_1.httpException(409, 'Bạn đã mua bài thi này');
                const amount = quiz.price ?? 50000;
                if (!Number.isSafeInteger(amount) || amount < 1000 || amount > 100000000)
                    throw new exceptions_1.httpException(400, 'Giá bài thi không hợp lệ');
                const txnRef = (0, crypto_1.randomUUID)().replace(/-/g, '');
                const expiresAt = new Date(Date.now() + 15 * 60000);
                // Identity and price come exclusively from authenticated state and the database.
                const paymentUrl = await this.vnPayService.createPaymentUrl({ amount, txnRef, expiresAt,
                    ipAddr: req.ip || '127.0.0.1', orderInfo: `Thanh toan de thi ${txnRef}` });
                await payment_order_model_1.default.create({ txnRef, userId: req.user.id, quizId, amount, expiresAt, status: 'pending' });
                res.status(201).json({ success: true, paymentUrl });
            }
            catch (error) {
                next(error);
            }
        };
        this.handlePaymentCallback = async (req, res) => {
            try {
                const result = await this.settle(req.query);
                const route = result.part === 0 ? 'test-full' : `test-part${result.part}`;
                return res.redirect(`${(0, origins_1.frontendUrl)()}/${route}/${result.quizId}`);
            }
            catch {
                return res.redirect(`${(0, origins_1.frontendUrl)()}/payment-failed`);
            }
        };
        this.verifyPayment = async (req, res, next) => {
            try {
                if (typeof req.query.vnp_TxnRef !== 'string')
                    throw new exceptions_1.httpException(400, 'Mã giao dịch không hợp lệ');
                const order = await payment_order_model_1.default.findOne({ txnRef: req.query.vnp_TxnRef });
                if (!order || order.userId !== req.user.id)
                    throw new exceptions_1.httpException(403, 'Đơn thanh toán không thuộc tài khoản này');
                const data = await this.settle(req.query);
                res.json({ success: true, data });
            }
            catch (error) {
                next(error);
            }
        };
        this.handleIpn = async (req, res) => {
            try {
                await this.settle(req.query);
                res.json(vnpay_1.IpnSuccess);
            }
            catch (error) {
                res.json(error.ipn || vnpay_1.IpnUnknownError);
            }
        };
        this.checkPaymentStatus = async (req, res, next) => {
            try {
                if (!mongoose_1.default.isValidObjectId((0, route_param_1.routeParam)(req, 'quizId')))
                    throw new exceptions_1.httpException(400, 'Quiz ID không hợp lệ');
                const quiz = await quiz_model_1.default.findById((0, route_param_1.routeParam)(req, 'quizId'));
                if (!quiz)
                    throw new exceptions_1.httpException(404, 'Không tìm thấy bài thi');
                res.json({ success: true, data: { hasPaid: req.user.role === 'admin' || !!quiz.userPay?.includes(req.user.id), isVip: quiz.vip === '1' } });
            }
            catch (error) {
                next(error);
            }
        };
        // Lấy toàn bộ lịch sử giao dịch (cho Admin)
        this.getAllTransactions = async (req, res, next) => {
            try {
                const transactions = await transaction_model_1.default.find({}).sort({ createdAt: -1 });
                const userIds = [...new Set(transactions.map((t) => t.userId))];
                const quizIds = [...new Set(transactions.map((t) => t.quizId))];
                const [users, quizzes] = await Promise.all([
                    user_model_1.default.find({ $or: [{ userId: { $in: userIds } }, { _id: { $in: userIds.filter((id) => id.match(/^[0-9a-fA-F]{24}$/)) } }] }, { userId: 1, name: 1, email: 1 }),
                    quiz_model_1.default.find({ _id: { $in: quizIds } }, { title: 1, part: 1, price: 1 })
                ]);
                const userMap = {};
                users.forEach((u) => {
                    if (u.userId)
                        userMap[u.userId] = u;
                    if (u._id)
                        userMap[u._id.toString()] = u;
                });
                const quizMap = {};
                quizzes.forEach((q) => {
                    if (q._id)
                        quizMap[q._id.toString()] = q;
                });
                const result = transactions.map((t) => ({
                    id: t._id,
                    userId: t.userId,
                    userName: userMap[t.userId]?.name || userMap[t.userId]?.email || "Học viên",
                    userEmail: userMap[t.userId]?.email || "",
                    quizId: t.quizId,
                    quizTitle: quizMap[t.quizId]?.title || "Đề thi TOEIC",
                    part: quizMap[t.quizId]?.part,
                    amount: t.amount,
                    bankCode: t.bankCode,
                    txnRef: t.txnRef,
                    status: t.status,
                    createdAt: t.createdAt
                }));
                res.status(200).json({
                    success: true,
                    data: result
                });
            }
            catch (error) {
                console.error("Get transactions error:", error);
                next(error);
            }
        };
    }
    async settle(params) {
        const verified = this.vnPayService.verifyReturnUrl(params);
        if (!verified.isVerified)
            throw Object.assign(new exceptions_1.httpException(400, 'Chữ ký thanh toán không hợp lệ'), { ipn: vnpay_1.IpnFailChecksum });
        if (typeof params.vnp_TxnRef !== 'string' || !/^\d+$/.test(String(params.vnp_Amount)))
            throw new exceptions_1.httpException(400, 'Dữ liệu thanh toán không hợp lệ');
        const order = await payment_order_model_1.default.findOne({ txnRef: params.vnp_TxnRef });
        if (order?.mode === 'demo')
            throw new exceptions_1.httpException(400, 'Đơn mô phỏng không thể xác nhận qua VNPay');
        if (!order)
            throw Object.assign(new exceptions_1.httpException(404, 'Không tìm thấy đơn thanh toán'), { ipn: vnpay_1.IpnOrderNotFound });
        if (Number(params.vnp_Amount) !== order.amount * 100)
            throw Object.assign(new exceptions_1.httpException(400, 'Số tiền thanh toán không khớp'), { ipn: vnpay_1.IpnInvalidAmount });
        if (!verified.isSuccess || params.vnp_TransactionStatus !== '00') {
            await payment_order_model_1.default.updateOne({ txnRef: order.txnRef, status: 'pending' }, { $set: { status: 'failed' } });
            throw Object.assign(new exceptions_1.httpException(400, 'Thanh toán chưa thành công'), { ipn: vnpay_1.IpnSuccess });
        }
        const session = await mongoose_1.default.startSession();
        let part = 0;
        try {
            await session.withTransaction(async () => {
                const current = await payment_order_model_1.default.findOne({ txnRef: order.txnRef }).session(session);
                if (!current)
                    throw Object.assign(new exceptions_1.httpException(404, 'Không tìm thấy đơn thanh toán'), { ipn: vnpay_1.IpnOrderNotFound });
                const quiz = await quiz_model_1.default.findById(current.quizId).session(session);
                if (!quiz)
                    throw new exceptions_1.httpException(404, 'Bài thi không còn tồn tại');
                part = quiz.part || 0;
                if (current.status === 'success')
                    return;
                if (current.status !== 'pending')
                    throw new exceptions_1.httpException(409, 'Đơn thanh toán đã được xử lý');
                await payment_order_model_1.default.updateOne({ _id: current._id, status: 'pending' }, { $set: { status: 'success' } }, { session });
                await transaction_model_1.default.updateOne({ txnRef: current.txnRef }, { $setOnInsert: {
                        userId: current.userId, quizId: current.quizId, amount: current.amount,
                        bankCode: String(params.vnp_BankCode || 'VNPAY'), txnRef: current.txnRef,
                        orderInfo: String(params.vnp_OrderInfo || ''), status: 'success',
                    } }, { upsert: true, session });
                await quiz_model_1.default.updateOne({ _id: current.quizId }, { $addToSet: { userPay: current.userId } }, { session });
            });
        }
        finally {
            await session.endSession();
        }
        return { quizId: order.quizId, userId: order.userId, part };
    }
}
exports.default = VnPayController;
