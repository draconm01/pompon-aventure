/* PA-AUD-04: offline availability; cached assets are versioned separately from progress. */
const offlineUi={label:'Hors connexion : vérification en cours.',retry:false,button:'Réessayer le cache',registration:null,serial:0,initialized:false,progress:null};
function offlineNative(){
  try{
    const c=window.Capacitor;
    return !!(c&&((typeof c.isNativePlatform==='function'&&c.isNativePlatform())||
      (typeof c.getPlatform==='function'&&c.getPlatform()!=='web')||
      (c.platform&&c.platform!=='web')));
  }catch(e){return false;}
}
function offlinePack(){
  const m=document.querySelector('meta[name="pompon-offline-pack"]');
  const a=m&&/^(\d+):(\d+)$/.exec(m.content);
  return a?{total:Number(a[1]),bytes:Number(a[2])}:null;
}
function offlineMo(bytes){return (bytes/1000000).toFixed(1).replace('.',',')+' Mo';}
function offlinePrepareMessage(){
  const pack=offlinePack();
  return 'Hors connexion non préparé. '+(pack?'Pack : '+pack.total+' ressources (~'+offlineMo(pack.bytes)+'). ':'')+'Prépare-le une fois, avec Internet.';
}
function expectedOfflineWorker(worker){
  try{return !!worker&&worker.scriptURL===new URL('./sw.js',location.href).href;}catch(e){return false;}
}
function offlineBadge(){
  const target=document.querySelector('#offlineStatus');
  if(target)target.textContent=offlineUi.label;
  const retry=document.querySelector('#offlineRetry');
  if(retry){retry.hidden=!offlineUi.retry;retry.textContent=offlineUi.button;retry.onclick=retryOffline;}
}
function offlineLabel(text,retry=false,button='Réessayer le cache'){
  offlineUi.label=text;offlineUi.retry=retry;offlineUi.button=button;offlineBadge();
}
function preparationLabel(){
  const p=offlineUi.progress,pack=offlinePack();
  const amount=p?(p.available+'/'+p.total+' ressources, '+offlineMo(p.bytes)+' / '+offlineMo(p.totalBytes)):
    (pack?(pack.total+' ressources, ~'+offlineMo(pack.bytes)):'inventaire en cours');
  return 'Préparation hors connexion : '+amount+'. Laisse Pompon ouvert.';
}
function workerStatus(worker,type='POMPON_STATUS',timeout=15000){
  return new Promise((resolve,reject)=>{
    if(!expectedOfflineWorker(worker)){reject(new Error('Service worker absent'));return;}
    const ch=new MessageChannel();
    const timer=setTimeout(()=>{ch.port1.close();reject(new Error('Délai de vérification dépassé'));},timeout);
    ch.port1.onmessage=(event)=>{
      clearTimeout(timer);ch.port1.close();
      const d=event.data;
      if(d&&d.type==='POMPON_STATUS_RESULT'&&typeof d.version==='string'&&typeof d.ready==='boolean'&&Number.isInteger(d.total)&&Number.isInteger(d.available))resolve(d);
      else reject(new Error('Réponse de cache invalide'));
    };
    try{worker.postMessage({type},[ch.port2]);}catch(e){clearTimeout(timer);ch.port1.close();reject(e);}
  });
}
async function inspectOffline(){
  const serial=++offlineUi.serial;
  const reg=offlineUi.registration;
  const worker=navigator.serviceWorker.controller;
  if(!expectedOfflineWorker(worker)){
    if(reg&&(reg.installing||reg.waiting||reg.active)){
      offlineLabel(preparationLabel());
    }else{
      offlineUi.progress=null;
      offlineLabel(offlinePrepareMessage(),true,'Préparer hors connexion');
    }
    return;
  }
  try{
    const status=await workerStatus(worker);
    if(serial!==offlineUi.serial)return;
    const tag=status.version.slice(0,12);
    let next=null;
    if(reg&&reg.waiting){
      try{next=await workerStatus(reg.waiting);}catch(e){/* The current cache remains unaffected. */}
    }
    if(serial!==offlineUi.serial)return;
    const nextNote=next&&next.ready?' Mise à jour v. '+next.version.slice(0,12)+' prête : ferme tous les onglets Pompon, puis rouvre-le.':'';
    if(!status.ready){
      offlineLabel('Cache incomplet ('+status.available+'/'+status.total+') : hors connexion non garanti. Reconnecte-toi puis réessaie.'+nextNote,true);
      return;
    }
    let label='Prêt hors connexion sur ce navigateur (v. '+tag+').'+nextNote;
    if(reg&&reg.installing){
      label+=' Mise à jour en préparation. '+preparationLabel();
    }else{offlineUi.progress=null;}
    offlineLabel(label);
  }catch(e){
    if(serial===offlineUi.serial)offlineLabel('Disponibilité hors connexion non confirmée. Reconnecte-toi puis réessaie.',true);
  }
}
function watchOfflineRegistration(reg){
  offlineUi.registration=reg;
  const watch=(w)=>{
    if(!w)return;
    w.addEventListener('statechange',()=>inspectOffline());
  };
  watch(reg.installing);watch(reg.waiting);
  reg.addEventListener('updatefound',()=>{offlineUi.progress=null;watch(reg.installing);inspectOffline();});
}
async function retryOffline(){
  offlineLabel('Vérification du cache en cours.');
  try{
    const worker=navigator.serviceWorker.controller;
    if(expectedOfflineWorker(worker)){
      await workerStatus(worker,'POMPON_REPAIR',600000);
    }else{
      const pack=offlinePack();
      if(pack&&navigator.storage&&typeof navigator.storage.estimate==='function'){
        try{
          const q=await navigator.storage.estimate();
          if(Number.isFinite(q.quota)&&Number.isFinite(q.usage)&&q.quota-q.usage<pack.bytes){
            offlineLabel('Espace disponible insuffisant selon le navigateur pour le pack (~'+offlineMo(pack.bytes)+'). Libère de l’espace, puis réessaie.',true,'Préparer hors connexion');
            return;
          }
        }catch(e){/* Actual cache writes still enforce quota and never falsely confirm. */}
      }
      offlineLabel(preparationLabel());
      if(offlineUi.registration)await offlineUi.registration.update();
      else await registerOffline();
    }
    await inspectOffline();
  }catch(e){offlineLabel('Cache hors connexion non confirmé. Reconnecte-toi puis réessaie.',true);}
}
async function registerOffline(){
  const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  watchOfflineRegistration(reg);
  await inspectOffline();
}
function initOffline(){
  if(offlineUi.initialized)return;
  offlineUi.initialized=true;
  if(offlineNative()){
    offlineLabel('Application installée : contenu local de cette APK (pas de cache Web).');return;
  }
  if(location.protocol==='file:'){
    offlineLabel('Fichier HTML local : hors connexion. Audios locaux séparés, lecture selon le navigateur.');return;
  }
  if(!window.isSecureContext||!('serviceWorker' in navigator)){
    offlineLabel('Hors connexion Web non préparé : HTTPS et service worker compatibles nécessaires.');return;
  }
  const link=document.createElement('link');
  link.rel='manifest';link.href='./manifest.webmanifest';document.head.appendChild(link);
  navigator.serviceWorker.addEventListener('controllerchange',()=>inspectOffline());
  navigator.serviceWorker.addEventListener('message',event=>{
    const d=event.data;
    if(!expectedOfflineWorker(event.source)||!d||d.type!=='POMPON_PROGRESS'||!Number.isInteger(d.available)||!Number.isInteger(d.total)||
        !Number.isFinite(d.bytes)||!Number.isFinite(d.totalBytes))return;
    offlineUi.progress=d;
    if(expectedOfflineWorker(navigator.serviceWorker.controller))inspectOffline();
    else offlineLabel(preparationLabel());
  });
  window.addEventListener('online',()=>inspectOffline());
  window.addEventListener('offline',()=>inspectOffline());
  window.addEventListener('pageshow',()=>inspectOffline());
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')inspectOffline();});
  // No large download until the adult explicitly chooses preparation.
  navigator.serviceWorker.getRegistration().then(reg=>{
    if(reg&&reg.scope===new URL('./',location.href).href&&
       [reg.active,reg.waiting,reg.installing].some(expectedOfflineWorker)){
      watchOfflineRegistration(reg);return inspectOffline();
    }
    offlineLabel(offlinePrepareMessage(),true,'Préparer hors connexion');
  }).catch(()=>offlineLabel(offlinePrepareMessage(),true,'Préparer hors connexion'));
}
