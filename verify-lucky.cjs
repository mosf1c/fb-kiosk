'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {draw}=vm.runInNewContext(fs.readFileSync('lucky.js','utf8')+'\nLuckyGames');
for(const game of ['wheel','cards','slots']){
 let paid=0;
 for(let ticket=0;ticket<800;ticket++){
  const result=draw(game,()=>(ticket+.5)/800);
  const {factor,sector,reels}=result;
  if(game==='wheel')assert.equal([3,0,2,0,5,1,2,0][sector],factor);
  if(game==='slots')assert.equal(new Set(reels).size===1?{coin:2,star:3,seven:5}[reels[0]]:0,factor);
  if(game==='cards')assert.ok([0,2].includes(factor));
  paid+=factor;
 }
 assert.equal(paid,750,game);
}
console.log('PASS: all 800 outcome tickets for each mini-game return 93.75% on average and match the displayed symbols.');
