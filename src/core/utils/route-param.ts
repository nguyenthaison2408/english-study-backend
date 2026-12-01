import { Request } from 'express';
import { httpException } from '../exceptions';

export function routeParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string' || !value) {
    throw new httpException(400, 'Tham số đường dẫn không hợp lệ');
  }
  return value;
}
