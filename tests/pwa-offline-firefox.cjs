'use strict';
// Dedicated Firefox qualification of PWA/offline without using global browser storage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),cp=require('node:child_process'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),docs=path.join(root,'docs'),out=path.resolve(process.argv[2]||path.join(root,'tests','rapports','pwa-offline'));
fs.mkdirSync(out,{recursive:true});
const playwrightPath=process.env.PLAYWRIGHT_MODULE||'playwright';
const {firefox}=require(playwrightPath);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const report={campaign:'PA-AUD-04',browser:'Firefox',start:new Date().toISOString(),actualHtmlSHA:sha(fs.readFileSync(path.join(docs,'index.html'))),rows:[],limits:['Browser desktop Firefox, isolated profiles','Local HTTP loopback secure context; not deployed HTTPS','Fixture WAV plus actual source asset inventory served from the same source; separate audio integrity spec validates every MP3','Native display label tested with Capacitor stub; no native Android execution.']};
const save=()=>fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));
const work=fs.mkdtempSync(path.join(os.tmpdir(),'pompon-pwa-qa-'));
const dirs={};
function tone(){
 const samples=3200,b=Buffer.alloc(44+samples*2);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(samples*2,40);
 for(let i=0;i<samples;i++)b.writeInt16LE(Math.round(1800*Math.sin(i*Math.PI*2*440/8000)),44+i*2);
 return b;
}
function makeVersion(code,broken=false){
 console.log('BUILD fixture',code,new Date().toISOString());
 const d=path.join(work,code);fs.mkdirSync(path.join(d,'audio'),{recursive:true});
 const audio=tone();if(broken)audio.writeInt16LE(1234,100);fs.writeFileSync(path.join(d,'audio','qa-fixture.wav'),audio);
 fs.writeFileSync(path.join(d,'audio','qa-corpus.json'),JSON.stringify({fixtureOnly:true,version:code}));
 const changed=tone();if(code!=='A')changed.writeInt16LE(987,100);fs.writeFileSync(path.join(d,'audio','qa-change.wav'),changed);
 fs.writeFileSync(path.join(d,'probe.html'),'<!doctype html><title>QA media probe</title>');
 const h=path.join(d,'index.html');const text=fs.readFileSync(path.join(docs,'index.html'),'utf8').replace(/<meta name="pompon-offline-pack" content="\d+:\d+">/,'').replace('</head>','<meta name="pompon-qa-version" content="'+code+'"></head>');
 const entries=JSON.parse(fs.readFileSync(path.join(docs,'offline-manifest.json'),'utf8')).entries.filter(e=>e.path!=='index.html');
 for(const name of ['audio/qa-fixture.wav','audio/qa-corpus.json','audio/qa-change.wav','probe.html']){const raw=fs.readFileSync(path.join(d,name));entries.push({path:name,bytes:raw.length,sha256:sha(raw)});}
 let other=entries.reduce((n,e)=>n+e.bytes,0),total=other+Buffer.byteLength(text),html;
 for(let i=0;i<10;i++){html=text.replace('</head>','<meta name="pompon-offline-pack" content="'+(entries.length+1)+':'+total+'"></head>');let next=other+Buffer.byteLength(html);if(next===total)break;total=next;}
 fs.writeFileSync(h,html);entries.push({path:'index.html',bytes:Buffer.byteLength(html),sha256:sha(html)});entries.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const template=fs.readFileSync(path.join(root,'tools','pwa-sw-template.js'),'utf8');const manifest={schema:1,version:sha(template+'\0'+JSON.stringify(entries)),entries};
 fs.writeFileSync(path.join(d,'offline-manifest.json'),JSON.stringify(manifest));fs.writeFileSync(path.join(d,'sw.js'),template.replace('@@MANIFEST@@',JSON.stringify(manifest)));
 if(broken)fs.appendFileSync(path.join(d,'audio','qa-fixture.wav'),Buffer.from('corruption'));
 dirs[code]={d,manifest};return dirs[code];
}
const versions={A:makeVersion('A'),B:makeVersion('B'),C:makeVersion('C',true)};
let current='A',requests=[],base,browser,ctx,page,probe,networkAllowed=true;
async function setOffline(offline){networkAllowed=!offline;await ctx.setOffline(offline);}
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.wav':'audio/wav','.mp3':'audio/mpeg'};
const server=http.createServer((q,s)=>{
 const url=new URL(q.url,'http://127.0.0.1');requests.push({v:current,path:url.pathname,range:q.headers.range||null,blocked:!networkAllowed});
 if(!networkAllowed){s.destroy();return;}
 if(url.pathname==='/other-project/'){s.writeHead(200,{'Content-Type':'text/html'});return s.end('<!doctype html><title>Other project</title>');}
 if(!url.pathname.startsWith('/pompon/')){s.writeHead(404);return s.end();}
 let rel=url.pathname.slice('/pompon/'.length)||'index.html';
 const d=dirs[current].d;let f=path.resolve(d,rel);if(!f.startsWith(d+path.sep)){s.writeHead(404);return s.end();}if(!fs.existsSync(f)){f=path.resolve(docs,rel);}
 if((!f.startsWith(d+path.sep)&&!f.startsWith(docs+path.sep))||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);return s.end();}
 s.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
 s.end(fs.readFileSync(f));
});
async function t(id,label,fn){
 const start=Date.now(); console.log(id,"START",new Date().toISOString());
 try{const result=await fn();report.rows.push({id,label,status:'PASS',ms:Date.now()-start,evidence:result||null});console.log(id,'PASS');}
 catch(e){report.rows.push({id,label,status:'FAIL',ms:Date.now()-start,error:String(e),stack:e.stack});console.error(id,'FAIL',String(e));if(page)try{await page.screenshot({path:path.join(out,id+'-error.png')});}catch{};throw e;}
 finally{save();}
}
const waitText=(p,s)=>p.waitForFunction(t=>document.querySelector('#offlineStatus')?.textContent.includes(t),s,{timeout:600000});
const status=p=>p.evaluate(()=>new Promise((resolve,reject)=>{let w=navigator.serviceWorker.controller;if(!w)return reject(Error('no controller'));let c=new MessageChannel(),timer=setTimeout(()=>reject(Error('status timeout')),15000);c.port1.onmessage=e=>{clearTimeout(timer);c.port1.close();resolve(e.data)};w.postMessage({type:'POMPON_STATUS'},[c.port2]);}));
const marker=p=>p.locator('meta[name=pompon-qa-version]').getAttribute('content');
const storage=p=>p.evaluate(()=>localStorage.getItem('pompon-aventure-v4-demo'));
const nav=(p)=>p.goto(base+'/pompon/',{waitUntil:'domcontentloaded'});
const vtag=code=>versions[code].manifest.version.slice(0,12);
const entryHash=(code,name)=>versions[code].manifest.entries.find(e=>e.path===name).sha256;
async function probeHash(name){const p=await ctx.newPage();try{await p.goto(base+'/pompon/probe.html');await p.waitForFunction(()=>!!navigator.serviceWorker.controller);const bytes=await p.evaluate(async n=>Array.from(new Uint8Array(await (await fetch('./'+n)).arrayBuffer())),name);return sha(Buffer.from(bytes));}finally{await p.close();}}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port;
 browser=await firefox.launch({headless:true});report.browserVersion=browser.version();report.fixtureVersions=Object.fromEntries(Object.entries(versions).map(([k,v])=>[k,v.manifest.version]));save();
 await t('PWA01','Cache froid réellement inaccessible sans réseau avant la première visite',async()=>{
   const fresh=await browser.newContext();networkAllowed=false;await fresh.setOffline(true);const p=await fresh.newPage();
   try{let failed=false;try{const r=await nav(p);failed=!r||!r.ok();}catch(e){failed=true;}assert(failed);assert.equal(await p.locator('#setupName').count(),0);return {firstVisitOfflineRejected:true};}finally{networkAllowed=true;await fresh.close();}
 });
 ctx=await browser.newContext({viewport:{width:390,height:844},locale:'fr-FR'});
 await ctx.addInitScript(()=>{window.__POMPON_TEST__=true;});
 page=await ctx.newPage();const errors=[];const csp=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(/Content-Security-Policy|CSP directive/i.test(m.text()))csp.push(m.text());});
 await t('PWA02','Première visite connectée, cache complet vérifié et statut visible avant le profil',async()=>{
  current='A';const first=requests.length;await nav(page);await waitText(page,'Hors connexion non préparé');
  const pack=await page.locator('meta[name=pompon-offline-pack]').getAttribute('content');const expectedPack=versions.A.manifest.entries.length+':'+versions.A.manifest.entries.reduce((n,e)=>n+e.bytes,0);assert.equal(pack,expectedPack);
  assert.equal(await page.evaluate(()=>navigator.serviceWorker.getRegistrations().then(x=>x.length)),0);await page.waitForTimeout(400);assert(!requests.slice(first).some(r=>r.path==='/pompon/sw.js'));
  await page.screenshot({path:path.join(out,'PWA02-avant-consentement.png')});await page.locator('#offlineRetry').click();await waitText(page,'Prêt hors connexion');
  const st=await status(page);assert.equal(st.version,versions.A.manifest.version);assert.equal(st.available,versions.A.manifest.entries.length);assert(st.ready);assert.equal(await marker(page),'A');
  assert(await page.locator('#offlineStatus').isVisible());
  assert(versions.A.manifest.entries.some(e=>e.path==='audio/qa-fixture.wav'));assert(versions.A.manifest.entries.some(e=>e.path==='audio/qa-corpus.json'));
  await page.screenshot({path:path.join(out,'PWA02-premiere-visite-prete.png')});
  await page.locator('#setupName').fill('PSEUDO-QA-PWA');await page.locator('#setupGo').click();await page.locator('[data-world=section]').waitFor();await page.locator('#audioBtn').click();
  assert((await storage(page)).includes('PSEUDO-QA-PWA'));
  await page.evaluate(async()=>{let c=await caches.open('autre-projet-a-preserver');await c.put(location.origin+'/other-project/marker',new Response('autre'));});
  return {...st,voluntaryPreparation:true,packBytes:Number(pack.split(':')[1])};
 });
 let storedA;
 await t('PWA03','Réseau coupé : recharge et partie réelle en 5 manches, progression persistée',async()=>{
   await setOffline(true);const before=requests.length;await page.reload({waitUntil:'domcontentloaded'});await waitText(page,'Prêt hors connexion');assert.equal(await marker(page),'A');
   await page.locator('[data-world=section]').click();await page.locator('[data-domain-tab=decouverte]').click();await page.locator('[data-game=ms_formes]').click();
   for(let round=0;round<5;round++){
    await page.waitForFunction(r=>__pompon.game&&__pompon.game.round===r&&!__pompon.game.locked&&__pompon.game.data,round,{timeout:10000});
    const correct=await page.evaluate(()=>__pompon.game.data.correct);
    await page.locator('[data-pick="'+correct+'"]').click();
   }
   await page.waitForFunction(()=>__pompon.state.sessions.length===1,null,{timeout:10000});
   storedA=await storage(page);const state=JSON.parse(storedA);assert.equal(state.sessions.length,1);assert.equal(state.stars.ms_formes,3);assert(requests.slice(before).every(r=>r.blocked),'No HTTP response delivered offline');
   await page.screenshot({path:path.join(out,'PWA03-partie-hors-ligne.png')});
   return {session:state.sessions.length,stars:state.stars.ms_formes,blockedUpdateChecksWhileOffline:requests.slice(before).length,successfulHttpResponses:0};
 });
 await t('PWA04','Réouverture chaude et navigation avec paramètre hors ligne, second onglet en lecture non-écrivaine',async()=>{
    const before=requests.length;
    const p=await ctx.newPage();await nav(p);await p.getByText('Données locales protégées').waitFor();assert.equal(await storage(p),storedA);assert.equal(await marker(p),'A');
    await p.goto(base+'/pompon/index.html?offline=1',{waitUntil:'domcontentloaded'});await p.getByText('Données locales protégées').waitFor();assert.equal(await storage(p),storedA);assert.equal(await marker(p),'A');await p.close();
    assert(requests.slice(before).every(r=>r.blocked));
    return {warmNewTab:true,queryNavigation:true,writerExclusivity:true};
 });
 await t('PWA05','Ressource audio locale inventoriée : lecture des métadonnées et lecture partielle HTTP hors ligne',async()=>{
   // A test-only cached local probe for Range validation, with no production CSP relaxation.
   await setOffline(false);probe=await ctx.newPage();await probe.goto(base+'/pompon/probe.html');await probe.waitForFunction(()=>!!navigator.serviceWorker.controller);
   await setOffline(true);const before=requests.length;
   const loaded=await page.evaluate(()=>new Promise((resolve,reject)=>{const a=new Audio('./audio/qa-fixture.wav');a.preload='metadata';const timer=setTimeout(()=>reject(Error('metadata timeout')),6000);a.onloadedmetadata=()=>{clearTimeout(timer);resolve(a.duration);};a.onerror=()=>{clearTimeout(timer);reject(Error('audio error '+a.error?.code));};a.load();}));
   assert(loaded>0);
   const p=await probe.evaluate(async()=>{let r=await fetch('./audio/qa-fixture.wav',{headers:{Range:'bytes=0-43'}});return {status:r.status,contentRange:r.headers.get('Content-Range'),length:(await r.arrayBuffer()).byteLength};});
   assert.equal(p.status,206);assert.equal(p.length,44);assert.match(p.contentRange,/^bytes 0-43\//);
   const invalid=await probe.evaluate(async()=>{let r=await fetch('./audio/qa-fixture.wav',{headers:{Range:'bytes=999999-'}});return r.status;});assert.equal(invalid,416);
   assert(requests.slice(before).every(r=>r.blocked),'No network media response offline');await probe.close();probe=null;
   return {fixtureOnly:true,audioDuration:loaded,range:p,invalid};
 });
 await t('PWA06','Mise à jour B vérifiée mais en attente : pas de changement dans la session active',async()=>{
   await setOffline(false);current='B';const updateStart=requests.length;
   await page.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
      console.log('PWA06 update() resolved',new Date().toISOString());
   const monitor=setInterval(async()=>{try{console.log('PWA06 status',JSON.stringify(await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {text:document.querySelector('#offlineStatus')?.textContent,installing:r?.installing?.state,waiting:r?.waiting?.state,active:r?.active?.state};})),new Date().toISOString());}catch(e){console.log('monitor error',String(e))}},10000);
   try{await waitText(page,'Mise à jour v. '+vtag('B')+' prête');}finally{clearInterval(monitor);}
   const st=await status(page);assert.equal(st.version,versions.A.manifest.version);assert.equal(await marker(page),'A');assert.equal(await storage(page),storedA);
   const names=await page.evaluate(()=>caches.keys());assert(names.some(x=>x.endsWith(versions.A.manifest.version)));assert(names.some(x=>x.endsWith(versions.B.manifest.version)));
   await page.screenshot({path:path.join(out,'PWA06-mise-a-jour-attente.png')});
   assert(!requests.slice(updateStart).some(r=>r.v==='B'&&r.path==='/pompon/audio/qa-fixture.wav'&&!r.blocked),'Byte-identical audio reused from old cache');
      assert.equal(await probeHash('audio/qa-change.wav'),entryHash('A','audio/qa-change.wav'));
   const mediaKeys=await page.evaluate(async()=>{let n=(await caches.keys()).find(x=>x.endsWith('immutable-media-v1'));return (await (await caches.open(n)).keys()).map(q=>q.url);});
   assert(mediaKeys.some(x=>x.includes('/audio/qa-change.wav?')&&x.includes(entryHash('A','audio/qa-change.wav'))));assert(mediaKeys.some(x=>x.includes('/audio/qa-change.wav?')&&x.includes(entryHash('B','audio/qa-change.wav'))));
   const unchangedAudioRequests=requests.slice(updateStart).filter(r=>r.v==='B'&&r.path.match(/\.(mp3|wav)$/)&&!r.blocked);assert.deepEqual(unchangedAudioRequests.map(r=>r.path),['/pompon/audio/qa-change.wav']);
   return {active:st.version,waiting:versions.B.manifest.version,oldStatePreserved:true,identicalAudioReused:true,oldAndNewAudioIsolated:true,changedAudioRequests:unchangedAudioRequests.length,immutableMediaKeys:mediaKeys.length};
 });
 await t('PWA07','Fermeture de tous onglets : activation B, progression intacte et recharge B hors réseau',async()=>{
   const placeholder=await ctx.newPage();await page.close();page=null;
   // The waiting worker activates once the old controlled pages close.
   await placeholder.waitForTimeout(1200);page=placeholder;await nav(page);await waitText(page,'v. '+vtag('B'));
   assert.equal(await marker(page),'B');assert.equal((await status(page)).version,versions.B.manifest.version);assert.equal(await storage(page),storedA);
   const names=await page.evaluate(()=>caches.keys());assert(names.includes('autre-projet-a-preserver'));assert(!names.some(x=>x.endsWith(versions.A.manifest.version)));
   await setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await waitText(page,'Prêt hors connexion');assert.equal(await marker(page),'B');assert.equal(await storage(page),storedA);
      assert.equal(await probeHash('audio/qa-change.wav'),entryHash('B','audio/qa-change.wav'));
   const keys=await page.evaluate(async()=>{let n=(await caches.keys()).find(x=>x.endsWith('immutable-media-v1'));return (await (await caches.open(n)).keys()).map(q=>q.url);});
   assert(!keys.some(x=>x.includes('/audio/qa-change.wav?')&&x.includes(entryHash('A','audio/qa-change.wav'))));assert(keys.some(x=>x.includes('/audio/qa-change.wav?')&&x.includes(entryHash('B','audio/qa-change.wav'))));assert(keys.some(x=>x.includes('/audio/qa-fixture.wav?')&&x.includes(entryHash('A','audio/qa-fixture.wav'))));assert.equal(await probeHash('audio/qa-fixture.wav'),entryHash('A','audio/qa-fixture.wav'));
   return {active:versions.B.manifest.version,previousCacheRemoved:true,unrelatedCacheKept:true,statePreserved:true,oldMediaKeyRetired:true,immutableMediaKeys:keys.length};
 });
 await t('PWA08','Mise à jour corrompue C : rejet d’intégrité, B reste utilisable hors réseau',async()=>{
   await setOffline(false);current='C';
   await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();window.__qaFailedUpdate=false;const watch=(w)=>{if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='redundant')window.__qaFailedUpdate=true;});};r.addEventListener('updatefound',()=>watch(r.installing));await r.update();watch(r.installing);});
   await page.waitForFunction(()=>window.__qaFailedUpdate===true,null,{timeout:300000});
   await setOffline(true);
   await page.waitForFunction(async v=>{const r=await navigator.serviceWorker.getRegistration();const names=await caches.keys();return !r.installing&&!names.some(x=>x.endsWith(v));},versions.C.manifest.version,{timeout:300000});
   assert.equal((await status(page)).version,versions.B.manifest.version);
   await setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await waitText(page,'Prêt hors connexion');assert.equal(await marker(page),'B');assert.equal(await storage(page),storedA);
   return {tamperedVersionRejected:true,currentUsableOffline:true};
 });
 await t('PWA09','Cache partiellement supprimé : pas de fausse promesse, réparation après reconnexion',async()=>{
      await page.evaluate(async digest=>{let key=(await caches.keys()).find(k=>k.endsWith('immutable-media-v1'));let ca=await caches.open(key);let url=new URL('./audio/qa-fixture.wav',location.href);url.searchParams.set('__pompon_sha256',digest);await ca.delete(url.href);window.dispatchEvent(new Event('offline'));},entryHash('B','audio/qa-fixture.wav'));
   await waitText(page,'Cache incomplet');assert(!(await status(page)).ready);assert(await page.locator('#offlineRetry').isVisible());
   await page.screenshot({path:path.join(out,'PWA09-cache-incomplet.png')});
   current='B';await setOffline(false);await page.locator('#offlineRetry').click();await waitText(page,'Prêt hors connexion');const st=await status(page);assert(st.ready);assert.equal(await storage(page),storedA);
   // Corruption of the stored bytes under a previously valid content-addressed key must never be served.
   await setOffline(true);
   await page.evaluate(async digest=>{const n=(await caches.keys()).find(k=>k.endsWith('immutable-media-v1'));const cache=await caches.open(n);const url=new URL('./audio/qa-fixture.wav',location.href);url.searchParams.set('__pompon_sha256',digest);await cache.put(url.href,new Response('corrupted bytes',{headers:{'Content-Type':'audio/wav'}}));},entryHash('B','audio/qa-fixture.wav'));
   const corruptedProbe=await ctx.newPage();await corruptedProbe.goto(base+'/pompon/probe.html');await corruptedProbe.waitForFunction(()=>!!navigator.serviceWorker.controller);
   const rejected=await corruptedProbe.evaluate(async()=>{let response=await fetch('./audio/qa-fixture.wav');return response.status;});await corruptedProbe.close();assert.equal(rejected,503);
   await waitText(page,'Cache incomplet');assert(!(await status(page)).ready);
   await setOffline(false);await page.locator('#offlineRetry').click();await waitText(page,'Prêt hors connexion');assert.equal(await probeHash('audio/qa-fixture.wav'),entryHash('B','audio/qa-fixture.wav'));assert.equal(await storage(page),storedA);
   return {...await status(page),corruptedBytesRejected:rejected,corruptCacheFlaggedAndRepaired:true};
 });
 await t('PWA10','Fichier local et mode APK simulé ne sont pas assimilés au cache PWA',async()=>{
   const f=await browser.newContext();let q=await f.newPage();await f.setOffline(true);
   await q.goto(pathToFileURL(path.join(docs,'index.html')).href,{waitUntil:'domcontentloaded'});await waitText(q,'Fichier HTML local');
   assert(!(await q.locator('#offlineRetry').isVisible()));await f.close();
   const native=await browser.newContext();await native.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android'};window.__POMPON_TEST__=true;});
   q=await native.newPage();current='A';await nav(q);await waitText(q,'Application installée');
   const registrations=await q.evaluate(()=>navigator.serviceWorker.getRegistrations().then(x=>x.length));assert.equal(registrations,0);await native.close();
   return {fileLabel:true,nativeLabelStub:true,nativeNotExecuted:true};
 });
 report.pageErrors=errors;report.cspViolations=csp;
 assert.equal(errors.length,0,errors.join('\n'));assert.equal(csp.length,0,csp.join('\n'));report.hygiene='PASS';
})().catch(e=>{report.fatal=String(e);process.exitCode=1;console.error(e);}).finally(async()=>{
 report.end=new Date().toISOString();report.counts={PASS:report.rows.filter(x=>x.status==='PASS').length,FAIL:report.rows.filter(x=>x.status==='FAIL').length};report.serverRequests=requests;save();console.log(JSON.stringify(report.counts));if(browser)await browser.close();server.close();const resolvedWork=path.resolve(work),allowedTemp=path.resolve(os.tmpdir())+path.sep;assert(resolvedWork.startsWith(allowedTemp)&&path.basename(resolvedWork).startsWith('pompon-pwa-qa-'),'Unexpected temporary path');fs.rmSync(resolvedWork,{recursive:true,force:true});
});
