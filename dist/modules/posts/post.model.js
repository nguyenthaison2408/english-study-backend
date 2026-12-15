"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const attachment_model_1 = require("../attachments/attachment.model");
const mongoose_1 = __importDefault(require("mongoose"));
const PostSchema = new mongoose_1.default.Schema({
    user: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User" },
    attachments: { type: [new mongoose_1.default.Schema(attachment_model_1.attachmentFields, { _id: false })], default: [] },
    content: { type: String, required: true },
    avatar: { type: String },
    name: { type: String },
    title: { type: String },
    image: { type: String },
    like: [{
            user: {
                type: mongoose_1.default.Schema.Types.ObjectId
            }
        }],
    comments: [{
            user: {
                type: mongoose_1.default.Schema.Types.ObjectId
            },
            content: {
                type: String,
                required: true
            },
            name: {
                type: String
            },
            avatar: {
                type: String
            },
            createdAt: {
                type: Date,
                default: Date.now
            }
        }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});
exports.default = mongoose_1.default.model('post', PostSchema);
