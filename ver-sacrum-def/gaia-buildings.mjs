// Sparse construction: a canonical diagonal lattice, independent of camera.
export const catalog=[
 {id:'round',name:'Capanna circolare',w:1,h:1,desc:'Paglia e intreccio'},
 {id:'long',name:'Casa rettangolare',w:2,h:1,desc:'Legno e argilla'},
 {id:'store',name:'Granaio rialzato',w:1,h:1,desc:'Pali e legno'},
 {id:'work',name:'Bottega aperta',w:2,h:1,desc:'Tetto su pali'},
 {id:'lean',name:'Riparo di frasche',w:1,h:1,desc:'Rami e foglie'},
 {id:'tent',name:'Tenda di pelli',w:1,h:1,desc:'Pelli e pali'}
];
const C=Math.SQRT1_2;
export const toGrid=(x,y)=>[(x+y)*C/5,(y-x)*C/5];
export const toWorld=(a,b)=>[(a-b)*5*C,(a+b)*5*C];
export function footprint(def,x,y){const [a,b]=toGrid(x,y);return {a:Math.floor(a-def.w/2+.5),b:Math.floor(b-def.h/2+.5)}}
export function cells(def,a,b){const out=[];for(let i=0;i<def.w;i++)for(let j=0;j<def.h;j++)out.push([a+i,b+j]);return out}
export function validate(def,a,b,occupied,terrain){
 const reasons=new Set();for(const [i,j] of cells(def,a,b)){
 if(occupied.has(i+':'+j))reasons.add('Lotto già occupato');
 for(const [u,v] of [[.5,.5],[.05,.05],[.95,.05],[.05,.95],[.95,.95]]){
 const s=terrain(...toWorld(i+u,j+v));if(!s.local){reasons.add('Dati locali non ancora disponibili');continue}if(s.build)continue;
 const why=[];if(s.water)why.push('Acqua o fiume');if(s.river?.bank)why.push('Sponda fluviale');if(s.forest)why.push('Bosco');if(s.code===35)why.push('Zona umida');if(s.code===32)why.push('Terreno roccioso');if(s.kind==='Scogliera'||s.kind==='Dirupo')why.push(s.kind);if(s.height>=1500)why.push('Altitudine '+Math.round(s.height)+' m (limite 1500 m)');if(s.slope>=8)why.push('Pendenza '+s.slope.toFixed(1)+'% (richiesta inferiore a 8%)');if(!why.length)why.push('Terreno non edificabile: codice '+s.code);
 for(const reason of why)reasons.add(reason);
 }}return [...reasons].join(' · ');
}
export function model(T,def,ghost=false){
 const group=new T.Group(),mats={};
 const mesh=(geo,color,x,y,z,rx=0,rz=0)=>{const key=color;const mat=mats[key]||(mats[key]=new T.MeshLambertMaterial({color,transparent:ghost,opacity:ghost?.65:1}));const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx,0,rz);group.add(o);return o};
 const box=(w,h,d,c,x,y,z,rz=0)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,0,rz);
 const post=(x,z,h=2)=>mesh(new T.CylinderGeometry(.095,.13,h,6),0x65462e,x,h/2,z);
 const roof=(w,d,y,c)=>{const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(0,w*.38);shape.lineTo(w/2,0);shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});geo.translate(0,0,-d/2);mesh(geo,c,0,y,0)};
 const clay=0xb18a5e,straw=0xa78a42,wood=0x755332;
 if(def.id==='round'){mesh(new T.CylinderGeometry(1.65,1.75,1.7,12),clay,0,.85,0);mesh(new T.ConeGeometry(2.15,1.85,14),straw,0,2.4,0);box(.72,1.2,.12,0x423021,0,.6,1.72);for(let i=0;i<12;i++){const t=i*Math.PI/6;post(Math.sin(t)*1.69,Math.cos(t)*1.69,1.7)}}
 if(def.id==='long'){box(7.7,2,3.3,clay,0,1,0);roof(4.1,8.5,2,straw);const o=group.children.at(-1);o.rotation.y=Math.PI/2;for(let x=-3.6;x<=3.7;x+=1.2){post(x,1.65);post(x,-1.65)}box(.9,1.5,.1,0x422c20,0,.75,1.7)}
 if(def.id==='store'){for(const x of [-1.25,1.25])for(const z of [-1.25,1.25])post(x,z,1.25);box(3, .18,3,wood,0,1.25,0);box(2.8,1.4,2.8,0x98734b,0,2,0);roof(3.6,3.6,2.7,straw);for(let i=0;i<5;i++)box(.65,.09,.16,wood,0,.2+i*.23,2.1-i*.15)}
 if(def.id==='work'){for(const x of [-3.6,0,3.6])for(const z of [-1.6,1.6])post(x,z,2.1);roof(4,8.4,2.1,straw);group.children.at(-1).rotation.y=Math.PI/2;box(2.4,.15,.9,wood,0,.85,0);for(const x of [-.9,.9])box(.13,.85,.13,wood,x,.43,0);mesh(new T.CylinderGeometry(.35,.25,.5,8),0x975d3c,2,.25,0)}
 if(def.id==='lean'){for(const x of [-1.55,1.55])post(x,-1.1,1.9);box(3.6,.15,3.1,0x64713c,0,1.1,0,.0).rotation.x=.55;for(let i=0;i<7;i++)box(.12,.12,3.3,wood,-1.5+i*.5,1.02,0).rotation.x=.55}
 if(def.id==='tent'){roof(3.5,3.4,.05,0xb19a79);for(const z of [-1.6,1.6])post(0,z,1.45);box(.06,.9,.09,wood,0,.45,1.72)}
 group.userData.materials=Object.values(mats);return group;
}
