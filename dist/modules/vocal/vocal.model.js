"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const PhoneticSchema = new mongoose_1.default.Schema({
    us: { type: String, required: true },
    uk: { type: String, required: true },
    audio_us: { type: String, required: true },
    audio_uk: { type: String, required: true }
});
const ExampleSchema = new mongoose_1.default.Schema({
    en: { type: String, required: true },
    vi: { type: String, required: true }
});
const MeaningsSchema = new mongoose_1.default.Schema({
    partOfSpeech: { type: String, required: true },
    meaning_vi: { type: String, required: true },
    definition_en: { type: String, required: true },
    examples: [ExampleSchema],
    synonyms: [{ type: String }]
});
const VocalSchema = new mongoose_1.default.Schema({
    word: { type: String, required: true, unique: true, index: true },
    phonetic: [PhoneticSchema],
    image: { type: String, required: true },
    meanings: [MeaningsSchema],
    voice: { type: String, required: true },
    level: {
        type: String,
        required: true,
        enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'IELTS', 'TOEIC', 'TOEFL', 'General'],
        default: 'General'
    },
    createdAt: { type: Date, default: Date.now },
    user_learned: [{ type: String }]
}, {
    collection: "vocabularies", // Tên collection trong MongoDB
});
exports.default = mongoose_1.default.model("Vocal", VocalSchema);
