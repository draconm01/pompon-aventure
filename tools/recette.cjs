const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {join,resolve} = require('node:path');
const {createServer} = require('node:http');
const {chromium,devices} = require(process.env.PLAYWRIGHT || '../../apk-addendum/node_modules/playwright');
const HTML=process.argv[2]||join(__dirname,'../app/www/index.html');
const exec=process.env.CHROMIUM || resolve(__dirname,'../../apk-reprise/chromium/chromium');
const OUT=join(__dirname,'../evidence');
const KEY='pompon-aventure-v4-demo';
let checks=0;
function check(name,condition=true){assert.ok(condition,name);checks++;console.log(name+' : OK');}
async function createProfile(p){
  await p.locator('#setupName').fill('Pilote');
  await p.locator('#setupGo').click();
  await p.getByRole('heading',{name:/Bonjour Pilote/}).waitFor();
}
async function challenge(p){
  await p.locator('#parentBtn').click();
  const text=await p.locator('.modal p').textContent();
  const [,a,b]=/([0-9]+)\s*×\s*([0-9]+)/.exec(text);
  assert(+a>=12 && +b>=12);
  await p.locator('#gateInput').fill(String((+a)*(+b)));
  await p.locator('#gateGo').click();
  await p.locator('#pName').waitFor();
}
async function enterPin(p,pin){
  await p.locator('#parentBtn').click();
  await p.locator('#gateInput').fill(pin);
  await p.locator('#gateGo').click();
  await p.locator('#pName').waitFor();
}
async function trace(page,context,isTouch){
  const canvas=page.locator('#traceCanvas');
  await canvas.scrollIntoViewIfNeeded();
  const b=await canvas.boundingBox();
  assert(b && b.height>150);
  const x=Math.floor(b.x+b.width/2), y=Math.floor(b.y+20), end=Math.floor(Math.min(b.y+b.height-12,y+150));
  if(isTouch){
    const dev=await context.newCDPSession(page);
    await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for(let i=1;i<=10;i++) await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(y+(end-y)*i/10)}]});
    await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await dev.detach();
  } else {
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,end,{steps:10});await page.mouse.up();
  }
  await page.locator('#validateTrace').click();
  assert.match(await page.locator('#feedback').textContent(),/Bravo/);
  assert(await page.locator('#validateTrace').isDisabled());
  await page.locator('#validateTrace').evaluate(b=>{b.click();b.click();});
}
(async()=>{
  const text=await fs.readFile(HTML,'utf8');
  const server=createServer((req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1');
    if(url.pathname!=='/'){res.writeHead(404).end();return;}
    res.setHeader('content-type','text/html; charset=utf-8');
    // Simulates inability to parse/run the main script independently from the ES5 starter.
    res.end(url.searchParams.has('no-main')?text.replace(/(<\/script><script>)[\s\S]*?(<\/script>)/,'$1$2'):text);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try{
    browser=await chromium.launch({executablePath:exec,args:['--disable-dev-shm-usage']});
    console.log('Chromium '+browser.version());
    for(const [name,opts] of [['PC',{viewport:{width:1280,height:800}}],['Pixel 5 simulé',devices['Pixel 5']]]){
      const ctx=await browser.newContext(opts);
      try{
        await ctx.addInitScript(()=>{delete window.structuredClone;Object.defineProperty(window.crypto,'randomUUID',{value:undefined});});
        const errors=[],bad=[];
        const page=await ctx.newPage();
        page.on('pageerror',e=>errors.push(String(e)));
        await ctx.route('**/*',r=>{if(r.request().url().startsWith(url))return r.continue();bad.push(r.request().url());return r.abort()});
        await page.goto(url);
        await createProfile(page);
        check(name+' démarre sans structuredClone',await page.evaluate(()=>typeof window.structuredClone==='undefined'));
        await page.locator('[data-world="cahier"]').click();
        await page.locator('[data-game="writing"]').click();
        await page.locator('#validateTrace').click();
        check(name+' refuse un tracé vide',/Trace encore/.test(await page.locator('#feedback').textContent()));
        for(const letter of ['I','L','T','A']){
          await page.waitForFunction(letter=>document.querySelector('.trace-model')?.textContent===letter,letter);
          await trace(page,ctx,opts.hasTouch);
        }
        await page.getByRole('heading',{name:/Bravo/}).waitFor();
        check(name+' confirme la sauvegarde après quatre étapes',/Séance enregistrée/.test(await page.locator('.modal').textContent()));
        await page.getByRole('button',{name:'Continuer',exact:true}).click();
        await challenge(page);
        check(name+' espace parent compte exactement une séance',await page.locator('.stat').filter({hasText:'Sessions'}).locator('b').textContent()==='1');
        check(name+' double-clic non compté',await page.evaluate(k=>{const s=JSON.parse(localStorage[k]).sessions[0];return s.correct===4 && s.attempts===5;},KEY));
        await page.locator('#pPin').fill('12');
        await page.locator('#saveParent').click();
        check(name+' PIN trop court refusé',/4 à 6 chiffres/.test(await page.locator('#parentSaveStatus').textContent()));
        await page.locator('#pPin').fill('7391');
        await page.locator('#pFaith').uncheck();
        await page.locator('#saveParent').click();
        await page.getByRole('heading',{name:'Réglages enregistrés'}).waitFor();
        const value=await page.evaluate(k=>localStorage[k],KEY);
        const settings=JSON.parse(value).settings;
        check(name+' PIN stocké seulement sous forme dérivée salée',!settings.parentPin && /^[0-9a-f]{32}$/.test(settings.parentPinHash.salt) && /^[0-9a-f]{64}$/.test(settings.parentPinHash.digest));
        await page.reload();
        await enterPin(page,'7391');
        check(name+' PIN, séance et réglage repris au rechargement',await page.evaluate(k=>{const s=JSON.parse(localStorage[k]);return s.sessions.length===1 && !s.settings.faith;},KEY));
        if(opts.hasTouch){
          await page.setViewportSize({width:320,height:640});
          await page.locator('#pPin').scrollIntoViewIfNeeded();
          check('Petit écran 320 × 640 sans défilement horizontal',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
          await page.setViewportSize({width:844,height:390});
          check('Rotation paysage conserve la progression affichée',await page.locator('.stat').filter({hasText:'Sessions'}).locator('b').textContent()==='1');
          await page.screenshot({path:join(OUT,'pompon-paysage.png')});
        } else await page.screenshot({path:join(OUT,'pompon-parent.png')});
        check(name+' zéro erreur JavaScript ou requête distante',errors.length===0 && bad.length===0);
        await page.locator('#homeBtn').click();
        await page.locator('#parentBtn').click();
        for(let i=0;i<5;i++){
          await page.locator('#gateInput').fill('4444');
          await page.locator('#gateGo').click();
          await page.waitForFunction(()=>!document.querySelector('#gateGo').disabled);
        }
        check(name+' temporisation après cinq erreurs',/Trop d’essais/.test(await page.locator('#gateError').textContent()));
        await page.reload();
        await page.locator('#parentBtn').click();
        await page.locator('#gateInput').fill('7391');
        await page.locator('#gateGo').click();
        check(name+' temporisation conservée après rechargement',/Trop d’essais/.test(await page.locator('#gateError').textContent()) && await page.locator('#pName').count()===0);
      }finally{await ctx.close();}
    }
    {
      const ctx=await browser.newContext();
      try{
        await ctx.addInitScript(({key})=>{
          delete window.structuredClone;Object.defineProperty(window.crypto,'randomUUID',{value:undefined});
          if(!sessionStorage.seeded){
            sessionStorage.seeded='yes';
            localStorage[key]=JSON.stringify({profile:{name:'Ancien',age:6},settings:{parentPin:'6179',faith:false},
              sessions:[{id:'sample',date:'2026-01-03T08:00:00.000Z',skill:'écriture',attempts:4,correct:4}],stars:{writing:3},stickers:[]});
          }
        },{key:KEY});
        const p=await ctx.newPage();
        await p.goto(url);
        await p.waitForFunction(k=>!!JSON.parse(localStorage[k]).settings.parentPinHash,KEY);
        check('Migration automatique PIN ancien et aucun code clair',await p.evaluate(k=>JSON.parse(localStorage[k]).settings.parentPin==='',KEY));
        await enterPin(p,'6179');
        check('Migration conserve profil, score, étoiles et préférences',await p.evaluate(k=>{const s=JSON.parse(localStorage[k]);return s.profile.name==='Ancien'&&s.profile.age===6&&s.sessions[0].id==='sample'&&s.stars.writing===3&&!s.settings.faith;},KEY));
      }finally{await ctx.close();}
    }
    {
      const ctx=await browser.newContext();
      try{
        await ctx.addInitScript(k=>{localStorage.setItem(k,'{profil endommagé');},KEY);
        const p=await ctx.newPage();
        await p.goto(url);
        await createProfile(p);
        check('Enregistrement corrompu non écrasé et signalé',await p.evaluate(k=>localStorage[k]==='{profil endommagé',KEY) && /illisibles/.test(await p.locator('#localStorageNotice').textContent()));
      }finally{await ctx.close();}
    }
    {
      const ctx=await browser.newContext();
      try{
        await ctx.addInitScript(k=>{
          const write=Storage.prototype.setItem;
          Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException('Test de quota','QuotaExceededError');return write.call(this,key,value);};
        },KEY);
        const p=await ctx.newPage();
        await p.goto(url);
        await createProfile(p);
        check('Quota simulé : pas de panne, sauvegarde non annoncée',/Enregistrement impossible/.test(await p.locator('#localStorageNotice').textContent()));
        await challenge(p);
        await p.locator('#saveParent').click();
        check('Quota simulé : réglages non confirmés',/Réglages non enregistrés/.test(await p.locator('#parentSaveStatus').textContent()));
      }finally{await ctx.close();}
    }
    {
      const ctx=await browser.newContext();
      try{
        const p=await ctx.newPage();
        await p.goto(url+'?no-main');
        await p.getByRole('heading',{name:'Pompon ne peut pas démarrer'}).waitFor();
        check('Sans script principal : message de démarrage lisible et non destructif',/Ne supprime pas/.test(await p.locator('#app').textContent()));
      }finally{await ctx.close();}
    }
    {
      const ctx=await browser.newContext();
      try{
        await ctx.addInitScript(()=>{
          delete window.speechSynthesis;
          window.nativeLog=[];
          window.mockNativeStatus='no-offline-french';
          window.Capacitor={Plugins:{PomponVoice:{
            voices:async()=>({status:window.mockNativeStatus,voices:[{name:'Via Android',voiceURI:'Via Android',lang:'fr-FR',localService:true},{name:'Réseau exclu',lang:'fr-FR',localService:false}]}),
            speak:async (args)=>{window.nativeLog.push(args);return {status:window.mockNativeStatus,voice:window.mockNativeStatus==='completed'?'Via Android':undefined};},
            stop:async()=>{}
          }}};
        });
        const p=await ctx.newPage();
        await p.goto(url);
        await createProfile(p);
        await challenge(p);
        await p.locator('#testChildVoice').click();
        await p.waitForFunction(()=>document.querySelector('#audioDiagnosticText').textContent.includes('Demande à un adulte'));
        check('Pont simulé : aucune voix française locale annoncée quand absente');
        await p.evaluate(()=>{window.mockNativeStatus='completed';});
        await p.locator('#testAdultVoice').click();
        await p.waitForFunction(()=>document.querySelector('#audioDiagnosticText').textContent.includes('Lecture terminée (moteur)'));
        check('Pont simulé : rôles distincts et état du moteur informatif',await p.evaluate(()=>nativeLog[0].role==='child' && nativeLog[1].role==='adult'));
        check('Pont simulé : pas de voix réseau dans le sélecteur',await p.locator('#pAdultVoice option').count()===2 && !/Réseau exclu/.test(await p.locator('#pAdultVoice').textContent()));
        await p.locator('#homeBtn').click();
        await p.locator('#repeatWelcome').click();
        check('Pont simulé : le prénom du profil n’est pas envoyé',await p.evaluate(()=>!nativeLog.at(-1).text.includes('Pilote')));
      }finally{await ctx.close();}
    }
    console.log('TOTAL '+checks+'/'+checks+' contrôles.');
  }finally{if(browser)await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
