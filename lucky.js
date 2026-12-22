'use strict';
const LuckyGames=(()=>{
 const previews=[
  {"id":"889:53902","name":"K-061 / Личный кабинет / Баллы / Мне повезет","game":"entry"},
  {"id":"889:54102","name":"K-061 / Мне повезет / Колесо","game":"wheel"},
  {"id":"889:54338","name":"K-061 / Мне повезет / Карты","game":"cards"},
  {"id":"889:54610","name":"K-061 / Мне повезет / Барабаны","game":"slots"},
  {"id":"889:54931","name":"K-061 / Мне повезет / Джекпот","game":"jackpot"},
  {"id":"889:55185","name":"K-061 / Мне повезет / Колесо / Выигрыш","game":"wheelWin"},
  {"id":"889:55417","name":"K-061 / Мне повезет / Карты / Выигрыш","game":"cardsWin"},
  {"id":"889:55657","name":"K-061 / Мне повезет / Барабаны / Выигрыш","game":"slotsWin"}
 ];
 const stakes=[10,25,50,100],sectors=[3,0,2,0,5,1,2,0];
 // Each game pays 750 points per 800 staked in expectation, including the stake.
 // Choose the multiplier first, then one of the matching visual outcomes.
 const weights={
  wheel:[[0,410],[1,168],[2,140],[3,54],[5,28]],
  cards:[[0,425],[2,375]],
  slots:[[0,522],[2,160],[3,80],[5,38]]
 };
 const symbols=['star','seven','coin'];
 function draw(game,random=Math.random){
  let ticket=Math.floor(random()*800);
  let factor=0;
  for(const [value,weight] of weights[game]){
   if(ticket<weight){factor=value;break;}
   ticket-=weight;
  }
  const pick=list=>list[Math.floor(random()*list.length)];
  if(game==='wheel'){
   const sector=pick(sectors.map((value,i)=>value===factor?i:-1).filter(i=>i>=0));
   return {factor,sector};
  }
  if(game==='slots'){
   const match={2:'coin',3:'star',5:'seven'}[factor];
   const reels=Array.from({length:3},()=>match||pick(symbols));
   if(!match&&reels.every(s=>s===reels[0]))reels[2]=pick(symbols.filter(s=>s!==reels[0]));
   return {factor,reels};
  }
  return {factor};
 }
 const tr=(ru,en)=>kioskLanguage()==='en'?en:ru;
 const points=n=>formatKioskNumber(n)+tr(' баллов',' points');
 const text=(cls,value)=>{const e=element('div',cls);e.textContent=value;return e;};
 function button(cls,label,click){
  const b=element('button',cls);b.textContent=label;b.onclick=click;return b;
 }
 function icon(name){
  const img=element('img');
  img.alt='';img.draggable=false;
  img.src='assets/'+(name==='account-coins'?'':'lucky/')+name+'.svg';
  return img;
 }
 function layer(host,name,x,y,angle=0){
  const img=icon(name);
  img.className='lucky-layer';
  Object.assign(img.style,{left:x+'px',top:y+'px',rotate:angle+'deg'});
  host.append(img);
  return img;
 }
 function wheel(kind='wheel',sector=0){
  const size={wheel:544,result:434,mini:96}[kind];
  const mini=kind==='mini',cx=size/2,cy=size*(mini ? .48245 : .52965);
  const box=element('div','lucky-wheel');
  box.style.setProperty('--diameter',size+'px');
  const rotor=element('div','lucky-rotor');
  rotor.style.transformOrigin=cx+'px '+cy+'px';
  const angle=-45*sector;
  rotor.style.transform='rotate('+angle+'deg)';
  layer(box,kind+'-edge',cx,cy+size*.064);
  layer(box,kind+'-dimensional-rim',cx,cy+size*.012);
  box.append(rotor);
  layer(rotor,kind+'-eight-equal-sectors',cx,cy);
  layer(box,kind+'-wheel-surface-finish',cx+size*.005,cy-size*.005);
  layer(box,kind+'-pearl-lights',cx,cy);
  layer(box,kind+'-central-hub',cx,cy+size*.0105);
  if(!mini)layer(box,kind+'-golden-clicker',cx,size*.122);
  sectors.forEach((value,i)=>{
   const a=i*Math.PI/4;
   const label=text('lucky-sector',value?'×'+value:'0');
   label.style.left=cx+size*.248*Math.sin(a)+'px';
   label.style.top=cy-size*.248*Math.cos(a)+'px';
   label.style.rotate=-angle+'deg';
   rotor.append(label);
  });
  return box;
 }
 function cardFace(selected,factor){
  const face=element('span','lucky-face'+(selected?' large':'')+(factor!==undefined?' open':''));
  const inside=element('span','lucky-inlay');
  face.append(inside);
  const star=selected?'card-embossed-star1':'card-embossed-star';
  layer(face,star,selected?42:39,selected?42:39);
  layer(face,star,selected?189:173,selected?284:260);
  if(factor===undefined)layer(face,selected?'card-medal-big':'card-medal',selected?116:106,selected?170.5:156);
  else inside.append(icon('face-embossed-star1'),text('','×'+factor));
  return face;
 }
 function cards(index,onSelect,factor){
  const box=element('div','lucky-cards');
  for(let i=0;i<3;i++){
   const active=index===i;
   const card=button('lucky-card','',()=>onSelect(i));
   card.setAttribute('aria-label',tr('Карта ','Card ')+(i+1));
   card.setAttribute('aria-pressed',String(active));
   card.disabled=active||factor!==undefined;
   card.append(cardFace(active,active?factor:undefined));
   box.append(card);
  }
  if(factor===undefined)box.style.setProperty('--selected',index);
  else box.classList.add('revealed');
  return box;
 }
 function reelIcon(symbol){
  const item=element('div','lucky-symbol');
  if(symbol==='seven')item.append(text('lucky-seven','7'));
  else if(symbol==='star')item.append(icon('slot-embossed-star1'));
  else layer(item,'slot-hero-coin1',119,64,-18);
  return item;
 }
 function machine(reels=symbols){
  const frame=element('div','lucky-machine'),body=element('div','lucky-machine-body');
  frame.append(body);
  for(const name of reels){
   const reel=element('div','lucky-reel');
   layer(reel,'slot-hero-coin',120,-35,-18);
   layer(reel,'slot-embossed-star',101,284);
   reel.append(reelIcon(name));body.append(reel);
  }
  for(const x of [25,703])for(let i=0;i<7;i++)layer(frame,'slot-lamp',x,45+i*43);
  return frame;
 }
 function artwork(game,card,select,result){
  const scene=element('div','lucky-scene '+game+(result?' finished':''));
  if(game==='wheel'){
   if(result?.factor>1){
    layer(scene,'result-left-confetti',146,203);
    layer(scene,'result-right-confetti',663,195);
    layer(scene,'result-sparkles',410,268);
   }
   scene.append(wheel(result?'result':'wheel',result?.sector));
  }else if(game==='cards')scene.append(cards(card,select,result?.factor));
  else scene.append(machine(result?.reels));
  return scene;
 }
 function jackpot(){
  const scene=element('div','lucky-scene jackpot');
  const coins=element('div','lucky-pot');
  scene.append(coins);
  const layers=[
   ['jackpot-soft-ground-shadow',312,338],
   ['jackpot-left-confetti',131,142],
   ['jackpot-right-confetti',477,137],
   ['jackpot-sparkles',308,187],
   ['jackpot-rear-pile',308,261],
   ['jackpot-left-bottom-coin',160,306],
   ['jackpot-left-middle-coin',157,288],
   ['jackpot-left-top-coin',162,271],
   ['jackpot-right-bottom-coin',469,313],
   ['jackpot-right-middle-coin',462,295],
   ['jackpot-right-top-coin',467,277],
   ['jackpot-hero-coin',318,165,-18],
   ['jackpot-left-leaning-coin',225,275,-28],
   ['jackpot-right-leaning-coin',389,277,23],
   ['jackpot-center-front-stack',309,299],
   ['jackpot-foreground-left-coin',212,328,-9],
   ['jackpot-foreground-right-coin',403,330,10],
   ['jackpot-coin-glints',370,208]
  ];
  for(const args of layers)layer(coins,...args);
  return scene;
 }

 function attach({host,content,summary,balance,masked,previewOnly,showGames}){
  const value=balance.querySelector('strong');
  const target=button('lucky-unlock','',tap);
  value.replaceWith(target);
  target.append(value,balance.querySelector('img'));
  const taps=[];
  function tap(){
   if(previewOnly||gamesUnlocked)return;
   const now=performance.now();
   taps.push(now);
   while(now-taps[0]>1000)taps.shift();
   if(taps.length===3){
    gamesUnlocked=true;
    reveal(true);
   }
  }
  function reveal(animate){
   target.disabled=true;
   const banner=button('lucky-entry','',()=>open(host,masked));
   const info=element('span');
   info.append(text('',tr('Мини-игры','Mini-games')),text('',tr('Умножьте баллы до 5 раз','Multiply your points up to 5×')));
   banner.append(wheel('mini'),info,text('',tr('Мне повезет','I’m feeling lucky')));
   content.insertBefore(banner,summary);
   if(animate){
    const sheet=content.parentElement;
    sheet.animate([{height:'682px'},{height:'866px'}],{duration:280,easing:'ease-out'});
    banner.animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'});
   }
  }
  if(previewOnly?showGames:gamesUnlocked)reveal(false);
 }
 function animatePlay(scene,game,result){
  const spin={duration:1850,easing:'cubic-bezier(.15,.55,.16,1)',fill:'forwards'};
  if(game==='wheel'){
   const rotor=scene.querySelector('.lucky-rotor');
   const end=1080-45*result.sector;
   rotor.animate([{transform:'rotate(0deg)'},{transform:'rotate('+end+'deg)'}],spin);
   for(const label of rotor.querySelectorAll('.lucky-sector')){
    label.animate([{rotate:'0deg'},{rotate:-end+'deg'}],spin);
   }
   return spin.duration;
  }
  if(game==='cards'){
   const selected=scene.querySelector('[aria-pressed=true]');
   selected.append(cardFace(true,result.factor));
   scene.classList.add('revealed');
   selected.animate([{transform:'rotateY(0)'},{transform:'rotateY(180deg)'}],
    {duration:640,easing:'ease-in-out',fill:'forwards'});
   return 640;
  }
  scene.querySelectorAll('.lucky-reel').forEach((reel,i)=>{
   const strip=element('div','lucky-strip');
   strip.append(reel.querySelector('.lucky-symbol'));
   for(let j=1;j<8+i*2;j++)strip.append(reelIcon(symbols[(i+j)%3]));
   strip.append(reelIcon(result.reels[i]));
   reel.append(strip);
   const end=-168*(strip.children.length-1);
   strip.animate([{transform:'translateY(0)'},{transform:'translateY('+end+'px)'}],
    {...spin,duration:1050+i*320,easing:'cubic-bezier(.35,.05,.22,1)'});
  });
  return 1690;
 }
 function open(host,masked,example){
  const previewOnly=!!example;
  let game=example?.replace('Win','')||'wheel';
  if(game==='jackpot')game='wheel';
  let card=1,stake=50,timer,busy=false;
  const title=tr('Мне повезет','I’m feeling lucky');
  const {panel,content}=KioskDialogs.open(host,'order-dialog lucky-dialog',title,{
   previewOnly,onClose:()=>clearTimeout(timer)
  });
  const tabs={wheel:tr('Колесо','Wheel'),cards:tr('Карты','Cards'),slots:tr('Барабаны','Slots')};
  function gameActions(label,action){
   return OrderUI.actions(content,tr('В кабинет','My account'),label,
    ()=>OrderUI.account(host,loyaltyTerms(),masked),action);
  }
  function render(){
   const balance=previewOnly?1392:loyaltyTerms().balance;
   if(stake>balance)stake=stakes.filter(n=>n<=balance).at(-1)||10;
   const tabsRow=element('div','lucky-tabs');
   for(const [id,label] of Object.entries(tabs)){
    const tab=button('',label,()=>{game=id;render();});
    tab.disabled=game===id;
    tab.setAttribute('aria-pressed',String(tab.disabled));
    tabsRow.append(tab);
   }
   const amount=text('lucky-balance',tr('Баланс','Balance'));
   amount.append(text('',formatKioskNumber(balance)),icon('balance-coins'));
   let scene=artwork(game,card,select);
   function select(index){
    if(busy)return;
    card=index;
    const updated=artwork('cards',card,select);
    scene.replaceWith(updated);scene=updated;
    scene.querySelector('[aria-pressed=true]').animate([{transform:'translateY(30px) scale(.93)'},{transform:'none'}],{duration:200,easing:'ease-out'});
   }
   const bets=element('div','lucky-bets');
   const caption=text('',tr('Ваша ставка','Your stake'));
   const choices=element('div','lucky-choices');
   for(const n of stakes){
    const choice=button('',n,()=>{stake=n;update();});
    choice.append(icon('stake-coins'));
    choice.value=n;
    choices.append(choice);
   }
   bets.append(caption,choices);
   content.replaceChildren(OrderUI.heading(title),tabsRow,amount,scene,bets);
   const {primary}=gameActions('',play);
   function update(){
    for(const choice of choices.children){
     const n=Number(choice.value);
     choice.disabled=n>balance||n===stake;
     choice.setAttribute('aria-pressed',String(n===stake&&n<=balance));
    }
    primary.disabled=balance<stake;
    const verb=game==='cards'?tr('Открыть за ','Open for '):tr('Крутить за ','Spin for ');
    primary.textContent=primary.disabled?tr('Не хватает баллов','Not enough points'):verb+points(stake);
   }
   update();
   function play(){
    if(busy||previewOnly||stake>loyaltyTerms().balance)return;
    busy=true;
    const result=draw(game);
    const next=balance+stake*(result.factor-1);
    // Settle exactly once, even if the dialog is dismissed during playback.
    settleGame(next);
    content.inert=true;
    amount.firstElementChild.textContent=formatKioskNumber(balance-stake);
    const duration=animatePlay(scene,game,result);
    timer=setTimeout(()=>finish(result,next),duration+550);
   }
  }
  function finish(result,next){
   const {factor}=result,prize=stake*factor;
   const pot=game==='wheel'&&factor===5;
   const titles={wheel:tr('Колесо удачи','Lucky wheel'),cards:tr('Счастливая карта','Lucky card'),slots:tr('Три в ряд','Three in a row')};
   const headline=pot?tr('Джекпот!','Jackpot!'):factor===0?tr('Без выигрыша','No win'):factor===1?tr('Ставка вернулась','Stake returned'):titles[game];
   const payout=factor?'+'+points(prize):'−'+points(stake);
   const reward=element('div','lucky-reward');
   if(pot||game==='cards'){
    const description=pot?tr('Ставка в '+points(stake)+' выросла в 5 раз','Your '+stake+'-point stake grew fivefold'):
     factor?tr('Ваша карта удвоила ставку в '+points(stake),'Your card doubled your '+stake+'-point stake'):
     tr('На карте выпал ноль','Your card showed zero');
    reward.classList.add(pot?'big':'simple');
    reward.append(text('',payout),text('',description));
   }else{
    const label=factor>1?tr('Ваш выигрыш','Your winnings'):factor?tr('Возврат ставки','Stake returned'):tr('Ваша ставка','Your stake');
    const calculation=text('lucky-breakdown',label);
    calculation.append(text('',points(stake)+' × '+factor));
    reward.append(calculation,text('lucky-prize',payout),icon('win-coins'));
   }
   const total=text('account-total',tr('Ваш баланс','Your balance'));
   total.append(element('strong','',formatKioskNumber(next)),icon('account-coins'));
   content.inert=false;
   content.replaceChildren(OrderUI.heading(headline),pot?jackpot():artwork(game,card,null,result),reward,total);
   gameActions(tr('Продолжить','Continue'),()=>{busy=false;render();});
   if(!previewOnly)reward.animate([{opacity:0,transform:'scale(.93)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'});
  }
  const sample={
   jackpot:{factor:5},wheelWin:{factor:3,sector:0},cardsWin:{factor:2},slotsWin:{factor:5,reels:['seven','seven','seven']}
  }[example];
  if(sample)finish(sample,1392+stake*(sample.factor-1));
  else render();
  if(!previewOnly)panel.animate([{opacity:.4,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
 }
 return {attach,draw,previews,preview:(host,game)=>open(host,null,game)};
})();
