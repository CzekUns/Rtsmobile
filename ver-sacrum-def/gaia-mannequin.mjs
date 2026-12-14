// Metric articulated mannequin. Model forward = +Z; root heading is separate from posture.
export const HUMAN_HEIGHT=1.75;
export function motionPose(mode,phase=0){
 const s=Math.sin(phase),c=Math.cos(phase);
 if(mode==='sleep')return {tilt:-Math.PI/2,height:.17,legs:[.05,-.05],knees:[.09,.09],arms:[-.14,.14],elbows:[.16,.16]};
 if(mode==='walk')return {tilt:0,height:.875+.025*(1-Math.cos(phase*2)),legs:[.48*s,-.48*s],knees:[Math.max(0,c)*.48,Math.max(0,-c)*.48],arms:[-.38*s,.38*s],elbows:[.14,.14]};
 if(mode==='work')return {tilt:.10,height:.875,legs:[.04,-.04],knees:[.08,.08],arms:[-.45-.30*s,-.36-.26*s],elbows:[.40+.25*c,.35+.20*c]};
 return {tilt:0,height:.875,legs:[0,0],knees:[0,0],arms:[0,0],elbows:[0,0]};
}
export function mannequin(T){
 const root=new T.Group(),posture=new T.Group(),rig=new T.Group(),mat=new T.MeshLambertMaterial({color:0xc9ae88}),joint=new T.MeshLambertMaterial({color:0x9b8060});
 root.add(posture);posture.add(rig);rig.position.y=-.875;posture.position.y=.875;
 const ball=(parent,x,y,z,rx,ry,rz,m=mat)=>{const o=new T.Mesh(new T.SphereGeometry(1,12,8),m);o.position.set(x,y,z);o.scale.set(rx,ry,rz);parent.add(o);return o};
 const limb=(parent,a,b,r1,r2)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p);const o=new T.Mesh(new T.CylinderGeometry(r2,r1,d.length(),10),mat);o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());parent.add(o)};
 const pivot=(parent,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
 ball(rig,0,1.6375,0,.085,.1125,.088);limb(rig,[0,1.44,0],[0,1.54,0],.055,.052);
 ball(rig,0,1.27,0,.185,.23,.095);ball(rig,0,.99,0,.135,.12,.09);
 const legs=[],knees=[],arms=[],elbows=[];
 for(const s of [-1,1]){
  const hip=pivot(rig,s*.085,.99,0),knee=pivot(hip,s*.015,-.46,.012);
  limb(hip,[0,0,0],[s*.015,-.46,.012],.082,.055);ball(knee,0,0,0,.055,.055,.055,joint);
  limb(knee,[0,0,0],[0,-.43,-.012],.055,.032);ball(knee,0,-.475,.033,.055,.055,.115);
  const shoulder=pivot(rig,s*.19,1.42,0),elbow=pivot(shoulder,s*.05,-.29,0);
  ball(shoulder,0,0,0,.067,.067,.067,joint);limb(shoulder,[0,0,0],[s*.05,-.29,0],.052,.04);
  ball(elbow,0,0,0,.04,.04,.04,joint);limb(elbow,[0,0,0],[s*.01,-.26,.018],.04,.027);ball(elbow,s*.01,-.29,.018,.036,.065,.028);
  legs.push(hip);knees.push(knee);arms.push(shoulder);elbows.push(elbow);
 }
 root.userData.motion={posture,legs,knees,arms,elbows};return root;
}
export function animateMannequin(root,mode,phase=0,ground={tilt:0,offset:0},blend=1){
 const r=root.userData.motion,p=motionPose(mode,phase),mix=(a,b)=>a+(b-a)*blend;
 r.posture.rotation.x=mix(r.posture.rotation.x,p.tilt+(mode==='sleep'?ground.tilt:0));
 r.posture.position.y=mix(r.posture.position.y,p.height+(mode==='sleep'?ground.offset:0));
 for(const key of ['legs','knees','arms','elbows'])for(let i=0;i<2;i++)r[key][i].rotation.x=mix(r[key][i].rotation.x,p[key][i]);
}
