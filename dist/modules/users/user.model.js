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
    password: { type: String, required: true },
    avatar: { type: String },
    xpPoints: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    createdAt: { type: Date, default: Date.now },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    friends: [{ type: String }],
    pendingRequests: [{ type: String }],
    sentRequests: [{ type: String }],
}, {
    collection: "users",
});
exports.default = mongoose_1.default.model("User", UserSchema);
