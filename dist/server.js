"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
require("dotenv/config");
const app_1 = __importDefault(require("./app"));
const index_1 = require("./modules/index");
const utils_1 = require("./core/utils");
const user_route_1 = __importDefault(require("./modules/users/user.route"));
const auth_route_1 = __importDefault(require("./modules/auth/auth.route"));
const post_route_1 = __importDefault(require("./modules/posts/post.route"));
const chat_route_1 = __importDefault(require("./modules/chats/chat.route"));
const vocal_route_1 = __importDefault(require("./modules/vocal/vocal.route"));
const quiz_route_1 = __importDefault(require("./modules/quiz/quiz.route"));
const gemini_route_1 = __importDefault(require("./modules/gemini/gemini.route"));
require("dotenv");
const vnpay_1 = require("./modules/vnpay");
const dashboard_1 = require("./modules/dashboard");
const contact_route_1 = __importDefault(require("./modules/contact/contact.route"));
(0, utils_1.validateEnv)();
const routes = [
    new index_1.IndexRoute(),
    new user_route_1.default(),
    new auth_route_1.default(),
    new post_route_1.default(),
    new chat_route_1.default(),
    new vocal_route_1.default(),
    new quiz_route_1.default(),
    new vnpay_1.VnPayRoute(),
    new gemini_route_1.default(),
    new dashboard_1.DashboardRoute(),
    new contact_route_1.default(),
];
const app = new app_1.default(routes);
app.listen().catch(error => { console.error('Không thể khởi động server:', error.message); process.exitCode = 1; });
