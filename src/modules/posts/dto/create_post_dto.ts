import { IsString, IsNotEmpty, IsOptional, IsArray, ArrayMaxSize, IsMongoId } from 'class-validator';

export default class CreatePostDto {
    @IsOptional() @IsArray() @ArrayMaxSize(3) @IsMongoId({each:true})
    public attachments?: string[];
    @IsString()
    public content: string | undefined;

    @IsString()
    public title: string | undefined;


    @IsString()
    public image: string | undefined;
}