"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
// create_vocal_dto.ts
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
class PhoneticDto {
    constructor(us, uk, audio_us, audio_uk) {
        this.us = us;
        this.uk = uk;
        this.audio_us = audio_us;
        this.audio_uk = audio_uk;
    }
}
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], PhoneticDto.prototype, "us", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], PhoneticDto.prototype, "uk", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], PhoneticDto.prototype, "audio_us", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], PhoneticDto.prototype, "audio_uk", void 0);
class ExampleDto {
    constructor(en, vi) {
        this.en = en;
        this.vi = vi;
    }
}
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], ExampleDto.prototype, "en", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], ExampleDto.prototype, "vi", void 0);
class MeaningsDto {
    constructor(partOfSpeech, meaning_vi, definition_en, examples, synonyms) {
        this.partOfSpeech = partOfSpeech;
        this.meaning_vi = meaning_vi;
        this.definition_en = definition_en;
        this.examples = examples;
        this.synonyms = synonyms;
    }
}
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], MeaningsDto.prototype, "partOfSpeech", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], MeaningsDto.prototype, "meaning_vi", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], MeaningsDto.prototype, "definition_en", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ExampleDto),
    __metadata("design:type", Object)
], MeaningsDto.prototype, "examples", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Object)
], MeaningsDto.prototype, "synonyms", void 0);
class CreateVocalDto {
    constructor(word, phonetic, image, meanings, voice, level, user_learned) {
        this.word = word;
        this.phonetic = phonetic;
        this.image = image;
        this.meanings = meanings;
        this.voice = voice;
        this.level = level;
        this.user_learned = user_learned;
    }
}
exports.default = CreateVocalDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], CreateVocalDto.prototype, "word", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => PhoneticDto),
    __metadata("design:type", Object)
], CreateVocalDto.prototype, "phonetic", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], CreateVocalDto.prototype, "image", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => MeaningsDto),
    __metadata("design:type", Object)
], CreateVocalDto.prototype, "meanings", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", Object)
], CreateVocalDto.prototype, "voice", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Object)
], CreateVocalDto.prototype, "user_learned", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.IsEnum)(['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'IELTS', 'TOEIC', 'TOEFL', 'General']),
    __metadata("design:type", Object)
], CreateVocalDto.prototype, "level", void 0);
