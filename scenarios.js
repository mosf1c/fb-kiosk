'use strict';
// A separate, non-interactive surface. Never route demo frames through show(),
// which changes the current order, binds actions and schedules real transitions.
const scenarios=(()=>{
 const params=new URLSearchParams(location.search);
 const requested=!preview&&location.hash!=='#screens'&&params.get('scenario');
 const host=element('section','scenarios');
 const frame=element('div','scenario-frame');
 const menu=element('div','scenario-menu');
 const toolbar=element('div','scenario-toolbar');
 const variants=element('div','scenario-variants');
 let pending=!!requested,cleanup=null;
 // Keep regular kiosk URLs untouched. Direct demo links track the selected frame.
 function updateLink(id,variant){
  if(!requested)return;
  const query=new URLSearchParams({scenario:id});
  if(variant)query.set('variant',variant);
  history.replaceState(null,'',location.pathname+'?'+query);
 }
 host.hidden=true;
 host.tabIndex=-1;
 frame.inert=true;
 const home=element('button','scenario-home');
 home.innerHTML='<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 18 20 4l16 14M8 15v20h8V24h8v11h8V15"/></svg>';
 home.onclick=showMenu;
 toolbar.append(home,variants);
 host.append(frame,menu,toolbar);
 document.querySelector('#viewport').append(host);

 function clearFrame(){
  cleanup?.();cleanup=null;
  frame.replaceChildren();
 }
 function close(){
  clearFrame();
  host.hidden=true;
  stage.inert=false;
  document.getElementById('mini-restore').inert=false;
  if(requested)history.replaceState(null,'',location.pathname);
  screensaver.activity();
 }
 function showMenu(){
  updateLink('menu');
  clearFrame();
  toolbar.hidden=true;
  menu.hidden=false;
  host.focus({preventScroll:true});
 }
 function open(id,variant=1){
  const receipt=screens[orderSuccess];
  const items=[receipt,screens[cashOrder],...startPreviews,...OrderUI.previews,...Object.values(screens)
   .filter(s=>!isReceipt(s.id)&&s.name.includes('K-'))
   .sort((a,b)=>a.name.replace(/^`/,'').localeCompare(b.name.replace(/^`/,'')))];
  stage.inert=true;
  document.getElementById('mini-restore').inert=true;
  host.hidden=false;
  home.setAttribute('aria-label',kioskText('Сценарии'));
  const header=element('header');
  const back=element('button','','В киоск');
  back.onclick=close;
  header.append(element('h1','','Сценарии'),back);
  const list=element('div','scenario-list');
  for(const item of items){
   const button=element('button');
   const [code,...parts]=item.name.replace(/^`/,'').split(' / ');
   button.append(element('span','scenario-code',code),element('span','',parts.join(' / ')));
   if(item===receipt)button.append(element('span','scenario-count','1 · 2 · 3'));
   if(item.assemblyVariant)button.append(element('span','scenario-count','1 · 2'));
   button.onclick=()=>select(item,item.assemblyVariant||1);
   list.append(button);
  }
  menu.replaceChildren(header,list);
  if(id==='809:81262')id='918:53602';
  const item=id==='K-030'?items.find(s=>s.assemblyVariant===1):id==='K-072'||id==='828:34492'?receipt:items.find(s=>s.id===id);
  if(item)select(item,id!=='K-030'&&item.assemblyVariant||variant);
  else showMenu();
 }
 function select(item,variant){
  clearFrame();
  menu.hidden=true;
  toolbar.hidden=false;
  variants.replaceChildren();
  const assembly=!!item.assemblyVariant;
  variants.classList.toggle('assembly-variants',assembly);
  const count=assembly?2:item.id===orderSuccess?3:1;
  if(!Number.isInteger(variant)||variant<1||variant>count)variant=1;
  updateLink(assembly?'K-030':item.id===orderSuccess?'K-072':item.id,variant);
  for(let n=1;n<=count;n++){
   const button=element('button','',String(n));
   button.setAttribute('aria-pressed',String(n===variant));
   button.onclick=()=>{if(n!==variant)select(item,n);};
   variants.append(button);
  }
  host.focus({preventScroll:true});
  if(assembly){
   mount(Object.values(screens).find(s=>s.assemblyVariant===variant),frame,null);
   return;
  }
  if(isReceipt(item.id)&&variant===1){renderReceipt(frame,item.id,{loop:true});return;}
  if(item.id===terminalWait||item.id===terminalError||item.id===freePayment){previewCheckout(frame,item.id);return;}
  if(OrderUI.previews.includes(item)){OrderUI.preview(frame,item);return;}
  if(item.mode){KioskDialogs.serving(frame,{mode:item.mode});return;}
  const idle=item.id==='918:53602';
  // Passing null keeps these nodes out of the kiosk's live event contexts.
  const ctx=mount(idle?screens['525:15907']:item,frame,null);
  if(item.id==='543:25245')OrderUI.guestPreview(ctx);
  if(idle){
   const warning=KioskDialogs.idleWarning(frame);
   const ring=frame.querySelector('.idle-clock img');
   ring.style.animation='idle-drain 10s linear infinite';
   const animation=ring.getAnimations()[0];
   const tick=setInterval(()=>warning.update(10000-(animation?.currentTime||0)%10000),100);
   cleanup=()=>clearInterval(tick);
  }
  if(item.id===authSuccess)animateAuthSuccess(ctx,true);
  if(item.id===orderSuccess){
   if(variant===3){
    const qr=ctx.els.get('785:29947');
    Object.assign(qr.style,{left:'25px',top:'25px',width:'250px',height:'250px'});
    Object.assign(qr.querySelector('img'),{width:250,height:250,src:'assets/ticket-qr.png'});
   }
   queueReceipt(ctx,variant===3);
  }
 }
 function queueReceipt(ctx,plain){
  // A ticket is an identifier, so it must not receive the thousands separator.
  ctx.els.get('785:29939').textContent='9522';
  const timer=ctx.els.get('785:29941');
  timer.classList.add('receipt-timer');
  timer.style.setProperty('--duration',receiptDuration+'ms');
  if(plain){timer.classList.add('receipt-plain');return;}
  const marker=element('span','receipt-marker');
  timer.append(marker);
  // Each dot takes a fresh launch position only when its previous flight has ended.
  const flight=720,drifts=[-24,13,-8,24,-17,5];
  timer.style.setProperty('--flight',flight+'ms');
  drifts.forEach((drift,index)=>{
   const dot=element('i','receipt-drop');
   const delay=receiptDelay+index*flight/drifts.length;
   dot.style.setProperty('--drift',drift+'px');
   dot.style.animationDelay=delay+'ms';
   const launch=()=>{dot.style.left=marker.offsetLeft+'px';};
   dot.addEventListener('animationstart',launch);
   dot.addEventListener('animationiteration',launch);
   timer.append(dot);
  });
 }
 host.addEventListener('click',e=>{
  if(menu.hidden&&!e.target.closest('button'))toolbar.hidden=!toolbar.hidden;
 });
 host.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(menu.hidden)showMenu();else close();}
 });
 if(requested)menuReady.then(()=>{
  pending=false;
  if(screens)open(requested,Number(params.get('variant')));
 });
 return {open,active:()=>pending||!host.hidden};
})();
