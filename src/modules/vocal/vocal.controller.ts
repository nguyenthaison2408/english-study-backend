import { routeParam } from '../../core/utils/route-param';
import { NextFunction, Request, Response } from "express";
import VocalService from "./vocal.service";
import CreateVocalDto from "./dtos/create_vocal.dtos";

import { TokenData } from "../auth";
import { IVocal } from "./vocal.interface";

export default class VocalController {
    private vocalService = new VocalService();
    private present(voc: any, userId?: string) {
        const value = voc.toObject ? voc.toObject() : voc;
        const { user_learned, ...safe } = value;
        return {...safe, isLearned: !!userId && !!user_learned?.includes(userId)};
    }
    public learn = async (req: Request, res: Response, next: NextFunction) => {
        try { res.json(await this.vocalService.learn(routeParam(req, 'id'), req.user.id, req.body.answer)); }
        catch (error) { next(error); }
    };
    public resetLearned = async (req: Request, res: Response, next: NextFunction) => {
        try { res.json(await this.vocalService.resetLearned(routeParam(req, 'id'), req.user.id)); }
        catch (error) { next(error); }
    };
   public createVocal = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const model: CreateVocalDto = req.body;
            const result: IVocal = await this.vocalService.createVocal(model);
            res.status(201).json(result);
        } catch (error) {
            next(error);
        }
    }

     public getVocById = async (req: Request, res: Response, next: NextFunction) =>{
        try {
          const vocId: string = routeParam(req, 'id');
        const voc =  await this.vocalService.getVocById(vocId);
        res.status(200).json(this.present(voc, req.user?.id));
        } catch (error) {
            next(error);
        }
    }

    public updateVoval = async (req: Request, res: Response, next: NextFunction) =>{
        try {
          const vocalId: string = routeParam(req, 'id');
          const model: CreateVocalDto = req.body;
         const result: IVocal = await this.vocalService.updateVoc(vocalId,model);
        res.status(200).json(result);
        } catch (error) {
            next(error);
        }
    }

       public getAllVoc = async (req: Request, res: Response, next: NextFunction) =>{
        try {
          const vocs =  await this.vocalService.getAllVoc();
        res.status(200).json(vocs.map(voc => this.present(voc, req.user?.id)));
        } catch (error) {
            next(error);
        }
    }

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


       public deleteVoc = async (req: Request, res: Response, next: NextFunction) =>{
        try {
          // const keyword: string = routeParam(req, 'keyword')
            const resultr = await this.vocalService.deleteVoc(routeParam(req, 'id'))
        res.status(200).json(resultr);
        } catch (error) {
            next(error);
        }
    }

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