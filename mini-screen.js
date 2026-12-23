'use strict';

// The active interface stays in place. A separate, inert shadow tree isolates
// the background's IDs and styles from document queries and order handlers.
const miniScreen=(()=>{
 const viewport=document.getElementById('viewport');
 const backdrop=document.getElementById('mini-backdrop');
 const restore=document.getElementById('mini-restore');
 const shadow=backdrop.attachShadow({mode:'open'});
 const view=document.createElement('div');
 let active=false,source=null,copies,cleanup;
 const scrollable='.catalog-scroll,.cart-working,.upsell-list,.bundle-options,.bundle-list,.panels,.dialog-content,[data-name="Sidebar"]';

 function syncScroll({target}){
  const copy=copies.get(target);
  if(copy){copy.scrollTop=target.scrollTop;copy.scrollLeft=target.scrollLeft;}
 }
 function duplicate(node){
  if(node===shell)return null; // Never launch a second iframe or a second app.
  const copy=node.cloneNode(false);
  copies.set(node,copy);
  if(node.nodeType===Node.ELEMENT_NODE){
   for(const child of node.childNodes){
    const cloned=duplicate(child);
    if(cloned)copy.append(cloned);
   }
  }
  return copy;
 }
 function syncContent(records){
  // Patch individual changes, particularly during scrolling. A screen swap
  // inserts a new subtree which already contains its final rendered state.
  const changed=new Set();
  for(const record of records){
   const {target,type,attributeName}=record;
   const copy=copies.get(target);
   if(!copy||!target.isConnected)continue;
   if(type==='attributes'){
    if(target.hasAttribute(attributeName))copy.setAttribute(attributeName,target.getAttribute(attributeName));
    else copy.removeAttribute(attributeName);
   }else if(type==='characterData')copy.data=target.data;
   else changed.add(target);
  }
  let layout=false;
  for(const target of changed){
   const copy=copies.get(target);
   const children=[];
   for(const child of target.childNodes){
    if(child===shell)continue;
    const existing=copies.get(child);
    if(!existing&&child.nodeType===Node.ELEMENT_NODE)layout=true;
    children.push(existing||duplicate(child));
   }
   copy.replaceChildren(...children);
  }
  if(layout)alignScroll();
 }
 function alignScroll(){
  for(const target of source.querySelectorAll(scrollable))syncScroll({target});
 }
 const contentObserver=new MutationObserver(syncContent);
 function release(){
  contentObserver.disconnect();
  source?.removeEventListener('scroll',syncScroll,true);
  source=null;
  copies=null;
  view.replaceChildren();
 }
 function followScreen(){
  if(!active)return;
  if(!shell.hidden&&shell.classList.contains('product-loading'))return;
  const target=shell.hidden?stage:productFrame.contentDocument?.getElementById('kiosk');
  if(!target||target===source)return;
  release();
  source=target;
  copies=new WeakMap();
  const links=[...source.ownerDocument.querySelectorAll('link[rel=stylesheet]')].map(link=>link.cloneNode());
  shadow.replaceChildren(...links,view);
  view.replaceChildren(duplicate(source));
  alignScroll();
  contentObserver.observe(source,{subtree:true,childList:true,attributes:true,characterData:true});
  source.addEventListener('scroll',syncScroll,true);
 }
 const shellObserver=new MutationObserver(followScreen);
 function label(){return formatKioskText(active?'На весь экран':'Мини-экран');}
 function paintControl(box){
  const button=box.querySelector('.hit');
  box.querySelector('.node-text').textContent=label();
  button.setAttribute('aria-label',label());
  button.setAttribute('aria-pressed',String(active));
 }
 function set(next,instant=false){
  if(next===active&&!instant)return;
  active=next;
  clearTimeout(cleanup);
  restore.hidden=!active;
  restore.setAttribute('aria-label',formatKioskText('На весь экран'));
  if(active){
   backdrop.hidden=false;
   shellObserver.observe(shell,{attributes:true,attributeFilter:['hidden','class']});
   followScreen();
  }else{
   shellObserver.disconnect();
   const remove=()=>{release();backdrop.hidden=true;};
   if(instant)remove();
   else cleanup=setTimeout(remove,400);
  }
  if(instant)stage.getAnimations().forEach(animation=>animation.finish());
  viewport.classList.toggle('is-mini',active);
  if(instant)stage.getAnimations().forEach(animation=>animation.finish());
  screenHost.querySelectorAll('.mini-toggle').forEach(paintControl);
 }
 restore.onclick=()=>set(false);
 function bind(ctx,n){
  const parent=parentNode(ctx,n),box=ctx.els.get(parent.id);
  box.classList.add('mini-toggle');
  hit(ctx,parent,()=>set(!active),label());
  paintControl(box);
  restore.setAttribute('aria-label',formatKioskText('На весь экран'));
 }
 return {bind,reset:()=>set(false,true)};
})();
