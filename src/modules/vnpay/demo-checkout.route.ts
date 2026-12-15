import { Router } from 'express';
import mongoose from 'mongoose';
import { randomUUID } from 'crypto';
import { authMiddleware } from '../../core/middleware';
import { httpException } from '../../core/exceptions';
import Quiz from '../quiz/quiz.model';
import PaymentOrder from './payment-order.model';

// Explicitly marked demo quizzes only. Never used to settle a VNPay order.
const router = Router();
router.post('/api/vnpay/demo', authMiddleware, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.body.quizId)) throw new httpException(400, 'Đề thi không hợp lệ.');
    const quiz = await Quiz.findById(req.body.quizId);
    if (!quiz || !quiz.demoPayment || quiz.walletOnly || quiz.vip !== '1') throw new httpException(403, 'Chỉ mô phỏng với đề minh họa được chỉ định.');
    const order = await PaymentOrder.create({ txnRef: 'DEMO' + randomUUID().replace(/-/g, ''), userId: req.user.id, quizId: String(quiz._id), amount: quiz.price || 50000, mode: 'demo', expiresAt: new Date(Date.now() + 15 * 60000) });
    res.status(201).json({ id: order.txnRef, mode: 'demo', amount: order.amount, expiresAt: order.expiresAt, qrPayload: 'THS ENGLISH - DEMO ONLY - NO TRANSFER - ' + order.txnRef });
  } catch (error) { next(error); }
});
router.post('/api/vnpay/demo/:id/confirm', authMiddleware, async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    let quizId = '';
    await session.withTransaction(async () => {
      const order = await PaymentOrder.findOne({ txnRef: req.params.id, userId: req.user.id, mode: 'demo' }).session(session);
      if (!order) throw new httpException(404, 'Không tìm thấy đơn mô phỏng của bạn.');
      const quiz = await Quiz.findById(order.quizId).session(session);
      if (!quiz?.demoPayment || quiz.walletOnly || quiz.vip !== '1') throw new httpException(403, 'Đề này không hỗ trợ mô phỏng.');
      if (order.status !== 'success' && order.expiresAt.getTime() < Date.now()) throw new httpException(410, 'Mã QR đã hết hạn, hãy tạo lại.');
      quizId = String(quiz._id);
      if (order.status === 'success') return;
      if (order.status !== 'pending') throw new httpException(409, 'Đơn không còn hiệu lực.');
      await PaymentOrder.updateOne({ _id: order._id, mode: 'demo', status: 'pending' }, { $set: { status: 'success' } }, { session });
      await Quiz.updateOne({ _id: quiz._id, demoPayment: true }, { $addToSet: { userPay: req.user.id } }, { session });
    });
    res.json({ success: true, mode: 'demo', quizId, message: 'Đã mở khóa đề minh họa. Không có giao dịch tiền thật.' });
  } catch (error) { next(error); } finally { await session.endSession(); }
});
export default router;

