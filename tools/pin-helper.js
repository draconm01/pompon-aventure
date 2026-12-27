// Access gate for children, not encryption of the local profile.
const PIN_ROUNDS=210000;
const gateMessage='Code parental incorrect.';
const gateLockKey=KEY+':parent-attempts';
let gateAttempt={failures:0,until:0};
try {const saved=JSON.parse(localStorage.getItem(gateLockKey)||'null');
  if(saved && Number.isInteger(saved.failures) && saved.failures>=0 && saved.failures<=4 &&
     Number.isFinite(saved.until) && saved.until>=0 && saved.until<=Date.now()+30000) gateAttempt=saved;
}catch{}
function saveGateAttempt(fail=false){
  if(!fail) gateAttempt={failures:0,until:0};
  else if(++gateAttempt.failures>=5) gateAttempt={failures:0,until:Date.now()+30000};
  try{localStorage.setItem(gateLockKey,JSON.stringify(gateAttempt));}catch{}
}
function gateWait(){
  return Math.max(0,Math.ceil((gateAttempt.until-Date.now())/1000));
}
function canSecurePin(){
  return !!(window.crypto && crypto.subtle && typeof TextEncoder==='function');
}
function pinHex(data){
  return Array.from(new Uint8Array(data),n=>('0'+n.toString(16)).slice(-2)).join('');
}
async function derivePin(pin,salt){
  if(!canSecurePin()) throw new Error('Sécurisation locale du code indisponible. Mets à jour Android System WebView ou ouvre la version Web sur une origine sécurisée.');
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
  return pinHex(await crypto.subtle.deriveBits({name:'PBKDF2',salt,hash:'SHA-256',iterations:PIN_ROUNDS},key,256));
}
async function protectPin(pin){
  if(!canSecurePin()) throw new Error('Sécurisation locale du code indisponible. Mets à jour Android System WebView.');
  const salt=crypto.getRandomValues(new Uint8Array(16));
  return {version:1,salt:pinHex(salt),digest:await derivePin(pin,salt)};
}
async function checkPin(pin,record){
  if(!record || record.version!==1 || typeof record.salt!=='string' || typeof record.digest!=='string' ||
      !/^[0-9a-f]{32}$/.test(record.salt) || !/^[0-9a-f]{64}$/.test(record.digest))
    throw new Error('Le code parental enregistré est illisible. Aucun accès n’a été ouvert.');
  const salt=new Uint8Array(record.salt.match(/../g).map(s=>parseInt(s,16)));
  const got=await derivePin(pin,salt);
  let diff=0;
  for(let i=0;i<got.length;i++) diff|=got.charCodeAt(i)^record.digest.charCodeAt(i);
  return diff===0;
}
async function migrateLegacyPin(){
  const old=state.settings.parentPin;
  if(!old || state.settings.parentPinHash || !/^\d{4,6}$/.test(old)) return false;
  const hash=await protectPin(old);
  if(state.settings.parentPin!==old || state.settings.parentPinHash) return true;
  const previous=state.settings;
  state.settings={...previous,parentPinHash:hash,parentPin:''};
  if(saveState(state)) return true;
  state.settings=previous;
  return false;
}
