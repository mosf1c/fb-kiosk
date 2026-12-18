'use strict';
// Relative MP4 path with a content hash for reliable updates.
const kioskScreensaverVideo='assets/screensaver-franklins-gta-2051e12970.mp4';
const kioskIdleScreensaverVideo='assets/screensaver-pikador-7de903fa30.mp4';

function createKioskScreensaver({overlay,video,fallback,surfaces,media=null,idleMedia=null,enabled=()=>true,onShow=()=>{},onDismiss=()=>{},onWarning,onAbandon,now=()=>Date.now(),schedule=setTimeout,cancel=clearTimeout}){
 const idleDelay=20000,warningDuration=10000;
 let warning=null,modeShown=null;
 let active=false,currentMedia=null,lastActivity=now(),timer=null,playRequest=0;
 function play(){if(currentMedia){const request=++playRequest;video.play()?.catch(()=>{if(request===playRequest&&active){video.hidden=true;fallback.hidden=false;}});}}
 function show(mode='manual'){
  if(!enabled()||active||warning)return;modeShown=mode;cancel(timer);timer=null;active=true;onShow();
  const selected=mode==='idle'?idleMedia:media;
  if(selected!==currentMedia){playRequest++;video.pause();video.hidden=true;fallback.hidden=false;currentMedia=selected;if(selected)video.src=selected;}
  if(currentMedia&&video.readyState>0)video.currentTime=0;
  overlay.hidden=false;for(const surface of surfaces)surface.inert=true;
  overlay.focus({preventScroll:true});play();
 }
 function scheduleCheck(delay){
  cancel(timer);
  timer=schedule(check,delay);
 }
 function respond(action){
  if(!warning)return;
  if(now()>=lastActivity+idleDelay+warningDuration)action='expired';
  cancel(timer);timer=null;
  warning.close();warning=null;
  for(const surface of surfaces)surface.inert=false;
  if(action==='expired'){
   onAbandon(true);
   show('idle');
   return;
  }
  if(action==='cancel')onAbandon(false);
  activity();
 }
 function check(){
  timer=null;
  if(!enabled()||active)return;
  const left=lastActivity+idleDelay-now();
  if(left>0){scheduleCheck(left);return;}
  const remaining=left+warningDuration;
  if(remaining<=0){
   if(warning)respond('expired');
   else{onAbandon(true);show('idle');}
   return;
  }
  if(!warning){
   for(const surface of surfaces)surface.inert=true;
   warning=onWarning(remaining,respond);
  }else warning.update(remaining);
  scheduleCheck(remaining%1000||1000);
 }
 function activity(){
  if(active||warning||!enabled())return;
  lastActivity=now();
  if(timer===null)scheduleCheck(idleDelay);
 }
 function dismiss(){
  if(!active)return;active=false;playRequest++;overlay.hidden=true;video.pause();for(const surface of surfaces)surface.inert=false;
  onDismiss(modeShown);activity();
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
 surfaces:[stage,document.querySelector('#mini-restore')],media:kioskScreensaverVideo,idleMedia:kioskIdleScreensaverVideo,
 enabled:()=>!preview&&location.hash!=='#screens',
 onShow:()=>miniScreen.reset(),
 onWarning:(remaining,respond)=>KioskDialogs.idleWarning(document.getElementById('viewport'),remaining,respond),
 onAbandon:abandonOrder,
 onDismiss:mode=>menuReady.then(()=>{
  if(!screens||screensaver.isActive())return;
  if(mode==='idle')openServing();
  else{
   const scroll=document.querySelector('.catalog-scroll');
   if(scroll)scroll.scrollTop=0;
   catalogOffset=0;show(catalogHome());
  }
 })
});
document.addEventListener('visibilitychange',screensaver.visibility);
for(const name of ['pointerdown','pointermove','wheel','keydown','input','scroll'])document.addEventListener(name,screensaver.activity,{capture:true,passive:true});
addEventListener('message',event=>{if(event.origin===location.origin&&event.source===productFrame.contentWindow&&event.data?.type==='kiosk-activity')screensaver.activity();});
