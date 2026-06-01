"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSchema = exports.UserRoute = exports.UserService = void 0;
const vocal_service_1 = __importDefault(require("./vocal.service"));
exports.UserService = vocal_service_1.default;
const vocal_route_1 = __importDefault(require("./vocal.route"));
exports.UserRoute = vocal_route_1.default;
const vocal_model_1 = __importDefault(require("./vocal.model"));
exports.UserSchema = vocal_model_1.default;
