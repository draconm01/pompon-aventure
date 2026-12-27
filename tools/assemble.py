"""Generate exact, single HTML Pompon QA candidate from audited Alpha 1.4."""
import base64
import hashlib
from pathlib import Path
import re
import sys

here=Path(__file__).resolve().parent
def snippet(name):
    return (here/name).read_text().rstrip()
html=snippet('alpha14.html')+'\n'
def replace(old,new):
    global html
    n=html.count(old)
    if n!=1:
        raise ValueError(f'Unexpected anchor ({n}): {old[:90]}')
    html=html.replace(old,new,1)
def block(start,end,new):
    global html
    idx=html.index(start)
    last=html.index(end,idx+len(start))
    html=html[:idx]+new+'\n'+html[last:]

assert hashlib.sha256((here/'alpha14.html').read_bytes()).hexdigest() == 'a2e6737f813fd48358228dfd2efbdd44586c0c9c65170c0a5a3af5964f9d404b'
# WebView 83 implements nullish coalescing, but not ES2021 logical assignment.
replace("wordBank.forEach(w=>{w.category??='base';w.familiarity??='core';w.definition??="+chr(96)+"Le mot "+chr(36)+"{w.label}."+chr(96)+";});",
        "wordBank.forEach(w=>{if(w.category==null)w.category='base';if(w.familiarity==null)w.familiarity='core';if(w.definition==null)w.definition="+chr(96)+"Le mot "+chr(36)+"{w.label}."+chr(96)+";});")
replace("faith:true, parentPin:'', voiceEnabled","faith:true, parentPin:'', parentPinHash:null, voiceEnabled")
block("function loadState()", "const app = document.querySelector", snippet('storage.js')+'\n\n'+snippet('pin-helper.js')+'\n')
replace("function persist(){ saveState(state); }","function persist(){ return saveState(state); }")
replace("lastError:'',lastVoiceName:","lastError:'',lastVoiceError:'',lastVoiceName:")
block("function frVoices()", "function ensureAudio()", snippet('native-bridge-ui.js')+"""
function installAudioUnlock(){
  if(audioUnlockInstalled)return;
  audioUnlockInstalled=true;
  const unlock=()=>{ensureAudio();try{if(!nativeVoicePlugin()&&'speechSynthesis' in window)speechSynthesis.resume()}catch{};refreshAudioDiagnostics();};
  ['pointerdown','touchstart','keydown'].forEach(ev=>document.addEventListener(ev,unlock,{once:true,passive:true}));
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'){unlock();return;}
    stopVoice();
    if(musicTimer)clearInterval(musicTimer);
    musicTimer=null;
  });
  window.addEventListener('pageshow',unlock);
}""")
replace("function syncMusic(){if(!state.settings.musicEnabled","function syncMusic(){if(document.visibilityState==='hidden'||!state.settings.musicEnabled")
replace("function go(next){clearInterval(sessionTimer);","function go(next){stopVoice();clearInterval(sessionTimer);")
replace("speak("+ chr(96)+"Bonjour ${state.profile.name}. Je suis Pompon. On part à l’aventure ensemble ?"+chr(96)+",'child')","speak('Bonjour ! Je suis Pompon. On part à l’aventure ensemble ?','child')")
replace("if(prompt)setTimeout(()=>speak(strip(prompt),role),150);",
    "if(prompt){const active=game,round=game.round;setTimeout(()=>{if(game===active&&game.round===round&&!game.locked)speak(strip(prompt),role);},150);}")
replace("document.querySelector('#validateTrace').onclick=e=>{game.attempts++;",
    "document.querySelector('#validateTrace').onclick=e=>{if(game.locked)return;game.attempts++;")
replace("feedback('Bravo pour ton tracé !');fx('success');speak('Bravo pour ton tracé !','child');setTimeout(nextRound,700)",
    "e.currentTarget.disabled=true;feedback('Bravo pour ton tracé !');fx('success');speak('Bravo pour ton tracé !','child');const active=game;setTimeout(()=>{if(game===active)nextRound();},700)")
replace("state.stickers.push(id)});persist();","state.stickers.push(id)});const saved=persist();")
replace("${formatDuration(seconds)}.${masteryLine}"+chr(96)+",()=>go",
    "${formatDuration(seconds)}.${masteryLine}<br><small>${saved?'Séance enregistrée.':'Séance non enregistrée sur cet appareil.'}</small>"+chr(96)+",()=>go")
block("function openParentGate()", "function renderParent()",snippet('gate.js'))
replace('Nouveau PIN parental<input id="pPin" type="password" inputmode="numeric" maxlength="6" placeholder="Laisser vide pour conserver"></label>',
    'Nouveau PIN parental<input id="pPin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" placeholder="4 à 6 chiffres (facultatif)"><small>Conseillé pour protéger l’espace parent. Vide : ne rien changer.</small></label>')
replace('<button class="primary" id="saveParent">Enregistrer</button></div></section>',
    '<button class="primary" id="saveParent">Enregistrer</button></div><p id="parentSaveStatus" role="status"></p></section>')
replace("Cet outil vérifie la synthèse vocale et le moteur audio disponibles sur cet appareil. Une voix finale enregistrée pourra ensuite remplacer le TTS système sans changer les jeux.",
    "Sur Android, seules les voix françaises locales sont proposées. Le moteur peut signaler une lecture terminée sans confirmer qu’elle était audible. Les effets se testent séparément.")
replace("const voices=frVoices();const opts=(sel)=>"+chr(96)+'<option value="">Automatique</option>${voices.map(v=>'+chr(96)+'<option value="${esc(v.voiceURI||v.name)}" ${(v.voiceURI||v.name)===sel?\'selected\':\'\'}>${esc(v.name)}${v.localService?\' • hors ligne\':\'\'}</option>'+chr(96)+").join('')}"+chr(96)+";vp.innerHTML=",
    "const opts=voiceOptions;vp.innerHTML=")
replace("()=>{try{speechSynthesis?.cancel?.()}catch{};if(audioCtx","()=>{stopVoice();if(audioCtx")
replace("audioDiagnostics.lastError='';audioDiagnostics.lastVoiceStatus='Non testé';","audioDiagnostics.lastError='';audioDiagnostics.lastVoiceError='';audioDiagnostics.lastVoiceName='';audioDiagnostics.lastVoiceStatus='Non testé';")
replace("ensureAudio();setTimeout(refreshAudioDiagnostics,200)};","ensureAudio();updateNativeVoiceList();setTimeout(refreshAudioDiagnostics,200)};")
replace("  refreshAudioDiagnostics();\n  document.querySelector('#saveParent')",
        "  refreshAudioDiagnostics();updateNativeVoiceList();\n  document.querySelector('#saveParent')")
block("  document.querySelector('#saveParent').onclick=", "  document.querySelector('#resetAll')",snippet('save-parent.js'))
replace("state=resetState();screen='home';render()","const clean=resetState();if(clean){stopVoice();saveGateAttempt();state=clean;screen='home';render();}")
replace("render();</script></body></html>","""render();
showStorageNotice();
if(window.pomponBootReady)window.pomponBootReady();
if(state.settings.parentPin && !state.settings.parentPinHash) migrateLegacyPin().catch(()=>{
  storageFault='Le code parental existant n’a pas pu être sécurisé. Mets à jour Android System WebView ; les nouvelles données ne sont pas enregistrées.';
  showStorageNotice();
});
</script></body></html>""")
replace('<title>Pompon Aventure V5 — Refonte unifiée</title>',
        '<title>Pompon Aventure V5 — Alpha 1.5.1 TEST</title>')
replace('• Refonte V5</div></main>', '• V5 Alpha 1.5.1 TEST</div></main>')
replace('</style></head><body><div id="app"></div><script>',
        '''
.boot-notice,.storage-notice {max-width:780px;margin:12px auto;padding:12px 16px;background:#fff2da;color:#422929;border:1px solid #e8ba70;border-radius:12px}
.storage-notice {position:relative;z-index:90}
#parentSaveStatus {font-weight:700;color:#9a362f}
</style></head><body><div id="localStorageNotice" class="storage-notice" role="status" hidden></div><div id="app"><p class="boot-notice">Chargement de Pompon…</p></div><script>'''+snippet('boot.js')+'</script><script>')
scripts=re.findall(r'<script>(.*?)</script>',html,re.S)
assert len(scripts)==2 and not re.search(r'<script\s+[^>]*>',html)
hashes=' '.join("'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'" for s in scripts)
policy="default-src 'none'; script-src "+hashes+"; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"
replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'">')
for arg in sys.argv[1:]:
    output=Path(arg)
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(html)
