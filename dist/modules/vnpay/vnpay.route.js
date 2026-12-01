"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../core/middleware");
const middleware_2 = require("../../core/middleware");
const vnpay_controller_1 = __importDefault(require("./vnpay.controller"));
class VnPayRoute {
    constructor() {
        this.path = "/api/vnpay";
        this.router = (0, express_1.Router)();
        this.vnPayController = new vnpay_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        // Tạo payment URL 
        this.router.post(this.path, middleware_1.authMiddleware, this.vnPayController.createQrVnPay);
        this.router.get(`${this.path}/callback`, this.vnPayController.handlePaymentCallback);
        this.router.get(`${this.path}/verify`, middleware_1.authMiddleware, this.vnPayController.verifyPayment);
        this.router.get(`${this.path}/ipn`, this.vnPayController.handleIpn);
        // Kiểm tra trạng thái thanh toán
        this.router.get(`${this.path}/check/:quizId`, middleware_1.authMiddleware, this.vnPayController.checkPaymentStatus);
        // Lấy toàn bộ lịch sử giao dịch (Admin)
        this.router.get(`${this.path}/transactions`, middleware_1.authMiddleware, middleware_2.adminMiddleware, this.vnPayController.getAllTransactions);
    }
}
exports.default = VnPayRoute;
