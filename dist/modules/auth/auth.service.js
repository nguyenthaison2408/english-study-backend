"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const exceptions_1 = require("../../core/exceptions");
const utils_1 = require("../../core/utils");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const users_1 = require("../users");
class AuthService {
    constructor() {
        this.userSchema = users_1.UserSchema;
    }
    async login(model) {
        //kiểm tra rỗng
        if (!model || typeof model.email !== 'string' || typeof model.password !== 'string')
            throw new exceptions_1.httpException(400, 'Thông tin đăng nhập không hợp lệ');
        if ((0, utils_1.isEmptyObj)(model)) {
            throw new exceptions_1.httpException(400, 'Dữ liệu đăng nhập không được để trống');
        }
        //kiểm tra email tồn tại chưa
        const user = await this.userSchema.findOne({ email: model.email }).select('+password');
        if (!user) {
            throw new exceptions_1.httpException(404, `Email không tồn tại trong hệ thống: ${model.email}`);
        }
        const isMatchPassword = await bcryptjs_1.default.compare(model.password, user.password);
        if (!isMatchPassword)
            throw new exceptions_1.httpException(400, "Mật khẩu không chính xác");
        //trả về token đăng nhập luôn
        return this.createToken(user);
    }
    async getCurrentLoginUser(userId) {
        // Tìm người dùng theo userId
        const user = await this.userSchema.findOne({ userId: userId });
        if (!user) {
            throw new exceptions_1.httpException(404, `Người dùng không tồn tại`);
        }
        return user;
    }
    //  public async getAllUser() : Promise<IUser[]> {  
    //     //kiểm tra email tồn tại chưa
    //     // const user = await  this.userSchema.findOne(userId: userId);
    //     //vì t tạo thêm cái userID nên không dùng findbyId để tìm theo _id được
    //      const users = await this.userSchema.find();
    //     return users;
    // }
    //  public async getAllUserPaging() : Promise<IUser[]> {  
    //     //kiểm tra email tồn tại chưa
    //     // const user = await  this.userSchema.findOne(userId: userId);
    //     //vì t tạo thêm cái userID nên không dùng findbyId để tìm theo _id được
    //      const users = await this.userSchema.find();
    //     return users;
    // }
    createToken(user) {
        const dataInToken = { id: user.userId };
        const secret = process.env.JWT_TOKEN_SECRET;
        const expiresIn = 259200;
        return {
            token: jsonwebtoken_1.default.sign(dataInToken, secret, { expiresIn: expiresIn }),
        };
    }
}
exports.default = AuthService;
