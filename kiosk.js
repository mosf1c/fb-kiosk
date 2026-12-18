'use strict';
const stage=document.querySelector('#stage'),screenHost=document.querySelector('#screen');
const shell=document.querySelector('#product-shell'),productFrame=document.querySelector('#product-frame');
const preview=new URLSearchParams(location.search).has('preview');
let screens,drinks,currentId='525:15907',currentContexts=[],phone='',editIndex=null,effectMode=1;
let cart=[];try{const saved=JSON.parse(localStorage.getItem('kiosk-draft-cart')||'[]');if(Array.isArray(saved))cart=saved.filter(x=>x&&Number.isFinite(x.price)&&Number.isFinite(x.quantity));}catch{}
let catalogOffset=0,editingCombo=false,comboConfig=null,comboAsk=true,comboBurgerIndex=null,comboDrinkIndex=null;
let burgersExpanded=false,requestedCategory=null;
const sections=[["534:5853",0],["534:5863",717],["534:5886",2686],["534:5897",3353],["534:5909",4045],["534:5920",4762],["534:5967",5166],["534:5986",6434],["534:5938",6813],["534:5949",7505],["534:5928",8222],["534:5993",8914],["catalog:drinks-hot",10570],["534:5960",11237],["catalog:beer",11616],["534:6024",12333],["534:6038",13338]];
const categoryY={"НОВИНКИ":0,"БУРГЕРЫ":717,"Фирменные":717,"С курицей и рыбой":2686,"Стандартные":3353,"Джуниор":4045,"Special":4762,"КОМБО":5166,"АКЦИИ":6434,"РОЛЛЫ":6813,"КАРТОШКА":7505,"ЗАКУСКИ":8222,"НАПИТКИ":8914,"Горячие":10570,"Холодные":8914,"САЛАТЫ":11237,"ПИВО":11616,"СОУСЫ":12333,"РАЗНОЕ":13338};
const fmt=n=>formatKioskNumber(n)+' ₽';
const total=()=>cart.reduce((sum,p)=>sum+p.price*p.quantity,0)+cartExtrasTotal();
function save(){try{localStorage.setItem('kiosk-draft-cart',JSON.stringify(cart))}catch{}}
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=formatKioskText(text);return e;}
function fit(){const frame=document.getElementById('viewport'),scale=Math.min(innerWidth/1080,innerHeight/1920);frame.style.transform=`scale(${scale})`;frame.style.left=(innerWidth-1080*scale)/2+'px';frame.style.top=(innerHeight-1920*scale)/2+'px'}
addEventListener('resize',fit);fit();
function mount(data,parent,contexts=currentContexts){
 const ctx={data,map:new Map(),els:new Map(),children:new Map()};
 data.nodes.forEach(n=>{ctx.map.set(n.id,n);if(!ctx.children.has(n.p))ctx.children.set(n.p,[]);ctx.children.get(n.p).push(n)});
 for(const n of data.nodes){
  const e=element('div','node'+(n.text!==undefined?' node-text':''));e.dataset.id=n.id;e.dataset.name=n.n;
  const s=e.style;Object.assign(s,{left:n.x+'px',top:n.y+'px',width:n.w+'px',height:n.h+'px'});
  if(n.r)s.borderRadius=n.r+'px';if(n.t==='ELLIPSE')s.borderRadius='50%';if(n.o!==undefined)s.opacity=n.o;
  if(n.clip)s.overflow='hidden';if(n.z!==undefined)s.zIndex=n.z;
  if(data.name.startsWith('Раздел /')&&n.t==='INSTANCE'&&n.w===232)e.classList.add('catalog-card');
  if(n.asset)s.opacity='1';
  if(n.text!==undefined){
   e.textContent=formatKioskText(n.text.replace(/\u2028/g,'\n'));s.color=n.bg||'#111';s.fontSize=n.fs+'px';s.fontWeight=/Black|Heavy/.test(n.font?.style)?900:/Bold/.test(n.font?.style)?700:500;
   s.textAlign=(n.align||'LEFT').toLowerCase();s.lineHeight=n.lh?.unit==='PIXELS'?n.lh.value+'px':n.lh?.unit==='PERCENT'?n.lh.value/100:1.2;
   s.justifyContent=n.va==='CENTER'?'center':n.va==='BOTTOM'?'flex-end':'flex-start';
   if(kioskLanguage()==='en'&&n.align==='CENTER'&&n.h<1.6*n.fs&&n.n!=='Название'&&/[а-яё]/i.test(n.text))s.whiteSpace='nowrap';
   if(n.ls?.unit==='PIXELS')s.letterSpacing=n.ls.value+'px';
  }else if(n.bg&&!n.asset)s.background=n.bg;
  if(n.stroke&&!n.asset){if(n.sw){if(n.sa==='OUTSIDE'){s.outline=`${n.sw}px solid ${n.stroke}`}else{s.boxShadow=`inset 0 0 0 ${n.sw}px ${n.stroke}`}}else if(n.edges){n.edges.forEach((v,i)=>{if(!v)return;const edge=element('span','edge-stroke'),outside=n.sa==='OUTSIDE';Object.assign(edge.style,{position:'absolute',background:n.stroke,pointerEvents:'none',zIndex:1});if(i===0||i===2)Object.assign(edge.style,{left:'0',width:'100%',height:v+'px',[i===0?'top':'bottom']:(outside?-v:0)+'px'});else Object.assign(edge.style,{top:'0',height:'100%',width:v+'px',[i===1?'right':'left']:(outside?-v:0)+'px'});e.append(edge)})}}
  if(n.im?.src||n.asset){const img=element('img');img.src=n.asset||n.im.src;img.alt='';img.draggable=false;
   if(!n.asset)Object.assign(img.style,{width:'100%',height:'100%',objectFit:n.im.mode==='FIT'?'contain':'cover'});
   e.append(img);
  }
  if(n.n==='Плашка'&&n.stroke&&!n.asset){s.background='transparent';s.boxShadow='none';s.outline='none';const paint=element('span','badge-paint');Object.assign(paint.style,{position:'absolute',inset:'0',borderRadius:'inherit',border:`${n.sw||2}px solid ${n.stroke}`,background:n.bg,backgroundClip:'padding-box',pointerEvents:'none',zIndex:'-1'});e.prepend(paint);}
  if(n.catalogIcon){const icon=n.catalogIcon,disc=element('span','icon-disc');Object.assign(disc.style,{position:'absolute',inset:'0',border:'2px solid white',borderRadius:'50%',background:icon.color,backgroundClip:'padding-box'});const glyph=element('img','icon-glyph');glyph.src=icon.src;glyph.alt='';Object.assign(glyph.style,{position:'absolute',left:icon.x+'px',top:icon.y+'px',width:icon.w+'px',height:icon.h+'px',objectFit:'contain',filter:'brightness(0) invert(1)'});e.append(disc,glyph);}
  ctx.els.set(n.id,e);(n.p?ctx.els.get(n.p):parent)?.append(e);
 }
 contexts?.push(ctx);
 if(contexts&&!preview)for(const n of data.nodes.filter(n=>n.n==='Sidebar'&&n.p)){
  const source=screens['520:12155'],root=source.nodes.find(n=>n.n==='Sidebar');
  const selected=new Set([root.id]);for(const item of source.nodes)if(selected.has(item.p))selected.add(item.id);
  const nodes=source.nodes.filter(n=>selected.has(n.id)).map(n=>({...n}));nodes[0].p=null;nodes[0].x=0;nodes[0].y=0;
  const el=ctx.els.get(n.id);el.replaceChildren();el.style.height='1390px';el.style.overflowY='auto';el.style.scrollbarWidth='none';mount({id:root.id,name:'Sidebar',nodes},el);
 }
 for(const n of data.nodes.filter(n=>n.ref==='catalog'))mountCatalog(ctx.els.get(n.id),contexts);
 return ctx;
}
function mountCatalog(container,contexts){
 container.classList.add('catalog-scroll');container.style.height='1390px';
 const content=element('div');Object.assign(content.style,{position:'relative',height:(sections.at(-1)[1]+screens[sections.at(-1)[0]].nodes[0].h+catalogBottomSpace)+'px',width:'760px'});container.append(content);
 for(const [id,y]of sections){if(id==='drinks'){mountDrinks(content,y);continue;}const data=screens[id];if(!data)continue;const ctx=mount(data,content,contexts),root=ctx.els.get(id);root.style.left='16px';root.style.top=y+'px';}
}
function mountDrinks(parent,y){
 const sec=element('section','catalog-section');sec.style.top=y+'px';sec.append(element('h2','drink-title','Напитки'));
 const grid=element('div','drink-grid');sec.append(grid);parent.append(sec);
 for(const d of drinks){const card=element('button','native-card');const img=element('img');img.src=d.src;img.alt=formatKioskText(d.name);card.append(img,element('h3','',d.name),element('p','','от '+d.price+' ₽'));
  const route=productRoute(d.name);card.disabled=!route;if(route)card.onclick=route;else{card.classList.add('inactive');card.title='Не представлен экран настройки этого товара'}grid.append(card);
 }
}
function descendants(ctx,id){const out=[],queue=[...(ctx.children.get(id)||[])];for(let i=0;i<queue.length;i++){out.push(queue[i]);queue.push(...(ctx.children.get(queue[i].id)||[]))}return out;}
function parentNode(ctx,n){return ctx.map.get(n.p)||n;}
function fitTextControl(ctx,n){
 const box=ctx.els.get(n.id),children=(ctx.children.get(n.id)||[]).filter(child=>ctx.els.get(child.id)?.parentElement===box),labels=children.filter(child=>child.text!==undefined);
 if(labels.length!==1||labels[0].h>36||labels[0].text.includes('\n'))return;
 const label=ctx.els.get(labels[0].id);label.style.whiteSpace='nowrap';label.style.overflowWrap='normal';
 if(ctx.data.name.startsWith('K-060')&&/^(Вкладка|Кнопка|Плашка) \//.test(n.n)){
  Object.assign(label.style,{left:'0',width:'100%',textAlign:'center'});return;
 }
 if(box.classList.contains('mini-toggle')||n.n==='Активировать промокод'||ctx.data.name==='Sidebar'||!(n.r>=24)||n.h>80||n.n==='Кнопка / Новый заказ'||box.classList.contains('live-cta')||box.classList.contains('account-live')||['На подносе','С собой','Бургер','Закуска','Напиток'].includes(labels[0].text))return;
 const ordered=[...children].sort((a,b)=>a.x-b.x);if(!ordered.length||ordered.some(child=>child.h>n.h))return;
 const left=ordered[0].x,right=Math.max(0,n.w-Math.max(...ordered.map(child=>child.x+child.w))),gap=ordered.length>1?Math.max(0,ordered[1].x-ordered[0].x-ordered[0].w):0;
 box.classList.add('content-button');Object.assign(box.style,{display:'flex',alignItems:'center',justifyContent:'center',width:'max-content',padding:`0 ${right}px 0 ${left}px`,gap:gap+'px'});
 for(const child of ordered){const el=ctx.els.get(child.id);Object.assign(el.style,{position:'relative',left:'auto',top:'auto',flex:'none'});if(child.text!==undefined)el.style.width='max-content';box.append(el);}
}
function hit(ctx,n,fn,label,reason){
 if(!n)return;const e=ctx.els.get(n.id);if(!e)return;e.querySelector(':scope > .hit')?.remove();
 fitTextControl(ctx,n);
 const unavailable=!fn&&/^(Нет |Не представлен|Не задан|Стартовый экран|Поведение|Реальная оплата)/i.test(reason||'');
 const b=element('button','hit');b.setAttribute('aria-label',formatKioskText(label||n.n));b.disabled=!fn&&!unavailable;e.classList.toggle('control-disabled',b.disabled);e.setAttribute('aria-disabled',String(b.disabled));
 if(n.n==='Кнопка / Информация о товаре')e.classList.add('info-control');
 if(reason)b.title=formatKioskText(reason);e.classList.toggle('inactive',!!reason&&!unavailable);
 if(unavailable){const property=n.stroke&&n.sw&&n.n!=='Кнопка / Информация о товаре'?(n.sa==='OUTSIDE'?'outlineColor':'boxShadow'):'backgroundColor';e.style[property]=property==='boxShadow'?`inset 0 0 0 ${n.sw}px #f1f1f1`:'#f1f1f1';b.onclick=ev=>{ev.stopPropagation();flashUnavailableControl(e,property,n.sw||4);};}
 else if(fn)b.onclick=ev=>{ev.stopPropagation();if(!b.disabled)fn(ev)};e.append(b);e.dataset.bound='true';
}
function bindText(ctx,text,fn,reason){for(const n of ctx.data.nodes.filter(n=>n.text?.trim()===text))hit(ctx,parentNode(ctx,n),fn,text,reason)}
function setText(ctx,name,value){ctx.data.nodes.filter(n=>n.n===name).forEach(n=>{ctx.els.get(n.id).textContent=formatKioskText(value)})}
function productRoute(name){
 const clean=name.replace(/[\u2028\n]/g,' ').replace(/\s+/g,' ').toLowerCase();
 if(clean==='праймбургер')return ()=>show('570:13159');
 if(clean.includes('эвервесс кола'))return ()=>show('525:18531');
 if(clean.includes('клубничный')&&clean.includes('чай'))return ()=>show('525:14536');
 if(clean==='прайм комбо')return ()=>{comboConfig=null;comboBurgerIndex=null;comboDrinkIndex=null;comboAsk=true;show('539:24569')};
 return null;
}
function refreshLanguage(){
 const scroll=document.querySelector('.catalog-scroll');
 const top=scroll?.scrollTop||0;
 const index=sections.findLastIndex(([,start])=>start<=top);
 const offset=top-sections[index][1];
 syncKioskLanguage();
 show(currentId,{keepDialog:true});
 const next=document.querySelector('.catalog-scroll');
 if(next)next.scrollTop=sections[index][1]+offset;
}
function wireDraftCatalog(ctx){
 const root=ctx.data.nodes[0];
 if(root.n.startsWith('Раздел /')){
  for(const n of ctx.data.nodes.filter(n=>n.w===232&&n.t==='INSTANCE'&&descendants(ctx,n.id).some(c=>c.n==='Название'))){const route=productRoute(n.n);hit(ctx,n,route,n.n,route?null:'Нет экрана настройки этого товара');}
  return;
 }
 if(ctx.data.name==='Sidebar'){
  const labels=ctx.data.nodes.filter(n=>n.text&&Object.hasOwn(categoryY,n.text.trim()));
  const sub=ctx.data.nodes.find(n=>n.n==='Подкатегории / Выбор раздела'),burger=ctx.map.get(sub?.p),menu=ctx.map.get(burger?.p);
  const update=()=>{const scroll=document.querySelector('.catalog-scroll');if(!scroll)return;const y=scroll.scrollTop+40;const computed=Object.entries(categoryY).filter(([name])=>name!=='БУРГЕРЫ').sort((a,b)=>a[1]-b[1]).filter(([,top])=>top<=y).at(-1)?.[0]||'НОВИНКИ';const active=requestedCategory&&categoryY[requestedCategory]>scroll.scrollHeight-scroll.clientHeight&&scroll.scrollTop>=scroll.scrollHeight-scroll.clientHeight-2?requestedCategory:computed;const burgerActive=y>=categoryY['Фирменные']&&y<categoryY['КОМБО'];burgersExpanded=burgerActive;
   if(sub&&burger){ctx.els.get(sub.id).style.display=burgerActive?'block':'none';ctx.els.get(burger.id).style.height=(burger.h-(burgerActive?0:350))+'px';ctx.els.get(burger.id).style.background='transparent';for(const item of ctx.data.nodes)if(item.p===burger.p&&item.y>burger.y)ctx.els.get(item.id).style.top=(item.y-(burgerActive?0:350))+'px';if(menu)ctx.els.get(menu.id).style.height=(menu.h-(burgerActive?0:350))+'px';ctx.els.get(ctx.data.id).style.height=(burgerActive?1542:1192)+'px';}
   for(const n of labels){const label=n.text.trim(),p=ctx.els.get(n.p),b=p.querySelector(':scope > .hit'),main=label===label.toUpperCase();const selected=label==='БУРГЕРЫ'?false:main?label===active:burgerActive&&label===active;p.style.background=selected?'white':'transparent';p.style.borderRadius='16px';if(b)b.setAttribute('aria-pressed',String(selected));if(!main){ctx.els.get(n.id).style.color=selected?'#111':'#777';ctx.els.get(n.id).style.fontWeight=selected?'700':'500';}}
  };
  for(const n of labels){const label=n.text.trim();if(label==='БУРГЕРЫ'){hit(ctx,parentNode(ctx,n),null,label);continue;}hit(ctx,parentNode(ctx,n),()=>{requestedCategory=label;document.querySelector('.catalog-scroll')?.scrollTo({top:categoryY[label],behavior:'smooth'});update()},label)}
  const scroll=document.querySelector('.catalog-scroll');scroll?.addEventListener('scroll',update,{passive:true});for(const event of ['wheel','touchmove'])scroll?.addEventListener(event,()=>{requestedCategory=null;update()},{passive:true});update();
 }
 bindText(ctx,'Программа лояльности',()=>show('545:26180'));
 bindText(ctx,'В корзину',cart.length?()=>show('543:25245'):null,cart.length?null:'Корзина пуста');
 bindText(ctx,'На главную',null,'Стартовый экран не представлен');
 for(const n of ctx.data.nodes.filter(n=>n.text==='Мини-экран'))miniScreen.bind(ctx,n);
 for(const n of ctx.data.nodes.filter(n=>n.text==='RU')){
  const button=ctx.els.get(n.p);
  const flag=button.querySelector('img');
  if(flag){
   const slot=flag.parentElement;
   slot.classList.add('catalog-flag');
   if(kioskLanguage()==='en'){
    flag.src='assets/flag-en-compact.svg';
    flag.removeAttribute('style');
   }else{
    flag.remove();
    slot.classList.add('russian-flag');
   }
  }
  hit(ctx,parentNode(ctx,n),()=>KioskDialogs.language(stage,refreshLanguage),'Выберите язык');
 }
}
let draftQuantity=1,colaSize=null;
function wireProduct(ctx){
 const id=ctx.data.id;
 ctx.data.nodes.filter(n=>n.n==='Кнопка / Назад'||n.n==='Кнопка / Закрыть').forEach(n=>hit(ctx,n,()=>show('525:15907'),'Назад'));
 ctx.data.nodes.filter(n=>n.n==='Кнопка / Информация о товаре').forEach(n=>hit(ctx,n,null,'Информация о товаре','Нет экрана КБЖУ'));
 if(id==='525:18531'||id==='519:10617'){
  const cards=ctx.data.nodes.filter(n=>n.n.startsWith('Размер /'));
  cards.forEach((n,i)=>hit(ctx,n,()=>{colaSize=i;cards.forEach(c=>{const el=ctx.els.get(c.id);el.style.outline=c.id===n.id?'4px solid #fab41e':'';el.style.outlineOffset='0px'});const photo=descendants(ctx,n.id).find(c=>c.im),hero=ctx.data.nodes.find(c=>c.n==='Фото товара');if(photo&&hero){ctx.els.get(hero.id).querySelector('img').src=photo.im.src;const el=ctx.els.get(photo.id);el.getAnimations().forEach(a=>a.cancel());if(effectMode===1)el.animate([{transform:'scale(1)',offset:0,easing:'ease-out'},{transform:'scale(1.1)',offset:150/350,easing:'ease-in-out'},{transform:'scale(1)',offset:1}],{duration:350})}setText(ctx,'Название товара',i?'Эвервесс Кола 0,5л':'Эвервесс Кола 0,4л');updateProduct()},'Выбрать '+(i?'0,5 л':'0,4 л')));
  const updateProduct=()=>{const cost=[149,179][colaSize??0]*draftQuantity;setText(ctx,'Количество',String(draftQuantity));for(const n of ctx.data.nodes.filter(n=>n.n==='Кнопка / Продолжить')){const el=ctx.els.get(n.id);el.style.background=colaSize===null?'#f1f1f1':'#fab41e';el.replaceChildren();const text=element('span','',colaSize===null?'В корзину за':`В корзину за ${fmt(cost)}`);Object.assign(text.style,{display:'grid',placeItems:'center',height:'100%',fontSize:'28px'});el.append(text);hit(ctx,n,colaSize===null?null:()=>{addItem({name:colaSize?'Эвервесс Кола 0,5л':'Эвервесс Кола 0,4л',price:[149,179][colaSize],quantity:draftQuantity,image:ctx.data.nodes.find(n=>n.n==='Фото товара')?.im?.src,kind:'cola',size:colaSize});show('525:15907')},'В корзину')} };
  ctx.data.nodes.filter(n=>n.n==='Кнопка / Увеличить количество'||n.n==='Кнопка / Уменьшить количество').forEach(n=>hit(ctx,n,()=>{draftQuantity=Math.max(1,Math.min(99,draftQuantity+(n.n.includes('Увеличить')?1:-1)));updateProduct()},n.n));
  updateProduct();
 }else if(id==='525:14536'){
  ctx.data.nodes.filter(n=>/^\d+ ₽$/.test(n.text||'')).forEach(n=>ctx.els.get(n.id).textContent=fmt(189*draftQuantity));
  ctx.data.nodes.filter(n=>n.n==='Кнопка / Продолжить').forEach(n=>hit(ctx,n,()=>{addItem({name:'Клубничный чай 0,5л',price:189,quantity:draftQuantity,image:ctx.data.nodes.find(n=>n.n==='Фото товара')?.im?.src,kind:'tea'});show('525:15907')},'В корзину'));
  ctx.data.nodes.filter(n=>n.n==='Кнопка / Увеличить количество'||n.n==='Кнопка / Уменьшить количество').forEach(n=>hit(ctx,n,()=>{draftQuantity=Math.max(1,Math.min(99,draftQuantity+(n.n.includes('Увеличить')?1:-1)));setText(ctx,'Количество',String(draftQuantity));ctx.data.nodes.filter(n=>/^\d+ ₽$/.test(n.text||'')).forEach(n=>ctx.els.get(n.id).textContent=fmt(189*draftQuantity))},n.n));
 }else{
  bindText(ctx,'Добавить',()=>openBurger());bindText(ctx,'Соусы',()=>openBurger(true,'sauce'));bindText(ctx,'Убрать',()=>openBurger(true,'remove'));
  // The working burger editor carries quantities and modifiers; draft states remain available for visual review.
  ctx.data.nodes.filter(n=>n.n==='Кнопка / Продолжить').forEach(n=>hit(ctx,n,()=>openBurger(),'Настроить товар'));
 }
}
function addItem(item){if(editIndex!==null){cart[editIndex]=item;editIndex=null}else cart.push(item);save();}
function openBurger(reset=true,tab){shell.hidden=false;if(reset)productFrame.contentWindow.postMessage({type:'prepare-product',item:editIndex!==null?cart[editIndex]:null,tab},location.origin);}
function openComboBurger(){editingCombo=true;shell.hidden=false;productFrame.contentWindow.postMessage({type:'prepare-product',item:comboConfig?{config:comboConfig}:null,tab:'add'},location.origin)}

function wireCart(ctx){
 const scroll=ctx.data.nodes.find(n=>n.n==='Корзина / Вертикальная прокрутка');if(!scroll)return;
 const container=ctx.els.get(scroll.id);container.replaceChildren();container.classList.add('live-cart-list');
 cart.forEach((item,index)=>{const row=element('article','cart-row');const img=element('img');img.src=item.image||'assets/d65d0e9510a97d3a0ebbeb5d4904f3c99561462f.png';img.alt=formatKioskText(item.name);
  row.append(img,element('h3','',item.name),element('p','description',item.description||''),element('strong','row-price',fmt(item.price*item.quantity)));
  const actions=element('div','row-actions');
  if(item.kind==='burger'){const edit=element('button','','Изменить');edit.onclick=()=>{editIndex=index;openBurger()};actions.append(edit)}
  const counter=element('div','row-counter');for(const delta of [-1,1]){const b=element('button');const icon=element('img');icon.src=delta<0?'assets/icon1.svg':'assets/icon5.svg';b.append(icon);b.setAttribute('aria-label',formatKioskText((delta<0?'Уменьшить ':'Увеличить ')+item.name));b.disabled=delta>0&&item.quantity>=99;b.onclick=()=>{item.quantity+=delta;if(item.quantity===0)cart.splice(index,1);save();show(currentId)};if(delta>0)counter.append(element('span','',String(item.quantity)));counter.append(b)}actions.append(counter);row.append(actions);container.append(row);
 });
 bindText(ctx,'Назад',()=>show('525:15907'));bindText(ctx,'Очистить корзину',cart.length?()=>{cart=[];save();show(currentId)}:null);
 bindText(ctx,'К оплате',cart.length?()=>show('580:19408'):null,'');setText(ctx,'Сумма к оплате',fmt(total()));
 bindText(ctx,'На подносе',()=>{sessionStorage.setItem('kiosk-serving','tray');markServing(ctx,'На подносе')});bindText(ctx,'С собой',()=>{sessionStorage.setItem('kiosk-serving','takeaway');markServing(ctx,'С собой')});
 bindText(ctx,'Ввести промокод',null,'Нет экрана ввода промокода и правил скидки');
 setText(ctx,'Заголовок','Программа лояльности');
 // Upsell cards aren't active until their product screens are supplied.
 ctx.data.nodes.filter(n=>/^Апсейлы/.test(n.n)).forEach(n=>ctx.els.get(n.id).style.pointerEvents='none');
}
function markServing(ctx,label){for(const n of ctx.data.nodes.filter(n=>['На подносе','С собой'].includes(n.text))){const el=ctx.els.get(n.p);el.style.background=n.text===label?'white':'transparent'}}
function formatPhone(){const s=phone.padEnd(10,'0');return `(${s.slice(0,3)}) ${s.slice(3,6)}-${s.slice(6,8)}-${s.slice(8,10)}`}
function wireAuth(ctx){
 bindText(ctx,'Регистрация',()=>show('563:10725'));bindText(ctx,'Вход',()=>show('545:26180'));bindText(ctx,'Отмена',()=>show('525:15907'));
 ctx.data.nodes.filter(n=>n.n==='Кнопка / Закрыть').forEach(n=>hit(ctx,n,()=>show('525:15907'),'Закрыть'));
 for(const n of ctx.data.nodes.filter(n=>n.n.startsWith('Клавиша /'))){hit(ctx,n,()=>{const key=n.n.split(' / ')[1];if(key==='Очистить')phone='';else if(key==='Стереть')phone=phone.slice(0,-1);else if(/^\d$/.test(key)&&phone.length<10)phone+=key;setText(ctx,'Номер телефона',formatPhone());},n.n)}
 bindText(ctx,'Войти',null,'Не задано правило демонстрационной проверки номера');
 // Success and error screens can be inspected through the screen gallery, without real account checks.
 bindText(ctx,'Успешно',()=>show('525:17215'));
}
function wireCombo(ctx){
 ctx.data.nodes.filter(n=>n.n==='Кнопка / Назад'||n.n==='Кнопка / Закрыть').forEach(n=>hit(ctx,n,()=>show('525:15907'),'Назад'));
 const cards=ctx.data.nodes.filter(n=>n.n.startsWith('Размер /'));
 const isDrink=ctx.data.id==='539:24649';
 if(isDrink){cards.forEach((n,i)=>{ctx.els.get(n.id).style.outline=comboDrinkIndex===i?'4px solid #fab41e':'none';hit(ctx,n,()=>{comboDrinkIndex=i;show('539:24649')},'Выбрать напиток '+(descendants(ctx,n.id).find(c=>c.n==='Название')?.text||i))});}
 else{cards.forEach((n,i)=>{ctx.els.get(n.id).style.outline=comboBurgerIndex===i?'4px solid #fab41e':'none';if(i===0&&comboBurgerIndex===0&&ctx.data.id==='525:18670')return;hit(ctx,n,()=>{comboBurgerIndex=i;comboAsk=i===0;show('525:18670')},'Выбрать '+(i?'Мегапраймбургер':'Праймбургер'))});
  if(comboBurgerIndex===0)bindText(ctx,'Изменить',openComboBurger);else bindText(ctx,'Изменить',()=>{comboBurgerIndex=0;comboAsk=true;show('525:18670')});
 }
 bindText(ctx,'Нет',()=>{comboAsk=false;show('525:18670')});bindText(ctx,'Да',openComboBurger);
 if(!comboAsk)for(const n of ctx.data.nodes.filter(n=>n.text==='Изменить состав?')){const box=ctx.map.get(ctx.map.get(n.p)?.p);if(box&&box.w<500)ctx.els.get(box.id).hidden=true;else ctx.els.get(n.p).hidden=true;}
 bindText(ctx,'Бургер',()=>show(comboBurgerIndex===null?'539:24569':'525:18670'));bindText(ctx,'Закуска',null,'Нет экрана выбора закуски комбо и правил доплаты');bindText(ctx,'Напиток',()=>show('539:24649'));bindText(ctx,'Продолжить',null,'Нет шага выбора закуски комбо');bindText(ctx,'В корзину за',null,'Не выбран полный состав комбо: нет шага закуски');
 const drinkExtras=[0,20,0,30,0,0,30];const comboPrice=619+(comboBurgerIndex===1?80:0)+(comboDrinkIndex===null?0:drinkExtras[comboDrinkIndex]);
 for(const n of ctx.data.nodes.filter(n=>n.text==='619 ₽'))ctx.els.get(n.id).textContent=fmt(comboPrice);
}
function wirePayment(ctx){bindText(ctx,'В корзину',()=>show('543:25245'));bindText(ctx,'Войти в аккаунт',()=>show('545:26180'));
 if(!preview)for(const n of ctx.data.nodes.filter(n=>n.text&&/^\d[\d\s ]* ₽$/.test(n.text)))ctx.els.get(n.id).textContent=fmt(total());
 ctx.data.nodes.filter(n=>n.n.startsWith('Способ оплаты /')).forEach(n=>hit(ctx,n,null,n.n,'Нет следующего экрана оплаты. Реальная оплата отключена'));
}
function disableUnbound(ctx){for(const n of ctx.data.nodes.filter(n=>/^(Кнопка \/|Вкладка \/|Клавиша \/)/.test(n.n))){const el=ctx.els.get(n.id);if(!el.dataset.bound)hit(ctx,n,null,n.n,'Поведение или следующий экран не представлены')}}
function show(id,data=screens[id]){
 if(!screens[id])return;const oldScroll=document.querySelector('.catalog-scroll');if(oldScroll)catalogOffset=oldScroll.scrollTop;currentId=id;shell.hidden=true;currentContexts=[];screenHost.replaceChildren();
 document.title=kioskLanguage()==='en'?kioskText('Франклинс Бургер — Киоск'):screens[id].name+' — Киоск';
 if(preview&&(id===terminalWait||id===terminalError||id===freePayment)){previewCheckout(screenHost,id);return;}
 if(isReceipt(id)){renderReceipt(screenHost,id);return;}
 const ctx=mount(data,screenHost);
 if(!preview){const catalogContexts=[...currentContexts];alignCatalogRows(catalogContexts);document.fonts?.ready.then(()=>alignCatalogRows(catalogContexts));}
 document.querySelectorAll('.catalog-scroll').forEach(el=>el.scrollTop=catalogOffset);
 if(!preview){
  currentContexts.forEach(wireCatalog);
  if(screens[id].name.includes('Экран товара')){draftQuantity=1;colaSize=id==='519:10617'?0:null;wireProduct(ctx)}
  if(screens[id].name.includes('Корзина'))wireCart(ctx);
  if(screens[id].name.includes('Вход')||screens[id].name.includes('Регистрация'))wireAuth(ctx);
  if(screens[id].name.includes('K-030'))wireCombo(ctx);
  if(screens[id].name.includes('K-070'))wirePayment(ctx);
  if(screens[id].name.includes('K-071'))wireTerminal(ctx);
  if(id==='570:13159'){bindText(ctx,'Только бургер',()=>openBurger());bindText(ctx,'Собрать комбо',()=>{comboConfig=null;comboBurgerIndex=0;comboDrinkIndex=null;comboAsk=true;show('525:18670')})}
  currentContexts.forEach(context=>{context.data.nodes.filter(n=>n.n==='Кнопка / Информация о товаре').forEach(n=>{if(!context.els.get(n.id).dataset.bound)hit(context,n,null,'Информация о товаре','Нет экрана КБЖУ')});disableUnbound(context)});
 }
}
const startPreviews=[
 {id:'809:82611',name:'K-000 / Способ получения / На подносе',mode:'tray'},
 {id:'809:82721',name:'K-000 / Способ получения / В пакете',mode:'takeaway'},
 {id:'809:81262',name:'K-000 / Таймер'}
];
function gallery(){document.getElementById('viewport').hidden=true;document.body.style.overflow='auto';const list=element('main');list.id='screen-gallery';list.append(element('h1','','Экраны Screens (Drafts)'));for(const d of [...startPreviews,...Object.values(screens).filter(d=>d.name.includes('K-'))]){const a=element('a','',d.name);a.href='./?preview=1#screen='+encodeURIComponent(d.id);list.append(a)}document.body.append(list)}
function route(){
 if(!screens)return;
 if(location.hash==='#screens'){gallery();return;}
 const galleryList=document.getElementById('screen-gallery');
 if(galleryList){
  galleryList.remove();
  document.getElementById('viewport').hidden=false;
  document.body.style.overflow='';
 }
 const params=new URLSearchParams(location.hash.slice(1));
 if(preview){
  const id=params.get('screen')==='828:34492'?orderSuccess:params.get('screen');
  const start=startPreviews.find(item=>item.id===id);
  if(start){
   show('525:15907');
   document.title=start.name;
   if(start.mode)KioskDialogs.serving(screenHost,{mode:start.mode});
   else KioskDialogs.idleWarning(screenHost);
  }else show(Object.hasOwn(screens,id)?id:'525:15907');
  return;
 }
 // Old kiosk bookmarks may still contain a screen ID. Keep the Pages base path.
 if(params.has('screen'))history.replaceState(history.state,'',location.pathname+location.search);
 show(catalogHome());
}
addEventListener('hashchange',route);
