import mongoose, { Schema, Document } from "mongoose";

export interface ITransaction extends Document {
  userId: string;
  quizId: string;
  amount: number;
  bankCode?: string;
  txnRef: string;
  orderInfo?: string;
  status: string;
  createdAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    userId: { type: String, required: true },
    quizId: { type: String, required: true },
    amount: { type: Number, required: true },
    bankCode: { type: String },
    txnRef: { type: String, required: true, index: true },
    orderInfo: { type: String },
    status: { type: String, enum: ["success", "failed"], default: "success" },
    createdAt: { type: Date, default: Date.now }
  },
  {
    collection: "transactions",
    timestamps: true
  }
);

export default mongoose.model<ITransaction>("Transaction", TransactionSchema);

