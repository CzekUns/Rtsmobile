// Deterministic hydrography and habitat rules, in world metres.
export function makeHydro(lines){
 const bins=new Map(),cell=8192,segments=[];
 for(let l=0;l<lines.length;l++){const line=lines[l];let along=0;for(let i=1;i<line.length;i++){const [x,y]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-y);if(!len)continue;const width=8+((l*17)%19),s={x,y,u,v,len,along,width,id:l};segments.push(s);along+=len;
 for(let a=Math.floor((Math.min(x,u)-80)/cell);a<=Math.floor((Math.max(x,u)+80)/cell);a++)for(let b=Math.floor((Math.min(y,v)-80)/cell);b<=Math.floor((Math.max(y,v)+80)/cell);b++){const k=a+':'+b;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(s)}}}
 function at(x,y){let best=null,dist=Infinity;for(const s of bins.get(Math.floor(x/cell)+':'+Math.floor(y/cell))||[]){const t=Math.max(0,Math.min(1,((x-s.x)*(s.u-s.x)+(y-s.y)*(s.v-s.y))/(s.len*s.len))),d=Math.hypot(x-s.x-t*(s.u-s.x),y-s.y-t*(s.v-s.y));if(d<dist){dist=d;const along=s.along+t*s.len,ford=s.width<=18&&Math.abs((along+137*s.id)%1600-800)<14;best={distance:d,width:s.width,river:d<s.width/2,ford:d<s.width/2&&ford,bank:d<s.width/2+18,id:s.id}}}return best||{distance:Infinity,river:false,ford:false,bank:false}}
 return {at,segments,bins,cell};
}
export function habitat(s,hydro,lat,slope=0){
 if(s.water||hydro.river)return 'Acqua dolce / acqua';
 if(s.code===35||hydro.bank)return 'Zona ripariale';
 if(s.height>2000||s.code===34)return 'Alta quota';
 if(s.code===32||slope>65)return 'Roccia';
 if(s.code===25)return s.height>900?'Bosco montano':s.height<350&&lat<43?'Bosco mediterraneo':'Bosco collinare';
 if(s.code===27)return 'Macchia';
 return 'Prateria';
}
export function resources(s,h,b){if(s.water||h.river)return h.river?['acqua','pesce']:[];const a=[];if(s.code===25)a.push('legna','cibo');if(b==='Roccia'||s.code===32)a.push('pietra','selce');if(h.bank||s.code===35)a.push('argilla','acqua','fibre');if(b==='Prateria'||b==='Macchia')a.push('cibo','fibre');return [...new Set(a)]}
