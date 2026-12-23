'use strict';
const KioskDialogs=(()=>{
 let dismiss=null,languageTimer=null;
 function node(tag,cls,text){
  const el=document.createElement(tag);
  el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
 }
 function icon(name){
  const image=node('img','');
  image.src='assets/'+name+'.svg';
  image.alt='';
  image.draggable=false;
  return image;
 }
 function close(){dismiss?.();}
 function open(host,type,label,{locked=false,previewOnly=false,onClose}={}){
  if(!previewOnly)close();
  const previous=document.activeElement;
  const background=[...host.children].filter(el=>!el.inert);
  const overlay=node('div','dialog-overlay'),panel=node('section','dialog-window '+type);
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-label',kioskText(label));
  const content=node('div','dialog-content'),exit=node('button','dialog-exit');
  exit.setAttribute('aria-label',kioskText('Закрыть'));
  exit.append(icon('modal-cross'));
  panel.append(content,exit);
  overlay.append(panel);
  if(previewOnly){overlay.inert=true;host.append(overlay);return {content,panel,exit};}
  const escape=event=>{if(!locked&&event.key==='Escape'&&!overlay.closest('[inert]'))close();};
  dismiss=()=>{
   clearTimeout(languageTimer);
   languageTimer=null;
   dismiss=null;
   onClose?.();
   document.removeEventListener('keydown',escape);
   overlay.remove();
   for(const el of background)el.inert=false;
   previous?.focus?.({preventScroll:true});
  };
  document.addEventListener('keydown',escape);
  exit.onclick=locked?null:close;
  overlay.onclick=event=>{if(!locked&&event.target===overlay)close();};
  for(const el of background)el.inert=true;
  host.append(overlay);
  exit.focus({preventScroll:true});
  return {content,panel,exit};
 }
 function language(host,refresh){
  const current=kioskLanguage(),{content,panel,exit}=open(host,'language-dialog','Выберите язык');
  const intro=node('div','language-intro'),subtitle=node('div','language-subtitle');
  const title=node('div','language-title'),alternate=node('span','');
  function translate(){
   title.textContent=kioskText('Выберите язык');
   alternate.textContent=kioskLanguage()==='ru'?'Choose a language':'Выберите язык';
   panel.setAttribute('aria-label',title.textContent);
   exit.setAttribute('aria-label',kioskText('Закрыть'));
  }
  translate();
  subtitle.append(alternate,node('span','','·'),node('span','zh-text','请选择语言'));
  intro.append(title,subtitle);
  content.append(intro);
  const options=[];
  for(const [code,name] of [['ru','Русский'],['en','English'],['zh','简体中文']]){
   const active=current===code;
   const option=node('button','language-option'),flag=node('span','language-flag'),check=node('span','language-tick');
   if(code==='ru')flag.className+=' russian-flag';
   else flag.append(icon('flag-'+code+'-ring'));
   option.setAttribute('aria-pressed',String(active));
   option.lang=code;
   check.append(icon('language-check'));
   options.push(option);
   option.append(flag,node('span',code==='zh'?'zh-text':'',name),check);
   option.onclick=()=>{
    if(languageTimer!==null)return;
    if(code==='zh'){flashUnavailableControl(option,'borderColor');return;}
    if(active){close();return;}
    for(const row of options)row.setAttribute('aria-pressed',String(row===option));
    sessionStorage.setItem('kiosk-lang',code);
    refresh();
    translate();
    languageTimer=setTimeout(close,1000);
   };
   content.append(option);
  }
 }
 function facts(host,variants,selected){
  const {content}=open(host,'facts-dialog','Информация о товаре');
  const en=kioskLanguage()==='en';
  let total=false;
  function paint(index){
   const variant=variants[index],data=variant.nutrition;
   const head=node('div','facts-header');
   head.append(node('div','facts-title',kioskText(variant.name)));
   if(data)head.append(node('div','facts-weight',en?data.weight.replace(/г$/,'g'):data.weight));
   content.replaceChildren(head);
   // Browsing portions here must never select a size in the order.
   if(selected==null&&variants.length>1){
    const choices=node('div','facts-variants');
    variants.forEach((v,i)=>{
     const option=node('button','',kioskText(v.label||v.name));
     option.setAttribute('aria-pressed',String(index===i));
     option.onclick=()=>{paint(i);content.querySelectorAll('.facts-variants button')[i].focus({preventScroll:true});};
     choices.append(option);
    });
    content.append(choices);
   }
   if(!data){
    content.append(node('div','facts-copy',kioskText('Состав и КБЖУ для этой позиции пока не указаны.')));
    return;
   }
   const section=(title,text)=>{
    const part=node('div','facts-section');
    part.append(node('div','facts-heading',kioskText(title)),node('div','facts-copy',text));
    content.append(part);
   };
   section('Состав',en?data.ingredientsEn:data.ingredients);
   section('Аллергены',(en?data.warningEn:data.warning)||kioskText('Не указаны'));
   const tabs=node('div','facts-tabs'),metrics=node('div','facts-metrics');
   const per100=node('button','',kioskText('На 100 г')),serving=node('button','',kioskText('Всего'));
   tabs.append(per100,serving);
   metrics.setAttribute('aria-live','polite');
   const draw=()=>{
    per100.setAttribute('aria-pressed',String(!total));
    serving.setAttribute('aria-pressed',String(total));
    metrics.replaceChildren();
    const values=nutritionValues(data,total);
    ['ккал','Белки','Жиры','Углеводы'].forEach((label,i)=>{
     const part=node('div','facts-stat');
     const value=values[i].toLocaleString(en?'en-US':'ru-RU',{useGrouping:false,maximumFractionDigits:values[i]>2?0:1});
     part.append(node('div','facts-value',value+(i?(en?' g':' г'):'')),node('div','facts-label',kioskText(label)));
     metrics.append(part);
    });
   };
   per100.onclick=()=>{total=false;draw();};
   serving.onclick=()=>{total=true;draw();};
   draw();
   content.append(tabs,metrics);
  }
  paint(selected??0);
 }
 // These layers sit above the current screen without replacing its contents.
 function serving(host,{mode='tray',choose,changeLanguage}={}){
  const overlay=node('div','dialog-overlay serving-overlay'),panel=node('section','dialog-window serving-window');
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-label',kioskText('Как собрать заказ?'));
  const options=node('div','serving-options');
  panel.append(node('div','serving-title',kioskText('Как собрать заказ?')),options);
  const languageButton=node('button','serving-language');
  const flag=node('span','serving-flag');
  if(kioskLanguage()==='en')flag.append(icon('flag-en-compact'));
  else flag.className+=' russian-flag';
  languageButton.append(flag,node('span','',kioskLanguage()==='en'?'English':'Русский'));
  languageButton.setAttribute('aria-label',kioskText('Выберите язык'));
  languageButton.onclick=changeLanguage;
  const background=[...host.children].filter(el=>!el.inert);
  for(const el of background)el.inert=true;
  const cards=[];
  for(const [key,asset,title,subtitle] of [['tray','tray','На подносе','В зале'],['takeaway','bag','В пакете','С собой']]){
   const card=node('button','serving-choice'),art=node('span','serving-art '+asset);
   card.setAttribute('aria-pressed',String(mode===key));
   card.setAttribute('aria-label',kioskText(title));
   art.append(icon('serve-'+asset),icon('serve-'+asset+'-active'));
   card.append(art,node('span','serving-name',kioskText(title)),node('span','serving-caption',kioskText(subtitle)));
   if(choose)card.onclick=()=>{
    if(panel.inert)return;
    panel.inert=true;
    for(const other of cards)other.setAttribute('aria-pressed',String(card===other));
    const finish=()=>{
     if(!overlay.isConnected)return;
     overlay.remove();
     for(const el of background)el.inert=false;
     choose(key);
    };
    if(key===mode)finish();
    else setTimeout(finish,1000);
   };
   options.append(card);
   cards.push(card);
  }
  panel.append(languageButton);
  overlay.append(panel);
  if(!choose)panel.inert=true;
  host.append(overlay);
  if(choose){panel.tabIndex=-1;panel.focus({preventScroll:true});}
 }

 function idleWarning(host,remaining=10000,respond){
  const overlay=node('div','dialog-overlay idle-warning');
  const panel=node('section','idle-panel'),question=kioskText('Продолжить заказ?');
  panel.setAttribute('role','alertdialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-label',question);
  const clock=node('div','idle-clock'),ring=icon('idle-ring'),count=node('span','idle-seconds');
  const actions=node('div','idle-actions');
  const cancel=node('button','idle-cancel',kioskText('Отменить заказ'));
  const resume=node('button','idle-resume',kioskText('Продолжить'));
  clock.setAttribute('role','timer');
  clock.append(ring,count);
  actions.append(cancel,resume);
  const copy=node('div','idle-copy');
  copy.append(node('div','idle-question',question),node('div','idle-note',kioskText('По истечении времени корзина очистится')));
  panel.append(clock,copy,actions);
  overlay.append(panel);
  host.append(overlay);
  if(respond){
   cancel.onclick=()=>respond('cancel');
   resume.onclick=()=>respond('continue');
   panel.tabIndex=-1;panel.focus({preventScroll:true});
  }else panel.inert=true;
  if(respond)ring.style.animation='idle-drain '+remaining+'ms linear forwards';
  function update(ms){count.textContent=String(Math.ceil(ms/1000));}
  update(remaining);
  return {update,close:()=>overlay.remove()};
 }
 // Native touch scrolling also works on the kiosk. Support dragging with a mouse in the prototype.
 function scrollList(area,rail){
  let start;
  area.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button===0)start={id:e.pointerId,y:e.clientY,top:area.scrollTop};
  });
  area.addEventListener('pointermove',e=>{
   if(!start||start.id!==e.pointerId||!e.buttons)return;
   const delta=(e.clientY-start.y)*area.offsetHeight/area.getBoundingClientRect().height;
   if(Math.abs(delta)>6||area.hasPointerCapture(e.pointerId)){
    area.setPointerCapture(e.pointerId);area.scrollTop=start.top-delta;
   }
  });
  area.addEventListener('pointerup',()=>start=null);
  area.addEventListener('pointercancel',()=>start=null);
  if(!rail)return;
  const range=area.scrollHeight-area.clientHeight;
  rail.hidden=range<=0;
  if(range<=0)return;
  const thumb=rail.firstElementChild,track=rail.clientHeight;
  const h=Math.max(52,Math.round(track*area.clientHeight/area.scrollHeight));
  thumb.style.height=h+'px';
  area.onscroll=()=>thumb.style.top=(track-h)*area.scrollTop/range+'px';
  area.onscroll();
 }
 return {scrollList,open,close,language,facts,serving,idleWarning};
})();

// Slash-separated weights in the source list the components of one serving.
function nutritionValues(data,total){
 const grams=data.weight.replace(/\s*г$/,'').split('/').reduce((n,g)=>n+Number(g.replace(',','.')),0);
 return data.values.map(value=>total?value*grams/100:value);
}
