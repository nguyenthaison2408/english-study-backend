import { Request, Response, NextFunction } from 'express';
export default function ownerMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role === 'admin' || req.params.id === req.user?._id) return next();
  return res.status(403).json({ message: 'Bạn không có quyền thay đổi tài khoản này' });
}
