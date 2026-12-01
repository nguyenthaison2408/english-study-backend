"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routeParam = routeParam;
const exceptions_1 = require("../exceptions");
function routeParam(req, name) {
    const value = req.params[name];
    if (typeof value !== 'string' || !value) {
        throw new exceptions_1.httpException(400, 'Tham số đường dẫn không hợp lệ');
    }
    return value;
}
