import { Schema, model } from 'mongoose';
const schema = new Schema({
  mode: {type: String, enum: ['vnpay', 'demo'], default: 'vnpay'},
  txnRef: {type: String, required: true, unique: true},
  userId: {type: String, required: true},
  quizId: {type: String, required: true},
  amount: {type: Number, required: true},
  status: {type: String, enum: ['pending', 'success', 'failed'], default: 'pending'},
  expiresAt: {type: Date, required: true},
}, {timestamps: true, collection: 'payment_orders'});
export default model('PaymentOrder', schema);
