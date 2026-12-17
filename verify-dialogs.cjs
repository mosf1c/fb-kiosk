'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const menu=require('./draft-data/products.json'),screens=Object.values(require('./draft-data/screens.json'));
const storage=new Map();
class Element {
 constructor(){this.children=[];this.attrs={};this.inert=false;}
 append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node);}}
 replaceChildren(...nodes){this.children=[];this.append(...nodes);}
 remove(){this.parent.children=this.parent.children.filter(c=>c!==this);}
 setAttribute(key,value){this.attrs[key]=value;}
 focus(){}
 querySelectorAll(selector){assert.equal(selector,'.facts-variants button');return this.children.find(n=>n.className==='facts-variants').children;}
}
const document={documentElement:{},createElement:()=>new Element(),querySelectorAll:()=>[],addEventListener(){},removeEventListener(){}};
let timer=null;
const context=vm.createContext({document,setTimeout(fn,ms){timer={fn,ms};return timer;},clearTimeout(){timer=null;},sessionStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}});
for(const file of ['english.js','dialogs.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
const {englishText,kioskText,syncKioskLanguage,nutritionValues}=context,dialogs=vm.runInContext('KioskDialogs',context);
const host=new Element(),background=new Element();
host.append(background);
const content=()=>host.children[1].children[0].children[0].children;
assert.equal(kioskText('Назад'),'Назад');
dialogs.language(host,syncKioskLanguage);
assert.equal(background.inert,true);
content()[2].onclick();
assert.equal(kioskText('Назад'),'Back');
assert.equal(background.inert,true);
assert.equal(content()[2].attrs['aria-pressed'],'true');
assert.equal(timer.ms,1000);
timer.fn();
assert.equal(kioskText('Назад'),'Back');
assert.equal(background.inert,false);
assert.equal(host.children.length,1);
const labels=[...screens.flatMap(s=>s.nodes.map(n=>n.text)),...menu.flatMap(p=>[
 p.name,p.description,...p.variants.flatMap(v=>[v.name,v.label]),...p.modifiers.map(m=>m.name),
 ...(p.combo||[]).flatMap(step=>[step.name,...step.options.map(option=>option.name)])
]),...require('./draft-data/drinks.json').map(d=>d.name)];
for(const label of labels.filter(Boolean))assert.doesNotMatch(englishText(label),/[а-яё]/i,label);
assert.equal(kioskText('Добавить: Бекон, Сыр × 5'),'Add: Bacon, Cheese × 5');
assert.equal(kioskText('Списать 1 392 баллов'),'Use 1 392 points');
assert.equal(kioskText('Наггетсы 9 шт.'),'Nuggets 9 pcs');
assert.equal(kioskText('Капучино 0,3 л'),'Cappuccino 0.3 L');
for(const variant of menu.flatMap(p=>p.variants)){
 const data=variant.nutrition;
 if(!data)continue;
 assert.equal(data.values.length,4);
 assert.ok(nutritionValues(data,true).every(value=>Number.isFinite(value)&&value>=0));
 assert.ok(data.ingredients&&data.ingredientsEn);
 assert.equal(!!data.warning,!!data.warningEn);
 assert.doesNotMatch(data.ingredientsEn+(data.warningEn||''),/[а-яё]/i);
}
const burger=menu.find(p=>p.id==='P021').variants[0];
assert.deepEqual([...nutritionValues(burger.nutrition,false)],[270,8,14,28]);
assert.deepEqual([...nutritionValues(burger.nutrition,true)],[297,8.8,15.4,30.8]);
const nuggets=menu.find(p=>p.id==='P034').variants;
dialogs.facts(host,nuggets,null);
content()[1].children[1].onclick();
assert.equal(content()[0].children[0].textContent,'Nuggets 9 pcs');
content().at(-2).children[1].onclick();
assert.equal(content().at(-1).children[0].children[0].textContent,'455');
dialogs.close();
dialogs.language(host,syncKioskLanguage);
content()[1].onclick();
host.children[1].children[0].children[1].onclick();
assert.equal(storage.get('kiosk-lang'),'ru');
assert.equal(kioskText('Назад'),'Назад');
const displayedNutrition=()=>Array.from(content().at(-1).children,stat=>stat.children[0].textContent);
dialogs.facts(host,[{...burger,nutrition:{...burger.nutrition,weight:'200 г',values:[12.5,0.64,1.26,2]}}],0);
assert.deepEqual(displayedNutrition(),['13','0,6 г','1,3 г','2 г']);
content().at(-2).children[1].onclick();
assert.deepEqual(displayedNutrition(),['25','1,3 г','3 г','4 г']);
dialogs.close();
dialogs.facts(host,[{name:'Тест'}],0);
assert.equal(content()[1].textContent,'Состав и КБЖУ для этой позиции пока не указаны.');
dialogs.close();
assert.equal(background.inert,false);
console.log('PASS: language switching, menu and screen translations, ingredient and allergen coverage, serving calculations, variant switching and missing data.');
