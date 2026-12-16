'use strict';
let cartConfirmation=null;
function dismissCartConfirmation(restoreFocus=false){
 if(!cartConfirmation)return;
 const old=cartConfirmation;cartConfirmation=null;old.controller.abort();old.popup.remove();
 if(restoreFocus&&old.anchor.isConnected&&!old.anchor.disabled)old.anchor.focus({preventScroll:true});
}
function confirmCartAction(anchor,title,action,gap=12){
 dismissCartConfirmation();
 if(!anchor?.isConnected)return;
 const popup=element('div','cart-confirmation'),answers=element('div','cart-confirmation-actions'),controller=new AbortController();
 popup.setAttribute('role','dialog');popup.setAttribute('aria-label',formatKioskText(title));popup.setAttribute('aria-modal','false');
 popup.append(element('strong','',title),answers);
 const no=element('button','','Нет'),yes=element('button','confirm-yes','Да');answers.append(no,yes);
 cartConfirmation={popup,anchor,controller};
 no.onclick=()=>dismissCartConfirmation(true);yes.onclick=()=>{dismissCartConfirmation();action();};
 popup.onclick=e=>e.stopPropagation();
 stage.append(popup);
 const frame=stage.getBoundingClientRect(),target=anchor.getBoundingClientRect(),scale=frame.width/1080;
 popup.style.left=Math.max(16,Math.min(784,(target.left+target.width/2-frame.left)/scale-140))+'px';
 popup.style.top=((target.bottom-frame.top)/scale+gap)+'px';
 document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target)&&!anchor.contains(e.target))dismissCartConfirmation();},{capture:true,signal:controller.signal});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dismissCartConfirmation(true);}},{signal:controller.signal});
 document.addEventListener('scroll',()=>dismissCartConfirmation(),{capture:true,signal:controller.signal});
 addEventListener('resize',()=>dismissCartConfirmation(),{signal:controller.signal});
 no.focus({preventScroll:true});
}
function requestClearCart(anchor){confirmCartAction(anchor,'Очистить корзину?',()=>{cart=[];clearCartExtras();editIndex=null;save();show(currentId);},7);}
function canCustomizeProduct(product){return !!(product&&(product.combo?.length||product.variants?.length>1||product.modifiers?.length));}
const CART_EXTRAS_KEY='kiosk-draft-extras';
let cartExtras={napkin:0,gloves:0,bag:0};
try{const saved=JSON.parse(localStorage.getItem(CART_EXTRAS_KEY)||'{}');for(const key of Object.keys(cartExtras)){const value=Number(saved[key]);if(Number.isFinite(value))cartExtras[key]=Math.max(0,Math.min(99,Math.trunc(value)));}}catch{}
function isTakeaway(){return sessionStorage.getItem('kiosk-serving')==='takeaway';}
function cartExtraOptions(){const napkin=products.find(p=>p.id==='P090'),gloves=products.find(p=>p.id==='P091');return [{id:'napkin',name:'Влажная салфетка',price:napkin?.price??15,image:napkin?.image},{id:'gloves',name:'Перчатки',price:gloves?.price??19,image:gloves?.image},...(isTakeaway()?[{id:'bag',name:'Пакет с ручками',price:25,image:'assets/44300647f3b8cb14867cbbccaf61b656122eabb7.png'}]:[])];}
function cartExtrasTotal(){return cartExtraOptions().reduce((sum,p)=>sum+p.price*cartExtras[p.id],0);}
function cartQuantity(){return cart.reduce((sum,p)=>sum+p.quantity,0)+cartExtraOptions().reduce((sum,p)=>sum+cartExtras[p.id],0);}
function hasCartItems(){return cartQuantity()>0;}
function saveCartExtras(){try{localStorage.setItem(CART_EXTRAS_KEY,JSON.stringify(cartExtras));}catch{}}
function clearCartExtras(){for(const key of Object.keys(cartExtras))cartExtras[key]=0;saveCartExtras();}
function setCartExtra(id,quantity){if(!Object.hasOwn(cartExtras,id)||id==='bag'&&!isTakeaway())return false;const next=Math.max(0,Math.min(99,Math.trunc(quantity)));if(!Number.isFinite(next)||next===cartExtras[id])return false;cartExtras[id]=next;saveCartExtras();return true;}
function setOrderServing(mode){sessionStorage.setItem('kiosk-serving',mode);if(mode!=='takeaway'){cartExtras.bag=0;saveCartExtras();}}
function layoutCartContent(ctx){
 const find=name=>ctx.data.nodes.find(n=>n.n===name),working=find('Корзина / Рабочая область'),heading=find('Заголовок / Ваш заказ'),list=find('Корзина / Вертикальная прокрутка'),suggestion=find('Заголовок / Может пригодиться'),upsell=find('Апсейлы / Горизонтальная прокрутка');
 if(!working||!heading||!list||!suggestion||!upsell)return;
 const surface=ctx.els.get(working.id),title=ctx.els.get(heading.id),items=ctx.els.get(list.id),subtitle=ctx.els.get(suggestion.id),extras=ctx.els.get(upsell.id);
 surface.classList.add('cart-working');surface.style.padding='0 32px 32px';surface.replaceChildren(title,items,subtitle,extras);
 Object.assign(title.style,{position:'sticky',top:'0',left:'0',width:'100%',height:'107px',zIndex:'30',background:'#f1f1f1'});title.classList.add('cart-sticky-heading');
 Object.assign(items.style,{position:'relative',left:'0',top:'0',width:'100%',height:'auto',overflow:'visible'});
 Object.assign(subtitle.style,{position:'relative',left:'0',top:'0',width:'100%'});
 Object.assign(extras.style,{position:'relative',left:'0',top:'0',width:'100%',height:'auto',pointerEvents:'auto'});
}
function refreshCartTotals(ctx){
 updateCartExtrasVisibility(ctx);
 const empty=document.querySelector('.live-cart-list .cart-empty');if(empty){empty.hidden=false;empty.textContent=formatKioskText(hasCartItems()?'В корзине пока нет блюд':'Корзина пуста');}
 for(const n of ctx.data.nodes.filter(n=>n.n==='Заголовок')){if(n.text?.startsWith('Списать'))ctx.els.get(n.id).textContent=formatKioskText(`Списать ${formatKioskNumber(Math.min(1392,Math.floor(total()*.15)))} баллов`);else if(n.text?.startsWith('Заберите'))ctx.els.get(n.id).textContent=formatKioskText(`Заберите ${formatKioskNumber(Math.floor(total()*.05))} баллов`);}
 const sums=ctx.data.nodes.filter(n=>n.n==='Сумма к оплате'),main=sums.find(n=>n.font?.style==='Black')||sums[0];
 if(main){const parent=ctx.map.get(main.p),button=ctx.els.get(parent.id);renderKioskCta(button,'К оплате',fmt(amountDue()),appliedPoints()?fmt(total()):null);button.classList.add('live-cta');button.style.background=hasCartItems()?'#fab41e':'#f1f1f1';button.style.color=hasCartItems()?'#111':'#cbcbcb';hit(ctx,parent,hasCartItems()?()=>show(sessionStorage.getItem('kiosk-authorized')==='yes'?'580:17988':'580:19408'):null,'К оплате');}
 bindText(ctx,'Очистить корзину',hasCartItems()?e=>requestClearCart(e.currentTarget):null);
}
function renderCartExtras(ctx){
 updateCartExtrasVisibility(ctx);
 const source=ctx.data.nodes.find(n=>n.n==='Апсейлы / Горизонтальная прокрутка');if(!source)return;const box=ctx.els.get(source.id);box.replaceChildren();box.classList.add('cart-upsells');
 for(const option of cartExtraOptions()){
  const card=element('article','cart-upsell cart-suggestion-card'),image=element('img');card.dataset.extra=option.id;card.setAttribute('aria-label',formatKioskText(option.name));card.tabIndex=0;image.src=option.image;image.alt=formatKioskText(option.name);image.draggable=false;
  const price=element('small'),action=element('div','cart-extra-action'),add=element('button','cart-extra-add','Добавить'),counter=element('div','row-counter cart-extra-counter');add.setAttribute('aria-label',formatKioskText('Добавить '+option.name));
  card.append(image,element('strong','',option.name),price,action);action.append(add,counter);
  for(const delta of [-1,1]){if(delta>0)counter.append(element('span','extra-count'));const button=element('button',delta<0?'extra-minus':'extra-plus'),icon=element('img');icon.src=delta<0?'assets/icon1.svg':'assets/icon5.svg';button.append(icon);button.setAttribute('aria-label',formatKioskText((delta<0?'Уменьшить ':'Увеличить ')+option.name));counter.append(button);}
  function paint(){const count=cartExtras[option.id],selected=count>0;card.classList.toggle('clickable',!selected);card.tabIndex=selected?-1:0;action.classList.toggle('has-count',selected);price.textContent=fmt(option.price*(count||1));counter.querySelector('span').textContent=count;const plus=counter.querySelector('.extra-plus');plus.disabled=count>=99;plus.querySelector('img').src=count>=99?'assets/icon-plus-disabled.svg':'assets/icon5.svg';add.tabIndex=selected?-1:0;counter.setAttribute('aria-hidden',String(!selected));add.setAttribute('aria-hidden',String(selected));counter.querySelectorAll('button').forEach(button=>button.tabIndex=selected?0:-1);}
  function change(delta){if(!setCartExtra(option.id,cartExtras[option.id]+delta))return;paint();refreshCartTotals(ctx);if(effectMode===1)for(const target of [image,counter.querySelector('span')]){target.getAnimations().forEach(a=>a.cancel());target.animate([{transform:'scale(1)',offset:0,easing:'ease-out'},{transform:`scale(${delta>0?1.1:.9})`,offset:150/350,easing:'ease-in-out'},{transform:'scale(1)',offset:1}],{duration:350});}}
  card.onclick=e=>{const button=e.target.closest('button');if(button?.classList.contains('extra-minus'))change(-1);else if(button?.classList.contains('extra-plus')||!cartExtras[option.id])change(1);};
  card.onkeydown=e=>{if(e.target===card&&['Enter',' '].includes(e.key)&&!cartExtras[option.id]){e.preventDefault();change(1);}};paint();box.append(card);
 }
}
function updateCartExtrasVisibility(ctx){
 const empty=!hasCartItems();
 for(const n of ctx.data.nodes.filter(n=>n.n==='Апсейлы / Горизонтальная прокрутка'||n.n==='Заголовок / Может пригодиться')){const node=ctx.els.get(n.id);node.hidden=empty;if(n.n==='Заголовок / Может пригодиться')node.classList.add('cart-upsell-heading');}
}
