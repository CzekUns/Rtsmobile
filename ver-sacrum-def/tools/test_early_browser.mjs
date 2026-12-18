// Early Game 0.43 browser verification adapted from the historical early-game-p1-p6 test.
// Run from ver-sacrum-def/ with Playwright + three installed locally and the real static geography served.
// No test-generated terrain, no legacy baseline, no gameplay mutation from the test.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const rootDir=path.resolve(here,'..');
const next=process.env.EARLY_URL||'http://127.0.0.1:8000/ver-sacrum-def/early-preview.html?earlyTest=1';
const out=process.env.BROWSER_ARTIFACTS||path.join(rootDir,'tools','evidence','0.43-m1');
const threeDir=process.env.THREE_BUILD_DIR||path.join(rootDir,'node_modules','three','build');
const schemes=process.env.EARLY_SCHEMES?process.env.EARLY_SCHEMES.split(','):['seven','legacy'];
const requestedViewports=process.env.EARLY_VIEWPORTS?process.env.EARLY_VIEWPORTS.split(','):['desktop','touch'];
const viewports=[
 {name:'desktop',width:1280,height:720,touch:false},
 {name:'touch',width:873,height:393,touch:true}
].filter(v=>requestedViewports.includes(v.name));
await fs.mkdir(out,{recursive:true});

const headless=process.env.BROWSER_HEADLESS?process.env.BROWSER_HEADLESS==='true':!!process.env.CI;
const browser=await chromium.launch({headless,args:headless?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']:['--no-sandbox','--ignore-gpu-blocklist','--enable-gpu-rasterization']});
const launchMode=headless?'headless-swiftshader':'headed-hardware-gpu';
const report={url:next,startedAt:new Date().toISOString(),schemes,viewports,results:[],browser:await browser.version(),launchMode};
const writeReport=async()=>{await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2))};
// Playwright's waitForFunction is unreliable in this headless SwiftShader context; poll explicitly.
const wait=async(page,fn,arg,timeout=120000)=>{
 const start=Date.now();
 for(;;){
  let ok=false;
  try{ok=await page.evaluate(fn,arg)}catch(e){if(!/Execution context|Target closed|navigat/i.test(String(e)))throw e}
  if(ok)return;
  if(Date.now()-start>timeout)throw Error(`Timeout ${timeout}ms exceeded waiting for ${String(fn).slice(0,90)}`);
  await new Promise(r=>setTimeout(r,100));
 }
};

async function open(viewport,touch,label){
 const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
 // Use the same pinned Three.js distribution as production, without requiring the CDN to answer.
 await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/**',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop();
  if(!/^[a-zA-Z0-9._-]+$/.test(name))return route.abort();
  try{await route.fulfill({path:path.join(threeDir,name),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})}catch{await route.abort()}
 });
 const page=await context.newPage(),errors=[],failedRequests=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR_/.test(m.text()))errors.push(m.text())});
 page.on('dialog',d=>d.accept());
 page.on('requestfailed',r=>failedRequests.push({url:r.url(),method:r.method(),failure:r.failure()?.errorText}));
 page.on('response',r=>{if(r.status()>=400)failedRequests.push({url:r.url(),status:r.status()})});
 await page.goto(next,{waitUntil:'domcontentloaded'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 const tap=(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const control=async(id,timeout=30000)=>{const l=page.locator('#'+id);if(touch)await l.tap({timeout});else await l.click({timeout})};
 const press=async locator=>{if(touch)await locator.tap();else await locator.click()};
 return {context,page,errors,failedRequests,tap,control,press,label,touch,viewport};
}
const touchPoint=(x,y,id)=>({x,y,id,radiusX:2,radiusY:2});
async function drag(s,x0,y0,x1,y1,modified=false){
 if(!s.touch){
  await s.page.mouse.move(x0,y0);await s.page.mouse.down({button:modified?'right':'left'});
  await s.page.mouse.move(x1,y1,{steps:10});await s.page.mouse.up({button:modified?'right':'left'});return;
 }
 const c=await s.context.newCDPSession(s.page);
 let fixed=[];
 if(modified){const b=await s.page.locator('#mod').boundingBox();fixed=[touchPoint(b.x+b.width/2,b.y+b.height/2,1)];await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fixed})}
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...fixed,touchPoint(x0,y0,2)]});
 for(let i=1;i<=10;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[...fixed,touchPoint(x0+(x1-x0)*i/10,y0+(y1-y0)*i/10,2)]});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
async function modTap(s,x,y){
 if(!s.touch){await s.page.mouse.click(x,y,{button:'right'});return}
 const c=await s.context.newCDPSession(s.page),b=await s.page.locator('#mod').boundingBox();
 const fixed=[touchPoint(b.x+b.width/2,b.y+b.height/2,1)];
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fixed});
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...fixed,touchPoint(x,y,2)]});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
// Seven Kingdom: MOD/right = order, plain drag = box. Ver Sacrum: plain tap = order, MOD/right drag = box.
const orderAt=(s,x,y,scheme)=>scheme==='seven'?modTap(s,x,y):s.tap(x,y);
const boxDrag=(s,x0,y0,x1,y1,scheme)=>drag(s,x0,y0,x1,y1,scheme==='legacy');
const panDrag=(s,x0,y0,x1,y1,scheme)=>drag(s,x0,y0,x1,y1,scheme==='seven');
async function pinch(s){
 if(!s.touch)return;
 const c=await s.context.newCDPSession(s.page),v=s.page.viewportSize(),x=v.width*.58,y=v.height*.5;
 const points=d=>[touchPoint(x-d,y,1),touchPoint(x+d,y,2)];
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(30)});
 await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(60)});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
const snapshot=p=>p.evaluate(()=>window.VerSacrumEarlyTest.snapshot());
const selection=p=>p.evaluate(()=>window.VerSacrumEarlyTest.selection());
const candidate=(p,kind)=>p.evaluate(kind=>window.VerSacrumEarlyTest.candidate(kind),kind);
const pointOk=(pos,v,touch,panelOpen=false)=>{
 if(!pos)return false;const [x,y]=pos;
 if(x<45||x>v.width-55||y<50||y>v.height-50)return false;
 if(panelOpen&&x<335)return false;
 if(touch&&x<70&&y>v.height-150)return false;
 return true;
};
const hitsMap=(p,pos)=>p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='map',pos).catch(()=>false);
async function bringIntoView(s,projectKind,id,scheme,panelOpen=false){
 const p=s.page,v=s.viewport,project=projectKind==='building'
  ?id=>window.VerSacrumEarlyTest.projectBuilding(id)
  :id=>window.VerSacrumEarlyTest.projectUnit(id);
 const target=[Math.min(v.width-80,v.width*.62),Math.max(70,Math.min(v.height-80,v.height*.5))];
 for(let i=0;i<8;i++){
  const pos=await p.evaluate(project,id);
  const inBounds=pointOk(pos,v,s.touch,panelOpen);
  if(inBounds&&await hitsMap(p,pos))return pos;
  if(inBounds){
   // Projected point is on screen but covered by a UI control: pan it into the free map area.
   const dest=[Math.min(v.width-160,v.width*.45),Math.max(70,Math.min(v.height-80,v.height*.5))];
   const dx=Math.max(-180,Math.min(180,dest[0]-pos[0])),dy=Math.max(-120,Math.min(120,dest[1]-pos[1]));
   if(dx||dy){await panDrag(s,v.width*.52,v.height*.52,v.width*.52+dx,v.height*.52+dy,scheme);await p.waitForTimeout(250);continue}
  }
  if(i<3){await s.control('minus');await p.waitForTimeout(250);continue}
  const [cx,cy]=pos||target,dx=Math.max(-180,Math.min(180,target[0]-cx)),dy=Math.max(-120,Math.min(120,target[1]-cy));
  await panDrag(s,v.width*.52,v.height*.52,v.width*.52+dx,v.height*.52+dy,scheme);
  await p.waitForTimeout(250);
 }
 return p.evaluate(project,id);
}
async function chooseBuilder(s,scheme){
 const p=s.page,g=await snapshot(p);
 const eligible=g.units.filter(u=>u.skills.build>=300&&!u.inside&&!u.resting).sort((a,b)=>a.stats.STA-b.stats.STA);
 assert(eligible.length,'No available builder');const u=eligible[0];
 await s.control('gamezoom');await p.waitForTimeout(250);
 const pos=await bringIntoView(s,'unit',u.id,scheme,false);
 await s.tap(...pos);
 await wait(p,id=>window.VerSacrumEarlyTest.selection().units[0]===id,u.id,5000);
 return u.id;
}
async function ensureCandidate(s,kind,label,extraZoom=3){
 const p=s.page;let c=await candidate(p,kind);
 for(let i=0;!c&&i<extraZoom;i++){await s.control('minus');await p.waitForTimeout(250);c=await candidate(p,kind)}
 assert(c,label);return c;
}
async function candidateWithZoom(s,kind,maxZoomOut=4){
 const p=s.page;let c=await candidate(p,kind);
 for(let i=0;!c&&i<maxZoomOut;i++){await s.control('minus');await p.waitForTimeout(250);c=await candidate(p,kind)}
 return c;
}
async function closePanel(s){
 const p=s.page;
 if(await p.locator('#early-panel').isVisible().catch(()=>false)){
  try{await s.control('early-close',1500)}catch{}
 }
}
async function selectUnit(s,id,scheme){
 const p=s.page,cur=await selection(p);
 if(cur.units.length===1&&cur.units[0]===id&&await p.locator('#early-panel').isVisible())return id;
 await closePanel(s);
 await s.control('gamezoom');await p.waitForTimeout(200);
 const pos=await bringIntoView(s,'unit',id,scheme,false);
 assert(pointOk(pos,s.viewport,s.touch,false),`unit ${id} not visible for selection`);
 await s.tap(...pos);
 await wait(p,id=>{const s=window.VerSacrumEarlyTest.selection();return s.units.length===1&&s.units[0]===id},id,5000);
 return id;
}
async function selectBuilding(s,id,scheme){
 const p=s.page,cur=await selection(p);
 if(cur.building===id&&await p.locator('#early-panel').isVisible())return id;
 await closePanel(s);
 await s.control('gamezoom');await p.waitForTimeout(200);
 for(let attempt=0;attempt<4;attempt++){
  const pos=await bringIntoView(s,'building',id,scheme,false);
  assert(pointOk(pos,s.viewport,s.touch,false),`building ${id} not visible for selection`);
  await s.tap(...pos);
  try{
   await wait(p,id=>window.VerSacrumEarlyTest.selection().building===id&&!document.getElementById('early-panel').hidden,id,1200);
   return id;
  }catch{
   await closePanel(s);
   const z=await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom);
   await s.control(z<8?'plus':'minus');await p.waitForTimeout(220);
  }
 }
 throw Error(`Could not select building ${id}`);
}
async function orderUnitOnBuilding(s,unitId,buildingId,scheme){
 await selectUnit(s,unitId,scheme);
 const p=s.page;
 for(let attempt=0;attempt<4;attempt++){
  const pos=await bringIntoView(s,'building',buildingId,scheme,true);
  assert(pointOk(pos,s.viewport,s.touch,true),`building ${buildingId} not clickable with unit panel`);
  // A villager working at the site can overlap the building center and steal the tap.
  const blocked=await p.evaluate(([x,y])=>{
   const t=window.VerSacrumEarlyTest,z=t.view().zoom;
   return t.snapshot().units.some(u=>{if(u.inside)return false;const q=t.projectUnit(u.id);return q&&Math.abs(x-q[0])<=Math.max(9,z*.4)&&Math.abs(y-q[1])<=Math.max(10,z*.85)});
  },pos);
  if(!blocked){await orderAt(s,pos[0],pos[1],scheme);return}
  await s.control('plus');await p.waitForTimeout(220);
 }
 throw Error(`Building ${buildingId} tap point blocked by a unit`);
}
async function issueGather(s,id,scheme){
 const p=s.page,v=s.viewport;let spot=null;
 for(let attempt=0;attempt<4;attempt++){
  if(attempt){await panDrag(s,v.width*.56,v.height*.44,v.width*.56+110,v.height*.44,scheme);await p.waitForTimeout(200)}
  await selectUnit(s,id,scheme);
  spot=await candidateWithZoom(s,'gather',4);
  if(!spot)continue;
  const clear=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='map',[spot.sx,spot.sy]).catch(()=>false);
  if(!clear)continue;
  await orderAt(s,spot.sx,spot.sy,scheme);
  try{
   await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.order?.type==='gather',id,2200);
   return spot;
  }catch{}
 }
 throw Error(`Could not issue gather order for ${id}${spot?'':' (no candidate)'}`);
}
async function startGather(s,id,scheme){return issueGather(s,id,scheme)}
const waitGatherDone=(p,id)=>wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return u&&u.order===null&&!u.resting},id,180000);
async function drainWithGathers(s,id,scheme,threshold,maxCycles=10){
 const p=s.page;let cycles=0,status='ok';
 for(;;){
  const g=await snapshot(p),u=g.units.find(v=>v.id===id);
  if(!u||u.resting||u.inside){status='unavailable';break}
  if(u.stamina<=threshold+.05)break;
  if(cycles>=maxCycles){status='cycle-limit';break}
  await issueGather(s,id,scheme);
  await waitGatherDone(p,id);
  cycles++;
 }
 const final=(await snapshot(p)).units.find(v=>v.id===id);
 return {cycles,status,stamina:final?.stamina,available:!!final&&!final.resting&&!final.inside&&final.stamina>0};
}
async function extraGroupMove(s,scheme){
 const p=s.page,v=s.viewport;
 await closePanel(s);
 await p.waitForTimeout(120);
 let pts=[];
 for(let i=0;i<5;i++){
  pts=await p.evaluate(()=>window.VerSacrumEarlyTest.snapshot().units.map(u=>u.inside?null:window.VerSacrumEarlyTest.projectUnit(u.id)));
  const visible=pts.filter(Boolean);
  if(visible.length&&visible.every(pt=>pt[0]>35&&pt[0]<v.width-65&&pt[1]>45&&pt[1]<v.height-45))break;
  await s.control('minus');await p.waitForTimeout(220);
 }
 const visible=pts.filter(Boolean);
 assert(visible.length===5,'not all 5 units visible for extended group box');
 const xs=visible.map(a=>a[0]),ys=visible.map(a=>a[1]);
 await boxDrag(s,Math.min(...xs)-14,Math.min(...ys)-14,Math.max(...xs)+14,Math.max(...ys)+14,scheme);
 await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length>=2,null,5000);
 const group=(await selection(p)).units;
 assert.equal(group.length,5,'extended group box did not select all 5 units');
 const before=await snapshot(p),beforeUnits=before.units.filter(u=>group.includes(u.id));
 const move=await candidate(p,'move');assert(move,'No reachable visible movement target for extended group move');
 await p.evaluate(()=>{window.__extraMoveSamples=[];window.__extraMoveSampling=true;const tick=()=>{if(!window.__extraMoveSampling)return;const g=window.VerSacrumEarlyTest.snapshot();window.__extraMoveSamples.push({t:performance.now(),u:g.units.map(u=>[u.id,u.x,u.y])});requestAnimationFrame(tick)};requestAnimationFrame(tick)});
 await orderAt(s,move.sx,move.sy,scheme);
 await wait(p,ids=>window.VerSacrumEarlyTest.snapshot().units.some(u=>ids.includes(u.id)&&u.order?.type==='move'),group,5000);
 await wait(p,ids=>window.VerSacrumEarlyTest.snapshot().units.filter(u=>ids.includes(u.id)).every(u=>!u.order),group,120000);
 const samples=await p.evaluate(()=>{window.__extraMoveSampling=false;return window.__extraMoveSamples});
 const after=await snapshot(p),afterUnits=after.units.filter(u=>group.includes(u.id));
 let maxSpeed=0,maxStep=0,minSpacingDuring=Infinity;const byId=new Map();
 for(const sample of samples){
  for(const [id,x,y] of sample.u){let arr=byId.get(id);if(!arr){arr=[];byId.set(id,arr)}arr.push({t:sample.t,x,y})}
  const snapGroup=sample.u.filter(([id])=>group.includes(id));
  for(let i=0;i<snapGroup.length;i++)for(let j=i+1;j<snapGroup.length;j++)minSpacingDuring=Math.min(minSpacingDuring,Math.hypot(snapGroup[i][1]-snapGroup[j][1],snapGroup[i][2]-snapGroup[j][2]));
 }
 for(const id of group){const arr=byId.get(id)||[];
  for(let i=1;i<arr.length;i++)maxStep=Math.max(maxStep,Math.hypot(arr[i].x-arr[i-1].x,arr[i].y-arr[i-1].y));
  for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){const dt=(arr[j].t-arr[i].t)/1000;if(dt<.5)continue;maxSpeed=Math.max(maxSpeed,Math.hypot(arr[j].x-arr[i].x,arr[j].y-arr[i].y)/dt)}
 }
 assert(samples.length>1,'no samples for extended group move');
 assert(maxStep<=.6,`extended group single-frame jump too large: ${maxStep}`);
 assert(maxSpeed<=1.6*1.35+.2,`extended group speed too high: ${maxSpeed}`);
 assert(minSpacingDuring>=.95,`extended group overlapped during movement: ${minSpacingDuring}`);
 let moved=0,minSpacing=Infinity;
 for(let i=0;i<afterUnits.length;i++){
  const a=afterUnits[i],b0=beforeUnits.find(u=>u.id===a.id);
  if(Math.hypot(a.x-b0.x,a.y-b0.y)>.1)moved++;
  assert.equal(a.hp,b0.hp,'HP changed during extended walk');
  assert(Math.abs(a.stamina-b0.stamina)<.05,'stamina drained during extended walk');
  for(let j=i+1;j<afterUnits.length;j++)minSpacing=Math.min(minSpacing,Math.hypot(a.x-afterUnits[j].x,a.y-afterUnits[j].y));
 }
 assert(moved>0,'extended group did not move');
 assert(minSpacing>=.99,`extended group overlap after movement: ${minSpacing}`);
 assert.equal(new Set(afterUnits.map(u=>u.x.toFixed(2)+':'+u.y.toFixed(2))).size,afterUnits.length,'extended group final positions not distinct');
 return {selected:group.length,moved,maxSpeed:+maxSpeed.toFixed(3),maxStep:+maxStep.toFixed(3),minSpacingDuring:+minSpacingDuring.toFixed(3),minSpacing:+minSpacing.toFixed(3),uniquePositions:new Set(afterUnits.map(u=>u.x.toFixed(2)+':'+u.y.toFixed(2))).size};
}
async function runEarly(viewport,scheme){
 const label=`${viewport.name}-${viewport.width}x${viewport.height}-${scheme}`;
 const s=await open(viewport,viewport.touch,label),p=s.page;
 const rec={label,viewport:{width:viewport.width,height:viewport.height},touch:viewport.touch,scheme,url:next,startedAt:new Date().toISOString(),screenshots:[],checks:{},untested:{tenUnitGroup:'Not reachable through the current real-game UI: Nuova partita creates CONFIG.count=5 villagers, there is no recruitment/spawn control, and earlyTest exposes read-only diagnostics without a unit mutator. Fabricating a 10-unit save or geography would not be a valid gameplay setup.'}};
 const shot=async name=>{const file=path.join(out,label+'-'+name+'.png');await p.screenshot({path:file});rec.screenshots.push(file)};
 const check=(name,value)=>{rec.checks[name]=value};
 const t0=Date.now();
 try{
  // Explicitly select the requested control scheme from the start menu before starting.
  const wanted=scheme==='seven'?'Seven Kingdom':'Ver Sacrum';
  const current=await p.locator('#control-mode').textContent();
  if(!current.includes(wanted))await s.control('control-mode');
  const active=await p.locator('#control-mode').textContent();
  assert.match(active,new RegExp(wanted));check('controlSchemeLabel',active);
  await s.control('new-game');
  await p.locator('#start-game').waitFor({state:'hidden',timeout:120000});
  await p.waitForTimeout(400); // allow one rendered frame so projection uses the centered camera
  let g=await snapshot(p);
  assert.equal(g.units.length,5);assert.equal(g.wood,0);assert.equal(g.buildings.length,0);
  check('seed',g.seed);rec.seed=g.seed;check('initial',{units:g.units.length,wood:g.wood,buildings:g.buildings.length});
  for(const u of g.units){
   assert.equal(u.hp,u.maxHp);assert.equal(u.maxHp,Math.max(1,u.stats.STR+u.stats.STA));
   assert(u.stamina<=u.stats.STA);assert(u.stamina>0);
  }
  const initialStats=new Map(g.units.map(u=>[u.id,{hp:u.hp,stamina:u.stamina,STA:u.stats.STA,woodSkill:u.skills.wood,buildSkill:u.skills.build}]));
  if(rec.gpuRenderer===undefined)rec.gpuRenderer=await p.evaluate(()=>{const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl'),e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown'});
  // Select one villager and check the contextual sheet.
  const first=g.units[0],p0=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),first.id);
  assert(pointOk(p0,viewport,s.touch,false),'first unit not visible');
  await s.tap(...p0);await p.locator('#early-panel').waitFor({state:'visible'});
  const panelText=await p.locator('#early-body').textContent();
  assert.match(panelText,/Total Level/);assert.match(panelText,/Costruzione/);assert.match(panelText,/Stamina/);
  check('panelChecked',true);
  await s.control('early-close');
  assert.equal(await p.locator('#early-panel').isVisible(),false);
  await shot('start');

  // Navigation: scheme-appropriate pan, joystick (both schemes), minimap zoom independence, pinch on touch.
  const view0=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  await panDrag(s,viewport.width*.55,viewport.height*.48,viewport.width*.65,viewport.height*.55,scheme);
  await p.waitForTimeout(300);
  const view1=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  assert(view0.x!==view1.x||view0.y!==view1.y,'pan did not move view');
  const stick=await p.locator('#joystick').boundingBox();assert(stick);
  const js0=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  await p.mouse.move(stick.x+stick.width*.8,stick.y+stick.height*.5);await p.mouse.down();await p.waitForTimeout(300);await p.mouse.up();
  const js1=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  assert(js0.x!==js1.x||js0.y!==js1.y,'joystick did not move view');
  await p.waitForTimeout(200);const js2=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  assert.equal(js2.x,js1.x);assert.equal(js2.y,js1.y);
  await s.control('mini-toggle');
  const mz=await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom);
  await s.control('mini-plus');
  assert.match(await p.locator('#mini-level').textContent(),/^1\.5[×x]$/);
  assert.equal(await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom),mz);
  await s.control('mini-toggle');
  check('navigation',{pan:true,joystick:true,minimapIndependent:true});
  await s.control('gamezoom');await p.waitForTimeout(200);

  // Group selection, group movement, no overlap and no teleportation.
  let points=await p.evaluate(()=>window.VerSacrumEarlyTest.snapshot().units.map(u=>window.VerSacrumEarlyTest.projectUnit(u.id)));
  for(let i=0;i<2&&points.some(pt=>!pt||pt[0]<40||pt[0]>viewport.width-70||pt[1]<45||pt[1]>viewport.height-45);i++){
   await s.control('minus');await p.waitForTimeout(200);
   points=await p.evaluate(()=>window.VerSacrumEarlyTest.snapshot().units.map(u=>window.VerSacrumEarlyTest.projectUnit(u.id)));
  }
  assert(points.every(pt=>pt&&pt[0]>25&&pt[0]<viewport.width-60&&pt[1]>35&&pt[1]<viewport.height-35),'units not on screen for group box');
  const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);
  await boxDrag(s,Math.min(...xs)-14,Math.min(...ys)-14,Math.max(...xs)+14,Math.max(...ys)+14,scheme);
  await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length>=2,null,5000);
  const group=(await selection(p)).units;
  const beforeMove=await snapshot(p),groupBefore=beforeMove.units.filter(u=>group.includes(u.id));
  const move=await candidate(p,'move');assert(move,'No reachable visible movement target');
  await p.evaluate(()=>{window.__moveSamples=[];window.__moveSampling=true;const tick=()=>{if(!window.__moveSampling)return;const g=window.VerSacrumEarlyTest.snapshot();window.__moveSamples.push({t:performance.now(),u:g.units.map(u=>[u.id,u.x,u.y])});requestAnimationFrame(tick)};requestAnimationFrame(tick)});
  await orderAt(s,move.sx,move.sy,scheme);
  await wait(p,ids=>window.VerSacrumEarlyTest.snapshot().units.some(u=>ids.includes(u.id)&&u.order?.type==='move'),group,5000);
  await wait(p,ids=>window.VerSacrumEarlyTest.snapshot().units.filter(u=>ids.includes(u.id)).every(u=>!u.order),group,120000);
  const samples=await p.evaluate(()=>{window.__moveSampling=false;return window.__moveSamples});
  const afterMove=await snapshot(p),groupAfter=afterMove.units.filter(u=>group.includes(u.id));
  let maxSpeed=0,maxStep=0,minSpacingDuring=Infinity;const byIdSamples=new Map();
  for(const sample of samples){
   for(const [id,x,y] of sample.u){let arr=byIdSamples.get(id);if(!arr){arr=[];byIdSamples.set(id,arr)}arr.push({t:sample.t,x,y})}
   const snapGroup=sample.u.filter(([id])=>group.includes(id));
   for(let i=0;i<snapGroup.length;i++)for(let j=i+1;j<snapGroup.length;j++)minSpacingDuring=Math.min(minSpacingDuring,Math.hypot(snapGroup[i][1]-snapGroup[j][1],snapGroup[i][2]-snapGroup[j][2]));
  }
  for(const id of group){const arr=byIdSamples.get(id)||[];
   for(let i=1;i<arr.length;i++){const d=Math.hypot(arr[i].x-arr[i-1].x,arr[i].y-arr[i-1].y);maxStep=Math.max(maxStep,d)}
   // Movement is applied in 20 Hz simulation ticks, so compare samples at least 500 ms apart.
   for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){
    const dt=(arr[j].t-arr[i].t)/1000;if(dt<.5)continue;
    maxSpeed=Math.max(maxSpeed,Math.hypot(arr[j].x-arr[i].x,arr[j].y-arr[i].y)/dt);
   }
  }
  assert(samples.length>1,'no movement samples');assert(maxStep<=.6,`single-frame jump too large / teleport: ${maxStep}`);assert(maxSpeed<=1.6*1.35+.2,`movement speed too high / teleport: ${maxSpeed}`);
  assert(minSpacingDuring>=.95,`bodies overlapped during group movement: ${minSpacingDuring}`);
  let moved=0,minSpacing=Infinity;
  const originalIds=[...new Set(group)];
  for(let i=0;i<groupAfter.length;i++){
   const a=groupAfter[i],b0=groupBefore.find(u=>u.id===a.id);
   if(Math.hypot(a.x-b0.x,a.y-b0.y)>.1)moved++;
   for(let j=i+1;j<groupAfter.length;j++){const b=groupAfter[j];minSpacing=Math.min(minSpacing,Math.hypot(a.x-b.x,a.y-b.y))}
   const init=initialStats.get(a.id);
   assert(a.hp===init.hp,'HP changed while walking');assert(Math.abs(a.stamina-init.stamina)<.05,'stamina drained while walking');
  }
  assert(moved>0,'group did not move');
  assert(minSpacing>=.99,`group overlap after movement: ${minSpacing}`);
  check('groupMovement',{selected:group.length,moved,maxSpeed:+maxSpeed.toFixed(3),maxStep:+maxStep.toFixed(3),minSpacingDuring:+minSpacingDuring.toFixed(3),minSpacing:+minSpacing.toFixed(3),uniquePositions:new Set(groupAfter.map(u=>u.x.toFixed(2)+':'+u.y.toFixed(2))).size});
  await s.control('early-close');
  if(s.touch){
   const z=await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom);
   await pinch(s);await p.waitForTimeout(200);
   assert((await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom))>=z,'pinch did not zoom');
   assert.equal((await selection(p)).units.length,0,'pinch selected or ordered');
   check('pinch',true);
  }

  // Harvest wood once with a visible reachable forest.
  const builderId=await chooseBuilder(s,scheme),builderInit=initialStats.get(builderId);
  for(let i=0;i<3;i++){await s.control('minus');await p.waitForTimeout(200)}
  const gather=await ensureCandidate(s,'gather','No reachable forest in view',3);
  await orderAt(s,gather.sx,gather.sy,scheme);
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().wood>=5,null,120000);
  g=await snapshot(p);
  assert.equal(g.wood,5,'wood credited more than once');assert.equal(g.units.find(u=>u.id===builderId).order,null);
  await p.waitForTimeout(600);assert.equal((await snapshot(p)).wood,5,'wood changed after gather completed');
  let bu=g.units.find(u=>u.id===builderId);
  assert.equal(bu.hp,builderInit.hp,'HP changed during gather');
  assert(Math.abs((builderInit.stamina-bu.stamina)-4)<.7,`work stamina drain unexpected: ${builderInit.stamina}->${bu.stamina}`);
  assert.equal(bu.skills.wood-builderInit.woodSkill,25,'wood skill gain unexpected');
  check('gather',{wood:g.wood,staminaBefore:+builderInit.stamina.toFixed(2),staminaAfter:+bu.stamina.toFixed(2),woodSkillGain:bu.skills.wood-builderInit.woodSkill});
  await shot('wood');

  // Open build chooser, validate an invalid lot (blocked), then place on a valid lot.
  await s.control('gamezoom');for(let i=0;i<2;i++){await s.control('minus');await p.waitForTimeout(200)}
  await p.waitForTimeout(200);
  await s.press(p.getByRole('button',{name:'Costruisci',exact:true}));
  await p.locator('#build-menu').waitFor({state:'visible'});
  await p.locator('#build-size').selectOption('small');await p.locator('#build-quality').selectOption('basic');await p.locator('#build-material').selectOption('timber');
  await s.control('build-generic');await p.waitForTimeout(250);
  await p.locator('#build-confirm').waitFor({state:'visible'});
  const bad=await ensureCandidate(s,'badLot','No invalid lot candidate visible',2);
  await s.tap(bad.sx,bad.sy);
  await wait(p,()=>document.getElementById('build-status').textContent.includes('NON EDIFICABILE'),null,5000);
  const badStatus=await p.locator('#build-status').textContent();
  await shot('invalid-lot');
  await s.press(p.locator('#confirm-build'));
  await p.waitForTimeout(250);
  assert.equal((await snapshot(p)).buildings.length,0,'invalid lot created a site');assert.equal((await snapshot(p)).wood,5,'wood spent on invalid lot');
  const good=await ensureCandidate(s,'build','No reachable valid lot visible',3);
  await s.tap(good.sx,good.sy);
  await wait(p,()=>{const t=document.getElementById('build-status').textContent;return t.includes('Lotto libero')&&!t.includes('NON EDIFICABILE')},null,5000);
  const goodStatus=await p.locator('#build-status').textContent();
  await s.press(p.locator('#confirm-build'));
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.status==='site',null,10000);
  g=await snapshot(p);
  assert.equal(g.wood,0,'wood not reserved once');assert.equal(await p.locator('#build-menu').isVisible(),false);
  assert(g.buildings[0].builderIds.includes(builderId));
  check('buildPlacement',{invalidStatus:badStatus,validStatus:goodStatus,siteId:g.buildings[0].id,crew:g.buildings[0].builderIds.length});
  await shot('site');
  const buildStart=Date.now();
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.status==='complete',null,180000);
  rec.buildMs=Date.now()-buildStart;
  g=await snapshot(p);const b=g.buildings[0];bu=g.units.find(u=>u.id===builderId);
  assert.equal(b.function,'none');assert.equal(b.managerId,null);assert(b.contributors.includes(builderId));
  assert.equal(bu.hp,builderInit.hp,'HP changed during construction');
  assert(Math.abs((builderInit.stamina-bu.stamina)-19)<.9,`work stamina drain unexpected after gather+build: ${builderInit.stamina}->${bu.stamina}`);
  assert.equal(bu.skills.build-builderInit.buildSkill,25,'build skill gain unexpected');
  check('completion',{buildingId:b.id,ms:rec.buildMs,staminaBefore:+builderInit.stamina.toFixed(2),staminaAfter:+bu.stamina.toFixed(2),buildSkillGain:bu.skills.build-builderInit.buildSkill});
  await shot('complete');

  // Enter, inspect occupants/manager, save/reload, exit.
  // The builder finishes next to the building and can overlap its screen center, stealing the tap.
  // Walk it a few metres away first so the building itself is the unambiguous target.
  for(let i=0;i<3;i++){
   const bp0=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),b.id);
   const up0=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),builderId);
   if(!bp0||!up0||Math.hypot(bp0[0]-up0[0],bp0[1]-up0[1])>48)break;
   const away=await candidate(p,'move');
   if(!away)break;
   await orderAt(s,away.sx,away.sy,scheme);
   await wait(p,ids=>window.VerSacrumEarlyTest.snapshot().units.filter(u=>ids.includes(u.id)).every(u=>!u.order),[builderId],30000);
  }
  let bp=await bringIntoView(s,'building',b.id,scheme,true);
  await orderAt(s,bp[0],bp[1],scheme);
  await wait(p,({id,bid})=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.inside===bid,{id:builderId,bid:b.id},120000);
  await p.waitForTimeout(400);
  await closePanel(s);
  await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length===0,null,3000).catch(()=>{});
  bp=await bringIntoView(s,'building',b.id,scheme,false);
  await s.tap(...bp);
  await p.locator('#early-panel').waitFor({state:'visible'});
  await wait(p,()=>/Occupanti: 1/.test(document.getElementById('early-body').textContent),null,5000);
  assert.match(await p.locator('#early-body').textContent(),/Funzione: neutra/);
  const assign=p.getByRole('button',{name:/Assegna gestione/});
  await s.press(assign);
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.managerId===id,builderId,5000);
  assert.equal((await snapshot(p)).buildings[0].occupants.includes(builderId),true);
  check('enter',true);
  await shot('occupied');

  // Save/reload restores building, occupant, manager, wood, skill/state.
  await p.waitForTimeout(300);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.locator('#status').waitFor({state:'hidden',timeout:120000});
  await p.locator('#start-game').waitFor({state:'visible',timeout:10000});
  const resumeDisabled=await p.locator('#resume-game').isDisabled();assert.equal(resumeDisabled,false,'resume disabled after reload');
  await s.control('resume-game');
  await p.locator('#start-game').waitFor({state:'hidden',timeout:10000});
  const reloaded=await snapshot(p);
  assert.equal(reloaded.seed,g.seed);assert.equal(reloaded.wood,0);
  assert.equal(reloaded.buildings.length,1);assert.equal(reloaded.buildings[0].managerId,builderId);
  assert.equal(reloaded.buildings[0].occupants.length,1);assert.equal(reloaded.units.find(u=>u.id===builderId).inside,b.id);
  assert.equal(reloaded.units.find(u=>u.id===builderId).stamina,bu.stamina);
  check('reload',{seed:reloaded.seed,buildings:reloaded.buildings.length,managerId:reloaded.buildings[0].managerId,occupants:reloaded.buildings[0].occupants.length});
  await shot('reloaded');

  // Exit the building and clear management.
  bp=await bringIntoView(s,'building',b.id,scheme,false);
  await s.tap(...bp);
  await p.locator('#early-panel').waitFor({state:'visible'});
  const exitButton=p.getByRole('button',{name:/Fai uscire/});
  await s.press(exitButton);
  await wait(p,id=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings[0],u=g.units.find(u=>u.id===id);return b.occupants.length===0&&b.managerId===null&&u.inside===null},builderId,5000);
  g=await snapshot(p);
  assert.equal(g.buildings[0].occupants.length,0);assert.equal(g.buildings[0].managerId,null);assert.equal(g.units.find(u=>u.id===builderId).inside,null);
  check('exit',true);
  await shot('exited');

  // --- Extended M1 scenarios on the same real local geography ---
  await closePanel(s);
  const ext0=await snapshot(p),hpMap=new Map(ext0.units.map(u=>[u.id,u.hp]));
  const D=builderId;
  assert(ext0.units.find(u=>u.id===D)&&!ext0.units.find(u=>u.id===D).inside,'base builder not outside for extended scenarios');
  const H=(ext0.units.find(u=>u.id!==D&&!u.inside&&!u.resting&&u.stamina>0)||{}).id;assert(H,'No helper villager available');

  // Extra wood is gathered by real orders; D is pre-drained only as far as needed to exhaust during the 15 s lot work.
  const drain1=await drainWithGathers(s,D,scheme,14,10);
  assert(drain1.available,`base builder unavailable after drain prep: ${JSON.stringify(drain1)}`);
  let woodSnap=await snapshot(p);
  let selectionKeptOrder=null;
  if(woodSnap.wood<10){
   const candidates=woodSnap.units.filter(u=>u.id!==D&&!u.inside&&!u.resting&&u.stamina>0).sort((a,b)=>b.stamina-a.stamina);
   const G1=candidates[0].id,G2=candidates[1].id,gatherers=[];
   await startGather(s,G1,scheme);gatherers.push(G1);
   // Change selection quickly while G1 walks/works; the active order must survive.
   const fast=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),G2);
   if(pointOk(fast,viewport,s.touch,false)){
    await closePanel(s);
    await s.tap(...fast);
    await wait(p,id=>{const sel=window.VerSacrumEarlyTest.selection();return sel.units.length===1&&sel.units[0]===id},G2,5000);
   }else await selectUnit(s,G2,scheme);
   selectionKeptOrder=(await snapshot(p)).units.find(u=>u.id===G1)?.order?.type==='gather';
   assert.equal(selectionKeptOrder,true,'changing selection cancelled active gather order');
   if((await snapshot(p)).wood<10){await startGather(s,G2,scheme);gatherers.push(G2)}
   await wait(p,ids=>{const g=window.VerSacrumEarlyTest.snapshot();return g.wood>=10&&ids.every(id=>{const u=g.units.find(v=>v.id===id);return u&&!u.order&&!u.resting})},gatherers,180000);
  }
  const beforeLot=await snapshot(p);
  check('extraGather',{wood:beforeLot.wood,drainCycles:drain1.cycles,selectionKeptOrder,warehouse:beforeLot.units.map(u=>[u.id,+u.stamina.toFixed(1)])});
  assert(beforeLot.wood>=10,'not enough gathered wood for housing lot and second hut');

  // Housing lot placement and multi-villager crew: add/remove helper, pause with no crew, restart.
  await selectUnit(s,D,scheme);
  const dLot=beforeLot.units.find(u=>u.id===D);
  assert(dLot.stamina>0&&!dLot.resting&&!dLot.inside,'builder unavailable for housing lot');
  await s.press(p.getByRole('button',{name:'Costruisci',exact:true}));
  await p.locator('#build-menu').waitFor({state:'visible'});
  await s.control('build-housing');
  await p.locator('#build-confirm').waitFor({state:'visible'});
  const lotSpot=await ensureCandidate(s,'build','No reachable valid housing lot',4);
  await s.tap(lotSpot.sx,lotSpot.sy);
  await wait(p,()=>{const t=document.getElementById('build-status').textContent;return t.includes('Lotto libero')&&!t.includes('NON EDIFICABILE')},null,5000);
  const lotStatus=await p.locator('#build-status').textContent();
  await s.press(p.locator('#confirm-build'));
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings.some(b=>b.catalogId==='housing-lot'&&b.status==='site'),null,10000);
  let gLot=await snapshot(p);const lot=gLot.buildings.find(b=>b.catalogId==='housing-lot');
  const lotId=lot.id,woodAfterLotReserve=gLot.wood;
  assert.equal(woodAfterLotReserve,beforeLot.wood-5,'housing lot wood not reserved once');
  assert.deepEqual(lot.builderIds,[D]);assert.deepEqual(lot.huts,[1,0,0,0]);assert.equal(lot.housingJob,null);
  check('housingLotPlacement',{siteId:lotId,status:lotStatus,wood:woodAfterLotReserve});
  await shot('housing-site');
  await orderUnitOnBuilding(s,H,lotId,scheme);
  await wait(p,({bid,id})=>window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===bid)?.builderIds.includes(id),{bid:lotId,id:H},5000);
  assert((await snapshot(p)).buildings.find(b=>b.id===lotId).builderIds.includes(D),'lead builder lost from site crew');
  await selectBuilding(s,lotId,scheme);
  const hName=(await snapshot(p)).units.find(u=>u.id===H).name;
  await s.press(p.getByRole('button',{name:'Rimuovi '+hName,exact:true}));
  await wait(p,({bid,id})=>!window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===bid)?.builderIds.includes(id),{bid:lotId,id:H},5000);
  const dName=(await snapshot(p)).units.find(u=>u.id===D).name;
  await s.press(p.getByRole('button',{name:'Rimuovi '+dName,exact:true}));
  await wait(p,bid=>window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===bid)?.builderIds.length===0,lotId,5000);
  const pausedA=await snapshot(p),lotPaused=pausedA.buildings.find(b=>b.id===lotId);
  assert.equal(lotPaused.status,'site');assert.equal(pausedA.wood,woodAfterLotReserve,'paused site changed wood');assert(pausedA.buildings.some(b=>b.id===lotId));
  await p.waitForTimeout(700);
  const pausedB=await snapshot(p),lotStillPaused=pausedB.buildings.find(b=>b.id===lotId);
  assert.equal(lotStillPaused.progress,lotPaused.progress,'paused site progressed without crew');
  assert.match(await p.locator('#early-body').textContent(),/Cantiere sospeso/);
  const progressAtPause=lotPaused.progress;
  await orderUnitOnBuilding(s,D,lotId,scheme);
  await wait(p,({bid,id})=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings.find(b=>b.id===bid),u=g.units.find(u=>u.id===id);return b?.builderIds.includes(id)&&u?.order?.type==='build'},{bid:lotId,id:D},5000);
  check('multiVillagerSite',{siteId:lotId,addedHelper:H,crewAfterRemoveHelper:[D],pausedCrew:0,progressAtPause:+progressAtPause.toFixed(4),restarted:true});

  // D exhausts during real lot work with no completed housing: outdoor rest, then save/reload while resting.
  const restWaitStart=Date.now();
  await wait(p,({bid,id})=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings.find(b=>b.id===bid),u=g.units.find(u=>u.id===id);return u.resting&&u.inside===null&&u.order===null&&u.pausedOrder?.type==='build'&&u.pausedOrder.building===bid&&b.status==='site'&&b.progress>0&&b.progress<1},{bid:lotId,id:D},180000);
  const restOut=await snapshot(p),dRest=restOut.units.find(u=>u.id===D),lotRest=restOut.buildings.find(b=>b.id===lotId);
  assert(dRest.stamina<=.1,'outdoor rest started with stamina left');assert.equal(dRest.pausedOrder.type,'build');assert.equal(dRest.pausedOrder.building,lotId);
  assert(lotRest.progress>0&&lotRest.progress<1,'lot construction progress not preserved at exhaustion');
  assert.equal(dRest.hp,hpMap.get(D),'HP changed during work/rest onset');assert.equal(restOut.wood,woodAfterLotReserve);
  const progressAtRest=lotRest.progress;
  await shot('rest-outdoor');
  const oT=Date.now(),oA=await snapshot(p);await p.waitForTimeout(1100);const oB=await snapshot(p);
  const oRate=(oB.units.find(u=>u.id===D).stamina-oA.units.find(u=>u.id===D).stamina)/((Date.now()-oT)/1000);
  assert(oRate>=.25&&oRate<=.8,`outdoor rest rate unexpected: ${oRate}`);
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id).stamina>=2,D,30000);
  const beforeReload=await snapshot(p);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.locator('#status').waitFor({state:'hidden',timeout:120000});
  await p.locator('#start-game').waitFor({state:'visible',timeout:10000});
  assert.equal(await p.locator('#resume-game').isDisabled(),false,'resume disabled after reload during rest');
  await s.control('resume-game');
  await p.locator('#start-game').waitFor({state:'hidden',timeout:10000});
  const reloadedRest=await snapshot(p),rd=reloadedRest.units.find(u=>u.id===D),rl=reloadedRest.buildings.find(b=>b.id===lotId);
  assert.equal(reloadedRest.seed,beforeLot.seed);assert.equal(reloadedRest.wood,woodAfterLotReserve);
  assert(rd.resting&&rd.inside===null&&rd.order===null&&rd.pausedOrder?.type==='build'&&rd.pausedOrder.building===lotId,'rest state not restored on reload');
  assert.equal(rd.hp,hpMap.get(D),'HP changed across reload during rest');
  assert(rl&&rl.status==='site'&&rl.progress===progressAtRest,'site progress not restored during rest');
  assert(Math.abs(rd.stamina-beforeReload.units.find(u=>u.id===D).stamina)<.5,'rest stamina not preserved across reload');
  await shot('rest-reloaded');
  await wait(p,({bid,id})=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings.find(b=>b.id===bid),u=g.units.find(u=>u.id===id);return b?.status==='complete'&&!u.resting&&u.inside===null&&!u.order&&!u.pausedOrder},{bid:lotId,id:D},180000);
  const lotDone=await snapshot(p),dDone=lotDone.units.find(u=>u.id===D),lotDoneB=lotDone.buildings.find(b=>b.id===lotId);
  assert.equal(lotDoneB.status,'complete');assert.deepEqual(lotDoneB.huts,[1,0,0,0]);assert.equal(lotDoneB.housingJob,null);
  assert.deepEqual(lotDoneB.occupants,[]);assert.equal(lotDoneB.managerId,null);assert.equal(lotDoneB.function,'none');
  assert.equal(dDone.resting,false);assert.equal(dDone.inside,null);assert.equal(dDone.pausedOrder,null);assert.equal(dDone.order,null);
  assert.equal(dDone.hp,hpMap.get(D));assert.equal(lotDone.wood,woodAfterLotReserve);
  check('restOutdoorSaveReload',{progressAtExhaustion:+progressAtRest.toFixed(3),outdoorRate:+oRate.toFixed(2),staminaBeforeReload:+beforeReload.units.find(u=>u.id===D).stamina.toFixed(2),staminaAfterReload:+rd.stamina.toFixed(2),resumedAndCompleted:true,ms:Date.now()-restWaitStart});
  await shot('lot-complete');

  // Second hut: occupant fills capacity 1, low-stamina builder exhausts and retries outdoors, occupant exits, occupied exit slot avoided, builder enters/rests indoors at +2/s and resumes.
  const gOcc0=await snapshot(p);
  const C=(gOcc0.units.find(u=>u.id!==D&&u.id!==H&&!u.inside&&!u.resting&&u.stamina>=u.stats.STA*.8)||gOcc0.units.find(u=>u.id!==D&&!u.inside&&!u.resting&&u.stamina>0)||{}).id;
  assert(C,'No villager available to occupy first hut');
  await orderUnitOnBuilding(s,C,lotId,scheme);
  await wait(p,({bid,id})=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.inside===bid,{bid:lotId,id:C},180000);
  let gOcc=await snapshot(p);let lotOcc=gOcc.buildings.find(b=>b.id===lotId);
  assert.deepEqual(lotOcc.occupants,[C]);assert.equal(lotOcc.huts.filter(n=>n>0).length,1);
  const builders2=gOcc.units.filter(u=>u.id!==C&&!u.inside&&!u.resting&&u.stamina>0&&u.skills.build>=300).sort((a,b)=>a.stamina-b.stamina);
  let B2=null,drain2=null;
  for(const cand of builders2){
   const dr=await drainWithGathers(s,cand.id,scheme,14,10);
   const u=(await snapshot(p)).units.find(v=>v.id===cand.id);
   if(dr.available&&u.stamina<=14.05){B2=cand.id;drain2=dr;break}
   if(!drain2)drain2=dr;
  }
  assert(B2,`No low-stamina builder available for second hut: ${JSON.stringify(drain2)}`);
  await selectBuilding(s,lotId,scheme);
  const picker=p.locator('select[aria-label="Costruttore per il lotto"]');
  await picker.selectOption(B2);
  const beforeHut2=await snapshot(p),woodBeforeHut2=beforeHut2.wood,skillB2Before=beforeHut2.units.find(u=>u.id===B2).skills.build;
  const hutBtn=p.locator('#early-body button').filter({hasText:'Costruisci capanna'}).first();
  await s.press(hutBtn);
  await wait(p,({bid,id})=>{const b=window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===bid);return b?.housingJob?.slot===1&&b.housingJob.level===1&&b.housingJob.builderId===id},{bid:lotId,id:B2},5000);
  const afterHutReserve=await snapshot(p);
  assert.equal(afterHutReserve.wood,woodBeforeHut2-5,'second hut wood not reserved once');
  await wait(p,({bid,id,cid})=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings.find(b=>b.id===bid),u=g.units.find(u=>u.id===id);return b?.status==='complete'&&b.occupants.includes(cid)&&b.housingJob?.slot===1&&b.housingJob.builderId===id&&u.resting&&u.inside===null&&u.order===null&&u.pausedOrder?.type==='housing'},{bid:lotId,id:B2,cid:C},180000);
  const occRest=await snapshot(p),b2Rest=occRest.units.find(u=>u.id===B2),lotOccRest=occRest.buildings.find(b=>b.id===lotId);
  assert(b2Rest.stamina<=.1);assert.equal(b2Rest.pausedOrder.building,lotId);assert.equal(b2Rest.hp,hpMap.get(B2));
  assert.deepEqual(lotOccRest.occupants,[C]);assert(lotOccRest.housingJob.progress>0&&lotOccRest.housingJob.progress<1);
  const occProgress=lotOccRest.housingJob.progress;
  await shot('occupied-retry');
  const occT=Date.now(),occA=await snapshot(p);await p.waitForTimeout(3400);const occB=await snapshot(p);
  const occU=occB.units.find(u=>u.id===B2);
  const occRate=(occU.stamina-occA.units.find(u=>u.id===B2).stamina)/((Date.now()-occT)/1000);
  assert(occU.resting&&occU.inside===null&&occU.pausedOrder?.type==='housing','builder wrongly entered occupied hut or changed state');
  assert(occRate>=.25&&occRate<=.8,`occupied-hut retry outdoor rate unexpected: ${occRate}`);
  assert.equal(occB.buildings.find(b=>b.id===lotId).housingJob.progress,occProgress,'occupied hut work progressed while builder rested');
  await selectBuilding(s,lotId,scheme);
  const cName=(await snapshot(p)).units.find(u=>u.id===C).name;
  await s.press(p.getByRole('button',{name:'Fai uscire '+cName,exact:true}));
  await wait(p,({bid,id})=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings.find(b=>b.id===bid),u=g.units.find(u=>u.id===id);return b.occupants.length===0&&u.inside===null&&!u.resting},{bid:lotId,id:C},5000);
  const cExit=await snapshot(p);
  await wait(p,({bid,id})=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings.find(b=>b.id===bid),u=g.units.find(u=>u.id===id);return u.inside===bid&&u.resting&&u.pausedOrder?.type==='housing'},{bid:lotId,id:B2},120000);
  const inRest=await snapshot(p),b2In=inRest.units.find(u=>u.id===B2);
  assert.deepEqual(inRest.buildings.find(b=>b.id===lotId).occupants,[B2]);assert.equal(b2In.order,null);assert.equal(b2In.hp,hpMap.get(B2));
  const inT=Date.now(),inA=await snapshot(p);await p.waitForTimeout(1100);const inB=await snapshot(p);
  const inRate=(inB.units.find(u=>u.id===B2).stamina-inA.units.find(u=>u.id===B2).stamina)/((Date.now()-inT)/1000);
  assert(inRate>=1.4&&inRate<=2.6,`indoor rest rate unexpected: ${inRate}`);
  await shot('rest-indoor');
  await wait(p,({bid,id})=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings.find(b=>b.id===bid),u=g.units.find(u=>u.id===id);return b?.status==='complete'&&b.huts[1]===1&&b.housingJob===null&&!u.resting&&u.inside===null&&u.order===null&&u.pausedOrder===null},{bid:lotId,id:B2},180000);
  const hut2Done=await snapshot(p),b2Done=hut2Done.units.find(u=>u.id===B2),lot2Done=hut2Done.buildings.find(b=>b.id===lotId);
  assert.deepEqual(lot2Done.huts,[1,1,0,0]);assert.equal(lot2Done.housingJob,null);assert.deepEqual(lot2Done.occupants,[]);
  assert.equal(lot2Done.status,'complete');assert.equal(lot2Done.huts.filter(n=>n>0).length,2);
  assert.equal(hut2Done.wood,woodBeforeHut2-5);assert.equal(b2Done.hp,hpMap.get(B2));
  assert.equal(b2Done.skills.build,skillB2Before+25,'build skill gain missing after resumed second hut');
  check('housingSecondHut',{lotId,huts:lot2Done.huts,capacity:lot2Done.huts.filter(n=>n>0).length,wood:hut2Done.wood});
  check('restIndoorOccupiedAccessRetry',{occupantId:C,exitAccessOccupiedByC:true,builderId:B2,drainCycles:drain2.cycles,outdoorRateWhileOccupied:+occRate.toFixed(2),indoorRate:+inRate.toFixed(2),enteredAfterExit:true,resumedSecondHut:true});
  await shot('hut2-complete');

  // Extra 5-unit group move after housing/rest operations to re-check collision spacing, distinct destinations, speed and cost.
  const collisionSpacingAfterVillage=await extraGroupMove(s,scheme);
  check('collisionSpacingAfterVillage',collisionSpacingAfterVillage);

  // Terrain diagnostic and final render/error check (no legacy baseline).
  await closePanel(s);
  await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length===0,null,3000).catch(()=>{});
  await s.control('inspect');await p.locator('#info').waitFor({state:'visible'});
  await panDrag(s,viewport.width*.55,viewport.height*.48,viewport.width*.65,viewport.height*.55,scheme);
  await p.waitForTimeout(300);
  const terrain=await p.locator('#terrain-result').textContent(),patch=await p.locator('#patch-count').textContent();
  assert(/Percorribile|Bloccato/.test(terrain));assert(/Mappa statica 64 m|Mappa nazionale/.test(patch));
  check('terrain',{terrain,patch});
  await shot('end');
  assert.equal(s.errors.length,0,s.errors.join('\n'));
  const unknownFailures=s.failedRequests.filter(f=>!/favicon\.ico/.test(f.url||''));
  rec.failedRequests=unknownFailures;
  check('errors',s.errors.length);
  rec.pass=true;rec.ms=Date.now()-t0;rec.finishedAt=new Date().toISOString();
  console.log(label,'PASS',JSON.stringify({seed:rec.seed,checks:rec.checks,failedRequests:unknownFailures.length,ms:rec.ms}));
 }catch(e){
  rec.pass=false;rec.error=String(e?.stack||e);rec.ms=Date.now()-t0;rec.finishedAt=new Date().toISOString();
  rec.failedRequests=s.failedRequests;rec.errors=s.errors;
  await p.screenshot({path:path.join(out,label+'-failure.png')}).catch(()=>{});
  rec.screenshots.push(path.join(out,label+'-failure.png'));
  console.error(label,'FAIL',String(e?.message||e));
  console.error('errors:',s.errors);console.error('failedRequests:',s.failedRequests);
 }finally{
  report.results.push(rec);await writeReport();
  await s.context.close();
 }
}

try{
 for(const vp of viewports)for(const scheme of schemes)await runEarly(vp,scheme);
}finally{
 report.finishedAt=new Date().toISOString();await writeReport();await browser.close();
 console.log('Report:',path.join(out,'report.json'));
}
const failed=report.results.filter(r=>!r.pass);
if(failed.length){console.error('FAILED:',failed.map(r=>r.label).join(', '));process.exitCode=1}
