"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const ChatSchema = new mongoose_1.default.Schema({
    user1: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        required: true,
    },
    user2: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        required: true,
    },
    start_date: {
        type: Date,
        default: Date.now
    },
    recent_date: {
        type: Date,
        default: Date.now
    },
    messages: [{
            from: {
                type: mongoose_1.default.Schema.Types.ObjectId,
                required: true,
            },
            to: {
                type: mongoose_1.default.Schema.Types.ObjectId,
                required: true,
            },
            read: {
                type: Boolean,
                default: false,
            },
            date: {
                type: Date,
                default: Date.now
            },
            show_on_from: {
                type: Boolean,
                default: false,
            },
            show_on_to: {
                type: Boolean,
                default: false,
            },
            text: {
                type: String,
                default: true,
            },
        }]
});
ChatSchema.index({ user1: 1, user2: 1 }, { unique: true });
exports.default = mongoose_1.default.model('chat', ChatSchema);
