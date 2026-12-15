import { IsNotEmpty, IsOptional, IsString, IsArray, ArrayMaxSize, IsMongoId } from "class-validator";

export default class SendMessageDto {
    @IsOptional() @IsArray() @ArrayMaxSize(3) @IsMongoId({each:true})
    public attachments?: string[];
    public chatId: string | undefined;
    
     @IsNotEmpty()
    public to: string | undefined;

    @IsOptional() @IsString()
    public text: string | undefined;
}