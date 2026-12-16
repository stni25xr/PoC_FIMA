import {bathroom,layout} from './bathroom.js?v=focus9';
import {sides} from './ifc-data.js';

// Orthographic projection. The storey is drawn independently. Top faces
// are drawn after sides. Order the front edges along overlapping view rays.
export function orderSides(faces){
  const before=faces.map(()=>[]);
  for(let i=0;i<faces.length;i++){
    const a=faces[i];
    for(let j=0;j<i;j++){
      const b=faces[j];
      const left=Math.max(a.left,b.left),right=Math.min(a.right,b.right);
      if(right<=left)continue;
      const x=(left+right)/2;
      if(a.depth(x)>b.depth(x))before[i].push(j);else before[j].push(i);
    }
  }
  const done=new Set(),sorted=[];
  function append(i){
    if(done.has(i))return;
    done.add(i);before[i].forEach(append);sorted.push(faces[i]);
  }
  faces.forEach((f,i)=>append(i));return sorted;
}
const palette=[
  ['#a8d7cb','#7bb6a9','#548e88','#346963'],
  ['#adcce3','#84aecb','#6286a6','#435f78'],
  ['#e8c99a','#d2aa78','#b18356','#825f39']
];
export function createIfcScene(canvas,model,onPick,onHover,graph,{compact=false}={}){
  let alone=false;
  const ctx=canvas.getContext('2d');
  const tones=new Map(model.zones.map((zone,i)=>[zone.code,palette[i%3]]));
  let selection=null,hover=null,mode='3d',isolate=null,drag=null,faces=[],pending=0;
  let yaw=.30,pitch=.87,zoom=1,dx=0,dy=0;
  const schedule=()=>{if(!pending)pending=requestAnimationFrame(draw)};
  function draw(){
    pending=0;
    const W=canvas.clientWidth,H=canvas.clientHeight,ratio=Math.min(2,window.devicePixelRatio||1);
    if(!W||!H)return;
    const cw=Math.round(W*ratio),ch=Math.round(H*ratio);
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);
    const zones=model.zones.filter(z=>!isolate||isolate.zone&&z===isolate);
    const rooms=model.spaces.filter(r=>!isolate||r===isolate||isolate.zone&&r.apartment===isolate.code);
    const flat=mode==='2d',a=flat?1:Math.cos(yaw),b=flat?0:Math.sin(yaw);
    const rise=flat?0:Math.cos(pitch),tilt=flat?1:Math.sin(pitch);
    const project=([x,y],z)=>[a*x+b*y,(b*x-a*y)*tilt-z*rise,b*x-a*y];
    const items=isolate?.label==='Badrum'?graph.select(isolate).items:null;
    const target=alone&&items&&layout(isolate,items).find(f=>f.item.number===selection?.component);
    let corners=[...zones,...rooms].flatMap(o=>o.points.flatMap(p=>[project(p,o.elevation),project(p,o.elevation+o.height)]));
    if(target){
      const {x,y,item}=target;
      const [radius,length,h]=({wc:[.24,.70,.85],basin:[.34,.50,1.04],shower:[.24,.32,2.14]})[item.fixture];
      const low=item.fixture==='shower' ? .48 : item.fixture==='basin' ? .42 : 0;
      corners=[x-radius,x+radius].flatMap(u=>[y,y+length].flatMap(v=>[low,h].map(z=>project([u,v],isolate.elevation+z))));
    }
    const xs=corners.map(v=>v[0]),ys=corners.map(v=>v[1]);
    const L=Math.min(...xs),R=Math.max(...xs),T=Math.min(...ys),B=Math.max(...ys);
    const s=Math.min((W-(compact||W<640?34:116))/(R-L),Math.max(1,H-(compact?20:155))/(B-T))*zoom;
    const point=(p,z)=>{
      const [x,y,d]=project(p,z);return [W/2+dx+(x-(L+R)/2)*s,H*.50+dy+(y-(T+B)/2)*s,d];
    };
    const poly=pts=>{const shape=new Path2D();for(const [x,y] of pts)shape.lineTo(x,y);shape.closePath();return shape};
    faces=[];
    const isActive=(o,pick)=>pick&&(o===pick.object||pick.object.zone&&o.apartment===pick.object.code);
    ctx.lineJoin='round';
    function paint(face){
      const o=face.object,active=isActive(o,selection),over=isActive(o,hover);
      const side=face.side!=null;
      const specific=side&&((o===hover?.object&&hover.side?.index===face.side.index)||(o===selection?.object&&selection.side?.index===face.side.index));
      const colors=tones.get(o.apartment);
      const shape=poly(face.points);
      ctx.fillStyle=o.zone?(active||over?'#58c8b3':'#d7e3e1'):
        specific?'#f1a634':active?(side?'#087d71':'#3cc6ae'):
        over?(side?'#34ae9d':'#83dfc8'):colors[face.tone];
      ctx.globalAlpha=o.zone?1:.70;
      ctx.fill(shape);ctx.globalAlpha=1;
      ctx.lineWidth=specific?2:active||over?1.8:1;
      ctx.strokeStyle=specific?'#8f560c':active||over?'#075c50':o.zone?'#92aaa7':colors[3];
      ctx.stroke(shape);
      faces.push({object:o,side:face.side,shape});
    }
    function layer(objects){
      const edges=[],tops=[];
      for(const object of objects){
        const {points,height,elevation}=object;
        const roof=points.map(p=>point(p,elevation+height));
        tops.push({points:roof,tone:0,object});
        if(flat)continue;
        const values=sides(object);
        const reverse=points.reduce((sum,[x,y],i)=>{const [u,v]=points[(i+1)%points.length];return sum+x*v-y*u},0)>0;
        for(let i=0;i<roof.length;i++){
          const j=(i+1)%roof.length,p=roof[reverse?j:i],q=roof[reverse?i:j];
          if(p[0]-q[0]<.001)continue;
          edges.push({object,side:values[i],left:q[0],right:p[0],
            depth:x=>q[2]+(x-q[0])/(p[0]-q[0])*(p[2]-q[2]),
            tone:p[2]>q[2]?1:2,
            points:[p,q,point(points[reverse?i:j],elevation),point(points[reverse?j:i],elevation)]});
        }
      }
      orderSides(edges).forEach(paint);tops.forEach(paint);
    }
    if(!flat&&!target){
      ctx.save();ctx.shadowBlur=15;ctx.shadowOffsetY=9;ctx.shadowOffsetX=4;ctx.shadowColor='#23464244';
      ctx.fillStyle='#809c96';
      for(const o of (zones.length?zones:rooms))ctx.fill(poly(o.points.map(p=>point(p,o.elevation))));
      ctx.restore();
    }
    if(isolate?.label==='Badrum'){
      bathroom({ctx,room:isolate,items,target,point,poly,faces,selection,hover,s,flat});
      ctx.resetTransform();
      return;
    }
    layer(zones);layer(rooms);
    if(selection?.side){
      const {object:o,side}=selection,z=o.elevation+o.height;
      const a=point(o.points[side.index],z),b=point(o.points[(side.index+1)%o.points.length],z);
      ctx.save();ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
      ctx.strokeStyle='#ad4a00';ctx.lineWidth=4;
      if(side.virtual)ctx.setLineDash([6,4]);
      ctx.stroke();ctx.restore();
    }
    // Labels on the tops use the same positions and picking as the actual profiles.
    const labels=[];
    for(const o of rooms){
      const xx=o.points.map(p=>p[0]),yy=o.points.map(p=>p[1]);
      const minX=Math.min(...xx),minY=Math.min(...yy),maxX=Math.max(...xx),maxY=Math.max(...yy);
      const [x,y]=point([(minX+maxX)/2,(minY+maxY)/2],o.elevation+o.height);
      const active=isActive(o,selection),over=isActive(o,hover);
      const size=W<700?12:14;
      ctx.font='600 '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
      const width=ctx.measureText(o.label).width;
      const full=width+5<Math.min(maxX-minX,maxY-minY)*s*1.14;
      const text=full?o.label:o.code.slice(-3);
      const half=ctx.measureText(text).width/2+2;
      if(!active&&!over&&(half*2>(maxX-minX)*s*1.25||labels.some(p=>Math.abs(p.y-y)<17&&Math.abs(p.x-x)<half+p.half)))continue;
      const top=faces.find(f=>f.object===o&&!f.side);
      if(!ctx.isPointInPath(top.shape,x*ratio,y*ratio))continue;
      labels.push({x,y,half});ctx.fillStyle=active||over?'#093e35':'#193d42';ctx.fillText(text,x,y);
    }
    ctx.resetTransform();
  }
  const hit=e=>faces.findLast(f=>ctx.isPointInPath(f.shape,e.offsetX,e.offsetY))||null;
  function showHover(face,e){
    canvas.style.cursor=face?'pointer':flatMode()?'move':'grab';
    if(hover!==face){hover=face;schedule()}
    onHover(face,e);
  }
  canvas.onpointerdown=e=>{
    drag={x:e.clientX,y:e.clientY,yaw,pitch,dx,dy,moved:false,pan:flatMode()||e.shiftKey||e.button!==0};
    canvas.setPointerCapture(e.pointerId);showHover(null,e);
  };
  function flatMode(){return mode==='2d'}
  canvas.onpointermove=e=>{
    if(!drag){showHover(hit(e),e);return}
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(x,y)<4)return;
    drag.moved=true;
    if(drag.pan){dx=drag.dx+x;dy=drag.dy+y}
    else{yaw=drag.yaw+x*.008;pitch=Math.min(1.48,Math.max(.24,drag.pitch-y*.007))}
    schedule();
  };
  canvas.onpointerup=e=>{
    if(drag&&!drag.moved&&e.button===0)onPick(hit(e));
    drag=null;
  };
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null};
  canvas.onpointerleave=e=>showHover(null,e);
  function magnify(k,x=0,y=0){
    const prev=zoom;
    zoom=Math.min(6,Math.max(.55,zoom*k));dx=x+(dx-x)*zoom/prev;dy=y+(dy-y)*zoom/prev;schedule();
  }
  canvas.onwheel=e=>{e.preventDefault();magnify(e.deltaY>0?.89:1.1236,e.offsetX-canvas.clientWidth/2,e.offsetY-canvas.clientHeight/2)};
  const resize=new ResizeObserver(schedule);resize.observe(canvas);draw();
  function reset(){zoom=1;dx=0;dy=0;yaw=isolate?.label==='Badrum'?Math.PI+.38:.30;pitch=isolate?.label==='Badrum' ? .59 : .87;schedule()}
  return {
    zoom:magnify,reset,
    onlyFixture(value){alone=value;hover=null;reset()},
    select(face){selection=face;hover=null;schedule()},
    isolate(object){isolate=object;hover=null;reset()},
    mode(value){mode=value;hover=null;reset()},
    destroy(){resize.disconnect();cancelAnimationFrame(pending)}
  };
}
