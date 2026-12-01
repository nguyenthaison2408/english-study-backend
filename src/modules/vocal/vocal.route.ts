import { Router } from 'express';
import { Route } from '../../core/interface';
import VocalController from './vocal.controller';
import { adminMiddleware, authMiddleware, validationMiddleware } from '../../core/middleware';
import { optionalAuth } from '../../core/middleware/auth.middleware';
import CreateVocalDto from './dtos/create_vocal.dtos';
export default class VocalRoute implements Route {
  public path = '/api/vocals';
  public router = Router();
  public vocalController = new VocalController();
  constructor() {
    this.router.post(this.path, authMiddleware, adminMiddleware, validationMiddleware(CreateVocalDto), this.vocalController.createVocal);
    this.router.put(this.path + '/:id', authMiddleware, adminMiddleware, validationMiddleware(CreateVocalDto, true), this.vocalController.updateVoval);
    this.router.delete(this.path + '/:id', authMiddleware, adminMiddleware, this.vocalController.deleteVoc);
    this.router.get(this.path, optionalAuth, this.vocalController.getAllVoc);
    this.router.get(this.path + '/:id', optionalAuth, this.vocalController.getVocById);
    this.router.post(this.path + '/:id/learn', authMiddleware, this.vocalController.learn);
    this.router.delete(this.path + '/:id/learn', authMiddleware, this.vocalController.resetLearned);
  }
}
