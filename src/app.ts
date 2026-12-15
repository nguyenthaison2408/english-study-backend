import {WalletAccount, WalletDeposit, WalletEntry} from "./modules/wallet/wallet.model";
import walletRouter from "./modules/wallet/wallet.route";
import { seedCommunityDemo } from './core/utils/seed-community-demo';
import demoCheckoutRouter from './modules/vnpay/demo-checkout.route';
import attachmentsRouter from './modules/attachments/attachment.route';
import express from 'express';
import { allowedOrigins } from './core/config/origins';
import mongoose from 'mongoose';
import { Route } from './core/interface';
import hpp from 'hpp';
import morgan from 'morgan';
import cors from 'cors';
import helmet from 'helmet';
import { Logger } from './core/utils';
import { errorMiddleware } from './core/middleware';
import { createServer } from 'http';
import SocketService from "./core/socket/socket";

class App {
  public app: express.Application;
  public port: string | number;
  public production: Boolean;
  private server: any; // HTTP server instance

  constructor(routes: Route[]) {
    this.app = express();
    this.port = process.env.PORT || 5000;
    this.production = process.env.NODE_ENV == "production" ? true : false;


    this.initializeMiddleware();
    this.app.get('/healthz', (_req, res) => {
      const connected = mongoose.connection.readyState === 1;
      res.status(connected ? 200 : 503).json({status: connected ? 'ok' : 'starting'});
    });
    this.app.use(demoCheckoutRouter);
    this.app.use(walletRouter);
    this.initializeRoutes(routes);
    this.initializeErrorMiddleware();
  }

  

 
  public async listen() {
    await this.connectToDatabase();
    await Promise.all([WalletAccount.init(),WalletDeposit.init(),WalletEntry.init()]);
    try { await seedCommunityDemo(); } catch { Logger.error('Không thể chuẩn bị nội dung cộng đồng minh họa; dịch vụ vẫn tiếp tục khởi động.'); }
    this.server = createServer(this.app);
    
    // Khởi tạo Socket.IO
    SocketService.initialize(this.server);

    this.server.listen(this.port, () => {
      Logger.info(` Server đang chạy tại http://localhost:${this.port}`);
      Logger.info(` Socket.IO ready on http://localhost:${this.port}`);
    });
  }

  // Duyệt hết các route truy cập vào
  private initializeRoutes(routes: Route[]) {
    routes.forEach((route) => {
      this.app.use('/', route.router);
    });
  }

  // Bảo mật
  private initializeMiddleware() {
    if (process.env.TRUST_PROXY === '1') this.app.set('trust proxy', 1);
    if (this.production) {
      this.app.use(hpp());
      this.app.use(helmet({crossOriginResourcePolicy: {policy: 'cross-origin'}}));
      this.app.use(morgan('combined'));
      this.app.use(cors({ origin: allowedOrigins(), credentials: true }));
    } else {
      this.app.use(morgan('dev'));
      this.app.use(cors({ origin: allowedOrigins(), credentials: true }));
    }

    this.app.use('/api/attachments', attachmentsRouter);
    this.app.use(express.json({limit: '256kb'}));
    this.app.use(express.urlencoded({ extended: true, limit: '256kb' }));
    this.app.use('/demo-assets', express.static(require('path').join(__dirname, '../public/demo-assets'), {maxAge: '7d'}));
  }

  private initializeErrorMiddleware() {
    this.app.use(errorMiddleware);
  }

  // Kết nối database
  private async connectToDatabase() {
    const connectString = process.env.MONGODB_URI;
    if (!connectString) {
      throw new Error('MONGODB_URI is required');
    }
    await mongoose.connect(connectString);
    Logger.info(" Kết nối MongoDB thành công!");
  }
  
}

export default App;

