'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const Matter=require('./assets/matter.min.js');

// Missing screens respond to taps; incomplete forms and order steps stay disabled.
{
 const animations=[],make=()=>{const classes=new Set();return{style:{},dataset:{},children:[],classList:{add:name=>classes.add(name),toggle:(name,on)=>on?classes.add(name):classes.delete(name),contains:name=>classes.has(name)},setAttribute(){},querySelector(){return null;},append(child){this.children.push(child);},animate(keyframes,options){const animation={cancelled:false,cancel(){this.cancelled=true;}};animations.push({keyframes,options,animation});return animation;}};};
 const box=make(),node={id:'button',n:'Способ оплаты / Карта',stroke:'#f1f1f1',sw:4},feedback={element:make,fitTextControl(){},box,node,view:{els:new Map([['button',box]])}};
 vm.createContext(feedback);vm.runInContext(fs.readFileSync('ui-cta.js','utf8').split('window.renderKioskCta=')[0],feedback);vm.runInContext('function hit(ctx,'+fs.readFileSync('kiosk.js','utf8').split('function hit(ctx,')[1].split('function bindText')[0],feedback);
 vm.runInContext("hit(view,node,null,'Карта','Реальная оплата отключена')",feedback);const button=box.children.at(-1);assert.equal(button.disabled,false);assert.equal(box.classList.contains('control-disabled'),false);button.onclick({stopPropagation(){}});button.onclick({stopPropagation(){}});assert.equal(animations.length,2);assert.ok(animations[0].animation.cancelled);assert.equal(animations[1].keyframes[1].boxShadow,'inset 0 0 0 4px #eb4242');assert.equal(animations[1].options.duration,400);
 for(const reason of [undefined,'Корзина пуста','Не выбран полный состав комбо']){feedback.reason=reason;vm.runInContext("hit(view,node,null,'Продолжить',reason)",feedback);assert.equal(box.children.at(-1).disabled,true);assert.equal(box.children.at(-1).onclick,undefined);}
 console.log('PASS: missing-screen feedback restores interactive styling, pulses the outline, cancels repeated animations and preserves conditional locks.');
}

// Exercise the real physics engine with a deterministic clock and a minimal render surface.
let now=0,id=0;const timers=new Map(),frames=new Map(),engines=[],layers=[];
class Surface {
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.events=new Map();const names=new Set();this.classList={add:n=>names.add(n),contains:n=>names.has(n)};}
 append(child){this.children.push(child);child.parentElement=this;}
 setAttribute(){} setPointerCapture(){}
 addEventListener(name,fn,options){this.events.set(name,{fn,signal:options?.signal});}
 fire(name,event){const listener=this.events.get(name);if(listener&&!listener.signal?.aborted)listener.fn(event);}
 closest(){return this;}
 getBoundingClientRect(){return {left:0,top:0,width:1008,height:1696};}
 animate(){return {finished:new Promise(resolve=>{this.finishFade=resolve;})};}
 remove(){this.removed=true;}
}
const frame=new Surface('frame');frame.offsetWidth=frame.clientWidth=1008;frame.clientHeight=1696;
frame.append=function(child){layers.push(child);Surface.prototype.append.call(this,child);};
const document={querySelector:()=>frame,createElement(tag){const s=new Surface(tag);if(tag==='canvas'){
 s.getContext=()=>({drawImage(){},getImageData(){const data=new Uint8ClampedArray(192*144*4);for(let y=50;y<70;y++)for(let x=80;x<100;x++)data[(y*192+x)*4+3]=255;return {data};}});
 s.toDataURL=()=> 'data:image/png;base64,test';
}return s;}};
const physics={...Matter,Engine:{...Matter.Engine,create(options){const engine=Matter.Engine.create(options);engines.push(engine);return engine;}}};
const ctx={Matter:physics,document,performance:{now:()=>now},AbortController,
 requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:key=>frames.delete(key),
 setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id;},clearTimeout:key=>timers.delete(key)};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('physics.js','utf8')+'\nglobalThis.testPhysics=ProductPhysics;',ctx);
const api=ctx.testPhysics;
const photo=name=>({complete:true,naturalWidth:192,naturalHeight:144,currentSrc:name,classList:{add(){throw Error('Source photo must stay visible');}},getBoundingClientRect:()=>({left:200,top:800,width:192,height:144})});
const a=photo('a'),b=photo('b');
function advance(ms){now+=ms;for(const [key,timer]of [...timers])if(timer.at<=now){timers.delete(key);timer.fn();}}
function burst(source){for(let i=0;i<3;i++){api.attempt(source);advance(100);}}
for(let i=0;i<2;i++){api.attempt(a);advance(100);}assert.equal(engines.length,0);
api.attempt(a);assert.equal(engines.length,1);assert.equal(engines[0].world.bodies.filter(b=>!b.isStatic).length,5);
assert.ok(engines[0].world.bodies.filter(b=>!b.isStatic).every(b=>b.restitution<=.2&&b.density>=.006));
// Another modifier must immediately replace collision bodies, even while old sprites fade.
burst(b);assert.equal(engines.length,2);assert.equal(engines[0].world.bodies.length,0);assert.ok(layers[0].classList.contains('retiring'));
assert.equal(engines[1].world.bodies.filter(b=>!b.isStatic).length,5);
api.clear(a);assert.equal(engines[1].world.bodies.filter(b=>!b.isStatic).length,5);
// Ordinary flight does not renew the timer; a real pointer interaction does.
advance(4000);const active=layers.at(-1),piece=active.children[0];
piece.fire('pointerdown',{button:0,pointerId:1,clientX:200,clientY:800,preventDefault(){},stopPropagation(){}});
advance(4999);assert.equal(engines[1].world.bodies.filter(b=>!b.isStatic).length,5);
advance(1);assert.equal(engines[1].world.bodies.length,0);assert.ok(active.classList.contains('retiring'));
const previous=engines.length;for(let i=0;i<3;i++){api.attempt(a);advance(510);}assert.equal(engines.length,previous,'Three slow taps must not trigger');
api.clear();for(let i=0;i<2;i++)api.attempt(a);api.clear();api.attempt(a);assert.equal(engines.length,previous,'Closing a card resets the tap window');
burst(a);const finalEngine=engines.at(-1);for(let i=0;i<4;i++){const pending=[...frames.values()];frames.clear();now+=16;for(const fn of pending)fn(now);}
assert.equal(finalEngine.world.bodies.filter(b=>!b.isStatic).length,5);api.clear();

// Delayed menu loading and rapid switching must acknowledge only the latest product request.
(async()=>{
 const nodes=new Map(),messages=[],prepared=[],activityEvents=new Map();let resolveMenu,receive;
 const parent={postMessage:message=>messages.push(message)};
 const app={document:{addEventListener:(name,fn)=>activityEvents.set(name,fn),querySelector(selector){if(!nodes.has(selector))nodes.set(selector,{style:{},animate:()=>({cancel(){}})});return nodes.get(selector);},querySelectorAll:()=>[]},
  parent,window:{},location:{origin:'https://example.test'},innerWidth:1080,innerHeight:1920,
  fetch:()=>new Promise(resolve=>{resolveMenu=resolve;}),addEventListener:(name,fn)=>{if(name==='message')receive=fn;},
  setTimeout,clearTimeout,ProductPhysics:{clear(){}},prepared};
 vm.createContext(app);vm.runInContext(fs.readFileSync('dialogs.js','utf8'),app);vm.runInContext(fs.readFileSync('ui-cta.js','utf8').split('window.renderKioskCta=')[0],app);vm.runInContext(fs.readFileSync('app.js','utf8'),app);vm.runInContext('prepare=(product)=>prepared.push(product.id);',app);
 const request=(id,product)=>receive({origin:app.location.origin,source:parent,data:{type:'prepare-product',requestId:id,product:{id:product}}});
 const first=request(1,'old'),second=request(2,'new');resolveMenu({ok:true,json:async()=>[]});await Promise.all([first,second]);
 assert.deepEqual(prepared,['new']);assert.deepEqual(messages.map(m=>m.requestId),[2]);assert.equal(messages[0].type,'product-ready');
 const cancelled=request(3,'cancelled');await receive({origin:app.location.origin,source:parent,data:{type:'cancel-product'}});await cancelled;
 assert.deepEqual(prepared,['new']);
 activityEvents.get('pointerdown')();assert.equal(messages.at(-1).type,'kiosk-activity','Product interaction reaches idle timer');
 // Real quantity handlers must update both the modifier price and the order total.
 const cards=new Map(),attempted=[];
 function card(index){const parts=new Map(),node=()=>({style:{},classList:{toggle(){}},setAttribute(){},animate:()=>({cancel(){}})});const result={classList:{toggle(){}},querySelector(selector){if(!parts.has(selector))parts.set(selector,node());return parts.get(selector);},querySelectorAll:()=>[]};cards.set('mod-'+index,result);return result;}
 const paid=card(0),removed=card(1);
 app.document.getElementById=id=>cards.get(id);app.ProductPhysics.attempt=p=>attempted.push(p);
 app.renderKioskCta=(button,label,price)=>{button.textContent=price;};
 vm.runInContext("modifiers=[{id:'paid',index:0,price:65,max:5,group:'add'},{id:'remove',index:1,price:0,group:'remove'}];sizes=[{price:100}];state={size:0,quantity:1,counts:{},excluded:{}};paintModifier(modifiers[0]);",app);
 assert.equal(paid.querySelector('.price').textContent,'65 ₽');
 vm.runInContext('changeModifier(modifiers[0],1);changeModifier(modifiers[0],1);',app);
 assert.equal(paid.querySelector('.price').textContent,'130 ₽');assert.equal(nodes.get('#cart').textContent,'230 ₽');
 vm.runInContext('changeModifier(modifiers[0],-1);',app);assert.equal(paid.querySelector('.price').textContent,'65 ₽');
 vm.runInContext('for(let i=0;i<4;i++)changeModifier(modifiers[0],1);for(let i=0;i<3;i++)changeModifier(modifiers[0],1);',app);
 assert.equal(attempted.length,3,'Blocked plus taps reach physics without selecting a mode');assert.equal(paid.querySelector('.price').textContent,'325 ₽');
 vm.runInContext('toggleIngredient(modifiers[1]);',app);assert.equal(removed.querySelector('.price').textContent,'0 ₽');assert.equal(removed.querySelector('button').textContent,'Вернуть');
 vm.runInContext('toggleIngredient(modifiers[1]);',app);assert.equal(removed.querySelector('.price').textContent,'Входит');assert.equal(removed.querySelector('button').textContent,'Удалить');
 vm.runInContext('state.quantity=98;updateTotal();',app);nodes.get('#product-plus').onclick();assert.equal(vm.runInContext('state.quantity',app),99);assert.equal(nodes.get('#product-plus').disabled,true);nodes.get('#product-plus').onclick();assert.equal(vm.runInContext('state.quantity',app),99);assert.equal(vm.runInContext("state.counts.paid",app),5);
 assert.equal(typeof nodes.get('.info').onclick,'function');assert.ok(!/class="info"[^>]* disabled/.test(fs.readFileSync('product.html','utf8')));
 const name=height=>({offsetHeight:height,style:{height:'50px'}}),rowNames=[name(50),name(25),name(25),name(25),name(25),name(25)];
 const rowCards=rowNames.map((title,i)=>({offsetTop:i<4?0:400,querySelector:()=>title}));
 app.document.querySelectorAll=selector=>selector==='.panel.modifiers:not([hidden])'?[{querySelectorAll:()=>rowCards}]:[];
 vm.runInContext('alignModifierRows()',app);
 assert.deepEqual(rowNames.map(n=>n.style.height),['50px','50px','50px','50px','25px','25px']);
 rowNames.forEach(n=>n.offsetHeight=25);vm.runInContext('alignModifierRows()',app);assert.ok(rowNames.every(n=>n.style.height==='25px'),'A row of short names must shrink back to one line');
 console.log('PASS: rapid-tap threshold; heavier physics; five active bodies; immediate collision cleanup; inactivity and pointer reset; source photo retained; request ordering and cancellation.');
 console.log('PASS: modifier subtotal and cart total; default burst path; removal/restore labels and prices; Info feedback enabled.');
 console.log('PASS: title heights are shared within each row and shrink for single-line rows.');
})().catch(error=>{console.error(error);process.exitCode=1;});

// Confirmation controls are exercised without a browser; no mutation before explicit Yes.
{
 const make=()=>{const n=new Surface('div');n.append=(...children)=>{for(const child of children)Surface.prototype.append.call(n,child);};n.isConnected=true;n.focus=()=>{};n.contains=target=>target===n||n.children.some(child=>child.contains(target));return n;};
 const stage=make();stage.getBoundingClientRect=()=>({left:0,top:0,width:1080,height:1920});
 const anchor=make();anchor.getBoundingClientRect=()=>({left:856,top:611,width:56,height:56,bottom:667});
 let clearOrder;
 const cartContext={OrderUI:{confirm(type,accept){assert.equal(type,"clear");clearOrder=accept;}},AbortController,document:{addEventListener(){}},addEventListener(){},stage,
  element(tag,cls,text){const n=make();n.className=cls||'';n.textContent=text;return n;},
  localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null},products:require('./draft-data/products.json'),cart:[{quantity:1,price:499}],editIndex:null,currentId:'cart',save(){},show(){}};
 vm.createContext(cartContext);vm.runInContext(fs.readFileSync('ui-cta.js','utf8').split('window.renderKioskCta=')[0],cartContext);vm.runInContext(fs.readFileSync('cart-extras.js','utf8'),cartContext);cartContext.anchor=anchor;
 vm.runInContext("confirmCartAction(anchor,'Удалить товар?',()=>cart.splice(0,1));",cartContext);
 assert.equal(cartContext.cart.length,1);let popup=stage.children.at(-1);
 assert.equal(popup.style.left,'744px');assert.equal(popup.style.top,'679px');
 popup.children[1].children[0].onclick();assert.equal(cartContext.cart.length,1);assert.ok(popup.removed);
 vm.runInContext("confirmCartAction(anchor,'Удалить товар?',()=>cart.splice(0,1));",cartContext);
 stage.children.at(-1).children[1].children[1].onclick();assert.equal(cartContext.cart.length,0);
 cartContext.cart=[{quantity:1,price:499}];vm.runInContext("setCartExtra('napkin',2);requestClearCart(anchor);",cartContext);
 assert.equal(cartContext.cart.length,1);assert.equal(vm.runInContext('cartExtras.napkin',cartContext),2);
 clearOrder();assert.equal(cartContext.cart.length,0);assert.equal(vm.runInContext('cartExtras.napkin',cartContext),0);
 vm.runInContext("confirmCartAction(anchor,'Удалить товар?',()=>{});",cartContext);const first=stage.children.at(-1);
 vm.runInContext("confirmCartAction(anchor,'Очистить корзину?',()=>{});",cartContext);assert.ok(first.removed);vm.runInContext('dismissCartConfirmation()',cartContext);
 assert.equal(vm.runInContext("canCustomizeProduct(products.find(p=>p.id==='P050'))",cartContext),false);
 assert.equal(vm.runInContext("canCustomizeProduct(products.find(p=>p.id==='P007'))",cartContext),true);
 assert.equal(vm.runInContext("canCustomizeProduct(products.find(p=>p.id==='P052'))",cartContext),true);
 console.log('PASS: confirmation placement and cancellation; explicit deletion and cart clearing; at most one prompt; ready-made products cannot be edited.');
}
