"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ownerMiddleware;
function ownerMiddleware(req, res, next) {
    if (req.user?.role === 'admin' || req.params.id === req.user?._id)
        return next();
    return res.status(403).json({ message: 'Bạn không có quyền thay đổi tài khoản này' });
}
