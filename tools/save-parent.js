  document.querySelector('#saveParent').onclick=async(e)=>{
    const button=e.currentTarget;
    if(button.disabled)return;
    const err=document.querySelector('#parentSaveStatus');
    const pin=document.querySelector('#pPin').value.trim();
    if(pin && !/^\d{4,6}$/.test(pin)){err.textContent='Le code parental doit contenir 4 à 6 chiffres.';return;}
    button.disabled=true;
    const byId=id=>document.getElementById(id);
    try{
      const changedProfile={...state.profile,
        name:byId('pName').value.trim()||state.profile.name,
        character:byId('pCharacter').value,
        age:Number(byId('pAge').value)};
      const changedSettings={...state.settings,
        maxSessionMinutes:Number(byId('pTime').value),focus:byId('pFocus').checked,
        voiceEnabled:byId('pVoice').checked,effectsEnabled:byId('pEffects').checked,musicEnabled:byId('pMusic').checked,
        masterVolume:Number(byId('pMasterVolume').value),voiceVolume:Number(byId('pVoiceVolume').value),
        effectsVolume:Number(byId('pEffectsVolume').value),musicVolume:Number(byId('pMusicVolume').value),
        childVoiceId:byId('pChildVoice').value,adultVoiceId:byId('pAdultVoice').value,faith:byId('pFaith').checked};
      if(pin){changedSettings.parentPinHash=await protectPin(pin);changedSettings.parentPin='';}
      if(screen!=='parent'||!button.isConnected)return;
      if(!saveState({...state,profile:changedProfile,settings:changedSettings})){
        err.textContent='Réglages non enregistrés. Aucun changement de code n’a été confirmé.';
        return;
      }
      state.profile=changedProfile;
      state.settings=changedSettings;
      ensureAudio();syncMusic();
      showModal('Réglages enregistrés','Les réglages ont été sauvegardés sur cet appareil.',()=>renderParent());
    }catch(e){if(err.isConnected)err.textContent=e.message||'Réglages non enregistrés.';}
    finally{button.disabled=false;}
  };
