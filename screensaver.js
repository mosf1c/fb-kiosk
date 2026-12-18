'use strict';
// Relative MP4 path with a content hash for reliable updates.
const kioskIdleScreensaverVideo='assets/screensaver-pikador-c842abbde0.mp4';

function createKioskScreensaver({overlay,video,surfaces,media,enabled=()=>true,onShow=()=>{},onDismiss=()=>{},onWarning,onAbandon,now=()=>Date.now(),schedule=setTimeout,cancel=clearTimeout}){
 const idleDelay=20000,warningDuration=10000;
 let warning=null,active=false,lastActivity=now(),timer=null;
 function play(){video.play()?.catch(()=>{video.hidden=true;});}
 function show(){
  if(!enabled()||active||warning)return;
  cancel(timer);timer=null;active=true;onShow();
  video.hidden=true;
  if(!video.src||video.error)video.src=media;
  else if(video.readyState>0)video.currentTime=0;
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
   show();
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
   else{onAbandon(true);show();}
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
  if(!active)return;active=false;overlay.hidden=true;video.pause();for(const surface of surfaces)surface.inert=false;
  onDismiss();activity();
 }
 function visibility(){if(document.hidden)video.pause();else if(active)play();else{cancel(timer);check();}}
 const close=event=>{event.preventDefault();event.stopPropagation();dismiss();};
 overlay.addEventListener('click',close);
 overlay.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')close(event);});
 video.addEventListener('playing',()=>{if(active)video.hidden=false;});
 video.addEventListener('error',()=>{video.hidden=true;});
 video.muted=true;video.loop=true;video.playsInline=true;
 overlay.hidden=true;if(enabled())show();
 return{show,dismiss,activity,visibility,isActive:()=>active};
}

const screensaver=createKioskScreensaver({
 overlay:document.querySelector('#screensaver'),video:document.querySelector('#screensaver-video'),
 surfaces:[stage,document.querySelector('#mini-restore')],media:kioskIdleScreensaverVideo,
 enabled:()=>!scenarios.active()&&!preview&&location.hash!=='#screens',
 onShow:()=>miniScreen.reset(),
 onWarning:(remaining,respond)=>KioskDialogs.idleWarning(document.getElementById('viewport'),remaining,respond),
 onAbandon:abandonOrder,
 onDismiss:()=>menuReady.then(()=>{
  if(screens&&!screensaver.isActive())openServing();
 })
});
document.addEventListener('visibilitychange',screensaver.visibility);
for(const name of ['pointerdown','pointermove','wheel','keydown','input','scroll'])document.addEventListener(name,screensaver.activity,{capture:true,passive:true});
addEventListener('message',event=>{if(event.origin===location.origin&&event.source===productFrame.contentWindow&&event.data?.type==='kiosk-activity')screensaver.activity();});
