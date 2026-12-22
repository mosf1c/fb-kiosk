'use strict';
const $=s=>document.querySelector(s), money=n=>formatKioskNumber(n)+' ₽';
let product,sizes=[],modifiers=[],context='cart',autoTimer,availableTabs=[];
let state={size:null,quantity:1,counts:{},excluded:{},tab:'size'};
const animations=new WeakMap();
function pulse(el,direction=1){if(!el)return;animations.get(el)?.cancel();const a=el.animate([{transform:'scale(1)',offset:0,easing:'ease-out'},{transform:`scale(${direction>0?1.1:.9})`,offset:150/350,easing:'ease-in-out'},{transform:'scale(1)',offset:1}],{duration:350});animations.set(el,a);}
let sauceLimitTimer,sauceExitTimer;function clearSauceLimit(){clearTimeout(sauceLimitTimer);clearTimeout(sauceExitTimer);$('#panel-sauce').classList.remove('sauce-limit','sauce-limit-exit');}function showSauceLimit(){clearSauceLimit();const panel=$('#panel-sauce');panel.classList.add('sauce-limit');sauceLimitTimer=setTimeout(()=>{panel.classList.add('sauce-limit-exit');sauceExitTimer=setTimeout(clearSauceLimit,180);},2000);}
function alignModifierRows(){
 for(const panel of document.querySelectorAll('.panel:not([hidden])')){
  const cards=[...panel.querySelectorAll(':scope > .card')],rows=new Map();
  for(const card of cards)card.querySelector('.name').style.height='auto';
  for(const card of cards){const top=card.offsetTop;if(!rows.has(top))rows.set(top,[]);rows.get(top).push(card.querySelector('.name'));}
  for(const names of rows.values()){const height=Math.min(50,Math.max(25,...names.map(name=>name.offsetHeight)));for(const name of names)name.style.height=height+'px';}
 }
}
function updateTabs(){
 for(const button of document.querySelectorAll('[data-tab]')){
  const selected=button.dataset.tab===state.tab;
  button.disabled=selected||state.size===null;
  button.setAttribute('aria-selected',String(selected));
 }
}
function switchTab(tab){clearSauceLimit();if(state.size===null||!availableTabs.includes(tab))tab=availableTabs[0];ProductPhysics.clear();state.tab=tab;updateTabs();document.querySelectorAll('.panel').forEach(p=>{p.getAnimations().forEach(a=>a.cancel());p.hidden=p.id!==`panel-${tab}`;if(!p.hidden)p.animate([{opacity:0},{opacity:1}],{duration:160})});alignModifierRows();$('.panels').scrollTop=0;}
const extras=()=>modifiers.reduce((sum,m)=>sum+(state.counts[m.id]||0)*m.price,0);
function updateTotal(){
 $('#quantity').textContent=state.quantity;$('#product-minus').disabled=state.quantity===1||context==='combo';$('#product-plus').disabled=state.quantity>=99||context==='combo';$('#cart').disabled=state.size===null;
 renderKioskCta($('#cart'),context==='combo'||state.size===null?'Добавить':'Добавить за',state.size===null?null:context==='combo'?(extras()?'+'+money(extras()):null):money((sizes[state.size].price+extras())*state.quantity));
}
function selectSize(index,animate=true){const changed=state.size!==index;state.size=index;updateTabs();document.querySelectorAll('.sizes .card').forEach((el,i)=>{el.classList.toggle('selected',i===index);el.querySelector('.size-choice').textContent=formatKioskText(i===index?'Выбрано':'Выбрать');el.setAttribute('aria-pressed',String(i===index))});$('#title').textContent=formatKioskText(sizes[index].name);loadPhoto($('#hero'),sizes[index].image);$('#hero').alt=formatKioskText(sizes[index].name);if(animate)pulse($(`#size-${index} .photo`));updateTotal();clearTimeout(autoTimer);const next=availableTabs.find(t=>t!=='size');if(changed&&animate&&next)autoTimer=setTimeout(()=>switchTab(next),400);}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=formatKioskText(text);return n;}
function loadPhoto(im,src){
 const frame=im.parentElement;frame.classList.remove('image-unavailable');frame.classList.add('image-pending');im.style.opacity='0';
 im.onload=()=>{if(im.getAttribute('src')!==src)return;frame.classList.remove('image-pending');im.style.opacity='';};
 im.onerror=()=>{if(im.getAttribute('src')===src)frame.classList.add('image-unavailable');};
 im.src=src;if(im.complete&&im.naturalWidth)im.onload();
}
function photo(src,name){const frame=el('div','photo-frame'),im=el('img','photo');im.alt=formatKioskText(name);im.draggable=false;frame.append(im);loadPhoto(im,src);return frame;}
function changeModifier(m,delta){
 const old=state.counts[m.id]||0,limit=m.max||5,card=document.getElementById('mod-'+m.index);if(m.group==='sauce'&&delta>0){if(old>=1)return;if(modifiers.filter(m=>m.group==='sauce'&&state.counts[m.id]).length>=2){showSauceLimit();return;}}
 if(old===limit&&delta>0){if(limit===5)ProductPhysics.attempt(card.querySelector('.photo'));return;}
 if(m.group==='sauce'&&delta>0&&modifiers.filter(m=>m.group==='sauce'&&state.counts[m.id]).length>=2)return;
 const next=Math.max(0,Math.min(limit,old+delta));if(old===next)return;state.counts[m.id]=next;if(delta<0)ProductPhysics.clear(card.querySelector('.photo'));paintModifier(m);if(m.group==='sauce')modifiers.filter(m=>m.group==='sauce').forEach(paintModifier);pulse(card.querySelector('.photo'),delta);pulse(card.querySelector('.count'),delta);updateTotal();
}
function paintModifier(m){const card=document.getElementById('mod-'+m.index),n=state.counts[m.id]||0;const blocked=false;card.querySelector('.price').textContent=money(m.price*Math.max(1,n));card.querySelector('.add-button').disabled=blocked;card.classList.toggle('blocked',blocked);card.classList.toggle('clickable',!n&&!blocked);card.classList.toggle('selected',!!n&&m.group!=='sauce');card.classList.toggle('has-sauce',!!n&&m.group==='sauce');card.tabIndex=n?-1:0;card.querySelector('.action').classList.toggle('has-count',n>0);card.querySelector('.count').textContent=n;card.querySelector('.plus').classList.toggle('at-limit',n===m.max);card.querySelector('.plus').disabled=m.group==='sauce'&&n>=1;card.querySelector('.add-button').tabIndex=n?-1:0;card.querySelectorAll('.counter button').forEach(b=>b.tabIndex=n?0:-1);}
function toggleIngredient(m){state.excluded[m.id]=!state.excluded[m.id];const card=document.getElementById('mod-'+m.index),excluded=state.excluded[m.id];card.classList.toggle('excluded',excluded);const b=card.querySelector('button');b.textContent=formatKioskText(excluded?'Вернуть':'Удалить');card.querySelector('.price').textContent=formatKioskText(excluded?'0 ₽':'Входит');b.classList.toggle('included',!excluded);b.setAttribute('aria-pressed',String(excluded));pulse(card.querySelector('.photo'),excluded?-1:1);updateTotal();}
function renderModifier(m){
 const remove=m.group==='remove',card=el('article','card clickable');card.id='mod-'+m.index;card.tabIndex=0;card.setAttribute('aria-label',formatKioskText(m.name));card.append(photo(m.image,m.name),el('div','name',m.name),el('div','price',remove?'Входит':money(m.price)));const action=el('div','action');card.append(action);
 if(remove){const b=el('button','remove-button included','Удалить');action.append(b);card.onclick=()=>toggleIngredient(m);}
 else {const add=el('button','add-button','Добавить'),counter=el('div','counter');add.setAttribute('aria-label',formatKioskText('Добавить: '+m.name));action.append(add,counter);for(const d of [-1,1]){if(d===1)counter.append(el('span','count','0'));const b=el('button',d===1?'plus':'minus');b.setAttribute('aria-label',formatKioskText((d===1?'Увеличить: ':'Уменьшить: ')+m.name));const im=el('img');im.src=d===1?'assets/mod-plus.svg':'assets/icon1.svg';b.append(im);counter.append(b);}
 card.onclick=e=>{const b=e.target.closest('button');if(b?.classList.contains('minus'))changeModifier(m,-1);else if(b?.classList.contains('plus')||!(state.counts[m.id]||0))changeModifier(m,1);};}
 card.onkeydown=e=>{if(e.target===card&&['Enter',' '].includes(e.key)){e.preventDefault();if(remove)toggleIngredient(m);else if(!state.counts[m.id])changeModifier(m,1);}};$('#panel-'+m.group).append(card);if(!remove)paintModifier(m);else if(state.excluded[m.id]){state.excluded[m.id]=false;toggleIngredient(m);}
}
function prepare(p,config,kind='cart',tab){
 KioskDialogs.close();syncKioskLanguage();
 clearTimeout(autoTimer);clearSauceLimit();ProductPhysics.clear();product=p;context=kind;sizes=p.variants;modifiers=p.modifiers.map((m,i)=>({...m,index:i}));state={size:config?.size??(sizes.length===1?0:null),quantity:kind==='combo'?1:config?.quantity||1,counts:{...config?.counts},excluded:{...config?.excluded},tab:'size'};
 if(Array.isArray(config?.counts))state.counts={};if(Array.isArray(config?.excluded))state.excluded={};
 if(!config)modifiers.filter(m=>m.group==='sauce'&&m.default).slice(0,2).forEach(m=>state.counts[m.id]=1);
 availableTabs=['size','add','sauce','remove'].filter(t=>t==='size'?sizes.length>1:modifiers.some(m=>m.group===t));
 document.querySelectorAll('[data-tab]').forEach(b=>b.hidden=!availableTabs.includes(b.dataset.tab));$('nav').hidden=!availableTabs.length;$('#kiosk').classList.remove('draft-mode');
 document.querySelectorAll('.panel').forEach(p=>p.replaceChildren());$('.product-description')?.remove();
 sizes.forEach((s,i)=>{const card=el('button','card');card.id='size-'+i;card.append(photo(s.image,s.name),el('span','name',s.name.replace(/(\d) (л|шт\.)$/,'$1\u00a0$2')),el('span','price',money(s.price)),el('span','size-choice','Выбрать'));card.onclick=()=>selectSize(i);$('#panel-size').append(card);});
 modifiers.forEach(renderModifier);if(modifiers.some(m=>m.group==='sauce')){const note=el('div','sauce-limit-note','Добавлено 2/2');note.setAttribute('role','status');$('#panel-sauce').append(note);}$('#title').textContent=formatKioskText(p.name);loadPhoto($('#hero'),p.image);$('#hero').alt=formatKioskText(p.name);
 if(state.size!==null&&sizes[state.size])selectSize(state.size,false);else state.size=null;
 if(availableTabs.length)switchTab(tab||config?.tab||availableTabs[0]);else{document.querySelectorAll('.panel').forEach(p=>p.hidden=true);$('.panels').append(el('p','product-description',p.description));}
 $('#tab-size').textContent=formatKioskText(p.id==='P070'?'Вкус':'Размер');$('#tab-add').textContent=formatKioskText('Добавить');document.title=formatKioskText(p.name);updateTotal();
}
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{clearTimeout(autoTimer);switchTab(b.dataset.tab)});
for(const d of [-1,1])$(d===1?'#product-plus':'#product-minus').onclick=()=>{const n=Math.max(1,Math.min(99,state.quantity+d));if(n===state.quantity)return;state.quantity=n;updateTotal();pulse($('#hero'),d);pulse($('#quantity'),d);};
$('#cart').onclick=()=>{if(state.size===null)return;clearTimeout(autoTimer);ProductPhysics.clear();const v=sizes[state.size],config=structuredClone(state),modifierGroups=KioskComposition.productGroups(product,config,v),description=KioskComposition.plainText(modifierGroups);const item={productId:product.id,variantId:v.id,name:v.name,modifierGroups,price:v.price+extras(),basePrice:v.price,extraPrice:extras(),quantity:state.quantity,image:v.image,description,kind:'product',config};if(parent!==window)parent.postMessage({type:'add-product',item},location.origin);};
function closeProduct(){clearTimeout(autoTimer);ProductPhysics.clear();if(parent!==window)parent.postMessage({type:'close-product'},location.origin);}
$('#back').onclick=closeProduct;$('.close').onclick=closeProduct;$('.info').onclick=()=>{
 if(!product)return;
 clearTimeout(autoTimer);
 ProductPhysics.clear();
 KioskDialogs.facts($('#kiosk'),sizes,state.size);
};
function fit(){const scale=Math.min(innerWidth/1080,innerHeight/1920);$('#kiosk').style.transform=`scale(${scale})`;$('#kiosk').style.left=(innerWidth-1080*scale)/2+'px';$('#kiosk').style.top=(innerHeight-1920*scale)/2+'px';}addEventListener('resize',fit);fit();
document.fonts?.ready.then(alignModifierRows);
// Relay interaction inside the iframe to the parent kiosk's inactivity timer.
let lastKioskActivity=-Infinity;
for(const name of ['pointerdown','pointermove','wheel','keydown','input','scroll'])document.addEventListener(name,()=>{
 const now=Date.now();if(parent!==window&&now-lastKioskActivity>=200){lastKioskActivity=now;parent.postMessage({type:'kiosk-activity'},location.origin);}
},{capture:true,passive:true});
let models,prepareRequest=0;const loaded=fetch('draft-data/products.json').then(r=>{if(!r.ok)throw Error('Menu unavailable');return r.json();}).then(p=>{models=p;if(parent===window)prepare(p.find(p=>p.id==='P007'));});
loaded.catch(()=>{});
addEventListener('message',async e=>{
 if(e.origin!==location.origin||e.source!==parent)return;
 if(e.data?.type==='cancel-product'){prepareRequest++;KioskDialogs.close();clearTimeout(autoTimer);ProductPhysics.clear();}
 if(e.data?.type==='prepare-product'){
  const request=++prepareRequest;
  try{await loaded;if(request!==prepareRequest)return;const p=e.data.product||models.find(p=>p.id===(e.data.item?.productId||'P007'));prepare(p,e.data.item?.config,e.data.context,e.data.tab);parent.postMessage({type:'product-ready',requestId:e.data.requestId},location.origin);}
  catch{if(request===prepareRequest)parent.postMessage({type:'product-error',requestId:e.data.requestId},location.origin);}
 }
});
