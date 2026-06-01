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
        if ((0, utils_1.isEmptyObj)(model)) {
            throw new exceptions_1.httpException(400, 'lỗi đăng ký rỗng rồi cu');
        }
        //kiểm tra email tồn tại chưa
        const user = await this.userSchema.findOne({ email: model.email });
        if (!user) {
            throw new exceptions_1.httpException(409, `sai mail rồi cu (hông có mail nha) ${model.email}`);
        }
        const isMatchPassword = await bcryptjs_1.default.compare(model.password, user.password);
        if (!isMatchPassword)
            throw new exceptions_1.httpException(400, "login sai rồi cu");
        //rả về token đăng nhập luôn
        return this.createToken(user);
    }
    async getCurrentLoginUser(userId) {
        //kiểm tra email tồn tại chưa
        // const user = await  this.userSchema.findOne(userId: userId);
        //vì t tạo thêm cái userID nên không dùng findbyId để tìm theo _id được
        const user = await this.userSchema.findOne({ userId: userId });
        if (!user) {
            throw new exceptions_1.httpException(404, `user không tồn tại nha cu`);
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
        const secret = process.env.JWT_SECRET;
        const expiresIn = 259200; // 3 days
        return {
            token: jsonwebtoken_1.default.sign(dataInToken, secret, { expiresIn })
        };
    }
}
exports.default = AuthService;
