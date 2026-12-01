"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vnpay_1 = require("vnpay");
const exceptions_1 = require("../../core/exceptions");
class VnPayService {
    client() {
        const tmnCode = process.env.VNPAY_TMN_CODE;
        const secureSecret = process.env.VNPAY_HASH_SECRET;
        if (!tmnCode || !secureSecret)
            throw new exceptions_1.httpException(503, 'Cổng thanh toán chưa được cấu hình');
        return new vnpay_1.VNPay({ tmnCode, secureSecret,
            vnpayHost: process.env.VNPAY_HOST || 'https://sandbox.vnpayment.vn',
            testMode: process.env.VNPAY_TEST_MODE !== 'false', hashAlgorithm: vnpay_1.HashAlgorithm.SHA512 });
    }
    async createPaymentUrl(payload) {
        return this.client().buildPaymentUrl({
            vnp_Amount: payload.amount, vnp_IpAddr: payload.ipAddr, vnp_TxnRef: payload.txnRef,
            vnp_OrderInfo: payload.orderInfo, vnp_OrderType: vnpay_1.ProductCode.Other,
            vnp_ReturnUrl: process.env.VNPAY_RETURN_URL || 'http://localhost:5000/api/vnpay/callback',
            vnp_Locale: vnpay_1.VnpLocale.VN, vnp_CreateDate: (0, vnpay_1.dateFormat)(new Date()),
            vnp_ExpireDate: (0, vnpay_1.dateFormat)(payload.expiresAt),
        });
    }
    verifyReturnUrl(params) { return this.client().verifyReturnUrl(params); }
}
exports.default = VnPayService;
