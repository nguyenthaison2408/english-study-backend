const path=require('node:path');process.env.TS_NODE_PROJECT=path.join(__dirname,'../tsconfig.json');
require('ts-node/register/transpile-only');require('reflect-metadata');
const {test}=require('node:test'),assert=require('node:assert/strict');
const {detectFile,ownedAttachments}=require('../src/modules/attachments/attachment.service.ts');
const Attachment=require('../src/modules/attachments/attachment.model.ts').default;
test('attachment validation rejects executable or mislabeled content',()=>{
 for(const [name,bytes]of [['x.svg','<svg/>'],['x.html','<script/>'],['x.png','not a png'],['x.pdf','not a pdf'],['x.txt','a\0b']])assert.throws(()=>detectFile(name,Buffer.from(bytes)),e=>e.status===415);
 assert.equal(detectFile('notes.txt',Buffer.from('Since + starting point.')),'text/plain');
 assert.equal(detectFile('notes.pdf',Buffer.from('%PDF-1.4\n')),'application/pdf');
});
test('attachment IDs must be unique, valid, and limited to three',async()=>{
 const id='111111111111111111111111';
 for(const ids of [['invalid'],[id,id],[id,'222222222222222222222222','333333333333333333333333','444444444444444444444444'],{}])await assert.rejects(ownedAttachments(ids,'owner','post'),e=>e.status===400);
});
test('private attachment resolution always binds owner, scope and recipient',async()=>{
 const original=Attachment.find,id='111111111111111111111111';let query;
 Attachment.find=async filter=>{query=filter;return[{_id:id,name:'private.txt',mime:'text/plain',size:5}];};
 try{const files=await ownedAttachments([id],'sender','chat','recipient');assert.equal(query.owner,'sender');assert.equal(query.scope,'chat');assert.equal(query.recipient,'recipient');assert.equal(files[0].id,id);}finally{Attachment.find=original;}
});
test('missing or inaccessible attachments cannot be claimed by a post',async()=>{
 const original=Attachment.find;Attachment.find=async()=>[];
 try{await assert.rejects(ownedAttachments(['111111111111111111111111'],'stranger','post'),e=>e.status===403);}finally{Attachment.find=original;}
});
