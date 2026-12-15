import { AttachmentMeta } from '../attachments/attachment.model';
export interface IChat {
    user1: string;
    user2: string;
    start_date: Date;
    recent_date: Date;
    messages: IMessages[];
}
export interface IMessages {
    attachments?: AttachmentMeta[];
    from: string;
    to: string;
    read: boolean;
    text: string;
    date: Date;
    show_on_from: boolean;
    show_on_to: boolean;
}