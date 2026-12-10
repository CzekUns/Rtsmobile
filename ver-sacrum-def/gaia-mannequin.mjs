// Temporary metric mannequin; feet at origin, independent of terrain exaggeration.
export const HUMAN_HEIGHT=1.75;
export function mannequin(T){
 const root=new T.Group(),mat=new T.MeshLambertMaterial({color:0xc9ae88}),joint=new T.MeshLambertMaterial({color:0x9b8060});
 const ball=(x,y,z,rx,ry,rz,m=mat)=>{const o=new T.Mesh(new T.SphereGeometry(1,12,8),m);o.position.set(x,y,z);o.scale.set(rx,ry,rz);root.add(o);return o};
 const limb=(a,b,r1,r2)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p);const o=new T.Mesh(new T.CylinderGeometry(r2,r1,d.length(),10),mat);o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());root.add(o)};
 ball(0,1.6375,0,.085,.1125,.088);limb([0,1.44,0],[0,1.54,0],.055,.052);
 ball(0,1.27,0,.185,.23,.095);ball(0,.99,0,.135,.12,.09);
 for(const s of [-1,1]){
 const hip=[s*.085,.99,0],knee=[s*.10,.53,.012],ankle=[s*.10,.10,0],shoulder=[s*.19,1.42,0],elbow=[s*.24,1.13,0],hand=[s*.25,.87,.018];
 limb(hip,knee,.082,.055);ball(...knee,.055,.055,.055,joint);limb(knee,ankle,.055,.032);ball(s*.10,.055,.045,.055,.055,.115);
 ball(...shoulder,.067,.067,.067,joint);limb(shoulder,elbow,.052,.04);ball(...elbow,.04,.04,.04,joint);limb(elbow,hand,.04,.027);ball(s*.25,.84,.018,.036,.065,.028);
 }
 return root;
}
