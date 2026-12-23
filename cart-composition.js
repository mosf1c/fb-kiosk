'use strict';
const KioskComposition=(()=>{
 const labels={size:'Размер',add:'Добавить',sauce:'Соусы',remove:'Убрать'};
 const quantityName=option=>option.name+(option.quantity>1?' × '+option.quantity:'');
 function productGroups(product,config,variant){
  const groups=[];if(variant?.label)groups.push({key:'size',label:product.id==='P070'?'Вкус':'Размер',options:[{name:variant.label,quantity:1}]});
  for(const key of ['add','sauce','remove']){const options=(product.modifiers||[]).filter(m=>m.group===key).flatMap(m=>{const quantity=key==='remove'?(config?.excluded?.[m.id]?1:0):Number(config?.counts?.[m.id]||0);return quantity>0?[{name:m.name,quantity}]:[];});if(options.length)groups.push({key,label:labels[key],options});}
  return groups;
 }
 function groupsForItem(item,models){if(Array.isArray(item.modifierGroups))return item.modifierGroups;const product=models.find(p=>p.id===item.productId);if(product&&item.config&&!Array.isArray(item.config.counts)){const variant=product.variants.find(v=>v.id===item.variantId||v.name===item.name)||product.variants[item.config.size??0];return productGroups(product,item.config,variant);}return [];}
 function groupLine(group){return {text:(group.label||labels[group.key]||group.key)+': '+group.options.map(quantityName).join(', '),removed:group.key==='remove'};}
 function plainText(groups){return groups.map(group=>groupLine(group).text).join('\n');}
 function legacyLines(item,models){
  if(!item.description)return [];if(item.kind==='combo')return item.description.split('\n').filter(Boolean).map(text=>({text:text.replace(/\s*[×x]\s*1(?=,|$)/g,''),removed:false}));
  const product=models.find(p=>p.id===item.productId),grouped=new Map();
  for(const part of item.description.split(/,\s*|\n/).filter(Boolean)){const match=part.match(/^(Размер|Вкус|Добавить|Соусы|Убрать):\s*(.*)$/),removed=/^Без\s+/i.test(part),clean=(match?match[2]:part.replace(/^Без\s+/i,'')).replace(/\s*[×x]\s*1$/,'');const modifier=product?.modifiers.find(m=>m.name.toLowerCase()===clean.toLowerCase());const label=match?match[1]:removed?'Убрать':modifier?.group==='sauce'?'Соусы':/^\d|^(Маленькая|Стандартная)/.test(clean)?'Размер':'Добавить';if(!grouped.has(label))grouped.set(label,[]);grouped.get(label).push(clean);}
  return [...grouped].map(([label,values])=>({text:label+': '+values.join(', '),removed:label==='Убрать'}));
 }
 function itemLines(item,models){
  if(item.kind==='combo'&&item.combo){const combo=models.find(p=>p.id===item.productId);if(combo?.combo){const lines=[];item.combo.choices.forEach((choice,i)=>{if(combo.combo[i]?.omitted)return;const option=combo.combo[i]?.options[choice];if(!option)return;lines.push({text:option.name,removed:false});const component=item.combo.items?.[i];if(component)lines.push(...groupsForItem(component,models).filter(group=>group.key!=='size').map(groupLine));});return lines;}}
  const groups=groupsForItem(item,models);return groups.length?groups.map(groupLine):legacyLines(item,models);
 }
 return {productGroups,groupsForItem,itemLines,plainText};
})();
