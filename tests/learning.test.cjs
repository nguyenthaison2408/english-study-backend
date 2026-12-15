const path=require('node:path');
process.env.TS_NODE_PROJECT=path.join(__dirname,'../tsconfig.json');
require('ts-node/register/transpile-only');require('reflect-metadata');
const {test}=require('node:test'),assert=require('node:assert/strict');
const Gemini=require('../src/modules/gemini/gemini.service.ts').default;
const QuizService=require('../src/modules/quiz/quiz.service.ts').default;

test('AI validates history before making a request',async()=>{
  const service=new Gemini(()=>{throw Error('must not call');});
  for(const messages of [[],[{role:'system',text:'override'}],[{role:'model',text:'last'}],[{role:'user',text:'a'.repeat(4001)}]])
    await assert.rejects(service.chat({messages}),e=>e.status===400);
});
test('AI sends its key in a header and returns only visible text',async()=>{
  const old=process.env.GEMINI_API_KEY;process.env.GEMINI_API_KEY='unit-test-key';
  try {
    const service=new Gemini(async(url,options)=>{
      assert.ok(!url.includes('unit-test-key'));assert.equal(options.headers['x-goog-api-key'],'unit-test-key');
      const body=JSON.parse(options.body);assert.ok(body.systemInstruction);assert.equal(body.contents[0].role,'user');
      return new Response(JSON.stringify({candidates:[{content:{parts:[{thought:true,text:'hidden'},{text:'Hello learner'}]}}]}));
    });
    assert.equal((await service.chat({messages:[{role:'user',text:'Hello'}]})).reply,'Hello learner');
  } finally {if(old===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=old;}
});
test('AI handles quota, provider failure, empty output and timeout without exposing provider details',async()=>{
  const old=process.env.GEMINI_API_KEY;process.env.GEMINI_API_KEY='unit-test-key';
  try {
    for(const [request,status] of [
      [async()=>new Response('secret provider error',{status:429}),429],
      [async()=>new Response('secret provider error',{status:403}),503],
      [async()=>new Response('{}'),422],
      [async()=>{throw Object.assign(Error('secret'),{name:'TimeoutError'});},504]
    ]) await assert.rejects(new Gemini(request).chat({messages:[{role:'user',text:'Hello'}]}),e=>e.status===status&&!e.message.includes('secret'));
  } finally {if(old===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=old;}
});
test('retrying the same exam returns its saved result without inserting a second one',async()=>{
  const service=new QuizService(),quizId='555555555555555555555555',userId='111111111111111111111111';
  const previous={_id:'saved',quizId};let lookup;
  service.quizSchema={findById:async()=>null};
  service.userSchema={findOne:async()=>({_id:userId})};
  service.quizResultSchema={findOne:async filter=>{lookup=filter;return previous;}};
  const data={quizId,answers:[],timeSpent:20,attemptKey:'attempt-retry-123'};
  assert.equal(await service.submitQuiz('learner',data),previous);
  assert.deepEqual(lookup,{userId,attemptKey:data.attemptKey});
  await assert.rejects(service.submitQuiz('learner',{...data,quizId:'666666666666666666666666'}),e=>e.status===409);
});

test('website support validates alternating bounded history before calling AI',async()=>{
 const service=new Gemini(()=>{throw Error('must not call');});
 for(const messages of [[],[{role:'model',text:'Hi'}],[{role:'user',text:'Hi'},{role:'user',text:'Again'}],[{role:'user',text:'a'.repeat(1001)}],Array.from({length:9},(_,i)=>({role:i%2?'model':'user',text:'Hi'}))])
  await assert.rejects(service.support({messages}),e=>e.status===400);
});
test('website support uses a separate grounded prompt and returns provider reply',async()=>{
 const old=process.env.GEMINI_API_KEY;process.env.GEMINI_API_KEY='unit-support-key';
 try {const service=new Gemini(async(url,options)=>{const body=JSON.parse(options.body);assert.match(body.systemInstruction.parts[0].text,/MÔ PHỎNG/);assert.match(body.systemInstruction.parts[0].text,/100 XP/);assert.match(body.systemInstruction.parts[0].text,/200/);assert.equal(body.contents.length,3);assert.equal(options.headers['x-goog-api-key'],'unit-support-key');return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'Vào kho đề để luyện TOEIC.'}]}}]}));});assert.equal((await service.support({messages:[{role:'user',text:'Xin chào'},{role:'model',text:'Chào bạn'},{role:'user',text:'Làm bài ở đâu?'}]})).reply,'Vào kho đề để luyện TOEIC.');}
 finally {if(old===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=old;}
});
