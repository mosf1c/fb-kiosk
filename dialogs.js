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
 function open(host,type,label){
  close();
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
  const escape=event=>{if(event.key==='Escape')close();};
  dismiss=()=>{
   clearTimeout(languageTimer);
   languageTimer=null;
   dismiss=null;
   document.removeEventListener('keydown',escape);
   overlay.remove();
   for(const el of background)el.inert=false;
   previous?.focus?.({preventScroll:true});
  };
  document.addEventListener('keydown',escape);
  exit.onclick=close;
  overlay.onclick=event=>{if(event.target===overlay)close();};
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
 return {close,language,facts};
})();

// Slash-separated weights in the source list the components of one serving.
function nutritionValues(data,total){
 const grams=data.weight.replace(/\s*г$/,'').split('/').reduce((n,g)=>n+Number(g.replace(',','.')),0);
 return data.values.map(value=>total?value*grams/100:value);
}
