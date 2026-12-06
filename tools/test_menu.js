// Проверка «Примера меню»: node tools/test_menu.js
const fs = require('fs'), vm = require('vm'), D = __dirname + '/../android/assets/www/js/';
const ctx = { window: {}, console }; ctx.window = ctx; vm.createContext(ctx);
['data/foods.js'].forEach((f) => vm.runInContext(fs.readFileSync(D + f, 'utf8'), ctx));
const src = fs.readFileSync(D + 'food.js', 'utf8');
const pre = src.slice(0, src.indexOf('const buildMenu')).match(/const (TPL|SHARE) = [\s\S]*?;\n/g) || [];
const body = src.slice(src.indexOf('const buildMenu'), src.indexOf('F.screens.menu'));
const core = fs.readFileSync(D + 'core.js', 'utf8');
const meals = core.match(/F\.MEALS = [^;]+;/)[0];
const code = `var F={};${meals}var FOODS=window.FOODS;F.foodList=()=>FOODS.map((r,i)=>({key:'b'+i,n:r[1],k:r[2],p:r[3],f:r[4],c:r[5]}));var menuSeed=0;var T;var S=()=>({targets:T});${pre.join('')}${body}
var res=[];[[2690,134,67],[2650,130,74],[1620,120,50],[1370,100,45],[2200,150,60]].forEach(([k,p,f])=>{T={kcal:k,p:p,f:f};for(menuSeed=0;menuSeed<3;menuSeed++){const m=buildMenu();let K=0,P=0;Object.values(m).forEach(a=>a.forEach(x=>{K+=x.f.k*x.g/100;P+=x.f.p*x.g/100}));Object.entries(m).forEach(([mm,a])=>{let K2=0,P2=0;a.forEach(x=>{K2+=x.f.k*x.g/100;P2+=x.f.p*x.g/100});if(k==2690)res.push("   "+mm+" "+Math.round(K2)+"/"+Math.round(T.kcal*SHARE[mm])+" P"+Math.round(P2)+"/"+Math.round(T.p*SHARE[mm])+" "+a.map(x=>x.f.n+" "+x.g).join(", "))});res.push(k+'/'+p+' seed'+menuSeed+': '+Math.round(K)+' ккал, '+Math.round(P)+' г белка');}});res`;
console.log(vm.runInContext(code, ctx).join('\n')); process.exit(0);
