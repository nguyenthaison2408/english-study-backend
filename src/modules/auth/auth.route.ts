import { Router } from "express";
import { Route } from "../../core/interface";


import rateLimit from '../../core/middleware/rate-limit.middleware';
import AuthController from "./auth.controller";
import authMiddleware from "../../core/middleware/auth.middleware";

export default class AuthRoute implements Route{
    public path ="/api/auth";
    public router = Router();

    public authController = new AuthController();

    constructor(){
        this.initializeRoutes();
    }

    private initializeRoutes() {
        // post data lên http://localhost:5000/api/auth
          this.router.post(this.path, rateLimit(15), this.authController.login);

          this.router.get(this.path, authMiddleware, this.authController.getCurrentLoginUser); 
    }
}