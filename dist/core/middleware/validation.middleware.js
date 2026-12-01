"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const utils_1 = require("../utils");
const exceptions_1 = require("../exceptions");
// Chuyển đổi object thường → instance của class DTO
// Input: {email: "test@email.com", name: "John"}
// Output: RegisterDto instance với các decorators
const validationMiddleware = (type, skipMissingProperties = false) => {
    return (req, res, next) => {
        //CHUYỂN ĐỔI VÀ VALIDATE DỮ LIỆU
        (0, class_validator_1.validate)((0, class_transformer_1.plainToClass)(type, req.body), { skipMissingProperties }).then((errors) => {
            // KIỂM TRA CÓ LỖI VALIDATION KHÔNG
            if (errors.length > 0) {
                const message = errors.map((error) => {
                    return Object.values(error.constraints || {}).concat(error.children?.map(child => Object.values(child.constraints || {}).join(', ')) || []);
                }).join(', ');
                next(new exceptions_1.httpException(400, message));
            }
            else {
                next();
            }
        }).catch(error => {
            //XỬ LÝ LỖI TRONG QUÁ TRÌNH VALIDATION
            utils_1.Logger.error('Validation middleware error:', error);
            next(new exceptions_1.httpException(500, 'Validation failed'));
        });
    };
};
exports.default = validationMiddleware;
