const path = require('node:path');
process.env.TS_NODE_PROJECT = path.join(__dirname, '../tsconfig.json');
process.env.JWT_TOKEN_SECRET = 'local-regression-test-secret-only-123456789';
require('ts-node/register/transpile-only');
require('reflect-metadata');
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const load = p => require('../src/' + p).default;
const User = load('modules/users/user.model.ts');
const Quiz = load('modules/quiz/quiz.model.ts');
const Result = load('modules/quiz/quiz_result.model.ts');
const Order = load('modules/vnpay/payment-order.model.ts');
const Transaction = load('modules/vnpay/transaction.model.ts');
const QuizService = load('modules/quiz/quiz.service.ts');
const PaymentController = load('modules/vnpay/vnpay.controller.ts');
const student = {_id:'111111111111111111111111', userId:'222222222222222222222222',role:'user'};
const admin = {_id:'333333333333333333333333',userId:'444444444444444444444444',role:'admin'};
const qid='555555555555555555555555', questionId='666666666666666666666666';
function query(value) {
  const result = Promise.resolve(value);
  for (const name of ['select','session','sort','populate','limit','lean','exec']) result[name] = () => result;
  return result;
}
const originalFindUser=User.findOne;
let server, url;
before(async () => {
  User.findOne = filter => query([student,admin].find(u => u.userId===filter.userId) || null);
  const app=express(); app.use(express.json());
  for (const file of ['users/user','quiz/quiz','vocal/vocal','dashboard/dashboard','vnpay/vnpay','gemini/gemini']) {
    const Route=load('modules/'+file+'.route.ts'); app.use(new Route().router);
  }
  app.use((error,req,res,next)=>res.status(error.status||500).json({message:error.message}));
  server=app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
  url=`http://127.0.0.1:${server.address().port}`;
});
after(async () => {User.findOne=originalFindUser;server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
async function request(method, route, actor, body={}) {
  const headers={'Content-Type':'application/json'};
  if(actor) headers['x-auth-token']=jwt.sign({id:actor.userId},process.env.JWT_TOKEN_SECRET);
  return fetch(url+route,{method,headers,...(method==='GET'?{}:{body:JSON.stringify(body)})});
}
test('anonymous callers cannot create admins, mutate vocabulary or read financial data',async()=>{
  for(const [method,route] of [['POST','/api/users/admin/register'],['POST','/api/vocals'],['PUT','/api/vocals/'+qid],['DELETE','/api/vocals/'+qid],['GET','/api/vnpay/transactions'],['GET','/api/dashboard/stats'],['POST','/api/gemini/explain']]) {
    assert.equal((await request(method,route)).status,401,method+' '+route);
  }
});
test('ordinary students cannot use admin APIs or change another account',async()=>{
  for(const [method,route] of [['POST','/api/users/admin/register'],['POST','/api/quizzes'],['PUT','/api/quizzes/'+qid],['DELETE','/api/quizzes/'+qid],['POST','/api/vocals'],['GET','/api/users/paging'],['GET','/api/vnpay/transactions'],['GET','/api/dashboard/stats'],['PUT','/api/users/'+admin._id],['POST','/api/users/'+student._id+'/xp']]) {
    assert.equal((await request(method,route,student)).status,403,route);
  }
});
test('registration rejects missing required fields without creating a user',async()=>{
  assert.equal((await request('POST','/api/users',null,{email:'x@example.invalid'})).status,400);
});
test('deleted user tokens are rejected',async()=>{
  assert.equal((await request('GET','/api/users', {userId:'777777777777777777777777'})).status,401);
});
test('user serialization excludes password hashes even after explicit selection',()=>{
  const user=new User({...student,email:'test@example.invalid',password:'HASH',vocabularyRewards:['internal']});
  assert.equal(user.toJSON().password,undefined);assert.equal(user.toJSON().vocabularyRewards,undefined);
  assert.equal(User.schema.path('password').options.select,false);
});
test('VIP detail and submission cannot bypass payment; free detail hides answer keys',async()=>{
  const previous=Quiz.findById;
  const quiz=new Quiz({_id:qid,title:'Exam',part:1,vip:'1',userPay:[],timeLimit:10,
    questions:[{_id:questionId,questionText:['Question'],correctAnswer:'A',explanation:'Secret',options:[{text:'A'},{text:'B'}]}]});
  Quiz.findById=()=>query(quiz);
  try {
    assert.equal((await request('GET','/api/quizzes/'+qid,student)).status,403);
    await assert.rejects(new QuizService().submitQuiz(student.userId,{quizId:qid,answers:[],timeSpent:1}),e=>e.status===403);
    quiz.vip='0';
    const response=await request('GET','/api/quizzes/'+qid,student);assert.equal(response.status,200);
    const data=await response.json();assert.equal(data.questions[0].correctAnswer,undefined);assert.equal(data.questions[0].explanation,undefined);assert.equal(data.userPay,undefined);
    const adminResponse=await request('GET','/api/quizzes/'+qid,admin);
    assert.equal((await adminResponse.json()).questions[0].correctAnswer,'A');
  } finally {Quiz.findById=previous;}
});
test('quiz validation preserves IDs and sets Full Test and VIP fields',()=>{
  const service=new QuizService();
  const dto={title:'Full',part:0,timeLimit:120,vip:'1',price:75000,questions:[{_id:questionId,questionText:['q'],options:[{text:'A'},{text:'B'}],correctAnswer:'A'}]};
  const built=service.buildData(dto);
  assert.equal(String(built.questions[0]._id),questionId);assert.equal(built.type,'FULL_TEST');assert.equal(built.vip,'1');assert.equal(built.price,75000);
  assert.throws(()=>service.buildData({...dto,timeLimit:-1}),e=>e.status===400);
  assert.throws(()=>service.buildData({...dto,questions:[{...dto.questions[0],correctAnswer:'Z'}]}),e=>e.status===400);
});
test('editing a quiz archives previous content for existing results',async()=>{
  const service=new QuizService();let archived,data;
  const old={_id:qid,title:'Before',questions:[{_id:questionId,questionText:['old']}],vip:'1'};
  service.quizSchema={findById:()=>query(old),findByIdAndUpdate:(id,update)=>{data=update.$set;return query(update.$set);}};
  service.quizResultSchema={updateMany:async(filter,update)=>{archived=update.$set.quizSnapshot;}};
  await service.updateQuiz(qid,{title:'After',part:1,level:'Easy',timeLimit:10,questions:[{questionText:['new'],options:[{text:'A'},{text:'B'}],correctAnswer:'A'}]});
  assert.equal(archived.title,'Before');assert.equal(archived.questions[0].questionText[0],'old');assert.equal(String(data.questions[0]._id),questionId);
});
test('result access enforces ownership and returns immutable exam snapshot',async()=>{
  const service=new QuizService();
  service.quizResultSchema={findById:()=>query({userId:student._id,quizSnapshot:{title:'Original',questions:[]}})};
  await assert.rejects(service.getQuizResultById(qid,{id:'someone-else',_id:admin._id,role:'user'}),e=>e.status===403);
  assert.equal((await service.getQuizResultById(qid,{id:student.userId,_id:student._id})).quizId.title,'Original');
});
test('submission saves canonical Mongo user ID and normalizes answer labels',async()=>{
const mongoose=require('mongoose'),progress=require('../src/modules/progress/progress.ts');
 const originals=[mongoose.startSession,progress.awardXP,progress.notifyProgress];
 mongoose.startSession=async()=>({withTransaction:async fn=>fn(),endSession:async()=>{}});
 progress.awardXP=async()=>0;progress.notifyProgress=async()=>{};
 try {
  const service=new QuizService();let saved;
  service.quizSchema={findById:()=>query({_id:qid,title:'Exam',vip:'0',timeLimit:10,questions:[{_id:questionId,correctAnswer:'(A)',point:1}]})};
  service.userSchema={findOne:()=>query(student)};
  service.quizResultSchema=class{constructor(data){saved=data;}async save(){return saved;}};
  await service.submitQuiz(student.userId,{quizId:qid,timeSpent:3,answers:[{questionId,selectedOption:'A'}]});
  assert.equal(saved.userId,student._id);assert.equal(saved.score,1);assert.equal(saved.quizSnapshot.title,'Exam');
  await assert.rejects(service.submitQuiz(student.userId,{quizId:qid,timeSpent:-1,answers:[]}),e=>e.status===400);
} finally {[mongoose.startSession,progress.awardXP,progress.notifyProgress]=originals;}
});
test('post updates whitelist fields and restrict by author in database query',async()=>{
  const Post=load('modules/posts/post.model.ts');const original=Post.findOneAndUpdate;let filter,update;
  Post.findOneAndUpdate=(f,u)=>{filter=f;update=u;return query(null);};
  try {
    await assert.rejects(new (load('modules/posts/post.service.ts'))().updatePost(qid,{content:'edited',user:admin.userId},student.userId));
    assert.equal(filter.user,student.userId);assert.equal(update.$set.user,undefined);
  }finally{Post.findOneAndUpdate=original;}
});
test('payment creation ignores client price and identity and stores a server-owned order',async()=>{
  const originals=[Quiz.findById,Order.create];let saved,payload,body;
  Quiz.findById=()=>query({vip:'1',price:75000,userPay:[]});Order.create=async data=>{saved=data;};
  const controller=new PaymentController();controller.vnPayService={createPaymentUrl:async data=>{payload=data;return 'https://payment.example.invalid';}};
  try {
    await controller.createQrVnPay({body:{quizId:qid,amount:1,orderInfo:'userId:attacker|quizId:other'},user:{id:student.userId},ip:'127.0.0.1'},
      {status(){return this;},json(data){body=data;}},e=>{throw e;});
    assert.equal(saved.userId,student.userId);assert.equal(saved.quizId,qid);assert.equal(saved.amount,75000);
    assert.equal(payload.amount,75000);assert(!payload.orderInfo.includes('attacker'));assert.equal(body.success,true);
  }finally{[Quiz.findById,Order.create]=originals;}
});
test('settlement rejects bad signatures and mismatched amounts before granting access',async()=>{
  const controller=new PaymentController();controller.vnPayService={verifyReturnUrl:()=>({isVerified:false,isSuccess:true})};
  await assert.rejects(controller.settle({}),e=>e.status===400);
  const original=Order.findOne;Order.findOne=()=>query({amount:75000});
  controller.vnPayService={verifyReturnUrl:()=>({isVerified:true,isSuccess:true})};
  try {await assert.rejects(controller.settle({vnp_TxnRef:'ref',vnp_TransactionStatus:'00',vnp_Amount:'100'}),e=>e.status===400);}
  finally{Order.findOne=original;}
});
test('callback replay unlocks and records only once and Full Test uses correct route',async()=>{
  const originals=[Order.findOne,Order.updateOne,Transaction.updateOne,Quiz.findById,Quiz.updateOne,mongoose.startSession];
  const order={_id:qid,txnRef:'ref',userId:student.userId,quizId:qid,amount:75000,status:'pending'};
  let transactions=0,unlocks=0,sessionOptions,redirect;
  Order.findOne=()=>query(order);Order.updateOne=async()=>{order.status='success';};
  Transaction.updateOne=async(f,u,options)=>{transactions++;sessionOptions=options;};
  Quiz.findById=()=>query({part:0});Quiz.updateOne=async()=>{unlocks++;};
  const session={withTransaction:async fn=>fn(),endSession:async()=>{}};mongoose.startSession=async()=>session;
  const controller=new PaymentController();controller.vnPayService={verifyReturnUrl:()=>({isVerified:true,isSuccess:true})};
  const params={vnp_TxnRef:'ref',vnp_TransactionStatus:'00',vnp_Amount:'7500000',vnp_OrderInfo:'userId:attacker'};
  try {
    await controller.settle(params);await controller.handlePaymentCallback({query:params},{redirect(url){redirect=url;}});
    assert.equal(transactions,1);assert.equal(unlocks,1);assert.equal(sessionOptions.session,session);
    assert(redirect.endsWith('/test-full/'+qid));
  }finally{[Order.findOne,Order.updateOne,Transaction.updateOne,Quiz.findById,Quiz.updateOne,mongoose.startSession]=originals;}
});
test('learning updates one user atomically and does not award XP repeatedly',async()=>{
  const Vocal=load('modules/vocal/vocal.model.ts');const Service=load('modules/vocal/vocal.service.ts');
  const originals=[Vocal.findById,Vocal.findOneAndUpdate,User.findOneAndUpdate,User.exists,mongoose.startSession,User.findOne];
  User.findOne=()=>query({...student,xpPoints:0});
  let learned=false, rewarded=false,awards=0,learnFilter,rewardFilter;
  Vocal.findById=()=>query({word:'apple'});
  Vocal.findOneAndUpdate=async(filter,update)=>{learnFilter=filter;assert.deepEqual(update,{$addToSet:{user_learned:student.userId}});if(learned)return null;learned=true;return {};};
  User.findOneAndUpdate=async(filter)=>{rewardFilter=filter;if(rewarded)return null;rewarded=true;awards++;return {...student,xpPoints:1};};
  User.exists=()=>query(student);
  mongoose.startSession=async()=>({withTransaction:async fn=>fn(),endSession:async()=>{}});
  try {
    const service=new Service();assert.equal((await service.learn(qid,student.userId,'apple')).awardedXP,1);
    assert.equal((await service.learn(qid,student.userId,'apple')).awardedXP,0);
    learned=false;assert.equal((await service.learn(qid,student.userId,'apple')).awardedXP,0);
    assert.equal(awards,1);assert.equal(learnFilter.user_learned.$ne,student.userId);assert.equal(rewardFilter.vocabularyRewards.$ne,qid);
    await assert.rejects(service.learn(qid,student.userId,'wrong'),e=>e.status===400);
  }finally{[Vocal.findById,Vocal.findOneAndUpdate,User.findOneAndUpdate,User.exists,mongoose.startSession,User.findOne]=originals;}
});

test('Socket.IO rejects anonymous transport and ignores forged message events',async()=>{
  const {createServer}=require('node:http');
  const {io}=require('socket.io-client');
  const socketService=load('core/socket/socket.ts');
  const http=createServer();socketService.initialize(http);
  http.listen(0,'127.0.0.1');await new Promise(resolve=>http.once('listening',resolve));
  const address=`http://127.0.0.1:${http.address().port}`;
  const anonymous=io(address,{transports:['websocket'],reconnection:false});
  const clients=[anonymous];
  try {
    const error=await new Promise((resolve,reject)=>{
      anonymous.once('connect_error',resolve);anonymous.once('connect',()=>reject(new Error('Anonymous socket connected')));
    });
    assert.match(error.message,/Authentication/);
    for(const actor of [student,admin]) {
      const client=io(address,{transports:['websocket'],reconnection:false,
        auth:{token:jwt.sign({id:actor.userId},process.env.JWT_TOKEN_SECRET)}});
      clients.push(client);
      await new Promise((resolve,reject)=>{client.once('connect',resolve);client.once('connect_error',reject);});
    }
    let delivered=0;
    clients[2].on('message:receive',()=>delivered++);
    clients[1].emit('message:send',{from:admin.userId,to:admin.userId,message:'forged',chatId:qid});
    await new Promise(resolve=>setTimeout(resolve,80));
    assert.equal(delivered,0);
    socketService.emitToUser(admin.userId,'message:receive',{from:student.userId,message:'saved'});
    await new Promise(resolve=>clients[2].once('message:receive',resolve));
    assert.equal(delivered,1);
  } finally {
    clients.forEach(c=>c.disconnect());
    await new Promise(resolve=>socketService.getIO().close(resolve));
  }
});
