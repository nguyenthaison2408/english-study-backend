"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const vocal_service_1 = __importDefault(require("./vocal.service"));
class VocalController {
    constructor() {
        this.vocalService = new vocal_service_1.default();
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
                const vocId = req.params.id;
                const voc = await this.vocalService.getVocById(vocId);
                res.status(200).json(voc);
            }
            catch (error) {
                next(error);
            }
        };
        this.updateVoval = async (req, res, next) => {
            try {
                const vocalId = req.params.id;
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
                res.status(200).json(vocs);
            }
            catch (error) {
                next(error);
            }
        };
        //      public getAllUserPaging = async (req: Request, res: Response, next: NextFunction) =>{
        //       try {
        //         // const keyword: string = req.params.keyword;
        //           const keyword: string = (req.query.keyword as string) || '';
        //         // const page: number = Number(req.params.page);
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
                // const keyword: string = req.params.keyword      
                const resultr = await this.vocalService.deleteVoc(req.params.id);
                res.status(200).json(resultr);
            }
            catch (error) {
                next(error);
            }
        };
        //  public addXP = async (req: Request, res: Response, next: NextFunction) =>{
        //       try {
        //           const userId: string = req.params.id;
        //           const xp: number = Number(req.body.xp)
        //           const user = await this.userService.addXP(userId, xp);
        //       res.status(200).json(user);
        //       } catch (error) {
        //           next(error);
        //       }
        //   }
        //   public getUserProgress = async (req: Request, res: Response, next: NextFunction) => {
        //   try {
        //     const userId: string = req.params.id;
        //     const progress = await this.userService.getUserProgress(userId);
        //     res.status(200).json(progress);
        //   } catch (error) {
        //     next(error);
        //   }
        // }
    }
}
exports.default = VocalController;
