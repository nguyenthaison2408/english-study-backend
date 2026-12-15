"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const wallet_model_1 = require("./modules/wallet/wallet.model");
const wallet_route_1 = __importDefault(require("./modules/wallet/wallet.route"));
const seed_community_demo_1 = require("./core/utils/seed-community-demo");
const demo_checkout_route_1 = __importDefault(require("./modules/vnpay/demo-checkout.route"));
const attachment_route_1 = __importDefault(require("./modules/attachments/attachment.route"));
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
        this.app.get('/healthz', (_req, res) => {
            const connected = mongoose_1.default.connection.readyState === 1;
            res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'starting' });
        });
        this.app.use(demo_checkout_route_1.default);
        this.app.use(wallet_route_1.default);
        this.initializeRoutes(routes);
        this.initializeErrorMiddleware();
    }
    async listen() {
        await this.connectToDatabase();
        await Promise.all([wallet_model_1.WalletAccount.init(), wallet_model_1.WalletDeposit.init(), wallet_model_1.WalletEntry.init()]);
        try {
            await (0, seed_community_demo_1.seedCommunityDemo)();
        }
        catch {
            utils_1.Logger.error('Không thể chuẩn bị nội dung cộng đồng minh họa; dịch vụ vẫn tiếp tục khởi động.');
        }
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
        if (process.env.TRUST_PROXY === '1')
            this.app.set('trust proxy', 1);
        if (this.production) {
            this.app.use((0, hpp_1.default)());
            this.app.use((0, helmet_1.default)({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
            this.app.use((0, morgan_1.default)('combined'));
            this.app.use((0, cors_1.default)({ origin: (0, origins_1.allowedOrigins)(), credentials: true }));
        }
        else {
            this.app.use((0, morgan_1.default)('dev'));
            this.app.use((0, cors_1.default)({ origin: (0, origins_1.allowedOrigins)(), credentials: true }));
        }
        this.app.use('/api/attachments', attachment_route_1.default);
        this.app.use(express_1.default.json({ limit: '256kb' }));
        this.app.use(express_1.default.urlencoded({ extended: true, limit: '256kb' }));
        this.app.use('/demo-assets', express_1.default.static(require('path').join(__dirname, '../public/demo-assets'), { maxAge: '7d' }));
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
        utils_1.Logger.info(" Kết nối MongoDB thành công!");
    }
}
exports.default = App;
