"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const class_validator_1 = require("class-validator");
const mongoose_1 = __importDefault(require("mongoose"));
const middleware_1 = require("../../core/middleware");
const rate_limit_middleware_1 = __importDefault(require("../../core/middleware/rate-limit.middleware"));
const route_param_1 = require("../../core/utils/route-param");
const exceptions_1 = require("../../core/exceptions");
const contact_model_1 = __importDefault(require("./contact.model"));
class ContactRoute {
    constructor() {
        this.router = (0, express_1.Router)();
        this.path = '/api/contact';
        this.create = async (req, res, next) => {
            try {
                const { name, email, message } = req.body || {};
                if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 || typeof email !== 'string' || email.length > 200 || !(0, class_validator_1.isEmail)(email.trim()) ||
                    typeof message !== 'string' || message.trim().length < 10 || message.trim().length > 3000)
                    throw new exceptions_1.httpException(400, 'Vui lòng nhập tên, email hợp lệ và nội dung từ 10 đến 3000 ký tự.');
                const saved = await contact_model_1.default.create({ name: name.trim(), email: email.trim(), message: message.trim() });
                res.status(201).json({ id: saved._id, message: 'Đã gửi phản hồi. Quản trị viên có thể xem và xử lý trong hệ thống.' });
            }
            catch (error) {
                next(error);
            }
        };
        this.list = async (req, res, next) => {
            try {
                const page = Number(req.query.page || 1);
                if (!Number.isSafeInteger(page) || page < 1)
                    throw new exceptions_1.httpException(400, 'Trang không hợp lệ');
                const status = req.query.status;
                if (status !== undefined && (typeof status !== 'string' || !['new', 'read', 'resolved'].includes(status)))
                    throw new exceptions_1.httpException(400, 'Trạng thái không hợp lệ');
                const filter = status ? { status: status } : {};
                const [items, total] = await Promise.all([contact_model_1.default.find(filter).sort({ createdAt: -1 }).skip((page - 1) * 20).limit(20).lean(), contact_model_1.default.countDocuments(filter)]);
                res.json({ items, total, page, pageSize: 20 });
            }
            catch (error) {
                next(error);
            }
        };
        this.update = async (req, res, next) => {
            try {
                const id = (0, route_param_1.routeParam)(req, 'id'), status = req.body?.status;
                if (!mongoose_1.default.isValidObjectId(id) || !['new', 'read', 'resolved'].includes(status))
                    throw new exceptions_1.httpException(400, 'Dữ liệu cập nhật không hợp lệ');
                const saved = await contact_model_1.default.findByIdAndUpdate(id, { $set: { status } }, { new: true, runValidators: true });
                if (!saved)
                    throw new exceptions_1.httpException(404, 'Không tìm thấy phản hồi');
                res.json(saved);
            }
            catch (error) {
                next(error);
            }
        };
        this.router.post(this.path, (0, rate_limit_middleware_1.default)(5, 15 * 60000), this.create);
        this.router.get(this.path, middleware_1.authMiddleware, middleware_1.adminMiddleware, this.list);
        this.router.patch(`${this.path}/:id`, middleware_1.authMiddleware, middleware_1.adminMiddleware, this.update);
    }
}
exports.default = ContactRoute;
