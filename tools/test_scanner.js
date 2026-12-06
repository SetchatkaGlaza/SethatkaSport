/* Тест офлайн-декодера штрихкодов на синтетических кадрах: node tools/test_scanner.js */
global.window = {}; global.F = { $: () => null, esc: (x) => x, S: {} };
require('../android/assets/www/js/scanner.js');
const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const G=L.map(p=>p.split('').map(c=>c==='1'?'0':'1').reverse().join(''));
const R=L.map(p=>p.split('').map(c=>c==='1'?'0':'1').join(''));
const PAR=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
function bits13(c){const d=c.split('').map(Number);let b='101';for(let i=0;i<6;i++)b+=(PAR[d[0]][i]==='L'?L:G)[d[i+1]];b+='01010';for(let i=7;i<13;i++)b+=R[d[i]];return b+'101';}
function bits8(c){const d=c.split('').map(Number);let b='101';for(let i=0;i<4;i++)b+=L[d[i]];b+='01010';for(let i=4;i<8;i++)b+=R[d[i]];return b+'101';}
function img(bits,W,H,mod,off,noise,flip){const g=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=200;let bi=Math.floor((x-off)/mod);if(flip)bi=bits.length-1-bi;if(bi>=0&&bi<bits.length&&bits[bi]==='1')v=40;v+=(Math.random()-.5)*noise+(x/W)*60;g[y*W+x]=Math.max(0,Math.min(255,v));}
 const o=new Uint8Array(W*H);for(let i=1;i<W*H-1;i++)o[i]=(g[i-1]+2*g[i]+g[i+1])/4;return o;}
let ok=0,n=0;
for(const [c,f] of [['4607016245485',bits13],['5449000054227',bits13],['0054881013345',bits13],['40170725',bits8],['96385074',bits8]])for(const mod of [2.3,3,4.6,6.2])for(const flip of [false,true]){n++;const b=f(c);const W=720,H=405;const off=(W-b.length*mod)/2;const r=F.decodeGray(img(b,W,H,mod,off,50,flip),W,H);if(r===c)ok++;else console.log('fail',c,mod,flip,r);}
console.log(ok+' / '+n);
process.exit(0);
