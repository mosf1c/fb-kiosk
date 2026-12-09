const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const products=require('./draft-data/products.json'),screens=require('./draft-data/screens.json');
const sessionValues=new Map(),localValues=new Map();const storage=values=>({getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)});
const ctx={sessionStorage:storage(sessionValues),localStorage:storage(localValues),structuredClone,phone:'',show(){},mountCatalog(){},addEventListener(){},setTimeout,clearTimeout,console,cart:[],editIndex:null,fetch:async url=>({json:async()=>url.includes('products')?products:url.includes('screens')?screens:[]}),route(){},save(){}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('cart-composition.js','utf8'),ctx);vm.runInContext(fs.readFileSync('cart-extras.js','utf8'),ctx);vm.runInContext(fs.readFileSync('kiosk.js','utf8').match(/^const total=.*;$/m)[0],ctx);vm.runInContext(fs.readFileSync('kiosk-live.js','utf8'),ctx);
(async()=>{await new Promise(r=>setImmediate(r));
 assert.equal(products.length,94);assert.equal(products.filter(p=>p.combo).length,10);for(const p of products){assert.ok(fs.existsSync(p.image),p.name);for(const v of p.variants){assert.ok(fs.existsSync(v.image),v.name);assert.ok(Number.isFinite(v.price));}for(const m of p.modifiers)assert.ok(fs.existsSync(m.image),m.name);for(const step of p.combo||[])for(const o of step.options){assert.ok(fs.existsSync(o.image),o.name);assert.ok(Number.isFinite(o.extra));}}
 const unresolved=vm.runInContext("[...new Set(Object.values(screens).filter(s=>s.name.startsWith('Раздел /')).flatMap(s=>s.nodes.filter(n=>n.w===232&&n.t==='INSTANCE').map(n=>n.n)))].filter(n=>!findProduct(n))",Object.assign(ctx,{screens}));assert.deepEqual([...unresolved],[]);
 assert.equal(vm.runInContext("typeof productRoute('Киндер комбо')",ctx),'function');const kinder=products.find(p=>p.id==='P050');assert.equal(kinder.variants.length,1);assert.equal(kinder.modifiers.length,0);assert.ok(kinder.description);assert.equal(kinder.combo,undefined);
 for(const combo of products.filter(p=>p.combo)){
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
 vm.runInContext("setCartExtra('napkin',2);setCartExtra('gloves',1)",ctx);assert.equal(ctx.cart.length,1);assert.equal(vm.runInContext('total()',ctx),1452);assert.equal(vm.runInContext('cartQuantity()',ctx),6);
 vm.runInContext("setOrderServing('takeaway');setCartExtra('bag',1)",ctx);assert.equal(vm.runInContext('total()',ctx),1472);assert.equal(vm.runInContext('cartExtraOptions().length',ctx),3);
 vm.runInContext("setCartExtra('bag',200)",ctx);assert.equal(vm.runInContext('cartExtras.bag',ctx),99);assert.equal(vm.runInContext('total()',ctx),3432);
 vm.runInContext("setOrderServing('tray')",ctx);assert.equal(vm.runInContext('cartExtras.bag',ctx),0);assert.equal(vm.runInContext('total()',ctx),1452);assert.equal(vm.runInContext('cartExtraOptions().length',ctx),2);
 assert.deepEqual(JSON.parse(localValues.get('kiosk-draft-extras')),{napkin:2,gloves:1,bag:0});
 vm.runInContext('clearCartExtras()',ctx);assert.equal(vm.runInContext('total()',ctx),1392);assert.equal(ctx.cart.length,1);
 ctx.cart=[];vm.runInContext("setCartExtra('napkin',1)",ctx);assert.equal(vm.runInContext('total()',ctx),15);assert.equal(vm.runInContext('hasCartItems()',ctx),true);vm.runInContext('clearCartExtras()',ctx);assert.equal(vm.runInContext('hasCartItems()',ctx),false);
 const composition=JSON.parse(vm.runInContext("JSON.stringify(KioskComposition.itemLines({productId:'P007',name:'Праймбургер',config:{size:0,counts:{'add:сыр':5,'add:бекон':1,'sauce:кетчуп':1,'sauce:чипотле':1},excluded:{'remove:маринованныйогурец':true}}},products))",ctx));assert.deepEqual(composition,[{text:'Добавить: Сыр × 5, Бекон',removed:false},{text:'Соусы: Кетчуп, Чипотле',removed:false},{text:'Убрать: Маринованный огурец',removed:true}]);
 const comboLines=JSON.parse(vm.runInContext("JSON.stringify(KioskComposition.itemLines({kind:'combo',productId:'P052',combo:{choices:[0,0,0],items:[null,null,null]}},products))",ctx));assert.deepEqual(comboLines.map(line=>line.text),['Праймбургер','Картошка мини','Кола 0,4']);assert.ok(comboLines.every(line=>!line.text.includes(':')));
 ctx.input={name:'Quantity limit',price:10,quantity:199,config:{counts:{'add:сыр':5}}};vm.runInContext('addItem(input)',ctx);assert.equal(ctx.cart.at(-1).quantity,99);assert.equal(ctx.cart.at(-1).config.counts['add:сыр'],5);
 for(const id of ['545:26180','551:10748','551:10981','551:11214','563:10725','580:17988','580:19408','570:13159']){const modal=vm.runInContext(`modalScreenData('${id}')`,ctx);assert.ok(modal.nodes.some(n=>n.n==='Подложка / Затемнение'));assert.ok(modal.nodes.some(n=>n.n.startsWith('Окно /')));assert.ok(!modal.nodes.some(n=>n.n==='Фон / Каталог'||n.ref==='catalog'),'A modal must never bring its own catalog background');}
 const cartView={name:'live cart',scrollTop:400},paymentView={name:'payment over cart'};ctx.screenHost={childNodes:[cartView]};ctx.currentId='543:25245';ctx.element=()=>({children:[],append(...nodes){this.children.push(...nodes);}});
 const paymentFrame=vm.runInContext("prepareModalFrame('580:19408')",ctx);assert.equal(paymentFrame.originId,'543:25245');assert.equal(paymentFrame.background.children[0],cartView);assert.ok(paymentFrame.background.inert);
 ctx.currentId='580:19408';ctx.screenHost.childNodes=[paymentView];const authFrame=vm.runInContext("prepareModalFrame('545:26180')",ctx);assert.equal(authFrame.background.children[0],paymentView);
 assert.equal(vm.runInContext("prepareModalFrame('551:10981')",ctx),authFrame);assert.equal(vm.runInContext("prepareModalFrame('580:17988')",ctx),paymentFrame);assert.equal(vm.runInContext('modalFrames.length',ctx),1);
 vm.runInContext("prepareModalFrame('543:25245')",ctx);assert.equal(vm.runInContext('modalFrames.length',ctx),0);
 // Sidebar starts in its actual scroll position without animating the exported expanded state.
 vm.runInContext(fs.readFileSync('kiosk.js','utf8').match(/^const categoryY=.*;$/m)[0],ctx);ctx.requestedCategory=null;ctx.burgersExpanded=false;
 const source=screens['520:12155'],root=source.nodes.find(n=>n.n==='Sidebar'),ids=new Set([root.id]);for(const n of source.nodes)if(ids.has(n.p))ids.add(n.id);const nodes=source.nodes.filter(n=>ids.has(n.id));
 const sidebar={data:{name:'Sidebar',id:root.id,nodes},map:new Map(nodes.map(n=>[n.id,n])),els:new Map(nodes.map(n=>[n.id,{style:{},querySelector:()=>null}]))},listeners=new Map();
 const scroll={scrollTop:0,scrollHeight:12521,clientHeight:1390,addEventListener:(name,fn)=>listeners.set(name,fn)};
 ctx.document={querySelector:()=>scroll};ctx.parentNode=(context,n)=>context.map.get(n.p)||n;ctx.hit=()=>{};ctx.sidebar=sidebar;
 vm.runInContext('wireCatalog(sidebar)',ctx);const sub=nodes.find(n=>n.n==='Подкатегории / Выбор раздела');assert.equal(sidebar.els.get(sub.id).style.height,'0px');assert.equal(sidebar.els.get(sub.id).style.transition,'none');
 scroll.scrollTop=692;listeners.get('scroll')();assert.equal(sidebar.els.get(sub.id).style.height,'350px');assert.notEqual(sidebar.els.get(sub.id).style.transition,'none');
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
 console.log('PASS: independent quantity limit 99; modal background preservation and nested login; sidebar initial state without flash and subsequent animated expansion.');
 console.log('PASS: 94 models; all photos; catalog name coverage; immutable choices; cart editing; quantity totals; storage round-trip; combo extras; separate ancillary quantities, totals, serving, persistence and clearing; grouped modifiers, removals and combo component labels.');
})().catch(e=>{console.error(e);process.exitCode=1;});
