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
  const items=[receipt,...startPreviews,...Object.values(screens)
   .filter(s=>s.id!==orderSuccess&&s.name.includes('K-'))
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
   button.onclick=()=>select(item,1);
   list.append(button);
  }
  menu.replaceChildren(header,list);
  const item=id==='K-072'?receipt:items.find(s=>s.id===id);
  if(item)select(item,variant);
  else showMenu();
 }
 function select(item,variant){
  clearFrame();
  menu.hidden=true;
  toolbar.hidden=false;
  variants.replaceChildren();
  const count=item.id===orderSuccess?3:1;
  if(!Number.isInteger(variant)||variant<1||variant>count)variant=1;
  updateLink(item.id===orderSuccess?'K-072':item.id,variant);
  for(let n=1;n<=count;n++){
   const button=element('button','',String(n));
   button.setAttribute('aria-pressed',String(n===variant));
   button.onclick=()=>{if(n!==variant)select(item,n);};
   variants.append(button);
  }
  host.focus({preventScroll:true});
  if(item.id===orderSuccess&&variant===2){burgerReceipt();return;}
  if(item.mode){KioskDialogs.serving(frame,{mode:item.mode});return;}
  const idle=item.id==='809:81262';
  // Passing null keeps these nodes out of the kiosk's live event contexts.
  const ctx=mount(idle?screens['525:15907']:item,frame,null);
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
   renderReceipt(ctx,{loop:true,plain:variant===3});
  }
 }
 function burgerReceipt(){
  const page=element('div','burger-receipt');
  const img=src=>{const image=element('img');image.src=src;image.alt='';return image;};
  const ticket=element('div','burger-ticket');
  const number=element('div','burger-number');
  number.textContent='9522';
  const top=img('assets/ticket-top.svg'),bottom=img('assets/ticket-bottom.svg');
  ticket.append(top,number,bottom);
  const text=element('div','burger-message');
  text.append(element('strong','','Оплата прошла успешно!'),element('span','','Сфотографируйте или запомните номер заказа'));
  const timer=element('div','receipt-timer');
  timer.append(element('span','receipt-marker'));
  timer.style.setProperty('--duration',receiptDuration+'ms');
  const content=element('div','burger-content');
  content.append(ticket,text,timer);
  page.append(img('assets/ticket-logo.svg'),content,element('div','burger-new-order','Новый заказ'));
  frame.append(page);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  // Keep the entrance and its resting pose on the same cycle as the progress bar.
  function enter(part,start,duration,from,overshoot){
   const rest={transform:'none',opacity:1};
   part.animate([
    {offset:0,transform:from,opacity:0},
    {offset:start/receiptDuration,transform:from,opacity:0,easing:'cubic-bezier(.22,.65,.3,1)'},
    {offset:(start+duration*.7)/receiptDuration,transform:overshoot,opacity:1,easing:'ease-in-out'},
    {offset:(start+duration)/receiptDuration,...rest},
    {offset:1,...rest}
   ],{duration:receiptDuration,iterations:Infinity});
  }
  enter(bottom,0,620,'translateY(72px)','translateY(-2px)');
  enter(number,180,680,'scale(.9)','scale(1.025)');
  enter(top,360,700,'translateY(-86px)','translateY(3px)');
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
