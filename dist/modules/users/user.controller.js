"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const route_param_1 = require("../../core/utils/route-param");
const user_service_1 = __importDefault(require("./user.service"));
class UsersController {
    constructor() {
        this.userService = new user_service_1.default();
        this.getFriendStatus = async (req, res, next) => {
            try {
                res.json(await this.userService.getFriendStatus(req.user.id, (0, route_param_1.routeParam)(req, 'userId')));
            }
            catch (error) {
                next(error);
            }
        };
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
        this.registerAdmin = async (req, res, next) => {
            try {
                const model = req.body;
                const tokenData = await this.userService.createAdmin(model);
                res.status(201).json(tokenData);
            }
            catch (error) {
                next(error);
            }
        };
        this.login = async (req, res, next) => {
            try {
                const model = req.body;
                const result = await this.userService.login(model);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        this.getUserById = async (req, res, next) => {
            try {
                const userId = (0, route_param_1.routeParam)(req, 'id');
                const user = await this.userService.getUserById(userId);
                res.status(200).json(user);
            }
            catch (error) {
                next(error);
            }
        };
        this.updateUser = async (req, res, next) => {
            try {
                const userId = (0, route_param_1.routeParam)(req, 'id');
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
                const keyword = req.query.keyword || '';
                const page = Number(req.query.page) || 1;
                const pagination = await this.userService.getAllUserPaging(keyword, page);
                res.status(200).json(pagination);
            }
            catch (error) {
                next(error);
            }
        };
        this.deleteUser = async (req, res, next) => {
            try {
                const result = await this.userService.deleteUser((0, route_param_1.routeParam)(req, 'id'));
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        this.addXP = async (req, res, next) => {
            try {
                const userId = (0, route_param_1.routeParam)(req, 'id');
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
                const userId = (0, route_param_1.routeParam)(req, 'id');
                const progress = await this.userService.getUserProgress(userId);
                res.status(200).json(progress);
            }
            catch (error) {
                next(error);
            }
        };
        this.sendFriendRequest = async (req, res, next) => {
            try {
                const senderId = req.user.id;
                const dto = req.body;
                const request = await this.userService.sendFriendRequest(senderId, dto.receiverId);
                res.status(201).json(request);
            }
            catch (error) {
                next(error);
            }
        };
        this.acceptFriendRequest = async (req, res, next) => {
            try {
                const userId = req.user.id;
                const requestId = (0, route_param_1.routeParam)(req, 'requestId');
                const user = await this.userService.acceptFriendRequest(requestId, userId);
                res.status(200).json(user);
            }
            catch (error) {
                next(error);
            }
        };
        this.rejectFriendRequest = async (req, res, next) => {
            try {
                const userId = req.user.id;
                const requestId = (0, route_param_1.routeParam)(req, 'requestId');
                await this.userService.rejectFriendRequest(requestId, userId);
                res.status(200).json({ message: "Đã từ chối yêu cầu kết bạn" });
            }
            catch (error) {
                next(error);
            }
        };
        this.cancelFriendRequest = async (req, res, next) => {
            try {
                const userId = req.user.id;
                const requestId = (0, route_param_1.routeParam)(req, 'requestId');
                await this.userService.cancelFriendRequest(requestId, userId);
                res.status(200).json({ message: "Đã hủy yêu cầu kết bạn" });
            }
            catch (error) {
                next(error);
            }
        };
        this.removeFriend = async (req, res, next) => {
            try {
                const userId = req.user.id;
                const friendId = (0, route_param_1.routeParam)(req, 'friendId');
                const user = await this.userService.removeFriend(userId, friendId);
                res.status(200).json(user);
            }
            catch (error) {
                next(error);
            }
        };
        this.getPendingRequests = async (req, res, next) => {
            try {
                const userId = req.user.id;
                const requests = await this.userService.getPendingRequests(userId);
                res.status(200).json(requests);
            }
            catch (error) {
                next(error);
            }
        };
        this.getFriends = async (req, res, next) => {
            try {
                const userId = req.user.id;
                const friends = await this.userService.getFriends(userId);
                res.status(200).json(friends);
            }
            catch (error) {
                next(error);
            }
        };
    }
}
exports.default = UsersController;
