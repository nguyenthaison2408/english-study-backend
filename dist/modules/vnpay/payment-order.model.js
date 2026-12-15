"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const schema = new mongoose_1.Schema({
    mode: { type: String, enum: ['vnpay', 'demo'], default: 'vnpay' },
    txnRef: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    quizId: { type: String, required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
    expiresAt: { type: Date, required: true },
}, { timestamps: true, collection: 'payment_orders' });
exports.default = (0, mongoose_1.model)('PaymentOrder', schema);
