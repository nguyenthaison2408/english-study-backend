import { dateFormat, HashAlgorithm, ProductCode, VNPay, VnpLocale } from 'vnpay';
import { IVnPay } from './vnpay.interface';
import { httpException } from '../../core/exceptions';
export default class VnPayService {
  private client() {
    const tmnCode = process.env.VNPAY_TMN_CODE;
    const secureSecret = process.env.VNPAY_HASH_SECRET;
    if (!tmnCode || !secureSecret) throw new httpException(503, 'Cổng thanh toán chưa được cấu hình');
    return new VNPay({tmnCode, secureSecret,
      vnpayHost: process.env.VNPAY_HOST || 'https://sandbox.vnpayment.vn',
      testMode: process.env.VNPAY_TEST_MODE !== 'false', hashAlgorithm: HashAlgorithm.SHA512});
  }
  public async createPaymentUrl(payload: IVnPay): Promise<string> {
    return this.client().buildPaymentUrl({
      vnp_Amount: payload.amount, vnp_IpAddr: payload.ipAddr, vnp_TxnRef: payload.txnRef,
      vnp_OrderInfo: payload.orderInfo, vnp_OrderType: ProductCode.Other,
      vnp_ReturnUrl: process.env.VNPAY_RETURN_URL || 'http://localhost:5000/api/vnpay/callback',
      vnp_Locale: VnpLocale.VN, vnp_CreateDate: dateFormat(new Date()),
      vnp_ExpireDate: dateFormat(payload.expiresAt),
    });
  }
  public verifyReturnUrl(params: any) { return this.client().verifyReturnUrl(params); }
}
