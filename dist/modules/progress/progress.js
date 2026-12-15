"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.levelPipeline = exports.MAX_XP = exports.XP_PER_LEVEL = exports.MAX_LEVEL = void 0;
exports.progressOf = progressOf;
exports.awardXP = awardXP;
exports.notifyProgress = notifyProgress;
const socket_1 = __importDefault(require("../../core/socket/socket"));
const user_model_1 = __importDefault(require("../users/user.model"));
const exceptions_1 = require("../../core/exceptions");
exports.MAX_LEVEL = 200;
exports.XP_PER_LEVEL = 100;
exports.MAX_XP = (exports.MAX_LEVEL - 1) * exports.XP_PER_LEVEL;
function progressOf(value) {
    const xp = Math.min(exports.MAX_XP, Math.max(0, Math.floor(Number(value) || 0)));
    const level = Math.min(exports.MAX_LEVEL, Math.floor(xp / exports.XP_PER_LEVEL) + 1);
    return { xpPoints: xp, level, xpToNextLevel: level === exports.MAX_LEVEL ? 0 : level * exports.XP_PER_LEVEL - xp, badgeLevel: Math.floor(level / 20) * 20 };
}
const levelPipeline = (points, rewardField, key) => [
    { $set: { xpPoints: { $min: [exports.MAX_XP, { $max: [0, { $add: [{ $ifNull: ['$xpPoints', 0] }, points] }] }] }, ...(rewardField ? { [rewardField]: { $setUnion: [{ $ifNull: ['$' + rewardField, []] }, [key]] } } : {}) } },
    { $set: { level: { $min: [exports.MAX_LEVEL, { $add: [{ $floor: { $divide: ['$xpPoints', exports.XP_PER_LEVEL] } }, 1] }] } } }
];
exports.levelPipeline = levelPipeline;
/** Must be called in the same transaction as the learning action. */
async function awardXP(userId, field, key, points, session) {
    const before = await user_model_1.default.findOne({ userId }).select('xpPoints role').session(session);
    if (!before)
        throw new exceptions_1.httpException(401, 'Tài khoản không tồn tại');
    if (points <= 0 || before.role === 'admin')
        return 0;
    const after = await user_model_1.default.findOneAndUpdate({ userId, [field]: { $ne: key } }, (0, exports.levelPipeline)(points, field, key), { session, returnDocument: 'after', updatePipeline: true });
    return after ? Math.max(0, after.xpPoints - before.xpPoints) : 0;
}
async function notifyProgress(userId) { try {
    const user = await user_model_1.default.findOne({ userId }).select('xpPoints level');
    if (!user)
        return;
    const progress = progressOf(user.xpPoints);
    socket_1.default.emitToUser(userId, 'progress:updated', { userId, ...progress });
    socket_1.default.getIO()?.emit('progress:public', { userId, level: progress.level });
}
catch { /* Notification is best effort after the learning transaction commits. */ } }
