"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const exceptions_1 = require("../exceptions");
const users_1 = require("../../modules/users");
// Extend Express Request interface để có type cho req.user
const adminMiddleware = async (req, res, next) => {
    try {
        // Kiểm tra xem user đã được xác thực chưa
        if (!req.user) {
            throw new exceptions_1.httpException(401, 'Authentication required');
        }
        const userFromDB = await users_1.UserSchema.findOne({ userId: req.user.id });
        if (!userFromDB) {
            throw new exceptions_1.httpException(401, 'User not found');
        }
        if (!userFromDB.role) {
            throw new exceptions_1.httpException(401, 'sai rồi');
        }
        // Kiểm tra role
        // if (!req.user.role || req.user.role !== 'admin') {
        //   throw new httpException(403, 'Admin access required');
        // }
        // Kiểm tra role
        if (userFromDB.role !== 'admin') {
            throw new exceptions_1.httpException(403, 'Admin access required');
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.default = adminMiddleware;
