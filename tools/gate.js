function openParentGate(){
  if(document.querySelector('#gateInput'))return;
  stopVoice();
  const m=document.createElement('div');
  m.className='modal';
  const hasPin=!!(state.settings.parentPinHash||state.settings.parentPin);
  const a=12+Math.floor(Math.random()*8),b=12+Math.floor(Math.random()*8);
  m.innerHTML='<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="gateTitle"><h2 id="gateTitle">🔐 Espace parent</h2><p>'+
    (hasPin?'Entrez votre code parental.':'Pour vérifier qu’un adulte est présent : combien font '+a+' × '+b+' ?')+
    '</p><label class="field">'+(hasPin?'Code':'Réponse')+'<input id="gateInput" inputmode="numeric" type="'+(hasPin?'password':'text')+'" autocomplete="off" maxlength="6"></label>'+
    '<div class="toolbar"><button class="secondary" id="gateCancel">Annuler</button><button class="primary" id="gateGo">Continuer</button></div><div id="gateError" role="status" style="color:#9a362f;font-weight:800"></div></div>';
  document.body.appendChild(m);
  const input=m.querySelector('#gateInput'),send=m.querySelector('#gateGo'),error=m.querySelector('#gateError');
  const cooldown=()=>{const seconds=gateWait(); if(seconds)error.textContent='Trop d’essais. Réessaie dans '+seconds+' s.';return seconds;};
  cooldown();
  input.focus();
  m.querySelector('#gateCancel').onclick=()=>m.remove();
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();send.click();}else if(e.key==='Escape'){m.remove();}};
  send.onclick=async()=>{
    if(send.disabled||cooldown())return;
    const value=input.value.trim();
    send.disabled=true;
    try{
      let ok=false;
      if(hasPin){
        const record=state.settings.parentPinHash;
        ok=/^\d{4,6}$/.test(value) && (record?await checkPin(value,record):value===state.settings.parentPin);
        if(ok && !record){
          try { await migrateLegacyPin(); } catch {}
        }
      } else {
        ok=/^\d{3}$/.test(value) && Number(value)===a*b;
      }
      if(!m.isConnected)return;
      if(ok){saveGateAttempt();m.remove();go('parent');return;}
      saveGateAttempt(true);
      if(!cooldown())error.textContent=hasPin?gateMessage:'Réponse incorrecte.';
      input.value='';
      input.focus();
    }catch(e){if(m.isConnected)error.textContent=e.message||'La vérification du code a échoué.';}
    finally{send.disabled=false;}
  };
}
