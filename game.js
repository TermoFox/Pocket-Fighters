const tg = window.Telegram?.WebApp;
if (tg) tg.expand();

const SB_URL = 'https://sivjtdfpcgelqrbtbdor.supabase.co';
const SB_KEY = 'sb_publishable_vzTIUG7Ycq5uCGtPfEXYkg_oM0DjhhT';
const sb = window.supabase.createClient(SB_URL, SB_KEY);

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

const user = tg?.initDataUnsafe?.user;
const myTgId = user ? String(user.id) : (localStorage.getItem('test_tg_id') || (() => { const id = 'guest_' + Math.floor(Math.random()*99999); localStorage.setItem('test_tg_id', id); return id; })());
const playerName = user ? user.first_name : 'Наемник';
document.getElementById('player-name').innerText = '⚡ ' + playerName;

let currentTab = 'raids';
let state = {
  equippedAv: 'av1', equippedFr: 'fr_none',
  ownedAvatars: ['av1'], ownedFrames: ['fr_none'],
  resFiber: 4, resHolo: 1, credits: 600, crystals: 35, rating: 1000,
  activeRaid: null, inventory: [], auction: [], leaders: [], lastLog: ''
};

function notify(m) { if (tg && tg.showAlert) tg.showAlert(m); else alert(m); }
function getTotalPower() { let t = 10; state.inventory.forEach(i => t += i.basePower * (i.plus + 1)); return t; }

async function loadFromServer() {
  let { data: p } = await sb.from('players').select('*').eq('tg_id', myTgId).maybeSingle();
  if (!p) {
    const ins = await sb.from('players').insert({ tg_id: myTgId, name: playerName }).select().single();
    p = ins.data;
  }
  if (p) {
    state.credits = p.credits; state.crystals = p.crystals; state.rating = p.rating;
    state.equippedAv = p.equipped_av; state.equippedFr = p.equipped_fr;
    state.ownedAvatars = p.owned_avatars || ['av1'];
    state.ownedFrames = p.owned_frames || ['fr_none'];
    state.resFiber = p.res_fiber; state.resHolo = p.res_holo;
    state.inventory = p.inventory || [];
    state.activeRaid = p.raid_end ? { name: p.raid_name, endTime: new Date(p.raid_end).getTime(), rewardCredits: p.raid_reward, dropChance: p.raid_drop } : null;
  }
  await refreshMarketAndTop();
  renderUI();
}

async function refreshMarketAndTop() {
  const { data: lots } = await sb.from('market_lots').select('*').order('created_at', { ascending: false });
  state.auction = (lots || []).map(l => ({
    id: l.id, sellerId: l.seller_id, seller: l.seller_name, type: l.lot_type,
    ...l.item_data, price: l.price, isMine: l.seller_id === myTgId
  }));
  const { data: top } = await sb.from('players').select('tg_id, name, rating').order('rating', { ascending: false }).limit(10);
  state.leaders = (top || []).map(x => ({ name: x.name + (x.tg_id === myTgId ? ' (Вы)' : ''), rating: x.rating, isMe: x.tg_id === myTgId }));
}

async function savePlayer() {
  renderUI();
  await sb.from('players').update({
    name: playerName, credits: state.credits, crystals: state.crystals, rating: state.rating,
    equipped_av: state.equippedAv, equipped_fr: state.equippedFr,
    owned_avatars: state.ownedAvatars, owned_frames: state.ownedFrames,
    res_fiber: state.resFiber, res_holo: state.resHolo, inventory: state.inventory
  }).eq('tg_id', myTgId);
}

function openProfile() { currentTab = 'profile'; document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active')); renderUI(); }
async function switchTab(id, el) {
  currentTab = id;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
  if (id === 'auc' || id === 'arena') await refreshMarketAndTop();
  renderUI();
}
function equipCosmetic(type, id) {
  if (type === 'avatar') state.equippedAv = id; else state.equippedFr = id;
  savePlayer();
}

function craftCosmetic(type) {
  if (type === 'frame') {
    if (state.resFiber < 3) return notify('Нужно 3 Нано-волокна 🧵 из рейдов!');
    state.resFiber -= 3;
    const pool = ALL_FRAMES.filter(f => f.id !== 'fr_none');
    const won = pool[Math.floor(Math.random() * pool.length)];
    if (!state.ownedFrames.includes(won.id)) state.ownedFrames.push(won.id);
    savePlayer(); notify('🎨 Скрафчена рамка: ' + won.name + '!');
  } else {
    if (state.resHolo < 2) return notify('Нужно 2 Голо-ядра 💠 из рейдов!');
    state.resHolo -= 2;
    const pool = ALL_AVATARS.filter(a => a.id !== 'av1');
    const won = pool[Math.floor(Math.random() * pool.length)];
    if (!state.ownedAvatars.includes(won.id)) state.ownedAvatars.push(won.id);
    savePlayer(); notify('🧬 Синтезирован аватар: ' + won.name + '!');
  }
}

async function sellCosmetic(type, id) {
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
  await savePlayer();
  await sb.from('market_lots').insert({
    seller_id: myTgId, seller_name: playerName, lot_type: type, price: p,
    item_data: { itemId: id, name: (type === 'avatar' ? 'Аватар: ' : 'Рамка: ') + obj.name, img: obj.img || './avatar1.jpg', css: obj.css || '', rarity: obj.rarity }
  });
  await refreshMarketAndTop(); renderUI();
  notify('Выставлено на общий рынок за ' + p + ' 💎! Получите ' + Math.floor(p * 0.85) + ' 💎.');
}

function buyShopCosmetic(type, id, price) {
  if (state.crystals < price) return notify('Не хватает кристаллов! Нужно ' + price + ' 💎');
  if (type === 'avatar' && state.ownedAvatars.includes(id)) return notify('Аватар уже есть!');
  if (type === 'frame' && state.ownedFrames.includes(id)) return notify('Рамка уже есть!');
  state.crystals -= price;
  if (type === 'avatar') { state.ownedAvatars.push(id); state.equippedAv = id; }
  else { state.ownedFrames.push(id); state.equippedFr = id; }
  savePlayer(); notify('🎉 Куплено и надето!');
}

async function startRaid(name, sec, rew, ch) {
  if (state.activeRaid) return notify('Боец уже в рейде!');
  await sb.from('players').upsert({ tg_id: myTgId, name: playerName }, { onConflict: 'tg_id', ignoreDuplicates: true });
  const { data: endIso, error } = await sb.rpc('start_server_raid', { p_tg_id: myTgId, p_name: name, p_sec: sec, p_rew: rew, p_drop: ch });
  if (error) return notify('Ошибка сервера: ' + error.message);
  if (endIso) {
    state.activeRaid = { name, endTime: new Date(endIso).getTime(), rewardCredits: rew, dropChance: ch };
    renderUI();
  } else {
    notify('Не удалось запустить рейд. Проверь настройки RLS в Supabase!');
  }
}

async function claimRaid() {
  if (!state.activeRaid) return;
  const { data: ok } = await sb.rpc('check_server_raid', { p_tg_id: myTgId });
  if (!ok) return notify('⛔ По серверным часам рейд еще не завершен! Перевод времени на телефоне не работает.');
  const r = state.activeRaid; state.credits += r.rewardCredits;
  const addFiber = Math.floor(Math.random() * 3) + 1;
  const addHolo = Math.random() < 0.4 ? 1 : 0;
  state.resFiber += addFiber; state.resHolo += addHolo;
  let msg = 'Получено: ' + r.rewardCredits + ' 🪙, +' + addFiber + ' 🧵' + (addHolo ? ', +1 💠' : '');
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
  state.activeRaid = null;
  await savePlayer(); notify(msg);
}

function upgradeItem(id) {
  const idx = state.inventory.findIndex(i => i.id === id); if (idx === -1) return;
  const it = state.inventory[idx], cost = (it.plus + 1) * 150;
  if (state.credits < cost) return notify('Не хватает кредитов! Нужно ' + cost + ' 🪙');
  state.credits -= cost;
  let ch = it.plus < 4 ? 1.0 : (it.plus === 4 ? 0.65 : (it.plus === 5 ? 0.45 : 0.25));
  if (Math.random() <= ch) { it.plus += 1; notify('✅ Успех! ' + it.name + ' заточен до +' + it.plus + '!'); }
  else { state.inventory.splice(idx, 1); notify('💥 Провал! Предмет сгорел!'); }
  savePlayer();
}

async function sellOnAuction(id) {
  const idx = state.inventory.findIndex(i => i.id === id); if (idx === -1) return;
  const it = state.inventory[idx];
  const p = parseInt(prompt('Цена в Кристаллах 💎 (налог 15%):', (it.plus + 1) * 5));
  if (!p || p <= 0) return;
  state.inventory.splice(idx, 1);
  await savePlayer();
  await sb.from('market_lots').insert({
    seller_id: myTgId, seller_name: playerName, lot_type: 'item', price: p,
    item_data: { name: it.name, img: it.img, rarity: it.rarity, plus: it.plus, basePower: it.basePower }
  });
  await refreshMarketAndTop(); renderUI();
  notify('Лот выставлен за ' + p + ' 💎! Получите ' + Math.floor(p * 0.85) + ' 💎.');
}

async function buyAuctionItem(id) {
  const { data: lot } = await sb.from('market_lots').select('*').eq('id', id).maybeSingle();
  if (!lot) { await refreshMarketAndTop(); renderUI(); return notify('Этот лот уже выкупил другой игрок!'); }
  const d = lot.item_data;
  if (lot.seller_id === myTgId) {
    await sb.from('market_lots').delete().eq('id', id);
    if (lot.lot_type === 'avatar') state.ownedAvatars.push(d.itemId);
    else if (lot.lot_type === 'frame') state.ownedFrames.push(d.itemId);
    else state.inventory.push({ id: Date.now(), name: d.name, img: d.img, rarity: d.rarity, plus: d.plus, basePower: d.basePower });
    await savePlayer(); await refreshMarketAndTop(); renderUI();
    return notify('Лот снят и возвращен!');
  }
  if (state.crystals < lot.price) return notify('Недостаточно кристаллов! Нужно ' + lot.price + ' 💎');
  if (lot.lot_type === 'avatar' && state.ownedAvatars.includes(d.itemId)) return notify('Аватар уже есть!');
  if (lot.lot_type === 'frame' && state.ownedFrames.includes(d.itemId)) return notify('Рамка уже есть!');

  state.crystals -= lot.price;
  await sb.from('market_lots').delete().eq('id', id);
  const sellerGets = Math.floor(lot.price * 0.85);
  const { data: sp } = await sb.from('players').select('crystals').eq('tg_id', lot.seller_id).maybeSingle();
  if (sp) await sb.from('players').update({ crystals: sp.crystals + sellerGets }).eq('tg_id', lot.seller_id);

  if (lot.lot_type === 'avatar') { state.ownedAvatars.push(d.itemId); state.equippedAv = d.itemId; }
  else if (lot.lot_type === 'frame') { state.ownedFrames.push(d.itemId); state.equippedFr = d.itemId; }
  else state.inventory.push({ id: Date.now(), name: d.name, img: d.img, rarity: d.rarity, plus: d.plus, basePower: d.basePower });
  await savePlayer(); await refreshMarketAndTop(); renderUI();
  notify('🎉 Куплено: ' + d.name + '!');
}

function buyCrystals(a) { state.crystals += a; savePlayer(); notify('💎 Зачислено +' + a + ' Кристаллов!'); }

function fightArena() {
  const mp = getTotalPower();
  const ens = [{ name: 'Кибер-Панк_01', power: 45 }, { name: 'GhostRunner', power: 110 }, { name: 'Valkyrie_X', power: 240 }, { name: 'Arasaka_Agent', power: 450 }, { name: 'CyberKing', power: 850 }];
  const en = ens[Math.floor(Math.random() * ens.length)];
  const win = mp * (0.9 + Math.random() * 0.25) >= en.power * (0.9 + Math.random() * 0.25);
  if (win) { state.rating += 25; state.credits += 120; state.lastLog = '<div>⚔️ Соперник: <b>' + en.name + '</b> (' + en.power + ')</div><div style="color:var(--green);font-weight:bold;">🏆 ПОБЕДА! +25 рейтинга и +120 🪙</div>'; }
  else { state.rating = Math.max(800, state.rating - 15); state.lastLog = '<div>⚔️ Соперник: <b>' + en.name + '</b> (' + en.power + ')</div><div style="color:var(--pink);font-weight:bold;">❌ ПОРАЖЕНИЕ! -15 рейтинга</div>'; }
  savePlayer();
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
    const ldr = state.leaders.length ? state.leaders : [{ name: playerName + ' (Вы)', rating: state.rating, isMe: true }];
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
loadFromServer();
