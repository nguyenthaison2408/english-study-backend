import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../../modules/users/user.model';

const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.header('x-auth-token');
  if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập' });
  let id: string;
  try {
    const payload = jwt.verify(token, process.env.JWT_TOKEN_SECRET!, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || typeof payload.id !== 'string') throw new Error('Invalid token');
    id = payload.id;
  } catch {
    return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' });
  }
  try {
    const user = await User.findOne({ userId: id }).select('_id userId role');
    if (!user) return res.status(401).json({ message: 'Tài khoản không còn tồn tại' });
    req.user = { id: user.userId, _id: String(user._id), role: user.role };
    next();
  } catch (error) { next(error); }
};
export const optionalAuth = (req: Request, res: Response, next: NextFunction) =>
  req.header('x-auth-token') ? authMiddleware(req, res, next) : next();
export default authMiddleware;
