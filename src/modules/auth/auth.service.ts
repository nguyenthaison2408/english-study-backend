  

import { httpException } from '../../core/exceptions';
import { isEmptyObj } from '../../core/utils';
import { DataStoredInToken, IUser, TokenData } from '../auth';

import bcryptjs from 'bcryptjs';

import jwt from 'jsonwebtoken';

import LoginDto from './auth.dto';
import { UserSchema } from '../users';
 class AuthService {
    public userSchema = UserSchema;

    public async login(model: LoginDto) : Promise<TokenData> {  
        
        //kiểm tra rỗng
        if (!model || typeof model.email !== 'string' || typeof model.password !== 'string') throw new httpException(400, 'Thông tin đăng nhập không hợp lệ');
        if(isEmptyObj(model)){
            throw new httpException(400,'Dữ liệu đăng nhập không được để trống');
        }

        //kiểm tra email tồn tại chưa
        const user = await  this.userSchema.findOne({email: model.email}).select('+password');
        if( !user) {
            throw new httpException(404, `Email không tồn tại trong hệ thống: ${model.email}`)
        }

    const isMatchPassword = await bcryptjs.compare(model.password, user.password!);
    if(!isMatchPassword) throw new httpException(400,"Mật khẩu không chính xác");

        //trả về token đăng nhập luôn
        return this.createToken(user);
    }


     public async getCurrentLoginUser(userId: string) : Promise<IUser> {  

        // Tìm người dùng theo userId
         const user = await this.userSchema.findOne({ userId: userId });
        if( !user) {
            throw new httpException(404, `Người dùng không tồn tại`)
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


private createToken(user: IUser): TokenData {
    const dataInToken: DataStoredInToken = {id: user.userId};
    const secret: string = process.env.JWT_TOKEN_SECRET!;
    const expiresIn: number = 259200;
    return {
         token: jwt.sign(dataInToken,secret, {expiresIn:expiresIn}),
    }
}

 }
 export default AuthService;    