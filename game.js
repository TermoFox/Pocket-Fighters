const tg = window.Telegram?.WebApp;
if (tg) tg.expand();

const ALL_AVATARS = [
  { id: 'av1', name: 'Рекрут Сектора', img: './avatar1.jpg', rarity: 'common' },
  { id: 'av2', name: 'Неон-Хакер', img: './avatar2.jpg', rarity: 'rare' },
  { id: 'av3', name: 'Кибер-Самурай', img: './avatar3.jpg', rarity: 'epic' },
  { id: 'av4', name: 'Призрак Сети', img: './avatar4.jpg', rarity: 'legend' }
];

const ALL_FRAMES = [
  { id: 'fr_none', name: 'Стандарт', css: 'frame-none', rarity: 'common' },
  { id: 'fr_neon', name: 'Неон-Импульс', css: 'frame-neon', rarity: 'rare' },
  { id: 'fr_toxic', name: 'Токсик-Код', css: 'frame-toxic', rarity: 'rare' },
  { id: 'fr_blood', name: 'Кровавый Сбой', css: 'frame-blood', rarity: 'epic' },
  { id: 'fr_plasma', name: 'Плазма-Щит', css: 'frame-plasma', rarity: 'epic' },
  { id: 'fr_gold', name: 'Золото Корпорации', css: 'frame-gold', rarity: 'legend' },
  { id: 'fr_rgb', name: 'Хроно-RGB', css: 'frame-rgb', rarity: 'legend' }
];

let currentTab = 'raids';
let state = JSON.parse(localStorage.getItem('cyber_save_v7')) || {
  equippedAv: 'av1', equippedFr: 'fr_none',
  ownedAvatars: ['av1'], ownedFrames: ['fr_none'],
  resFiber: 4, resHolo: 1,
  credits: 600, crystals: 35, rating: 1000, activeRaid: null,
  inventory: [
    { id: 1, name: 'Базовый чип V1', img: './chip1.jpg', rarity: 'common', plus: 0, basePower: 6 },
    { id: 2, name: 'Неоновая Катана', img: './katana.jpg', rarity: 'rare', plus: 2, basePower: 16 }
  ],
  auction: [
    { id: 101, type: 'item', seller: 'Kiber_Volk', name: 'Квантовый чип V5', img: './chip5.jpg', rarity: 'epic', plus: 5, basePower: 32, price: 45 },
    { id: 102, type: 'frame', seller: 'NeoTrader', itemId: 'fr_plasma', name: 'Рамка: Плазма-Щит', css: 'frame-plasma', rarity: 'epic', price: 30 },
    { id: 103, type: 'avatar', seller: 'CyberKing', itemId: 'av3', name: 'Аватар: Кибер-Самурай', img: './avatar3.jpg', rarity: 'epic', price: 50 },
    { id: 104, type: 'frame', seller: 'Arasaka_Agent', itemId: 'fr_rgb', name: 'Рамка: Хроно-RGB', css: 'frame-rgb', rarity: 'legend', price: 120 }
  ]
};

const user = tg?.initDataUnsafe?.user;
const playerName = user ? user.first_name : 'Наемник';
document.getElementById('player-name').innerText = '⚡ ' + playerName;

function save() { localStorage.setItem('cyber_save_v7', JSON.stringify(state)); renderUI(); }
function notify(m) { if (tg && tg.showAlert) tg.showAlert(m); else alert(m); }
function getTotalPower() { let t = 10; state.inventory.forEach(i => t += i.basePower * (i.plus + 1)); return t; }

function openProfile() {
  currentTab = 'profile';
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  renderUI();
}

function switchTab(id, el) {
  currentTab = id;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
  renderUI();
}

function equipCosmetic(type, id) {
  if (type === 'avatar') state.equippedAv = id;
  else state.equippedFr = id;
  save();
}

function craftCosmetic(type) {
  if (type === 'frame') {
    if (state.resFiber < 3) return notify('Нужно 3 Нано-волокна 🧵 из рейдов!');
    state.resFiber -= 3;
    const pool = ALL_FRAMES.filter(f => f.id !== 'fr_none');
    const won = pool[Math.floor(Math.random() * pool.length)];
    if (!state.ownedFrames.includes(won.id)) state.ownedFrames.push(won.id);
    save(); notify('🎨 Скрафчена рамка: ' + won.name + '! Надевай в Гардеробе или продавай на Аукционе!');
  } else {
    if (state.resHolo < 2) return notify('Нужно 2 Голо-ядра 💠 из рейдов!');
    state.resHolo -= 2;
    const pool = ALL_AVATARS.filter(a => a.id !== 'av1');
    const won = pool[Math.floor(Math.random() * pool.length)];
    if (!state.ownedAvatars.includes(won.id)) state.ownedAvatars.push(won.id);
    save(); notify('🧬 Синтезирован аватар: ' + won.name + '!');
  }
}

function sellCosmetic(type, id) {
  const obj = type === 'avatar' ? ALL_AVATARS.find(a => a.id === id) : ALL_FRAMES.find(f => f.id === id);
  const p = parseInt(prompt('Цена в Кристаллах 💎 за "' + obj.name + '" (налог 15%):', 25));
  if (!p || p <= 0) return;
  if (type === 'avatar') {
    state.ownedAvatars = state.ownedAvatars.filter(x => x !== id);
    if (state.equippedAv === id) state.equippedAv = 'av1';
  } else {
    state.ownedFrames = state.ownedFrames.filter(x => x !== id);
    if (state.equippedFr === id) state.equippedFr = 'fr_none';
  }
  state.auction.unshift({
    id: Date.now(), type: type, seller: playerName + ' (Вы)', itemId: id,
    name: (type === 'avatar' ? 'Аватар: ' : 'Рамка: ') + obj.name,
    img: obj.img || './avatar1.jpg', css: obj.css || '', rarity: obj.rarity, price: p, isMine: true
  });
  save(); notify('Выставлено на рынок за ' + p + ' 💎! Вы получите ' + Math.floor(p * 0.85) + ' 💎.');
}

function buyShopCosmetic(type, id, price) {
  if (state.crystals < price) return notify('Не хватает кристаллов! Нужно ' + price + ' 💎');
  if (type === 'avatar' && state.ownedAvatars.includes(id)) return notify('Этот аватар уже есть в Гардеробе!');
  if (type === 'frame' && state.ownedFrames.includes(id)) return notify('Эта рамка уже есть в Гардеробе!');
  state.crystals -= price;
  if (type === 'avatar') { state.ownedAvatars.push(id); state.equippedAv = id; }
  else { state.ownedFrames.push(id); state.equippedFr = id; }
  save(); notify('🎉 Куплено и автоматически надето!');
}
function startRaid(name, sec, rew, ch) {
  if (state.activeRaid) return notify('Боец уже в рейде!');
  state.activeRaid = { name, endTime: Date.now() + sec * 1000, rewardCredits: rew, dropChance: ch };
  save();
}

function claimRaid() {
  if (!state.activeRaid || Date.now() < state.activeRaid.endTime) return;
  const r = state.activeRaid; state.credits += r.rewardCredits;
  const addFiber = Math.floor(Math.random() * 3) + 1;
  const addHolo = Math.random() < 0.4 ? 1 : 0;
  state.resFiber += addFiber; state.resHolo += addHolo;
  let msg = 'Получено: ' + r.rewardCredits + ' 🪙, +' + addFiber + ' 🧵 Нано-волокна' + (addHolo ? ', +1 💠 Голо-ядро' : '');
  if (Math.random() <= r.dropChance) {
    const pool = [
      { name: 'Базовый чип V1', img: './chip1.jpg', rarity: 'common', basePower: 6 },
      { name: 'Боевой чип V3', img: './chip3.jpg', rarity: 'rare', basePower: 14 },
      { name: 'Импульсный Лук', img: './bow.jpg', rarity: 'rare', basePower: 18 },
      { name: 'Энерго-Молот', img: './hammer.jpg', rarity: 'rare', basePower: 20 },
      { name: 'Неоновая Катана', img: './katana.jpg', rarity: 'epic', basePower: 26 },
      { name: 'Квантовый чип V5', img: './chip5.jpg', rarity: 'epic', basePower: 32 },
      { name: 'Ядро ИИ V6', img: './chip6.jpg', rarity: 'legend', basePower: 45 }
    ];
    const d = pool[Math.floor(Math.random() * pool.length)];
    state.inventory.push({ id: Date.now(), ...d, plus: 0 });
    msg += '\n🎁 Добыто: ' + d.name + '!';
  }
  state.activeRaid = null; save(); notify(msg);
}

function upgradeItem(id) {
  const idx = state.inventory.findIndex(i => i.id === id); if (idx === -1) return;
  const it = state.inventory[idx], cost = (it.plus + 1) * 150;
  if (state.credits < cost) return notify('Не хватает кредитов! Нужно ' + cost + ' 🪙');
  state.credits -= cost;
  let ch = it.plus < 4 ? 1.0 : (it.plus === 4 ? 0.65 : (it.plus === 5 ? 0.45 : 0.25));
  if (Math.random() <= ch) { it.plus += 1; notify('✅ Успех! ' + it.name + ' заточен до +' + it.plus + '!'); }
  else { state.inventory.splice(idx, 1); notify('💥 Провал! Предмет сгорел при заточке!'); }
  save();
}

function sellOnAuction(id) {
  const idx = state.inventory.findIndex(i => i.id === id); if (idx === -1) return;
  const it = state.inventory[idx];
  const p = parseInt(prompt('Цена в Кристаллах 💎 (налог 15%):', (it.plus + 1) * 5));
  if (!p || p <= 0) return;
  state.inventory.splice(idx, 1);
  state.auction.unshift({ id: Date.now(), type: 'item', seller: playerName + ' (Вы)', name: it.name, img: it.img, rarity: it.rarity, plus: it.plus, basePower: it.basePower, price: p, isMine: true });
  save(); notify('Лот выставлен за ' + p + ' 💎! Вы получите ' + Math.floor(p * 0.85) + ' 💎.');
}

function buyAuctionItem(id) {
  const idx = state.auction.findIndex(a => a.id === id); if (idx === -1) return;
  const lot = state.auction[idx];
  if (lot.isMine) {
    state.auction.splice(idx, 1);
    if (lot.type === 'avatar') state.ownedAvatars.push(lot.itemId);
    else if (lot.type === 'frame') state.ownedFrames.push(lot.itemId);
    else state.inventory.push({ id: Date.now(), name: lot.name, img: lot.img, rarity: lot.rarity, plus: lot.plus, basePower: lot.basePower });
    save(); return notify('Лот снят и возвращен!');
  }
  if (state.crystals < lot.price) return notify('Недостаточно кристаллов! Нужно ' + lot.price + ' 💎');
  if (lot.type === 'avatar' && state.ownedAvatars.includes(lot.itemId)) return notify('У вас уже есть этот аватар!');
  if (lot.type === 'frame' && state.ownedFrames.includes(lot.itemId)) return notify('У вас уже есть эта рамка!');
  state.crystals -= lot.price; state.auction.splice(idx, 1);
  if (lot.type === 'avatar') { state.ownedAvatars.push(lot.itemId); state.equippedAv = lot.itemId; }
  else if (lot.type === 'frame') { state.ownedFrames.push(lot.itemId); state.equippedFr = lot.itemId; }
  else state.inventory.push({ id: Date.now(), name: lot.name, img: lot.img, rarity: lot.rarity, plus: lot.plus, basePower: lot.basePower });
  save(); notify('🎉 Куплено: ' + lot.name + '!');
}

function buyCrystals(a) { state.crystals += a; save(); notify('💎 Зачислено +' + a + ' Кристаллов!'); }

function fightArena() {
  const mp = getTotalPower();
  const ens = [{ name: 'Кибер-Панк_01', power: 45 }, { name: 'GhostRunner', power: 110 }, { name: 'Valkyrie_X', power: 240 }, { name: 'Arasaka_Agent', power: 450 }, { name: 'CyberKing', power: 850 }];
  const en = ens[Math.floor(Math.random() * ens.length)];
  const win = mp * (0.9 + Math.random() * 0.25) >= en.power * (0.9 + Math.random() * 0.25);
  if (win) { state.rating += 25; state.credits += 120; state.lastLog = '<div>⚔️ Соперник: <b>' + en.name + '</b> (' + en.power + ')</div><div style="color:var(--green);font-weight:bold;">🏆 ПОБЕДА! +25 рейтинга и +120 🪙</div>'; }
  else { state.rating = Math.max(800, state.rating - 15); state.lastLog = '<div>⚔️ Соперник: <b>' + en.name + '</b> (' + en.power + ')</div><div style="color:var(--pink);font-weight:bold;">❌ ПОРАЖЕНИЕ! -15 рейтинга</div>'; }
  save();
}

function renderUI() {
  const curAv = ALL_AVATARS.find(a => a.id === state.equippedAv) || ALL_AVATARS[0];
  const curFr = ALL_FRAMES.find(f => f.id === state.equippedFr) || ALL_FRAMES[0];
  const avEl = document.getElementById('avatar-img');
  avEl.src = curAv.img;
  avEl.className = 'avatar-img ' + curFr.css;
  document.getElementById('credits-val').innerText = state.credits;
  document.getElementById('crystals-val').innerText = state.crystals;
  document.getElementById('power-val').innerText = getTotalPower();
  const box = document.getElementById('app-content');

  if (currentTab === 'profile') {
    const avCards = state.ownedAvatars.map(id => {
      const a = ALL_AVATARS.find(x => x.id === id); if (!a) return '';
      const eq = state.equippedAv === id;
      const sellBtn = id !== 'av1' ? '<button class="btn btn-pink btn-sm" style="margin-top:5px;" onclick="sellCosmetic(\'avatar\',\'' + id + '\')">💎 Продать</button>' : '';
      return '<div class="wardrobe-card"><img src="' + a.img + '" class="item-img ' + curFr.css + '" style="margin:0 auto 6px;"><div class="card-title" style="font-size:12px;">' + a.name + '</div><button class="btn ' + (eq ? 'btn-green' : '') + ' btn-sm" style="margin-top:6px;" onclick="equipCosmetic(\'avatar\',\'' + id + '\')">' + (eq ? '✓ Надет' : 'Надеть') + '</button>' + sellBtn + '</div>';
    }).join('');
    const frCards = state.ownedFrames.map(id => {
      const f = ALL_FRAMES.find(x => x.id === id); if (!f) return '';
      const eq = state.equippedFr === id;
      const sellBtn = id !== 'fr_none' ? '<button class="btn btn-pink btn-sm" style="margin-top:5px;" onclick="sellCosmetic(\'frame\',\'' + id + '\')">💎 Продать</button>' : '';
      return '<div class="wardrobe-card"><img src="' + curAv.img + '" class="item-img ' + f.css + '" style="margin:0 auto 6px;"><div class="card-title" style="font-size:12px;">' + f.name + '</div><button class="btn ' + (eq ? 'btn-green' : '') + ' btn-sm" style="margin-top:6px;" onclick="equipCosmetic(\'frame\',\'' + id + '\')">' + (eq ? '✓ Надета' : 'Надеть') + '</button>' + sellBtn + '</div>';
    }).join('');
    box.innerHTML = '<div style="padding:15px;"><h3>Гардероб и Синтез</h3><div class="card"><div class="card-sub">Ресурсы из рейдов: <b>' + state.resFiber + ' 🧵 Нано-волокно</b> | <b>' + state.resHolo + ' 💠 Голо-ядра</b></div><div class="btn-row"><button class="btn btn-sm" style="flex:1" onclick="craftCosmetic(\'frame\')">🎨 Крафт Рамки (3 🧵)</button><button class="btn btn-pink btn-sm" style="flex:1" onclick="craftCosmetic(\'avatar\')">🧬 Крафт Аватара (2 💠)</button></div></div><h3>Мои Рамки (' + state.ownedFrames.length + '/7)</h3><div class="grid-2">' + frCards + '</div><h3>Мои Аватары (' + state.ownedAvatars.length + '/4)</h3><div class="grid-2">' + avCards + '</div></div>';
  } else if (currentTab === 'raids') {
    if (state.activeRaid) {
      box.innerHTML = '<div style="padding:15px;"><h3>АФК-Экспедиции</h3><div class="timer-box"><div style="color:#8b9bb4;font-size:13px;">Идет зачистка:</div><div style="font-weight:bold;font-size:18px;margin-top:4px;">' + state.activeRaid.name + '</div><div class="timer-val" id="raid-timer">00:00:00</div><button id="claim-btn" class="btn btn-green" onclick="claimRaid()" disabled>Ожидание...</button></div></div>';
    } else {
      box.innerHTML = '<div style="padding:15px;"><h3>АФК-Экспедиции</h3>' +
        '<div class="card"><div class="item-flex"><img src="./battery1.jpg" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">⚡ Быстрая вылазка</span><span style="color:var(--cyan);font-size:12px;">10 сек</span></div><div class="card-sub">Награда: 150 🪙, 🧵 Нано-волокно и шанс на экипировку.</div></div></div><button class="btn" onclick="startRaid(\'Быстрая вылазка\',10,150,0.9)">Отправить бойца</button></div>' +
        '<div class="card"><div class="item-flex"><img src="./battery2.jpg" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">🏭 Неоновые трущобы</span><span style="color:var(--cyan);font-size:12px;">1 час</span></div><div class="card-sub">Награда: 600 🪙, ресурсы для крафта рамок и редкое оружие.</div></div></div><button class="btn" onclick="startRaid(\'Неоновые трущобы\',3600,600,0.95)">Отправить бойца</button></div>' +
        '<div class="card"><div class="item-flex"><img src="./chip6.jpg" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">🏢 Серверная Корпорации</span><span style="color:var(--pink);font-size:12px;">4 часа</span></div><div class="card-sub">Награда: 2500 🪙, 💠 Голо-ядра и топовые чипы V5/V6.</div></div></div><button class="btn btn-pink" onclick="startRaid(\'Серверная Корпорации\',14400,2500,1.0)">Отправить бойца</button></div></div>';
    }
  } else if (currentTab === 'inv') {const itemsHtml = state.inventory.length === 0 ? 'Склад пуст. Отправь бойца в рейд!' : state.inventory.map(it => {
const cost = (it.plus + 1) * 150, ch = it.plus < 4 ? '100%' : (it.plus === 4 ? '65% (Риск!)' : '45% (Риск!)');
return '' + it.name + ' +' + it.plus + '⚔️ +' + (it.basePower * (it.plus + 1)) + 'Шанс заточки: ' + ch + '🔨 Точить (' + cost + ' 🪙)💎 На рынок';
}).join('');
box.innerHTML = 'Склад и ЗаточкаДо +4 шанс 100%. С +5 предмет может сгореть!' + itemsHtml + '';
} else if (currentTab === 'auc') {
const lotsHtml = state.auction.map(l => {
const imgCls = l.type === 'frame' ? 'item-img ' + l.css : 'item-img';
const sub = l.type === 'item' ? 'Продавец: ' + l.seller + ' | Сила: +' + (l.basePower * (l.plus + 1)) + '' : 'Продавец: ' + l.seller + ' | Эксклюзивный образ';
return '' + l.name + (l.plus !== undefined ? ' +' + l.plus + '' : '') + '' + l.price + ' 💎' + sub + '' + (l.isMine ? 'Снять лот с продажи' : 'Купить за ' + l.price + ' 💎') + '';
}).join('');
box.innerHTML = 'Черный рынок💎 Экипировка, Рамки и Аватары за Кристаллы. Налог: 15%.' + lotsHtml + '';
  } else if (currentTab === 'inv') {
    const h = state.inventory.length === 0 ? '<div class="card-sub">Склад пуст. Отправь бойца в рейд!</div>' : state.inventory.map(it => {
      const c = (it.plus + 1) * 150, ch = it.plus < 4 ? '100%' : (it.plus === 4 ? '65%' : '45%');
      return '<div class="card rarity-' + it.rarity + '"><div class="item-flex"><img src="' + it.img + '" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">' + it.name + ' <span class="plus-tag">+' + it.plus + '</span></span><span style="font-size:12px;color:var(--pink);">⚔️ +' + (it.basePower * (it.plus + 1)) + '</span></div><div class="card-sub">Шанс заточки: ' + ch + '</div></div></div><div class="btn-row"><button class="btn btn-sm" style="flex:1" onclick="upgradeItem(' + it.id + ')">🔨 Точить (' + c + ' 🪙)</button><button class="btn btn-pink btn-sm" style="flex:1" onclick="sellOnAuction(' + it.id + ')">💎 На рынок</button></div></div>';
    }).join('');
    box.innerHTML = '<div style="padding:15px;"><h3>Склад и Заточка</h3><div class="card-sub" style="margin-bottom:12px;">До <b>+4</b> шанс 100%. С <b>+5</b> предмет может сгореть!</div>' + h + '</div>';
  } else if (currentTab === 'auc') {
    const h = state.auction.map(l => {
      const cls = l.type === 'frame' ? 'item-img ' + l.css : 'item-img';
      const sub = l.type === 'item' ? 'Продавец: <b>' + l.seller + '</b> | Сила: <b>+' + (l.basePower * (l.plus + 1)) + '</b>' : 'Продавец: <b>' + l.seller + '</b> | Образ';
      return '<div class="card rarity-' + l.rarity + '"><div class="item-flex" style="margin-bottom:8px;"><img src="' + l.img + '" class="' + cls + '"><div class="item-info"><div class="card-header"><span class="card-title">' + l.name + (l.plus !== undefined ? ' <span class="plus-tag">+' + l.plus + '</span>' : '') + '</span><span style="color:var(--cyan);font-weight:bold;">' + l.price + ' 💎</span></div><div class="card-sub">' + sub + '</div></div></div><button class="btn ' + (l.isMine ? '' : 'btn-green') + ' btn-sm" style="width:100%" onclick="buyAuctionItem(' + l.id + ')">' + (l.isMine ? 'Снять лот с продажи' : 'Купить за ' + l.price + ' 💎') + '</button></div>';
    }).join('');
    box.innerHTML = '<div style="padding:15px;"><h3>Черный рынок</h3><div class="tax-note">💎 Экипировка, Рамки и Аватары за Кристаллы. Налог: <b>15%</b>.</div>' + h + '</div>';
  } else if (currentTab === 'arena') {
    const ldr = [{ name: 'CyberKing', rating: 2450 }, { name: 'Arasaka_Agent', rating: 1980 }, { name: 'Kiber_Volk', rating: 1520 }, { name: 'Valkyrie_X', rating: 1210 }, { name: playerName + ' (Вы)', rating: state.rating, isMe: true }].sort((a, b) => b.rating - a.rating);
    const h = ldr.map((p, i) => '<div class="rank-row ' + (p.isMe ? 'rank-me' : '') + '"><span>#' + (i + 1) + ' ' + p.name + '</span><span>🏆 ' + p.rating + '</span></div>').join('');
    box.innerHTML = '<div style="padding:15px;"><h3>Кибер-Арена (Рейтинг: <span style="color:var(--gold);">' + state.rating + '</span>)</h3><div class="card"><div class="card-sub">Побеждай за счет Силы заточенных предметов!</div><button class="btn btn-pink" onclick="fightArena()">⚔️ Найти соперника и в бой</button>' + (state.lastLog ? '<div class="battle-log">' + state.lastLog + '</div>' : '') + '</div><h3>Топ наемников</h3><div class="card">' + h + '</div></div>';
  } else if (currentTab === 'shop') {
    box.innerHTML = '<div style="padding:15px;"><h3>Банк и Премиум-образы</h3>' +
      '<div class="card"><div class="item-flex"><img src="./crystals.jpg" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">Горсть кристаллов (50 💎)</span><span style="color:var(--green);font-weight:bold;">490 ₽</span></div><div class="card-sub">Пополнение счета кристаллов.</div></div></div><button class="btn" onclick="buyCrystals(50)">Тест (+50 💎)</button></div>' +
      '<div class="card"><div class="item-flex"><img src="./crystals.jpg" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">Кейс Корпората (300 💎)</span><span style="color:var(--green);font-weight:bold;">2 490 ₽</span></div><div class="card-sub">Выбор лидеров Арены.</div></div></div><button class="btn btn-pink" onclick="buyCrystals(300)">Тест (+300 💎)</button></div>' +
      '<h3>Эксклюзив за Кристаллы</h3>' +
      '<div class="card rarity-legend"><div class="item-flex"><img src="./avatar1.jpg" class="item-img frame-gold"><div class="item-info"><div class="card-header"><span class="card-title">Рамка: Золото Корпорации</span><span style="color:var(--cyan);font-weight:bold;">80 💎</span></div><div class="card-sub">Яркое золотое свечение профиля.</div></div></div><button class="btn btn-gold" onclick="buyShopCosmetic(\'frame\',\'fr_gold\',80)">Купить за 80 💎</button></div>' +
      '<div class="card rarity-legend"><div class="item-flex"><img src="./avatar4.jpg" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">Аватар: Призрак Сети</span><span style="color:var(--cyan);font-weight:bold;">100 💎</span></div><div class="card-sub">Легендарный облик наемника.</div></div></div><button class="btn btn-gold" onclick="buyShopCosmetic(\'avatar\',\'av4\',100)">Купить за 100 💎</button></div></div>';
  }
}

setInterval(() => {
  if (!state.activeRaid || currentTab !== 'raids') return;
  const l = Math.max(0, Math.ceil((state.activeRaid.endTime - Date.now()) / 1000));
  const tEl = document.getElementById('raid-timer'), btn = document.getElementById('claim-btn');
  if (tEl) tEl.innerText = String(Math.floor(l / 3600)).padStart(2, '0') + ':' + String(Math.floor((l % 3600) / 60)).padStart(2, '0') + ':' + String(l % 60).padStart(2, '0');
  if (btn) { btn.disabled = l > 0; btn.innerText = l === 0 ? '🎁 ЗАБРАТЬ ДОБЫЧУ!' : 'Ожидание...'; }
}, 500);

renderUI();

