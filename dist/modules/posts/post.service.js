"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const attachment_service_1 = require("../attachments/attachment.service");
const mongoose_1 = __importDefault(require("mongoose"));
const _1 = require(".");
const exceptions_1 = require("../../core/exceptions");
const users_1 = require("../users");
class PostService {
    async creatPost(userId, postDto) {
        const user = await users_1.UserSchema.findOne({ userId: userId }).select('-password').exec();
        if (!user)
            throw new exceptions_1.httpException(400, " không có user");
        const attachments = await (0, attachment_service_1.ownedAttachments)(postDto.attachments, userId, 'post');
        const newPost = new _1.PostSchema({
            attachments,
            content: postDto.content,
            name: user.name,
            title: postDto.title,
            image: postDto.image,
            avatar: user.avatar,
            user: userId
        });
        const post = await newPost.save();
        await (0, attachment_service_1.retainAttachments)(attachments);
        return post;
    }
    async updatePost(postId, postDto, userId) {
        if (!mongoose_1.default.isValidObjectId(postId))
            throw new exceptions_1.httpException(400, 'ID bài viết không hợp lệ');
        const allowed = {};
        for (const key of ['content', 'title', 'image']) {
            if (postDto[key] !== undefined)
                allowed[key] = postDto[key];
        }
        if (postDto.attachments !== undefined)
            allowed.attachments = await (0, attachment_service_1.ownedAttachments)(postDto.attachments, userId, 'post');
        const updatePostById = await _1.PostSchema.findOneAndUpdate({ _id: new mongoose_1.default.Types.ObjectId(postId), user: userId }, { $set: allowed }, { returnDocument: 'after', runValidators: true }).exec();
        if (!updatePostById)
            throw new exceptions_1.httpException(400, " lỗi update post");
        if (allowed.attachments)
            await (0, attachment_service_1.retainAttachments)(allowed.attachments);
        return updatePostById;
    }
    async getAllPost() {
        const posts = await _1.PostSchema.find().sort({ createdAt: -1, _id: -1 }).exec();
        return posts;
    }
    async getPostById(postId) {
        const post = await _1.PostSchema.findById(postId).exec();
        if (!post)
            throw new exceptions_1.httpException(404, " lỗi không có bài viết");
        return post;
    }
    async getAllPostPaging(keyword, page) {
        const pageSize = Number(process.env.PAGE_SIZE) || 10;
        if (!Number.isSafeInteger(page) || page < 1)
            throw new exceptions_1.httpException(400, 'Trang không hợp lệ');
        keyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const skip = (page - 1) * pageSize;
        // console.log(` SEARCH: keyword="${keyword}", page=${page}, pageSize=${pageSize}, skip=${skip}`);
        let baseQuery = _1.PostSchema.find();
        if (keyword) {
            baseQuery = baseQuery.where('title', new RegExp(keyword, 'i'));
            //   console.log(`Applied filter: name contains "${keyword}"`);
        }
        const [users, total] = await Promise.all([
            baseQuery.clone()
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(pageSize)
                .exec(),
            baseQuery.countDocuments().exec()
        ]);
        // console.log(`RESULTS: total=${total}, found=${users.length} users`);
        //  console.log(` Users found:`, users.map(user => ({ name: user.name, email: user.email })));
        return {
            total: total,
            page: page,
            pageSize: pageSize,
            totalPages: Math.ceil(total / pageSize),
            items: users
        };
    }
    async deletePost(userId, postId) {
        // Tìm post và kiểm tra quyền sở hữu
        const post = await _1.PostSchema.findById(postId).exec();
        if (!post) {
            throw new exceptions_1.httpException(404, "Không tìm thấy bài viết");
        }
        // Kiểm tra quyền sở hữu
        const actor = await users_1.UserSchema.findOne({ userId }).select('role');
        if (post.user.toString() !== userId && actor?.role !== 'admin') {
            throw new exceptions_1.httpException(403, "Không có quyền xóa bài viết này");
        }
        // Xóa post
        const deletedPost = await _1.PostSchema.findByIdAndDelete(postId).exec();
        if (!deletedPost) {
            throw new exceptions_1.httpException(500, "Lỗi khi xóa bài viết");
        }
        return deletedPost;
    }
    async likePost(userId, postId) {
        const post = await _1.PostSchema.findById(postId).exec();
        if (!post)
            throw new exceptions_1.httpException(404, "Không tìm thấy bài viết");
        //  Kiểm tra user đã like bài viết này chưa
        if (post.like.some((like) => like.user.toString() === userId)) {
            throw new exceptions_1.httpException(400, "bài viết đã like");
        }
        //Thêm like vào đầu mảng (unshift = thêm vào đầu)
        post.like.unshift({ user: userId });
        await post.save();
        return post.like;
    }
    async unlikePost(userId, postId) {
        const post = await _1.PostSchema.findById(postId).exec();
        if (!post)
            throw new exceptions_1.httpException(404, "Không tìm thấy bài viết");
        if (!post.like.some((like) => like.user.toString() === userId)) {
            throw new exceptions_1.httpException(400, "bài viết chưa like");
        }
        // //  Lọc bỏ like của user khỏi mảng
        post.like = post.like.filter(({ user }) => user.toString() !== userId);
        await post.save();
        return post.like;
    }
    async addComment(comment) {
        const post = await _1.PostSchema.findById(comment.postId).exec();
        if (!post)
            throw new exceptions_1.httpException(404, "Không tìm thấy bài viết");
        const user = await users_1.UserSchema.findOne({ userId: comment.userId }).select('-password').exec();
        if (!user)
            throw new exceptions_1.httpException(400, " không có user");
        const newComment = {
            content: comment.content,
            name: user.name,
            avatar: user.avatar,
            user: comment.userId,
        };
        post.comments.unshift(newComment);
        await post.save();
        return post.comments;
    }
    // public async deleteComment(commentId: string, postId: string, userId: string) : Promise<Icomments[]>{
    //    //tìm bài viết
    //   const post = await PostSchema.findById(postId).exec();
    //    if(!post) throw new httpException(400, "Không tìm thấy bài viết");
    //    //tìm comment
    //    //vì ss === là nó ss cả kiểu dữ liệu nên phải add về toString
    //    const comment = post.comments.find((c) => c._id.toString() === commentId);
    //    if(!comment) throw new httpException(400, "Không tìm thấy comment");
    //    if(comment.user.toString() !== userId)  throw new httpException(403, "Không có quyền xóa bình luận này");
    //          post.comments =  post.comments.filter(({_id}) => _id.toString() !== commentId);
    //          await post.save();
    //          return post.comments;
    // }
    async deleteComment(commentId, postId, userId) {
        console.log('=== DEBUG DELETE COMMENT ===');
        console.log('postId received:', postId);
        console.log('commentId received:', commentId);
        console.log('userId received:', userId);
        // 1. Tìm bài viết
        const post = await _1.PostSchema.findById(postId).exec();
        console.log('Post found:', post);
        if (!post) {
            console.log('Post not found with ID:', postId);
            // Kiểm tra xem có bài viết nào trong database không
            const allPosts = await _1.PostSchema.find().select('_id title').limit(5).exec();
            console.log('First 5 posts in DB:', allPosts);
            throw new exceptions_1.httpException(404, "Không tìm thấy bài viết");
        }
        // 2. Tìm comment
        console.log('All comments in post:', post.comments);
        const comment = post.comments.find((c) => c._id.toString() === commentId);
        console.log('Comment found:', comment);
        if (!comment) {
            console.log('Comment not found with ID:', commentId);
            console.log('Available comment IDs:', post.comments.map(c => c._id.toString()));
            throw new exceptions_1.httpException(404, "Không tìm thấy comment");
        }
        // 3. Kiểm tra quyền
        console.log('Comment user:', comment.user.toString());
        console.log('Request user:', userId);
        if (comment.user.toString() !== userId) {
            throw new exceptions_1.httpException(403, "Không có quyền xóa bình luận này");
        }
        // 4. Xóa comment
        post.comments = post.comments.filter(({ _id }) => _id.toString() !== commentId);
        await post.save();
        console.log('Comment deleted successfully');
        return post.comments;
    }
}
exports.default = PostService;
