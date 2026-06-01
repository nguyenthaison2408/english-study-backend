"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importDefault(require("mongoose"));
const hpp_1 = __importDefault(require("hpp"));
const morgan_1 = __importDefault(require("morgan"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const utils_1 = require("./core/utils");
const middleware_1 = require("./core/middleware");
class App {
    constructor(routes) {
        this.app = (0, express_1.default)(); //Tạo HTTP server
        this.port = process.env.PORT || 5000;
        this.production = process.env.NODE_ENV == "production" ? true : false;
        this.connectToDatabase(); // Gọi kết nối DB
        this.initializeMiddleware();
        this.initializeRoutes(routes);
        this.initializeErrorMiddleware();
    }
    //hàm run
    listen() {
        this.app.listen(this.port, () => {
            utils_1.Logger.info("Server đang chạy tại cổng " + this.port);
        });
    }
    //duyệt hết các route truy cập vào 
    initializeRoutes(routes) {
        routes.forEach((route) => {
            this.app.use('/', route.router);
        });
    }
    //bảo mật
    initializeMiddleware() {
        if (this.production) {
            this.app.use((0, hpp_1.default)()); //lọc giá trị trùng
            this.app.use((0, helmet_1.default)());
            this.app.use((0, morgan_1.default)('combined'));
            this.app.use((0, cors_1.default)({ origin: 'your.domain.com', credentials: true })); //chỉ cho phép domain chỉ định try cập  
        }
        else {
            this.app.use((0, morgan_1.default)('dev'));
            this.app.use((0, cors_1.default)({ origin: true, credentials: true }));
        }
        this.app.use(express_1.default.json());
        this.app.use(express_1.default.urlencoded({ extended: true }));
    }
    initializeErrorMiddleware() {
        this.app.use(middleware_1.errorMiddleware);
    }
    // kết nối database
    async connectToDatabase() {
        const connectString = process.env.MONGODB_URI;
        if (!connectString) {
            utils_1.Logger.error("connectString invalid");
            return;
        }
        await mongoose_1.default.connect(connectString).catch((reason) => {
            utils_1.Logger.error(reason);
        });
        utils_1.Logger.info("Kết nối MongoDB Atlas thành công!");
    }
}
exports.default = App;
