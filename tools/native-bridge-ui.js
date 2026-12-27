let nativeVoices=[];
let androidVoiceState='initializing';
let voiceRequestSerial=0;
function nativeVoicePlugin() {
  const cap=window.Capacitor;
  return cap && cap.Plugins && cap.Plugins.PomponVoice;
}
const voiceLabels={
  'initializing':['Initialisation Android','Attends un instant puis relance le test.'],
  'engine-unavailable':['Moteur Android indisponible','Vérifie le moteur de synthèse vocale dans les paramètres Android. Les activités et les effets restent distincts.'],
  'no-offline-french':['Aucune voix française hors ligne','Demande à un adulte d’installer une voix française hors ligne dans les paramètres de synthèse vocale Android.'],
  'completed':['Lecture terminée (moteur)',''],
  'interrupted':['Lecture interrompue',''],
  'timeout':['Lecture non confirmée','Le moteur Android n’a pas confirmé le résultat.'],
  'synthesis-error':['Échec audio Android','Le moteur a refusé la lecture. Vérifie la voix hors ligne et réessaie.'],
  'invalid-text':['Aucune consigne à lire','']
};
function applyNativeVoiceResult(result,serial){
  if(serial!==voiceRequestSerial) return;
  const [label,detail]=voiceLabels[result && result.status]||voiceLabels['synthesis-error'];
  audioDiagnostics.lastVoiceStatus=label;
  audioDiagnostics.lastVoiceError=detail;
  audioDiagnostics.lastVoiceName=result && result.voice||'';
  refreshAudioDiagnostics();
}
function updateNativeVoiceList(retry=0){
  const plugin=nativeVoicePlugin();
  if(!plugin)return;
  plugin.voices().then(r=>{
    nativeVoices=(r && Array.isArray(r.voices)?r.voices:[]).filter(v=>v && v.localService===true && /^fr(?:-|$)/i.test(v.lang||'') && typeof v.name==='string');
    androidVoiceState=r && r.status||'engine-unavailable';
    refreshAudioDiagnostics();
    const c=document.querySelector('#pChildVoice'),a=document.querySelector('#pAdultVoice');
    if(c && a){
      const childValue=c.value||state.settings.childVoiceId;
      const adultValue=a.value||state.settings.adultVoiceId;
      c.innerHTML=voiceOptions(childValue);
      a.innerHTML=voiceOptions(adultValue);
    }
    if(androidVoiceState==='initializing' && retry<7) setTimeout(()=>updateNativeVoiceList(retry+1),400);
  }).catch(()=>{androidVoiceState='engine-unavailable';refreshAudioDiagnostics();});
}
function frVoices(){
  if(nativeVoicePlugin())return nativeVoices;
  try { return ('speechSynthesis' in window?speechSynthesis.getVoices():[]).filter(v=>(v.lang||'').toLowerCase().startsWith('fr') && v.localService===true); }
  catch { return []; }
}
function voiceOptions(selected){
  return '<option value="">Automatique</option>'+frVoices().map(v=>{
    const id=v.voiceURI||v.name;
    return '<option value="'+esc(id)+'" '+(id===selected?'selected':'')+'>'+esc(v.name)+' • hors ligne</option>';
  }).join('');
}
function stopVoice(){
  voiceRequestSerial++;
  const plugin=nativeVoicePlugin();
  if(plugin){plugin.stop().catch(()=>{});return;}
  try{ if('speechSynthesis' in window) speechSynthesis.cancel(); }catch{}
}
function refreshAudioDiagnostics(){
  audioDiagnostics.contextState=audioCtx?.state||'non initialisé';
  const el=document.querySelector('#audioDiagnosticText');
  if(!el)return;
  const android=!!nativeVoicePlugin();
  const status=android && (voiceLabels[androidVoiceState]||[])[0];
  const attrs=[
    ['Source de la voix',android?'Synthèse Android native':'Synthèse du navigateur'],
    ['Moteur Android',status || (android?'Prêt':'Sans objet')],
    ['AudioContext (effets)',audioDiagnostics.contextState],
    ['Voix françaises hors ligne',String(frVoices().length)],
    ['Dernier test voix',audioDiagnostics.lastVoiceStatus+(audioDiagnostics.lastVoiceName?' ('+audioDiagnostics.lastVoiceName+')':'')],
    ['Dernier test effets',audioDiagnostics.lastEffectStatus]
  ];
  if(audioDiagnostics.lastVoiceError)attrs.push(['Info voix',audioDiagnostics.lastVoiceError]);
  if(audioDiagnostics.lastError)attrs.push(['Info effets',audioDiagnostics.lastError]);
  el.innerHTML=attrs.map(([label,value])=>'<b>'+esc(label)+' :</b> '+esc(value)).join('<br>');
}
function speak(text,role='child'){
  if(!text)return false;
  const serial=++voiceRequestSerial;
  const volume=Math.max(0,Math.min(1,(state.settings.masterVolume??.9)*(state.settings.voiceVolume??.95)));
  audioDiagnostics.lastVoiceName='';
  audioDiagnostics.lastVoiceError='';
  if(!state.settings.voiceEnabled || !volume){
    audioDiagnostics.lastVoiceStatus='Voix désactivée ou volume à zéro';
    refreshAudioDiagnostics();
    return false;
  }
  const wanted=role==='adult'?state.settings.adultVoiceId:state.settings.childVoiceId;
  const other=role==='adult'?state.settings.childVoiceId:state.settings.adultVoiceId;
  const plugin=nativeVoicePlugin();
  if(plugin){
    audioDiagnostics.lastVoiceStatus='Lecture demandée au moteur Android';
    refreshAudioDiagnostics();
    plugin.speak({text,role,volume,preferred:wanted,other}).then(r=>applyNativeVoiceResult(r,serial))
      .catch(()=>applyNativeVoiceResult({status:'engine-unavailable'},serial));
    return true;
  }
  if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){
    audioDiagnostics.lastVoiceStatus='Synthèse du navigateur indisponible';
    audioDiagnostics.lastVoiceError='Les boutons et effets peuvent fonctionner même sans synthèse.';
    refreshAudioDiagnostics();
    return false;
  }
  try{
    const voices=frVoices();
    const voice=voices.find(v=>(v.voiceURI||v.name)===wanted)||voices.find(v=>(v.voiceURI||v.name)!==other)||voices[0];
    if(!voice){
      audioDiagnostics.lastVoiceStatus='Aucune voix française hors ligne du navigateur';
      refreshAudioDiagnostics();
      return false;
    }
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang=voice.lang||'fr-FR';
    u.voice=voice;
    u.rate=role==='adult'?.86:.94;
    u.pitch=role==='adult'?.96:1.28;
    u.volume=volume;
    audioDiagnostics.lastVoiceName=voice.name;
    audioDiagnostics.lastVoiceStatus='Lecture demandée au navigateur';
    u.onstart=()=>{if(serial===voiceRequestSerial){audioDiagnostics.lastVoiceStatus='Lecture en cours';refreshAudioDiagnostics();}};
    u.onend=()=>{if(serial===voiceRequestSerial){audioDiagnostics.lastVoiceStatus='Lecture terminée (moteur)';refreshAudioDiagnostics();}};
    u.onerror=e=>{if(serial===voiceRequestSerial){audioDiagnostics.lastVoiceStatus='Échec de la synthèse du navigateur';audioDiagnostics.lastVoiceError=e?.error||'';refreshAudioDiagnostics();}};
    speechSynthesis.speak(u);
    refreshAudioDiagnostics();
    return true;
  }catch{
    audioDiagnostics.lastVoiceStatus='Échec de la synthèse du navigateur';
    refreshAudioDiagnostics();
    return false;
  }
}
