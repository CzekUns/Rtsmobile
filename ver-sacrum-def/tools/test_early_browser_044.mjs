// Targeted browser QA for Early Game 0.44 continuous gathering only.
// Run from ver-sacrum-def/ with local Playwright + three and real static geography served.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const rootDir=path.resolve(here,'..');
const next=process.env.EARLY_URL||'http://127.0.0.1:8001/ver-sacrum-def/early-preview.html?earlyTest=1';
const out=process.env.BROWSER_ARTIFACTS||path.join(rootDir,'tools','evidence','0.44-targeted');
const threeDir=process.env.THREE_BUILD_DIR||path.join(rootDir,'node_modules','three','build');
const schemes=process.env.EARLY_SCHEMES?process.env.EARLY_SCHEMES.split(','):['seven'];
const requestedViewports=process.env.EARLY_VIEWPORTS?process.env.EARLY_VIEWPORTS.split(','):['desktop'];
const viewports=[
 {name:'desktop',width:1280,height:720,touch:false},
 {name:'touch',width:873,height:393,touch:true}
].filter(v=>requestedViewports.includes(v.name));
await fs.mkdir(out,{recursive:true});

const headless=process.env.BROWSER_HEADLESS?process.env.BROWSER_HEADLESS==='true':!!process.env.CI;
const browser=await chromium.launch({headless,args:headless?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']:['--no-sandbox','--ignore-gpu-blocklist','--enable-gpu-rasterization']});
const report={url:next,startedAt:new Date().toISOString(),schemes,viewports,results:[],browser:await browser.version(),launchMode:headless?'headless-swiftshader':'headed-hardware-gpu'};
const writeReport=async()=>{await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2))};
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
const orderAt=(s,x,y,scheme)=>scheme==='seven'?modTap(s,x,y):s.tap(x,y);
const panDrag=(s,x0,y0,x1,y1,scheme)=>drag(s,x0,y0,x1,y1,scheme==='seven');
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
async function bringIntoView(s,id,scheme){
 const p=s.page,v=s.viewport,project=id=>window.VerSacrumEarlyTest.projectUnit(id);
 const target=[Math.min(v.width-80,v.width*.62),Math.max(70,Math.min(v.height-80,v.height*.5))];
 for(let i=0;i<8;i++){
  const pos=await p.evaluate(project,id);
  const inBounds=pointOk(pos,v,s.touch,false);
  if(inBounds&&await hitsMap(p,pos))return pos;
  if(inBounds){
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
async function closePanel(s){
 const p=s.page;
 if(await p.locator('#early-panel').isVisible().catch(()=>false)){try{await s.control('early-close',1500)}catch{}}
}
async function selectUnit(s,id,scheme){
 const p=s.page,cur=await selection(p);
 if(cur.units.length===1&&cur.units[0]===id&&await p.locator('#early-panel').isVisible())return id;
 await closePanel(s);
 await s.control('gamezoom');await p.waitForTimeout(200);
 const pos=await bringIntoView(s,id,scheme);
 assert(pointOk(pos,s.viewport,s.touch,false),`unit ${id} not visible for selection`);
 await s.tap(...pos);
 await wait(p,id=>{const sel=window.VerSacrumEarlyTest.selection();return sel.units.length===1&&sel.units[0]===id},id,5000);
 return id;
}
async function issueGather(s,id,scheme){
 const p=s.page,v=s.viewport;let spot=null;
 for(let attempt=0;attempt<4;attempt++){
  if(attempt){await panDrag(s,v.width*.56,v.height*.44,v.width*.56+110,v.height*.44,scheme);await p.waitForTimeout(200)}
  await selectUnit(s,id,scheme);
  let c=await candidate(p,'gather');
  for(let i=0;!c&&i<4;i++){await s.control('minus');await p.waitForTimeout(250);c=await candidate(p,'gather')}
  spot=c;if(!spot)continue;
  const clear=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='map',[spot.sx,spot.sy]).catch(()=>false);
  if(!clear)continue;
  await orderAt(s,spot.sx,spot.sy,scheme);
  try{
   await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.order?.type==='gather',id,2500);
   return spot;
  }catch{}
 }
 throw Error(`Could not issue gather order for ${id}${spot?'':' (no candidate)'}`);
}
async function open(viewport,touch,label){
 const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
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
async function shot(s,name){
 const file=path.join(out,`${s.label}-${name}.png`);
 await s.page.screenshot({path:file}).catch(()=>{});
 return file;
}
async function run(s,scheme){
 const p=s.page,t0=Date.now(),rec={label:s.label,scheme,startedAt:new Date().toISOString(),checks:{},screenshots:[]};
 try{
  await p.locator('#start-game').waitFor({state:'visible',timeout:10000});
  const wanted=scheme==='legacy'?'Ver Sacrum':'Seven Kingdom';
  if(!(await p.locator('#control-mode').textContent()).includes(wanted))await s.control('control-mode');
  const schemeLabel=await p.locator('#control-mode').textContent();
  assert.match(schemeLabel,new RegExp(wanted),`control scheme label unexpected: ${schemeLabel}`);
  rec.checks.controlSchemeLabel=schemeLabel;
  await s.press(p.locator('#new-game'));
  await p.locator('#start-game').waitFor({state:'hidden',timeout:120000});
  await wait(p,()=>!!window.VerSacrumEarlyTest.snapshot(),null,10000);
  const g0=await snapshot(p);
  assert.equal(g0.units.length,5);assert.equal(g0.wood,0);assert.equal(g0.buildings.length,0);
  rec.seed=g0.seed;
  rec.screenshots.push(await shot(s,'start'));

  // Pick the highest-stamina villager so the two cycles and exhaustion do not rest early.
  const G=[...g0.units].sort((a,b)=>b.stamina-a.stamina)[0].id;
  const init=g0.units.find(u=>u.id===G);
  rec.checks.newGame={units:g0.units.length,wood:g0.wood,seed:g0.seed,gatherer:G};

  await issueGather(s,G,scheme);
  let active=await snapshot(p);
  assert.equal(active.units.find(u=>u.id===G).order?.type,'gather');
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().wood>=10,null,120000);
  await p.waitForTimeout(150);
  let g2=await snapshot(p),u2=g2.units.find(u=>u.id===G),body2=await p.locator('#early-body').textContent();
  assert.equal(g2.wood,10,'wood after two cycles unexpected');
  assert.equal(u2.order?.type,'gather','continuous order stopped after two cycles');
  assert(u2.order.cycles>=2,'fewer than two automatic cycles');
  assert.equal(u2.skills.wood-init.skills.wood,50,'wood skill gain after two cycles unexpected');
  assert.equal(u2.hp,init.hp,'HP changed during gathering');
  const drain=init.stamina-u2.stamina;
  assert(drain>=7.8&&drain<=9.2,`stamina drain after two cycles unexpected: ${drain}`);
  assert(/Raccolta legna in corso/.test(body2),'active gather text missing from panel');
  assert(/Raccolta continuativa/.test(body2),'continuous gather info missing from panel');
  rec.checks.twoCycles={wood:g2.wood,cycles:u2.order.cycles,skillGain:u2.skills.wood-init.skills.wood,staminaDrain:+drain.toFixed(2),hpUnchanged:u2.hp===init.hp,panelActive:true};
  rec.screenshots.push(await shot(s,'two-cycles'));

  // Explicit stop interrupts and the order must not resume by itself.
  const stopBtn=p.getByRole('button',{name:'Ferma ordini selezionati',exact:true});
  await stopBtn.waitFor({state:'visible',timeout:5000});
  await s.press(stopBtn);
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.order===null,G,5000);
  const stopped=await snapshot(p),woodStopped=stopped.wood,skillStopped=stopped.units.find(u=>u.id===G).skills.wood;
  await p.waitForTimeout(1200);
  const afterStop=await snapshot(p),uStop=afterStop.units.find(u=>u.id===G);
  assert.equal(uStop.order,null,'gather order resumed after explicit stop');
  assert.equal(afterStop.wood,woodStopped,'wood changed after explicit stop');
  assert.equal(uStop.skills.wood,skillStopped,'skill changed after explicit stop');
  rec.checks.stop={wood:woodStopped,orderNull:true,noFurtherGain:true};
  rec.screenshots.push(await shot(s,'stopped'));

  // Resume gathering: shared zone cap 20 and explicit exhaustion stop with cause in panel.
  await issueGather(s,G,scheme);
  await wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return u?.order===null&&u?.gatherStop==='zona esaurita'},G,120000);
  await p.waitForTimeout(250);
  const gEnd=await snapshot(p),uEnd=gEnd.units.find(u=>u.id===G),bodyEnd=await p.locator('#early-body').textContent();
  assert.equal(gEnd.wood,20,'zone capacity 20 not reached exactly');
  assert.equal(uEnd.order,null);assert.equal(uEnd.gatherStop,'zona esaurita');
  assert.equal(uEnd.skills.wood-init.skills.wood,100,'skill gain across four capped cycles unexpected');
  assert.equal(uEnd.hp,init.hp,'HP changed during exhaustion');
  assert(/zona esaurita/i.test(bodyEnd),'exhaustion cause missing from panel');
  await p.waitForTimeout(800);
  const afterExhaust=await snapshot(p);
  assert.equal(afterExhaust.wood,20,'wood changed after exhaustion');
  rec.checks.exhaustion={wood:gEnd.wood,gatherStop:uEnd.gatherStop,orderNull:true,skillGain:uEnd.skills.wood-init.skills.wood,panelCause:true};
  rec.screenshots.push(await shot(s,'exhausted'));

  rec.errors=s.errors;rec.failedRequests=s.failedRequests.filter(f=>!/favicon\.ico/.test(f.url||''));
  assert.equal(s.errors.length,0,s.errors.join('\n'));
  assert.equal(rec.failedRequests.length,0,JSON.stringify(rec.failedRequests));
  rec.pass=true;rec.ms=Date.now()-t0;rec.finishedAt=new Date().toISOString();
  console.log(s.label,'PASS',JSON.stringify({seed:rec.seed,checks:rec.checks,ms:rec.ms}));
 }catch(e){
  rec.pass=false;rec.error=String(e?.stack||e);rec.ms=Date.now()-t0;rec.finishedAt=new Date().toISOString();
  rec.errors=s.errors;rec.failedRequests=s.failedRequests;
  rec.screenshots.push(await shot(s,'failure'));
  console.error(s.label,'FAIL',String(e?.message||e));
  console.error('errors:',s.errors);console.error('failedRequests:',s.failedRequests);
 }finally{
  report.results.push(rec);await writeReport();await s.context.close();
 }
}
try{
 for(const vp of viewports)for(const scheme of schemes){
  const label=`${vp.name}-${vp.width}x${vp.height}-${scheme}`;
  const s=await open(vp,vp.touch,label);
  await run(s,scheme);
 }
}finally{
 report.finishedAt=new Date().toISOString();await writeReport();await browser.close();
 console.log('Report:',path.join(out,'report.json'));
}
const failed=report.results.filter(r=>!r.pass);
if(failed.length){console.error('FAILED:',failed.map(r=>r.label).join(', '));process.exitCode=1}
