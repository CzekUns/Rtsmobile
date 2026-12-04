// Indicative late Bronze Age scenario, not surveyed palaeochannel geometry.
// Sources: CNR https://iris.cnr.it/handle/20.500.14243/133964
// Parco Delta https://www.parcodeltapo.org/page.php?id=150
// https://ipotesidipreistoria.unibo.it/article/view/9402
// Ostia lagoon: https://iris.cnr.it/handle/20.500.14243/315723
export function historicalRivers(lines,forward,inverse){
 const result=lines.map(points=>points.slice());
 // Identify Po from endpoints rather than assuming an immutable array index.
 const po=result.findIndex(l=>{const a=inverse(...l[0]),b=inverse(...l.at(-1));return a[0]<8&&a[1]>44&&a[1]<46&&b[0]>12&&b[0]<13&&b[1]>44.5&&b[1]<45.3});
 if(po<0)return result;
 const line=result[po],cut=line.findIndex(p=>inverse(...p)[0]>11.2);if(cut<1)return result;
 const trunk=line.slice(0,cut),join=trunk.at(-1);
 // Schematic waypoints via Castelmassa, Fratta Polesine, Adria, Loreo.
 const branch=(points)=>[join,...points.map(p=>forward(...p))];
 result[po]=trunk.concat(branch([[11.30,45.00],[11.43,45.02],[11.64,45.04],[11.82,45.02],[12.06,45.055],[12.19,45.06]]).slice(1));
 result.push(branch([[11.43,44.94],[11.62,44.85],[11.82,44.79],[12.03,44.73],[12.17,44.67]]));
 return result;
}
export const historyNote='Scenario indicativo circa 1000 a.C.: Po di Adria e Po di Spina schematici; resto della rete moderna come proxy. Costa e DEM attuali. Tevere da ricostruire.';
