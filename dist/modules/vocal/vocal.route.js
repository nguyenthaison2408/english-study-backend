"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const vocal_controller_1 = __importDefault(require("./vocal.controller"));
const middleware_1 = require("../../core/middleware");
const auth_middleware_1 = require("../../core/middleware/auth.middleware");
const create_vocal_dtos_1 = __importDefault(require("./dtos/create_vocal.dtos"));
class VocalRoute {
    constructor() {
        this.path = '/api/vocals';
        this.router = (0, express_1.Router)();
        this.vocalController = new vocal_controller_1.default();
        this.router.post(this.path, middleware_1.authMiddleware, middleware_1.adminMiddleware, (0, middleware_1.validationMiddleware)(create_vocal_dtos_1.default), this.vocalController.createVocal);
        this.router.put(this.path + '/:id', middleware_1.authMiddleware, middleware_1.adminMiddleware, (0, middleware_1.validationMiddleware)(create_vocal_dtos_1.default, true), this.vocalController.updateVoval);
        this.router.delete(this.path + '/:id', middleware_1.authMiddleware, middleware_1.adminMiddleware, this.vocalController.deleteVoc);
        this.router.get(this.path, auth_middleware_1.optionalAuth, this.vocalController.getAllVoc);
        this.router.get(this.path + '/:id', auth_middleware_1.optionalAuth, this.vocalController.getVocById);
        this.router.post(this.path + '/:id/learn', middleware_1.authMiddleware, this.vocalController.learn);
        this.router.delete(this.path + '/:id/learn', middleware_1.authMiddleware, this.vocalController.resetLearned);
    }
}
exports.default = VocalRoute;
