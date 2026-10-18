"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const dashboard_controller_1 = __importDefault(require("./dashboard.controller"));
class DashboardRoute {
    constructor() {
        this.path = "/api/dashboard";
        this.router = (0, express_1.Router)();
        this.dashboardController = new dashboard_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        // GET /api/dashboard/stats
        this.router.get(`${this.path}/stats`, this.dashboardController.getStats);
    }
}
exports.default = DashboardRoute;
