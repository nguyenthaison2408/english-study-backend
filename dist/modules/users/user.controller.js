"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_service_1 = __importDefault(require("./user.service"));
class UsersController {
    constructor() {
        this.userService = new user_service_1.default();
        this.register = async (req, res, next) => {
            try {
                const model = req.body;
                const tokenData = await this.userService.createUser(model);
                res.status(201).json(tokenData);
            }
            catch (error) {
                next(error);
            }
        };
        this.getUserById = async (req, res, next) => {
            try {
                const userId = req.params.id;
                const user = await this.userService.getUserById(userId);
                res.status(200).json(user);
            }
            catch (error) {
                next(error);
            }
        };
        this.updateUser = async (req, res, next) => {
            try {
                const userId = req.params.id;
                const model = req.body;
                const user = await this.userService.updateUser(userId, model);
                res.status(200).json(user);
            }
            catch (error) {
                next(error);
            }
        };
        this.getAllUser = async (req, res, next) => {
            try {
                const users = await this.userService.getAllUser();
                res.status(200).json(users);
            }
            catch (error) {
                next(error);
            }
        };
        this.getAllUserPaging = async (req, res, next) => {
            try {
                // const keyword: string = req.params.keyword;
                const keyword = req.query.keyword || '';
                // const page: number = Number(req.params.page);
                const page = Number(req.query.page);
                //  console.log("keyword:", keyword, " | page:", page);
                const pagination = await this.userService.getAllUserPaging(keyword, page);
                res.status(200).json(pagination);
            }
            catch (error) {
                next(error);
            }
        };
        this.deleteUser = async (req, res, next) => {
            try {
                // const keyword: string = req.params.keyword      
                const resultr = await this.userService.deleteUser(req.params.id);
                res.status(200).json(resultr);
            }
            catch (error) {
                next(error);
            }
        };
        this.addXP = async (req, res, next) => {
            try {
                const userId = req.params.id;
                const xp = Number(req.body.xp);
                const user = await this.userService.addXP(userId, xp);
                res.status(200).json(user);
            }
            catch (error) {
                next(error);
            }
        };
        this.getUserProgress = async (req, res, next) => {
            try {
                const userId = req.params.id;
                const progress = await this.userService.getUserProgress(userId);
                res.status(200).json(progress);
            }
            catch (error) {
                next(error);
            }
        };
    }
}
exports.default = UsersController;
