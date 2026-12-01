"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const route_param_1 = require("../../core/utils/route-param");
const vocal_service_1 = __importDefault(require("./vocal.service"));
class VocalController {
    constructor() {
        this.vocalService = new vocal_service_1.default();
        this.learn = async (req, res, next) => {
            try {
                res.json(await this.vocalService.learn((0, route_param_1.routeParam)(req, 'id'), req.user.id, req.body.answer));
            }
            catch (error) {
                next(error);
            }
        };
        this.resetLearned = async (req, res, next) => {
            try {
                res.json(await this.vocalService.resetLearned((0, route_param_1.routeParam)(req, 'id'), req.user.id));
            }
            catch (error) {
                next(error);
            }
        };
        this.createVocal = async (req, res, next) => {
            try {
                const model = req.body;
                const result = await this.vocalService.createVocal(model);
                res.status(201).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        this.getVocById = async (req, res, next) => {
            try {
                const vocId = (0, route_param_1.routeParam)(req, 'id');
                const voc = await this.vocalService.getVocById(vocId);
                res.status(200).json(this.present(voc, req.user?.id));
            }
            catch (error) {
                next(error);
            }
        };
        this.updateVoval = async (req, res, next) => {
            try {
                const vocalId = (0, route_param_1.routeParam)(req, 'id');
                const model = req.body;
                const result = await this.vocalService.updateVoc(vocalId, model);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        this.getAllVoc = async (req, res, next) => {
            try {
                const vocs = await this.vocalService.getAllVoc();
                res.status(200).json(vocs.map(voc => this.present(voc, req.user?.id)));
            }
            catch (error) {
                next(error);
            }
        };
        //      public getAllUserPaging = async (req: Request, res: Response, next: NextFunction) =>{
        //       try {
        //         // const keyword: string = routeParam(req, 'keyword');
        //           const keyword: string = (req.query.keyword as string) || '';
        //         // const page: number = Number(routeParam(req, 'page'));
        //           const page: number = Number(req.query.page);
        //         //  console.log("keyword:", keyword, " | page:", page);
        //         const pagination =  await this.userService.getAllUserPaging(keyword, page);
        //       res.status(200).json(pagination);
        //       } catch (error) {
        //           next(error);
        //       }
        //   }
        this.deleteVoc = async (req, res, next) => {
            try {
                // const keyword: string = routeParam(req, 'keyword')
                const resultr = await this.vocalService.deleteVoc((0, route_param_1.routeParam)(req, 'id'));
                res.status(200).json(resultr);
            }
            catch (error) {
                next(error);
            }
        };
        //  public addXP = async (req: Request, res: Response, next: NextFunction) =>{
        //       try {
        //           const userId: string = routeParam(req, 'id');
        //           const xp: number = Number(req.body.xp)
        //           const user = await this.userService.addXP(userId, xp);
        //       res.status(200).json(user);
        //       } catch (error) {
        //           next(error);
        //       }
        //   }
        //   public getUserProgress = async (req: Request, res: Response, next: NextFunction) => {
        //   try {
        //     const userId: string = routeParam(req, 'id');
        //     const progress = await this.userService.getUserProgress(userId);
        //     res.status(200).json(progress);
        //   } catch (error) {
        //     next(error);
        //   }
        // }
    }
    present(voc, userId) {
        const value = voc.toObject ? voc.toObject() : voc;
        const { user_learned, ...safe } = value;
        return { ...safe, isLearned: !!userId && !!user_learned?.includes(userId) };
    }
}
exports.default = VocalController;
