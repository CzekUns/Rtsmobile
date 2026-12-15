// Mobile input policy. Seven Kingdoms mode separates selection (left) and orders (right).
export function gestureAction({legacy=false,modified=false,drag=false,pinch=false,draft=false}){
 if(pinch)return 'none';
 if(draft&&!modified)return drag?'place-drag':'place-tap';
 if(drag)return legacy?(modified?'box':'pan'):(modified?'pan':'box');
 return legacy?(modified?'clear':'context-tap'):(modified?'order':'select');
}
export function stickVector(dx,dy,radius){
 const d=Math.hypot(dx,dy);if(!d||d<radius*.14)return {x:0,y:0};
 const power=Math.min(1,d/(radius*.8));return {x:dx/d*power,y:dy/d*power};
}
export function miniPoint(u,v,center,extent,factor){
 return {x:center.x+(u-.5)*extent/factor,y:center.y-(v-.5)*extent/factor};
}
