import { Router, Request, Response, NextFunction } from 'express';
import { isEmail } from 'class-validator';
import mongoose from 'mongoose';
import { authMiddleware, adminMiddleware } from '../../core/middleware';
import rateLimit from '../../core/middleware/rate-limit.middleware';
import { routeParam } from '../../core/utils/route-param';
import { httpException } from '../../core/exceptions';
import Contact from './contact.model';

export default class ContactRoute {
  public router = Router();
  public path = '/api/contact';
  constructor() {
    this.router.post(this.path, rateLimit(5, 15 * 60000), this.create);
    this.router.get(this.path, authMiddleware, adminMiddleware, this.list);
    this.router.patch(`${this.path}/:id`, authMiddleware, adminMiddleware, this.update);
  }
  public create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {name, email, message} = req.body || {};
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 || typeof email !== 'string' || email.length > 200 || !isEmail(email.trim()) ||
          typeof message !== 'string' || message.trim().length < 10 || message.trim().length > 3000) throw new httpException(400, 'Vui lòng nhập tên, email hợp lệ và nội dung từ 10 đến 3000 ký tự.');
      const saved = await Contact.create({name: name.trim(), email: email.trim(), message: message.trim()});
      res.status(201).json({id: saved._id, message: 'Đã gửi phản hồi. Quản trị viên có thể xem và xử lý trong hệ thống.'});
    } catch (error) { next(error); }
  };
  public list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Number(req.query.page || 1);
      if (!Number.isSafeInteger(page) || page < 1) throw new httpException(400, 'Trang không hợp lệ');
      const status = req.query.status;
      if (status !== undefined && (typeof status !== 'string' || !['new', 'read', 'resolved'].includes(status))) throw new httpException(400, 'Trạng thái không hợp lệ');
      const filter: {status?: 'new' | 'read' | 'resolved'} = status ? {status: status as 'new' | 'read' | 'resolved'} : {};
      const [items, total] = await Promise.all([Contact.find(filter).sort({createdAt: -1}).skip((page - 1) * 20).limit(20).lean(), Contact.countDocuments(filter)]);
      res.json({items, total, page, pageSize: 20});
    } catch (error) { next(error); }
  };
  public update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = routeParam(req, 'id'), status = req.body?.status;
      if (!mongoose.isValidObjectId(id) || !['new', 'read', 'resolved'].includes(status)) throw new httpException(400, 'Dữ liệu cập nhật không hợp lệ');
      const saved = await Contact.findByIdAndUpdate(id, {$set: {status}}, {new: true, runValidators: true});
      if (!saved) throw new httpException(404, 'Không tìm thấy phản hồi');
      res.json(saved);
    } catch (error) { next(error); }
  };
}
