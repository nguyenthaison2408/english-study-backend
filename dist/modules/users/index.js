"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendRequestSchema = exports.UserSchema = exports.UserRoute = exports.UserService = void 0;
const user_service_1 = __importDefault(require("./user.service"));
exports.UserService = user_service_1.default;
const user_route_1 = __importDefault(require("./user.route"));
exports.UserRoute = user_route_1.default;
const user_model_1 = __importDefault(require("./user.model"));
exports.UserSchema = user_model_1.default;
const friendRequest_model_1 = __importDefault(require("./friendRequest.model"));
exports.FriendRequestSchema = friendRequest_model_1.default;
