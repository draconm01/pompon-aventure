'use strict';
// Exact integrity and synchronized resources, independent of the runtime player.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const read=p=>fs.readFileSync(p);
const json=p=>JSON.parse(read(p).toString('utf8'));
module.exports={id:'12',title:'Banque audio préenregistrée : inventaire, intégrité, copies',browser:false,async run(t,ctx){
 const dirs=[path.join(ctx.root,'docs','audio'),path.join(ctx.root,'app','www','audio'),path.join(ctx.root,'app','android','app','src','main','assets','public','audio')];
 const dir=dirs[0];
 let corpus, manifest;
 await t('Chaque texte du corpus possède un unique MP3 décodé et vérifié par empreinte',()=>{
  const bytes=read(path.join(dir,'corpus.json')); corpus=JSON.parse(bytes.toString('utf8'));
  manifest=json(path.join(dir,'audio-build-manifest.json'));
  assert.equal(manifest.format,'pompon-audio-build-v1');
  assert.equal(manifest.corpusSha256,sha(bytes));
  assert.equal(manifest.modelRevision,'cf910fb59f1d79ab3b625a63993a108751c6c25d');
  assert.equal(manifest.modelSha256,'b1d946fd68d0347155fa59bce0a018924abbef3c1561181db45ca463d83963ef');
  const clips=new Map(manifest.clips.map(c=>[c.id,c]));
  assert.equal(clips.size,manifest.clips.length);
  assert.equal(clips.size,corpus.length);
  const ids=new Set();
  for(const entry of corpus){
   assert.match(entry.id,/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/);
   assert.ok(!ids.has(entry.id),'duplicate '+entry.id);ids.add(entry.id);
   const clip=clips.get(entry.id);assert.ok(clip,'missing '+entry.id);
   assert.equal(clip.text,entry.text);assert.equal(clip.role,entry.role);assert.equal(clip.spokenText,entry.spokenText||entry.text);
   assert.equal(clip.file,entry.id+'.mp3');
   assert.ok(clip.durationSec>=.1&&clip.durationSec<=180&&clip.rms>100,entry.id);
   const data=read(path.join(dir,clip.file));assert.equal(data.length,clip.bytes,entry.id);
   assert.equal(sha(data),clip.sha256,entry.id);
   assert.ok((data[0]===0xff&&(data[1]&0xe0)===0xe0)||data.subarray(0,3).toString()==='ID3','MP3 header '+entry.id);
  }
  assert.deepEqual(fs.readdirSync(dir).filter(f=>f.endsWith('.mp3')).sort(),[...ids].map(id=>id+'.mp3').sort());
 });
 await t('Les effets et notes WAV sont locaux et ne sont pas muets',()=>{
  const names=fs.readdirSync(dir).filter(f=>f.endsWith('.wav'));assert.ok(names.length>=21);
  for(const f of names){const b=read(path.join(dir,f));assert.equal(b.subarray(0,4).toString(),'RIFF',f);assert.equal(b.subarray(8,12).toString(),'WAVE',f);assert.ok(b.length>100,f);}
 });
 await t('Les trois banques audio sont identiques, sans fichiers temporaires ni exécutable',()=>{
  const names=fs.readdirSync(dir).sort();
  for(const f of names){assert.ok(/\.(mp3|wav|json|md)$/i.test(f)&&!f.includes('.tmp.'),'unexpected '+f);}
  for(const other of dirs.slice(1)){
   assert.deepEqual(fs.readdirSync(other).sort(),names);
   for(const f of names)assert.equal(sha(read(path.join(other,f))),sha(read(path.join(dir,f))),f);
  }
 });
 await t('Aucune synthèse de voix dynamique ou API vocale dans le HTML livré',()=>{
  const html=ctx.targetHtml();assert.doesNotMatch(html,/\bSpeechSynthesisUtterance\b|\bspeechSynthesis\s*\.|\.PomponVoice\s*\.|texttospeech\.googleapis/);
 });
}};