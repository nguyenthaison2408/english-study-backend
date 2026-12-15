"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedCommunityDemo = seedCommunityDemo;
const mongoose_1 = __importDefault(require("mongoose"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const crypto_1 = require("crypto");
/** Idempotent content migration for the explicitly named public demo database only. */
async function seedCommunityDemo() {
    const db = mongoose_1.default.connection.db;
    if (!db || db.databaseName !== 'doan4_demo_render' || process.env.SEED_COMMUNITY_DEMO === 'false')
        return;
    const id = (key) => new mongoose_1.default.Types.ObjectId((0, crypto_1.createHash)('sha256').update('ths-community-demo-v1:' + key).digest('hex').slice(0, 24));
    const site = (process.env.FRONTEND_URL || 'https://ths-english-doan4.vercel.app').replace(/\/$/, '');
    const now = new Date(), owner = id('publisher').toString();
    const publisher = { _id: id('publisher'), userId: owner, email: 'community-examples@ths-demo.invalid', name: 'THS English · Nội dung mẫu', avatar: site + '/community/editor.svg', password: await bcryptjs_1.default.hash((0, crypto_1.randomBytes)(32).toString('hex'), 10), role: 'user', friends: [], pendingRequests: [], sentRequests: [], xpPoints: 0, level: 1, createdAt: now };
    await db.collection('users').updateOne({ _id: publisher._id }, { $setOnInsert: publisher }, { upsert: true });
    const original = await db.collection('quizzes').findOne({ part: 5, demoPayment: { $ne: true } });
    if (original) {
        const quiz = { ...original, _id: id('qr-quiz'), title: '[MINH HỌA] Part 5 — Trải nghiệm thanh toán QR', description: 'Đề minh họa cho luồng QR mô phỏng. Không chuyển tiền thật.', vip: '1', price: 50000, demoPayment: true, userPay: [], createdAt: now, updatedAt: now };
        await db.collection('quizzes').updateOne({ _id: quiz._id }, { $setOnInsert: quiz }, { upsert: true });
    }
    // Versioned, insert-only paid fixtures. Original free content stays unchanged.
    for (const [index, price] of [10000, 25000, 50000].entries()) {
        const part = [5, 6, 7][index];
        const source = await db.collection('quizzes').findOne({ part, demoPayment: { $ne: true } });
        if (!source)
            continue;
        const quiz = { ...source, _id: id('wallet-quiz-' + price), title: '[MINH HỌA TRẢ PHÍ] Part ' + part + ' — Luyện với ví', description: 'Đề luyện tập minh họa để kiểm thử mua bằng ví mô phỏng. Không phải đề thi chính thức; không chuyển tiền thật.', vip: '1', price, demoPayment: true, walletOnly: true, userPay: [], createdAt: now, updatedAt: now };
        await db.collection('quizzes').updateOne({ _id: quiz._id }, { $setOnInsert: quiz }, { upsert: true });
    }
    const note = Buffer.from('THS English - Original practice notes\nSINCE + starting point: since Monday, since 2022.\nFOR + duration: for two hours, for three years.\nPractice: We have studied English for six months.\n', 'utf8');
    const file = { _id: id('since-for-file'), owner, scope: 'post', name: 'Ghi chú since-for.txt', mime: 'text/plain', size: note.length, data: note, createdAt: now, updatedAt: now };
    await db.collection('attachments').updateOne({ _id: file._id }, { $setOnInsert: file }, { upsert: true });
    const samples = [
        { key: 'listening', title: '[BÀI MẪU] Một tuần luyện Listening, bắt đầu từ 15 phút', content: 'Một nhịp học vừa sức: nghe một đoạn ngắn, ghi 3 từ khóa, rồi nghe lại cùng transcript.\n\nGợi ý hôm nay: chọn một đoạn Part 3, tìm người nói, địa điểm và việc họ sẽ làm tiếp theo.\n\nBạn đang gặp khó ở phần nào? Chia sẻ cách luyện của bạn ở bình luận nhé.\n\n#Listening #Tips · Nội dung minh họa do THS English biên soạn.' },
        { key: 'grammar', title: '[BÀI MẪU] Since và for: một cách nhớ thật gọn', content: 'SINCE đi với mốc bắt đầu: since 2022, since Monday.\nFOR đi với khoảng thời gian: for three years, for two hours.\n\nVí dụ: She has worked here since 2022. / She has worked here for three years.\n\nThử điền: We have studied English ___ six months.\nĐáp án: for. Bạn thử đặt thêm một câu nhé!\n\n#Grammar #Part5 · Bài luyện minh họa.' },
        { key: 'planner', title: '[BÀI MẪU] Cùng lập kế hoạch học trong tuần', content: 'Một kế hoạch nhỏ để tham khảo, không cần học quá nhiều một lúc:\n\n• Thứ hai: 10 từ mới theo chủ đề.\n• Thứ tư: một bài Part 5.\n• Thứ sáu: luyện một đoạn Listening.\n• Cuối tuần: đọc lại câu sai và ghi điều đã hiểu hơn.\n\nBạn muốn cải thiện điều gì trong tuần này? Chia sẻ mục tiêu để cùng giữ nhịp học.\n\n#Practice #Vocabulary · Nội dung minh họa.' },
    ];
    for (const sample of samples) {
        const post = { _id: id('post-' + sample.key), user: new mongoose_1.default.Types.ObjectId(owner), name: publisher.name, avatar: publisher.avatar, title: sample.title, content: sample.content, image: site + '/community/' + sample.key + '.svg', attachments: sample.key === 'grammar' ? [{ id: file._id.toString(), name: file.name, mime: file.mime, size: file.size }] : [], like: [], comments: [], createdAt: now };
        await db.collection('posts').updateOne({ _id: post._id }, { $setOnInsert: post }, { upsert: true });
    }
}
