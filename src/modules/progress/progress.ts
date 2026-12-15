import SocketService from "../../core/socket/socket";
import { ClientSession } from 'mongoose';
import User from '../users/user.model';
import { httpException } from '../../core/exceptions';
export const MAX_LEVEL = 200;
export const XP_PER_LEVEL = 100;
export const MAX_XP = (MAX_LEVEL - 1) * XP_PER_LEVEL;
export function progressOf(value: number) {
  const xp = Math.min(MAX_XP, Math.max(0, Math.floor(Number(value) || 0)));
  const level = Math.min(MAX_LEVEL, Math.floor(xp / XP_PER_LEVEL) + 1);
  return {xpPoints: xp, level, xpToNextLevel: level === MAX_LEVEL ? 0 : level * XP_PER_LEVEL - xp, badgeLevel: Math.floor(level / 20) * 20};
}
export const levelPipeline = (points: number, rewardField?: string, key?: string) => [
  {$set: {xpPoints: {$min: [MAX_XP, {$max: [0, {$add: [{$ifNull: ['$xpPoints', 0]}, points]}]}]}, ...(rewardField ? {[rewardField]: {$setUnion: [{$ifNull: ['$'+rewardField, []]}, [key]]}} : {})}},
  {$set: {level: {$min: [MAX_LEVEL, {$add: [{$floor: {$divide: ['$xpPoints', XP_PER_LEVEL]}}, 1]}]}}}
];
/** Must be called in the same transaction as the learning action. */
export async function awardXP(userId: string, field: 'quizRewards' | 'vocabularyRewards', key: string, points: number, session: ClientSession) {
  const before = await User.findOne({userId}).select('xpPoints role').session(session);
  if (!before) throw new httpException(401, 'Tài khoản không tồn tại');
  if (points <= 0 || before.role === 'admin') return 0;
  const after = await User.findOneAndUpdate({userId, [field]: {$ne: key}}, levelPipeline(points, field, key), {session, returnDocument: 'after', updatePipeline: true});
  return after ? Math.max(0, after.xpPoints - before.xpPoints) : 0;
}

export async function notifyProgress(userId:string) {try {const user=await User.findOne({userId}).select('xpPoints level');if(!user)return;const progress=progressOf(user.xpPoints);SocketService.emitToUser(userId,'progress:updated',{userId,...progress});SocketService.getIO()?.emit('progress:public',{userId,level:progress.level});} catch { /* Notification is best effort after the learning transaction commits. */ }}
