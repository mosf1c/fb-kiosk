'use strict';
const OrderUI=(()=>{
 const previews=[
  ...LuckyGames.previews,
  {"id":"839:28302","name":"K-011 / Каталог / На главную","view":"home"},
  {"id":"839:32349","name":"K-042 / Корзина / Очистить корзину","view":"clear"},
  {"id":"858:80800","name":"K-042 / Корзина / Удалить промокод","view":"remove"},
  {"id":"839:33251","name":"K-043 / Корзина / Подготовка заказа","view":"prepare"},
  {"id":"845:62147","name":"K-040 / Корзина / Промокод применён","view":"applied"},
  {"id":"858:69499","name":"K-041 / Корзина / Промокод / Ввод","view":"empty"},
  {"id":"858:66552","name":"K-041 / Корзина / Промокод / Код введён","view":"entered"},
  {"id":"858:65700","name":"K-041 / Корзина / Промокод / Проверка","view":"checking"},
  {"id":"858:65986","name":"K-041 / Корзина / Промокод / Неверный код","view":"invalid"},
  {"id":"858:66269","name":"K-041 / Корзина / Промокод / Использован","view":"used"},
  {"id":"858:66835","name":"K-041 / Корзина / Промокод / Ошибка подключения","view":"offline"},
  {"id":"869:94776","name":"K-061 / Личный кабинет / Баллы","view":"regular"},
  {"id":"869:97532","name":"K-061 / Личный кабинет / Баллы Корп","view":"corporate"},
  {"id":"869:96154","name":"K-061 / Личный кабинет / Скидка","view":"discount"}
 ];
 const image=(name,ext='svg')=>{
  const img=element('img');
  img.src='assets/'+name+'.'+ext;img.alt='';img.draggable=false;
  return img;
 };
 function dialog(host,type,title,options){
  return KioskDialogs.open(host,'order-dialog '+type,title,options);
 }
 function heading(title,detail){
  const block=element('div','order-heading');
  block.append(element('div','',title));
  if(detail)block.append(element('div','order-detail',detail));
  return block;
 }
 function actions(content,left,right,onLeft,onRight){
  const row=element('div','order-actions');
  const cancel=element('button','',left),primary=element('button','order-primary',right);
  cancel.onclick=onLeft;primary.onclick=onRight;
  row.append(cancel,primary);
  content.append(row);
  return {cancel,primary};
 }
 const prompts={
  home:['Отменить заказ?','При отмене все товары из корзины будут удалены.','Отменить заказ','Продолжить заказ'],
  clear:['Очистить корзину?','Все товары будут удалены. Вы вернётесь в меню.','Очистить корзину','Продолжить заказ'],
  remove:['Убрать промокод?','Стоимость заказа пересчитается без учёта промокода.','Убрать промокод','Оставить промокод']
 };
 function confirm(type,accept,host=stage,previewOnly=false){
  const [title,detail,left,right]=prompts[type];
  const {content,exit}=dialog(host,'confirm-'+type,title,{previewOnly});
  exit.remove();
  content.append(heading(title,detail));
  const buttons=actions(content,left,right,()=>{KioskDialogs.close();accept();},KioskDialogs.close);
  if(!previewOnly)buttons.primary.focus({preventScroll:true});
 }
 function prepare(host,previewOnly=false){
  let timer;
  const title='Готовим заказ к оплате';
  const {content,exit}=dialog(host,'order-prepare',title,{previewOnly,locked:true,onClose:()=>clearTimeout(timer)});
  exit.remove();
  content.append(image('order-spinner'),heading(title,'Проверяем цены и наличие товаров.'));
  if(previewOnly)return;
  timer=setTimeout(()=>{
   show(paymentScreen());
   screenHost.querySelector('[data-name="Окно / Оплата заказа"]')?.animate([
    {opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}
   ],{duration:240,easing:'ease-out'});
  },2000);
 }
 function account(host,terms,masked,previewOnly=false,showGames=false){
  const title='Личный кабинет',discount=!!terms.discount,corporate=terms.limit===100;
  const {content}=dialog(host,'order-account',title,{previewOnly});
  const summary=element('div','account-summary');
  const balance=element('div','account-total');
  balance.append(element('div','',discount?'Ваша скидка':'Ваш баланс'),
   element('strong','',discount?terms.discount+'%':formatKioskNumber(terms.balance)));
  if(!discount)balance.append(image('account-coins'));
  const details=element('div','account-details');
  for(const [label,value] of [
   ['Статус',discount?'Корп 1':corporate?'Корп 2':'Продвинутый'],
   ['Начисление баллов',discount?'Отсутствует':corporate?'5 000 баллов ежемесячно':'10% от суммы чека'],
   ['Списание баллов',discount?'Действует постоянная скидка':corporate?'До 100% суммы чека':'До 15% суммы чека'],
   ['Условия программы лояльности','franklins.ru/loyalty']
  ])details.append(element('strong','',label),element('span','',value));
  summary.append(balance,details);
  content.append(heading(title,masked),summary);
  if(!discount)LuckyGames.attach({host,content,summary,balance,masked,previewOnly,showGames});
  actions(content,'Выйти из аккаунта','Продолжить покупки',()=>logout(),KioskDialogs.close);
 }
 function pointsLabel(action,value){
  const count=formatKioskNumber(value);
  if(kioskLanguage()==='en')return englishText(action+' '+count+' баллов');
  const suffix=new Intl.PluralRules('ru').select(value);
  return action+' '+count+' '+({one:'балл',few:'балла'}[suffix]||'баллов');
 }
 function guest(ctx,points,previewOnly=false){
  const node=ctx.data.nodes.find(n=>n.n==='Лояльность при оплате');
  const box=ctx.els.get(node.id),text=element('div');
  text.append(element('strong','',pointsLabel('Заберите',points)),element('span','','Войдите в аккаунт, чтобы копить или потратить баллы'));
  box.classList.add('order-guest');
  box.replaceChildren(image('cart-discount'),text,image('cart-signin'));
  if(!previewOnly)hit(ctx,node,()=>show('545:26180'),'Войти в программу лояльности');
 }
 function promoBar(ctx,active,previewOnly=false){
  const node=ctx.data.nodes.find(n=>n.n==='Активировать промокод');
  const box=ctx.els.get(node.id),icon=element('span','promo-symbol');
  const suffix=active?'-active':'';
  icon.append(image('promo-ticket'+suffix),image('promo-percent'+suffix));
  box.classList.add('order-promo');
  box.classList.toggle('applied',active);
  box.replaceChildren(icon,element('span','',active?'Промокод активирован':'Ввести промокод'));
  if(active)box.append(element('small','','Убрать'));
  if(previewOnly)return;
  hit(ctx,node,active?()=>confirm('remove',()=>{
   sessionStorage.removeItem('kiosk-promo');
   show(cartScreen());
  }):()=>promo(stage),active?'Убрать промокод':'Ввести промокод');
 }
 const errors={
  invalid:'Код не найден. Проверьте буквы и цифры.',
  used:'Промокод уже использован. Введите другой код.',
  offline:'Не удалось проверить промокод. Попробуйте ещё раз.'
 };
 function promo(host,example){
  const previewOnly=!!example;
  let state=example||'empty',value=state==='empty'?'':'FB2026',timer;
  const title='Введите промокод';
  const {content}=dialog(host,'promo-dialog',title,{
   previewOnly,onClose(){clearTimeout(timer);document.removeEventListener('keydown',keydown);}
  });
  const intro=element('div','promo-intro');
  intro.append(image('promo-art','png'),heading(title));
  const field=element('div','promo-field'),message=element('div','promo-message');
  const input=element('input','promo-value');
  input.placeholder=kioskText('Промокод');
  input.setAttribute('aria-label',input.placeholder);
  input.autocomplete='off';input.spellcheck=false;input.inputMode='none';input.maxLength=18;
  input.oninput=()=>edit(input.value);
  message.setAttribute('role','status');
  field.append(input,message);
  const keys=element('div','promo-keys');
  const back=element('button');
  back.setAttribute('aria-label',kioskText('Стереть'));
  back.onclick=()=>edit(value.slice(0,-1));
  for(const chars of ['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM-']){
   const row=element('div');
   for(const char of chars){
    const key=element('button','',char);
    key.onclick=()=>edit(value+char);
    row.append(key);
   }
   keys.append(row);
  }
  keys.lastChild.append(back);
  content.append(intro,field,keys);
  const {cancel,primary}=actions(content,'В корзину','Применить',KioskDialogs.close,apply);
  function paint(){
   const busy=state==='checking',invalid=state==='invalid'||state==='used';
   input.value=value;
   input.disabled=busy;
   input.setAttribute('aria-invalid',String(invalid));
   message.textContent=kioskText(errors[state]||'');
   for(const key of keys.querySelectorAll('button'))key.disabled=busy;
   back.disabled=busy||!value;
   back.replaceChildren(image(busy?'promo-backspace-disabled':'promo-backspace'));
   cancel.disabled=busy;
   primary.disabled=busy||!value||invalid;
   primary.classList.toggle('checking',busy);
   primary.textContent=kioskText(state==='offline'?'Повторить':'Применить');
   if(busy){
    primary.setAttribute('aria-label',kioskText('Проверка'));
    primary.replaceChildren(element('i'),element('i'),element('i'));
   }else primary.removeAttribute('aria-label');
  }
  function edit(next){
   if(state==='checking')return;
   const cleaned=next.toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,input.maxLength);
   if(value!==cleaned){value=cleaned;state=value?'entered':'empty';}
   paint();
  }
  function apply(){
   if(primary.disabled)return;
   state='checking';paint();
   timer=setTimeout(()=>{
    if(!navigator.onLine)state='offline';
    else if(promoCodes.has(value)){
     sessionStorage.setItem('kiosk-promo',value);
     show(cartScreen());
     return;
    }else state=value==='FB2026'?'used':'invalid';
    paint();
   },1000);
  }
  function keydown(event){
   if(host.inert||event.ctrlKey||event.metaKey||event.altKey)return;
   const key=event.key;
   if(/^[a-z0-9-]$/i.test(key))edit(value+key);
   else if(key==='Backspace')edit(value.slice(0,-1));
   else if(key==='Enter'&&event.target===input)apply();
   else return;
   event.preventDefault();
  }
  paint();
  if(!previewOnly){
   document.addEventListener('keydown',keydown);
   input.focus({preventScroll:true});
  }
 }
 function preview(host,{view,game}){
  if(game){
   mount(screens['525:17215'],host,null);
   if(game==='entry')account(host,{limit:15,balance:1392},'+7 (***) ***-70-80',true,true);
   else LuckyGames.preview(host,game);
   return;
  }
  const terms={
   regular:{limit:15,balance:1392},corporate:{limit:100,balance:5000},discount:{discount:30}
  }[view];
  const catalog=terms||view==='home';
  const ctx=mount(screens[catalog?'525:17215':view==='applied'?'544:25432':'543:25245'],host,null);
  if(terms)account(host,terms,'+7 (***) ***-70-80',true);
  else if(prompts[view])confirm(view,null,host,true);
  else if(view==='prepare')prepare(host,true);
  else if(view==='applied'){
   promoBar(ctx,true,true);
   const main=ctx.data.nodes.find(n=>n.n==='Сумма к оплате'&&n.font?.style==='Black');
   const button=ctx.els.get(main.p);
   button.classList.add('live-cta');
   renderKioskCta(button,'К оплате',fmt(1486),fmt(1586));
   const label=ctx.data.nodes.find(n=>n.text?.startsWith('Списать '));
   ctx.els.get(label.id).textContent=pointsLabel('Списать',223);
  }else promo(host,view);
 }
 function guestPreview(ctx){guest(ctx,79,true);promoBar(ctx,false,true);}
 return {actions,heading,confirm,prepare,account,guest,promoBar,pointsLabel,previews,preview,guestPreview};
})();
