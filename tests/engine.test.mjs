import assert from 'assert';import fs from 'fs';import vm from 'vm';
for(const f of ['engine.js','data.js'])vm.runInThisContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const M60={...MARKET,gold:60};const st=(o={},s={})=>({...EMPTY(),...o,settings:{...SETTINGS(),...s}});
const near=(a,b)=>assert(Math.abs(a-b)<.0051,a+' != '+b);
// example 1: 20% company, hold vs trade
const f20={cash:20,sti:0,rec:0,inv:0,stl:0,mcap:100};const nil={...MARKET,gold:.01};
const one=(fin,intent='hold')=>Zakat.calculate(st({holdings:[{id:'a',name:'x',type:'equity',qty:100,price:100,cur:'USD',intent,fin}]}),nil).due;
near(one(f20),50);near(one(f20,'trade'),250);
// example 2
near(one({...f20,cash:10}),25);near(one({...f20,cash:25}),62.5);near(one({...f20,cash:55}),137.5);
// example 3
let r=Zakat.calculate(st(SAMPLE()),M60);const eq=r.lines.filter(l=>l.group=='shares'&&l.intent=='hold');
near(eq.reduce((a,l)=>a+l.value,0),40000);near(eq.reduce((a,l)=>a+l.zakatable,0),8800);
near(r.net,65300);near(r.due,1632.5);near(r.flatDue,2625);
near(Zakat.calculate(st(SAMPLE(),{calendar:'solar'}),M60).due,1682.78);
// currency invariance, nisab edge, empty, declared per-unit zakat, liabilities > assets, sukuk pool
near(Zakat.calculate(st(SAMPLE(),{cur:'SAR'}),M60).due,1632.5*3.75);
const c=(a)=>Zakat.calculate(st({external:[{id:'c',kind:'cash',amount:a,cur:'USD'}]}),MARKET);
assert(!c(9816.64).liable&&c(9816.65).liable&&c(9816.64).due===0);
r=Zakat.calculate(st(),MARKET);assert(r.due===0&&!r.liable);
near(one({...f20,stl:500}),0);
const hp=(h)=>Zakat.calculate(st({holdings:[{id:'a',name:'x',qty:100,price:100,cur:'USD',intent:'hold',...h}]}),nil);
near(hp({type:'etf',declared:{zakatPerUnit:.5}}).due,50);
near(hp({type:'sukuk',structure:'venture'}).due,250);near(hp({type:'sukuk',structure:'venture',fin:f20}).due,50);
assert(hp({type:'equity'}).lines[0].tier==='estimate');
r=Zakat.calculate(st(SAMPLE()),MARKET);console.log('today',r.net,r.due,r.flatDue,r.nisab,r.purification,r.counted,r.gross);
let d=Zakat.nextRamadan(new Date(2026,11,22));for(let i=0;i<4;i++){console.log(d,Zakat.hijri(Zakat.toDate(d)).text);d=Zakat.nextYear(d,'lunar')}
console.log('all pass');
