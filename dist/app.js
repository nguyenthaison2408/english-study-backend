"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const origins_1 = require("./core/config/origins");
const mongoose_1 = __importDefault(require("mongoose"));
const hpp_1 = __importDefault(require("hpp"));
const morgan_1 = __importDefault(require("morgan"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const utils_1 = require("./core/utils");
const middleware_1 = require("./core/middleware");
const http_1 = require("http");
const socket_1 = __importDefault(require("./core/socket/socket"));
class App {
    constructor(routes) {
        this.app = (0, express_1.default)();
        this.port = process.env.PORT || 5000;
        this.production = process.env.NODE_ENV == "production" ? true : false;
        this.initializeMiddleware();
        this.initializeRoutes(routes);
        this.initializeErrorMiddleware();
    }
    async listen() {
        await this.connectToDatabase();
        this.server = (0, http_1.createServer)(this.app);
        // Khởi tạo Socket.IO
        socket_1.default.initialize(this.server);
        this.server.listen(this.port, () => {
            utils_1.Logger.info(` Server đang chạy tại http://localhost:${this.port}`);
            utils_1.Logger.info(` Socket.IO ready on http://localhost:${this.port}`);
        });
    }
    // Duyệt hết các route truy cập vào
    initializeRoutes(routes) {
        routes.forEach((route) => {
            this.app.use('/', route.router);
        });
    }
    // Bảo mật
    initializeMiddleware() {
        if (this.production) {
            this.app.use((0, hpp_1.default)());
            this.app.use((0, helmet_1.default)());
            this.app.use((0, morgan_1.default)('combined'));
            this.app.use((0, cors_1.default)({ origin: (0, origins_1.allowedOrigins)(), credentials: true }));
        }
        else {
            this.app.use((0, morgan_1.default)('dev'));
            this.app.use((0, cors_1.default)({ origin: (0, origins_1.allowedOrigins)(), credentials: true }));
        }
        this.app.use(express_1.default.json());
        this.app.use(express_1.default.urlencoded({ extended: true }));
    }
    initializeErrorMiddleware() {
        this.app.use(middleware_1.errorMiddleware);
    }
    // Kết nối database
    async connectToDatabase() {
        const connectString = process.env.MONGODB_URI;
        if (!connectString) {
            throw new Error('MONGODB_URI is required');
        }
        await mongoose_1.default.connect(connectString);
        utils_1.Logger.info(" Kết nối MongoDB Atlas thành công!");
    }
}
exports.default = App;
