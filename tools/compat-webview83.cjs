const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync }=require('node:child_process');
const acorn=require('internal/deps/acorn/acorn/dist/acorn');
const [before,after,apk]=process.argv.slice(2);
function sections(path){
  return [...fs.readFileSync(path,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
}
const [boot0,game0]=sections(before);
const [boot1,game1]=sections(after);
assert.equal(boot0,boot1);
acorn.parse(boot1,{ecmaVersion:5});
assert.throws(()=>acorn.parse(game0,{ecmaVersion:2020}),e=>{console.log('Alpha 1.5 : refus ES2020 attendu : '+e.message);return e instanceof SyntaxError;});
acorn.parse(game1,{ecmaVersion:2020});
const directiveGames=game0.replace("w.category??='base';w.familiarity??='core';w.definition??="+String.fromCharCode(96)+"Le mot ${w.label}."+String.fromCharCode(96),
"if(w.category==null)w.category='base';if(w.familiarity==null)w.familiarity='core';if(w.definition==null)w.definition="+String.fromCharCode(96)+"Le mot ${w.label}."+String.fromCharCode(96)).replace('V5 Alpha 1.5 TEST','V5 Alpha 1.5.1 TEST');
assert.equal(game1,directiveGames);
console.log('Alpha 1.5.1 : parseur ES2020 OK et diff JavaScript limité au correctif logique + libellé.');
if(apk){
  const js=execFileSync('unzip',['-p',apk,'assets/native-bridge.js'],{encoding:'utf8'});
  acorn.parse(js,{ecmaVersion:2020});
  console.log('Relais Capacitor embarqué : parseur ES2020 OK.');
}
