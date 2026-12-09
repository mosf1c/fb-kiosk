'use strict';
// Five temporary rigid bodies, rendered with the existing transparent product image.
const ProductPhysics=(()=>{
  const {Engine,Bodies,Body,Composite,Constraint,Vector}=Matter;
  const textures=new Map();
  let scene=null,attempts=new WeakMap();
  function retire(old){
    cancelAnimationFrame(old.raf);clearTimeout(old.idleTimer);
    old.controller.abort();old.layer.classList.add('retiring');
    if(old.drag)for(const {el}of old.items)if(el.hasPointerCapture?.(old.drag.id))el.releasePointerCapture(old.drag.id);
    Composite.clear(old.engine.world,false);Engine.clear(old.engine);
    const fade=old.layer.animate([{opacity:1},{opacity:0}],{duration:180,easing:'ease-out',fill:'forwards'});
    fade.finished.then(()=>old.layer.remove(),()=>old.layer.remove());
  }
  function clear(source){
    if(source)attempts.delete(source);else attempts=new WeakMap();
    if(!scene||(source&&scene.source!==source))return;
    const old=scene;scene=null;
    retire(old);
  }
  function attempt(photo){
    if(!photo)return;
    const now=performance.now(),recent=(attempts.get(photo)||[]).filter(t=>now-t<1000);
    recent.push(now);attempts.set(photo,recent);
    if(recent.length>=3){attempts.delete(photo);explode(photo);}
  }
  function texture(photo){
    const width=photo.offsetWidth||192,height=photo.offsetHeight||144;
    const key=photo.currentSrc+':'+width+'x'+height;
    if(textures.has(key))return textures.get(key);
    // Match object-fit:cover, then trim only fully transparent padding.
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const scale=Math.min(width/photo.naturalWidth,height/photo.naturalHeight);
    ctx.drawImage(photo,(width-photo.naturalWidth*scale)/2,(height-photo.naturalHeight*scale)/2,photo.naturalWidth*scale,photo.naturalHeight*scale);
    const pixels=ctx.getImageData(0,0,width,height).data;
    let left=width,top=height,right=-1,bottom=-1;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]>8){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
    if(right<left)return null;
    const w=right-left+1,h=bottom-top+1;
    const cropped=document.createElement('canvas');cropped.width=w;cropped.height=h;
    cropped.getContext('2d').drawImage(canvas,left,top,w,h,0,0,w,h);
    const result={url:cropped.toDataURL(),w,h,left,top,frameWidth:width,frameHeight:height};textures.set(key,result);return result;
  }
  function explode(photo){
    if(!photo?.complete||!photo.naturalWidth)return;
    const sprite=texture(photo);if(!sprite)return;
    // Retired sprites fade visually, but leave the physics world immediately.
    if(scene){const old=scene;scene=null;retire(old);}
    const frame=document.querySelector('.product'),bounds=frame.getBoundingClientRect();
    const scale=bounds.width/frame.offsetWidth;
    // Use layout coordinates so an unfinished scale pulse doesn't affect the sprite size.
    const photoBounds=photo.getBoundingClientRect();
    const origin={x:(photoBounds.left+photoBounds.width/2-bounds.left)/scale-sprite.frameWidth/2+sprite.left+sprite.w/2,y:(photoBounds.top+photoBounds.height/2-bounds.top)/scale-sprite.frameHeight/2+sprite.top+sprite.h/2};
    const W=frame.clientWidth,H=frame.clientHeight;
    const engine=Engine.create({gravity:{x:0,y:1.4},positionIterations:8,velocityIterations:8});
    const wallOptions={isStatic:true,restitution:.12,friction:.5};
    Composite.add(engine.world,[Bodies.rectangle(W/2,H+40,W+160,80,wallOptions),Bodies.rectangle(-40,H/2,80,H+160,wallOptions),Bodies.rectangle(W+40,H/2,80,H+160,wallOptions),Bodies.rectangle(W/2,-40,W+160,80,wallOptions)]);
    const layer=document.createElement('div');layer.className='physics-layer';layer.setAttribute('aria-label','Разлетающиеся ингредиенты');frame.append(layer);
    const controller=new AbortController();
    const current={engine,layer,source:photo,controller,raf:0,idleTimer:0,items:[],last:performance.now(),accumulator:0,drag:null};
    scene=current;
    const touch=()=>{clearTimeout(current.idleTimer);current.idleTimer=setTimeout(()=>{if(scene===current)clear();},5000);};
    touch();
    const point=e=>{const r=layer.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}};
    for(let i=0;i<5;i++){
      const x=Math.max(sprite.w/2+8,Math.min(W-sprite.w/2-8,origin.x+(i-2)*sprite.w*.32));
      const y=Math.max(sprite.h/2+8,origin.y+(Math.random()-.5)*35);
      const body=Bodies.rectangle(x,y,sprite.w,sprite.h,{restitution:.18,friction:.45,frictionAir:.012,density:.006,chamfer:{radius:Math.min(8,sprite.h/4)}});
      Body.setVelocity(body,{x:(i-2)*3.5+(Math.random()-.5)*3,y:-14-Math.random()*7});
      Body.setAngularVelocity(body,(Math.random()-.5)*.16);Composite.add(engine.world,body);
      const el=document.createElement('div');el.className='physics-piece';el.style.width=`${sprite.w}px`;el.style.height=`${sprite.h}px`;
      const img=document.createElement('img');img.src=sprite.url;img.alt='';img.draggable=false;el.append(img);layer.append(el);
      current.items.push({body,el});
      el.addEventListener('pointerdown',e=>{
        if(e.button!==0||current.drag)return;
        e.preventDefault();e.stopPropagation();touch();
        const p=point(e),joint=Constraint.create({pointA:p,bodyB:body,pointB:Vector.rotate(Vector.sub(p,body.position),-body.angle),stiffness:.5,damping:.15,length:0});
        Composite.add(engine.world,joint);current.drag={id:e.pointerId,joint,body,history:[{...p,t:performance.now()}]};el.setPointerCapture(e.pointerId);
      },{signal:controller.signal});
    }
    layer.addEventListener('pointermove',e=>{
      if(e.target.closest('.physics-piece'))touch();
      const drag=current.drag;if(!drag||e.pointerId!==drag.id)return;
      const p=point(e),t=performance.now();drag.joint.pointA=p;drag.history.push({...p,t});drag.history=drag.history.filter(s=>t-s.t<100);
    },{signal:controller.signal});
    function release(e,cancelled=false){
      const drag=current.drag;if(!drag||e.pointerId!==drag.id)return;
      touch();
      Composite.remove(engine.world,drag.joint);current.drag=null;
      const samples=drag.history,first=samples[0],last=samples.at(-1);
      if(!cancelled&&first&&last&&last.t>first.t&&performance.now()-last.t<100){
        const dt=last.t-first.t,limit=v=>Math.max(-24,Math.min(24,v));
        Body.setVelocity(drag.body,{x:limit((last.x-first.x)/dt*1000/60),y:limit((last.y-first.y)/dt*1000/60)});
      }
    }
    layer.addEventListener('pointerup',e=>release(e),{signal:controller.signal});
    layer.addEventListener('pointercancel',e=>release(e,true),{signal:controller.signal});
    layer.addEventListener('lostpointercapture',e=>release(e,true),{signal:controller.signal});
    function render(){for(const {body,el}of current.items)el.style.transform=`translate(${body.position.x-sprite.w/2}px,${body.position.y-sprite.h/2}px) rotate(${body.angle}rad)`}
    function tick(now){
      if(scene!==current)return;
      current.accumulator+=Math.min(now-current.last,50);current.last=now;
      while(current.accumulator>=1000/120){Engine.update(engine,1000/120);current.accumulator-=1000/120}
      render();current.raf=requestAnimationFrame(tick);
    }
    render();current.raf=requestAnimationFrame(tick);
  }
  return {attempt,clear};
})();
