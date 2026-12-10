'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const factory=fs.readFileSync('screensaver.js','utf8').split('const screensaver=createKioskScreensaver')[0],context={document:{activeElement:null,hidden:false}};vm.createContext(context);vm.runInContext(factory,context);
function fixture(media=null,enabled=()=>true){
 let returned=0;const node=()=>({hidden:false,inert:false,events:{},addEventListener(name,fn){this.events[name]=fn;},focus(){this.focused=true;}}),overlay=node(),video=node(),fallback=node(),start=node(),surfaces=[node(),node()];video.hidden=true;video.play=()=>{video.plays=(video.plays||0)+1;return Promise.resolve();};video.pause=()=>video.paused=true;
 context.args={overlay,video,fallback,start,surfaces,media,enabled,onDismiss:()=>returned++};
 const controller=vm.runInContext('createKioskScreensaver(args)',context);
 return{controller,overlay,video,fallback,start,surfaces,returned:()=>returned};
}
const f=fixture();assert.ok(!f.controller.isActive()&&f.overlay.hidden,'No screensaver on startup');assert.equal(f.video.src,undefined);f.controller.visibility();assert.ok(!f.controller.isActive(),'Returning to the browser must not open the screensaver');
f.controller.show();assert.ok(f.controller.isActive());assert.ok(f.surfaces.every(n=>n.inert));f.controller.show();assert.equal(f.returned(),0);
f.start.events.click({preventDefault(){},stopPropagation(){}});assert.ok(f.overlay.hidden);assert.ok(f.surfaces.every(n=>!n.inert));assert.equal(f.returned(),1,'A second tap returns to the main catalog');f.controller.dismiss();assert.equal(f.returned(),1);
const v=fixture('assets/test-video.mp4');assert.equal(v.video.src,'assets/test-video.mp4');assert.ok(v.video.muted&&v.video.loop&&v.video.playsInline);v.controller.show();v.video.events.playing();assert.ok(!v.video.hidden&&v.fallback.hidden);v.video.events.error();assert.ok(v.video.hidden&&!v.fallback.hidden);v.controller.dismiss();assert.ok(v.video.paused);
const preview=fixture(null,()=>false);preview.controller.show();assert.ok(!preview.controller.isActive()&&preview.overlay.hidden);
assert.ok(!/setTimeout|60000|kiosk-activity/.test(fs.readFileSync('screensaver.js','utf8')),'No idle timer or activity relay remains');
const live=fs.readFileSync('kiosk-live.js','utf8'),bound=[];context.hit=(ctx,node,fn)=>bound.push({node,fn});context.screensaver=f.controller;vm.runInContext('function wireScreensaverLogo(ctx){'+live.replace(/\r/g,'').split('function wireScreensaverLogo(ctx){')[1].split('\n}')[0]+'\n}',context);
const screens=require('./draft-data/screens.json');for(const id of ['525:15907','525:14596','525:17215']){context.catalog={data:screens[id]};vm.runInContext('wireScreensaverLogo(catalog)',context);}assert.equal(bound.length,3);bound[0].fn();assert.ok(f.controller.isActive());
console.log('PASS: logo opens screensaver; second tap returns home; no startup, idle or tab-return activation; muted loop video and fallback; preview exclusion.');
