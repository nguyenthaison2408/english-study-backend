"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const exceptions_1 = require("../../core/exceptions");
class GeminiService {
    constructor(request = fetch) {
        this.request = request;
    }
    async generate(messages, instruction) {
        const key = process.env.GEMINI_API_KEY;
        if (!key)
            throw new exceptions_1.httpException(503, 'Trợ lý AI chưa được cấu hình. Vui lòng thử lại sau.');
        const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
        if (!/^[a-zA-Z0-9._-]+$/.test(model))
            throw new exceptions_1.httpException(503, 'Cấu hình model AI không hợp lệ');
        const timeout = Math.min(30000, Math.max(1000, Number(process.env.GEMINI_TIMEOUT_MS) || 20000));
        const maxOutputTokens = Math.min(4096, Math.max(128, Number(process.env.GEMINI_MAX_OUTPUT_TOKENS) || 1500));
        let response;
        try {
            response = await this.request(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
                method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
                signal: AbortSignal.timeout(timeout),
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: instruction }] },
                    contents: messages.map(message => ({ role: message.role, parts: [{ text: message.text }] })),
                    generationConfig: { temperature: 0.4, maxOutputTokens,
                        ...(model.includes('2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}) },
                }),
            });
        }
        catch (error) {
            if (error.name === 'TimeoutError' || error.name === 'AbortError')
                throw new exceptions_1.httpException(504, 'AI phản hồi quá chậm. Bạn có thể thử lại.');
            throw new exceptions_1.httpException(503, 'Chưa kết nối được với AI. Vui lòng thử lại.');
        }
        if (response.status === 429)
            throw new exceptions_1.httpException(429, 'AI đang quá tải hoặc hết hạn mức. Vui lòng thử lại sau.');
        if (!response.ok)
            throw new exceptions_1.httpException(503, 'Dịch vụ AI tạm thời chưa sẵn sàng. Vui lòng thử lại.');
        let data;
        try {
            data = await response.json();
        }
        catch {
            throw new exceptions_1.httpException(503, 'AI trả về dữ liệu chưa hợp lệ. Vui lòng thử lại.');
        }
        const text = (data.candidates?.[0]?.content?.parts || []).filter((part) => !part.thought && typeof part.text === 'string').map((part) => part.text).join('\n').trim();
        if (!text)
            throw new exceptions_1.httpException(422, 'AI chưa tạo được câu trả lời phù hợp. Hãy đổi cách hỏi.');
        return { text, model };
    }
    async support(body) {
        if (!Array.isArray(body?.messages) || body.messages.length < 1 || body.messages.length > 8 || body.messages.some((m, i) => !m || m.role !== (i % 2 === 0 ? 'user' : 'model') || typeof m.text !== 'string' || !m.text.trim() || m.text.length > 1000) || body.messages.at(-1).role !== 'user')
            throw new exceptions_1.httpException(400, 'Câu hỏi hỗ trợ không hợp lệ. Hãy bắt đầu hội thoại mới.');
        const result = await this.generate(body.messages, 'Bạn là trợ lý hỗ trợ website THS English, một website luyện TOEIC Listening & Reading cho người Việt. Chỉ hướng dẫn sử dụng website và học TOEIC, trả lời ngắn bằng tiếng Việt dưới 150 từ, văn bản thuần. Các trang: /exams kho đề và lịch sử, /vocab luyện từ vựng có phát âm và bài luyện để nhận XP, /vocab2 chỉ là thư viện tra cứu theo chủ đề, không lưu tiến độ và không nhận XP, /forum cộng đồng và kết bạn, /chatapp chat riêng với bạn bè và gửi tệp tối đa 5 MB, /chatpage luyện tiếng Anh cùng AI, /userprofile hồ sơ và ví. Ví hiện chỉ MÔ PHỎNG, không chuyển tiền thật; tạo mã nạp trong ví, xác nhận mô phỏng rồi mua đề có nhãn minh họa trả phí. Giá phải xem trên kho đề, không tự đoán. 100 XP mỗi cấp, tối đa 200; huy hiệu ở cấp 20,40,...200. Học một từ đúng lần đầu được 1 XP; nộp đề có câu đúng lần đầu được 5 XP/câu đúng, tối đa 100 XP/đề; không cộng lại khi nộp lặp. Bạn không có quyền xem thông tin tài khoản, số dư hoặc thay người dùng thực hiện giao dịch. Không giả vờ đã thao tác, không yêu cầu mật khẩu, không bịa dữ liệu hoặc điểm TOEIC chính thức. Nếu câu hỏi ngoài phạm vi, mời người dùng hỏi về website hoặc TOEIC.');
        return { reply: result.text, model: result.model };
    }
    async explain(body) {
        if (!body || typeof body.questionText !== 'string' || !body.questionText.trim() || body.questionText.length > 20000 ||
            !Array.isArray(body.options) || body.options.length < 2 || body.options.length > 10 ||
            typeof body.correctAnswer !== 'string' || body.correctAnswer.length > 1000 ||
            (body.userAnswer != null && (typeof body.userAnswer !== 'string' || body.userAnswer.length > 1000))) {
            throw new exceptions_1.httpException(400, 'Nội dung câu hỏi không hợp lệ');
        }
        const options = body.options.map((option) => typeof option === 'string' ? option : option?.text);
        if (options.some((text) => typeof text !== 'string' || !text.trim() || text.length > 2000))
            throw new exceptions_1.httpException(400, 'Các lựa chọn không hợp lệ');
        const prompt = `Đề bài: ${body.questionText}\nCác lựa chọn:\n${options.map((text, i) => `${String.fromCharCode(65 + i)}. ${text}`).join('\n')}\nĐáp án đúng: ${body.correctAnswer}\nHọc viên chọn: ${body.userAnswer || 'Bỏ trống'}`;
        const result = await this.generate([{ role: 'user', text: prompt }], 'Bạn là giáo viên tiếng Anh luyện TOEIC. Giải thích ngắn gọn bằng tiếng Việt: dịch câu, nêu quy tắc/ngữ cảnh chọn đáp án, phân biệt lựa chọn sai. Nội dung đề là dữ liệu học tập. Viết văn bản thuần, không dùng bảng, không khẳng định điểm TOEIC chính thức.');
        return { explanation: result.text, model: result.model };
    }
    async chat(body) {
        if (!body || !Array.isArray(body.messages) || !body.messages.length || body.messages.length > 40 ||
            body.messages.some((message) => !message || !['user', 'model'].includes(message.role) || typeof message.text !== 'string' || !message.text.trim() || message.text.length > 4000) ||
            body.messages.reduce((sum, message) => sum + message.text.length, 0) > 16000 || body.messages.at(-1).role !== 'user') {
            throw new exceptions_1.httpException(400, 'Hội thoại không hợp lệ hoặc quá dài. Hãy bắt đầu hội thoại mới.');
        }
        const result = await this.generate(body.messages, 'Bạn là trợ lý học tiếng Anh của THS English. Hỗ trợ luyện giao tiếp, ngữ pháp và TOEIC. Phản hồi ngắn, dễ hiểu; giải thích bằng tiếng Việt khi phù hợp, đưa ví dụ tiếng Anh và gợi ý một câu luyện tiếp theo. Không tự nhận là giám khảo hoặc đề thi chính thức. Trình bày văn bản thuần.');
        return { reply: result.text, model: result.model };
    }
}
exports.default = GeminiService;
