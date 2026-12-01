const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..');
require('dotenv').config({path:path.join(root,'.env'),quiet:true});
const mongoose=require('mongoose'),{inspect}=require('./audit-content.cjs');
const data=JSON.parse(fs.readFileSync(path.join(root,'data/demo-content.json'),'utf8'));
const id=key=>new mongoose.Types.ObjectId(crypto.createHash('sha256').update(data.datasetId+':'+key).digest('hex').slice(0,24));
(async()=>{
  const uri=process.env.DEMO_MONGODB_URI;
  if(!uri)throw Error('Set DEMO_MONGODB_URI to an isolated demo database; MONGODB_URI is never used by this script.');
  const parsed=new URL(uri),dbName=decodeURIComponent(parsed.pathname.slice(1));
  if(!/^doan4_demo(?:_[a-zA-Z0-9]+)*$/.test(dbName))throw Error('Database name must be doan4_demo or doan4_demo_<suffix>.');
  const base=(process.env.DEMO_ASSET_BASE_URL||'').replace(/\/$/,'');
  if(!/^https?:\/\/[^\s]+\/demo-assets$/.test(base))throw Error('Set DEMO_ASSET_BASE_URL to https://<backend-host>/demo-assets.');
  if(inspect(data.quizzes,{localAssets:true}).issues.length)throw Error('Demo content audit must pass before seeding.');
  const adminEmail=process.env.DEMO_ADMIN_EMAIL,password=process.env.DEMO_ADMIN_PASSWORD;
  if(adminEmail&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)||!password||password.length<12))throw Error('Demo admin requires a valid email and a private password of at least 12 characters.');
  try {
    await mongoose.connect(uri,{serverSelectionTimeoutMS:15000});
    if(mongoose.connection.name!==dbName)throw Error('Database guard failed');
    const collection=mongoose.connection.collection('quizzes');
    const rows=data.quizzes.map(quiz=>({...JSON.parse(JSON.stringify(quiz).replaceAll('{{ASSET_BASE_URL}}',base)),_id:id('part-'+quiz.part),datasetId:data.datasetId,
      questions:quiz.questions.map((q,i)=>({...JSON.parse(JSON.stringify(q).replaceAll('{{ASSET_BASE_URL}}',base)),_id:id('part-'+quiz.part+'-q-'+i)}))}));
    for(const row of rows){const existing=await collection.findOne({_id:row._id},{projection:{datasetId:1}});if(existing&&existing.datasetId!==data.datasetId)throw Error('An existing record has a conflicting ID. No overwrite is allowed.');}
    await collection.bulkWrite(rows.map(row=>({updateOne:{filter:{_id:row._id},update:{$set:{...row,updatedAt:new Date()},$setOnInsert:{createdAt:new Date(),userPay:[]}},upsert:true}})));
    if(adminEmail){
      process.env.TS_NODE_PROJECT=path.join(root,'tsconfig.json');require('ts-node/register/transpile-only');
      const User=require('../src/modules/users/user.model.ts').default;
      const existing=await User.findOne({email:adminEmail.toLowerCase()});
      if(existing&&existing.userId!=='ths-demo-admin')throw Error('Existing email belongs to another account; role/password unchanged.');
      await User.updateOne({userId:'ths-demo-admin'},{$setOnInsert:{email:adminEmail.toLowerCase(),name:'Quản trị demo',password:await require('bcryptjs').hash(password,12),role:'admin'}},{upsert:true});
    }
    console.log(JSON.stringify({dataset:data.datasetId,quizzes:rows.length,questions:rows.reduce((n,q)=>n+q.questions.length,0),note:'Demo only; no payment credentials or real payment records created.'}));
  }finally{await mongoose.disconnect();}
})().catch(error=>{console.error(error.message.startsWith('Set ')||error.message.startsWith('Database ')||error.message.startsWith('Demo ')||error.message.startsWith('Existing ')||error.message.startsWith('An existing ')?error.message:'Demo seed failed; inspect connectivity and configuration.');process.exitCode=1;});
