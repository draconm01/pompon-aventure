'use strict';
// Generated from tools/pwa-sw-template.js and the exact local asset inventory.
const POM_MANIFEST = @@MANIFEST@@;
const SCOPE = self.registration.scope;
const SCOPE_URL = new URL(SCOPE);
const PREFIX = 'pompon-aventure-offline:' + encodeURIComponent(SCOPE) + ':';
const CACHE = PREFIX + POM_MANIFEST.version;
const MEDIA_CACHE=PREFIX+'immutable-media-v1';
const sharedEntry=e=>/\.(mp3|wav)$/i.test(e.path);
function mediaKey(e){const u=new URL(e.url);u.searchParams.set('__pompon_sha256',e.sha256);return u.href;}
const keyOf=e=>sharedEntry(e)?mediaKey(e):e.url;
const ENTRIES = POM_MANIFEST.entries.map(e=>Object.assign({},e,{url:new URL(e.path,SCOPE).href}));
const BY_PATH = new Map(ENTRIES.map(e=>[new URL(e.url).pathname,e]));
const INDEX = ENTRIES.find(e=>e.path==='index.html');
const parallel = 5;
function toHex(bytes){return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');}
const TOTAL_BYTES=ENTRIES.reduce((n,e)=>n+e.bytes,0);
async function verified(entry,response){
  if(!response||!response.ok||response.type==='opaque'||response.status!==200)return false;
  const bytes=await response.clone().arrayBuffer();
  return bytes.byteLength===entry.bytes&&toHex(await crypto.subtle.digest('SHA-256',bytes))===entry.sha256;
}
async function fetchVerified(entry){
  let lastError=null;
  for(let attempt=0;attempt<2;attempt++){
    const controller=typeof AbortController==='function'?new AbortController():null;
    const timer=controller?setTimeout(()=>controller.abort(),20000):null;
    try{
      const res=await fetch(entry.url,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:controller?controller.signal:undefined});
      if(!await verified(entry,res))throw new Error('Ressource indisponible ou non conforme: '+entry.path);
      return res;
    }catch(error){lastError=error;}
    finally{if(timer)clearTimeout(timer);}
  }
  throw lastError;
}
async function cacheStatus(cache){
  const media=await caches.open(MEDIA_CACHE);
  const urls=new Set((await cache.keys()).map(req=>req.url));
  const mediaUrls=new Set((await media.keys()).map(req=>req.url));
  let available=0,bytes=0;
  for(const entry of ENTRIES){if((sharedEntry(entry)?mediaUrls:urls).has(keyOf(entry))){available++;bytes+=entry.bytes;}}
  return {version:POM_MANIFEST.version,total:ENTRIES.length,available,bytes,totalBytes:TOTAL_BYTES,ready:available===ENTRIES.length};
}
async function publishProgress(value){
  const clients=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
  for(const client of clients){
    try{
      const url=new URL(client.url);
      if(url.origin===SCOPE_URL.origin&&url.pathname.startsWith(SCOPE_URL.pathname))
        client.postMessage(Object.assign({type:'POMPON_PROGRESS'},value));
    }catch(e){/* Never disrupt cache installation for an unavailable client. */}
  }
}
async function populate(cache,onlyMissing){
  let cursor=0,error=null;
  // Reuse only independently verified bytes from old versions of this exact project.
  // Never reuse another project's cache, nor modify the old cache before activation.
  const sourceNames=(await caches.keys()).filter(n=>n.startsWith(PREFIX)&&n!==CACHE&&n!==MEDIA_CACHE);
  const old=await Promise.all(sourceNames.map(n=>caches.open(n)));
  const media=await caches.open(MEDIA_CACHE);
  const existing=new Set((await cache.keys()).map(req=>req.url));
  const shared=new Set((await media.keys()).map(req=>req.url));
  let count=0,bytes=0,lastSent=0;
  if(onlyMissing){for(const e of ENTRIES){if((sharedEntry(e)?shared:existing).has(keyOf(e))){count++;bytes+=e.bytes;}}}
  const announce=async(force=false)=>{
    const now=Date.now();
    if(force||now-lastSent>=500||count===ENTRIES.length){lastSent=now;await publishProgress({version:POM_MANIFEST.version,available:count,total:ENTRIES.length,bytes,totalBytes:TOTAL_BYTES});}
  };
  await announce(true);
  const runners=Array.from({length:Math.min(parallel,ENTRIES.length)},async()=>{
    while(!error&&cursor<ENTRIES.length){
      const entry=ENTRIES[cursor++];
      try{
        if(onlyMissing&&(sharedEntry(entry)?shared:existing).has(keyOf(entry)))continue;
        // Immutable media keys contain the digest; only verified writes create them.
        // No physical copy and no network request for byte-identical media on update.
        if(sharedEntry(entry)&&shared.has(keyOf(entry))){count++;bytes+=entry.bytes;await announce();continue;}
        let response=null;
        for(const candidate of old){
          const cached=await candidate.match(entry.url);
          if(cached&&await verified(entry,cached)){response=cached;break;}
        }
        if(!response)response=await fetchVerified(entry);
        await (sharedEntry(entry)?media:cache).put(keyOf(entry),response);
        count++;bytes+=entry.bytes;
        await announce();
      }catch(e){error=e;}
    }
  });
  await Promise.all(runners);
  if(error)throw error;
  await announce(true);
}
async function status(){
  const cache=await caches.open(CACHE);
  return Object.assign({type:'POMPON_STATUS_RESULT'},await cacheStatus(cache));
}
self.addEventListener('install',event=>{
  // A new version is isolated. Failed install cannot replace the old complete cache.
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    try{
      await populate(cache,false);
      if(!(await status()).ready)throw new Error('Cache incomplet');
    }catch(error){await caches.delete(CACHE);throw error;}
    // No skipWaiting: sessions and other tabs stay on the old version.
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const current=await status();
    if(current.ready){
      const names=await caches.keys();
      await Promise.all(names.filter(n=>n.startsWith(PREFIX)&&n!==CACHE&&n!==MEDIA_CACHE).map(n=>caches.delete(n)));
    }
    // Only successful activation can retire superseded keys, never a waiting or failed install.
    if(current.ready&&!self.registration.installing&&!self.registration.waiting){
      const media=await caches.open(MEDIA_CACHE),keep=new Set(ENTRIES.filter(sharedEntry).map(mediaKey));
      for(const request of await media.keys())if(!keep.has(request.url))await media.delete(request);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  const request=event.data;
  if(!request||!event.ports||!event.ports[0]||!['POMPON_STATUS','POMPON_REPAIR'].includes(request.type))return;
  const port=event.ports[0];
  event.waitUntil((async()=>{
    try{
      if(request.type==='POMPON_REPAIR'){
        try{await populate(await caches.open(CACHE),true);}catch(e){/* status remains incomplete */}
      }
      port.postMessage(await status());
    }catch(e){port.postMessage({type:'POMPON_STATUS_RESULT',version:POM_MANIFEST.version,total:ENTRIES.length,available:0,ready:false});}
    finally{port.close();}
  })());
});
function unavailable(navigation){
  return new Response(navigation?'Pompon Aventure : cache indisponible. Reconnecte-toi pour préparer le mode hors connexion.':'Ressource locale indisponible.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
}
async function ranged(response,range){
  if(!range)return response;
  const buf=await response.arrayBuffer();
  const length=buf.byteLength;
  const match=/^bytes=(\d*)-(\d*)$/.exec(range.trim());
  let start,end;
  if(match&&(match[1]||match[2])){
    if(!match[1]){const n=Number(match[2]);if(Number.isSafeInteger(n)&&n>0){start=Math.max(0,length-n);end=length-1;}}
    else{start=Number(match[1]);end=match[2]?Math.min(Number(match[2]),length-1):length-1;}
  }
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=length||end<start){
    return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length,'Accept-Ranges':'bytes'}});
  }
  const headers=new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.set('Content-Range','bytes '+start+'-'+end+'/'+length);
  headers.set('Content-Length',String(end-start+1));
  headers.set('Accept-Ranges','bytes');
  return new Response(buf.slice(start,end+1),{status:206,headers});
}
async function serve(entry,request){
  try{
    const cache=await caches.open(sharedEntry(entry)?MEDIA_CACHE:CACHE);
    const key=keyOf(entry);
    let response=await cache.match(key);
    // Even an externally altered cached response is never served under a different digest.
    if(response&&sharedEntry(entry)&&!await verified(entry,response)){await cache.delete(key);response=null;const snapshot=await status();delete snapshot.type;await publishProgress(snapshot);}
    if(!response){response=await fetchVerified(entry);await cache.put(key,response.clone());}
    return await ranged(response,request.headers.get('Range'));
  }catch(e){return unavailable(request.mode==='navigate');}
}
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==SCOPE_URL.origin)return;
  let entry=BY_PATH.get(u.pathname);
  if(req.mode==='navigate'&&(u.pathname===SCOPE_URL.pathname||u.pathname===new URL(INDEX.url).pathname))entry=INDEX;
  if(entry)event.respondWith(serve(entry,req));
  // Do not touch requests outside this project's exact inventory.
});

