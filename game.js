const tg = window.Telegram?.WebApp;
if (tg) tg.expand();

const avatars = ['./avatar1.jpg', './avatar2.jpg', './avatar3.jpg', './avatar4.jpg'];
let currentTab = 'raids';

let state = JSON.parse(localStorage.getItem('cyber_save_v6')) || {
  avatarIdx: 0, credits: 600, crystals: 25, rating: 1000, activeRaid: null,
  inventory: [
    { id: 1, name: 'Базовый чип V1', img: './chip1.jpg', rarity: 'common', plus: 0, basePower: 6 },
    { id: 2, name: 'Неоновая Катана', img: './katana.jpg', rarity: 'rare', plus: 2, basePower: 16 }
  ],
  auction: [
    { id: 101, seller: 'Kiber_Volk', name: 'Квантовый чип V5', img: './chip5.jpg', rarity: 'epic', plus: 5, basePower: 32, price: 45 },
    { id: 102, seller: 'Shadow99', name: 'Энерго-Молот', img: './hammer.jpg', rarity: 'rare', plus: 4, basePower: 22, price: 20 },
    { id: 103, seller: 'NeoTrader', name: 'Импульсный Лук', img: './bow.jpg', rarity: 'epic', plus: 6, basePower: 28, price: 75 },
    { id: 104, seller: 'CyberKing', name: 'Ядро ИИ V6', img: './chip6.jpg', rarity: 'legend', plus: 7, basePower: 45, price: 150 }
  ]
};

const user = tg?.initDataUnsafe?.user;
const playerName = user ? user.first_name : 'Наемник';
document.getElementById('player-name').innerText = '⚡ ' + playerName;

function save() { localStorage.setItem('cyber_save_v6', JSON.stringify(state)); renderUI(); }
function notify(m) { if (tg && tg.showAlert) tg.showAlert(m); else alert(m); }
function cycleAvatar() { state.avatarIdx = (state.avatarIdx + 1) % avatars.length; save(); }
function getTotalPower() { let t = 10; state.inventory.forEach(i => t += i.basePower * (i.plus + 1)); return t; }

function switchTab(id, el) {
  currentTab = id;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  el.classList.add('active');
  renderUI();
}

function startRaid(name, sec, rew, ch) {
  if (state.activeRaid) return notify('Боец уже в рейде!');
  state.activeRaid = { name, endTime: Date.now() + sec * 1000, rewardCredits: rew, dropChance: ch };
  save();
}

function claimRaid() {
  if (!state.activeRaid || Date.now() < state.activeRaid.endTime) return;
  const r = state.activeRaid; state.credits += r.rewardCredits;
  let msg = 'Получено: ' + r.rewardCredits + ' 🪙';
  if (Math.random() <= r.dropChance) {
    const pool = [
      { name: 'Базовый чип V1', img: './chip1.jpg', rarity: 'common', basePower: 6 },
      { name: 'Тактический чип V2', img: './chip2.jpg', rarity: 'common', basePower: 9 },
      { name: 'Боевой чип V3', img: './chip3.jpg', rarity: 'rare', basePower: 14 },
      { name: 'Импульсный Лук', img: './bow.jpg', rarity: 'rare', basePower: 18 },
      { name: 'Энерго-Молот', img: './hammer.jpg', rarity: 'rare', basePower: 20 },
      { name: 'Нейро-чип V4', img: './chip4.jpg', rarity: 'epic', basePower: 24 },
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
  state.auction.unshift({ id: Date.now(), seller: playerName + ' (Вы)', name: it.name, img: it.img, rarity: it.rarity, plus: it.plus, basePower: it.basePower, price: p, isMine: true });
  save(); notify('Лот выставлен за ' + p + ' 💎! Вы получите ' + Math.floor(p * 0.85) + ' 💎.');
}

function buyAuctionItem(id) {
  const idx = state.auction.findIndex(a => a.id === id); if (idx === -1) return;
  const lot = state.auction[idx];
  if (lot.isMine) {
    state.auction.splice(idx, 1);
    state.inventory.push({ id: Date.now(), name: lot.name, img: lot.img, rarity: lot.rarity, plus: lot.plus, basePower: lot.basePower });
    save(); return notify('Лот снят и возвращен на склад.');
  }
  if (state.crystals < lot.price) return notify('Недостаточно кристаллов! Нужно ' + lot.price + ' 💎');
  state.crystals -= lot.price; state.auction.splice(idx, 1);
  state.inventory.push({ id: Date.now(), name: lot.name, img: lot.img, rarity: lot.rarity, plus: lot.plus, basePower: lot.basePower });
  save(); notify('🎉 Куплено: ' + lot.name + ' +' + lot.plus + '!');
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
  document.getElementById('avatar-img').src = avatars[state.avatarIdx];
  document.getElementById('credits-val').innerText = state.credits;
  document.getElementById('crystals-val').innerText = state.crystals;
  document.getElementById('power-val').innerText = getTotalPower();
  const box = document.getElementById('app-content');

  if (currentTab === 'raids') {
    if (state.activeRaid) {
      box.innerHTML = '<div style="padding:15px;"><h3>АФК-Экспедиции</h3><div class="timer-box"><div style="color:#8b9bb4;font-size:13px;">Идет зачистка:</div><div style="font-weight:bold;font-size:18px;margin-top:4px;">' + state.activeRaid.name + '</div><div class="timer-val" id="raid-timer">00:00:00</div><button id="claim-btn" class="btn btn-green" onclick="claimRaid()" disabled>Ожидание...</button></div></div>';
    } else {
      box.innerHTML = '<div style="padding:15px;"><h3>АФК-Экспедиции</h3>' +
        '<div class="card"><div class="item-flex"><img src="./battery1.jpg" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">⚡ Быстрая вылазка</span><span style="color:var(--cyan);font-size:12px;">10 сек</span></div><div class="card-sub">Тест. Награда: 150 🪙 и шанс на чип/оружие.</div></div></div><button class="btn" onclick="startRaid(\'Быстрая вылазка\',10,150,0.9)">Отправить бойца</button></div>' +
        '<div class="card"><div class="item-flex"><img src="./battery2.jpg" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">🏭 Неоновые трущобы</span><span style="color:var(--cyan);font-size:12px;">1 час</span></div><div class="card-sub">АФК-фарм. Награда: 600 🪙, редкие чипы и оружие.</div></div></div><button class="btn" onclick="startRaid(\'Неоновые трущобы\',3600,600,0.95)">Отправить бойца</button></div>' +
        '<div class="card"><div class="item-flex"><img src="./chip6.jpg" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">🏢 Серверная Корпорации</span><span style="color:var(--pink);font-size:12px;">4 часа</span></div><div class="card-sub">Элитный рейд. Топовые чипы V5/V6 и Катана.</div></div></div><button class="btn btn-pink" onclick="startRaid(\'Серверная Корпорации\',14400,2500,1.0)">Отправить бойца</button></div></div>';
    }
  } else if (currentTab === 'inv') {
    const itemsHtml = state.inventory.length === 0 ? '<div class="card-sub">Склад пуст. Отправь бойца в рейд!</div>' : state.inventory.map(it => {
      const cost = (it.plus + 1) * 150, ch = it.plus < 4 ? '100%' : (it.plus === 4 ? '65% (Риск!)' : '45% (Риск!)');
      return '<div class="card rarity-' + it.rarity + '"><div class="item-flex"><img src="' + it.img + '" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">' + it.name + ' <span class="plus-tag">+' + it.plus + '</span></span><span style="font-size:12px;color:var(--pink);">⚔️ +' + (it.basePower * (it.plus + 1)) + '</span></div><div class="card-sub">Шанс заточки: ' + ch + '</div></div></div><div class="btn-row"><button class="btn btn-sm" style="flex:1" onclick="upgradeItem(' + it.id + ')">🔨 Точить (' + cost + ' 🪙)</button><button class="btn btn-pink btn-sm" style="flex:1" onclick="sellOnAuction(' + it.id + ')">💎 На рынок</button></div></div>';
    }).join('');
    box.innerHTML = '<div style="padding:15px;"><h3>Склад и Заточка</h3><div class="card-sub" style="margin-bottom:12px;">До <b>+4</b> шанс 100%. С <b>+5</b> предмет может сгореть!</div>' + itemsHtml + '</div>';
  } else if (currentTab === 'auc') {
    const lotsHtml = state.auction.map(l => '<div class="card rarity-' + l.rarity + '"><div class="item-flex" style="margin-bottom:8px;"><img src="' + l.img + '" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">' + l.name + ' <span class="plus-tag">+' + l.plus + '</span></span><span style="color:var(--cyan);font-weight:bold;">' + l.price + ' 💎</span></div><div class="card-sub">Продавец: <b>' + l.seller + '</b> | Сила: <b>+' + (l.basePower * (l.plus + 1)) + '</b></div></div></div><button class="btn ' + (l.isMine ? '' : 'btn-green') + ' btn-sm" style="width:100%" onclick="buyAuctionItem(' + l.id + ')">' + (l.isMine ? 'Снять лот с продажи' : 'Купить за ' + l.price + ' 💎') + '</button></div>').join('');
    box.innerHTML = '<div style="padding:15px;"><h3>Черный рынок</h3><div class="tax-note">💎 Торговля за Кристаллы. Налог площадки: <b>15%</b>.</div>' + lotsHtml + '</div>';
  } else if (currentTab === 'arena') {
    const ldr = [{ name: 'CyberKing', rating: 2450 }, { name: 'Arasaka_Agent', rating: 1980 }, { name: 'Kiber_Volk', rating: 1520 }, { name: 'Valkyrie_X', rating: 1210 }, { name: playerName + ' (Вы)', rating: state.rating, isMe: true }].sort((a, b) => b.rating - a.rating);
    const ldrHtml = ldr.map((p, i) => '<div class="rank-row ' + (p.isMe ? 'rank-me' : '') + '"><span>#' + (i + 1) + ' ' + p.name + '</span><span>🏆 ' + p.rating + '</span></div>').join('');
    const logHtml = state.lastLog ? '<div class="battle-log">' + state.lastLog + '</div>' : '';
    box.innerHTML = '<div style="padding:15px;"><h3>Кибер-Арена (Рейтинг: <span style="color:var(--gold);">' + state.rating + '</span>)</h3><div class="card"><div class="card-sub">Побеждай за счет Силы заточенных предметов!</div><button class="btn btn-pink" onclick="fightArena()">⚔️ Найти соперника и в бой</button>' + logHtml + '</div><h3>Топ наемников</h3><div class="card">' + ldrHtml + '</div></div>';
  } else if (currentTab === 'shop') {
    box.innerHTML = '<div style="padding:15px;"><h3>Терминал пополнения</h3>' +
      '<div class="card"><div class="item-flex"><img src="./crystals.jpg" onerror="this.src=\'./coin2.jpg\'" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">Горсть кристаллов (50 💎)</span><span style="color:var(--green);font-weight:bold;">490 ₽</span></div><div class="card-sub">Для покупки предметов на аукционе.</div></div></div><button class="btn" onclick="buyCrystals(50)">Тест (+50 💎)</button></div>' +
      '<div class="card"><div class="item-flex"><img src="./crystals.jpg" onerror="this.src=\'./coin2.jpg\'" class="item-img"><div class="item-info"><div class="card-header"><span class="card-title">Кейс Корпората (300 💎)</span><span style="color:var(--green);font-weight:bold;">2 490 ₽</span></div><div class="card-sub">Выбор лидеров Арены.</div></div></div><button class="btn btn-pink" onclick="buyCrystals(300)">Тест (+300 💎)</button></div></div>';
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
