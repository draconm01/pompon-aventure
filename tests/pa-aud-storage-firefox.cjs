'use strict';
// PA-AUD-01/05: real Firefox, isolated profiles + loopback, no network.
const crypto=require('node:crypto'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {firefox}=require('playwright');
const HTML=fs.readFileSync(path.resolve(__dirname,'../docs/index.html'));
const key='pompon-aventure-v4-demo';
const raw=p=>p.evaluate(k=>localStorage.getItem(k),key);
const wait=(p,selector)=>p.locator(selector).waitFor({state:'visible',timeout:15000});
async function parent(p,button='#parentBtn',pin=null){
 await p.locator(button).click();await wait(p,'#gateInput');
 const gate=p.locator('[data-parent-gate] .modal-card p');
 let answer=pin;
 if(pin===null){const m=(await gate.innerText()).match(/(\d+)\s*[^\d\s]\s*(\d+)/);assert.ok(m);answer=String(Number(m[1])*Number(m[2]));}
 await p.locator('#gateInput').fill(answer);await p.locator('#gateGo').click();await wait(p,'#backupExport');
}
async function download(p){
 const pending=p.waitForEvent('download');await p.locator('#backupExport').click();
 const dl=await pending;const stream=await dl.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);return Buffer.concat(chunks);
}
async function upload(p,bytes,accept=true){
 await p.locator('#backupFile').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(bytes)});
 const handler=d=>accept?d.accept():d.dismiss();p.on('dialog',handler);
 try{await p.locator('#backupImport').click();await p.waitForFunction(()=>{const e=document.getElementById('backupStatus');return e&&e.textContent&&!e.textContent.includes('Vérification en cours');},{},{timeout:20000});return await p.locator('#backupStatus').innerText();}
 finally{p.off('dialog',handler);}
}
(async()=>{
 const docs=path.resolve(__dirname,'../docs');
 const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.wav':'audio/wav'};
 const server=http.createServer((q,r)=>{const u=new URL(q.url,'http://127.0.0.1'); const f=path.resolve(docs,u.pathname.slice(1)||'index.html');if(!f.startsWith(docs+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(fs.readFileSync(f));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await firefox.launch({headless:true});
 try{
  const c=await browser.newContext({acceptDownloads:true});const a=await c.newPage();await a.goto(url);await wait(a,'#setupName');await a.locator('#setupName').fill('Pseudo QA');await a.locator('#setupGo').click();await wait(a,'#parentBtn');
  await parent(a);await a.locator('#pName').fill('Pseudo modifié');await a.locator('#pPin').fill('9876');await a.locator('#saveParent').click();
  await a.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).profile.name==='Pseudo modifié',key);
  await a.keyboard.press('Escape');await wait(a,'#backupExport');
  const persisted=await raw(a);assert.ok(JSON.parse(persisted).settings.parentPinHash);
  const b=await c.newPage();await b.goto(url);await b.getByText('Données locales protégées').waitFor();assert.equal(await raw(b),persisted);assert.equal(await b.locator('#audioBtn,#resetAll,#saveParent').count(),0);
  console.log('PASS concurrent second tab cannot edit profile, progress, PIN or reset');
  const plain=await download(a);const envelope=JSON.parse(plain);assert.equal(envelope.format,'plain');assert.equal(envelope.payload.profile.name,'Pseudo modifié');assert.equal('parentPin' in envelope.payload.settings,false);assert.equal('parentPinHash' in envelope.payload.settings,false);
  console.log('PASS authentic plain download excludes PIN and hash');
  await a.locator('#backupEncrypted').check();await a.locator('#backupPass').fill('test-phrase-987654');await a.locator('#backupConfirm').fill('test-phrase-987654');const cipher=await download(a);assert.equal(JSON.parse(cipher).format,'aes-gcm');assert.equal(cipher.includes(Buffer.from('Pseudo modifié')),false);
  console.log('PASS encrypted download does not expose profile plaintext');
  assert.match(await upload(a,'{malformed'),/JSON|property|expected/i);assert.equal(await raw(a),persisted);
  const invalid={...envelope,version:99};assert.match(await upload(a,JSON.stringify(invalid)),/incompatible/);assert.equal(await raw(a),persisted);
  const canon=v=>Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':JSON.stringify(v);
  const incompatible={...envelope,payload:{...envelope.payload,profile:{...envelope.payload.profile,age:99}}};incompatible.sha256=crypto.createHash('sha256').update(canon(incompatible.payload)).digest('hex');
  assert.match(await upload(a,JSON.stringify(incompatible)),/non conformes/);assert.equal(await raw(a),persisted);
  const corrupt={...envelope,payload:{...envelope.payload,profile:{...envelope.payload.profile,name:'Intrus'}}};
  assert.match(await upload(a,JSON.stringify(corrupt)),/Empreinte invalide/);assert.equal(await raw(a),persisted);
  assert.match(await upload(a,plain,false),/annulée/);assert.equal(await raw(a),persisted);
  await a.locator('#backupPass').fill('wrong-phrase-987654');assert.match(await upload(a,cipher),/incorrecte|altéré/);assert.equal(await raw(a),persisted);
  await a.locator('#backupPass').fill('test-phrase-987654');assert.match(await upload(a,cipher),/restaurée/);assert.equal(JSON.parse(await raw(a)).settings.parentPinHash.digest,JSON.parse(persisted).settings.parentPinHash.digest);
  console.log('PASS malformed/version/schema/tamper/cancel/wrong pass refused; encrypted restore preserves local PIN');
  await a.close();await b.reload();await wait(b,'#parentBtn');await parent(b,'#parentBtn','9876');assert.equal(await b.locator('#pName').inputValue(),'Pseudo modifié');
  console.log('PASS lock transfer after close and reload');
  const fresh=await browser.newContext({acceptDownloads:true});const f=await fresh.newPage();await f.goto(url);await wait(f,'#setupRestore');await parent(f,'#setupRestore');assert.match(await upload(f,plain),/restaurée/);assert.equal(JSON.parse(await raw(f)).profile.name,'Pseudo modifié');assert.equal(JSON.parse(await raw(f)).settings.parentPinHash,null);
  console.log('PASS fresh profile recovery from confirmed plain backup');
  const old=JSON.parse(await raw(f));old.sessions=[{id:'historic-progress',date:'2026-12-01T10:00:00.000Z',game:'ps_couleurs',skill:'observation',correct:5,attempts:5,hints:0,assistedCorrect:0,maxHelpLevel:0,durationSeconds:31,stars:3,step:null}];old.stars.ps_couleurs=3;old.academyUnlocked=2;old.settings.parentPin='4567';old.settings.parentPinHash=null;await f.evaluate(({key,old})=>localStorage.setItem(key,JSON.stringify(old)),{key,old});await f.reload();await f.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).settings.parentPinHash,key);await wait(f,'#parentBtn');await parent(f,'#parentBtn','4567');const migrated=JSON.parse(await download(f));assert.equal('parentPin' in migrated.payload.settings,false);assert.deepEqual(migrated.payload.sessions,old.sessions);assert.equal(migrated.payload.stars.ps_couleurs,3);assert.equal(migrated.payload.academyUnlocked,2);
  console.log('PASS legacy PIN migration, historical progression backup intact');
  const stale=JSON.parse(await raw(b));stale.profile.name='Autre version';
  // Simulate older software writing directly (not participating in Web Locks).
  const legacy=await c.newPage();await legacy.goto(url);await legacy.getByText('Données locales protégées').waitFor();
  await legacy.evaluate(({key,stale})=>localStorage.setItem(key,JSON.stringify(stale)),{key,stale});
  await b.locator('#pName').fill('Ne doit pas écraser');await b.locator('#saveParent').click();await b.locator('#localStorageNotice').waitFor();
  assert.equal(JSON.parse(await raw(b)).profile.name,'Autre version');console.log('PASS stale non-cooperating writer detected and confirmed data not overwritten');
  await fresh.close();await c.close();
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
