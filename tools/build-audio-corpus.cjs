const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const src=fs.readFileSync('docs/index.html','utf8');
const clip=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+1));
const norm=t=>String(t).normalize('NFC').replace(/\s+/gu,' ').trim();
const rows=new Map();
const add=(text,role='child',spokenText)=>{text=norm(text);if(!text||text.includes('<')||text.includes('${')||text.length>2000)return;const id='v-'+crypto.createHash('sha256').update(role+'\0'+text).digest('hex').slice(0,20);rows.set(role+'\0'+text,{id,text,role,...(spokenText?{spokenText}: {})})};
const walk=x=>{if(typeof x==='string')add(x);else if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))if(!['emoji','e','visual','html','icon','id','kind','hex','css','ae','fe','modelEmoji'].includes(k))walk(v)};
let seed=12345678;const seeded=Object.create(Math);seeded.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const ctx=vm.createContext({add,walk,console,Math:seeded});
const prefix=`const shuffle=x=>Array.from(x).sort(()=>Math.random()-.5);const esc=s=>s;const emojiLabel=x=>EMOJI_NAMES[x]||'image';let game={round:0,rounds:5};const cognitiveLevel=()=>1;`;


const extract=(name)=>{const a=src.indexOf('const '+name);if(a<0)return '';let b=src.indexOf('\n];',a);if(b<0)throw Error(name);return src.slice(a,b+3)};
const declarations=clip('const SECTION_COLORS','function atelierPickAnswer')+clip('const COMPREHENSION_ROUNDS','function gameComprehension')+clip('const COUNT_SCENES','function gameChercheCompte')+extract('LISTE_POMPON_WORDS')+extract('STORY_ORDERS')+clip('const SECTION_ROUNDS','function sectionCountRound')+clip('function sectionCompareRound','function renderSectionGame');
const emoji=clip('const EMOJI_NAMES','function emojiLabel');
vm.runInContext(prefix+clip('const wordBank =','function explainWord')+extract('emotions')+extract('stories')+emoji+declarations+`
function collect(r){for(const k of ['prompt','success','successSay','hint','hintSay','help2','help2Say'])if(r[k])add(r[k]);for(const c of r.choices||r.options||[])if(c?.aria)add(c.aria);}
const homophones={ba:'bah',bou:'boue',ca:'cas',cha:'chat',chau:'chaud',ci:'si',co:'co',di:'dit',fo:'faux',fu:'fut',hi:'i',ju:'jus',lé:'les',li:'lit',mi:'mie',mo:'mot',na:"n’a",no:'nos',pa:'pas',po:'peau',poi:'pois',ra:'rat',ro:'rot',so:'seau',té:'thé',to:'tôt',tro:'trop',vi:'vie',bis:'bisse',bri:'brie',cho:'cho',croi:'croix',é:'été'.slice(0,1),lu:'lue',mé:'mes',pi:'pie',pla:'plat',rè:'raie',sa:'ça',tam:'tam',va:'vas',ar:'art',bo:'beau',bro:'bro',cham:'champ',dau:'dos',es:'esse',gi:'gît',gom:'gomme',lam:'lame',man:'ment',o:'eau',pas:'passe',ri:'riz',tor:'tor',tou:'tout',voi:'voix'};
for(const w of wordBank){
 add(w.label);add(w.label+'. '+w.definition+' Si ce mot est nouveau pour toi, tu peux demander à un adulte de t’en parler.','adult');
 add('Quel mot commence comme « '+w.label+' » ?');add('Quel mot rime le mieux avec « '+w.label+' » ?');add('Écoute bien : « '+w.label+' ». Touche l’image de '+w.label+'.');
 add('Pompon montre '+w.label+'.');add('Oui ! '+w.label+' est '+CATEGORY_LABELS[w.category].answer+'.');
}
for(const r of syllableRounds){const t=r.syllable,p=homophones[t]||t;add(t,'child',p);add(t+'… '+t+'.','child',p+'. '+p+'.');add('Réécouter « '+t+' »');for(const mode of [true,false]){const a=mode?'Trouve toutes les images dont le mot commence par':'Touche l’image dont le mot commence par';add('Écoute : « '+t+' ». '+a+' « '+t+' ».','child','Écoute : '+p+'. '+a+' '+p+'.');}}
for(const w of wordBank){add('Écoute le début de « '+w.label+' ». Quel mot commence par le même son ?');}
for(const w of [...MS_SYLLABLES,...GS_SYLLABLES]){collect(syllableRound([w],[1,2,3,4]));for(const q of w.syll)add(q,'child',homophones[q]||q);}
for(const w of ATELIER_SYLLABLE_WORDS)for(const q of w.syllables){add(q,'child',homophones[q]||q);add('Pas cette syllabe. Écoute le début : « '+q+' ».','child','Pas cette syllabe. Écoute le début : '+(homophones[q]||q)+'.');add('Pompon montre la syllabe « '+q+' ».','child','Pompon montre la syllabe '+(homophones[q]||q)+'.');}
for(const c of Object.values(CATEGORY_LABELS)){add(c.prompt);add('Cherche '+c.answer+'.');}
for(const s of STORY_ORDERS){add('Écoute l’histoire, puis remets les images dans l’ordre. '+s.text);add('Oui ! '+s.text);for(const i of s.images)add(i.label);}
for(const s of stories){add(s.title+'. '+s.text,'adult');add(s.title+'. '+s.text);for(const c of s.choices)add(c);}
for(const w of LISTE_POMPON_WORDS)add(w.label);
for(const v of Object.values(EMOJI_NAMES)){add(v);add('Trouve '+v+'.');add('Trouve les deux '+v+'.');add('Détective : retrouve '+v+'.');}
for(const e of emotions)add(e.label);
for(const c of SECTION_COUNT_ITEMS){add('Combien y a-t-il de '+c.label+' ?');for(let n=1;n<=10;n++){add('Oui ! Il y a '+n+' '+c.label+'.');add(n+' '+c.label);}}
for(let i=0;i<1800;i++){game={round:0,rounds:5};for(const f of [atelierSoundRound,atelierGraphemeRound,atelierSyllableRound,atelierPhonemeRound,comprehensionRound,categoriesRound,...Object.values(SECTION_ROUNDS),()=>sectionCompareRound('ps_grandeur'),()=>sectionCompareRound('ms_plus_moins')])collect(f());}
for(const scene of COUNT_SCENES){add('Combien y a-t-il de '+scene.label+' ?');for(let n=2;n<=6;n++)add('Oui ! Il y a '+n+' '+scene.label+'.');}
for(let n=0;n<=40;n++){add(String(n));add('Le nombre '+n);add(n+' h');add('Carte '+n+' face cachée');}
for(const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){add(letter);add(letter.toLowerCase());add('La lettre '+letter);add('La lettre '+letter.toLowerCase());add('Trace la lettre '+letter+' avec ton doigt.');}
for(const target of [5,10])for(let n=0;n<target;n++)add('Pompon a '+n+' bonbon'+(n>1?'s':'')+'. Combien en manque-t-il pour en avoir '+target+' ?');
`,ctx);
// All fixed spoken strings and labels from explicitly selected UI/exercise regions; no user input.
const exercise=clip('function gameFrame','function finishGame');
for(const m of exercise.matchAll(/'([^'\n\\<>]{2,350})'/gu)){let v=m[1];if(/^\p{Lu}/u.test(v)&&/^[\p{L}\p{N} ,.!?«»’…:–-]+$/u.test(v)&&v.includes(' ')&&!v.includes('data-'))add(v);}
for(const x of ['Bonjour ! Je suis Pompon. On part à l’aventure ensemble ?','Coucou ! Je suis Pompon. On apprend ensemble ?','Bienvenue. Je vais raconter cette histoire doucement, à ton rythme.','Écoute bien :','Oui ! C’était :','miaou','ouaf ouaf','meuh','coin coin','bêê','Réécouter la liste','Réécouter le son','Je ne connais pas','Nouveau mot','Retour','Accueil','Commencer','Continuer','Quitter','Bouton','Réécouter','J’ai terminé','J’ai fini','Terminer la pause','Le Cahier magnifique','Le Cahier des sons','La Clairière','Le Monde musical','Le Monde chrétien','Respirons doucement ensemble.','Touche la pomme puis le ballon.','Touche la fleur puis la voiture.','Touche le livre puis la carotte.','Passer en plein écran','Quitter le plein écran','Réécouter la consigne','Touche les objets dans le même ordre.','Savon','Frotter','Rincer','Chaussettes','Chaussures','Sortir','Préparer','Prendre la cuillère','Manger'])add(x,['Bienvenue. Je vais raconter cette histoire doucement, à ton rythme.','Respirons doucement ensemble.','miaou','ouaf ouaf','meuh','coin coin','bêê'].includes(x)?'adult':'child');
// UI announcements and hand-enumerated finite variants independent of sampling.
const ui=['Couper le son','Activer le son','Mes défis de classe','La Clairière de l’Attention','L’Atelier de Musique','L’Académie des Explorateurs','Le Chemin de Foi','Petite section 3–4 ans','Petite section Ma classe','Moyenne section 4–5 ans','Moyenne section Ma classe','Grande section 5–6 ans','Grande section Ma classe','Petites additions','Majuscules et minuscules','Les syllabes','Continue la suite','Sens propre, sens figuré','Les sons et les mots','J’écris avec Pompon','Le jardin des nombres','La journée de Pompon','Les syllabes de Pompon','Quel est le premier son ?','Ils commencent pareil','Les rimes rigolotes','Écoute et trouve','L’Atelier des mots','Écoute et comprends','Familles de mots','Remets l’histoire dans l’ordre','Retour au Cahier','Trouve-moi','Où est-il passé ?','Le Détective','Le Son Secret','Écoute jusqu’au bout','Les Cartes Éclair','La commande de Pompon','Feu Rouge / Feu Vert','Attends le signal','Remets dans l’ordre','Comment se sent-il ?','Pause mouvement','Détective du quotidien','Cherche et compte','La liste de Pompon','Petit piano','Une histoire avec Jésus','Mission des sons','1 Sons & syllabes Langage 📖','2 Trouve-moi Attention visuelle 👀','3 Pause mouvement Bouger puis revenir au calme 🌿','4 Détective du quotidien Observer et déduire 🔍','image','Do','Ré','Mi','Fa','Sol','La','Si','Effacer','J’ai tracé','Je n’appuie pas','Attends…','Trouve image.','Pomme','Canard'];
for(const x of ui)add(x);
for(let n=1;n<=10;n++){add('Oui ! La suite continue avec '+n+'.');add('Pompon entoure le nombre qui continue la suite : '+n+'.');}
for(let a=1;a<=5;a++)for(let b=1;b<=5;b++){add('Oui ! '+a+' + '+b+' = '+(a+b)+'.','child','Oui ! '+a+' plus '+b+' égale '+(a+b)+'.');add('Pompon entoure la réponse : '+a+' + '+b+' = '+(a+b)+'.','child','Pompon entoure la réponse : '+a+' plus '+b+' égale '+(a+b)+'.');}
const out=[...rows.values()].sort((a,b)=>a.id.localeCompare(b.id));
fs.mkdirSync('docs/audio',{recursive:true});fs.writeFileSync('docs/audio/corpus.json',JSON.stringify(out,null,2)+'\n');console.log(out.length);
