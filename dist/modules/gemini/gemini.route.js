"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const gemini_controller_1 = require("./gemini.controller");
class GeminiRoute {
    constructor() {
        this.path = "/api/gemini";
        this.router = (0, express_1.Router)();
        this.geminiController = new gemini_controller_1.GeminiController();
        this.initializeRoutes();
    }
    initializeRoutes() {
        // POST http://localhost:PORT/api/gemini/explain
        this.router.post(`${this.path}/explain`, this.geminiController.explainQuestion);
    }
}
exports.default = GeminiRoute;
