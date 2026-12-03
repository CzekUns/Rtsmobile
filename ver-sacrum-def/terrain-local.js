/* Phase 1B local raster renderer: two independent worker lanes, bounded cache. */
(function(){
"use strict";
const REGION=4096,MAX_DRAW=36,MAX_CACHE=44;
function plan(q,z){
 if(z<.025)return null;
 let span=z<.12?2048:z<.32?1024:z<.75?512:256;
 function range(){const a=Math.floor(q.l/span),b=Math.floor(q.r/span),c=Math.floor(q.b/span),d=Math.floor(q.t/span);return {a,b,c,d,count:(b-a+1)*(d-c+1)}}
 while(range().count>MAX_DRAW)span*=2;
 if(span>4096)return null;
 return {...range(),span,res:z>=2.5&&span===256?512:256,measured:span<=1024};
}
function create(E){
 const cache=new Map(),fail=new Map(),lanes=[],desired=[];let activePlan=null,view=null,dead=false,changed=false;
 function makeLane(measured){try{const worker=new Worker("./terrain-worker.js?v=008");const lane={worker,measured,busy:null,disabled:false};worker.onmessage=e=>{const job=lane.busy;lane.busy=null;const r=e.data;if(job&&r.id===job.id){if(r.error){fail.set((measured?"m:":"c:")+job.region,Date.now()+60000);while(fail.size>64)fail.delete(fail.keys().next().value);E.invalidate()}else{const old=cache.get(job.id);if(!old||old.source==="coarse"||r.source!=="coarse"){const canvas=document.createElement("canvas");canvas.width=canvas.height=r.n;const ctx=canvas.getContext("2d");ctx.putImageData(new ImageData(r.out,r.n,r.n),0,0);cache.delete(job.id);cache.set(job.id,{...job,image:canvas,pad:r.pad,samples:r.samples,source:r.source,coarse:old?.source==="coarse"?old:old?.coarse});trim();E.invalidate()}}}dispatch()};
 worker.onerror=e=>{console.warn("Local terrain worker",e.message);lane.disabled=true;lane.busy=null;worker.terminate();E.invalidate()};lanes.push(lane)}catch(e){console.warn("Worker unavailable",e);dead=true}}
 makeLane(false);makeLane(true);
 function trim(){const max=activePlan?.res===512?Math.max(28,activePlan.count):MAX_CACHE;while(cache.size>max){const protectedIds=new Set(desired.filter(p=>p.visible).map(p=>p.id));let victim=[...cache.keys()].find(k=>!protectedIds.has(k));if(!victim)victim=cache.keys().next().value;cache.delete(victim)}}
 function sampleInput(p){const step=E.geoStep||976.5625,origin=-1000000+step/2,l=origin+(Math.floor((p.l-origin)/step)-2)*step,t=origin+(Math.ceil((p.b+p.span-origin)/step)+2)*step,n=Math.ceil(p.span/step)+6,data=new Int16Array(n*n*2);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const s=E.sample(l+x*step,t-y*step),a=(y*n+x)*2;data[a]=Math.round(s?.height||0);data[a+1]=s?.code||0}return {n,l,t,step,data}}
 function dispatch(){if(!activePlan)return;for(const lane of lanes){if(lane.disabled||lane.busy)continue;const measured=lane.measured;const job=desired.find(p=>{const hit=cache.get(p.id),until=fail.get((measured?"m:":"c:")+p.region)||0;if(until>Date.now())return false;return measured?p.measured&&hit&&hit.source==="coarse":!hit});if(!job)continue;lane.busy=job;lane.worker.postMessage({type:"queue",jobs:[{...job,measured,coarse:sampleInput(job),epoch:0}]})}}
 function update(q,v){view=v;const p=plan(q,v.zoom);activePlan=p;desired.length=0;if(!p)return null;
 const {a,b,c,d,span,res,measured}=p;const pad=p.count<=16?1:0;
 for(let j=c-pad;j<=d+pad;j++)for(let i=a-pad;i<=b+pad;i++){const l=i*span,bot=j*span,ri=Math.floor((l+span/2)/REGION),rj=Math.floor((bot+span/2)/REGION),visible=i>=a&&i<=b&&j>=c&&j<=d;desired.push({id:span+":"+res+":"+i+":"+j,l,b:bot,span,res,i:ri,j:rj,region:ri+":"+rj,measured,visible,priority:((l+span/2-v.cx)**2+(bot+span/2-v.cy)**2)+(visible?0:1e12)})}
 desired.sort((a,b)=>a.priority-b.priority);if(desired.length>52)desired.length=52;trim();dispatch();return p}
 function draw(ctx,q,v){const p=update(q,v);if(!p)return null;
 const jobs=desired.filter(j=>j.visible),hits=jobs.map(j=>cache.get(j.id)),local=hits.filter(h=>h&&h.source!=="coarse").length,drawn=hits.filter(Boolean).length;
 // Publish one coherent layer for the whole viewport. Never mix measured and fallback
 // materials tile-by-tile. Until all visible chunks exist, the continuous map remains visible.
 if(drawn===jobs.length){
 const measured=local===jobs.length;
 for(let k=0;k<jobs.length;k++){const hit=hits[k];cache.delete(hit.id);cache.set(hit.id,hit)}
 const selected=hits.map(h=>measured?h:h.source==="coarse"?h:h.coarse);
 if(selected.every(Boolean)){ctx.save();ctx.imageSmoothingEnabled=true;
 // Snap shared screen edges via the current transform; crop from padded source
 // while sampling the gutter. All chunks use identical world coordinates.
 const tr=ctx.getTransform(),sx=tr.a,sy=tr.d;
 for(const hit of selected){const l=(Math.round(hit.l*sx+tr.e)-tr.e)/sx,r=(Math.round((hit.l+hit.span)*sx+tr.e)-tr.e)/sx,t=(Math.round((-hit.b-hit.span)*sy+tr.f)-tr.f)/sy,b=(Math.round(-hit.b*sy+tr.f)-tr.f)/sy,pad=hit.pad??1;
 const scale=hit.res/hit.span;ctx.drawImage(hit.image,pad+(l-hit.l)*scale,pad+(t+hit.b+hit.span)*scale,(r-l)*scale,(b-t)*scale,l,t,r-l,b-t)}
 ctx.restore()}
 }
 return {drawn,local,total:p.count,span:p.span,res:p.res,dead:dead||lanes.every(x=>x.disabled)}}
 function sample(x,y){for(const p of [...cache.values()].sort((a,b)=>a.span-b.span)){if(p.source==="coarse"||p.span>1024||x<p.l||x>=p.l+p.span||y<p.b||y>=p.b+p.span)continue;const step=p.span/32,u=(x-p.l)/step+.5,v=(p.b+p.span-y)/step+.5,i=Math.max(0,Math.min(32,Math.floor(u))),j=Math.max(0,Math.min(32,Math.floor(v))),fx=u-i,fy=v-j,a=(j*34+i)*2,s=p.samples;const height=s[a]*(1-fx)*(1-fy)+s[a+2]*fx*(1-fy)+s[a+68]*(1-fx)*fy+s[a+70]*fx*fy;const k=(Math.round(v)*34+Math.round(u))*2+1;return {height:Math.round(height),code:s[k],step,source:p.source}}
 return null}
 return {draw,sample,plan};
}
window.VerSacrumLocal=Object.freeze({create,plan});
})();
