'use strict';
// Relative MP4 path with a content hash for reliable updates.
const kioskScreensaverVideo='assets/screensaver-franklins-gta-2051e12970.mp4';
const kioskIdleScreensaverVideo='assets/screensaver-pikador-7de903fa30.mp4';

function createKioskScreensaver({overlay,video,fallback,surfaces,media=null,idleMedia=null,enabled=()=>true,onShow=()=>{},onDismiss=()=>{},now=()=>Date.now(),schedule=setTimeout,cancel=clearTimeout}){
 let active=false,currentMedia=null,lastActivity=now(),timer=null,playRequest=0;
 function play(){if(currentMedia){const request=++playRequest;video.play()?.catch(()=>{if(request===playRequest&&active){video.hidden=true;fallback.hidden=false;}});}}
 function show(mode='manual'){
  if(!enabled()||active)return;cancel(timer);timer=null;active=true;onShow();
  const selected=mode==='idle'?idleMedia:media;
  if(selected!==currentMedia){playRequest++;video.pause();video.hidden=true;fallback.hidden=false;currentMedia=selected;if(selected)video.src=selected;}
  if(currentMedia&&video.readyState>0)video.currentTime=0;
  overlay.hidden=false;for(const surface of surfaces)surface.inert=true;
  overlay.focus({preventScroll:true});play();
 }
 function check(){timer=null;if(!enabled()||active)return;const remaining=60000-(now()-lastActivity);if(remaining<=0)show('idle');else timer=schedule(check,remaining);}
 function activity(){if(active||!enabled())return;lastActivity=now();if(timer===null)timer=schedule(check,60000);}
 function dismiss(){
  if(!active)return;active=false;playRequest++;overlay.hidden=true;video.pause();for(const surface of surfaces)surface.inert=false;
  onDismiss();activity();
 }
 function visibility(){if(document.hidden)video.pause();else if(active)play();else{cancel(timer);check();}}
 const close=event=>{event.preventDefault();event.stopPropagation();dismiss();};
 overlay.addEventListener('click',close);
 overlay.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')close(event);});
 video.addEventListener('playing',()=>{if(active){video.hidden=false;fallback.hidden=true;}});
 video.addEventListener('error',()=>{video.hidden=true;fallback.hidden=false;});
 video.muted=true;video.loop=true;video.playsInline=true;
 overlay.hidden=true;if(enabled())show('idle');
 return{show,dismiss,activity,visibility,isActive:()=>active};
}

const screensaver=createKioskScreensaver({
 overlay:document.querySelector('#screensaver'),video:document.querySelector('#screensaver-video'),fallback:document.querySelector('#screensaver-fallback'),
 surfaces:[document.querySelector('#screen'),document.querySelector('#product-shell')],media:kioskScreensaverVideo,idleMedia:kioskIdleScreensaverVideo,
 enabled:()=>!new URLSearchParams(location.search).has('preview')&&location.hash!=='#screens',
 onShow:()=>miniScreen.reset(),
 onDismiss:()=>{productRequest++;productFrame.contentWindow.postMessage({type:'cancel-product'},location.origin);comboState=null;editingCombo=false;editIndex=null;const scroll=document.querySelector('.catalog-scroll');if(scroll)scroll.scrollTop=0;catalogOffset=0;show(catalogHome());}
});
document.addEventListener('visibilitychange',screensaver.visibility);
for(const name of ['pointerdown','pointermove','wheel','keydown','input','scroll'])document.addEventListener(name,screensaver.activity,{capture:true,passive:true});
addEventListener('message',event=>{if(event.origin===location.origin&&event.source===productFrame.contentWindow&&event.data?.type==='kiosk-activity')screensaver.activity();});
