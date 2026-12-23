'use strict';
const Upsell=(()=>{
 const offers={
  drinks:{title:'Добавить напиток?',ids:['P063','P064','P065','P069','P066','P074','P067','P068','P075']},
  snacks:{title:'Добавить закуску?',ids:['P034','P035','P036','P037']},
  sauces:{title:'Добавить соус?',ids:['P088','P087','P084','P086','P085','P089']}
 };
 const previews=[
  {id:'950:63707',name:'K-013 / Каталог / Апсейл / Напитки',upsell:'drinks'},
  {id:'K-013-snacks',name:'K-013 / Каталог / Апсейл / Закуски',upsell:'snacks'},
  {id:'950:63525',name:'K-013 / Каталог / Апсейл / Соусы',upsell:'sauces'}
 ];
 function afterProduct(id){
  const product=products.find(p=>p.id===id);
  const category=product?.category.split(' / ')[0];
  if(category==='Бургеры'||product?.upsell==='burger')openOffer(screenHost,'drinks');
  if(category==='Закуски'||category==='Картошка')openOffer(screenHost,'sauces');
 }
 function snapshot({product,variant,quantity}){
  const config={size:0,quantity,counts:{},excluded:{}};
  const modifierGroups=KioskComposition.productGroups(product,config,variant);
  return {kind:'product',productId:product.id,variantId:variant.id,name:variant.name,image:variant.image,
   quantity,price:variant.price,basePrice:variant.price,extraPrice:0,config,modifierGroups,
   description:KioskComposition.plainText(modifierGroups)};
 }
 function openOffer(host,type,demo=false){
  const {title,ids}=offers[type];
  // Each dialog owns its pending quantities. Closing or resetting discards only this selection.
  const entries=ids.map(id=>products.find(p=>p.id===id))
   .filter(p=>p?.variants.length&&p.status!=='Неактивен')
   .map(product=>({product,variant:product.variants[0],quantity:demo&&product.id==='P064'?1:0}));
  const {panel,content,exit}=KioskDialogs.open(host,'upsell',title,{locked:true,previewOnly:demo});
  panel.dataset.offer=type;
  const list=element('div','upsell-list'),grid=element('div','upsell-grid');
  const submit=element('button','upsell-submit'),rail=element('div','upsell-rail');
  rail.append(element('div'));
  list.append(grid);
  content.append(element('div','upsell-heading',title),list,submit);
  panel.append(rail);
  function update(){
   const total=entries.reduce((sum,e)=>sum+e.quantity*e.variant.price,0);
   submit.classList.toggle('has-items',total>0);
   renderKioskCta(submit,total?'Добавить за':'Пропустить',total?fmt(total):null);
  }
  function finish(commit){
   if(demo||!panel.isConnected)return;
   const selected=commit?entries.filter(e=>e.quantity):[];
   KioskDialogs.close();
   if(selected.length){
    selected.forEach(entry=>addItem(snapshot(entry)));
    show(catalogHome());
   }
   if(type==='drinks')openOffer(host,'snacks');
   if(type==='snacks'&&selected.length)openOffer(host,'sauces');
  }
  for(const entry of entries){
   const {variant}=entry;
   const label=variant.name.replace(/^Соус /,'').replace('Мохито Лимонад','Мохито')
    .replace(/ 0,5 л$/,'').replace('Вода Аква Минерале без газа','Вода без газа 0,5 л');
   const card=element('article','upsell-card'),photo=element('img');
   photo.src=variant.image;photo.alt='';photo.draggable=false;
   const price=element('div','upsell-price'),add=element('button','upsell-add','Добавить');
   const count=element('div','upsell-counter'),number=element('span');
   const minus=element('button'),plus=element('button');
   minus.setAttribute('aria-label',formatKioskText('Уменьшить '+variant.name));
   plus.setAttribute('aria-label',formatKioskText('Увеличить '+variant.name));
   add.setAttribute('aria-label',kioskText('Добавить')+' · '+kioskText(variant.name));
   count.append(minus,number,plus);
   card.append(photo,element('div','upsell-name',label),price,add,count);
   function paint(delta=0){
    const q=entry.quantity;
    add.hidden=q>0;count.hidden=q===0;plus.disabled=q>=99;
    number.textContent=String(q);
    price.textContent=fmt(variant.price*Math.max(1,q));
    if(!delta)return;
    for(const node of [photo,number]){
     node.getAnimations().forEach(a=>a.cancel());
     node.animate([{transform:'scale(1)'},{transform:delta>0?'scale(1.1)':'scale(.9)',offset:150/350},
      {transform:'scale(1)'}],{duration:350,easing:'ease-in-out'});
    }
    update();
   }
   if(!demo)card.onclick=event=>{
    if(entry.quantity&&event.target!==minus&&event.target!==plus)return;
    const delta=event.target===minus?-1:1;
    if(entry.quantity+delta>99)return;
    entry.quantity+=delta;
    paint(delta);
   };
   paint();
   grid.append(card);
  }
  update();
  if(demo){
   panel.parentElement.inert=false;
   for(const button of panel.querySelectorAll('button'))button.inert=true;
  }else{
   submit.onclick=()=>finish(true);
   exit.onclick=()=>finish(false);
   panel.onkeydown=e=>{if(e.key==='Escape')finish(false);};
  }
  KioskDialogs.scrollList(list,rail);
 }
 return {afterProduct,previews,preview:(host,item)=>openOffer(host,item.upsell,true)};
})();
