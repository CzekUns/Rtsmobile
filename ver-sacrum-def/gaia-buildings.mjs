// Sparse construction: a canonical diagonal lattice, independent of camera.
const legacyCatalog=[
 {id:'round',name:'Capanna circolare',w:1,h:1,desc:'Paglia e intreccio'},
 {id:'long',name:'Casa rettangolare',w:2,h:1,desc:'Legno e argilla'},
 {id:'store',name:'Granaio rialzato',w:1,h:1,desc:'Pali e legno'},
 {id:'work',name:'Bottega aperta',w:2,h:1,desc:'Tetto su pali'},
 {id:'lean',name:'Riparo di frasche',w:1,h:1,desc:'Rami e foglie'},
 {id:'tent',name:'Tenda di pelli',w:1,h:1,desc:'Pelli e pali'}
];
// Three independent choices; materials refer to the dominant wall system.
export const sizes=[{id:'small',name:'Piccolo',w:1,h:1},{id:'medium',name:'Medio',w:2,h:1},{id:'large',name:'Grande',w:2,h:2}];
export const qualities=[{id:'basic',name:'Economico'},{id:'standard',name:'Normale'},{id:'rich',name:'Ricco'}];
export const wallMaterials=[{id:'clay',name:'Intreccio e argilla'},{id:'timber',name:'Legno'},{id:'stone',name:'Pietra a secco'}];
export const genericCatalog=sizes.flatMap(s=>qualities.flatMap(q=>wallMaterials.map(m=>({id:'generic-'+s.id+'-'+q.id+'-'+m.id,name:s.name+' · '+q.name+' · '+m.name,w:s.w,h:s.h,quality:q.id,wall:m.id,generic:true,desc:'Struttura polifunzionale'}))));
// Preview-only dimension scale; retain legacy catalog IDs, sizes and meshes.
export const earlySizes=[{id:'hut',name:'Piccolo',w:.5,h:.5},...sizes.map((s,i)=>({...s,name:['Medio','Grande','Epico'][i]}))];
export const earlyGenericCatalog=earlySizes.flatMap(s=>qualities.flatMap(q=>wallMaterials.map(m=>({id:'generic-'+s.id+'-'+q.id+'-'+m.id,name:s.name+' · '+q.name+' · '+m.name,w:s.w,h:s.h,quality:q.id,wall:m.id,generic:true,micro:s.id==='hut',desc:'Struttura polifunzionale'}))));
export const specialCatalog=[{id:'watchtower',name:'Torre di guardia',w:1,h:1,special:true,desc:'Struttura speciale in legno'}];
export const housingDefinition={id:'housing-lot',name:'Lotto residenziale',w:1,h:1,housing:true,desc:'Quattro spazi per capanne, migliorabili individualmente'};
export const catalog=[...legacyCatalog,...genericCatalog,...specialCatalog,housingDefinition];
// Opt-in catalog entry for the logistics preview; legacy sandbox catalog stays unchanged.
export const totemDefinition={id:'neutral-totem',name:'Totem neutro',w:2,h:2,totem:true,wall:'timber',desc:'Centro di fondazione del villaggio'};
export const uses=[['none','Nessuna'],['home','Abitazione'],['store','Deposito'],['craft','Laboratorio'],['food','Preparazione alimenti'],['meeting','Sala comune']];
const C=Math.SQRT1_2;
export const toGrid=(x,y)=>[(x+y)*C/5,(y-x)*C/5];
export const toWorld=(a,b)=>[(a-b)*5*C,(a+b)*5*C];
export function footprint(def,x,y){const [a,b]=toGrid(x,y),step=def.micro?.5:1;return {a:Math.floor((a-def.w/2)/step+.5)*step,b:Math.floor((b-def.h/2)/step+.5)*step}}
export function cells(def,a,b,step=1){const out=[];for(let i=0;i<def.w;i+=step)for(let j=0;j<def.h;j+=step)out.push([a+i,b+j]);return out}
export function validate(def,a,b,occupied,terrain,step=1){
 const reasons=new Set();for(const [i,j] of cells(def,a,b,step)){
 if(occupied.has(i+':'+j))reasons.add('Lotto già occupato');
 for(const [u,v] of [[.5,.5],[.05,.05],[.95,.05],[.05,.95],[.95,.95]]){
 const s=terrain(...toWorld(i+u*step,j+v*step));if(!s.code){reasons.add('Dati geografici assenti');continue}if(s.build)continue;
 const why=[];if(s.water)why.push('Acqua o fiume');if(s.river?.bank)why.push('Sponda fluviale');if(s.forest)why.push('Bosco');if(s.code===35)why.push('Zona umida');if(s.code===32)why.push('Terreno roccioso');if(s.kind==='Scogliera'||s.kind==='Dirupo')why.push(s.kind);if(s.height>=1500)why.push('Altitudine '+Math.round(s.height)+' m (limite 1500 m)');if(s.slope>=(s.buildSlopeLimit??8))why.push('Pendenza '+s.slope.toFixed(1)+'% (richiesta inferiore a '+(s.buildSlopeLimit??8)+'%)');if(!why.length)why.push('Terreno non edificabile: codice '+s.code);
 for(const reason of why)reasons.add(reason);
 }}return [...reasons].join(' · ');
}

 // Early-game levelling: physical metres, independent of camera tilt/zoom.
export const FOUNDATION_RULES=Object.freeze({maxSlope:25,maxRelief:2,embed:.35,cap:.10,clearance:.08});
// The open plaza follows terrain rather than receiving a stone foundation.
export function validateTotem(def,a,b,occupied,terrain,step=1){
 if(def.w!==2||def.h!==2||!Number.isSafeInteger(a)||!Number.isSafeInteger(b))return 'Lotto totem non valido (2×2)';
 for(const [i,j] of cells(def,a,b,step))if(occupied.has(i+':'+j))return 'Lotto già occupato';
 for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
  const t=terrain(...toWorld(a+i/4,b+j/4));
  if(!t?.code||t.local===false)return 'Dati geografici locali assenti';
  if(!t.walk||t.water||t.forest||t.river?.river)return 'Il lotto del totem deve essere libero e interamente calpestabile';
 }
 return '';
}
export function foundationProfile(def,a,b,heightAt){
 let min=Infinity,max=-Infinity;
 for(let i=0;i<=def.w*4;i++)for(let j=0;j<=def.h*4;j++){
  const h=heightAt(...toWorld(a+i/4,b+j/4));if(!Number.isFinite(h))return null;
  min=Math.min(min,h);max=Math.max(max,h);
 }
 return {min,max,relief:max-min};
}
export function foundationLayout(profile,vertical=1){
 const r=FOUNDATION_RULES,depth=Math.max(r.embed,profile.relief*vertical+r.embed);
 return {depth,center:-r.cap-depth/2,capCenter:-r.cap/2,top:profile.max};
}
export function validateLevelled(def,a,b,occupied,terrain,heightAt,step=1){
 const reason=validate(def,a,b,occupied,(x,y)=>{
  const s=terrain(x,y);
  const build=!!s.code&&s.walk&&!s.water&&!s.river?.bank&&!s.forest&&s.code!==35&&s.code!==32&&s.kind!=='Scogliera'&&s.kind!=='Dirupo'&&s.height<1500&&Number.isFinite(s.slope)&&s.slope<FOUNDATION_RULES.maxSlope;
  return {...s,build,buildSlopeLimit:FOUNDATION_RULES.maxSlope};
 },step);
 if(reason)return reason;
 const profile=foundationProfile(def,a,b,heightAt);
 if(!profile)return 'Quote del terreno non disponibili';
 return profile.relief>FOUNDATION_RULES.maxRelief+1e-6?'Dislivello '+profile.relief.toFixed(2)+' m (basamento massimo '+FOUNDATION_RULES.maxRelief+' m)':'';
}

// Local-space material patterns: no extra meshes, downloads or texture memory.
const patterns={
 clay:'float grain=vsNoise(p*16.0); float mottle=vsNoise(p*2.7); float base=1.0-smoothstep(0.0,0.65,p.y+vsHeight); float tone=0.82+0.20*mottle+0.09*grain-0.18*base;',
 wood:'float grain=vsNoise(vec3(p.x*46.0,p.y*3.0,p.z*46.0)); float streak=vsNoise(vec3(p.x*14.0,p.y*0.8,p.z*14.0)); float tone=0.73+0.23*streak+0.17*grain;',
 board:'float grain=vsNoise(vec3(p.x*3.0,p.y*32.0,p.z*22.0)); float seams=smoothstep(0.035,0.085,abs(fract(p.y/0.22+0.5)-0.5)); float tone=(0.79+0.25*grain)*(0.82+0.18*seams);',
 straw:'float lane=p.z*22.0; float fiber=vsNoise(vec3(p.z*35.0,p.y*4.0,p.x*4.0)); float bands=0.5+0.5*cos(p.y*24.0+vsNoise(p*3.0)*2.8); float tone=0.78+0.18*fiber+0.12*bands+0.06*vsNoise(vec3(lane,0.0,0.0));',
 cone:'float angle=atan(p.z,p.x+0.00001); float fiber=0.5+0.5*cos(angle*97.0+vsNoise(p*4.0)*1.8); float bands=0.5+0.5*cos(p.y*28.0+vsNoise(p*3.0)*3.0); float tone=0.76+0.13*fiber+0.11*bands+0.14*vsNoise(p*6.0);',
 leaves:'float leaf=vsNoise(vec3(p.x*25.0,p.y*18.0,p.z*32.0)); float mottle=vsNoise(p*3.8); float tone=0.68+0.27*mottle+0.18*leaf;',
 hide:'float mottle=vsNoise(p*3.0); float pores=vsNoise(p*24.0); float seam=smoothstep(0.014,0.045,abs(fract(p.z/0.86+0.5)-0.5)); float tone=(0.79+0.24*mottle+0.07*pores)*(0.77+0.23*seam);',
 stone:'vec2 q=vec2(p.x+p.z,p.y); float row=floor(q.y/0.32); q.x+=mod(row,2.0)*0.27; vec2 f=fract(q/vec2(0.54,0.32)); float edge=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)); float mortar=smoothstep(0.025,0.08,edge); float tone=(0.76+0.29*vsNoise(vec3(floor(q/vec2(0.54,0.32)),0.0))+0.08*vsNoise(p*18.0))*(0.68+0.32*mortar);',
 earth:'float tone=0.73+0.24*vsNoise(p*5.0)+0.13*vsNoise(p*25.0);'
};
export function buildingMaterial(T,color,kind,ghost=false,height=0){
 const mat=new T.MeshLambertMaterial({color,transparent:ghost,opacity:ghost?.65:1});
 if(!patterns[kind])return mat;
 mat.customProgramCacheKey=()=> 'vs-material-031-'+kind;
 mat.onBeforeCompile=s=>{
  s.uniforms.vsHeight={value:height};
  s.vertexShader='varying vec3 vsPosition;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvsPosition=position;');
  s.fragmentShader=`varying vec3 vsPosition;
uniform float vsHeight;
float vsHash(vec3 p){p=fract(p*0.3183099+vec3(0.1,0.2,0.3));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vsNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(vsHash(i),vsHash(i+vec3(1,0,0)),f.x),mix(vsHash(i+vec3(0,1,0)),vsHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(vsHash(i+vec3(0,0,1)),vsHash(i+vec3(1,0,1)),f.x),mix(vsHash(i+vec3(0,1,1)),vsHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 p=vsPosition;
${patterns[kind]}
float vsDetail=1.0-smoothstep(0.035,0.28,length(fwidth(p)));
diffuseColor.rgb*=mix(0.92,clamp(tone,0.55,1.12),vsDetail);
`);
 };
 return mat;
}
export function model(T,def,ghost=false,huts=[1,0,0,0]){
 if(def.micro)return microModel(T,def,ghost);
 if(def.totem)return totemModel(T,ghost);
 if(def.housing)return housingModel(T,ghost,huts);
 if(def.generic||def.special)return genericModel(T,def,ghost);
 const group=new T.Group(),mats={};
 const mesh=(geo,color,x,y,z,rx=0,rz=0)=>{const kind=geo.type==='ConeGeometry'?'cone':color===clay?'clay':color===straw?'straw':color===wood||color===0x8a6747?'board':color===0x657044?'leaves':color===0x9c7c5b?'hide':geo.type==='CylinderGeometry'&&color!==0x975d3c?'wood':color===0x975d3c?'clay':'wood';const key=[color,kind,kind==='clay'?y:0].join(':');const mat=mats[key]||(mats[key]=buildingMaterial(T,color,kind,ghost,y));const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx,0,rz);group.add(o);return o};
 const box=(w,h,d,c,x,y,z,rz=0)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,0,rz);
 const post=(x,z,h=2)=>mesh(new T.CylinderGeometry(.095,.13,h,6),[0x5b4634,0x6b513b,0x695a48][Math.abs(Math.round(x*13+z*17))%3],x,h/2,z);
 const roof=(w,d,y,c)=>{const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(0,w*.38);shape.lineTo(w/2,0);shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});geo.translate(0,0,-d/2);mesh(geo,c,0,y,0)};
 const clay=def.id==='long'?0x9c7654:0xb78f68,straw=def.id==='work'?0xb69b61:0xa8894f,wood=0x6e5037;
 if(def.id==='round'){mesh(new T.CylinderGeometry(1.65,1.75,1.7,12),clay,0,.85,0);mesh(new T.ConeGeometry(2.15,1.85,14),straw,0,2.4,0);box(.72,1.2,.12,0x49382b,0,.6,1.72);for(let i=0;i<12;i++){const t=i*Math.PI/6;post(Math.sin(t)*1.69,Math.cos(t)*1.69,1.7)}}
 if(def.id==='long'){box(7.7,2,3.3,clay,0,1,0);roof(4.1,8.5,2,straw);const o=group.children.at(-1);o.rotation.y=Math.PI/2;for(let x=-3.6;x<=3.7;x+=1.2){post(x,1.65);post(x,-1.65)}box(.9,1.5,.1,0x49382b,0,.75,1.7)}
 if(def.id==='store'){for(const x of [-1.25,1.25])for(const z of [-1.25,1.25])post(x,z,1.25);box(3, .18,3,wood,0,1.25,0);box(2.8,1.4,2.8,0x8a6747,0,2,0);roof(3.6,3.6,2.7,straw);for(let i=0;i<5;i++)box(.65,.09,.16,wood,0,.2+i*.23,2.1-i*.15)}
 if(def.id==='work'){for(const x of [-3.6,0,3.6])for(const z of [-1.6,1.6])post(x,z,2.1);roof(4,8.4,2.1,straw);group.children.at(-1).rotation.y=Math.PI/2;box(2.4,.15,.9,wood,0,.85,0);for(const x of [-.9,.9])box(.13,.85,.13,wood,x,.43,0);mesh(new T.CylinderGeometry(.35,.25,.5,8),0x975d3c,2,.25,0)}
 if(def.id==='lean'){for(const x of [-1.55,1.55])post(x,-1.1,1.9);box(3.6,.15,3.1,0x657044,0,1.1,0,.0).rotation.x=.55;for(let i=0;i<7;i++)box(.12,.12,3.3,wood,-1.5+i*.5,1.02,0).rotation.x=.55}
 if(def.id==='tent'){roof(3.5,3.4,.05,0x9c7c5b);for(const z of [-1.6,1.6])post(0,z,1.45);box(.06,.9,.09,wood,0,.45,1.72)}
 group.userData.materials=Object.values(mats);return group;
}

function genericModel(T,def,ghost){
 const group=new T.Group(),mats=new Map();
 function mesh(geo,color,kind,x,y,z,ry=0){
  const key=[color,kind,kind==='clay'?y:0].join(':');
  if(!mats.has(key))mats.set(key,buildingMaterial(T,color,kind,ghost,y));
  const o=new T.Mesh(geo,mats.get(key));o.position.set(x,y,z);o.rotation.y=ry;group.add(o);return o;
 }
 const box=(w,h,d,c,k,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),c,k,x,y,z);
 const timber=0x6e533c;
 const post=(x,z,h,th=.16)=>box(th,h,th,timber,'wood',x,h/2,z);
 function roof(w,d,y,rise,color){
  const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(0,rise);shape.lineTo(w/2,0);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});geo.translate(0,0,-d/2);mesh(geo,color,'straw',0,y,0);
 }
 if(def.special){
  for(const x of [-1.25,1.25])for(const z of [-1.25,1.25])post(x,z,5.1,.22);
  box(3,.22,3,timber,'board',0,3.8,0);
  for(const z of [-1.4,1.4])box(2.9,.85,.13,timber,'board',0,4.35,z);
  for(const x of [-1.4,1.4])box(.13,.85,2.9,timber,'board',x,4.35,0);
  roof(3.7,3.7,5.1,1.05,0xa18b55);
  for(const x of [-.35,.35])box(.1,3.7,.1,timber,'wood',x,1.85,1.48);
  for(let i=1;i<12;i++)box(.75,.09,.13,timber,'board',0,i*.3,1.48);
 }else{
  const q=qualities.findIndex(v=>v.id===def.quality),w=def.w*5-1.25,d=def.h*5-1.25,H=1.85+q*.22+(def.w+def.h-2)*.12;
  const wall={clay:[0x987653,0xb09270,0xc0a480],timber:[0x796044,0x927453,0xa38862],stone:[0x858073,0x999385,0xada597]}[def.wall][q];
  const kind={clay:'clay',timber:'board',stone:'stone'}[def.wall],th=def.wall==='stone'?.40:.22;
  const door=.92,front=d/2-th/2,side=(w-door)/2;
  box(w,H,th,wall,kind,0,H/2,-front);
  for(const x of [-w/2+th/2,w/2-th/2])box(th,H,d-2*th,wall,kind,x,H/2,0);
  for(const s of [-1,1])box(side,H,th,wall,kind,s*(door/2+side/2),H/2,front);
  const dh=Math.min(1.65,H-.2);box(door,H-dh,th,wall,kind,0,(H+dh)/2,front);
  box(w-2*th,.08,d-2*th,0x887151,'earth',0,.04,0);
  if(def.wall!=='stone'||q>0)for(const x of [-w/2+.1,w/2-.1])for(const z of [-d/2+.1,d/2-.1])post(x,z,H,.16+q*.035);
  if(q>0){
   for(const z of [-d/2,d/2])box(w,.14,.12,timber,'wood',0,H-.12,z);
   for(const x of [-w/2,w/2])box(.12,.14,d,timber,'wood',x,H-.12,0);
  }
  if(q===2){
   for(const z of [-d/2,d/2])box(w,.32,.16,0x8e8777,'stone',0,.16,z);
   for(const x of [-w/2,w/2])box(.16,.32,d,0x8e8777,'stone',x,.16,0);
  }
  // Keep the entire roof within its assigned lot, even on large buildings.
  roof(w+.65,d+.65,H,Math.min(w,d)*(.30+q*.035),[0x99804d,0xaa9056,0xb8a16b][q]);
 }
 group.userData.materials=[...mats.values()];return group;
}

function housingModel(T,ghost,huts){
 const group=new T.Group(),mats=new Map();
 function mesh(geo,color,kind,x,y,z){
  const key=color+':'+kind;if(!mats.has(key))mats.set(key,buildingMaterial(T,color,kind,ghost));
  const o=new T.Mesh(geo,mats.get(key));o.position.set(x,y,z);group.add(o);return o;
 }
 const box=(w,h,d,c,k,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),c,k,x,y,z);
 box(4.5,.07,4.5,0x897755,'earth',0,.035,0);
 // Four 2.5 m sub-lots, in the same 5 m grid cell. Never extend beyond it.
 for(let i=0;i<4;i++){
  const x=i%2?1.12:-1.12,z=i<2? -1.12:1.12,level=huts[i]||0;
  if(!level){box(1.7,.025,1.7,0x9c8c6b,'earth',x,.08,z);continue}
  const wallR=[0,.79,.87,.94][level],wallH=[0,1.02,1.23,1.43][level],roofH=[0,.76,.82,.92][level],roofR=wallR+.13;
  const wallColor=[0,0x817c57,0xb19771,0xb9a58a][level],roofColor=[0,0x777b4c,0xa88d54,0xb49b61][level];
  mesh(new T.CylinderGeometry(wallR*.94,wallR,wallH,12),wallColor,level===1?'leaves':'clay',x,.07+wallH/2,z);
  mesh(new T.ConeGeometry(roofR,roofH,14),roofColor,level===1?'leaves':'cone',x,.07+wallH+roofH/2,z);
  box(.46,Math.min(wallH-.12,1.15),.08,0x4c3b2b,'wood',x,.07+Math.min(wallH-.12,1.15)/2,z+wallR*.98);
  if(level>=2)for(let k=0;k<6;k++){const a=k*Math.PI/3;mesh(new T.CylinderGeometry(.035,.045,wallH,5),0x6e533c,'wood',x+Math.sin(a)*wallR*.96,.07+wallH/2,z+Math.cos(a)*wallR*.96)}
  if(level===3)mesh(new T.CylinderGeometry(wallR*1.01,wallR*1.03,.22,12),0x88847b,'stone',x,.18,z);
 }
 group.userData.materials=[...mats.values()];return group;
}

function totemModel(T,ghost){
 const group=new T.Group(),earth=buildingMaterial(T,0xa18a62,'earth',ghost),wood=buildingMaterial(T,0x765437,'wood',ghost),band=buildingMaterial(T,0x967349,'board',ghost);
 // Simple neutral wooden post: no religious emblem or function.
 const geo=new T.PlaneGeometry(9.8,9.8,8,8);geo.rotateX(-Math.PI/2);
 const ground=new T.Mesh(geo,earth);ground.userData.totemGround=true;group.add(ground);
 const add=(g,m,y)=>{const o=new T.Mesh(g,m);o.position.y=y;group.add(o);return o};
 add(new T.CylinderGeometry(.28,.42,2.65,8),wood,1.325);
 for(const y of [.5,1.18,1.98,2.5])add(new T.CylinderGeometry(.31,.31,.11,8),band,y);
 add(new T.CylinderGeometry(.19,.31,.27,8),wood,2.785);
 group.userData.materials=[earth,wood,band];return group;
}

function microModel(T,def,ghost){
 const group=new T.Group(),mats=[],q=qualities.findIndex(v=>v.id===def.quality);
 // Match the footprint and height of a level-1 residential hut, but keep a distinct neutral building.
 const wall=buildingMaterial(T,{timber:[0x796044,0x927453,0xa38862],clay:[0x987653,0xb09270,0xc0a480],stone:[0x858073,0x999385,0xada597]}[def.wall][q],{timber:'board',clay:'clay',stone:'stone'}[def.wall],ghost);
 const roof=buildingMaterial(T,[0x777b4c,0xa88d54,0xb49b61][q],'cone',ghost);
 const door=buildingMaterial(T,0x4c3b2b,'wood',ghost);mats.push(wall,roof,door);
 const mesh=(geo,mat,x,y,z)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);group.add(o)};
 mesh(new T.CylinderGeometry(.79*.94,.79,1.02,12),wall,0,.51,0);
 mesh(new T.ConeGeometry(.92,.76,14),roof,0,1.40,0);
 mesh(new T.BoxGeometry(.46,.90,.08),door,0,.45,.79*.98);
 group.userData.materials=mats;return group;
}
