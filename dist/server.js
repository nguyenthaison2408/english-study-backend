"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata"); // chạy đầu tiên để nhìn các decorators @IsEmail, @MinLength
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
(0, utils_1.validateEnv)(); //validate trước khi tạo nếu nó empty thì báo luôn cho lóng 
const routes = [
    new index_1.IndexRoute(),
    new user_route_1.default(),
    new auth_route_1.default(),
    new post_route_1.default(),
    new chat_route_1.default(),
    new vocal_route_1.default(),
    new quiz_route_1.default(),
];
// routes.forEach(route => {
//     console.log(`🔗 Registering route: ${route.path}`);
//     // Log tất cả các route con
//     route.router.stack.forEach((middleware: any) => {
//         if (middleware.route) {
//             const methods = Object.keys(middleware.route.methods).join(', ').toUpperCase();
//             console.log(`   ${methods}${middleware.route.path}`);
//         }
//     });
// });
const app = new app_1.default(routes);
app.listen();
