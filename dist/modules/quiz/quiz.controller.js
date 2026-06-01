"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const quiz_service_1 = __importDefault(require("./quiz.service"));
class QuizController {
    constructor() {
        this.quizService = new quiz_service_1.default();
        // quiz.controller.ts
        this.createQuiz = async (req, res, next) => {
            try {
                const model = req.body;
                const result = await this.quizService.createQuiz(model);
                res.status(201).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        this.getQuizById = async (req, res, next) => {
            try {
                const quizId = req.params.id;
                const quiz = await this.quizService.getQuizById(quizId);
                res.status(200).json(quiz);
            }
            catch (error) {
                next(error);
            }
        };
        this.updateQuiz = async (req, res, next) => {
            try {
                const quizId = req.params.id;
                const model = req.body;
                const result = await this.quizService.updateQuiz(quizId, model);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        this.getAllQuiz = async (req, res, next) => {
            try {
                const quizzes = await this.quizService.getAllQUiz();
                res.status(200).json(quizzes);
            }
            catch (error) {
                next(error);
            }
        };
        this.submitQuiz = async (req, res, next) => {
            try {
                const model = req.body;
                // Lấy user ID từ token sau khi middleware ở cái route
                const userId = req.user.id;
                const result = await this.quizService.submitQuiz(userId, model);
                res.status(200).json(result);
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
        this.deleteQuiz = async (req, res, next) => {
            try {
                // const keyword: string = req.params.keyword      
                const resultr = await this.quizService.deleteQuiz(req.params.id);
                res.status(200).json(resultr);
            }
            catch (error) {
                next(error);
            }
        };
        this.getQuizResultById = async (req, res, next) => {
            try {
                const quizId = req.params.id;
                const quiz = await this.quizService.getQuizResultById(quizId);
                res.status(200).json(quiz);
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
exports.default = QuizController;
