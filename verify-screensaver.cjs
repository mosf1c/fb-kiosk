'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const factory=fs.readFileSync('screensaver.js','utf8').split('const screensaver=createKioskScreensaver')[0],context={document:{activeElement:null,hidden:false}};vm.createContext(context);vm.runInContext(factory,context);
function fixture(enabled=()=>true){
 let returned=0,now=0,id=0;const timers=new Map(),node=()=>({hidden:false,inert:false,events:{},addEventListener(name,fn){this.events[name]=fn;},focus(){this.focused=true;}}),overlay=node(),video=node(),surfaces=[node(),node()];video.hidden=true;video.play=()=>{video.plays=(video.plays||0)+1;return Promise.resolve();};video.pause=()=>video.paused=true;
 const state={remaining:null,respond:null,abandoned:[]};
 function onWarning(remaining,respond){
  state.remaining=remaining;state.respond=respond;
  return {update(ms){state.remaining=ms;},close(){state.remaining=null;state.respond=null;}};
 }
 context.args={overlay,video,surfaces,media:'assets/idle.mp4',enabled,onWarning,onAbandon:expired=>state.abandoned.push(expired),onDismiss:()=>returned++,now:()=>now,schedule:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id;},cancel:id=>timers.delete(id)};
 const controller=vm.runInContext('createKioskScreensaver(args)',context);
 function advance(ms){now+=ms;for(const [id,timer]of [...timers])if(timer.at<=now){timers.delete(id);timer.fn();}}
 return{state,controller,overlay,video,surfaces,advance,timers,returned:()=>returned};
}
const f=fixture();assert.ok(f.controller.isActive(),'Idle video opens on startup');assert.equal(f.video.src,'assets/idle.mp4');assert.ok(f.surfaces.every(n=>n.inert));
f.overlay.events.click({preventDefault(){},stopPropagation(){}});assert.ok(f.overlay.hidden);assert.ok(f.surfaces.every(n=>!n.inert));assert.equal(f.returned(),1);f.controller.dismiss();assert.equal(f.returned(),1);
f.advance(19000);f.controller.activity();f.advance(19999);assert.equal(f.state.remaining,null);
f.advance(1);assert.equal(f.state.remaining,10000);assert.ok(f.surfaces.every(n=>n.inert));
f.advance(3000);assert.equal(f.state.remaining,7000);
f.controller.activity();f.advance(1000);assert.equal(f.state.remaining,6000,'Only explicit actions affect a warning');
f.state.respond('continue');assert.ok(f.surfaces.every(n=>!n.inert));
assert.deepEqual(f.state.abandoned,[]);assert.equal(f.timers.size,1);
f.advance(20000);f.state.respond('cancel');
assert.deepEqual(f.state.abandoned,[false]);assert.ok(!f.controller.isActive());
f.advance(20000);assert.equal(f.state.remaining,10000);
f.advance(9999);assert.equal(f.state.remaining,1);assert.ok(!f.controller.isActive());
f.advance(1);assert.ok(f.controller.isActive());assert.equal(f.video.src,'assets/idle.mp4');
assert.equal(f.state.remaining,null);assert.deepEqual(f.state.abandoned,[false,true]);
assert.ok(f.video.muted&&f.video.loop&&f.video.playsInline);
f.video.events.playing();assert.ok(!f.video.hidden);
f.video.events.error();assert.ok(f.video.hidden);f.controller.dismiss();assert.ok(f.video.paused);
context.document.hidden=true;f.advance(61000);context.document.hidden=false;f.controller.visibility();assert.ok(f.controller.isActive());assert.equal(f.video.src,'assets/idle.mp4');f.controller.dismiss();
const preview=fixture(()=>false);preview.controller.show();assert.ok(!preview.controller.isActive()&&preview.overlay.hidden);assert.equal(preview.timers.size,0);
const html=fs.readFileSync('index.html','utf8');assert.ok(!/Коснитесь экрана|screensaver-start|screensaver-fallback/.test(html),'The screensaver must not have a visible button or touch caption');
const live=fs.readFileSync('kiosk-live.js','utf8'),bound=[];context.hit=(ctx,node,fn)=>bound.push({node,fn});let opened=0,clock=0;
context.performance={now:()=>clock};context.scenarios={open(){opened++;}};
vm.runInContext('function wireScenarioLogo(ctx){'+live.replace(/\r/g,'').split('function wireScenarioLogo(ctx){')[1].split('\n}')[0]+'\n}',context);
const screens=require('./draft-data/screens.json');for(const id of ['525:15907','525:14596','525:17215']){context.catalog={data:screens[id]};vm.runInContext('wireScenarioLogo(catalog)',context);}assert.equal(bound.length,3);
bound[0].fn();clock=200;bound[0].fn();
clock=1001;bound[0].fn();assert.equal(opened,0,'First tap timed out');
clock=1100;bound[0].fn();assert.equal(opened,1,'Three taps in a sliding second');
clock=1150;bound[0].fn();assert.equal(opened,1,'Counter resets after opening');
bound[1].fn();bound[1].fn();assert.equal(opened,1,'Taps cannot span catalogs');
console.log('PASS: Pikador startup, inactivity, cancellation, no placeholder, preview exclusion and triple-tap scenarios.');
