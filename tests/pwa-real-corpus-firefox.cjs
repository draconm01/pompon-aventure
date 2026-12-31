'use strict';
// Exact integrated corpus qualification: verify actual manifest/assets without copying the pack.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),docs=path.resolve(process.argv[2]||path.join(root,'docs')),out=path.resolve(process.argv[3]||path.join(root,'tests','rapports','pwa-corpus-reel'));
fs.mkdirSync(out,{recursive:true});
const {firefox}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(fs.readFileSync(path.join(docs,'offline-manifest.json'),'utf8'));
const entries=new Map(manifest.entries.map(e=>[e.path,e]));
const totalBytes=manifest.entries.reduce((n,e)=>n+e.bytes,0),audio=manifest.entries.filter(e=>/\.(mp3|wav|ogg|opus|m4a|aac|flac)$/i.test(e.path));
const report={campaign:'PA-AUD-04-CORPUS-EXACT',browser:'Firefox',start:new Date().toISOString(),version:manifest.version,htmlSha256:sha(fs.readFileSync(path.join(docs,'index.html'))),manifestSha256:sha(fs.readFileSync(path.join(docs,'offline-manifest.json'))),totalResources:entries.size,totalBytes,audioCount:audio.length,rows:[],limits:['Firefox desktop in isolated context, local HTTP loopback secure context.','Audio metadata confirms loading, not sound heard nor pronunciation.','Browser storage estimate not an Android physical storage or performance measurement.']};
const save=()=>fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));
const requests=[];let online=true,active=0,peak=0,browser,ctx,page,base;
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.wav':'audio/wav','.mp3':'audio/mpeg','.svg':'image/svg+xml','.css':'text/css'};
const server=http.createServer((q,s)=>{
 const u=new URL(q.url,'http://127.0.0.1');
 const row={path:u.pathname,blocked:!online,bytes:0,resource:false};requests.push(row);
 if(!online){s.destroy();return;}
 if(!u.pathname.startsWith('/pompon/')){s.writeHead(404);return s.end();}
 let rel;
 try{rel=decodeURIComponent(u.pathname.slice(8))||'index.html';}catch(e){s.writeHead(400);return s.end();}
 const f=path.resolve(docs,rel);
 if(!f.startsWith(docs+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);return s.end();}
 const data=fs.readFileSync(f);row.bytes=data.length;row.resource=entries.has(rel);row.relative=rel;
 active++;peak=Math.max(peak,active);s.on('finish',()=>active--);
 s.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});s.end(data);
});
async function t(id,label,fn){
 const start=Date.now();try{const evidence=await fn();report.rows.push({id,label,status:'PASS',ms:Date.now()-start,evidence});console.log(id,'PASS');}
 catch(e){report.rows.push({id,label,status:'FAIL',ms:Date.now()-start,error:String(e),stack:e.stack});console.error(id,'FAIL',String(e));throw e;}
 finally{save();}
}
const waitText=(p,s,timeout=600000)=>p.waitForFunction(t=>document.querySelector('#offlineStatus')?.textContent.includes(t),s,{timeout});
const status=p=>p.evaluate(()=>new Promise((resolve,reject)=>{let w=navigator.serviceWorker.controller;if(!w)return reject(Error('no controller'));let c=new MessageChannel(),timer=setTimeout(()=>reject(Error('status timeout')),30000);c.port1.onmessage=e=>{clearTimeout(timer);c.port1.close();resolve(e.data)};w.postMessage({type:'POMPON_STATUS'},[c.port2]);}));
const estimate=p=>p.evaluate(async()=>navigator.storage&&navigator.storage.estimate?await navigator.storage.estimate():null);
async function offline(flag){online=!flag;await ctx.setOffline(flag);}
function allFiles(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?allFiles(path.join(dir,d.name)):[path.join(dir,d.name)]);}
(async()=>{
 await t('CORP01','Tous fichiers inventoriés vérifiés en taille et SHA, aucun média local omis',async()=>{
   assert(entries.size===manifest.entries.length);
   for(const e of manifest.entries){const f=path.resolve(docs,e.path);assert(f.startsWith(docs+path.sep));const b=fs.readFileSync(f);assert.equal(b.length,e.bytes,e.path);assert.equal(sha(b),e.sha256,e.path);}
   for(const f of allFiles(docs)){const rel=path.relative(docs,f).split(path.sep).join('/');if(rel.startsWith('audio/')||rel.startsWith('assets/')||rel.startsWith('icons/'))assert(entries.has(rel),'Resource omitted: '+rel);}
   assert.equal(manifest.entries.find(e=>e.path==='index.html').sha256,report.htmlSha256);
   const mp3=audio.filter(e=>/\.mp3$/i.test(e.path)).length,wav=audio.filter(e=>/\.wav$/i.test(e.path)).length;
   if(process.env.POMPON_EXPECT_MP3!==undefined)assert.equal(mp3,Number(process.env.POMPON_EXPECT_MP3));
   if(process.env.POMPON_EXPECT_WAV!==undefined)assert.equal(wav,Number(process.env.POMPON_EXPECT_WAV));
   return {resources:entries.size,bytes:totalBytes,mediaFiles:audio.length,mp3,wav};
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port;
 browser=await firefox.launch({headless:true});report.browserVersion=browser.version();
 await t('CORP02','Quota insuffisant simulé déclaré, aucune inscription SW ni téléchargement massif',async()=>{
   const q=await browser.newContext();await q.addInitScript(()=>{window.__POMPON_TEST__=true;Object.defineProperty(navigator.storage,'estimate',{value:async()=>({quota:1,usage:1}),configurable:true});});
   const p=await q.newPage();const before=requests.length;
   try{await p.goto(base+'/pompon/');await waitText(p,'Hors connexion non préparé',30000);await p.locator('#offlineRetry').click();await waitText(p,'Espace disponible insuffisant',30000);assert.equal(await p.evaluate(()=>navigator.serviceWorker.getRegistrations().then(x=>x.length)),0);assert(!requests.slice(before).some(x=>x.path==='/pompon/sw.js'));return {syntheticEstimateOnly:true,registrationAbsent:true};}finally{await q.close();}
 });
 ctx=await browser.newContext({viewport:{width:390,height:844},locale:'fr-FR'});await ctx.addInitScript(()=>{window.__POMPON_TEST__=true;});page=await ctx.newPage();
 const errors=[],csp=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(/Content-Security-Policy|CSP directive/i.test(m.text()))csp.push(m.text());});
 await t('CORP03','Préparation volontaire du pack exact : durée, volume et occupation stockage',async()=>{
   const before=requests.length;await page.goto(base+'/pompon/',{waitUntil:'domcontentloaded'});await waitText(page,'Hors connexion non préparé',30000);
   assert.equal(await page.locator('meta[name=pompon-offline-pack]').getAttribute('content'),entries.size+':'+totalBytes);
   assert.equal(await page.evaluate(()=>navigator.serviceWorker.getRegistrations().then(x=>x.length)),0);
   assert(!requests.slice(before).some(x=>x.path==='/pompon/sw.js'));
   const quotaBefore=await estimate(page);
   await page.locator('#offlineRetry').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'CORP03-avant-preparation.png')});
   const clickAt=Date.now(),startRequests=requests.length;await page.locator('#offlineRetry').click();
   await waitText(page,'Prêt hors connexion');
   const elapsed=Date.now()-clickAt,st=await status(page);
   assert(st.ready);assert.equal(st.version,manifest.version);assert.equal(st.available,entries.size);assert.equal(st.bytes,totalBytes);
   const cached=await page.evaluate(async version=>{const names=await caches.keys();const v=names.find(k=>k.endsWith(version));const m=names.find(k=>k.endsWith('immutable-media-v1'));return (await (await caches.open(v)).keys()).length+(m?(await (await caches.open(m)).keys()).length:0);},manifest.version);
   assert.equal(cached,entries.size);
   await page.screenshot({path:path.join(out,'CORP03-pret.png')});
   const after=requests.slice(startRequests);return {durationMs:elapsed,quotaBefore,quotaAfter:await estimate(page),cached,expected:entries.size,cacheBytes:st.bytes,successfulRuntimeBytes:after.filter(x=>x.resource&&!x.blocked).reduce((n,x)=>n+x.bytes,0),peakHttpSendsObserved:peak,serviceWorkerParallelLimit:5};
 });
 let saved;
 await t('CORP04','Reload et ressources réelles MP3/WAV avec serveur physiquement coupé',async()=>{
   await page.locator('#setupName').fill('PSEUDO-QA-CORPUS');await page.locator('#setupGo').click();await page.locator('[data-world=section]').waitFor();await page.locator('#audioBtn').click();
   saved=await page.evaluate(()=>localStorage.getItem('pompon-aventure-v4-demo'));
   const before=requests.length;await offline(true);await page.reload({waitUntil:'domcontentloaded'});await waitText(page,'Prêt hors connexion',30000);
   assert.equal(await page.evaluate(()=>localStorage.getItem('pompon-aventure-v4-demo')),saved);
   const picked=[];
   for(const ext of ['.mp3','.wav']){
     const entry=audio.find(e=>e.path.toLowerCase().endsWith(ext));if(!entry)continue;
     const duration=await page.evaluate(rel=>new Promise((resolve,reject)=>{const a=new Audio('./'+rel);a.preload='metadata';const timer=setTimeout(()=>reject(Error('metadata timeout')),15000);a.onloadedmetadata=()=>{clearTimeout(timer);resolve(a.duration);};a.onerror=()=>{clearTimeout(timer);reject(Error('audio error '+a.error?.code));};a.load();}),entry.path);
     assert(duration>0);picked.push({path:entry.path,duration});
   }
   assert(requests.slice(before).every(r=>r.blocked));
   return {profilePreserved:true,metadata:picked,successfulHttpResponses:0};
 });
 await t('CORP05','Suppression simulée d’un élément : pack incomplet, réparation ciblée',async()=>{
   const victim=audio[0]||manifest.entries.find(e=>e.path!=='index.html');
   await page.evaluate(async({v,p,hash})=>{const media=/\.(mp3|wav)$/i.test(p),key=(await caches.keys()).find(k=>k.endsWith(media?'immutable-media-v1':v));const url=new URL('./'+p,location.href);if(media)url.searchParams.set('__pompon_sha256',hash);await (await caches.open(key)).delete(url.href);window.dispatchEvent(new Event('offline'));},{v:manifest.version,p:victim.path,hash:victim.sha256});
   await waitText(page,'Cache incomplet',30000);assert(!(await status(page)).ready);
   await offline(false);const before=requests.length;await page.locator('#offlineRetry').click();await waitText(page,'Prêt hors connexion',600000);
   const st=await status(page);assert(st.ready);assert.equal(st.available,entries.size);assert.equal(await page.evaluate(()=>localStorage.getItem('pompon-aventure-v4-demo')),saved);
   const fetched=requests.slice(before).filter(x=>x.resource&&!x.blocked).map(x=>x.relative);
   assert(fetched.includes(victim.path));assert(fetched.every(x=>x===victim.path),'Another runtime resource was downloaded during targeted repair');
   return {repaired:victim.path,repairedBytes:victim.bytes,resourceDownloads:fetched.length,statePreserved:true};
 });
 report.pageErrors=errors;report.cspViolations=csp;
 assert.equal(errors.length,0);assert.equal(csp.length,0);report.hygiene='PASS';
})().catch(e=>{report.fatal=String(e);process.exitCode=1;console.error(e);}).finally(async()=>{report.end=new Date().toISOString();report.counts={PASS:report.rows.filter(x=>x.status==='PASS').length,FAIL:report.rows.filter(x=>x.status==='FAIL').length};report.requests=requests;save();console.log(JSON.stringify(report.counts));if(browser)await browser.close();server.close();});

