"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../core/middleware");
const post_controller_1 = __importDefault(require("./post.controller"));
const create_post_dto_1 = __importDefault(require("./dto/create_post_dto"));
const create_comment_dto_1 = __importDefault(require("./dto/create_comment_dto"));
class PostRoute {
    constructor() {
        this.path = "/api/posts";
        this.router = (0, express_1.Router)();
        this.postsController = new post_controller_1.default();
        this.initializeRoutes();
    }
    initializeRoutes() {
        // post data lên http://localhost:5000/api/posts
        this.router.post(this.path, middleware_1.authMiddleware, (0, middleware_1.validationMiddleware)(create_post_dto_1.default, true), this.postsController.createPost);
        this.router.put(this.path + '/:id', middleware_1.authMiddleware, (0, middleware_1.validationMiddleware)(create_post_dto_1.default, true), this.postsController.updatePost);
        this.router.get(this.path + '/paging', this.postsController.getAllPostPaging);
        //http://localhost:5000/api/posts/paging?page=1&keyword=contenmuoimot nếu tìm tên
        //http://localhost:5000/api/posts/paging?page=1    nếu phân trang
        this.router.get(this.path, this.postsController.getAllPosts);
        this.router.get(this.path + '/:id', this.postsController.getPostById);
        this.router.delete(this.path + '/:id', middleware_1.authMiddleware, this.postsController.deletePost);
        this.router.put(this.path + '/like/:id', middleware_1.authMiddleware, this.postsController.likePost);
        this.router.put(this.path + '/unlike/:id', middleware_1.authMiddleware, this.postsController.unlikePost);
        this.router.post(this.path + '/comments/:id', middleware_1.authMiddleware, (0, middleware_1.validationMiddleware)(create_comment_dto_1.default, true), this.postsController.addComment);
        this.router.delete(this.path + '/comments/:id/:commentId', middleware_1.authMiddleware, this.postsController.deleteComment);
    }
}
exports.default = PostRoute;
