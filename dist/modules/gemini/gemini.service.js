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
