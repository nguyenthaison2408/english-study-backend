"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const post_service_1 = __importDefault(require("./post.service"));
class PostsController {
    constructor() {
        this.postService = new post_service_1.default();
        this.createPost = async (req, res, next) => {
            try {
                const model = req.body;
                const userId = req.user.id;
                const result = await this.postService.creatPost(userId, model);
                res.status(201).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        this.updatePost = async (req, res, next) => {
            try {
                const postId = req.params.id;
                const model = req.body;
                const result = await this.postService.updatePost(postId, model);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        };
        this.getAllPosts = async (req, res, next) => {
            try {
                const posts = await this.postService.getAllPost();
                res.status(200).json(posts);
            }
            catch (error) {
                next(error);
            }
        };
        this.getPostById = async (req, res, next) => {
            try {
                const postId = req.params.id;
                const post = await this.postService.getPostById(postId);
                res.status(200).json(post);
            }
            catch (error) {
                next(error);
            }
        };
        this.getAllPostPaging = async (req, res, next) => {
            try {
                // const keyword: string = req.params.keyword;
                const keyword = req.query.keyword || '';
                // const page: number = Number(req.params.page);
                const page = Number(req.query.page);
                //  console.log("keyword:", keyword, " | page:", page);
                const pagination = await this.postService.getAllPostPaging(keyword, page);
                res.status(200).json(pagination);
            }
            catch (error) {
                next(error);
            }
        };
        this.deletePost = async (req, res, next) => {
            try {
                // const keyword: string = req.params.keyword     
                const userId = req.user.id;
                const postId = req.params.id;
                const resultr = await this.postService.deletePost(userId, postId);
                res.status(200).json(resultr);
            }
            catch (error) {
                next(error);
            }
        };
        this.likePost = async (req, res, next) => {
            try {
                // const keyword: string = req.params.keyword     
                const userId = req.user.id;
                const postId = req.params.id;
                const likes = await this.postService.likePost(userId, postId);
                res.status(200).json(likes);
            }
            catch (error) {
                next(error);
            }
        };
        this.unlikePost = async (req, res, next) => {
            try {
                // const keyword: string = req.params.keyword     
                const userId = req.user.id;
                const postId = req.params.id;
                const likes = await this.postService.unlikePost(userId, postId);
                res.status(200).json(likes);
            }
            catch (error) {
                next(error);
            }
        };
        this.addComment = async (req, res, next) => {
            try {
                // const keyword: string = req.params.keyword     
                const userId = req.user.id;
                const content = req.body.content;
                const postId = req.params.id;
                const comment = await this.postService.addComment({ userId: userId, content: content, postId: postId });
                res.status(200).json(comment);
            }
            catch (error) {
                next(error);
            }
        };
        this.deleteComment = async (req, res, next) => {
            try {
                // const keyword: string = req.params.keyword  
                const commentId = req.params.commentId;
                const postId = req.params.id;
                const userId = req.user.id;
                const deleteComment = await this.postService.deleteComment(commentId, postId, userId);
                res.status(200).json(deleteComment);
            }
            catch (error) {
                next(error);
            }
        };
    }
}
exports.default = PostsController;
