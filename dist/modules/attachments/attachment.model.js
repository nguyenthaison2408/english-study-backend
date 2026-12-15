"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.attachmentFields = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
exports.attachmentFields = {
    id: { type: String, required: true }, name: { type: String, required: true },
    mime: { type: String, required: true }, size: { type: Number, required: true },
};
const schema = new mongoose_1.default.Schema({
    owner: { type: String, required: true, index: true },
    scope: { type: String, enum: ['post', 'chat'], required: true },
    recipient: { type: String },
    name: { type: String, required: true }, mime: { type: String, required: true },
    size: { type: Number, required: true }, data: { type: Buffer, required: true, select: false },
    expiresAt: { type: Date },
}, { timestamps: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
exports.default = mongoose_1.default.model('Attachment', schema);
