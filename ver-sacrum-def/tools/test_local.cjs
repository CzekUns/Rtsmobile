/* Node smoke tests for the worker and camera plan, independent of network. */
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const worker={self:{},console,Map,Math,Promise,Uint8ClampedArray,Int16Array,Float64Array,Int32Array,Uint8Array};
vm.createContext(worker);
vm.runInContext(fs.readFileSync(path.join(root,"terrain-worker.js"),"utf8"),worker);
const test=src=>vm.runInContext(src,worker);
assert.equal(test("inverse(0,0)[0]"),12.5);
assert.equal(test("tag(12,42)"),"N42E012");
assert.equal(test("wcCode(10)"),25);
assert.equal(test("wcCode(80)"),41);
assert.ok(test("noise(-200,300,17,1)===noise(-200,300,17,1)"));
assert.ok(test("color(123,456,{height:100,code:25,forest:1},1,true)[1]<color(123,456,{height:100,code:26,forest:0},1,true)[1]"));
assert.ok(test("color(123,456,{height:0,code:41,forest:0},1,true)[2]>color(123,456,{height:0,code:41,forest:0},1,true)[0]"));
assert.ok(test("(()=>{const c={n:19,l:-16,t:272,step:16,data:new Int16Array(19*19*2)};for(let i=0;i<c.data.length;i+=2){c.data[i]=250;c.data[i+1]=25}const p=render({l:0,b:0,span:256,res:32,i:0,j:0,coarse:c},null);return p.n===34&&p.out.length===34*34*4&&p.samples[0]===250&&p.samples[1]===25})()"));
const win={window:{},console};vm.createContext(win);vm.runInContext(fs.readFileSync(path.join(root,"terrain-local.js"),"utf8"),win);
const plan=win.window.VerSacrumLocal.plan;
let max=0,cases=0;
for(const z of [.03,.08,.2,.6,1,2.5,4,8])for(const w of [360,960,1920,3840])for(const h of [393,1080,2160])for(const f of [.5,1]){
 const p=plan({l:17-w/z/2,r:17+w/z/2,b:31-h/z/f/2,t:31+h/z/f/2},z);
 if(p){assert.ok(p.count<=36);max=Math.max(max,p.count)}
 cases++;
}
const mobile=plan({l:-110,r:110,b:-50,t:50},4);assert.equal(mobile.span,256);assert.equal(mobile.res,512);
assert.equal(plan({l:-1e6,r:1e6,b:-1e6,t:1e6},.001),null);
console.log("Phase 1B tests passed; camera cases:",cases,"max visible:",max);
