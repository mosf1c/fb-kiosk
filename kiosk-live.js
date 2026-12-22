// Live behavior uses immutable product snapshots from the supplied workbooks.
const catalogBottomSpace=320;
phone=sessionStorage.getItem('kiosk-phone')||'';
let cartOffset=0;
let productRequest=0;
let products=[],comboState=null,productReturn='525:15907',authReturn='525:15907',authTimer;
let modalFrames=[];
const terminalWait='785:29230',terminalError='785:29423',orderSuccess='785:29911',cashOrder='828:34576';
const freePayment='834:27845';
const isReceipt=id=>id===orderSuccess||id===cashOrder;
function canFinish(from,to){
 if(to===cashOrder)return from==='580:19408'||from==='580:17988';
 return from===terminalError||(from===freePayment&&amountDue()===0);
}
const receiptDuration=15000,receiptDelay=500;
let receiptTimer, ticketNumber;

function previewCheckout(host,id){
 const background=element('div','modal-preserved-screen');
 background.inert=true;
 mount(screens['543:24808'],background,null);
 host.append(background);
 const ctx=mount(screens[id],host,null);
 ctx.els.get(id+'-bg').style.backdropFilter='blur(15px)';
}

function wireTerminal(ctx){
 const waiting=ctx.data.id===terminalWait;
 const panel=ctx.data.nodes.find(n=>n.n==='Окно / Оплата картой');
 hit(ctx,panel,()=>{
  if(currentId!==ctx.data.id)return;
  if(waiting)show(terminalError);
  else completeOrder();
 },waiting?'Показать ошибку оплаты':'Завершить демонстрацию оплаты');
 if(!waiting)bindText(ctx,'Назад',()=>show(paymentScreen()));
}

function completeOrder(result=orderSuccess){
 // Only finish an active checkout once, never a preview or a stale tap.
 if(preview||!canFinish(currentId,result)||!hasCartItems())return;
 // Draw without repeating the previous ticket.
 const next=1000+Math.floor(Math.random()*(ticketNumber===undefined?9000:8999));
 ticketNumber=ticketNumber!==undefined&&next>=ticketNumber?next+1:next;
 resetOrder();
 show(result);
 cartOffset=catalogOffset=0;
}

function resetOrder(){
 resetGames();
 cart=[];clearCartExtras();save();
 clearTimeout(authTimer);clearTimeout(receiptTimer);
 for(const key of ['kiosk-promo','kiosk-phone','kiosk-authorized','kiosk-use-points','kiosk-serving'])sessionStorage.removeItem(key);
 phone='';editIndex=null;editingCombo=false;comboState=comboConfig=null;
 comboAsk=true;comboBurgerIndex=comboDrinkIndex=null;
 draftQuantity=1;colaSize=null;authReturn=productReturn='525:15907';
 productRequest++;productFrame.onload=null;
 productFrame.contentWindow.postMessage({type:'cancel-product'},location.origin);
 miniScreen.reset();
}

function openServing(){
 const scroll=document.querySelector('.catalog-scroll');
 if(scroll)scroll.scrollTop=0;
 cartOffset=catalogOffset=0;
 show(catalogHome());
 const present=()=>KioskDialogs.serving(screenHost,{
  choose:mode=>{
   setOrderServing(mode);
   show('545:26180');
  },
  changeLanguage:()=>KioskDialogs.language(stage,()=>{
   refreshLanguage();
   present();
  })
 });
 present();
}

function abandonOrder(expired){
 KioskDialogs.close();
 resetOrder();
 if(expired){
  sessionStorage.removeItem('kiosk-lang');
  syncKioskLanguage();
  show(catalogHome());
  cartOffset=catalogOffset=0;
 }else openServing();
}

function renderReceipt(host,id,{loop=false}={}){
 const interactive=!preview&&!loop;
 const page=element('div','burger-receipt');
 const img=src=>{const image=element('img');image.src=src;image.alt='';return image;};
 const ticket=element('div','burger-ticket');
 const number=element('div','burger-number');
 number.textContent=interactive?String(ticketNumber):'9522';
 const top=img('assets/ticket-top.svg'),bottom=img('assets/ticket-bottom.svg');
 ticket.append(top,number,bottom);
 const text=element('div','burger-message');
 text.append(element('strong','',id===cashOrder?'Подойдите на кассу для оплаты!':'Оплата прошла успешно!'),element('span','','Сфотографируйте или запомните номер заказа'));
 const timer=element('div','receipt-timer');
 timer.append(element('span','receipt-marker'));
 timer.style.setProperty('--duration',receiptDuration+'ms');
 const content=element('div','burger-content');
 content.append(ticket,text);
 const newOrder=element('button','burger-new-order','Новый заказ');
 page.append(img('assets/ticket-logo.svg'),content,timer,newOrder);
 host.append(page);
 if(preview){
  timer.classList.add('receipt-preview');
  timer.style.setProperty('--sample',-(receiptDelay+(receiptDuration-receiptDelay)*220/824)+'ms');
  newOrder.inert=true;
  return;
 }
 if(interactive){
  newOrder.onclick=()=>show(catalogHome());
  receiptTimer=setTimeout(()=>{
   if(currentId===id)screensaver.show();
  },receiptDuration);
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 // Keep the entrance and its resting pose on the same cycle as the progress bar.
 function enter(part,offset,duration,from,overshoot){
  const start=receiptDelay+offset;
  const rest={transform:'none',opacity:1};
  part.animate([
   {offset:0,transform:from,opacity:0},
   {offset:start/receiptDuration,transform:from,opacity:0,easing:'cubic-bezier(.22,.65,.3,1)'},
   {offset:(start+duration*.7)/receiptDuration,transform:overshoot,opacity:1,easing:'ease-in-out'},
   {offset:(start+duration)/receiptDuration,...rest},
   {offset:1,...rest}
  ],{duration:receiptDuration,iterations:loop?Infinity:1});
 }
 enter(bottom,0,620,'translateY(72px)','translateY(-2px)');
 enter(number,180,680,'scale(.9)','scale(1.025)');
 enter(top,360,700,'translateY(-86px)','translateY(3px)');
}
function modalFamily(id){const data=screens[id];if(!data?.nodes.some(n=>n.p===id&&n.n.startsWith('Окно /')))return null;return /Вход|Регистрация/.test(data.name)?'auth':/^K-07[01]/.test(data.name)?'payment':data.name;}
function modalScreenData(id){
 const data=screens[id],selected=new Set([id]);
 for(const n of data.nodes)if(n.p===id&&(n.n==='Подложка / Затемнение'||n.n.startsWith('Окно /')))selected.add(n.id);
 for(const n of data.nodes)if(n.p!==id&&selected.has(n.p))selected.add(n.id);
 return {...data,nodes:data.nodes.filter(n=>selected.has(n.id)).map(n=>n.id===id?{...n,bg:undefined}:n)};
}
function prepareModalFrame(id){
 const family=modalFamily(id);
 if(!family){modalFrames=[];return null;}
 const existing=modalFrames.findIndex(frame=>frame.family===family);
 if(existing>=0){modalFrames=modalFrames.slice(0,existing+1);return modalFrames[existing];}
 const background=element('div','modal-preserved-screen');background.inert=true;
 background.append(...screenHost.childNodes);
 const frame={family,background,originId:currentId};modalFrames.push(frame);return frame;
}
const normalized=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/киндер/g,'kinder').replace(/пикадор/g,'pikador').replace(/эвервесс|evervess/g,'евер весс').replace(/[^a-zа-я0-9]/g,'');
const catalogHome=()=>sessionStorage.getItem('kiosk-authorized')==='yes'?'525:17215':hasCartItems()?'525:14596':'525:15907';
function findProduct(name){const key=normalized(name);return products.find(p=>normalized(p.name)===key)||products.find(p=>normalized(p.name.replace(/\s+(?:0,\d+\s*л|8\s*шт\.)$/i,''))===key)||products.find(p=>p.id==='P064'&&key===normalized('Клубничный чай 0,5л'));}
function productRoute(name){const p=findProduct(name);if(!p)return null;if(p.status==='Неактивен'||p.category==='Комбо'&&!p.combo&&p.id!=='P050')return null;return ()=>{if(p.combo)startCombo(p);else openProduct(p)};}
function closeProductShell(){
 productRequest++;shell.hidden=true;shell.classList.remove('product-loading');productFrame.onload=null;
 if(editingCombo){editingCombo=false;show(productReturn)}else{editIndex=null;show(screens[productReturn]?.name.includes('Экран товара')?catalogHome():productReturn)}
}
function openProduct(p,item=null,kind='cart',tab){
 productReturn=currentId;const requestId=++productRequest;
 let loading=shell.querySelector('.product-loading-view');
 if(!loading){
  loading=element('div','product-loading-view');loading.setAttribute('role','status');loading.setAttribute('aria-label',formatKioskText('Загрузка карточки товара'));
  loading.innerHTML='<div class="loading-card"><div class="loading-photo"></div><div class="loading-title"></div><div class="loading-tabs"></div><div class="loading-options"><i></i><i></i><i></i></div><p class="loading-error" hidden></p></div><div class="loading-footer"><i></i><i></i><i></i></div>';
  const close=element('button','loading-close');close.setAttribute('aria-label',formatKioskText('Закрыть карточку'));const icon=element('img');icon.src='assets/icon4.svg';close.append(icon);close.onclick=()=>{productFrame.contentWindow.postMessage({type:'cancel-product'},location.origin);closeProductShell();};loading.append(close);shell.append(loading);
 }
 loading.setAttribute('aria-label',formatKioskText('Загрузка карточки товара'));
 loading.querySelector('.loading-close').setAttribute('aria-label',formatKioskText('Закрыть карточку'));
 loading.querySelector('.loading-error').textContent=formatKioskText('Не удалось загрузить карточку. Закройте её и попробуйте ещё раз.');
 loading.querySelector('.loading-error').hidden=true;shell.classList.add('product-loading');shell.hidden=false;
 const send=()=>{if(requestId!==productRequest||shell.hidden)return;productFrame.contentWindow.postMessage({type:'prepare-product',requestId,product:p,item,context:kind,tab},location.origin);};
 productFrame.onload=send;send();
}
function openBurger(reset=true,tab){const item=editIndex!==null?cart[editIndex]:null;openProduct(findProduct('Праймбургер'),item,'cart',tab);}
function openComboBurger(){if(!comboState)return;const option=comboState.product.combo[comboState.step].options[comboState.choices[comboState.step]];const p=products.find(p=>p.id===option.productId);if(!p)return;const v=p.variants.find(v=>v.id===option.variantId)||p.variants[0];editingCombo=true;openProduct({...p,variants:[v],image:v.image},{config:comboState.items[comboState.step]?.config},'combo','add');}
function addItem(item){const snapshot=structuredClone(item);snapshot.price=Number(snapshot.price);snapshot.quantity=Math.max(1,Math.min(99,Number(snapshot.quantity)||1));if(!Number.isFinite(snapshot.price))return;if(editIndex!==null){cart[editIndex]=snapshot;editIndex=null}else cart.push(snapshot);save();}
function startCombo(p,auto=false,item=null){comboState={product:p,step:0,choices:[null,null,null],items:[null,null,null],quantity:1,ask:false,returnTo:screens[currentId]?.name.includes('Корзина')?currentId:catalogHome()};if(item?.combo){comboState.choices=[...item.combo.choices];comboState.items=structuredClone(item.combo.items);comboState.quantity=item.quantity;}if(auto){comboState.choices[0]=0;comboState.ask=true;}show(auto||item?'525:18670':'539:24569');}
function comboPrice(){return comboState.product.price+comboState.choices.reduce((sum,c,i)=>sum+(c===null?0:comboState.product.combo[i].options[c].extra)+(comboState.items[i]?.extraPrice||0),0);}
function advanceCombo(){comboState.ask=false;if(comboState.step<2)comboState.step++;else{const missing=comboState.choices.findIndex(c=>c===null);if(missing>=0)comboState.step=missing;}show(comboState.step===2?'539:24649':'525:18670');}
function wireCombo(ctx){
 if(!comboState){const p=findProduct('Прайм комбо');comboState={product:p,step:ctx.data.id==='539:24649'?2:0,choices:[ctx.data.id==='525:18670'?0:null,null,null],items:[null,null,null],quantity:1,ask:ctx.data.id==='525:18670',returnTo:catalogHome()};}
 const st=comboState;const unlockedStep=st.choices[0]===null?0:st.choices[1]===null?1:2;st.step=Math.min(st.step,unlockedStep);const step=st.product.combo[st.step],selected=st.choices[st.step];
 for(const n of ctx.data.nodes.filter(n=>n.n==='Кнопка / Информация о товаре')){
  hit(ctx,n,()=>KioskDialogs.facts(screenHost,[st.product],0),'Информация о товаре');
 }
 setText(ctx,'Название товара',st.product.name);const hero=ctx.data.nodes.find(n=>n.n==='Фото товара');if(hero)ctx.els.get(hero.id).querySelector('img').src=st.product.image;
 const panel=ctx.data.nodes.find(n=>n.n==='Прокрутка карточек');const area=ctx.els.get(panel.id);area.replaceChildren();area.classList.add('combo-options');area.style.top=(panel.y-4)+'px';area.style.height=(panel.h+4)+'px';area.style.paddingTop='4px';
 // The native controls retain the original card dimensions and spacing from Figma.
 const grid=element('div','combo-grid');area.append(grid);
 step.options.forEach((option,i)=>{const card=element('article','combo-card'+(selected===i?' selected':''));const im=element('img');im.src=option.image;im.alt=formatKioskText(option.name);card.append(im,element('strong','',option.name),element('span','combo-extra',option.extra?`+${fmt(option.extra)}`:'\u00a0'));const editable=!!products.find(p=>p.id===option.productId)?.modifiers.length;const b=element('button','combo-select',selected===i?(editable?'Изменить':'Выбрано'):'Выбрать');b.setAttribute('aria-pressed',String(selected===i));const choose=()=>{(st.optionScroll??=[])[st.step]=area.scrollTop;if(st.choices[st.step]===i){const p=products.find(p=>p.id===option.productId);if(p?.modifiers.length)openComboBurger();return;}st.choices[st.step]=i;st.items[st.step]=null;st.ask=editable;show(st.step===2?'539:24649':'525:18670');};b.onclick=e=>{e.stopPropagation();choose()};card.onclick=choose;card.append(b);grid.append(card);});
 const rows=new Map();for(const card of grid.children){const title=card.querySelector('strong'),key=card.offsetTop;if(!rows.has(key))rows.set(key,[]);rows.get(key).push(title);}for(const titles of rows.values()){const height=Math.min(50,Math.max(25,...titles.map(title=>title.offsetHeight)));for(const title of titles)title.style.height=height+'px';}
 for(const n of ctx.data.nodes.filter(n=>n.text==='Изменить состав?')){let p=ctx.map.get(n.p);if(p?.w<1008)ctx.els.get(p.id).hidden=true;}
 if(st.ask&&selected!==null){const ask=element('div','combo-question');ask.setAttribute('role','group');ask.setAttribute('aria-label',formatKioskText('Изменить состав?'));ask.onclick=e=>e.stopPropagation();ask.append(element('strong','','Изменить состав?'));const answers=element('div','combo-question-answers');for(const yes of [false,true]){const b=element('button','',yes?'Да':'Нет');b.onclick=e=>{e.stopPropagation();yes?openComboBurger():advanceCombo();};answers.append(b);}ask.append(answers);grid.querySelector('.combo-card.selected').append(ask);}
 const optionStep=st.step;area.scrollTop=st.optionScroll?.[optionStep]||0;area.addEventListener('scroll',()=>{(st.optionScroll??=[])[optionStep]=area.scrollTop;},{passive:true});
 if(st.ask){const question=grid.querySelector('.combo-question');if(question){const bounds=area.getBoundingClientRect(),bottom=question.getBoundingClientRect().bottom,scale=bounds.width/area.clientWidth;if(scale>0&&bottom>bounds.bottom)area.scrollTop+=(bottom-bounds.bottom)/scale+8;}}
 ['Бургер','Закуска','Напиток'].forEach((label,i)=>{
  bindSwitch(ctx,label,i===st.step,i<=unlockedStep?()=>{
   st.step=i;st.ask=false;show(i===2?'539:24649':'525:18670');
  }:null);
  for(const n of ctx.data.nodes.filter(n=>n.text===label))ctx.els.get(n.id).style.fontWeight='500';
 });
 setText(ctx,'Количество',String(st.quantity));ctx.data.nodes.filter(n=>/Кнопка \/ (Увеличить|Уменьшить) количество/.test(n.n)).forEach(n=>{const delta=n.n.includes('Увеличить')?1:-1,disabled=delta>0?st.quantity>=99:st.quantity===1;const im=ctx.els.get(n.id).querySelector('img');if(im)im.style.opacity=disabled?'.25':'1';hit(ctx,n,disabled?null:()=>{st.quantity+=delta;show(currentId);if(effectMode===1){const fresh=currentContexts[0];for(const target of fresh.data.nodes.filter(n=>n.n==='Фото товара'||n.n==='Количество')){const el=fresh.els.get(target.id);el.animate([{transform:'scale(1)',offset:0,easing:'ease-out'},{transform:`scale(${delta>0?1.1:.9})`,offset:150/350,easing:'ease-in-out'},{transform:'scale(1)',offset:1}],{duration:350});}}},n.n);});
 const canContinue=selected!==null&&st.choices.slice(0,st.step).every(choice=>choice!==null),full=st.choices.every(c=>c!==null);for(const n of ctx.data.nodes.filter(n=>n.n==='Кнопка / Продолжить')){const e=ctx.els.get(n.id);e.replaceChildren();e.classList.add('live-cta');e.style.background=canContinue?'#fab41e':'#f1f1f1';renderKioskCta(e,full?'Добавить за':'Продолжить',canContinue?fmt(comboPrice()*st.quantity):null);hit(ctx,n,!canContinue?null:()=>{if(!full){advanceCombo();return;}const choices=st.choices.map((c,i)=>st.product.combo[i].options[c]);const returnTo=editIndex!==null?st.returnTo:null;addItem({productId:st.product.id,name:st.product.name,kind:'combo',price:comboPrice(),quantity:st.quantity,image:st.product.image,description:choices.map((o,i)=>o.name+(st.items[i]?.description?' · '+st.items[i].description:'')).join('\n'),combo:structuredClone({choices:st.choices,items:st.items})});comboState=null;show(returnTo||catalogHome());},full?'В корзину':'Продолжить');}
 ctx.data.nodes.filter(n=>n.n==='Кнопка / Назад').forEach(n=>hit(ctx,n,()=>{if(st.step>0){st.step--;st.ask=false;show('525:18670')}else closeScreen()},'Назад'));
}
function markServing(ctx,label){for(const n of ctx.data.nodes.filter(n=>['На подносе','С собой'].includes(n.text))){ctx.els.get(n.p).style.background=n.text===label?'white':'transparent';ctx.els.get(n.id).style.fontWeight=n.text===label?'700':'500';Object.assign(ctx.els.get(n.id).style,{left:'0',width:'100%',whiteSpace:'nowrap',textAlign:'center'});}}
function setMoneyNode(ctx,n,value){const e=ctx.els.get(n.id);e.textContent=value;e.style.whiteSpace='nowrap';e.style.width=(n.w+120)+'px';e.style.left=(n.x-120)+'px';e.style.textAlign='right';e.style.overflow='visible';}
function wireCart(ctx){
 const scroll=ctx.data.nodes.find(n=>n.n==='Корзина / Вертикальная прокрутка');if(!scroll)return;const container=ctx.els.get(scroll.id);container.replaceChildren();container.classList.add('live-cart-list');
 cart.forEach((item,index)=>{const row=element('article','cart-row');const img=element('img');img.src=item.image;img.alt=formatKioskText(item.name);row.append(img,element('h3','',item.name),renderCartComposition(item),element('strong','row-price',fmt(item.price*item.quantity)));const actions=element('div','row-actions');const p=products.find(p=>p.id===item.productId)||findProduct(item.name);if(canCustomizeProduct(p)){const edit=element('button','cart-edit','Изменить');edit.onclick=()=>{editIndex=index;if(p.combo)startCombo(p,false,item);else openProduct(p,item)};actions.append(edit);}const counter=element('div','row-counter');for(const delta of [-1,1]){if(delta>0)counter.append(element('span','',String(item.quantity)));const b=element('button');const icon=element('img');icon.src=delta<0?'assets/icon1.svg':item.quantity>=99?'assets/icon-plus-disabled.svg':'assets/icon5.svg';b.append(icon);b.setAttribute('aria-label',formatKioskText((delta<0?'Уменьшить ':'Увеличить ')+item.name));b.disabled=delta>0&&item.quantity>=99;b.onclick=()=>{if(delta<0&&item.quantity===1){confirmCartAction(b,'Удалить товар?',()=>{const position=cart.indexOf(item);if(position>=0){cart.splice(position,1);save();show(currentId);}});return;}item.quantity+=delta;if(item.config)item.config.quantity=item.quantity;if(item.quantity===0)cart.splice(index,1);save();show(currentId)};counter.append(b);}actions.append(counter);row.append(actions);container.append(row);});
 bindText(ctx,'Назад',()=>show(catalogHome()));
 bindText(ctx,'На подносе',()=>{setOrderServing('tray');show(currentId)});bindText(ctx,'С собой',()=>{setOrderServing('takeaway');show(currentId)});markServing(ctx,sessionStorage.getItem('kiosk-serving')==='takeaway'?'С собой':'На подносе');ctx.data.nodes.filter(n=>/^Апсейлы/.test(n.n)).forEach(n=>ctx.els.get(n.id).style.pointerEvents='none');
}
function wirePayment(ctx){
 bindText(ctx,'В корзину',()=>show(cartScreen()));bindText(ctx,'Войти в аккаунт',()=>show('545:26180'));
 for(const n of ctx.data.nodes.filter(n=>n.n==='Сумма / К оплате'))setMoneyNode(ctx,n,fmt(amountDue()));
 for(const n of ctx.data.nodes.filter(n=>n.n==='Сумма')){
  const label=(ctx.children.get(n.p)||[]).find(n=>n.n==='Подпись')?.text;
  if(label==='Списание баллов'){
   if(loyaltyTerms()?.discount){
    const caption=ctx.children.get(n.p).find(node=>node.n==='Подпись');
    ctx.els.get(caption.id).textContent=formatKioskText('Скидка');
   }
   setMoneyNode(ctx,n,'−'+fmt(discountAmount()+appliedPoints()));
  }
  else if(label==='Использование промокода')setMoneyNode(ctx,n,'−'+fmt(promoAmount()));
  else if(label==='Сумма заказа')setMoneyNode(ctx,n,fmt(total()));
 }
 for(const n of ctx.data.nodes.filter(n=>n.n==='Количество / Начисление'))ctx.els.get(n.id).textContent=formatKioskNumber(Math.floor(amountDue()*.10));
 for(const n of ctx.data.nodes.filter(n=>n.n.startsWith('Способ оплаты /'))){
  if(n.n==='Способ оплаты / Бесплатно')hit(ctx,n,()=>completeOrder(),'Оформить заказ');
  else if(n.n==='Способ оплаты / Карта')hit(ctx,n,()=>show(terminalWait),n.n);
  else if(n.n==='Способ оплаты / Касса')hit(ctx,n,()=>completeOrder(cashOrder),n.n);
 }
 compactPayment(ctx);
 if(loyaltyTerms()?.earn!==false)layoutPaymentRewards(ctx);
 for(const n of ctx.data.nodes.filter(n=>n.text==='Войти в аккаунт'))Object.assign(ctx.els.get(n.id).style,{textDecoration:'underline',textUnderlineOffset:'4px'});
}
function formatPhone(){const s=phone;if(!s)return '';return '('+s.slice(0,3)+(s.length>=3?')\u202f':'')+s.slice(3,6)+(s.length>6?'-':'')+s.slice(6,8)+(s.length>8?'-':'')+s.slice(8,10);}
function bindSwitch(ctx,label,selected,action){
 for(const n of ctx.data.nodes.filter(n=>n.text===label)){
  const parent=ctx.map.get(n.p),box=ctx.els.get(n.p);
  hit(ctx,parent,selected?null:action,label);
  const button=box.querySelector(':scope > .hit');
  button.setAttribute('aria-pressed',String(selected));
  if(selected)box.classList.remove('control-disabled');
  box.style.background=selected?'#fab41e':'transparent';
  ctx.els.get(n.id).style.color=selected||action?'#111':'#cbcbcb';
 }
}
const authChecking='551:10748',authSuccess='551:11214';
const authBusy=id=>id===authChecking||id===authSuccess;
function animateAuthSuccess(ctx,loop=false){
  const field=ctx.data.nodes.find(n=>n.n==='Поле / Номер телефона');
  const gray='inset 0 0 0 4px #f1f1f1',yellow='inset 0 0 0 4px #fab41e';
  const duration=1000;
  ctx.els.get(field.id).animate([
   {boxShadow:gray,offset:0,easing:'ease-out'},
   {boxShadow:yellow,offset:.25},
   {boxShadow:yellow,offset:.8,easing:'ease-in'},
   {boxShadow:gray,offset:1}
  ],{duration,iterations:loop?Infinity:1,fill:'forwards'});
  const welcome=ctx.data.nodes.find(n=>n.text==='Добро пожаловать!');
  ctx.els.get(welcome.id).animate([{opacity:0},{opacity:1,offset:loop ? 0.22 : 1}],{duration:loop?duration:220,iterations:loop?Infinity:1,easing:'ease-out'});
  return duration;
}
function wireAuth(ctx){
 const locked=authBusy(currentId),failed=currentId==='551:10981',registration=currentId==='563:10725';
 bindSwitch(ctx,'Вход',!registration,locked?null:()=>show('545:26180'));
 bindSwitch(ctx,'Регистрация',registration,locked?null:()=>show('563:10725'));
 bindText(ctx,'Отмена',locked?null:closeScreen);
 for(const n of ctx.data.nodes.filter(n=>n.n==='Кнопка / Проверка номера'||n.n==='Кнопка / Закрыть')){
  hit(ctx,n,locked?null:closeScreen,n.n==='Кнопка / Закрыть'?'Закрыть':'Проверка номера');
 }
 let input,mask;const number=ctx.data.nodes.find(n=>n.n==='Номер телефона');
 if(number){const area=ctx.els.get(number.id);area.replaceChildren();Object.assign(area.style,{left:'32px',width:'456px',overflow:'visible',whiteSpace:'nowrap'});mask=element('span','phone-mask');input=element('input','phone-input');input.setAttribute('aria-label',formatKioskText('Номер телефона'));input.type='tel';input.inputMode='numeric';input.autocomplete='off';input.disabled=locked;input.value=formatPhone();area.append(mask,input);
 input.onkeydown=e=>{if(e.key==='Backspace'&&!locked){e.preventDefault();phone=phone.slice(0,-1);if(failed)show('545:26180');else paint();}};
 input.oninput=()=>{phone=input.value.replace(/\D/g,'').replace(/^(?:7|8)(\d{10})$/,'$1').slice(0,10);if(failed){show('545:26180');return;}paint();};}
 function paint(){
  if(input)input.value=formatPhone();if(mask){mask.replaceChildren();const prefix=element('span','','+7'),space=element('span','phone-space','\u202f');prefix.style.color=space.style.color=failed?'#eb4242':'#111';mask.append(prefix,space);let index=0;for(const c of '(000)\u202f000-00-00'){const digit=c==='0',filled=digit&&index<phone.length,text=digit?(phone[index++]||'0'):c,span=element('span',c==='\u202f'?'phone-space':'',text);const punctuationFilled=c==='('?phone.length>=1:c===')'?phone.length>=3:c==='-'?phone.length>=index:phone.length>=3;span.style.color=failed?'#eb4242':(digit?filled:punctuationFilled)?'#111':'#f1f1f1';mask.append(span);}}
  for(const n of ctx.data.nodes.filter(n=>n.n.startsWith('Клавиша /'))){const erase=/Очистить|Стереть/.test(n.n),disabled=locked||(erase?!phone:phone.length===10),box=ctx.els.get(n.id),b=box.querySelector(':scope > .hit');if(b)b.disabled=disabled;if(n.n==='Клавиша / Стереть'){const img=box.querySelector('img');if(img)img.src=disabled?'assets/auth-delete-disabled.svg':'assets/auth-delete.svg';}box.classList.toggle('control-disabled',disabled);box.setAttribute('aria-disabled',String(disabled));for(const child of descendants(ctx,n.id)){const e=ctx.els.get(child.id);if(child.asset)e.style.filter=disabled?'brightness(0) invert(79.607843%)':'brightness(0) invert(6.666667%)';if(child.text)e.style.color=disabled?'#cbcbcb':'#111';}}
  for(const n of ctx.data.nodes.filter(n=>n.text==='Войти')){const ready=!locked&&phone.length===10,button=ctx.els.get(n.p);button.style.background=ready?'#fab41e':'#f1f1f1';ctx.els.get(n.id).style.color=ready?'#111':'#cbcbcb';hit(ctx,ctx.map.get(n.p),ready?submit:null,'Войти');}
 }
 function submit(){if(locked||phone.length!==10)return;const rejected=/^9{10}$/.test(phone);sessionStorage.setItem('kiosk-phone',phone);show(authChecking);authTimer=setTimeout(()=>{if(currentId!==authChecking)return;if(!rejected){resetGames();sessionStorage.setItem('kiosk-authorized','yes');}show(rejected?'551:10981':authSuccess);},2000);}
 for(const n of ctx.data.nodes.filter(n=>n.n.startsWith('Клавиша /')))hit(ctx,n,locked?null:()=>{const key=n.n.split(' / ')[1];if(key==='Очистить')phone='';else if(key==='Стереть')phone=phone.slice(0,-1);else if(/^\d$/.test(key)&&phone.length<10)phone+=key;if(failed){show('545:26180');return;}paint();},n.n);
 paint();
 if(currentId===authSuccess){
  const duration=animateAuthSuccess(ctx);
  clearTimeout(authTimer);
  authTimer=setTimeout(()=>{if(currentId===authSuccess)show(afterAuth());},duration);
 }
}
function cartScreen(){return sessionStorage.getItem('kiosk-authorized')==='yes'?(sessionStorage.getItem('kiosk-use-points')==='yes'?'543:24808':'544:25432'):'543:25245';}
function afterAuth(){const n=screens[authReturn]?.name||'';return n.includes('Каталог')?catalogHome():n.includes('Корзина')?cartScreen():n.includes('K-070')?paymentScreen():authReturn;}
function closeScreen(){clearTimeout(authTimer);if(screens[currentId]?.name.includes('K-030')){const back=comboState?.returnTo;comboState=null;editingCombo=false;editIndex=null;show(back&&screens[back]&&!screens[back].name.includes('K-030')?back:catalogHome());}else if(/Вход|Регистрация/.test(screens[currentId]?.name||''))show(afterAuth());else{const back=modalFrames.at(-1)?.originId;editIndex=null;show(back?(screens[back]?.name.includes('Корзина')?cartScreen():back):catalogHome());}}
const draftShow=show;
show=function(id,{keepDialog=false}={}){
 if(!screens[id])return;
 clearTimeout(receiptTimer);
 if(!preview&&isReceipt(id)&&!canFinish(currentId,id))id=catalogHome();
 if(!preview&&!hasCartItems()&&/K-040|K-070|K-071/.test(screens[id].name)){
  cartOffset=0;
  editIndex=null;
  sessionStorage.removeItem('kiosk-use-points');
  sessionStorage.removeItem('kiosk-promo');
  id=catalogHome();
 }
 if(!keepDialog)KioskDialogs.close();
 dismissCartConfirmation();
 const oldCatalog=document.querySelector('.catalog-scroll');if(oldCatalog)catalogOffset=oldCatalog.scrollTop;
 const oldCart=document.querySelector('.cart-working');if(oldCart)cartOffset=oldCart.scrollTop;
 if(!preview&&modalFamily(id)&&!screenHost.childNodes.length)show(catalogHome());
 const isAuth=/Вход|Регистрация/.test(screens[id]?.name||'');if(isAuth&&!/Вход|Регистрация/.test(screens[currentId]?.name||''))authReturn=currentId;
 if(!preview&&screens[id].name.includes('Каталог')){navigationMoving=false;requestedCategory=null;clearTimeout(scrollSettle);}
 const frame=preview?null:prepareModalFrame(id);
 draftShow(id,frame?modalScreenData(id):undefined);if(preview)return;
 if(frame){const root=currentContexts[0].els.get(id);root.style.background='transparent';root.prepend(frame.background);}
 for(const ctx of currentContexts){
  paintAccount(ctx);if(screens[id].name.includes('K-010'))wireScenarioLogo(ctx);
  for(const n of ctx.data.nodes.filter(n=>n.n==='Подложка / Затемнение')){const blur=/K-07[01]|K-060/.test(screens[id].name)?'blur(15px)':'blur(12px)';ctx.els.get(n.id).style.backdropFilter=blur;ctx.els.get(n.id).style.webkitBackdropFilter=blur;}
  if(!isAuth)for(const n of ctx.data.nodes.filter(n=>/Закрыть/i.test(n.n)&&(/Кнопка/.test(n.n)||n.asset))){hit(ctx,n,closeScreen,'Закрыть');}
  bindText(ctx,'На главную',()=>OrderUI.confirm('home',()=>{abandonOrder(true);screensaver.show();}));
  for(const n of ctx.data.nodes.filter(n=>n.text==='В корзину')){const parent=ctx.map.get(n.p);if(!parent)continue;const e=ctx.els.get(parent.id);if(e.offsetWidth>300){e.replaceChildren();e.classList.add('live-cta');e.style.background=hasCartItems()?'#fab41e':'#f1f1f1';renderKioskCta(e,'В корзину',hasCartItems()?fmt(amountDue()):null);if(hasCartItems()){const count=element('span','cart-count',String(cartQuantity()));e.append(count);}hit(ctx,parent,hasCartItems()?()=>show(cartScreen()):null,'В корзину');}}
  for(const n of ctx.data.nodes.filter(n=>n.text==='12'))ctx.els.get(n.id).textContent=String(cartQuantity());
 }
 if(screens[id].name.includes('Корзина')){const surface=document.querySelector('.cart-working');if(surface)surface.scrollTop=cartOffset;}
 if(screens[id].name.includes('Экран товара')){const p=products.find(p=>p.id===(id==='525:14536'?'P064':id==='525:18531'||id==='519:10617'?'P071':'P007'));openProduct(p);}
};
// The iframe sends a snapshot; cancelling never mutates the saved cart.
function wireScenarioLogo(ctx){
 const taps=[];
 function tap(){
  const time=performance.now();
  while(taps.length&&time-taps[0]>1000)taps.shift();
  taps.push(time);
  if(taps.length===3){taps.length=0;scenarios.open();}
 }
 for(const n of ctx.data.nodes.filter(n=>n.n==='Frame 1295'&&n.w===272&&n.h===96))hit(ctx,n,tap,'Сценарии');
}
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==productFrame.contentWindow)return;if(e.data?.type==='product-ready'&&e.data.requestId===productRequest&&!shell.hidden){productFrame.onload=null;shell.classList.remove('product-loading');}if(e.data?.type==='product-error'&&e.data.requestId===productRequest&&!shell.hidden)shell.querySelector('.loading-error').hidden=false;if(e.data?.type==='close-product')closeProductShell();if(e.data?.type==='add-product'){shell.hidden=true;if(editingCombo){comboState.items[comboState.step]=structuredClone(e.data.item);editingCombo=false;advanceCombo();}else{const returnTo=editIndex!==null?productReturn:null;addItem(e.data.item);show(returnTo||catalogHome());}}});
let navigationMoving=false,scrollSettle;
function wireCatalog(ctx){
 const root=ctx.data.nodes[0];
 if(root.n.startsWith('Раздел /')){for(const n of ctx.data.nodes.filter(n=>n.w===232&&n.t==='INSTANCE'&&descendants(ctx,n.id).some(c=>c.n==='Название')))paintCatalogCard(ctx,n);return;}
 if(ctx.data.name!=='Sidebar'){wireDraftCatalog(ctx);return;}
 const labels=ctx.data.nodes.filter(n=>n.text&&Object.hasOwn(categoryY,n.text.trim())),scroll=document.querySelector('.catalog-scroll');if(!scroll)return;
 const groups=[{name:'БУРГЕРЫ',sub:'Подкатегории / Выбор раздела',labels:['Фирменные','С курицей и рыбой','Стандартные','Джуниор','Special']},{name:'НАПИТКИ',sub:'Подкатегории / Напитки',labels:['Холодные','Горячие']}].map(g=>({...g,node:ctx.data.nodes.find(n=>n.n===g.sub)}));
 const menu=ctx.data.nodes.find(n=>n.n==='Категории'),rows=ctx.data.nodes.filter(n=>n.p===menu?.id).sort((a,b)=>a.y-b.y);let initialized=false;
 const update=()=>{const y=scroll.scrollTop+1,computed=Object.entries(categoryY).filter(([name])=>!['БУРГЕРЫ','НАПИТКИ'].includes(name)).sort((a,b)=>a[1]-b[1]).filter(([,top])=>top<=y).at(-1)?.[0]||'НОВИНКИ',active=requestedCategory&&(navigationMoving||categoryY[requestedCategory]>scroll.scrollHeight-scroll.clientHeight)?requestedCategory:computed;burgersExpanded=groups[0].labels.includes(active);let top=0;
 for(const row of rows){const group=groups.find(g=>g.node?.p===row.id),opened=group?.labels.includes(active),height=group?row.h-group.node.h+(opened?group.node.h:0):row.h,box=ctx.els.get(row.id);Object.assign(box.style,{top:top+'px',height:height+'px',transition:initialized?'top 240ms ease, height 240ms ease':'none'});if(group){box.style.background='transparent';const sub=ctx.els.get(group.node.id);Object.assign(sub.style,{display:'block',overflow:'hidden',height:(opened?group.node.h:0)+'px',opacity:opened?'1':'0',pointerEvents:opened?'auto':'none',transition:initialized?'height 240ms ease, opacity 200ms ease':'none'});}top+=height+12;}
 if(menu){ctx.els.get(menu.id).style.height=top-12+'px';ctx.els.get(ctx.data.id).style.height=top-12+126+'px';}
 for(const n of labels){const label=n.text.trim(),p=ctx.els.get(n.p),main=label===label.toUpperCase(),selected=!['БУРГЕРЫ','НАПИТКИ'].includes(label)&&label===active;p.style.background=selected?'white':'transparent';p.style.borderRadius='16px';p.querySelector(':scope > .hit')?.setAttribute('aria-pressed',String(selected));if(!main){ctx.els.get(n.id).style.color=selected?'#111':'#777';ctx.els.get(n.id).style.fontWeight=selected?'700':'500';}}
 initialized=true;
 };
 for(const n of labels){const label=n.text.trim();hit(ctx,parentNode(ctx,n),()=>{requestedCategory=groups.find(g=>g.name===label)?.labels[0]||label;navigationMoving=true;update();scroll.scrollTo({top:categoryY[requestedCategory],behavior:'smooth'});clearTimeout(scrollSettle);scrollSettle=setTimeout(()=>{navigationMoving=false;update()},800);},label);}
 scroll.addEventListener('scroll',()=>{update();if(navigationMoving){clearTimeout(scrollSettle);scrollSettle=setTimeout(()=>{navigationMoving=false;update()},140);}},{passive:true});for(const event of ['wheel','touchstart','pointerdown'])scroll.addEventListener(event,()=>{requestedCategory=null;navigationMoving=false;update()},{passive:true});update();
}

const draftMountCatalog=mountCatalog;
mountCatalog=function(container,contexts){
 draftMountCatalog(container,contexts);const sticky=element('div','catalog-sticky-heading');container.prepend(sticky);const update=()=>{const y=container.scrollTop;let current=0;sections.forEach((s,i)=>{if(s[1]<=y)current=i});const d=screens[sections[current][0]],title=d.nodes.find(n=>n.text&&n.fs===36)||d.nodes.find(n=>n.text);sticky.textContent=formatKioskText(title?.text||'');const next=sections[current+1]?.[1];sticky.style.transform=`translateY(${next===undefined?0:Math.min(0,next-y-107)}px)`;};container.addEventListener('scroll',update,{passive:true});update();
 let down=null,suppress=false;container.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;down={id:e.pointerId,y:e.clientY,top:container.scrollTop,drag:false};});container.addEventListener('pointermove',e=>{if(!down)return;const dy=(e.clientY-down.y)/(stage.getBoundingClientRect().width/1080);if(Math.abs(dy)>6&&!down.drag){down.drag=true;container.setPointerCapture(e.pointerId);container.classList.add('dragging');}if(down.drag){container.scrollTop=down.top-dy;e.preventDefault();}});const end=()=>{if(down?.drag){suppress=true;setTimeout(()=>suppress=false,0);}down=null;container.classList.remove('dragging');};container.addEventListener('pointerup',end);container.addEventListener('pointercancel',end);container.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation();}},true);
};
const menuReady=Promise.all([fetch('draft-data/screens.json').then(r=>r.json()),fetch('draft-data/drinks.json').then(r=>r.json()),fetch('draft-data/products.json').then(r=>r.json())]).then(([s,d,p])=>{screens=s;drinks=d;products=p;for(const item of cart)restoreCartItem(item);save();route();}).catch(e=>screenHost.textContent=formatKioskText('Не удалось загрузить меню')+': '+e.message);
// The login form stores the ten digits following +7.
// In-memory only. A page reload or a new sign-in starts a fresh game session.
let gameBalance=null,gamesUnlocked=false;
function resetGames(){gameBalance=null;gamesUnlocked=false;}
function settleGame(balance){
 gameBalance=balance;
 if(balance===0){
  sessionStorage.removeItem('kiosk-use-points');
  if(currentId==='543:24808')return show(cartScreen(),{keepDialog:true});
 }
 for(const ctx of currentContexts){
  paintAccount(ctx);
  if(ctx.data.name.includes('K-040'))refreshCartTotals(ctx);
  if(ctx.data.name.includes('K-010')){
   const price=ctx.els.get(ctx.data.id)?.querySelector('.live-cta .cta-price');
   if(price)price.textContent=fmt(amountDue());
  }
 }
}
function loyaltyTerms(){
 if(sessionStorage.getItem('kiosk-authorized')!=='yes')return null;
 const digits=sessionStorage.getItem('kiosk-phone');
 if(digits==='8888888888')return {balance:gameBalance??5000,limit:100,earn:false};
 if(digits==='7777777777')return {discount:30,earn:false};
 return {balance:gameBalance??1392,limit:15,earn:true};
}
const promoCodes=new Map([['FB300',300],['FB500',500],['FB1000',1000]]);
function promoAmount(){
 const value=promoCodes.get(sessionStorage.getItem('kiosk-promo'))||0;
 return Math.min(value,total()-discountAmount());
}
function pointLimit(){
 const account=loyaltyTerms();
 return account?.balance?Math.min(account.balance,Math.floor((total()-promoAmount())*account.limit/100)):0;
}
function appliedPoints(){return sessionStorage.getItem('kiosk-use-points')==='yes'?pointLimit():0;}
function discountAmount(){return Math.round(total()*(loyaltyTerms()?.discount||0)/100);}
function savings(){return discountAmount()+promoAmount()+appliedPoints();}
function amountDue(){return total()-savings();}
function paymentScreen(){
 if(hasCartItems()&&amountDue()===0)return freePayment;
 return loyaltyTerms()?'580:17988':'580:19408';
}
function updateCartLoyalty(ctx){
 const loyalty=ctx.data.nodes.find(n=>n.n==='Лояльность при оплате');
 if(!loyalty)return;
 const box=ctx.els.get(loyalty.id),account=loyaltyTerms();
 if(account?.discount){
  box.classList.add('cart-discount');
  const icon=element('img');
  icon.src='assets/cart-discount.svg';icon.alt='';
  const message=element('div');
  message.append(element('strong','','Ваша скидка 30%'),element('span','','Автоматически применена к заказу'));
  box.replaceChildren(icon,message);
  return;
 }
 if(!account){OrderUI.guest(ctx,Math.floor(amountDue()*.05));return;}
 const children=descendants(ctx,loyalty.id);
 const heading=children.find(n=>n.n==='Заголовок');
 if(heading)ctx.els.get(heading.id).textContent=OrderUI.pointsLabel('Списать',pointLimit());
 const hint=children.find(n=>n.n==='Пояснение');
 if(hint)ctx.els.get(hint.id).textContent=formatKioskText(`Можно списать до ${account.limit}% стоимости заказа`);
 hit(ctx,loyalty,account.balance===0?null:()=>{
  sessionStorage.setItem('kiosk-use-points',sessionStorage.getItem('kiosk-use-points')==='yes'?'no':'yes');
  show(cartScreen());
 },'Списать баллы');
}
const baseCart=wireCart;
wireCart=function(ctx){
 baseCart(ctx);layoutCartContent(ctx);renderCartExtras(ctx);refreshCartTotals(ctx);
};

function paintCatalogCard(ctx,n){
 const p=findProduct(n.n),route=productRoute(n.n),card=ctx.els.get(n.id),desc=descendants(ctx,n.id);hit(ctx,n,route,n.n,route?null:'Нет состава или правила набора в таблицах');
 for(const text of desc.filter(x=>x.text!==undefined&&(x.n==='Сумма'||/^(?:от\s*)?\d[\d\s ]*\s*₽?$|^₽$|^от$/.test(x.text.trim()))))ctx.els.get(text.id).style.fontWeight='500';
 const priceRow=desc.find(x=>x.n==='Цена'&&x.text===undefined);if(priceRow){const e=ctx.els.get(priceRow.id),value=descendants(ctx,priceRow.id).filter(x=>x.text!==undefined).map(x=>x.text).join(' ');e.replaceChildren();e.textContent=formatKioskText(p?(/от/.test(value)?'от ':'')+fmt(p.price):value);Object.assign(e.style,{display:'flex',alignItems:'center',justifyContent:'center',fontSize:'21px',lineHeight:'25px',fontWeight:'500',color:'#777',whiteSpace:'nowrap'});}
 if(!p)return;const keys={'Бекон':'bacon','Острый':'spicy','Сыр':'cheese','Курица':'chicken','Рыба':'fish','Сладкий':'sweet','Вегитарианский':'plant','Вегетарианский':'plant','Холодный':'cold'};
 const names=(p.icons&&p.icons!=='—'?p.icons.split(',').map(s=>s.trim()):[]),slotNode=desc.find(x=>x.n==='Иконки товара');let slot=slotNode?ctx.els.get(slotNode.id):null;
 if(names.length){if(!slot){slot=element('div');Object.assign(slot.style,{position:'absolute',top:'8px',left:'8px'});card.append(slot);}const icons=names.filter(name=>keys[name]);slot.replaceChildren();Object.assign(slot.style,{width:(32+Math.max(0,icons.length-1)*24)+'px',height:'32px',overflow:'visible',pointerEvents:'none',isolation:'isolate'});icons.forEach((name,index)=>{const wrapper=element('span','catalog-source-icon'),im=element('img');Object.assign(wrapper.style,{position:'absolute',left:index*24+'px',top:'0',zIndex:String(icons.length-index)});im.src='assets/figma-product-'+keys[name]+'.svg';im.alt=formatKioskText(name);wrapper.append(im);slot.append(wrapper);});}
 for(const old of desc.filter(x=>x.n==='Плашка'))ctx.els.get(old.id).style.display='none';
 if(p.badge&&p.badge!=='—'){const badge=element('span','catalog-source-badge'),im=element('img');im.src='assets/figma-product-'+(p.badge.toLowerCase()==='new'?'new':'hit')+'.svg';im.alt=formatKioskText(p.badge);if(kioskLanguage()==='en'&&p.badge==='Хит'){badge.classList.add('english-hit');badge.textContent='HIT';}else badge.append(im);card.append(badge);}
}
function alignCatalogRows(contexts){
 const sectionsOnPage=contexts.filter(ctx=>ctx.data.name.startsWith('Раздел /')&&ctx.els.get(ctx.data.id)?.isConnected);if(!sectionsOnPage.length)return;
 const heights=new Map(),oldStarts=sections.map(([id,y])=>[id,y]);let content;
 for(const ctx of sectionsOnPage){
  const rows=new Map();
  for(const card of ctx.data.nodes.filter(n=>n.w===232&&n.t==='INSTANCE')){
   const desc=descendants(ctx,card.id),title=desc.find(n=>n.n==='Название'&&n.text!==undefined),price=desc.find(n=>n.n==='Цена'&&n.text===undefined);if(!title||!price)continue;
   const label=ctx.els.get(title.id);Object.assign(label.style,{height:'auto',minHeight:'25px',maxHeight:'50px',lineHeight:'25px',display:'-webkit-box',webkitBoxOrient:'vertical',webkitLineClamp:'2',overflow:'hidden'});
   if(!rows.has(card.p))rows.set(card.p,[]);rows.get(card.p).push({card,title,price,label});
  }
  let y=0,list;
  const ordered=[...rows.entries()].sort(([a],[b])=>ctx.map.get(a).y-ctx.map.get(b).y);
  for(const [index,[rowId,cards]]of ordered.entries()){
   const titleHeight=Math.min(50,Math.max(25,...cards.map(({label})=>label.offsetHeight))),row=ctx.map.get(rowId);let rowHeight=0;list=ctx.map.get(row.p);
   for(const {card,title,price,label}of cards){
    const area=ctx.map.get(title.p),body=ctx.map.get(area.p),priceTop=area.y+titleHeight+16,bodyHeight=priceTop+price.h+16,height=body.y+bodyHeight;
    label.style.height=titleHeight+'px';ctx.els.get(area.id).style.height=titleHeight+'px';ctx.els.get(price.id).style.top=priceTop+'px';ctx.els.get(body.id).style.height=bodyHeight+'px';ctx.els.get(card.id).style.height=height+'px';rowHeight=Math.max(rowHeight,height);
   }
   Object.assign(ctx.els.get(rowId).style,{top:y+'px',height:rowHeight+'px'});y+=rowHeight+(index<ordered.length-1?16:0);
  }
  if(list){ctx.els.get(list.id).style.height=y+'px';const root=ctx.els.get(ctx.data.id),height=list.y+y;root.style.height=height+'px';heights.set(ctx.data.id,height);content=root.parentElement;}
 }
 let top=0;const changed=new Map();
 for(const [index,entry]of sections.entries()){const id=entry[0];changed.set(oldStarts[index][1],top);entry[1]=top;const ctx=sectionsOnPage.find(ctx=>ctx.data.id===id);if(ctx)ctx.els.get(id).style.top=top+'px';top+=heights.get(id)||screens[id].nodes[0].h;}
 for(const key of Object.keys(categoryY))if(changed.has(categoryY[key]))categoryY[key]=changed.get(categoryY[key]);
 if(content){content.style.height=(top+catalogBottomSpace)+'px';const scroll=content.parentElement;if(scroll?.dispatchEvent)scroll.dispatchEvent(new Event('scroll'));}
}
function logout(){resetGames();clearTimeout(authTimer);sessionStorage.removeItem('kiosk-authorized');sessionStorage.removeItem('kiosk-use-points');sessionStorage.removeItem('kiosk-phone');phone='';const name=screens[currentId].name;show(name.includes('Корзина')?'543:25245':name.includes('K-070')?'580:19408':catalogHome());}
function paintAccount(ctx){
 const active=sessionStorage.getItem('kiosk-authorized')==='yes',masked=()=>'+7 (***) ***-'+(phone.slice(-4,-2)||'**')+'-'+(phone.slice(-2)||'**');
 for(const n of ctx.data.nodes.filter(n=>n.text==='Программа лояльности'||n.text?.startsWith('+7 (***)'))){
  const parent=ctx.map.get(n.p);if(!parent||parent.w<250||parent.h>100)continue;const box=ctx.els.get(parent.id),owner=ctx.map.get(parent.p);
  box.replaceChildren();box.classList.remove('account-live','account-guest');box.classList.add(active?'account-live':'account-guest');
  Object.assign(box.style,{left:'auto',right:((owner?.w||1080)-parent.x-parent.w)+'px',width:'max-content',fontSize:'21px',fontWeight:'500',lineHeight:'26px',border:'0',outline:'none',boxShadow:active?'inset 0 0 0 4px #fab41e':'none',background:active?'#fff':'#fab41e'});
  if(active){
   const account=loyaltyTerms();
   const num=element('span','account-live-number',masked());
   const balance=element('span','account-live-balance',account.discount?'Скидка 30%':formatKioskNumber(account.balance));
   if(account.discount)balance.style.paddingRight='16px';
   else{
    const im=element('img');im.src=screens[currentId].name.includes('Корзина')?'assets/figma-header-coins.svg':'assets/draft-525_17264.svg';im.alt=formatKioskText('Баллы');balance.append(im);
   }
   box.append(num,balance);hit(ctx,parent,()=>OrderUI.account(stage,account,masked()),'Личный кабинет');}
  else{box.append(element('span','account-guest-label','Программа лояльности'));hit(ctx,parent,()=>show('545:26180'),'Программа лояльности');}
 }
}
function compactPayment(ctx){
 const calc=ctx.data.nodes.find(n=>n.n==='Расчёт стоимости');if(!calc)return;
 const rows=(ctx.children.get(calc.id)||[]).filter(n=>n.h===30).sort((a,b)=>a.y-b.y);
 const promo=promoAmount();
 let index=0;
 // Guest and zero-payment templates don't have a promo row.
 for(const row of rows){
  const hidden=row.n==='Скидка / Промокод'&&!promo||row.n==='Скидка / Баллы'&&!discountAmount()&&!appliedPoints();
  const e=ctx.els.get(row.id);
  e.hidden=hidden;
  if(hidden)continue;
  e.style.top=index++*38+'px';
  if(row.n==='Стоимость заказа'&&promo&&!rows.some(n=>n.n==='Скидка / Промокод')){
   const extra=element('div','payment-promo');
   extra.style.top=index++*38+'px';
   extra.append(element('span','','Использование промокода'),element('span','','−'+fmt(promo)));
   ctx.els.get(calc.id).append(extra);
  }
 }
 const height=index*30+Math.max(0,index-1)*8,delta=calc.h-height;
 const earn=ctx.data.nodes.find(n=>n.n==='Начисление баллов');
 let trim=0;
 if(earn&&loyaltyTerms()?.earn===false){
  ctx.els.get(earn.id).hidden=true;
  const group=ctx.map.get(earn.p);
  trim=group.h-76;
  ctx.els.get(group.id).style.height='76px';
 }
 if(!delta&&!trim)return;
 ctx.els.get(calc.id).style.height=height+'px';
 const summary=ctx.map.get(calc.p);
 if(!summary)return;
 for(const sibling of ctx.children.get(summary.id)||[]){
  if(sibling.y>calc.y)ctx.els.get(sibling.id).style.top=sibling.y-delta+'px';
 }
 const removed=delta+trim;
 ctx.els.get(summary.id).style.height=summary.h-removed+'px';
 const modal=ctx.map.get(summary.p);
 if(!modal)return;
 for(const sibling of ctx.children.get(modal.id)||[]){
  if(sibling.y>summary.y)ctx.els.get(sibling.id).style.top=sibling.y-removed+'px';
 }
 const popup=ctx.els.get(modal.id);
 popup.style.height=modal.h-removed+'px';
 popup.style.top=(1920-modal.h+removed)/2+'px';
}

function layoutPaymentRewards(ctx){
 const earn=ctx.data.nodes.find(n=>n.n==='Начисление баллов');if(!earn)return;
 const row=ctx.els.get(earn.id),children=(ctx.children.get(earn.id)||[]).slice().sort((a,b)=>a.x-b.x),caption=children.find(n=>n.n==='Подпись / Начисление');if(!caption)return;
 const label=ctx.els.get(caption.id),value=element('div','payment-earned-value'),button=row.querySelector(':scope > .hit');
 Object.assign(row.style,{display:'flex',alignItems:'center',gap:'8px'});
 Object.assign(label.style,{position:'static',left:'auto',top:'auto',width:'auto',minWidth:'0',flex:'1 1 0',whiteSpace:'nowrap'});
 for(const n of children.filter(n=>n!==caption)){const child=ctx.els.get(n.id);Object.assign(child.style,{position:'static',left:'auto',top:'auto',width:n.text!==undefined?'max-content':n.w+'px',flex:'none',margin:'0',padding:'0',whiteSpace:'nowrap'});value.append(child);}
 row.replaceChildren(label,value);if(button)row.append(button);
}

function renderCartComposition(item){const block=element('div','description');for(const line of KioskComposition.itemLines(item,products))block.append(element('div','composition-line'+(line.removed?' composition-removed':''),line.text));return block;}

function restoreCartItem(item){
 if(item.productId==='P003'&&(item.variantId==='P011-0'||item.config?.size===1||item.size===1)){item.productId='P011';item.variantId='P011-0';if(item.config)item.config.size=0;if(item.size!==undefined)item.size=0;}
 const model=products.find(p=>p.id===item.productId)||findProduct(item.name);if(model){item.productId=model.id;if(model.id==='P015')item.name=model.variants[item.config?.size??0]?.name||model.name;item.image=model.combo?model.image:(model.variants[item.config?.size??item.size??0]?.image||model.image);}return item;
}
