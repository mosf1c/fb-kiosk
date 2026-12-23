const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const products=require('./draft-data/products.json'),screens=require('./draft-data/screens.json');
const sessionValues=new Map(),localValues=new Map();const storage=values=>({getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)});
const ctx={sessionStorage:storage(sessionValues),localStorage:storage(localValues),structuredClone,phone:'',show(){},mountCatalog(){},addEventListener(){},setTimeout,clearTimeout,console,cart:[],editIndex:null,fetch:async url=>({json:async()=>url.includes('products')?products:url.includes('screens')?screens:[]}),route(){},save(){}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('ui-cta.js','utf8').split('window.renderKioskCta=')[0],ctx);vm.runInContext(fs.readFileSync('cart-composition.js','utf8'),ctx);vm.runInContext(fs.readFileSync('cart-extras.js','utf8'),ctx);vm.runInContext(fs.readFileSync('kiosk.js','utf8').match(/^const total=.*;$/m)[0],ctx);vm.runInContext(fs.readFileSync('kiosk-live.js','utf8'),ctx);
(async()=>{await new Promise(r=>setImmediate(r));
 assert.equal(products.length,115);assert.equal(products.filter(p=>p.combo).length,13);for(const p of products){assert.ok(fs.existsSync(p.image),p.name);for(const v of p.variants){assert.ok(fs.existsSync(v.image),v.name);assert.ok(Number.isFinite(v.price));}for(const m of p.modifiers)assert.ok(fs.existsSync(m.image),m.name);for(const step of p.combo||[])for(const o of step.options){assert.ok(fs.existsSync(o.image),o.name);assert.ok(Number.isFinite(o.extra));}}
 const unresolved=vm.runInContext("[...new Set(Object.values(screens).filter(s=>s.name.startsWith('Раздел /')).flatMap(s=>s.nodes.filter(n=>n.w===232&&n.t==='INSTANCE').map(n=>n.n)))].filter(n=>!findProduct(n))",Object.assign(ctx,{screens}));assert.deepEqual([...unresolved],[]);
 for(const section of Object.values(screens).filter(s=>s.name.startsWith('Раздел /')))for(const node of section.nodes.filter(n=>n.im))assert.ok(typeof node.im.src==='string'&&fs.existsSync(node.im.src),'Missing catalog photo: '+section.name+' / '+node.id);
 assert.equal(vm.runInContext("typeof productRoute('Киндер комбо')",ctx),'function');const kinder=products.find(p=>p.id==='P050');assert.equal(kinder.variants.length,1);assert.equal(kinder.modifiers.length,0);assert.ok(kinder.description);assert.deepEqual(kinder.combo.map(step=>step.options[step.defaultIndex].name),['Гамбургер','Картошка мини','Чай 0,3 л','Яйцо Kinder']);
 for(const [index,expected] of [499,583,543].entries()){
  ctx.comboInput={product:kinder,choices:[index,0,0,0],items:[],quantity:1};
  assert.equal(vm.runInContext('comboState=comboInput;comboPrice()',ctx),expected);
 }
 for(const [id,price]of [['P061',350],['P062',250]]){const offer=products.find(p=>p.id===id);assert.equal(offer.status,'Активен');assert.equal(offer.price,price);assert.equal(offer.variants.length,1);assert.equal(offer.modifiers.length,0);assert.equal(vm.runInContext(`typeof productRoute('${offer.name}')`,ctx),'function');assert.equal(vm.runInContext(`canCustomizeProduct(products.find(p=>p.id==='${id}'))`,ctx),false);}
 const sectionCards=id=>screens[id].nodes.filter(n=>n.w===232&&n.t==='INSTANCE').map(n=>n.n);for(const [id,price]of [['P095',399],['P096',499]]){const p=products.find(p=>p.id===id);assert.equal(p.price,price);assert.equal(p.variants.length,1);assert.deepEqual(p.modifiers.map(m=>[m.group,m.name]),[['remove','Огурец'],['remove','Томат'],['remove','Лук']]);for(const section of ['534:5853','534:5863'])assert.equal(sectionCards(section).filter(name=>name===p.name).length,1);}
 const truffle=products.find(p=>p.id==='P106');assert.equal(truffle.name,'Картошка Трюфель');assert.equal(truffle.price,299);assert.equal(truffle.variants[0].price,299);for(const id of ['534:5853','534:5949'])assert.equal(sectionCards(id).filter(name=>name===truffle.name).length,1);assert.equal(vm.runInContext("typeof productRoute('Картошка Трюфель')",ctx),'function');
 for(const [id,price]of [['P065',229],['P066',229],['P067',229],['P068',229],['P069',229],['P070',229],['P071',159],['P072',159],['P073',159],['P081',99],['P091',19],['P103',59],['P104',79],['P105',79]])assert.equal(products.find(p=>p.id===id).price,price);
 const beer=products.filter(p=>p.category==='Пиво');assert.deepEqual(beer.map(p=>p.price),[199,209,209,299,219,199]);assert.equal(sectionCards('catalog:beer').length,6);assert.ok(beer.every(p=>p.variants.length===1&&p.modifiers.length===0));
 for(const id of ['P103','P105']){const p=products.find(p=>p.id===id);assert.equal(p.variants.length,1);assert.ok(sectionCards('534:6038').includes(p.name));}assert.equal(sectionCards('534:6038').length,5);
 const breakfast=products.filter(p=>p.category==='Завтраки');
 assert.deepEqual(sectionCards('catalog:breakfast'),breakfast.map(p=>p.name));
 assert.deepEqual(breakfast.map(p=>p.variants.map(v=>v.price)),[[89],[99],[139],[349],[169],[109,209],[219,419],[259],[319]]);
 for(const section of Object.values(screens).filter(s=>s.name.startsWith('Раздел /')&&s.id!=='catalog:breakfast'))
  assert.ok(!sectionCards(section.id).some(name=>breakfast.some(p=>p.name===name)));
 const lemon=products.find(p=>p.id==='P082').modifiers.find(m=>m.id==='add:лимон');assert.equal(lemon.price,10);assert.equal(lemon.max,5);assert.ok(!products.find(p=>p.id==='P063').modifiers.some(m=>m.id==='add:лимон'));
 for(const id of ['P001','P002','P033']){const p=products.find(p=>p.id===id);assert.equal(p.badge,'—');assert.ok(!sectionCards('534:5853').includes(p.name));}
 assert.deepEqual(products.find(p=>p.id==='P003').variants.map(v=>v.id),['P003-0']);ctx.savedFrank={productId:'P003',variantId:'P011-0',name:'Франкбургер XXL',price:399,quantity:2,config:{size:1,excluded:{'remove:томат':true}}};vm.runInContext('restoreCartItem(savedFrank)',ctx);assert.equal(ctx.savedFrank.productId,'P011');assert.equal(ctx.savedFrank.config.size,0);assert.equal(ctx.savedFrank.price,399);assert.equal(ctx.savedFrank.quantity,2);assert.equal(ctx.savedFrank.config.excluded['remove:томат'],true);
 for(const combo of products.filter(p=>p.combo)){
  assert.ok(combo.combo.every(step=>step.options[step.defaultIndex].extra===0));
  if(combo===kinder)continue;
  if(combo.category==='Завтраки'){
   const drink=combo.combo.at(-1);
   assert.deepEqual(drink.options.map(o=>[o.variantId,o.extra]),[['P078-0',0],['P079-0',40]]);
   const base=combo.combo.map(step=>step.options[step.defaultIndex].variantId);
   assert.deepEqual(base,combo.id==='P114'?['P107-0','P112-0','P078-0']:['P113-0','P078-0']);
   if(combo.id==='P115')assert.equal(combo.combo[0].options.length,1);
   ctx.comboInput={product:combo,choices:combo.id==='P114'?[1,1,1]:[0,1],items:[]};
   assert.equal(vm.runInContext('comboState=comboInput;comboPrice()',ctx),combo.id==='P114'?409:359);
   continue;
  }
  const drinks=combo.combo.find(step=>step.name==='Напиток').options;
  for(const id of ['P072','P073'])for(const [size,variant]of products.find(p=>p.id===id).variants.entries()){
   const matches=drinks.filter(o=>o.productId===id&&o.variantId===variant.id);assert.equal(matches.length,1,combo.name+' / '+variant.name);const option=matches[0],cola=drinks.find(o=>o.productId==='P071'&&o.variantId==='P071-'+size);
   assert.equal(option.extra,cola.extra);assert.equal(option.image,variant.image);
   ctx.comboInput={product:combo,choices:[0,0,drinks.indexOf(cola)],items:[null,null,null],quantity:1};vm.runInContext('comboState=comboInput',ctx);const colaTotal=vm.runInContext('comboPrice()',ctx);
   ctx.comboInput.choices[2]=drinks.indexOf(option);assert.equal(vm.runInContext('comboPrice()',ctx),colaTotal,'Matching drink sizes must have the same combo total');
  }
  for(const step of combo.combo.filter(step=>step.name!=='Напиток'))for(const option of step.options)assert.ok(!/\s\d+$/.test(option.name),'Snack count needs шт.: '+option.name);
 }
 const item={name:'Праймбургер XXL',price:629,quantity:2,config:{size:1,quantity:2,counts:{cheese:2}}};ctx.input=item;vm.runInContext('addItem(input)',ctx);item.price=1;item.config.counts.cheese=0;assert.equal(ctx.cart[0].price,629);assert.equal(ctx.cart[0].config.counts.cheese,2);assert.equal(vm.runInContext('total()',ctx),1258);
 ctx.editIndex=0;ctx.input={name:'Праймбургер',price:464,quantity:3,config:{quantity:3,counts:{cheese:1}}};vm.runInContext('addItem(input)',ctx);assert.equal(ctx.cart.length,1);assert.equal(vm.runInContext('total()',ctx),1392);
 const roundTrip=JSON.parse(JSON.stringify(ctx.cart));ctx.cart=roundTrip;assert.equal(vm.runInContext('total()',ctx),1392);
 vm.runInContext("comboState={product:products.find(p=>p.id==='P052'),choices:[1,1,2],items:[{extraPrice:65},null,null],quantity:2}",ctx);assert.equal(vm.runInContext('comboPrice()',ctx),864);assert.equal(vm.runInContext('comboPrice()*comboState.quantity',ctx),1728);
 vm.runInContext("setCartExtra('napkin',2);setCartExtra('gloves',1)",ctx);assert.equal(ctx.cart.length,1);assert.equal(vm.runInContext('total()',ctx),1441);assert.equal(vm.runInContext('cartQuantity()',ctx),6);
 vm.runInContext("setOrderServing('takeaway');setCartExtra('bag',1)",ctx);assert.equal(vm.runInContext('total()',ctx),1466);assert.equal(vm.runInContext('cartExtraOptions().length',ctx),3);assert.equal(vm.runInContext("cartExtraOptions().find(p=>p.id==='bag').name",ctx),'Пакет с ручками');assert.equal(vm.runInContext("cartExtraOptions().find(p=>p.id==='bag').price",ctx),25);
 vm.runInContext("setCartExtra('bag',200)",ctx);assert.equal(vm.runInContext('cartExtras.bag',ctx),99);assert.equal(vm.runInContext('total()',ctx),3916);
 vm.runInContext("setOrderServing('tray')",ctx);assert.equal(vm.runInContext('cartExtras.bag',ctx),0);assert.equal(vm.runInContext('total()',ctx),1441);assert.equal(vm.runInContext('cartExtraOptions().length',ctx),2);
 assert.deepEqual(JSON.parse(localValues.get('kiosk-draft-extras')),{napkin:2,gloves:1,bag:0});
 vm.runInContext('clearCartExtras()',ctx);assert.equal(vm.runInContext('total()',ctx),1392);assert.equal(ctx.cart.length,1);
 ctx.cart=[];vm.runInContext("setCartExtra('napkin',1)",ctx);assert.equal(vm.runInContext('total()',ctx),15);assert.equal(vm.runInContext('hasCartItems()',ctx),true);vm.runInContext('clearCartExtras()',ctx);assert.equal(vm.runInContext('hasCartItems()',ctx),false);
 const composition=JSON.parse(vm.runInContext("JSON.stringify(KioskComposition.itemLines({productId:'P007',name:'Праймбургер',config:{size:0,counts:{'add:сыр':5,'add:бекон':1,'sauce:кетчуп':1,'sauce:чипотле':1},excluded:{'remove:маринованныйогурец':true}}},products))",ctx));assert.deepEqual(composition,[{text:'Добавить: Сыр × 5, Бекон',removed:false},{text:'Соусы: Кетчуп, Чипотле',removed:false},{text:'Убрать: Маринованный огурец',removed:true}]);
 const comboLines=JSON.parse(vm.runInContext("JSON.stringify(KioskComposition.itemLines({kind:'combo',productId:'P052',combo:{choices:[0,0,0],items:[null,null,null]}},products))",ctx));assert.deepEqual(comboLines.map(line=>line.text),['Праймбургер','Картошка мини','Кола 0,4']);assert.ok(comboLines.every(line=>!line.text.includes(':')));
 ctx.input={name:'Quantity limit',price:10,quantity:199,config:{counts:{'add:сыр':5}}};vm.runInContext('addItem(input)',ctx);assert.equal(ctx.cart.at(-1).quantity,99);assert.equal(ctx.cart.at(-1).config.counts['add:сыр'],5);
 for(const id of ['545:26180','551:10748','551:10981','551:11214','563:10725','580:17988','580:19408']){const modal=vm.runInContext(`modalScreenData('${id}')`,ctx);assert.ok(modal.nodes.some(n=>n.n==='Подложка / Затемнение'));assert.ok(modal.nodes.some(n=>n.n.startsWith('Окно /')));assert.ok(!modal.nodes.some(n=>n.n==='Фон / Каталог'||n.ref==='catalog'),'A modal must never bring its own catalog background');}
 const cartView={name:'live cart',scrollTop:400},paymentView={name:'payment over cart'};ctx.screenHost={childNodes:[cartView]};ctx.currentId='543:25245';ctx.element=()=>({children:[],append(...nodes){this.children.push(...nodes);}});
 const paymentFrame=vm.runInContext("prepareModalFrame('580:19408')",ctx);assert.equal(paymentFrame.originId,'543:25245');assert.equal(paymentFrame.background.children[0],cartView);assert.ok(paymentFrame.background.inert);
 ctx.currentId='580:19408';ctx.screenHost.childNodes=[paymentView];const authFrame=vm.runInContext("prepareModalFrame('545:26180')",ctx);assert.equal(authFrame.background.children[0],paymentView);
 assert.equal(vm.runInContext("prepareModalFrame('551:10981')",ctx),authFrame);assert.equal(vm.runInContext("prepareModalFrame('580:17988')",ctx),paymentFrame);assert.equal(vm.runInContext('modalFrames.length',ctx),1);
 vm.runInContext("prepareModalFrame('543:25245')",ctx);assert.equal(vm.runInContext('modalFrames.length',ctx),0);
 // Sidebar starts in its actual scroll position without animating the exported expanded state.
 vm.runInContext(fs.readFileSync('kiosk.js','utf8').match(/^const categoryY=.*;$/m)[0],ctx);ctx.requestedCategory=null;ctx.burgersExpanded=false;
 const source=screens['520:12155'],root=source.nodes.find(n=>n.n==='Sidebar'),ids=new Set([root.id]);for(const n of source.nodes)if(ids.has(n.p))ids.add(n.id);const nodes=source.nodes.filter(n=>ids.has(n.id));
 const sidebar={data:{name:'Sidebar',id:root.id,nodes},map:new Map(nodes.map(n=>[n.id,n])),els:new Map(nodes.map(n=>[n.id,{style:{},querySelector:()=>null}]))},listeners=new Map();
 const scroll={scrollTop:0,scrollHeight:Object.values(screens).filter(d=>d.name.startsWith('Раздел /')).reduce((h,d)=>h+d.nodes[0].h,0),clientHeight:1390,addEventListener:(name,fn)=>listeners.set(name,fn)};
 ctx.document={querySelector:()=>scroll};ctx.parentNode=(context,n)=>context.map.get(n.p)||n;ctx.hit=()=>{};ctx.sidebar=sidebar;
 vm.runInContext('wireCatalog(sidebar)',ctx);const sub=nodes.find(n=>n.n==='Подкатегории / Выбор раздела');assert.equal(sidebar.els.get(sub.id).style.height,'0px');assert.equal(sidebar.els.get(sub.id).style.transition,'none');
 scroll.scrollTop=vm.runInContext("categoryY['Фирменные']",ctx);listeners.get('scroll')();assert.equal(sidebar.els.get(sub.id).style.height,'350px');assert.notEqual(sidebar.els.get(sub.id).style.transition,'none');
 const drinkSub=nodes.find(n=>n.n==='Подкатегории / Напитки');for(const category of ['Горячие','Холодные']){scroll.scrollTop=vm.runInContext(`categoryY['${category}']`,ctx);listeners.get('scroll')();assert.equal(sidebar.els.get(drinkSub.id).style.height,'140px');assert.equal(sidebar.els.get(sub.id).style.height,'0px');}scroll.scrollTop=vm.runInContext("categoryY['САЛАТЫ']",ctx);listeners.get('scroll')();assert.equal(sidebar.els.get(drinkSub.id).style.height,'0px');
 const sectionOrder=JSON.parse(fs.readFileSync('kiosk.js','utf8').match(/^const sections=(.*);$/m)[1]);assert.deepEqual(sectionOrder.map(([id])=>screens[id].name),['Раздел / Новинки','Раздел / Фирменные','Раздел / С курицей и рыбой','Раздел / Стандартные','Раздел / Джуниор','Раздел / Special','Раздел / Комбо','Раздел / Акции','Раздел / Роллы','Раздел / Картошка','Раздел / Закуски','Раздел / Напитки / Холодные','Раздел / Напитки / Горячие','Раздел / Салаты','Раздел / Пиво','Раздел / Соусы','Раздел / Разное','Раздел / Завтраки']);
 assert.deepEqual(sectionCards('catalog:drinks-hot'),['Американо','Эспрессо','Капучино','Латте','Чай']);assert.equal(sectionCards('534:5993').length,15);assert.equal(screens['534:5993'].nodes.find(n=>n.fs===36).text,'Холодные напитки');assert.equal(screens['catalog:drinks-hot'].nodes.find(n=>n.fs===36).text,'Горячие напитки');assert.equal(vm.runInContext("categoryY['НАПИТКИ']===categoryY['Холодные']",ctx),true);assert.ok(sectionCards('534:5993').includes('Фирменный чай'));assert.equal(products.find(p=>p.id==='P015').name,'Pikador Бургер');assert.equal(products.find(p=>p.id==='P015').icons,'Сыр, Курица');
 console.log('PASS: requested category order, hot/cold drink membership and sidebar expansion; Pikador name and chicken icon.');
 const makeNode=(cls='',text='')=>{const classes=new Set(cls.split(' ').filter(Boolean)),node={style:{},textContent:text,children:[],classList:{add:(...names)=>names.forEach(n=>classes.add(n)),remove:(...names)=>names.forEach(n=>classes.delete(n)),contains:n=>classes.has(n)},append(...children){for(const child of children){if(child.parentElement)child.parentElement.children=child.parentElement.children.filter(n=>n!==child);node.children.push(child);child.parentElement=node;}},replaceChildren(...children){for(const child of node.children)child.parentElement=null;node.children=[];node.append(...children);}};return node;};
 ctx.element=(tag,cls,text)=>makeNode(cls,text);ctx.phone='9999999980';sessionValues.set('kiosk-authorized','yes');
 for(const [id,right]of [['544:25432','0px'],['525:15907','32px'],['525:17215','32px']]){
  const data=screens[id],header={data,map:new Map(data.nodes.map(n=>[n.id,n])),els:new Map(data.nodes.map(n=>[n.id,makeNode()]))};ctx.currentId=id;ctx.header=header;
  vm.runInContext('paintAccount(header)',ctx);const label=data.nodes.find(n=>n.text==='Программа лояльности'||n.text?.startsWith('+7 (***)')),button=header.els.get(label.p);
  assert.equal(button.style.width,'max-content');assert.equal(button.style.left,'auto');assert.equal(button.style.right,right);assert.equal(button.children[0].textContent,'+7 (***) ***-99-80');assert.ok(button.children[1].classList.contains('account-live-balance'));
 }
 vm.runInContext(fs.readFileSync('kiosk.js','utf8').split('function fitTextControl(ctx,n){')[1].split('function hit(ctx,')[0].replace(/^/,'function fitTextControl(ctx,n){'),ctx);
 const buttonNode=screens['544:25432'].nodes.find(n=>n.id==='544:25440'),buttonChildren=screens['544:25432'].nodes.filter(n=>n.p===buttonNode.id),control=makeNode();
 const controls={data:{name:'Cart'},children:new Map([[buttonNode.id,buttonChildren]]),els:new Map([[buttonNode.id,control],...buttonChildren.map(n=>[n.id,makeNode('',n.text)] )])};for(const child of buttonChildren)control.append(controls.els.get(child.id));ctx.controls=controls;ctx.controlNode=buttonNode;
 vm.runInContext('fitTextControl(controls,controlNode)',ctx);assert.equal(control.style.width,'max-content');assert.equal(control.style.padding,'0 32px 0 24px');assert.equal(control.style.gap,'16px');const buttonLabel=controls.els.get(buttonChildren.find(n=>n.text).id);assert.equal(buttonLabel.style.whiteSpace,'nowrap');assert.equal(buttonLabel.style.width,'max-content');
 console.log('PASS: loyalty button hugs text on all header variants and retains its right edge; text buttons retain design padding and prevent wrapping.');
 assert.equal(vm.runInContext('formatKioskNumber(1234567)',ctx),'1\u202f234\u202f567');assert.equal(vm.runInContext("formatKioskText('Списать 1392 балла, сумма 12 345 ₽')",ctx),'Списать 1\u202f392 балла, сумма 12\u202f345 ₽');assert.equal(vm.runInContext("formatKioskText('+7 (***) ***-99-80')",ctx),'+7 (***) ***-99-80');
 const headings=[{id:'suggestions',n:'Заголовок / Может пригодиться'},{id:'upsells',n:'Апсейлы / Горизонтальная прокрутка'}],visibility={data:{nodes:headings},els:new Map(headings.map(n=>[n.id,makeNode()]))};ctx.visibility=visibility;ctx.cart=[];
 vm.runInContext('clearCartExtras();updateCartExtrasVisibility(visibility)',ctx);assert.ok([...visibility.els.values()].every(n=>n.hidden));ctx.cart=[{price:10,quantity:1}];vm.runInContext('updateCartExtrasVisibility(visibility)',ctx);assert.ok([...visibility.els.values()].every(n=>!n.hidden));ctx.cart=[];vm.runInContext("setCartExtra('napkin',1);updateCartExtrasVisibility(visibility)",ctx);assert.ok([...visibility.els.values()].every(n=>!n.hidden),'Selected extras are part of the order');vm.runInContext("setCartExtra('napkin',0);updateCartExtrasVisibility(visibility)",ctx);assert.ok([...visibility.els.values()].every(n=>n.hidden));
 for(const [screenId,nodeName]of [['544:25432','Активировать промокод'],['580:17988','Способ оплаты / Карта'],['580:19408','Способ оплаты / Касса']]){const data=screens[screenId],node=data.nodes.find(n=>n.n===nodeName),children=data.nodes.filter(n=>n.p===node.id),box=makeNode();box.style.width=node.w+'px';const sample={data,children:new Map([[node.id,children]]),els:new Map([[node.id,box],...children.map(n=>[n.id,makeNode('',n.text)] )])};for(const child of children)box.append(sample.els.get(child.id));ctx.sample=sample;ctx.sampleNode=node;vm.runInContext('fitTextControl(sample,sampleNode)',ctx);assert.equal(box.style.width,node.w+'px','Full-row actions must not shrink to content');}
 console.log('PASS: narrow nonbreaking number grouping; phone mask preserved; empty-order upsells hidden; full-row promo and payment widths preserved.');
 assert.ok(fs.statSync('assets/CeraMono-DEMO-Medium.otf').size>1000);
 const authTimers=new Map();let authTimerId=0;ctx.setTimeout=(fn,delay)=>{authTimers.set(++authTimerId,{fn,delay});return authTimerId;};ctx.clearTimeout=id=>authTimers.delete(id);
 ctx.element=(tag,cls,text)=>{const node=makeNode(cls,text);node.animate=(frames,options)=>{node.lastAnimation={frames,options};return{cancel(){}};};node.classList.toggle=(name,on)=>on?node.classList.add(name):node.classList.remove(name);node.setAttribute=()=>{};node.querySelector=selector=>selector.includes('.hit')?node.children.find(n=>n.isHit)||null:null;return node;};ctx.descendants=(context,id)=>{const children=context.data.nodes.filter(n=>n.p===id);return children.flatMap(n=>[n,...ctx.descendants(context,n.id)]);};
 ctx.hit=(context,n,fn)=>{const box=context.els.get(n.id);box.children=box.children.filter(n=>!n.isHit);const b=ctx.element('button');b.isHit=true;b.disabled=!fn;b.onclick=fn;box.classList.toggle('control-disabled',!fn);box.append(b);};ctx.bindText=(context,text,fn)=>{for(const n of context.data.nodes.filter(n=>n.text===text))ctx.hit(context,context.map.get(n.p),fn);};
 // Payment uses real order values and keeps its layout compact in all loyalty states.
 for(const id of ['785:29230','785:29423']){
  ctx.terminalId=id;
  assert.equal(vm.runInContext('modalFamily(terminalId)',ctx),'payment');
  const panel=screens[id].nodes.find(n=>n.n==='Окно / Оплата картой');
  assert.deepEqual([panel.x,panel.y,panel.w,panel.h],[64,526,952,868]);
  assert.equal(screens[id].nodes.some(n=>n.text==='Назад'),id==='785:29423');
 }
 const paymentSavedCart=ctx.cart,paymentSavedSession=new Map(sessionValues);
 ctx.fmt=n=>ctx.formatKioskNumber(n)+' ₽';ctx.cart=[{price:1586,quantity:1}];vm.runInContext('clearCartExtras()',ctx);
 for(const [id,authorized,usePoints,due,points,height]of [['580:19408',false,false,1586,0,1136],['580:17988',true,false,1586,0,1136],['580:17988',true,true,1349,237,1174]]){
  sessionValues.set('kiosk-authorized',authorized?'yes':'no');sessionValues.set('kiosk-use-points',usePoints?'yes':'no');
  const data=screens[id],view={data,map:new Map(data.nodes.map(n=>[n.id,n])),children:new Map(),els:new Map(data.nodes.map(n=>[n.id,ctx.element('div','',n.text)]))};
  for(const n of data.nodes){if(!view.children.has(n.p))view.children.set(n.p,[]);view.children.get(n.p).push(n);view.els.get(n.p)?.append(view.els.get(n.id));}
  ctx.payment=view;vm.runInContext('wirePayment(payment)',ctx);const find=name=>data.nodes.find(n=>n.n===name),box=name=>view.els.get(find(name).id);
  assert.deepEqual(['Шапка / Оплата заказа','Выбор способа оплаты'].map(key=>[find(key).x,find(key).w]),[[64,824],[64,824]]);
  assert.equal(find('Способ оплаты / Касса').y-find('Способ оплаты / Карта').h,16);
  assert.deepEqual([find('Разделитель / Итог').y,find('Начисление баллов').y],[72,92]);
  assert.equal(box('Способ оплаты / Карта').querySelector('.hit').disabled,false);
  assert.equal(box('Сумма / К оплате').textContent,ctx.fmt(due));assert.equal(box('Окно / Оплата заказа').style.height||find('Окно / Оплата заказа').h+'px',height+'px');
  assert.equal(box('Окно / Оплата заказа').style.top||find('Окно / Оплата заказа').y+'px',(1920-height)/2+'px');
  assert.deepEqual(data.nodes.filter(n=>n.n.startsWith('Способ оплаты /')).map(n=>n.n),['Способ оплаты / Карта','Способ оплаты / Касса']);
  assert.ok(!data.nodes.some(n=>/Электронный чек|СБП/.test(n.n)||/электронный чек|через СБП/.test(n.text||'')));
  if(authorized){assert.equal(box('Скидка / Промокод').hidden,true);assert.equal(box('Скидка / Баллы').hidden,!usePoints);const amount=data.nodes.find(n=>n.p===find('Скидка / Баллы').id&&n.n==='Сумма');assert.equal(view.els.get(amount.id).textContent,'−'+ctx.fmt(points));assert.equal(box('Количество / Начисление').textContent,ctx.formatKioskNumber(Math.floor(due*.10)));}
  else{assert.ok(!find('Скидка / Баллы'));assert.equal(box('Войти в аккаунт').style.textDecoration,'underline');}
  const row=box('Начисление баллов');assert.equal(row.style.gap,'8px');assert.equal(box('Подпись / Начисление').style.flex,'1 1 0');assert.ok(row.children.some(n=>n.classList.contains('payment-earned-value')));
 }
 assert.ok(!Object.values(screens).some(s=>s.name.includes('K-050')));
 for(const [code,phone,price,due,points] of [
  ['FB300','',1586,1286,0],['FB500','1234567890',1586,924,162],
  ['FB1000','',399,0,0],['FB500','7777777777',1586,610,0],
  ['FB300','8888888888',5500,200,5000],['FB2026','',1586,1586,0],
  ['FB5000','',1586,1586,0],['FB300-','',1586,1586,0]
 ]){
  ctx.cart=[{price,quantity:1}];
  sessionValues.set('kiosk-authorized',phone?'yes':'no');
  sessionValues.set('kiosk-phone',phone);
  sessionValues.set('kiosk-use-points','yes');
  sessionValues.set('kiosk-promo',code);
  assert.equal(ctx.amountDue(),due);
  assert.equal(ctx.appliedPoints(),points);
  assert.equal(ctx.paymentScreen()==='834:27845',due===0);
 }
 console.log('PASS: promo allowlist, subtotal cap, account discounts, points limits and zero due.');
 ctx.cart=paymentSavedCart;sessionValues.clear();for(const [key,value]of paymentSavedSession)sessionValues.set(key,value);
 console.log('PASS: K-070 guest and loyalty totals, discount row visibility, centered compact height, login link, and two updated payment methods without receipt/SBP.');
 for(const [id,phone]of [['545:26180',''],['551:10515','1234567890'],['551:10748','1234567890'],['551:11214','1234567890'],['551:10981','9999999999']]){
  const popup=screens[id].nodes.find(n=>n.n==='Окно / Авторизация');
  assert.deepEqual([popup.w,popup.h,popup.y],[952,1728,96]);
  if(id==='551:10748')assert.deepEqual(screens[id].nodes.filter(n=>n.n==='Точка').map(n=>n.o),[.2,.6,1]);
  if(id==='551:11214')assert.ok(!screens[id].nodes.some(n=>n.asset==='assets/auth-success-check.svg'));
  const data=screens[id],field=data.nodes.find(n=>n.n==='Поле / Номер телефона'),number=data.nodes.find(n=>n.p===field.id&&n.n==='Номер телефона');assert.equal(field.w,520);assert.equal(field.h,96);assert.equal(number.x,32);assert.equal(number.w,456);assert.equal(number.fs,44);assert.equal(number.font.family,'Cera Mono DEMO');assert.equal(number.font.style,'Medium');
  const auth={data,map:new Map(data.nodes.map(n=>[n.id,n])),els:new Map(data.nodes.map(n=>{const el=ctx.element('div');el.style.background=n.bg||'transparent';el.style.boxShadow=n.sw?`inset 0 0 0 ${n.sw}px ${n.stroke}`:'none';return[n.id,el];}))};ctx.auth=auth;ctx.currentId=id;ctx.phone=phone;vm.runInContext('wireAuth(auth)',ctx);
  const area=auth.els.get(number.id),mask=area.children[0],input=area.children[1];assert.equal(mask.children[0].textContent,'+7');assert.equal(mask.children[1].textContent,'\u202f');assert.equal(mask.children.map(span=>span.textContent).join(''),'+7\u202f('+((phone||'0000000000').slice(0,3))+')\u202f'+((phone||'0000000000').slice(3,6))+'-'+((phone||'0000000000').slice(6,8))+'-'+((phone||'0000000000').slice(8,10)));assert.equal(area.style.width,'456px');assert.equal(input.disabled,['551:10748','551:11214'].includes(id));if(id==='551:10981')assert.ok(mask.children.every(span=>span.style.color==='#eb4242'));else assert.equal(mask.children[0].style.color,'#111');
  for(const key of data.nodes.filter(n=>n.n.startsWith('Клавиша /'))){const erase=/Очистить|Стереть/.test(key.n),locked=['551:10748','551:11214'].includes(id),disabled=locked||(erase?!phone:phone.length===10),box=auth.els.get(key.id);assert.equal(box.querySelector('.hit').disabled,disabled);assert.equal(box.style.background,key.bg||'transparent');assert.equal(box.style.boxShadow,key.sw?`inset 0 0 0 ${key.sw}px ${key.stroke}`:'none');for(const child of ctx.descendants(auth,key.id)){if(child.text)assert.equal(auth.els.get(child.id).style.color,disabled?'#cbcbcb':'#111');if(child.asset)assert.equal(auth.els.get(child.id).style.filter,disabled?'brightness(0) invert(79.607843%)':'brightness(0) invert(6.666667%)');}}
  if(id==='551:10515'){const erase=data.nodes.find(n=>n.n==='Клавиша / Стереть');auth.els.get(erase.id).querySelector('.hit').onclick();assert.equal(ctx.phone.length,9);const digit=data.nodes.find(n=>n.n==='Клавиша / 1');assert.equal(auth.els.get(digit.id).querySelector('.hit').disabled,false);}
  const tab=data.nodes.find(n=>n.n==='Вкладка / Вход'),entry=auth.els.get(tab.id);
  assert.ok(entry.querySelector('.hit').disabled&&!entry.classList.contains('control-disabled'));
  if(id==='551:10748'||id==='551:11214'){
   assert.equal(data.nodes.find(n=>n.n==='Клавиатура / Номер телефона').o??1,1);
   for(const n of data.nodes.filter(n=>/^(Кнопка \/|Вкладка \/)/.test(n.n)))assert.equal(auth.els.get(n.id).querySelector('.hit').disabled,true,n.n);
  }
  if(id==='551:11214'){const animation=auth.els.get(field.id).lastAnimation;assert.equal(animation.options.duration,1000);assert.equal(animation.frames[1].boxShadow,'inset 0 0 0 4px #fab41e');assert.equal(animation.frames[0].boxShadow,animation.frames.at(-1).boxShadow);assert.equal(auth.els.get(field.id).style.background,field.bg);const timer=[...authTimers.values()].find(t=>t.delay===1000);assert.ok(timer,'Success closes after exactly one second');const originalShow=ctx.show,closed=[];ctx.show=id=>closed.push(id);vm.runInContext("authReturn='543:25245'",ctx);timer.fn();assert.deepEqual(closed,['544:25432'],'Return to the authorized cart, not the catalog');ctx.show=originalShow;}
 }
 console.log('PASS: all five login states use the 520px phone field and Mono DEMO Medium; country prefix, masking, locked states and error colors preserved.');
 vm.runInContext(fs.readFileSync('kiosk.js','utf8').match(/^const sections=.*;$/m)[0],ctx);
 const catalog=screens['534:5853'],catalogView={data:catalog,map:new Map(catalog.nodes.map(n=>[n.id,n])),els:new Map(catalog.nodes.map(n=>[n.id,makeNode()]))},catalogContent=makeNode();catalogContent.append(catalogView.els.get(catalog.id));catalogView.els.get(catalog.id).isConnected=true;
 const titles=catalog.nodes.filter(n=>n.n==='Название'&&n.text!==undefined),cards=catalog.nodes.filter(n=>n.w===232&&n.t==='INSTANCE');
 for(const title of titles)catalogView.els.get(title.id).offsetHeight=title.h;
 ctx.catalogViews=[catalogView];vm.runInContext('alignCatalogRows(catalogViews)',ctx);
 for(const title of titles)assert.equal(catalogView.els.get(title.id).style.height,'50px');for(const card of cards)assert.equal(catalogView.els.get(card.id).style.height,'297px','Kinder and adjacent two-line cards must have equal heights');
 assert.equal(catalogView.els.get(catalog.id).style.height,'717px');assert.equal(vm.runInContext("categoryY['Фирменные']",ctx),717);
 for(const title of titles)catalogView.els.get(title.id).offsetHeight=25;vm.runInContext('alignCatalogRows(catalogViews)',ctx);
 for(const title of titles)assert.equal(catalogView.els.get(title.id).style.height,'25px');for(const card of cards)assert.equal(catalogView.els.get(card.id).style.height,'272px');
 assert.equal(catalogView.els.get(catalog.id).style.height,'667px');assert.equal(vm.runInContext("categoryY['Фирменные']",ctx),667);assert.equal(vm.runInContext("categoryY['БУРГЕРЫ']",ctx),667);
 // Terminal transitions are tap-driven. Back and read-only previews must preserve the order.
 Object.assign(ctx,{
  currentId:'785:29230',preview:false,cart:[{price:399,quantity:1}],phone:'9000000000',
  show:id=>ctx.currentId=id,miniScreen:{reset(){}},productFrame:{contentWindow:{postMessage(){}}},
  location:{origin:'https://kiosk.test'},hit:(_ctx,_panel,fn)=>ctx.tapPanel=fn,
  bindText:(_ctx,label,fn)=>{if(label==='Назад')ctx.tapBack=fn;}
 });
 for(const key of ['kiosk-authorized','kiosk-use-points','kiosk-serving','kiosk-phone'])sessionValues.set(key,'yes');
 sessionValues.set('kiosk-lang','en');
 vm.runInContext('cartExtras.gloves=2;wireTerminal({data:screens[currentId]})',ctx);
 assert.equal(ctx.currentId,'785:29230');
 ctx.tapPanel();assert.equal(ctx.currentId,'785:29423');
 vm.runInContext('wireTerminal({data:screens[currentId]})',ctx);
 ctx.tapBack();assert.equal(ctx.currentId,'580:17988');assert.equal(ctx.cart.length,1);
 ctx.currentId='785:29423';ctx.preview=true;ctx.tapPanel();assert.equal(ctx.cart.length,1);
 ctx.preview=false;ctx.tapPanel();assert.equal(ctx.currentId,'785:29911');
 assert.equal(ctx.phone,'');assert.equal(ctx.cart.length,0);
 assert.equal(vm.runInContext('hasCartItems()',ctx),false);
 assert.equal(vm.runInContext('receiptDuration',ctx),15000);
 assert.equal(vm.runInContext('receiptDelay',ctx),500);
 for(const id of ['580:19408','580:17988']){
  ctx.currentId=id;ctx.cart=[{price:399,quantity:1}];
  const before=vm.runInContext('ticketNumber',ctx);
  vm.runInContext('completeOrder(cashOrder)',ctx);
  const number=vm.runInContext('ticketNumber',ctx);
  assert.match(String(number),/^[1-9][0-9]{3}$/);
  assert.notEqual(number,before);
  vm.runInContext('completeOrder(cashOrder)',ctx);
  assert.equal(ctx.currentId,'828:34576');assert.equal(ctx.cart.length,0);
  assert.equal(vm.runInContext('ticketNumber',ctx),number);
 }
 for(const key of ['kiosk-authorized','kiosk-use-points','kiosk-serving','kiosk-phone'])assert.equal(sessionValues.has(key),false);
 assert.equal(sessionValues.get('kiosk-lang'),'en');
 for(const [digits,price,redeem,points,discount,remaining] of [
  ['8888888888',5001,true,5000,0,1],['8888888888',1586,false,0,0,1586],
  ['8888888888',5000,true,5000,0,0],['7777777777',1586,false,0,476,1110],
  ['7777777777',399,true,0,120,279],['9123456789',1586,true,237,0,1349]
 ]){
  ctx.cart=[{price,quantity:1}];
  sessionValues.set('kiosk-authorized','yes');sessionValues.set('kiosk-phone',digits);
  sessionValues.set('kiosk-use-points',redeem?'yes':'no');
  assert.equal(vm.runInContext('appliedPoints()',ctx),points);
  assert.equal(vm.runInContext('discountAmount()',ctx),discount);
  assert.equal(vm.runInContext('amountDue()',ctx),remaining);
  assert.equal(vm.runInContext('paymentScreen()',ctx),remaining?'580:17988':'834:27845');
 }
 ctx.currentId='834:27845';
 vm.runInContext('completeOrder()',ctx);
 assert.equal(ctx.currentId,'834:27845','Positive balance must not complete for free');
 sessionValues.set('kiosk-phone','8888888888');
 vm.runInContext('completeOrder()',ctx);
 assert.equal(ctx.currentId,'785:29911');assert.equal(ctx.cart.length,0);
 assert.equal(vm.runInContext('modalFamily(orderSuccess)',ctx),null);
 assert.ok(screens['785:29911'].nodes.some(n=>n.asset==='assets/queue-qr.svg'));
 console.log('PASS: card payment taps, safe return, receipt and completed order reset.');
 console.log('PASS: catalog rows share the tallest title and card height, shrink for one-line titles, and update category offsets.');
 console.log('PASS: independent quantity limit 99; modal background preservation and nested login; sidebar initial state without flash and subsequent animated expansion.');
 console.log('PASS: 115 models; all photos; catalog name coverage; immutable choices; cart editing; quantity totals; storage round-trip; combo extras; separate ancillary quantities, totals, serving, persistence and clearing; grouped modifiers, removals and combo component labels.');
})().catch(e=>{console.error(e);process.exitCode=1;});
