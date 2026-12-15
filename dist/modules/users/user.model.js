"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const UserSchema = new mongoose_1.default.Schema({
    userId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, index: true },
    name: { type: String },
    password: { type: String, required: true, select: false },
    avatar: { type: String },
    xpPoints: { type: Number, default: 0 },
    vocabularyRewards: { type: [String], select: false },
    quizRewards: { type: [String], select: false },
    level: { type: Number, default: 1, min: 1, max: 200 },
    createdAt: { type: Date, default: Date.now },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    friends: [{ type: String }],
    pendingRequests: [{ type: String }],
    sentRequests: [{ type: String }],
}, {
    collection: "users",
    toJSON: { transform: (_doc, ret) => { delete ret.password; delete ret.vocabularyRewards; delete ret.quizRewards; return ret; } },
});
exports.default = mongoose_1.default.model("User", UserSchema);
