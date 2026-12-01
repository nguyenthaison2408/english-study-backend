import { Router } from "express";
import { Route } from "../../core/interface";
import { adminMiddleware, authMiddleware } from '../../core/middleware';
import DashboardController from "./dashboard.controller";

export default class DashboardRoute implements Route {
  public path = "/api/dashboard";
  public router = Router();
  public dashboardController = new DashboardController();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    // GET /api/dashboard/stats
    this.router.get(`${this.path}/stats`, authMiddleware, adminMiddleware, this.dashboardController.getStats);
  }
}

