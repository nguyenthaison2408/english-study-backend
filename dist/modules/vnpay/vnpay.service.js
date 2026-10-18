"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vnpay_1 = require("vnpay");
class VnPayService {
    constructor() {
        this.vnPay = new vnpay_1.VNPay({
            tmnCode: 'MT8YND35',
            secureSecret: 'UXM1TEUIN5YFM8FSBBYMQT0FV7LLQ5FX',
            vnpayHost: 'https://sandbox.vnpayment.vn',
            testMode: true,
            hashAlgorithm: vnpay_1.HashAlgorithm.SHA512,
        });
    }
    async createPaymentUrl(payload) {
        const tomorrow = new Date();
        tomorrow.setMinutes(tomorrow.getMinutes() + 15);
        const url = await this.vnPay.buildPaymentUrl({
            vnp_Amount: 50000,
            vnp_IpAddr: '127.0.0.1',
            vnp_TxnRef: Date.now().toString(),
            vnp_OrderInfo: payload.orderInfo,
            vnp_OrderType: vnpay_1.ProductCode.Other,
            vnp_ReturnUrl: 'http://localhost:5000/api/vnpay/callback',
            vnp_Locale: vnpay_1.VnpLocale.VN,
            vnp_CreateDate: (0, vnpay_1.dateFormat)(new Date()),
            vnp_ExpireDate: (0, vnpay_1.dateFormat)(tomorrow),
        });
        return url;
    }
    // Xác thực callback từ VNPay
    verifyReturnUrl(vnpayParams) {
        try {
            console.log('Verifying VNPay params:', vnpayParams);
            const verify = this.vnPay.verifyReturnUrl(vnpayParams);
            console.log('VNPay verify result:', verify);
            if (!verify.isVerified) {
                return {
                    isSuccess: false,
                    isVerified: false,
                    message: 'Xác thực chữ ký không thành công'
                };
            }
            if (!verify.isSuccess) {
                return {
                    isSuccess: false,
                    isVerified: true,
                    message: 'Giao dịch không thành công'
                };
            }
            return {
                isSuccess: true,
                isVerified: true,
                message: 'Thanh toán thành công'
            };
        }
        catch (error) {
            console.error('Verify error:', error);
            return {
                isSuccess: false,
                isVerified: false,
                message: 'Lỗi xác thực thanh toán'
            };
        }
    }
}
exports.default = VnPayService;
