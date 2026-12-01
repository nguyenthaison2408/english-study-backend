import { Schema, model } from 'mongoose';
const schema = new Schema({
  name: {type: String, required: true, trim: true, maxlength: 80},
  email: {type: String, required: true, trim: true, lowercase: true, maxlength: 200},
  message: {type: String, required: true, trim: true, maxlength: 3000},
  status: {type: String, enum: ['new', 'read', 'resolved'], default: 'new', index: true},
}, {timestamps: true, collection: 'contact_messages'});
export default model('ContactMessage', schema);
