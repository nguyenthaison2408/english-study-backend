const path = require('node:path');
process.env.TS_NODE_PROJECT = path.join(__dirname, '../tsconfig.json');
require('ts-node/register/transpile-only');
require('reflect-metadata');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const QuizService = require('../src/modules/quiz/quiz.service.ts').default;
const UserService = require('../src/modules/users/user.service.ts').default;
const quizId = '555555555555555555555555', questionId = '666666666666666666666666';
const question = {_id:questionId,questionText:['Look at the picture.'],options:[{text:'A person is reading.'},{text:'A desk is empty.'}],correctAnswer:'A person is reading.',point:1};
const sender = {_id:'111111111111111111111111',userId:'sender',friends:[]};
const receiver = {_id:'222222222222222222222222',userId:'receiver',friends:[]};

test('legacy quizzes with answer text grade letter selections correctly',async()=>{
const mongoose=require('mongoose'),progress=require('../src/modules/progress/progress.ts');
 const originals=[mongoose.startSession,progress.awardXP,progress.notifyProgress];
 mongoose.startSession=async()=>({withTransaction:async fn=>fn(),endSession:async()=>{}});
 progress.awardXP=async()=>0;progress.notifyProgress=async()=>{};
 try {
 const service = new QuizService(); let saved;
 service.quizSchema = {findById:async()=>({_id:quizId,title:'Legacy',vip:'0',timeLimit:10,questions:[question]})};
 service.userSchema = {findOne:async()=>sender};
 service.quizResultSchema = class {constructor(value){saved=value;}async save(){return saved;}};
 for(const selectedOption of ['A','(A)','a']) {
   await service.submitQuiz(sender.userId,{quizId,answers:[{questionId,selectedOption}],timeSpent:12});
   assert.equal(saved.score,1,selectedOption);assert.equal(saved.answers[0].isCorrect,true);
 }
 await service.submitQuiz(sender.userId,{quizId,answers:[{questionId,selectedOption:'B'}],timeSpent:12});
 assert.equal(saved.score,0);
 } finally {[mongoose.startSession,progress.awardXP,progress.notifyProgress]=originals;}
});

function friendship(status='rejected') {
 const service = new UserService();
 const row={_id:'333333333333333333333333',senderId:'sender',receiverId:'receiver',status,save:async()=>row};
 let created=0,deleted=0;
 service.userSchema={findOne:async filter=>filter.userId==='sender'?sender:receiver,findByIdAndUpdate:async()=>({})};
 service.friendRequestSchema={
  findOne:async filter=>filter.status ? (filter.status.$in.includes(row.status)?row:null) : row,
  findById:async()=>row,
  findOneAndUpdate:async(filter,update)=>{if(row.status!==filter.status)return null;Object.assign(row,update.$set);return row;},
  create:async()=>{created++;throw Object.assign(new Error('Duplicate directional friendship'),{code:11000});},
  findByIdAndDelete:async()=>{deleted++;return row;}
 };
 return {service,row,counts:()=>({created,deleted})};
}
test('resending a rejected invitation reuses the record instead of violating the unique index',async()=>{
 const {service,row,counts}=friendship();
 const sent=await service.sendFriendRequest('sender','receiver');
 assert.equal(sent._id,row._id);assert.equal(sent.status,'pending');assert.equal(counts().created,0);
});
test('a pending invitation cannot be sent a second time',async()=>{
 const {service}=friendship('pending');
 await assert.rejects(service.sendFriendRequest('sender','receiver'),e=>e.status===400);
});
test('accepted friendships cannot be rejected through an old invitation',async()=>{
 const {service,row}=friendship('accepted');
 await assert.rejects(service.rejectFriendRequest(String(row._id),'receiver'),e=>e.status===400);
 assert.equal(row.status,'accepted');
});
test('accepted friendships cannot be cancelled through an old invitation',async()=>{
 const {service,row,counts}=friendship('accepted');
 await assert.rejects(service.cancelFriendRequest(String(row._id),'sender'),e=>e.status===400);
 assert.equal(counts().deleted,0);
});
