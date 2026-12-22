'use strict';
const englishLabels = {
  "Lay’s бургер": "Lay’s Burger",
  "Smash Бургер": "Smash Burger",
  "Франкбургер": "Frankburger",
  "Франкбургер & Egg": "Frankburger & Egg",
  "Франк & Чиз": "Frank & Cheese",
  "Двойной Франкбургер & Чиз": "Double Frank & Cheese",
  "Праймбургер": "Prime Burger",
  "Мегапраймбургер": "Mega Prime Burger",
  "Франк Диабло": "Frank Diablo",
  "Чизбургер Max": "Cheeseburger Max",
  "Франкбургер XXL": "Frankburger XXL",
  "Франк Диабло XXL": "Frank Diablo XXL",
  "Праймбургер XXL": "Prime Burger XXL",
  "Мегапраймбургер XXL": "Mega Prime Burger XXL",
  "Pikador Бургер": "Pikador Burger",
  "Франк & Чикен": "Frank & Chicken",
  "Чикенбургер": "Chicken Burger",
  "Фишбургер": "Fish Burger",
  "Франк & Стрипс": "Frank & Strips",
  "Гамбургер": "Hamburger",
  "Чизбургер": "Cheeseburger",
  "Чик-Чикен": "Chick-Chicken",
  "Чизбургер Бекон BBQ": "BBQ Bacon Cheeseburger",
  "Чизбургер Чеддер": "Cheddar Cheeseburger",
  "Двойной Чизбургер": "Double Cheeseburger",
  "Франк Тейсти Джуниор": "Frank Tasty Jr.",
  "Франк Джуниор": "Frank Jr.",
  "Франк & Чиз Джуниор": "Frank & Cheese Jr.",
  "Прайм Джуниор": "Prime Jr.",
  "Крейзичикен Джуниор": "Crazy Chicken Jr.",
  "Франк Тейсти": "Frank Tasty",
  "Блючиз Бургер": "Blue Cheese Burger",
  "Спайси Франк Чеддер": "Spicy Frank Cheddar",
  "Наггетсы": "Nuggets",
  "Сырные палочки": "Cheese Sticks",
  "Стрипсы": "Chicken Strips",
  "Куриные крылышки 8 шт.": "Chicken Wings 8 pcs",
  "Цезарь ролл": "Caesar Wrap",
  "Ролл с говядиной": "Beef Wrap",
  "Ролл с куриной грудкой": "Chicken Breast Wrap",
  "Фишролл": "Fish Wrap",
  "Ролл с фалафелем": "Falafel Wrap",
  "Батат": "Sweet Potato Fries",
  "Картошка фри": "French Fries",
  "Картошка по-деревенски": "Potato Wedges",
  "Картошка чеддер": "Cheddar Fries",
  "Картошка чеддер бекон BBQ": "BBQ Bacon Cheddar Fries",
  "Коул слоу": "Coleslaw",
  "Цезарь салат": "Caesar Salad",
  "Kinder комбо": "Kinder Combo",
  "Франк Комбо": "Frank Combo",
  "Прайм комбо": "Prime Combo",
  "Сборка 2":"Assembly 2", "Бургер, закуска и напиток":"Burger, side and drink",
  "Заменить":"Swap", "Изменить состав":"Customize", "Картошка фри мал.":"Small fries",
  "Добавить: Бекон, Сыр x 2":"Add: Bacon, Cheese x 2", "Соусы: Кетчуп, Чипотле":"Sauces: Ketchup, Chipotle",
  "Убрать: Маринованные огурцы":"Remove: Pickles",
  "XXL Комбо": "XXL Combo",
  "Джуниор Комбо": "Junior Combo",
  "Чикен Комбо": "Chicken Combo",
  "Ролл Комбо": "Wrap Combo",
  "Шеф Комбо": "Chef Combo",
  "Закуска Комбо": "Snack Combo",
  "Франк Снэк Бокс М": "Frank Snack Box M",
  "Франк Снэк Бокс XL": "Frank Snack Box XL",
  "6 за 350": "6 for 350",
  "5 за 250": "5 for 250",
  "Фирменный чай 0,5 л": "House Iced Tea 0.5 L",
  "Фирменный чай": "House Iced Tea",
  "Клубничный холодный чай 0,5 л": "Strawberry Iced Tea 0.5 L",
  "Клубничный холодный чай": "Strawberry Iced Tea",
  "Лимонад Пряная мята 0,5 л": "Spiced Mint Lemonade 0.5 L",
  "Лимонад Пряная мята": "Spiced Mint Lemonade",
  "Лимонад Мята-облепиха 0,5 л": "Mint & Sea Buckthorn 0.5 L",
  "Лимонад Мята-облепиха": "Mint & Sea Buckthorn",
  "Мохито Лимонад классика 0,5 л": "Classic Mojito 0.5 L",
  "Мохито Лимонад классика": "Classic Mojito",
  "Мохито Лимонад клубника 0,5 л": "Strawberry Mojito 0.5 L",
  "Мохито Лимонад клубника": "Strawberry Mojito",
  "Мохито Лимонад малина 0,5 л": "Raspberry Mojito 0.5 L",
  "Мохито Лимонад малина": "Raspberry Mojito",
  "Айс Капучино": "Iced Cappuccino",
  "Эвервесс Кола": "Evervess Cola",
  "Фрустайл Апельсин": "Frustyle Orange",
  "Фрустайл Лимон-Лайм": "Frustyle Lemon-Lime",
  "Чай Липтон 0,5 л": "Lipton Tea 0.5 L",
  "Чай Липтон": "Lipton Tea",
  "Вода Аква Минерале без газа 0,5 л": "Aqua Minerale Still 0.5 L",
  "Вода Аква Минерале без газа": "Aqua Minerale Still",
  "Вода Аква Минерале с газом 0,5 л": "Aqua Minerale Sparkling 0.5 L",
  "Вода Аква Минерале с газом": "Aqua Minerale Sparkling",
  "Сок Любимый 0,3 л": "Lyubimy Juice 0.3 L",
  "Сок Любимый": "Lyubimy Juice",
  "Американо": "Americano",
  "Капучино": "Cappuccino",
  "Латте": "Latte",
  "Эспрессо": "Espresso",
  "Чай": "Tea",
  "2 соуса в ассортименте": "Choice of 2 Sauces",
  "Соус Барбекю": "BBQ Sauce",
  "Соус Брусничный": "Lingonberry Sauce",
  "Соус Горчичный": "Mustard Sauce",
  "Соус Кетчуп": "Ketchup",
  "Соус Сырный": "Cheese Sauce",
  "Соус Чесночный майонез": "Garlic Mayo",
  "Салфетка": "Wet Wipe",
  "Перчатки": "Gloves",
  "Эвервесс Кола бут. 0,5л": "Evervess Cola Bottle 0.5 L",
  "Фрустайл Апельсин бут. 0,5л": "Frustyle Orange Bottle 0.5 L",
  "Фрустайл Лимон-Лайм бут. 0,5л": "Frustyle Lemon-Lime Bottle 0.5 L",
  "Pikador Баффало Свинина": "Pikador Buffalo Pork",
  "Pikador Баффало Говядина": "Pikador Buffalo Beef",
  "Жигули Барное Светлое 0,5": "Zhiguli Barnoe Lager 0.5 L",
  "Жигули Барное Бархатное 0,5": "Zhiguli Barnoe Dark 0.5 L",
  "Хамовники Нефильтрованное 0,5": "Khamovniki Unfiltered 0.5 L",
  "Волковское IPA 0,5": "Volkovskoe IPA 0.5 L",
  "Жигули б/а бут. 0,5": "Zhiguli Zero Bottle 0.5 L",
  "Хамовники светлое бут. 0,45": "Khamovniki Lager 0.45 L",
  "Булочка маленькая с кунжутом": "Small Sesame Bun",
  "Лепёшка для ролла": "Wrap Flatbread",
  "Булочка большая": "Large Bun",
  "Картошка Трюфель": "Truffle Fries",
  "Любимый вкус для всей семьи — приготовим с заботой и подадим с улыбкой.": "A family favorite, made with care and served with a smile.",
  "Любимый обед для маленьких гостей: вкусно, сытно и с заботой о каждом ребёнке.": "A tasty, filling meal for our youngest guests.",
  "Готовый набор по выгодной цене — добавьте его целиком и наслаждайтесь любимыми вкусами.": "Enjoy all your favorites together in one great-value deal.",
  "Любимый напиток для приятной паузы и тёплого общения за общим столом.": "Take a break and enjoy a drink with family or friends.",
  "Маленькая забота о комфорте, чтобы любимой едой было ещё приятнее наслаждаться.": "A little extra comfort to help you enjoy your meal.",
  "Pikador Баффало с свининой — сытный выбор для вкусного обеда и встречи всей семьёй.": "Pulled pork with Buffalo sauce for a hearty family lunch.",
  "Pikador Баффало с говядиной — сытный выбор для вкусного обеда и встречи всей семьёй.": "Pulled beef with Buffalo sauce for a hearty family lunch.",
  "Освежающий напиток к любимому блюду — выберите подходящий вкус и наслаждайтесь неспешным отдыхом.": "Enjoy a refreshing drink with your favorite meal.",
  "Мягкая булочка к любимому блюду — выбирайте подходящий размер и приятного аппетита.": "A soft bun to go with your meal. Choose the size you like.",
  "Мягкая лепёшка дополнит обед и поможет собрать вкусное сочетание по вашему желанию.": "Pair this soft flatbread with your favorite fillings.",
  "Картошка с насыщенным трюфельным вкусом — аппетитное дополнение к любимому обеду.": "Fries with a rich truffle flavor to go with your meal.",
  'Как собрать заказ?':'For here or to go?', 'В пакете':'In a bag', 'В зале':'For here',
  'Продолжить заказ?':'Continue your order?', 'Отменить заказ':'Cancel order',
  'По истечении времени корзина очистится':'Your cart will be cleared when time runs out.',
  'Проверка номера':'Checking phone number',
  'Показать ошибку оплаты':'Show payment error',
  'Завершить демонстрацию оплаты':'Complete demo payment',
  'Ваш номер заказа':'Your order number',
  'Запомните или сфотографируйте номер':'Remember your number or take a photo',
  'Электронная очередь':'Order\ntracking',
  'Наведите камеру телефона на QR-код, чтобы узнать, когда заказ будет готов.':'Scan the QR code to see when your order is ready.',
  'Оформить заказ':'Place order', 'Ничего платить не нужно':'No payment required',
  'Ваша скидка 30%':'Your 30% discount', 'Автоматически применена к заказу':'Automatically applied to your order',
  'Скидка 30%':'30% off', 'Скидка':'Discount', 'Можно списать до 100% стоимости заказа':'Use points for up to 100% of your order',
  'Новый заказ':'New order',
  'Подойдите на кассу для оплаты!':'Please pay at the counter!',
  'Следуйте инструкциям на терминале':'Follow the instructions\non the terminal',
  'Ошибка, повторите попытку':'Payment failed.\nPlease try again.',
  'Основа':'Main', 'количество':'quantity', 'Касса':'Counter', 'Хит':'Hit',
  'Отменить заказ?':'Cancel order?', 'При отмене все товары из корзины будут удалены.':'Cancelling will remove all items from your cart.',
  'Все товары будут удалены. Вы вернётесь в меню.':'All items will be removed. You’ll return to the menu.',
  'Убрать промокод?':'Remove promo code?', 'Стоимость заказа пересчитается без учёта промокода.':'Your total will be recalculated without the promo code.',
  'Убрать промокод':'Remove promo code', 'Оставить промокод':'Keep promo code', 'Продолжить заказ':'Continue order',
  'Готовим заказ к оплате':'Preparing for payment', 'Проверяем цены и наличие товаров.':'Checking prices and availability.',
  'Личный кабинет':'My account', 'Ваш баланс':'Your balance', 'Ваша скидка':'Your discount',
  'Статус':'Status', 'Корп 1':'Corporate 1', 'Корп 2':'Corporate 2', 'Продвинутый':'Advanced',
  'Начисление баллов':'Earning points', 'Отсутствует':'None', '5 000 баллов ежемесячно':'5 000 points per month',
  '10% от суммы чека':'10% of your purchase', 'До 100% суммы чека':'Up to 100% of your purchase', 'До 15% суммы чека':'Up to 15% of your purchase',
  'Действует постоянная скидка':'Permanent discount', 'Условия программы лояльности':'Loyalty program terms',
  'Выйти из аккаунта':'Sign out', 'Продолжить покупки':'Continue shopping',
  'Промокод активирован':'Promo code applied', 'Введите промокод':'Enter promo code', 'Промокод':'Promo code',
  'Применить':'Apply', 'Повторить':'Retry', 'Проверка':'Checking', 'Стереть':'Backspace',
  'Код не найден. Проверьте буквы и цифры.':'Code not found. Check the letters and numbers.',
  'Промокод уже использован. Введите другой код.':'This promo code has already been used. Try another one.',
  'Не удалось проверить промокод. Попробуйте ещё раз.':'Unable to verify the promo code. Please try again.',
  'Поведение или следующий экран не представлены':'Unavailable in this demo',
  'Нет состава или правила набора в таблицах':'Item unavailable in this demo',
  'Не удалось загрузить меню':'Could not load the menu',
  'Не удалось загрузить карточку. Закройте её и попробуйте ещё раз.':'Could not load the item. Please close it and try again.', 'RU':'EN', 'Сценарии':'Scenarios', 'В киоск':'Back to kiosk', 'Оплата прошла успешно!':'Payment successful!', 'Сфотографируйте или запомните номер заказа':'Take a photo or remember your order number', 'Острый':'Spicy', 'Холодный':'Cold',
  'Рыба':'Fish', 'Курица':'Chicken', 'Сладкий':'Sweet', 'Вегетарианский':'Vegetarian', 'Вегитарианский':'Vegetarian',
  'Нет экрана КБЖУ':'Nutrition facts unavailable', 'Реальная оплата отключена':'Payments unavailable in this demo',
  'Загрузка карточки товара':'Loading item',
  'Кнопка':'Button', 'Вкладка':'Tab', 'Клавиша':'Key', 'Способ оплаты':'Payment method', 'Карта':'Card', 'Наличные':'Cash',
  'От':'From', 'Назад':'Back', 'В корзину за':'Add to cart', 'Добавить за':'Add for', 'Холодный чай с клубничным топпингом с лимоном и мятой':'Iced tea with strawberry topping, lemon and mint', 'Размер':'Size', 'Добавить':'Add', 'Добавки':'Extras',
  'Продолжить':'Continue', 'Бургер':'Burger', 'Закуска':'Side', 'Напиток':'Drink', 'Изменить состав?':'Customize?', 'Нет':'No', 'Да':'Yes',
  'Изменить':'Edit', 'Выбрать':'Select', 'Выбрано':'Selected', 'Убрать':'Remove', 'Соусы':'Sauces', 'Входит':'Included',
  'Удалить':'Remove', 'Вернуть':'Restore', 'Вкус':'Flavor', 'Добавлено 2/2':'Added 2/2', 'Увеличить':'Increase', 'Уменьшить':'Decrease',
  'Программа лояльности':'Rewards program', 'На главную':'Start over', 'Мини-экран':'Mini screen', 'На весь экран':'Full screen', 'В корзину':'View cart',
  'Новинки':'New items', 'Закуски':'Sides', 'Роллы':'Wraps', 'Картошка':'Fries', 'Салаты':'Salads', 'Комбо':'Combos',
  'Акции':'Deals', 'Напитки':'Drinks', 'Разное':'Other', 'Бургеры':'Burgers', 'Фирменные':'Signature', 'С курицей и рыбой':'Chicken & fish',
  'Стандартные':'Classic', 'Джуниор':'Junior', 'Горячие':'Hot', 'Холодные':'Cold', 'Пиво':'Beer',
  'Фирменные бургеры':'Signature burgers', 'Джуниор бургеры':'Junior burgers', 'Бургеры с курицей и рыбой':'Chicken & fish burgers',
  'Стандартные бургеры':'Classic burgers', 'Куриные крылышки':'Chicken Wings', 'Холодные напитки':'Cold drinks', 'Горячие напитки':'Hot drinks',
  'Ваш заказ':'Your order', 'Мой заказ':'My order', 'Может пригодиться':'You may also need', 'Ввести промокод':'Enter promo code',
  'Очистить корзину':'Clear cart', 'Можно списать до 15% стоимости заказа':'Use points for up to 15% of your order', 'К оплате':'Pay',
  'Брусничный соус':'Lingonberry Sauce', 'Соус':'Sauce', 'Влажная салфетка':'Wet Wipe', 'Пакет на вынос':'Takeout Bag',
  'Пакет с ручками':'Bag with Handles', 'На подносе':'Dine in', 'С собой':'Takeout',
  'Войдите и получите':'Sign in for a', 'скидку':'discount', 'Вход':'Sign in', 'Регистрация':'Sign up', 'Введите номер телефона':'Enter your phone number',
  'Отмена':'Cancel', 'Войти':'Sign in', 'Войдите в аккаунт, чтобы копить или потратить баллы':'Sign in to earn or redeem points',
  'Успешно':'Success', 'Номер телефона не найден':'Phone number not found',
  'Сумма заказа':'Subtotal', 'Использование промокода':'Promo code', 'Списание баллов':'Points redeemed', 'Начислим после оплаты':'Points you’ll earn',
  'Выберите способ оплаты':'Choose a payment method', 'Оплата картой или QR-кодом':'Pay by card or QR code', 'На банковском терминале':'At the payment terminal',
  'Оплата наличными на кассе':'Pay cash at the counter', 'Начнём готовить заказ после оплаты':'We’ll start preparing your order after payment',
  'Сканируйте QR-код':'Scan the QR code', 'Если приложения нет — откроется страница для скачивания. После регистрации будут доступны персональные скидки.':'If you don’t have the app, the download page will open. Sign up for personalized discounts.',
  'Войти в аккаунт':'Sign in', 'Очистить корзину?':'Clear cart?', 'Удалить товар?':'Remove item?', 'В корзине пока нет блюд':'No dishes in your cart yet',
  'Корзина пуста':'Your cart is empty', 'Маленькая':'Small', 'Стандартная':'Regular', 'Классика':'Classic', 'Солёная карамель':'Salted Caramel',
  'Сыр':'Cheese', 'Бекон':'Bacon', 'Томат':'Tomato', 'Яйцо':'Egg', 'Халапеньо':'Jalapeño', 'Чеддер жидкий':'Cheddar Sauce',
  'Кетчуп':'Ketchup', 'Чипотле':'Chipotle', 'Медово-горчичный':'Honey Mustard', 'Барбекю':'BBQ', 'Шрирача':'Sriracha', 'Чесночный':'Garlic',
  'Цезарь':'Caesar', 'Тар-тар':'Tartar', 'Маринованный огурец':'Pickle', 'Маринованные огурцы':'Pickles', 'Ломтик сыра':'Cheese Slice',
  'Франкбургер & Чиз':'Frankburger & Cheese', 'Двойной Франк & Чиз':'Double Frank & Cheese', 'Картошка мини':'Mini Fries', 'Картошка стандарт':'Regular Fries',
  'Кола':'Cola', 'Холодный чай':'Iced Tea', 'Клубничный чай':'Strawberry Tea', 'Frustyle Лимон-Лайм':'Frustyle Lemon-Lime',
  'Frustyle Апельсин':'Frustyle Orange', 'Evervess Кола':'Evervess Cola', 'Крейзи Чикен Джуниор':'Crazy Chicken Jr.', 'Ролл Цезарь':'Caesar Wrap',
  'Ролл с курицей':'Chicken Wrap', 'Фиш ролл':'Fish Wrap', 'Крылья':'Wings', '2 соуса':'2 Sauces', 'Без доп. закуски':'No extra side',
  'Сливки':'Cream', 'Сахар':'Sugar', 'Лед':'Ice', 'Лимон к чаю':'Lemon', 'Огурец':'Cucumber', 'Лук':'Onion', 'Чесночный майонез':'Garlic Mayo',
  'Картошка фри Маленькая':'Small Fries', 'Картошка фри Стандартная':'Regular Fries', 'Айс Капучино Классика':'Classic Iced Cappuccino',
  'Айс Капучино Солёная карамель':'Salted Caramel Iced Cappuccino', 'Прохладный чай с клубничным вкусом — освежающий напиток к любимому обеду для всей семьи.':'Refreshing strawberry iced tea for the whole family.',
  'Закрыть':'Close', 'Информация о товаре':'Product details', 'Состав':'Ingredients', 'Аллергены':'Allergens', 'На 100 г':'Per 100 g',
  'Всего':'Per serving', 'ккал':'kcal', 'Белки':'Protein', 'Жиры':'Fat', 'Углеводы':'Carbs', 'Не указаны':'Not listed',
  'Состав и КБЖУ для этой позиции пока не указаны.':'Ingredients and nutrition facts are not yet available for this item.',
  'Выберите язык':'Choose a language', 'Баллы':'Points', 'Списать баллы':'Redeem points', 'Выйти из программы лояльности':'Sign out',
  'Войти в программу лояльности':'Sign in to rewards', 'Открыть каталог':'Open menu', 'Добро пожаловать!':'Welcome!',
  'Настройка товара':'Customize item', 'Закрыть карточку':'Close item', 'Карточка товара':'Product details', 'Номер телефона':'Phone number',
  'Уменьшить количество товара':'Decrease quantity', 'Увеличить количество товара':'Increase quantity', 'Очистить':'Clear', 'Стереть':'Delete',
  'Франклинс Бургер — Киоск':'Franklin’s Burger — Kiosk', 'Франклинс Бургер':'Franklin’s Burger', 'Добавить в корзину':'Add to cart'
};
const labelLookup=new Map(Object.entries(englishLabels).map(([ru,en])=>[ru.toLowerCase(),en]));
// Keep the order model and Figma node identifiers independent of the display language.
function englishText(value){
 const key=value.trim().replace(/\s+/g,' ');
 const exact=labelLookup.get(key.toLowerCase());
 if(exact)return key===key.toUpperCase()?exact.toUpperCase():exact;
 if(!/[а-яё]/i.test(value))return value;
 const action=key.match(/^(Увеличить|Уменьшить|Добавить) (.+)$/);
 if(action)return englishText(action[1])+' '+englishText(action[2]);
 if(value.includes('\n'))return value.split('\n').map(englishText).join('\n');
 const points=key.match(/^(Списать|Заберите) (.+) баллов$/);
 if(points)return (points[1]==='Списать'?'Use ':'Earn ')+points[2]+(points[2]==='1'?' point':' points');
 if(/^от \d/.test(key))return key.replace(/^от /,'from ');
 for(const separator of [': ', ', ', ' + ', ' × ', ' / ']){
  if(key.includes(separator))return key.split(separator).map(englishText).join(separator);
 }
 const option=key.match(/^(.+) (\(\+.+\))$/);
 if(option)return englishText(option[1])+' '+option[2];
 const volume=key.match(/^(?:(.+) )?(0,\d+)\s*л?$/);
 if(volume)return (volume[1]?englishText(volume[1])+' ':'')+volume[2].replace(',','.')+' L';
 const pieces=key.match(/^(?:(.+) )?(\d+)(?: шт\.?)?$/);
 if(pieces)return (pieces[1]?englishText(pieces[1])+' ':'')+pieces[2]+' pcs';
 return value;
}
function kioskLanguage(){return document.documentElement.lang==='en'?'en':'ru';}
function syncKioskLanguage(){
 document.documentElement.lang=sessionStorage.getItem('kiosk-lang')==='en'?'en':'ru';
 for(const el of document.querySelectorAll('[data-i18n]')){
  for(const [key,value] of Object.entries(JSON.parse(el.dataset.i18n))){
   if(key==='text')el.textContent=kioskText(value);
   else el.setAttribute(key,kioskText(value));
  }
 }
}
// Only static controls need their original text saved when the iframe is reused.
function initKioskLanguage(){
 for(const el of document.querySelectorAll('title,[aria-label],[title],[alt],#back span,[data-tab]')){
  const labels={};
  if(el.matches('title,#back span,[data-tab]'))labels.text=el.textContent;
  for(const attr of ['aria-label','title','alt'])if(el.getAttribute(attr))labels[attr]=el.getAttribute(attr);
  el.dataset.i18n=JSON.stringify(labels);
 }
 syncKioskLanguage();
}

function kioskText(value){return kioskLanguage()==='en'?englishText(String(value)):String(value);}


initKioskLanguage();
