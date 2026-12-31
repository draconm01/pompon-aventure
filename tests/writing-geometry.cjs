const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../docs/index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
scripts.forEach(s=>new vm.Script(s));
const source=html.slice(html.indexOf('const WRITING_GUIDES='),html.indexOf('function setupTrace(){'));
const context=vm.createContext({});
vm.runInContext(source+'\n globalThis.check=validateWriting;globalThis.guides=WRITING_GUIDES;',context);
const {check,guides}=context;
let n=0;
function test(name,actual,expected){assert.equal(actual,expected,name);console.log('PASS',name);n++;}
for(const [letter,guide] of Object.entries(guides)){
  test(letter+' exact',check(letter,guide),true);
  test(letter+' approximatif',check(letter,guide.map(s=>s.map(([x,y])=>[x+.035,y-.02]))),true);
  test(letter+' sens inverse',check(letter,guide.map(s=>s.slice().reverse()).reverse()),true);
  test(letter+' vide',check(letter,[]),false);
  test(letter+' point',check(letter,[[[.5,.5]]]),false);
  test(letter+' trop court',check(letter,[[[.49,.42],[.5,.50]]]),false);
  test(letter+' hors modèle',check(letter,[[[.1,.2],[.1,.8]]]),false);
  test(letter+' gribouillage',check(letter,[[[.1,.25],[.8,.7],[.15,.55],[.8,.2],[.1,.8]]]),false);
  test(letter+' répétition excessive',check(letter,[...guide,...guide,...guide]),false);
  test(letter+' ajout parasite',check(letter,[...guide,[[.05,.05],[.95,.05]]]),false);
}
test('L sans pied',check('L',[[[.32,.2],[.32,.8]]]),false);
test('T sans barre',check('T',[guides.T[1]]),false);
test('A sans barre',check('A',[guides.A[0]]),false);
test('T tracé V vidéo',check('T',[[[.26,.15],[.55,.8],[.63,.65],[.63,.39]]]),false);
test('I gribouillage vidéo',check('I',[[[.02,.16],[.35,.24],[.65,.53],[.85,.86],[.05,.44],[.65,.46]]]),false);
test('L gribouillage vidéo',check('L',[[[.2,.17],[.48,.3],[.65,.66],[.22,.42],[.75,.65],[.62,.92]]]),false);
test('A gribouillage vidéo',check('A',[[[.1,.56],[.78,.9],[.29,.12],[.85,.65],[.63,.18]]]),false);
console.log(n+' contrôles géométriques OK');
// Exercise the real pointer handlers and scoring with a minimal DOM/canvas stub.
const setup=html.slice(html.indexOf('function setupTrace(){'),html.indexOf('/* ——— Défis de classe'));
const harness=new vm.Script(source+setup+`
let game={round:0,data:{letter:'I'},locked:false,correct:0,attempts:0};
let scheduled=0, message='';
const handlers={},clear={},submit={disabled:false},canvas={isConnected:true,getContext:()=>({setTransform(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}}),getBoundingClientRect:()=>({width:200,height:200,left:0,top:0}),setPointerCapture(){}};
const document={querySelector:s=>({'#traceCanvas':canvas,'#clearTrace':clear,'#validateTrace':submit})[s]};
const window={devicePixelRatio:2};
function addListener(el,type,fn){el[type]=fn;}
function feedback(t){message=t}function fx(){}function speak(){}function gameDelay(){scheduled++}function nextRound(){}
function stroke(points){const event=(p)=>({pointerId:1,button:0,clientX:p[0]*200,clientY:p[1]*200});canvas.pointerdown(event(points[0]));for(const p of points.slice(1))canvas.pointermove(event(p));canvas.pointerup(event(points[points.length-1]));}
function validate(){submit.click({currentTarget:submit});}
setupTrace();
stroke([[.1,.2],[.8,.7],[.1,.7],[.7,.1]]);validate();
globalThis.bad=[game.correct,game.attempts,scheduled,game.locked];
clear.click();stroke([[.5,.2],[.5,.8]]);validate();validate();
globalThis.good=[game.correct,game.attempts,scheduled,game.locked,submit.disabled];
`);
const integration=vm.createContext({});harness.runInContext(integration);
assert.deepEqual(Array.from(integration.bad),[0,1,0,false]);
assert.deepEqual(Array.from(integration.good),[1,2,1,true,true]);
console.log('PASS intégration: échec sans progression, effacer, succès unique malgré double validation');
