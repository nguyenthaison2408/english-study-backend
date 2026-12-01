"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const envalid_1 = require("envalid");
const validateEnv = () => {
    (0, envalid_1.cleanEnv)(process.env, {
        NODE_ENV: (0, envalid_1.str)(),
        MONGODB_URI: (0, envalid_1.str)(),
        JWT_TOKEN_SECRET: (0, envalid_1.str)(),
    });
};
exports.default = validateEnv;
