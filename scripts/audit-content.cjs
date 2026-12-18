const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
function inspect(quizzes,{localAssets=false}={}) {
  const issues=[];const fingerprints=new Map();let questions=0;
  for(const quiz of quizzes){
    const id=String(quiz._id||quiz.title), report=(code,index)=>issues.push({quiz:id,code,...(index===undefined?{}:{question:index+1})});
    if(!Array.isArray(quiz.questions)||!quiz.questions.length){report('EMPTY_QUIZ');continue;}
    if(!Number.isFinite(quiz.timeLimit)||quiz.timeLimit<=0)report('INVALID_DURATION');
    if(quiz.totalQuestions!==quiz.questions.length)report('QUESTION_COUNT_MISMATCH');
    if(quiz.part===0&&quiz.questions.length!==200)report('FULL_TEST_REQUIRES_200');
    if(quiz.part===0&&quiz.questions.length===200){
      const sections=[[0,6],[6,31],[31,70],[70,100],[100,130],[130,146],[146,200]];
      sections.forEach(([start,end],partIndex)=>quiz.questions.slice(start,end).forEach((q,j)=>{
        if(q.options?.length!==(partIndex===1?3:4))report('FULL_INVALID_OPTION_COUNT',start+j);
        if(partIndex===0&&!q.questionImage)report('FULL_PART1_MISSING_IMAGE',start+j);
        if(partIndex<4&&!q.questionAudio&&!quiz.audio)report('FULL_MISSING_LISTENING_AUDIO',start+j);
      }));
      for(const[start,end]of [[31,70],[70,100]])for(let i=start;i<end;i+=3){
        if(new Set(quiz.questions.slice(i,i+3).map(q=>q.questionAudio)).size!==1)report('FULL_INCOMPLETE_LISTENING_GROUP',i);
      }
    }
    if([3,4].includes(quiz.part)&&quiz.questions.length%3)report('INCOMPLETE_LISTENING_GROUP');
    if(quiz.part===6&&quiz.questions.length%4)report('INCOMPLETE_READING_GROUP');
    const assets=new Set(quiz.audio?[quiz.audio]:[]);const ids=new Set();
    quiz.questions.forEach((q,i)=>{
      questions++;
      const text=Array.isArray(q.questionText)?q.questionText.join('\n'):q.questionText;
      if(typeof text!=='string'||!text.trim())report('MISSING_PROMPT',i);
      if(q._id){const qid=String(q._id);if(ids.has(qid))report('DUPLICATE_QUESTION_ID',i);ids.add(qid);}
      if(!Array.isArray(q.options)||q.options.length<2||q.options.length>4||q.options.some(o=>typeof o.text!=='string'||!o.text.trim()))report('INVALID_OPTIONS',i);
      else {
        const key=String(q.correctAnswer||'').trim().replace(/^\(([A-D])\)$/i,'$1').toLowerCase();
        if(!['a','b','c','d'].slice(0,q.options.length).includes(key)&&!q.options.some(o=>o.text.trim().toLowerCase()===key))report('INVALID_ANSWER',i);
        if(new Set(q.options.map(o=>o.text.trim().toLowerCase())).size!==q.options.length)report('DUPLICATE_OPTIONS',i);
      }
      if(!q.explanation?.trim())report('MISSING_EXPLANATION',i);
      if(!Number.isFinite(q.point)||q.point<=0)report('INVALID_POINTS',i);
      if(quiz.part===1&&!q.questionImage)report('MISSING_IMAGE',i);
      if([1,2,3,4].includes(quiz.part)&&!quiz.audio&&!q.questionAudio)report('MISSING_AUDIO',i);
      if(q.questionImage)assets.add(q.questionImage);if(q.questionAudio)assets.add(q.questionAudio);
      const fingerprint=JSON.stringify([text,q.options,q.questionImage||'',q.questionAudio||'',quiz.audio||'']);
      if(fingerprints.has(fingerprint))report('DUPLICATE_CONTENT',i);else fingerprints.set(fingerprint,true);
    });
    if(localAssets)for(const asset of assets){
      if(!asset.startsWith('{{ASSET_BASE_URL}}/')){report('NONLOCAL_DEMO_ASSET');continue;}
      const name=asset.slice('{{ASSET_BASE_URL}}/'.length);
      if(!/^[a-z0-9-]+\.(svg|wav|mp3)$/.test(name)||!fs.existsSync(path.join(root,'public/demo-assets',name)))report('MISSING_LOCAL_ASSET');
      else if(name.endsWith('.mp3')){const mp3=fs.readFileSync(path.join(root,'public/demo-assets',name));if(mp3.length<1000||!(mp3.toString('ascii',0,3)==='ID3'||(mp3[0]===255&&(mp3[1]&224)===224)))report('INVALID_MP3');}
      else if(name.endsWith('.wav')){const wav=fs.readFileSync(path.join(root,'public/demo-assets',name));if(wav.length<1000||wav.toString('ascii',0,4)!=='RIFF')report('INVALID_WAV');}
    }
  }
  return {quizzes:quizzes.length,questions,issues};
}
module.exports={inspect};
if(require.main===module)(async()=>{
  if(process.argv.includes('--database')) {
    // Explicit read-only mode: never prints connection strings or reads user/payment collections.
    require('dotenv').config({path:path.join(root,'.env'),quiet:true});
    const uri=process.env.CONTENT_AUDIT_MONGODB_URI||process.env.MONGODB_URI;
    if(!uri)throw Error('Set CONTENT_AUDIT_MONGODB_URI or MONGODB_URI');
    const {MongoClient}=require('mongoose').mongo,client=new MongoClient(uri,{serverSelectionTimeoutMS:15000});
    try{await client.connect();const rows=await client.db().collection('quizzes').find({},{projection:{title:1,part:1,timeLimit:1,totalQuestions:1,audio:1,questions:1}}).maxTimeMS(20000).toArray();
      console.log(JSON.stringify({mode:'read-only educational content audit',...inspect(rows)},null,2));
    }finally{await client.close();}
  }else {
    const data=JSON.parse(fs.readFileSync(path.join(root,'data/demo-content.json'),'utf8'));
    const report=inspect(data.quizzes,{localAssets:true});console.log(JSON.stringify({dataset:data.datasetId,...report},null,2));
    if(report.issues.length)process.exitCode=1;
  }
})().catch(error=>{console.error('Content audit failed ('+error.name+', '+(typeof error.code==='string'&&/^[A-Z_]+$/.test(error.code)?error.code:'unknown')+'). Check database connectivity/configuration; no data was modified.');process.exitCode=1;});
