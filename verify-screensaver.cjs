'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const factory=fs.readFileSync('screensaver.js','utf8').split('const screensaver=createKioskScreensaver')[0],context={document:{activeElement:null,hidden:false}};vm.createContext(context);vm.runInContext(factory,context);
function fixture(media=null,enabled=()=>true){
 let now=0,id=0;const timers=new Map(),node=()=>({hidden:false,inert:false,events:{},addEventListener(name,fn){this.events[name]=fn;},focus(){this.focused=true;}}),overlay=node(),video=node(),fallback=node(),start=node(),surfaces=[node(),node()];video.hidden=true;video.play=()=>{video.plays=(video.plays||0)+1;return Promise.resolve();};video.pause=()=>video.paused=true;
 context.args={overlay,video,fallback,start,surfaces,media,enabled,now:()=>now,schedule:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id;},cancel:id=>timers.delete(id)};
 const controller=vm.runInContext('createKioskScreensaver(args)',context);
 function advance(ms){now+=ms;for(const [id,timer]of [...timers])if(timer.at<=now){timers.delete(id);timer.fn();}}
 return{controller,overlay,video,fallback,start,surfaces,advance,timers};
}
const f=fixture();assert.ok(f.controller.isActive());assert.ok(f.surfaces.every(n=>n.inert));assert.equal(f.video.src,undefined,'No missing video URL before MP4 is supplied');
f.start.events.click({preventDefault(){},stopPropagation(){}});assert.ok(f.overlay.hidden);assert.ok(f.surfaces.every(n=>!n.inert));f.advance(59999);assert.ok(!f.controller.isActive());f.advance(1);assert.ok(f.controller.isActive());
f.controller.dismiss();f.advance(50000);f.controller.activity();f.advance(10000);assert.ok(!f.controller.isActive(),'Activity resets the deadline');f.advance(49999);assert.ok(!f.controller.isActive());f.advance(1);assert.ok(f.controller.isActive());assert.equal(f.timers.size,0);
f.controller.dismiss();context.document.hidden=true;f.advance(61000);context.document.hidden=false;f.controller.visibility();assert.ok(f.controller.isActive(),'Idle time continues while the tab is hidden');
const v=fixture('assets/test-video.mp4');assert.equal(v.video.src,'assets/test-video.mp4');assert.ok(v.video.muted&&v.video.loop&&v.video.playsInline);v.video.events.playing();assert.ok(!v.video.hidden&&v.fallback.hidden);v.video.events.error();assert.ok(v.video.hidden&&!v.fallback.hidden);v.controller.dismiss();assert.ok(v.video.paused);
const preview=fixture(null,()=>false);assert.ok(!preview.controller.isActive()&&preview.overlay.hidden);assert.equal(preview.timers.size,0);
console.log('PASS: screensaver on startup and after 60 idle seconds; activity resets timer; dismiss restores controls; muted loop video and fallback; preview exclusion.');
