let storageFault = '';
let storageReadBlocked = false;
function showStorageNotice() {
  const box=document.querySelector('#localStorageNotice');
  if(box){box.textContent=storageFault;box.hidden=!storageFault;}
}
function defaultsCopy() {
  // Defaults contain only JSON data, not functions, Dates, Maps or circular links.
  return typeof window.structuredClone==='function' ? window.structuredClone(defaults) : JSON.parse(JSON.stringify(defaults));
}
function loadState() {
  let raw;
  const fresh=defaultsCopy();
  try { raw=localStorage.getItem(KEY); }
  catch {
    storageFault='Stockage local indisponible : la progression n’est pas enregistrée.';
    storageReadBlocked=true;
    return fresh;
  }
  if(!raw) return fresh;
  try {
    const parsed=JSON.parse(raw);
    if(!parsed || typeof parsed!=='object' || Array.isArray(parsed)) throw new Error('Profil invalide');
    return {
      ...fresh,...parsed,
      profile:{...defaults.profile,...parsed.profile},
      mastery:{...defaults.mastery,...(parsed.mastery||{})},
      settings:{...defaults.settings,...parsed.settings},
      stars:parsed.stars && typeof parsed.stars==='object' && !Array.isArray(parsed.stars)?parsed.stars:{},
      stickers:Array.isArray(parsed.stickers)?parsed.stickers:[],
      sessions:Array.isArray(parsed.sessions)?parsed.sessions.filter(s=>s && typeof s.date==='string' && typeof s.skill==='string'):[]
    };
  } catch {
    storageFault='Les données locales sont illisibles. Elles sont conservées sans être remplacées ; la nouvelle progression n’est pas enregistrée.';
    storageReadBlocked=true;
    return fresh;
  }
}
function saveState(candidate) {
  if(storageReadBlocked){showStorageNotice();return false;}
  if(candidate.settings.parentPin){
    storageFault='Le code parental doit d’abord être sécurisé. Ouvre l’espace parent avec ton code habituel ; les nouvelles données ne sont pas encore enregistrées.';
    showStorageNotice();
    return false;
  }
  try {
    localStorage.setItem(KEY,JSON.stringify(candidate));
    storageFault='';
    showStorageNotice();
    return true;
  } catch {
    storageFault='Enregistrement impossible sur cet appareil. La progression de cette ouverture est provisoire.';
    showStorageNotice();
    return false;
  }
}
function resetState() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(KEY+':parent-attempts');
  } catch {
    storageFault='Réinitialisation non confirmée : le stockage local est indisponible.';
    showStorageNotice();
    return null;
  }
  storageReadBlocked=false;
  storageFault='';
  showStorageNotice();
  return defaultsCopy();
}
