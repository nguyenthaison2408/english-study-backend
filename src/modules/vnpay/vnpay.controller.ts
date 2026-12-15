import { routeParam } from '../../core/utils/route-param';
import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { randomUUID } from 'crypto';
import { IpnSuccess, IpnOrderNotFound, IpnInvalidAmount, IpnFailChecksum, IpnUnknownError } from 'vnpay';
import VnPayService from './vnpay.service';
import QuizModel from '../quiz/quiz.model';
import UserModel from '../users/user.model';
import TransactionModel from './transaction.model';
import PaymentOrder from './payment-order.model';
import { frontendUrl } from '../../core/config/origins';
import { httpException } from '../../core/exceptions';

export default class VnPayController {
  private vnPayService = new VnPayService();

  public createQrVnPay = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const quizId = req.body.quizId;
      if (typeof quizId !== 'string' || !mongoose.isValidObjectId(quizId)) throw new httpException(400, 'Quiz ID không hợp lệ');
      const quiz = await QuizModel.findById(quizId);
      if (!quiz) throw new httpException(404, 'Không tìm thấy bài thi');
      if (quiz.walletOnly) throw new httpException(403, 'Đề minh họa này chỉ mua bằng ví mô phỏng.');
      if (quiz.vip !== '1') throw new httpException(400, 'Bài thi này không cần thanh toán');
      if (quiz.userPay?.includes(req.user.id)) throw new httpException(409, 'Bạn đã mua bài thi này');
      const amount = quiz.price ?? 50000;
      if (!Number.isSafeInteger(amount) || amount < 1000 || amount > 100000000) throw new httpException(400, 'Giá bài thi không hợp lệ');
      const txnRef = randomUUID().replace(/-/g, '');
      const expiresAt = new Date(Date.now() + 15 * 60000);
      // Identity and price come exclusively from authenticated state and the database.
      const paymentUrl = await this.vnPayService.createPaymentUrl({amount, txnRef, expiresAt,
        ipAddr: req.ip || '127.0.0.1', orderInfo: `Thanh toan de thi ${txnRef}`});
      await PaymentOrder.create({txnRef, userId: req.user.id, quizId, amount, expiresAt, status: 'pending'});
      res.status(201).json({success: true, paymentUrl});
    } catch (error) { next(error); }
  };

  private async settle(params: any) {
    const verified = this.vnPayService.verifyReturnUrl(params);
    if (!verified.isVerified) throw Object.assign(new httpException(400, 'Chữ ký thanh toán không hợp lệ'), {ipn: IpnFailChecksum});
    if (typeof params.vnp_TxnRef !== 'string' || !/^\d+$/.test(String(params.vnp_Amount))) throw new httpException(400, 'Dữ liệu thanh toán không hợp lệ');
    const order = await PaymentOrder.findOne({txnRef: params.vnp_TxnRef});
    if (order?.mode === 'demo') throw new httpException(400, 'Đơn mô phỏng không thể xác nhận qua VNPay');
    if (!order) throw Object.assign(new httpException(404, 'Không tìm thấy đơn thanh toán'), {ipn: IpnOrderNotFound});
    if (Number(params.vnp_Amount) !== order.amount * 100) throw Object.assign(new httpException(400, 'Số tiền thanh toán không khớp'), {ipn: IpnInvalidAmount});
    if (!verified.isSuccess || params.vnp_TransactionStatus !== '00') {
      await PaymentOrder.updateOne({txnRef: order.txnRef, status: 'pending'}, {$set: {status: 'failed'}});
      throw Object.assign(new httpException(400, 'Thanh toán chưa thành công'), {ipn: IpnSuccess});
    }
    const session = await mongoose.startSession();
    let part = 0;
    try {
      await session.withTransaction(async () => {
        const current = await PaymentOrder.findOne({txnRef: order.txnRef}).session(session);
        if (!current) throw Object.assign(new httpException(404, 'Không tìm thấy đơn thanh toán'), {ipn: IpnOrderNotFound});
        const quiz = await QuizModel.findById(current.quizId).session(session);
        if (!quiz) throw new httpException(404, 'Bài thi không còn tồn tại');
        part = quiz.part || 0;
        if (current.status === 'success') return;
        if (current.status !== 'pending') throw new httpException(409, 'Đơn thanh toán đã được xử lý');
        await PaymentOrder.updateOne({_id: current._id, status: 'pending'}, {$set: {status: 'success'}}, {session});
        await TransactionModel.updateOne({txnRef: current.txnRef}, {$setOnInsert: {
          userId: current.userId, quizId: current.quizId, amount: current.amount,
          bankCode: String(params.vnp_BankCode || 'VNPAY'), txnRef: current.txnRef,
          orderInfo: String(params.vnp_OrderInfo || ''), status: 'success',
        }}, {upsert: true, session});
        await QuizModel.updateOne({_id: current.quizId}, {$addToSet: {userPay: current.userId}}, {session});
      });
    } finally { await session.endSession(); }
    return {quizId: order.quizId, userId: order.userId, part};
  }

  public handlePaymentCallback = async (req: Request, res: Response) => {
    try {
      const result = await this.settle(req.query);
      const route = result.part === 0 ? 'test-full' : `test-part${result.part}`;
      return res.redirect(`${frontendUrl()}/${route}/${result.quizId}`);
    } catch { return res.redirect(`${frontendUrl()}/payment-failed`); }
  };

  public verifyPayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (typeof req.query.vnp_TxnRef !== 'string') throw new httpException(400, 'Mã giao dịch không hợp lệ');
      const order = await PaymentOrder.findOne({txnRef: req.query.vnp_TxnRef});
      if (!order || order.userId !== req.user.id) throw new httpException(403, 'Đơn thanh toán không thuộc tài khoản này');
      const data = await this.settle(req.query);
      res.json({success: true, data});
    } catch (error) { next(error); }
  };

  public handleIpn = async (req: Request, res: Response) => {
    try {
      await this.settle(req.query);
      res.json(IpnSuccess);
    } catch (error: any) {
      res.json(error.ipn || IpnUnknownError);
    }
  };

  public checkPaymentStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.isValidObjectId(routeParam(req, 'quizId'))) throw new httpException(400, 'Quiz ID không hợp lệ');
      const quiz = await QuizModel.findById(routeParam(req, 'quizId'));
      if (!quiz) throw new httpException(404, 'Không tìm thấy bài thi');
      res.json({success: true, data: {hasPaid: req.user.role === 'admin' || !!quiz.userPay?.includes(req.user.id), isVip: quiz.vip === '1'}});
    } catch (error) { next(error); }
  };

  // Lấy toàn bộ lịch sử giao dịch (cho Admin)
  public getAllTransactions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const transactions = await TransactionModel.find({}).sort({ createdAt: -1 });
      const userIds = [...new Set(transactions.map((t) => t.userId))];
      const quizIds = [...new Set(transactions.map((t) => t.quizId))];

      const [users, quizzes] = await Promise.all([
        UserModel.find({ $or: [{ userId: { $in: userIds } }, { _id: { $in: userIds.filter((id) => id.match(/^[0-9a-fA-F]{24}$/)) } }] }, { userId: 1, name: 1, email: 1 }),
        QuizModel.find({ _id: { $in: quizIds } }, { title: 1, part: 1, price: 1 })
      ]);

      const userMap: { [key: string]: any } = {};
      users.forEach((u: any) => {
        if (u.userId) userMap[u.userId] = u;
        if (u._id) userMap[u._id.toString()] = u;
      });

      const quizMap: { [key: string]: any } = {};
      quizzes.forEach((q: any) => {
        if (q._id) quizMap[q._id.toString()] = q;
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
    } catch (error) {
      console.error("Get transactions error:", error);
      next(error);
    }
  };
}