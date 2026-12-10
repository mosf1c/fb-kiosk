'use strict';
// Relative MP4 path with a content hash for reliable updates.
const kioskScreensaverVideo='assets/screensaver-franklins-gta-2051e12970.mp4';

function createKioskScreensaver({overlay,video,fallback,start,surfaces,media=null,enabled=()=>true,onDismiss=()=>{}}){
 let active=false;
 function play(){if(media)video.play()?.catch(()=>{video.hidden=true;fallback.hidden=false;});}
 function show(){
  if(!enabled()||active)return;active=true;
  overlay.hidden=false;for(const surface of surfaces)surface.inert=true;
  start.focus({preventScroll:true});play();
 }
 function dismiss(){
  if(!active)return;active=false;overlay.hidden=true;video.pause();for(const surface of surfaces)surface.inert=false;
  onDismiss();
 }
 function visibility(){if(document.hidden)video.pause();else if(active)play();}
 start.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();dismiss();});
 video.addEventListener('playing',()=>{if(active){video.hidden=false;fallback.hidden=true;}});
 video.addEventListener('error',()=>{video.hidden=true;fallback.hidden=false;});
 video.muted=true;video.loop=true;video.playsInline=true;if(media)video.src=media;
 overlay.hidden=true;
 return{show,dismiss,visibility,isActive:()=>active};
}

const screensaver=createKioskScreensaver({
 overlay:document.querySelector('#screensaver'),video:document.querySelector('#screensaver-video'),fallback:document.querySelector('#screensaver-fallback'),start:document.querySelector('#screensaver-start'),
 surfaces:[document.querySelector('#screen'),document.querySelector('#product-shell')],media:kioskScreensaverVideo,
 enabled:()=>!new URLSearchParams(location.search).has('preview')&&location.hash!=='#screens',
 onDismiss:()=>{productRequest++;productFrame.contentWindow.postMessage({type:'cancel-product'},location.origin);comboState=null;editingCombo=false;editIndex=null;const scroll=document.querySelector('.catalog-scroll');if(scroll)scroll.scrollTop=0;catalogOffset=0;show(catalogHome());}
});
document.addEventListener('visibilitychange',screensaver.visibility);
