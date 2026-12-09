'use strict';
// Five temporary rigid bodies, rendered with the existing transparent product image.
const ProductPhysics=(()=>{
  const {Engine,Bodies,Body,Composite,Constraint,Vector}=Matter;
  const textures=new Map();
  let scene=null;
  function clear(source){
    if(!scene||(source&&scene.source!==source))return;
    const old=scene;scene=null;
    cancelAnimationFrame(old.raf);
    old.controller.abort();old.layer.remove();
    old.source.classList.remove('burst-source');
    Composite.clear(old.engine.world,false);Engine.clear(old.engine);
  }
  function texture(photo){
    const key=photo.currentSrc;
    if(textures.has(key))return textures.get(key);
    // Match object-fit:cover, then trim only fully transparent padding.
    const canvas=document.createElement('canvas');canvas.width=192;canvas.height=144;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const scale=Math.min(192/photo.naturalWidth,144/photo.naturalHeight);
    ctx.drawImage(photo,(192-photo.naturalWidth*scale)/2,(144-photo.naturalHeight*scale)/2,photo.naturalWidth*scale,photo.naturalHeight*scale);
    const pixels=ctx.getImageData(0,0,192,144).data;
    let left=192,top=144,right=-1,bottom=-1;
    for(let y=0;y<144;y++)for(let x=0;x<192;x++)if(pixels[(y*192+x)*4+3]>8){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
    if(right<left)return null;
    const w=right-left+1,h=bottom-top+1;
    const cropped=document.createElement('canvas');cropped.width=w;cropped.height=h;
    cropped.getContext('2d').drawImage(canvas,left,top,w,h,0,0,w,h);
    const result={url:cropped.toDataURL(),w,h,left,top};textures.set(key,result);return result;
  }
  function explode(photo){
    if(!photo?.complete||!photo.naturalWidth)return;
    // Repeated attempts during the same burst don't accumulate objects.
    if(scene)return;
    const sprite=texture(photo);if(!sprite)return;
    const frame=document.querySelector('.product'),bounds=frame.getBoundingClientRect();
    const scale=bounds.width/frame.offsetWidth;
    // Use layout coordinates so an unfinished scale pulse doesn't affect the sprite size.
    const photoBounds=photo.getBoundingClientRect();
    const origin={x:(photoBounds.left+photoBounds.width/2-bounds.left)/scale-96+sprite.left+sprite.w/2,y:(photoBounds.top+photoBounds.height/2-bounds.top)/scale-72+sprite.top+sprite.h/2};
    const W=frame.clientWidth,H=frame.clientHeight;
    const engine=Engine.create({gravity:{x:0,y:1.15},positionIterations:8,velocityIterations:8});
    const wallOptions={isStatic:true,restitution:.7,friction:.2};
    Composite.add(engine.world,[Bodies.rectangle(W/2,H+40,W+160,80,wallOptions),Bodies.rectangle(-40,H/2,80,H+160,wallOptions),Bodies.rectangle(W+40,H/2,80,H+160,wallOptions),Bodies.rectangle(W/2,-40,W+160,80,wallOptions)]);
    const layer=document.createElement('div');layer.className='physics-layer';layer.setAttribute('aria-label','Разлетающиеся ингредиенты');frame.append(layer);
    const controller=new AbortController();
    const current={engine,layer,source:photo,controller,raf:0,items:[],last:performance.now(),accumulator:0,drag:null};
    scene=current;photo.classList.add('burst-source');
    const point=e=>{const r=layer.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}};
    for(let i=0;i<5;i++){
      const x=Math.max(sprite.w/2+8,Math.min(W-sprite.w/2-8,origin.x+(i-2)*sprite.w*.32));
      const y=Math.max(sprite.h/2+8,origin.y+(Math.random()-.5)*35);
      const body=Bodies.rectangle(x,y,sprite.w,sprite.h,{restitution:.74,friction:.16,frictionAir:.006,density:.002,chamfer:{radius:Math.min(8,sprite.h/4)}});
      Body.setVelocity(body,{x:(i-2)*5+(Math.random()-.5)*4,y:-17-Math.random()*10});
      Body.setAngularVelocity(body,(Math.random()-.5)*.24);Composite.add(engine.world,body);
      const el=document.createElement('div');el.className='physics-piece';el.style.width=`${sprite.w}px`;el.style.height=`${sprite.h}px`;
      const img=document.createElement('img');img.src=sprite.url;img.alt='';img.draggable=false;el.append(img);layer.append(el);
      current.items.push({body,el});
      el.addEventListener('pointerdown',e=>{
        if(e.button!==0||current.drag)return;
        e.preventDefault();e.stopPropagation();
        const p=point(e),joint=Constraint.create({pointA:p,bodyB:body,pointB:Vector.rotate(Vector.sub(p,body.position),-body.angle),stiffness:.5,damping:.15,length:0});
        Composite.add(engine.world,joint);current.drag={id:e.pointerId,joint,body,history:[{...p,t:performance.now()}]};el.setPointerCapture(e.pointerId);
      },{signal:controller.signal});
    }
    layer.addEventListener('pointermove',e=>{
      const drag=current.drag;if(!drag||e.pointerId!==drag.id)return;
      const p=point(e),t=performance.now();drag.joint.pointA=p;drag.history.push({...p,t});drag.history=drag.history.filter(s=>t-s.t<100);
    },{signal:controller.signal});
    function release(e,cancelled=false){
      const drag=current.drag;if(!drag||e.pointerId!==drag.id)return;
      Composite.remove(engine.world,drag.joint);current.drag=null;
      const samples=drag.history,first=samples[0],last=samples.at(-1);
      if(!cancelled&&first&&last&&last.t>first.t&&performance.now()-last.t<100){
        const dt=last.t-first.t,limit=v=>Math.max(-32,Math.min(32,v));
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
  return {explode,clear};
})();
