"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeminiController = void 0;
const gemini_service_1 = __importDefault(require("./gemini.service"));
class GeminiController {
    constructor() {
        this.ai = new gemini_service_1.default();
        this.explainQuestion = async (req, res, next) => {
            try {
                res.json({ status: 'success', ...await this.ai.explain(req.body) });
            }
            catch (error) {
                next(error);
            }
        };
        this.support = async (req, res, next) => { try {
            res.json({ status: 'success', ...await this.ai.support(req.body) });
        }
        catch (error) {
            next(error);
        } };
        this.chat = async (req, res, next) => {
            try {
                res.json({ status: 'success', ...await this.ai.chat(req.body) });
            }
            catch (error) {
                next(error);
            }
        };
    }
}
exports.GeminiController = GeminiController;
