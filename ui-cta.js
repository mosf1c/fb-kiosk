'use strict';
function formatKioskNumber(value){return Math.round(Number(value)||0).toLocaleString('ru-RU').replace(/[\s\u00a0]/g,'\u202f');}
function formatKioskText(value){return String(value).replace(/(?<![\d.,])(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d{4,})(?![\d.,])/g,number=>formatKioskNumber(number.replace(/[ \u00a0\u202f]/g,'')));}

window.renderKioskCta=function(button,label,price,previous){button.replaceChildren();const group=document.createElement('span');group.className='cta-content';const text=document.createElement('span');text.className='cta-label';text.textContent=label;group.append(text);if(price){const sum=document.createElement('strong');sum.className='cta-price';sum.textContent=price;group.append(sum);}if(previous){const old=document.createElement('del');old.className='cta-previous';old.textContent=previous;group.append(old);}button.append(group);};
