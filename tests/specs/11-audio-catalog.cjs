'use strict';
const assert=require('node:assert/strict');
module.exports={id:'11',title:'Catalogue audio : couverture déterministe des activités',browser:true,async run(t,ctx,app){
 await t('Parcours multi-graines : chaque consigne et libellé de bouton annoncé référence un fichier',async()=>{
  await app.freshSetup();await app.createProfile('Profil QA','cm2');
  const missing=JSON.parse(await app.eval(`JSON.stringify((()=>{
    const api=__pompon, misses=new Map();
    const check=(text,role='child',where='')=>{if(typeof text!=='string'||!text.trim())return;const normalized=text.replace(/^\\p{P}+ /u,'').trim();if(!api.voiceParts(normalized,role).length)misses.set(role+'|'+normalized,where)};
    const inspect=(where,role='child')=>{
      check(document.querySelector('.prompt')?.textContent,role,where);
      for(const b of document.querySelectorAll('button'))if(api.shouldAnnounceButton(b))check(api.buttonSpeechLabel(b).replace(/^[^\\p{L}\\p{N}]+/u,''),b.dataset.syllable?'syllable':'child',where+' button');
      const d=api.game?.data||{};
      for(const k of ['success','successSay','hint','hintSay','help2','help2Say','listText'])check(d[k],role,where+' '+k);
    };
    for(const where of ['home','cahier','cahier_sons','clairiere','musicworld','faithworld','academy','mission']){api.go(where);inspect(where)}
    api.go('section');
    for(const domain of api.data.DOMAIN_IDS){const b=document.querySelector('[data-domain-tab="'+domain+'"]');b.click();inspect('section '+domain)}
    const types=[...Object.keys(api.data.SECTION_GAMES),'letters','first_sound','same_start','rhymes','listen_words','atelier_mots','comprehension','categories','histoire_ordre','cherche_compte','liste_pompon','candies','clock','memory','emotions','find','music','faith','breathe','writing','attention_find','vanished','visual_detective','sound_secret','listen_end','flash_cards','pompon_order','super_stop','wait_signal','order_steps','movement','daily_detective','petite_histoire','devine_question','lecture_comprends','consignes_etapes','difference_hunt','listen_noise','memory_places','simon_sons'];
    const old=Math.random;
    try{for(let seed=1;seed<=12;seed++){let rng=seed*173;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
      for(const type of types){api.startGame(type);inspect(type,['faith','breathe'].includes(type)?'adult':'child');if(['atelier_mots','faith','movement','writing'].includes(type)){for(let round=1;round<4;round++){api.game.round=round;api.game.data=null;api.renderGame();inspect(type+' '+round,['faith','breathe'].includes(type)?'adult':'child');}}}}}
    finally{Math.random=old;api.go('home')}
    return [...misses.entries()]
  })())`));
  assert.deepEqual(missing,[],'Clés absentes : '+JSON.stringify(missing));
 });
}};
