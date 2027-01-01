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
function el(tag, cls, html) {
  const d = document.createElement(tag);
  if (cls) d.className = cls;
  if (html !== undefined) d.innerHTML = html;
  return d;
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
  box.innerHTML = '';
  const wrap = el('div', '');
  wrap.style.padding = '15px';
  box.appendChild(wrap);

  if (currentTab === 'profile') {
    wrap.appendChild(el('h3', '', 'Гардероб и Синтез'));
    const resCard = el('div', 'card');
    resCard.appendChild(el('div', 'card-sub', 'Ресурсы: ' + state.resFiber + ' 🧵 Нано-волокно | ' + state.resHolo + ' 💠 Голо-ядра'));
    const row = el('div', 'btn-row');
    const b1 = el('button', 'btn btn-sm', '🎨 Крафт Рамки (3 🧵)');
    b1.style.flex = '1'; b1.onclick = () => craftCosmetic('frame');
    const b2 = el('button', 'btn btn-pink btn-sm', '🧬 Крафт Аватара (2 💠)');
    b2.style.flex = '1'; b2.onclick = () => craftCosmetic('avatar');
    row.append(b1, b2); resCard.appendChild(row); wrap.appendChild(resCard);

    wrap.appendChild(el('h3', '', 'Мои Рамки (' + state.ownedFrames.length + '/7)'));
    const frGrid = el('div', 'grid-2');
    state.ownedFrames.forEach(id => {
      const f = ALL_FRAMES.find(x => x.id === id); if (!f) return;
      const eq = state.equippedFr === id;
      const c = el('div', 'wardrobe-card');
      const img = el('img', 'item-img ' + f.css);
      img.src = curAv.img; img.style.margin = '0 auto 6px';
      const t = el('div', 'card-title', f.name); t.style.fontSize = '12px';
      const btn = el('button', 'btn btn-sm ' + (eq ? 'btn-green' : ''), eq ? '✓ Надета' : 'Надеть');
      btn.style.marginTop = '6px'; btn.onclick = () => equipCosmetic('frame', id);
      c.append(img, t, btn);
      if (id !== 'fr_none') {
        const sb = el('button', 'btn btn-pink btn-sm', '💎 Продать');
        sb.style.marginTop = '5px'; sb.onclick = () => sellCosmetic('frame', id);
        c.appendChild(sb);
      }
      frGrid.appendChild(c);
    });
    wrap.appendChild(frGrid);

    wrap.appendChild(el('h3', '', 'Мои Аватары (' + state.ownedAvatars.length + '/4)'));
    const avGrid = el('div', 'grid-2');
    state.ownedAvatars.forEach(id => {
      const a = ALL_AVATARS.find(x => x.id === id); if (!a) return;
      const eq = state.equippedAv === id;
      const c = el('div', 'wardrobe-card');
      const img = el('img', 'item-img ' + curFr.css);
      img.src = a.img; img.style.margin = '0 auto 6px';
      const t = el('div', 'card-title', a.name); t.style.fontSize = '12px';
      const btn = el('button', 'btn btn-sm ' + (eq ? 'btn-green' : ''), eq ? '✓ Надет' : 'Надеть');
      btn.style.marginTop = '6px'; btn.onclick = () => equipCosmetic('avatar', id);
      c.append(img, t, btn);
      if (id !== 'av1') {
        const sb = el('button', 'btn btn-pink btn-sm', '💎 Продать');
        sb.style.marginTop = '5px'; sb.onclick = () => sellCosmetic('avatar', id);
        c.appendChild(sb);
      }
      avGrid.appendChild(c);
    });
    wrap.appendChild(avGrid);
  } else if (currentTab === 'raids') {
    wrap.appendChild(el('h3', '', 'АФК-Экспедиции'));
    if (state.activeRaid) {
      const tb = el('div', 'timer-box');
      tb.appendChild(el('div', 'card-sub', 'Идет зачистка сектора:'));
      const nm = el('div', 'card-title', state.activeRaid.name);
      nm.style.fontSize = '18px'; nm.style.marginTop = '4px';
      const tv = el('div', 'timer-val', '00:00:00'); tv.id = 'raid-timer';
      const cb = el('button', 'btn btn-green', 'Ожидание...');
      cb.id = 'claim-btn'; cb.disabled = true; cb.onclick = claimRaid;
      tb.append(nm, tv, cb); wrap.appendChild(tb);
    } else {
      const raids = [
        { name: '⚡ Быстрая вылазка', time: '10 сек', sec: 10, rew: 150, ch: 0.9, img: './battery1.jpg', desc: 'Награда: 150 🪙, 🧵 Нано-волокно и шанс на лут.', pink: false },
        { name: '🏭 Неоновые трущобы', time: '1 час', sec: 3600, rew: 600, ch: 0.95, img: './battery2.jpg', desc: 'Награда: 600 🪙, ресурсы для рамок и оружие.', pink: false },
        { name: '🏢 Серверная Корпорации', time: '4 часа', sec: 14400, rew: 2500, ch: 1.0, img: './chip6.jpg', desc: 'Награда: 2500 🪙, 💠 Голо-ядра и топовые чипы.', pink: true }
      ];
      raids.forEach(r => {
        const c = el('div', 'card');
        const fl = el('div', 'item-flex');
        const im = el('img', 'item-img'); im.src = r.img;
        const inf = el('div', 'item-info');
        const hd = el('div', 'card-header');
        hd.append(el('span', 'card-title', r.name), el('span', '', r.time));
        inf.append(hd, el('div', 'card-sub', r.desc));
        fl.append(im, inf);
        const btn = el('button', 'btn ' + (r.pink ? 'btn-pink' : ''), 'Отправить бойца');
        btn.onclick = () => startRaid(r.name, r.sec, r.rew, r.ch);
        c.append(fl, btn); wrap.appendChild(c);
      });
    }
  } else if (currentTab === 'inv') {
    wrap.appendChild(el('h3', '', 'Склад и Заточка'));
    const note = el('div', 'card-sub', 'До +4 шанс 100%. С +5 предмет может сгореть при неудаче!');
    note.style.marginBottom = '12px'; wrap.appendChild(note);
    if (state.inventory.length === 0) wrap.appendChild(el('div', 'card-sub', 'Склад пуст. Отправь бойца в рейд!'));
    state.inventory.forEach(it => {
      const cost = (it.plus + 1) * 150, ch = it.plus < 4 ? '100%' : (it.plus === 4 ? '65% (Риск!)' : '45% (Риск!)');
      const c = el('div', 'card rarity-' + it.rarity);
      const fl = el('div', 'item-flex');
      const im = el('img', 'item-img'); im.src = it.img;
      const inf = el('div', 'item-info');
      const hd = el('div', 'card-header');
      hd.append(el('span', 'card-title', it.name + ' +' + it.plus), el('span', '', '⚔️ +' + (it.basePower * (it.plus + 1))));
      inf.append(hd, el('div', 'card-sub', 'Шанс заточки: ' + ch));
      fl.append(im, inf);
      const row = el('div', 'btn-row');
      const b1 = el('button', 'btn btn-sm', '🔨 Точить (' + cost + ' 🪙)');
      b1.style.flex = '1'; b1.onclick = () => upgradeItem(it.id);
      const b2 = el('button', 'btn btn-pink btn-sm', '💎 На рынок');
      b2.style.flex = '1'; b2.onclick = () => sellOnAuction(it.id);
      row.append(b1, b2); c.append(fl, row); wrap.appendChild(c);
    });
  } else if (currentTab === 'auc') {
    wrap.appendChild(el('h3', '', 'Черный рынок'));
    wrap.appendChild(el('div', 'tax-note', '💎 Экипировка, Рамки и Аватары за Кристаллы. Налог площадки: 15%.'));
    state.auction.forEach(l => {
      const c = el('div', 'card rarity-' + l.rarity);
      const fl = el('div', 'item-flex'); fl.style.marginBottom = '8px';
      const im = el('img', l.type === 'frame' ? 'item-img ' + l.css : 'item-img'); im.src = l.img;
      const inf = el('div', 'item-info');
      const hd = el('div', 'card-header');
      const title = l.name + (l.plus !== undefined ? ' +' + l.plus : '');
      hd.append(el('span', 'card-title', title), el('span', '', l.price + ' 💎'));
      const sub = l.type === 'item' ? 'Продавец: ' + l.seller + ' | Сила: +' + (l.basePower * (l.plus + 1)) : 'Продавец: ' + l.seller + ' | Образ';
      inf.append(hd, el('div', 'card-sub', sub));
      fl.append(im, inf);
      const btn = el('button', 'btn btn-sm ' + (l.isMine ? '' : 'btn-green'), l.isMine ? 'Снять лот с продажи' : 'Купить за ' + l.price + ' 💎');
      btn.onclick = () => buyAuctionItem(l.id);
      c.append(fl, btn); wrap.appendChild(c);
    });
  } else if (currentTab === 'arena') {
    wrap.appendChild(el('h3', '', 'Кибер-Арена (Рейтинг: ' + state.rating + ')'));
    const ac = el('div', 'card');
    ac.appendChild(el('div', 'card-sub', 'Побеждай за счет Силы заточенных предметов и поднимайся в Топ!'));
    const fb = el('button', 'btn btn-pink', '⚔️ Найти соперника и в бой');
    fb.onclick = fightArena; ac.appendChild(fb);
    if (state.lastLog) ac.appendChild(el('div', 'battle-log', state.lastLog));
    wrap.appendChild(ac);

    wrap.appendChild(el('h3', '', 'Топ наемников'));
    const lc = el('div', 'card');
    const ldr = [{ name: 'CyberKing', rating: 2450 }, { name: 'Arasaka_Agent', rating: 1980 }, { name: 'Kiber_Volk', rating: 1520 }, { name: 'Valkyrie_X', rating: 1210 }, { name: playerName + ' (Вы)', rating: state.rating, isMe: true }].sort((a, b) => b.rating - a.rating);
    ldr.forEach((p, i) => {
      const r = el('div', 'rank-row ' + (p.isMe ? 'rank-me' : ''));
      r.append(el('span', '', '#' + (i + 1) + ' ' + p.name), el('span', '', '🏆 ' + p.rating));
      lc.appendChild(r);
    });
    wrap.appendChild(lc);
  } else if (currentTab === 'shop') {
    wrap.appendChild(el('h3', '', 'Банк и Премиум-образы'));
    const packs = [
      { title: 'Горсть кристаллов (50 💎)', price: '490 ₽', desc: 'Пополнение счета кристаллов.', img: './crystals.jpg', btn: 'Тест (+50 💎)', fn: () => buyCrystals(50), cls: 'btn' },
      { title: 'Кейс Корпората (300 💎)', price: '2 490 ₽', desc: 'Выбор лидеров Арены.', img: './crystals.jpg', btn: 'Тест (+300 💎)', fn: () => buyCrystals(300), cls: 'btn btn-pink' },
      { title: 'Рамка: Золото Корпорации', price: '80 💎', desc: 'Яркое золотое свечение профиля.', img: './avatar1.jpg', imgCls: 'item-img frame-gold', btn: 'Купить за 80 💎', fn: () => buyShopCosmetic('frame', 'fr_gold', 80), cls: 'btn btn-gold' },
      { title: 'Аватар: Призрак Сети', price: '100 💎', desc: 'Легендарный облик наемника.', img: './avatar4.jpg', btn: 'Купить за 100 💎', fn: () => buyShopCosmetic('avatar', 'av4', 100), cls: 'btn btn-gold' }
    ];
    packs.forEach(p => {const c = el('div', 'card');
const fl = el('div', 'item-flex');
const im = el('img', p.imgCls || 'item-img'); im.src = p.img;
const inf = el('div', 'item-info');
const hd = el('div', 'card-header');
hd.append(el('span', 'card-title', p.title), el('span', '', p.price));
inf.append(hd, el('div', 'card-sub', p.desc));
fl.append(im, inf);
const b = el('button', p.cls, p.btn); b.onclick = p.fn;
c.append(fl, b); wrap.appendChild(c);
});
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
