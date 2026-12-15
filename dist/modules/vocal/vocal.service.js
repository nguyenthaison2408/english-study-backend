"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_model_1 = __importDefault(require("../users/user.model"));
const exceptions_1 = require("../../core/exceptions");
const vocal_model_1 = __importDefault(require("./vocal.model"));
const mongoose_1 = __importDefault(require("mongoose"));
class VocalService {
    constructor() {
        this.vocalSchema = vocal_model_1.default;
        // //thêm  điểm kinh nghiệm (XP)
        // public async addXP(userId: string, xp: number) : Promise<IUser> {
        //     const user = await this.userSchema.findById(userId);
        //      if (!user) throw new httpException(404, 'User not found');
        //       // Thêm XP
        //       user.xpPoints += xp;
        //       //tăng level
        //       const newLevel = Math.floor(user.xpPoints / 100 + 1);
        //       if(newLevel > user.level ) {
        //         user.level = newLevel;
        //         // thêm logic thông báo lên level (làm sau)*****************
        //       }
        //       return await user.save();
        // }
        // //theo dõi trang thái level, điểm
        // public async getUserProgress(userId: string ) :Promise<{xpPoints: number, level: number, xpToNextLevel: number}> {
        //      const user = await this.userSchema.findById(userId);
        //      if (!user) throw new httpException(404, 'User not found');
        //        return {
        //       xpPoints: user.xpPoints,
        //       level: user.level,
        //       xpToNextLevel: (user.level * 100) - user.xpPoints // XP cần để lên level tiếp theo
        //     };
        // }
        // private createToken(user: IUser): TokenData {
        //     const dataInToken: DataStoredInToken = {id: user.userId};
        //     const secret: string = process.env.JWT_TOKEN_SECRET!;
        //     const expiresIn: number = 120;
        //     return {
        //          token: jwt.sign(dataInToken,secret, {expiresIn:expiresIn}),
        //     }
        // }
    }
    async learn(id, userId, answer) {
        if (!mongoose_1.default.isValidObjectId(id) || typeof answer !== 'string')
            throw new exceptions_1.httpException(400, 'Dữ liệu không hợp lệ');
        const word = await vocal_model_1.default.findById(id);
        if (!word)
            throw new exceptions_1.httpException(404, 'Không tìm thấy từ vựng');
        if (answer.trim().toLowerCase() !== word.word.toLowerCase())
            throw new exceptions_1.httpException(400, 'Đáp án chưa chính xác');
        const session = await mongoose_1.default.startSession();
        let awardedXP = 0;
        try {
            await session.withTransaction(async () => {
                awardedXP = 0;
                const updated = await vocal_model_1.default.findOneAndUpdate({ _id: new mongoose_1.default.Types.ObjectId(id), user_learned: { $ne: userId } }, { $addToSet: { user_learned: userId } }, { returnDocument: 'after', session });
                if (updated) {
                    const user = await user_model_1.default.findOneAndUpdate({ userId, vocabularyRewards: { $ne: id } }, [
                        { $set: { xpPoints: { $add: [{ $ifNull: ['$xpPoints', 0] }, 1] }, vocabularyRewards: { $setUnion: [{ $ifNull: ['$vocabularyRewards', []] }, [id]] } } },
                        { $set: { level: { $add: [{ $floor: { $divide: ['$xpPoints', 100] } }, 1] } } }
                    ], { session, returnDocument: 'after', updatePipeline: true });
                    if (!user && !await user_model_1.default.exists({ userId }).session(session))
                        throw new exceptions_1.httpException(401, 'Tài khoản không tồn tại');
                    awardedXP = user ? 1 : 0;
                }
            });
        }
        finally {
            await session.endSession();
        }
        return { isLearned: true, awardedXP };
    }
    async resetLearned(id, userId) {
        if (!mongoose_1.default.isValidObjectId(id))
            throw new exceptions_1.httpException(400, 'ID không hợp lệ');
        const word = await vocal_model_1.default.findByIdAndUpdate(id, { $pull: { user_learned: userId } }, { new: true });
        if (!word)
            throw new exceptions_1.httpException(404, 'Không tìm thấy từ vựng');
        return { isLearned: false };
    }
    async createVocal(vocalDto) {
        // Kiểm tra từ đã tồn tại chưa
        const existingVocal = await this.vocalSchema.findOne({
            word: vocalDto.word
        }).exec();
        if (existingVocal) {
            throw new exceptions_1.httpException(400, "Từ vựng đã tồn tại");
        }
        const newVocal = new vocal_model_1.default({
            word: vocalDto.word,
            phonetic: vocalDto.phonetic || [],
            image: vocalDto.image,
            meanings: vocalDto.meanings || [],
            voice: vocalDto.voice,
            level: vocalDto.level,
            user_learned: vocalDto.user_learned || []
        });
        const vocal = await newVocal.save();
        return vocal;
    }
    async updateVoc(vocId, vocalDto) {
        if (!mongoose_1.default.isValidObjectId(vocId)) {
            throw new exceptions_1.httpException(400, "ID không hợp lệ");
        }
        const updateVoc = await vocal_model_1.default.findByIdAndUpdate(vocId, { $set: vocalDto }, { new: true, runValidators: true, }).exec();
        if (!updateVoc) {
            throw new exceptions_1.httpException(404, "Không tìm thấy từ vựng để update");
        }
        return updateVoc;
    }
    async getVocById(vocId) {
        //kiểm tra email tồn tại chưa
        // const user = await  this.userSchema.findOne(userId: userId);
        //vì t tạo thêm cái userID nên không dùng findbyId để tìm theo _id được
        //  const user = await this.userSchema.findOne({ userId: userId });
        const voc = await this.vocalSchema.findById(vocId);
        if (!voc) {
            throw new exceptions_1.httpException(404, `voc không tồn tại nha cu`);
        }
        return voc;
    }
    async getAllVoc() {
        //kiểm tra email tồn tại chưa
        // const user = await  this.userSchema.findOne(userId: userId);
        //vì t tạo thêm cái userID nên không dùng findbyId để tìm theo _id được
        const voc = await this.vocalSchema.find();
        return voc;
    }
    // public async getAllUserPaging(keyword: string, page: number): Promise<IPagination<IUser>> {
    //     const pageSize: number = Number(process.env.PAGE_SIZE) || 10;
    //     const skip = (page - 1) * pageSize;
    //    // console.log(` SEARCH: keyword="${keyword}", page=${page}, pageSize=${pageSize}, skip=${skip}`);
    //     let baseQuery = this.userSchema.find();
    //     if (keyword) {
    //         baseQuery = baseQuery.where('name', new RegExp(keyword, 'i'));
    //      //   console.log(`Applied filter: name contains "${keyword}"`);
    //     }
    //     const [users, total] = await Promise.all([
    //         baseQuery.clone()
    //             .sort({ createdAt: -1, _id: -1 })
    //             .skip(skip)
    //             .limit(pageSize)
    //             .exec(),
    //         baseQuery.countDocuments().exec()
    //     ]);
    //    // console.log(`RESULTS: total=${total}, found=${users.length} users`);
    //   //  console.log(` Users found:`, users.map(user => ({ name: user.name, email: user.email })));
    //     return {
    //         total: total,
    //         page: page,
    //         pageSize: pageSize,
    //         totalPages: Math.ceil(total / pageSize),
    //         items: users
    //     } as unknown as IPagination<IUser>;
    // }
    async deleteVoc(vocId) {
        const deleteUser = await this.vocalSchema.findByIdAndDelete(vocId).exec();
        if (!deleteUser) {
            throw new exceptions_1.httpException(409, "không tìm thấyvoc");
        }
        return deleteUser;
    }
}
exports.default = VocalService;
