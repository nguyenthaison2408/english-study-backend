"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const utils_1 = require("../utils");
const errorMiddleware = (error, req, res, next) => {
    const status = error.status || 500;
    const message = error.message || "something when wrong";
    utils_1.Logger.error(`[ERROR] - status: ${status} - Msg: ${message}`);
    res.status(status).json({ message: message });
};
exports.default = errorMiddleware;
