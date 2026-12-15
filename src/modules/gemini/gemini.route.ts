import { Router } from "express";
import { Route } from "../../core/interface"; 
import authMiddleware from '../../core/middleware/auth.middleware';
import rateLimit from '../../core/middleware/rate-limit.middleware';
import { GeminiController } from "./gemini.controller";

export default class GeminiRoute implements Route {
    public path = "/api/gemini";
    public router = Router();
    public geminiController = new GeminiController();

    constructor() {
        this.initializeRoutes();
    }

    private initializeRoutes() {
        this.router.post(`${this.path}/support`, rateLimit(5), this.geminiController.support);
        // POST http://localhost:PORT/api/gemini/explain
        this.router.post(`${this.path}/explain`, authMiddleware, rateLimit(5), this.geminiController.explainQuestion);
        this.router.post(`${this.path}/chat`, authMiddleware, rateLimit(10), this.geminiController.chat);
    }
}
