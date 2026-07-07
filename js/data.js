/* AI Skin Market — демо-данные и генераторы (все цифры симулированы) */

const RARITIES = {
  milspec:    { label: "Армейское качество", color: "#4B69FF" },
  restricted: { label: "Запрещённое",        color: "#8847FF" },
  classified: { label: "Засекреченное",      color: "#D32CE6" },
  covert:     { label: "Тайное",             color: "#EB4B4B" },
  gold:       { label: "Исключительное ★",   color: "#E4AE39" },
};

const QUALITIES = ["Factory New", "Minimal Wear", "Field-Tested", "Well-Worn", "Battle-Scarred"];

const CATEGORIES = {
  knife:   "Ножи",
  gloves:  "Перчатки",
  pistol:  "Пистолеты",
  smg:     "ПП",
  rifle:   "Автоматы",
  sniper:  "Винтовки",
  shotgun: "Дробовики",
  mg:      "Пулемёты",
};

const COLLECTIONS = [
  "The Bravo Collection", "The Huntsman Collection", "The Phoenix Collection",
  "The Cobblestone Collection", "The Chroma Collection", "Gamma Collection",
  "Operation Riptide", "Dreams & Nightmares",
];

/* pattern — ключ процедурной текстуры для 3D и градиента карточки */
const ITEMS = [
  { id: "karambit-fade",     name: "Karambit | Fade",                weapon: "Karambit",        category: "knife",   rarity: "gold",       price: 312000, float: 0.01, quality: "Factory New",  stattrak: false, souvenir: false, collection: "The Bravo Collection",       pattern: "fade",     pop: 96, days: 4,  desc: "Классика инвестиционного уровня: полный градиент Fade на легендарном каramбите. Минимальный флоат, максимальная ликвидность." },
  { id: "butterfly-doppler", name: "Butterfly Knife | Doppler",      weapon: "Butterfly Knife", category: "knife",   rarity: "gold",       price: 189500, float: 0.02, quality: "Factory New",  stattrak: true,  souvenir: false, collection: "The Chroma Collection",      pattern: "doppler",  pop: 92, days: 11, desc: "Doppler Phase 2 с глубоким розово-фиолетовым разливом. StatTrak-версия — редкий гость на рынке." },
  { id: "m9-crimson-web",    name: "M9 Bayonet | Crimson Web",       weapon: "M9 Bayonet",      category: "knife",   rarity: "gold",       price: 154000, float: 0.11, quality: "Minimal Wear", stattrak: false, souvenir: false, collection: "The Huntsman Collection",    pattern: "web",      pop: 78, days: 26, desc: "Багровая паутина на минимальном износе. Центрированный узор на клинке — то, за что коллекционеры доплачивают." },
  { id: "bayonet-hardened",  name: "Bayonet | Case Hardened",        weapon: "Bayonet",         category: "knife",   rarity: "gold",       price: 98700,  float: 0.19, quality: "Field-Tested", stattrak: false, souvenir: false, collection: "The Bravo Collection",       pattern: "hardened", pop: 64, days: 39, desc: "Закалка с заметной синевой на голомени. Паттерн ближе к blue gem, чем средний по рынку." },
  { id: "sport-pandora",     name: "Sport Gloves | Pandora's Box",   weapon: "Sport Gloves",    category: "gloves",  rarity: "gold",       price: 267000, float: 0.22, quality: "Field-Tested", stattrak: false, souvenir: false, collection: "Gamma Collection",           pattern: "pandora",  pop: 88, days: 7,  desc: "Фиолетовая классика перчаточного рынка. FT с чистыми костяшками — оптимум цены и внешнего вида." },
  { id: "specialist-kimono", name: "Specialist Gloves | Crimson Kimono", weapon: "Specialist Gloves", category: "gloves", rarity: "gold",  price: 142500, float: 0.31, quality: "Field-Tested", stattrak: false, souvenir: false, collection: "Gamma Collection",           pattern: "kimono",   pop: 71, days: 18, desc: "Красный шёлковый узор, который читается даже в игре. Стабильный спрос, умеренная волатильность." },
  { id: "deagle-blaze",      name: "Desert Eagle | Blaze",           weapon: "Desert Eagle",    category: "pistol",  rarity: "restricted", price: 74800,  float: 0.01, quality: "Factory New",  stattrak: false, souvenir: false, collection: "The Bravo Collection",       pattern: "blaze",    pop: 90, days: 3,  desc: "Пламя на затворе, FN без потёртостей. Один из немногих пистолетов с репутацией «вечной классики»." },
  { id: "glock-fade",        name: "Glock-18 | Fade",                weapon: "Glock-18",        category: "pistol",  rarity: "restricted", price: 96300,  float: 0.01, quality: "Factory New",  stattrak: false, souvenir: false, collection: "The Bravo Collection",       pattern: "fade",     pop: 84, days: 15, desc: "Полный фейд первого поколения. Пистолет пистолетом, а ведёт себя как инвестиционный актив." },
  { id: "usp-kill-confirmed",name: "USP-S | Kill Confirmed",         weapon: "USP-S",           category: "pistol",  rarity: "covert",     price: 21400,  float: 0.08, quality: "Minimal Wear", stattrak: true,  souvenir: false, collection: "The Huntsman Collection",    pattern: "confirmed",pop: 76, days: 21, desc: "Комикс-арт с черепом и точным выстрелом. StatTrak MW — рабочая лошадка активного трейдинга." },
  { id: "mac10-neon",        name: "MAC-10 | Neon Rider",            weapon: "MAC-10",          category: "smg",     rarity: "covert",     price: 6900,   float: 0.14, quality: "Field-Tested", stattrak: false, souvenir: false, collection: "The Chroma Collection",      pattern: "neon",     pop: 58, days: 33, desc: "Синтвейв-эстетика в бюджетном сегменте. Хороший вход для начинающих коллекционеров." },
  { id: "p90-asiimov",       name: "P90 | Asiimov",                  weapon: "P90",             category: "smg",     rarity: "covert",     price: 9800,   float: 0.27, quality: "Field-Tested", stattrak: false, souvenir: false, collection: "The Phoenix Collection",     pattern: "asiimov",  pop: 62, days: 29, desc: "Фирменный бело-оранжевый Asiimov на самой узнаваемой SMG-платформе игры." },
  { id: "mp9-hydra",         name: "MP9 | Hydra",                    weapon: "MP9",             category: "smg",     rarity: "classified", price: 4300,   float: 0.09, quality: "Minimal Wear", stattrak: true,  souvenir: false, collection: "Operation Riptide",          pattern: "hydra",    pop: 41, days: 47, desc: "Трёхголовый узор в бирюзе. Низкий порог входа и живой спрос на StatTrak-версии." },
  { id: "ak-redline",        name: "AK-47 | Redline",                weapon: "AK-47",           category: "rifle",   rarity: "classified", price: 4650,   float: 0.18, quality: "Field-Tested", stattrak: true,  souvenir: false, collection: "The Phoenix Collection",     pattern: "redline",  pop: 99, days: 1,  desc: "Самый ликвидный автомат рынка: чёрный корпус, красные линии, миллион продаж в истории." },
  { id: "ak-fire-serpent",   name: "AK-47 | Fire Serpent",           weapon: "AK-47",           category: "rifle",   rarity: "covert",     price: 145000, float: 0.24, quality: "Field-Tested", stattrak: false, souvenir: false, collection: "The Bravo Collection",       pattern: "serpent",  pop: 94, days: 6,  desc: "Огненный змей из коллекции Bravo — один из главных грааль-скинов AK-47 за всю историю." },
  { id: "ak-case-hardened",  name: "AK-47 | Case Hardened",          weapon: "AK-47",           category: "rifle",   rarity: "classified", price: 38900,  float: 0.21, quality: "Field-Tested", stattrak: false, souvenir: true,  collection: "The Cobblestone Collection", pattern: "hardened", pop: 69, days: 24, desc: "Сувенирная закалка с синими пятнами на ствольной коробке. Каждый паттерн уникален — этот выше среднего." },
  { id: "m4a4-howl",         name: "M4A4 | Howl",                    weapon: "M4A4",            category: "rifle",   rarity: "covert",     price: 389000, float: 0.05, quality: "Minimal Wear", stattrak: false, souvenir: false, collection: "The Huntsman Collection",    pattern: "howl",     pop: 97, days: 9,  desc: "Контрабанда. Единственный скин, изъятый из кейсов навсегда, — предложение больше не растёт, спрос растёт." },
  { id: "m4a1s-hyper",       name: "M4A1-S | Hyper Beast",           weapon: "M4A1-S",          category: "rifle",   rarity: "covert",     price: 7400,   float: 0.12, quality: "Minimal Wear", stattrak: false, souvenir: false, collection: "The Chroma Collection",      pattern: "beast",    pop: 73, days: 17, desc: "Психоделический зверь в бирюзово-розовой гамме. Стабильный середняк с хорошей ликвидностью." },
  { id: "awp-asiimov",       name: "AWP | Asiimov",                  weapon: "AWP",             category: "sniper",  rarity: "covert",     price: 15900,  float: 0.23, quality: "Field-Tested", stattrak: true,  souvenir: false, collection: "The Phoenix Collection",     pattern: "asiimov",  pop: 95, days: 2,  desc: "Легенда снайперского рынка. FT StatTrak — самая торгуемая конфигурация этого скина." },
  { id: "awp-dragon-lore",   name: "AWP | Dragon Lore",              weapon: "AWP",             category: "sniper",  rarity: "covert",     price: 1240000,float: 0.03, quality: "Factory New",  stattrak: false, souvenir: true,  collection: "The Cobblestone Collection", pattern: "lore",     pop: 100,days: 13, desc: "Сувенирный Dragon Lore почти без износа. Вершина пищевой цепочки CS-коллекционирования." },
  { id: "ssg-blood",         name: "SSG 08 | Blood in the Water",    weapon: "SSG 08",          category: "sniper",  rarity: "covert",     price: 11200,  float: 0.07, quality: "Minimal Wear", stattrak: false, souvenir: false, collection: "The Huntsman Collection",    pattern: "shark",    pop: 55, days: 35, desc: "Акула в багровой воде на компактной снайперке. Заметно реже Asiimov при сопоставимом спросе." },
  { id: "xm-tranquility",    name: "XM1014 | Tranquility",           weapon: "XM1014",          category: "shotgun", rarity: "classified", price: 2900,   float: 0.10, quality: "Minimal Wear", stattrak: false, souvenir: false, collection: "Dreams & Nightmares",        pattern: "tranq",    pop: 37, days: 42, desc: "Фиолетовая луна и волны — редкий случай, когда дробовик выглядит дороже своей цены." },
  { id: "negev-mjolnir",     name: "Negev | Mjölnir",                weapon: "Negev",           category: "mg",      rarity: "covert",     price: 5400,   float: 0.15, quality: "Field-Tested", stattrak: false, souvenir: false, collection: "Operation Riptide",          pattern: "mjolnir",  pop: 44, days: 52, desc: "Скандинавский молот на пулемётной платформе. Нишевый, но с преданной аудиторией." },
];

/* ---------- утилиты ---------- */
const fmtRub = n => n.toLocaleString("ru-RU") + " ₽";

function hashCode(s) { let h = 0; for (let i = 0; i < s.length; i++) { h = (h << 5) - h + s.charCodeAt(i); h |= 0; } return Math.abs(h); }

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* История цены: 180 дней, сид из id — у каждого предмета своя, но стабильная */
function priceHistory(item, days = 180) {
  const rnd = mulberry32(hashCode(item.id));
  const drift = (rnd() - 0.42) * 0.0022;           // лёгкий индивидуальный тренд
  const vol = 0.008 + rnd() * 0.02;                // волатильность
  let p = item.price / (1 + drift * days * 0.6);
  const out = [];
  for (let d = days; d >= 0; d--) {
    p = Math.max(p * (1 + drift + (rnd() - 0.5) * vol * 2), item.price * 0.2);
    out.push({ d, p: Math.round(p) });
  }
  // приводим хвост к текущей цене
  const k = item.price / out[out.length - 1].p;
  out.forEach((pt, i) => pt.p = Math.round(pt.p * (1 + (k - 1) * (i / out.length) ** 2)));
  return out;
}

function ema(arr, n) {
  const k = 2 / (n + 1);
  let e = arr[0];
  return arr.map(v => (e = v * k + e * (1 - k)));
}

/* Метрики для AI-блоков: всё считается из симулированной истории */
function aiMetrics(item) {
  const h = priceHistory(item).map(x => x.p);
  const cur = h[h.length - 1];
  const avg90 = Math.round(h.slice(-90).reduce((s, v) => s + v, 0) / 90);
  const diffAvg = (cur - avg90) / avg90;
  const w7 = (cur - h[h.length - 8]) / h[h.length - 8];
  const m30 = (cur - h[h.length - 31]) / h[h.length - 31];
  const rnd = mulberry32(hashCode(item.id + "ai"));
  const growProb = Math.max(8, Math.min(92, Math.round(55 - diffAvg * 260 + item.pop * 0.18 + (rnd() - 0.5) * 10)));
  const fair = Math.round(avg90 * (1 + item.pop / 900));
  const sellProb24 = Math.max(12, Math.min(97, Math.round(40 + item.pop * 0.5 - Math.max(0, (cur - fair) / fair) * 400)));
  return {
    cur, avg90, diffAvg, w7, m30, growProb, fallProb: 100 - growProb,
    fair, underval: (fair - cur) / cur, sellProb24,
    recPrice: Math.round(fair * 0.995),
    waitDays: Math.max(1, Math.round(8 - sellProb24 / 15)),
  };
}

const pct = v => (v > 0 ? "+" : "") + (v * 100).toFixed(1) + "%";
