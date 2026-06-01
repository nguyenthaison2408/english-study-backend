"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isEmptyObj = void 0;
//kiểm tra obj có rỗng không
const isEmptyObj = (obj) => {
    return !Object.keys(obj).length;
};
exports.isEmptyObj = isEmptyObj;
