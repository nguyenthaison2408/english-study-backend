import { Request, Response, NextFunction } from 'express';
import GeminiService from './gemini.service';

export class GeminiController {
  private ai = new GeminiService();
  public explainQuestion = async (req: Request, res: Response, next: NextFunction) => {
    try { res.json({status: 'success', ...await this.ai.explain(req.body)}); } catch (error) { next(error); }
  };
  public support = async (req: Request, res: Response, next: NextFunction) => {try {res.json({status: 'success', ...await this.ai.support(req.body)});} catch(error) {next(error);}};
  public chat = async (req: Request, res: Response, next: NextFunction) => {
    try { res.json({status: 'success', ...await this.ai.chat(req.body)}); } catch (error) { next(error); }
  };
}
