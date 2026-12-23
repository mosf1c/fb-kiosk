'use strict';

function startCombo(product,item=null){
 const saved=item?.combo;
 const choices=product.combo.map((step,i)=>step.options[saved?.choices[i]]?saved.choices[i]:step.defaultIndex);
 comboState={
  product,choices,quantity:item?.quantity||1,scroll:0,
  items:product.combo.map((_,i)=>structuredClone(saved?.items?.[i]??null)),
  returnTo:screens[currentId]?.name.includes('Корзина')?currentId:catalogHome()
 };
 show(ComboUI.main);
}

const ComboUI=(()=>{
 const main='939:46778',many='941:57314',replacement='939:46857',manyReplacements='942:57408';
 const resolve=id=>['K-030','539:24569','525:18670','539:24649','897:44173'].includes(id)?main:id;
 const icon=src=>{const img=element('img');img.src=src;img.alt='';img.draggable=false;return img;};
 const money=n=>n?(n>0?'+':'')+fmt(n):'';
 function button(cls,text,action,src){
  const b=element('button',cls,text);
  if(src)b.append(icon(src));
  b.onclick=action;
  return b;
 }
 function closeButton(action){
  const b=button('bundle-close',undefined,action,'assets/combo-close.svg');
  b.setAttribute('aria-label',kioskText('Закрыть'));
  return b;
 }
 function subtitle(id){
  if(id==='P050')return 'Основа, закуска, напиток и десерт';
  if(id==='P056')return 'Ролл, закуска и напиток';
  if(id==='P058')return 'Закуски и напиток';
  if(id==='P059'||id==='P060')return 'Снэк бокс и напиток';
  return 'Бургер, закуска и напиток';
 }
 function component(option){
  const model=products.find(p=>p.id===option.productId);
  const variant=model?.variants.find(v=>v.id===option.variantId);
  return {model,variant};
 }
 function separatePrice(state){
  let total=0;
  for(const [i,step] of state.product.combo.entries()){
   const option=step.options[state.choices[i]],{variant}=component(option);
   // No separate menu price for a box, Kinder egg or a combo-only portion.
   if(!variant||/Наггетсы 4|\+ соус/.test(option.name))return 0;
   total+=variant.price+(state.items[i]?.extraPrice||0);
  }
  return total;
 }
 function submit(state){
  const {product,choices,items,quantity,returnTo}=state;
  const item={kind:'combo',productId:product.id,name:product.name,image:product.image,
   price:comboPrice(),quantity,combo:structuredClone({choices,items})};
  item.description=KioskComposition.itemLines(item,products).map(line=>line.text).join('\n');
  addItem(item);
  comboState=null;
  show(returnTo);
 }
 function edit(state,i,model,variant,option){
  state.step=i;
  editingCombo=true;
  const selected={...variant,name:option.name,image:option.image,label:''};
  openProduct({...model,name:option.name,variants:[selected],image:option.image},
   {config:state.items[i]?.config},'combo','add');
 }
 function makeRow(state,i,open){
  const step=state.product.combo[i],option=step.options[state.choices[i]],item=state.items[i];
  const {model,variant}=component(option);
  const row=element('article','bundle-row'),photo=icon(option.image);
  photo.className='bundle-photo';
  const info=button('bundle-info','i',()=>KioskDialogs.facts(screenHost,[{...variant,name:option.name}],0));
  info.disabled=!variant?.nutrition||/Наггетсы 4|\+ соус/.test(option.name);
  info.setAttribute('aria-label',kioskText('Информация о товаре')+' · '+kioskText(option.name));
  const body=element('div','bundle-body'),details=element('div','bundle-details');
  details.append(element('div','bundle-name',option.rowName||option.name));
  const groups=item?KioskComposition.groupsForItem(item,products).filter(g=>g.key!=='size'):[];
  if(groups.length){
   const lines=element('div','bundle-lines');
   for(const g of groups)lines.append(element('div',g.key==='remove'?'bundle-removed':'',KioskComposition.plainText([g])));
   details.append(lines);
  }
  const extra=option.extra+(item?.extraPrice||0);
  if(extra)details.append(element('div','bundle-extra',money(extra)));
  body.append(details);
  const actions=element('div','bundle-actions');
  if(step.options.length>1||step.demoSwap)actions.append(button('bundle-swap','Заменить',()=>open(i),'assets/combo-arrow.svg'));
  if((model?.modifiers.length&&variant)||option.demoEdit){
   actions.append(button('bundle-edit','Изменить состав',()=>edit(state,i,model,variant,option),'assets/combo-edit.svg'));
  }
  if(actions.childElementCount)body.append(actions);
  row.append(photo,info,body);
  return row;
 }
 function footer(state,demo){
  const bar=element('div','bundle-footer'),counter=element('div','bundle-count');
  const back=button('bundle-back','Назад',closeScreen,'assets/icon0.svg');
  const minus=button('',undefined,()=>change(-1),'assets/icon6.svg');
  const plus=button('',undefined,()=>change(1),'assets/icon3.svg');
  const number=element('span'),add=button('bundle-add',undefined,()=>submit(state));
  minus.setAttribute('aria-label',kioskText('Уменьшить количество товара'));
  plus.setAttribute('aria-label',kioskText('Увеличить количество товара'));
  function update(){
   number.textContent=state.quantity;
   minus.disabled=state.quantity<=1;plus.disabled=state.quantity>=99;
   const total=demo?796:comboPrice()*state.quantity;
   const previous=demo?884:separatePrice(state)*state.quantity;
   renderKioskCta(add,'Добавить за',fmt(total),previous>total?fmt(previous):null);
  }
  function change(delta){
   state.quantity=Math.max(1,Math.min(99,state.quantity+delta));
   update();
   number.getAnimations().forEach(a=>a.cancel());
   number.animate([{transform:'scale(1)'},{transform:'scale('+(delta>0?1.1:.9)+')',offset:150/350},{transform:'scale(1)'}],{duration:350,easing:'ease-in-out'});
  }
  update();counter.append(minus,number,plus);bar.append(back,counter,add);
  return bar;
 }
 function picker(root,state,index,demo){
  const {name,options}=state.product.combo[index];
  const titles={Основа:'Выберите основу',Закуска:'Выберите закуску',Напиток:'Выберите напиток'};
  const overlay=element('div','bundle-overlay'),dialog=element('section','bundle-picker');
  const title=element('div','bundle-title',titles[name]);
  dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
  dialog.setAttribute('aria-label',title.textContent);
  const surface=root.firstElementChild;
  surface.inert=true;
  const dismiss=()=>{overlay.remove();surface.inert=false;};
  let choice=state.choices[index];
  function confirm(){
   if(choice===state.choices[index])return dismiss();
   state.choices[index]=choice;
   state.items[index]=null;
   show(main);
  }
  const actions=element('div','bundle-confirm'),ok=button('bundle-accept',undefined,confirm);
  actions.append(button('bundle-cancel','Отмена',dismiss),ok);
  const area=element('div','bundle-options'),grid=element('div','bundle-grid');
  if(state.product.category==='Завтраки'&&name==='Основа')grid.classList.add('long-titles');
  function select(n){
   choice=n;
   [...grid.children].forEach((el,j)=>el.setAttribute('aria-pressed',String(j===n)));
   renderKioskCta(ok,'Продолжить',money(options[n].extra));
  }
  options.forEach((option,n)=>{
   const card=button('bundle-choice',undefined,()=>select(n));
   card.append(icon(option.image),element('span','bundle-option-name',option.name),
    element('span','bundle-option-price',money(option.extra)));
   grid.append(card);
  });
  select(choice);
  const rail=element('div','bundle-rail'),thumb=element('div','bundle-thumb');
  rail.append(thumb);
  area.append(grid);
  dialog.append(title,closeButton(dismiss),area,rail,actions);
  overlay.append(dialog);root.append(overlay);
  KioskDialogs.scrollList(area,rail);
  if(!rail.hidden){
   const selected=grid.children[choice];
   if(!demo&&selected.offsetTop+selected.offsetHeight>area.clientHeight){
    area.scrollTop=selected.offsetTop-(area.clientHeight-selected.offsetHeight)/2;
   }
   area.onscroll();
  }
  if(!demo)ok.focus({preventScroll:true});
  dialog.onkeydown=e=>{if(e.key==='Escape')dismiss();};
 }
 // Fixed Figma examples are isolated from the editable menu and cart.
 function example(id){
  const option=(name,image,extra=0)=>({name,image,extra});
  const drinks=[
   option('Фирменный чай','assets/menu-2e6f37e6e11f747c.png'),
   option('Клубничный холодный чай','assets/menu-61fc8b919d1ad251.png',19),
   option('Лимонад Пряная мята','assets/menu-a7eb2b3a1a3feb27.png',40),
   option('Мохито Лимонад малина','assets/menu-a011c101a3122984.png',40),
   option('Айс Капучино','assets/menu-8a71f1cb20a6e769.png',40),
   option('Эвервесс Кола','assets/menu-ecae1c0b927b76e5.png'),
   option('Фрустайл Апельсин','assets/menu-072.png',40),
   option('Фрустайл Лимон-Лайм','assets/menu-0edf08cb0ea8895e.png',40),
   option('Чай Липтон','assets/menu-c556262c798d7de1.png')
  ];
  drinks[1].rowName='Фирменный клубничный чай';
  const sample=(name,image)=>({demoSwap:true,options:[{...option(name,image),demoEdit:true}]});
  const combo=[sample('Праймбургер','assets/menu-99e546bc18ee237a.png'),
   sample('Картошка фри мал.','assets/menu-044.png'),
   {name:'Напиток',options:id===manyReplacements?drinks:drinks.slice(0,3)}];
  const group=(key,label,...names)=>({key,label,options:names.map(name=>({name,quantity:1}))});
  const burger={extraPrice:177,modifierGroups:[group('add','Добавить','Бекон','Сыр x 2'),
   group('sauce','Соусы','Кетчуп','Чипотле'),group('remove','Убрать','Маринованные огурцы')]};
  const state={product:{name:'Прайм комбо',combo},quantity:1,choices:[0,0,1],items:[burger],scroll:0};
  if(id===many){
   combo.push({demoSwap:true,options:[option('Соус кетчуп','assets/menu-f6f279e08e86a542.png')]});
   state.choices.push(0);
   state.items=[];
   state.product.subtitle='Бургер, закуска, напиток и соус';
  }
  return state;
 }
 function render(host,id,demo){
  const state=demo?example(id):comboState;
  const root=element('section','bundle'),surface=element('div','bundle-surface');
  root.dataset.id=id;
  const list=element('div','bundle-list'),header=element('div','bundle-header');
  header.append(element('div','bundle-title',state.product.name),
   element('div','bundle-subtitle',state.product.subtitle||subtitle(state.product.id)),closeButton(closeScreen));
  const rows=element('div','bundle-rows');
  state.product.combo.forEach((step,i)=>{
   if(!step.omitted)rows.append(makeRow(state,i,index=>picker(root,state,index,false)));
  });
  list.append(rows);
  surface.append(header,list,footer(state,demo));root.append(surface);host.append(root);
  list.scrollTop=state.scroll;
  list.onscroll=()=>state.scroll=list.scrollTop;
  KioskDialogs.scrollList(list);
  if(demo){
   if(id===replacement||id===manyReplacements)picker(root,state,2,true);
   // Allow scrolling without opening another screen or changing a real order.
   root.classList.add('bundle-preview');
   for(const control of root.querySelectorAll('button'))control.inert=true;
  }
 }
 return {main,resolve,render};
})();
