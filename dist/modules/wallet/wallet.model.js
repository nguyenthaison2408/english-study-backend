"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WalletEntry = exports.WalletDeposit = exports.WalletAccount = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const account = new mongoose_1.default.Schema({ userId: { type: String, required: true, unique: true }, balance: { type: Number, required: true, default: 0, min: 0 }, mode: { type: String, enum: ['demo'], default: 'demo' } }, { timestamps: true, collection: 'wallet_accounts' });
const deposit = new mongoose_1.default.Schema({ userId: { type: String, required: true }, requestKey: { type: String, required: true }, amount: { type: Number, required: true }, status: { type: String, enum: ['pending', 'credited'], default: 'pending' }, expiresAt: { type: Date, required: true } }, { timestamps: true, collection: 'wallet_deposits' });
deposit.index({ userId: 1, requestKey: 1 }, { unique: true });
const entry = new mongoose_1.default.Schema({ userId: { type: String, required: true }, kind: { type: String, enum: ['deposit', 'purchase'], required: true }, reference: { type: String, required: true }, requestKey: { type: String, required: true }, amount: { type: Number, required: true }, balanceAfter: { type: Number, required: true }, quizId: String, title: String, mode: { type: String, enum: ['demo'], default: 'demo' } }, { timestamps: true, collection: 'wallet_entries' });
entry.index({ kind: 1, reference: 1 }, { unique: true });
entry.index({ userId: 1, requestKey: 1 }, { unique: true });
entry.index({ userId: 1, createdAt: -1 });
exports.WalletAccount = mongoose_1.default.model('WalletAccount', account);
exports.WalletDeposit = mongoose_1.default.model('WalletDeposit', deposit);
exports.WalletEntry = mongoose_1.default.model('WalletEntry', entry);
