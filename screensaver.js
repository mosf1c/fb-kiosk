'use strict';
// Set this to a relative MP4 asset path once the final video is supplied.
const kioskScreensaverVideo=null;

function createKioskScreensaver({overlay,video,fallback,start,surfaces,media=null,enabled=()=>true,now=()=>Date.now(),schedule=setTimeout,cancel=clearTimeout}){
 const idleMs=60000;let lastActivity=now(),timer=null,active=false,previousFocus=null;
 function play(){if(media)video.play()?.catch(()=>{video.hidden=true;fallback.hidden=false;});}
 function show(){
  if(!enabled())return;cancel(timer);timer=null;active=true;previousFocus=document.activeElement;
  overlay.hidden=false;for(const surface of surfaces)surface.inert=true;
  start.focus({preventScroll:true});play();
 }
 function check(){timer=null;if(!enabled())return;const remaining=idleMs-(now()-lastActivity);if(remaining<=0)show();else timer=schedule(check,remaining);}
 function activity(){if(active||!enabled())return;lastActivity=now();if(timer===null)timer=schedule(check,idleMs);}
 function dismiss(){
  if(!active)return;active=false;overlay.hidden=true;video.pause();for(const surface of surfaces)surface.inert=false;
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});lastActivity=now();cancel(timer);timer=schedule(check,idleMs);
 }
 function visibility(){if(document.hidden)video.pause();else if(active)play();else{cancel(timer);check();}}
 start.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();dismiss();});
 video.addEventListener('playing',()=>{if(active){video.hidden=false;fallback.hidden=true;}});
 video.addEventListener('error',()=>{video.hidden=true;fallback.hidden=false;});
 video.muted=true;video.loop=true;video.playsInline=true;if(media)video.src=media;
 overlay.hidden=true;if(enabled())show();
 return{activity,dismiss,visibility,isActive:()=>active};
}

const screensaver=createKioskScreensaver({
 overlay:document.querySelector('#screensaver'),video:document.querySelector('#screensaver-video'),fallback:document.querySelector('#screensaver-fallback'),start:document.querySelector('#screensaver-start'),
 surfaces:[document.querySelector('#screen'),document.querySelector('#product-shell')],media:kioskScreensaverVideo,
 enabled:()=>!new URLSearchParams(location.search).has('preview')&&location.hash!=='#screens'
});
for(const name of ['pointerdown','pointermove','wheel','keydown','input','scroll'])document.addEventListener(name,screensaver.activity,{capture:true,passive:true});
document.addEventListener('visibilitychange',screensaver.visibility);
addEventListener('message',event=>{if(event.origin===location.origin&&event.source===document.querySelector('#product-frame').contentWindow&&event.data?.type==='kiosk-activity')screensaver.activity();});
