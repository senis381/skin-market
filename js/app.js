/* AI Skin Market — SPA-логика демо-прототипа */
(() => {
"use strict";

/* ================= состояние ================= */
const LS = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem("asm_" + k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem("asm_" + k, JSON.stringify(v)),
};
let favs = new Set(LS.get("favs", []));
let user = LS.get("user", null); // {nick, steamid, tradeUrl, balance}
let notifs = LS.get("notifs", []);
let deals = LS.get("deals", []);
let listings = LS.get("listings", []); // мои объявления
let sniper = LS.get("sniper", null);
let disposeViewer = null;
let sniperTimer = null;

const $ = s => document.querySelector(s);
const app = $("#app");

/* ================= карточка-превью (SVG-силуэт) ================= */
const SIL = {
  knife:  "M8 34 C20 20 44 14 60 16 L88 22 84 30 58 28 C40 28 22 34 14 40 Z",
  gloves: "M30 12 h10 v18 h6 V14 h10 v16 h6 V16 h9 v26 c0 10-8 16-20 16 H44 C34 58 28 50 28 40 Z",
  pistol: "M12 20 H84 V32 H44 L40 52 H24 L30 32 H12 Z",
  smg:    "M8 24 H74 L88 20 V34 H52 L48 46 H36 L40 34 H26 V40 H16 V34 H8 Z",
  rifle:  "M4 26 H20 L24 22 H60 L64 26 H96 V32 H70 L66 36 H50 L44 48 H34 L40 36 H20 L14 32 H4 Z",
  sniper: "M2 28 H16 L20 24 H50 V18 H64 V24 H98 V30 H72 L68 34 H46 L40 46 H30 L36 34 H18 L12 32 H2 Z",
  shotgun:"M6 26 H92 V32 H40 L34 44 H24 L30 32 H14 L10 36 H6 Z",
  mg:     "M6 24 H88 V32 H60 V42 H42 V32 H26 L22 44 H12 L18 32 H6 Z",
};
function thumbSVG(item) {
  const pal = SKIN_PALETTES[item.pattern] || SKIN_PALETTES.redline;
  const rc = RARITIES[item.rarity].color;
  const gid = "g" + item.id.replace(/[^a-z0-9]/g, "");
  return `<svg viewBox="0 0 100 64" preserveAspectRatio="xMidYMid meet">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      ${pal.map((c, i) => `<stop offset="${i / (pal.length - 1)}" stop-color="${c}"/>`).join("")}
    </linearGradient></defs>
    <ellipse cx="50" cy="52" rx="34" ry="5" fill="${rc}22"/>
    <path d="${SIL[item.category]}" fill="url(#${gid})" stroke="${rc}55" stroke-width="1"/>
  </svg>`;
}

/* ================= общие фрагменты ================= */
const rarityDot = r => `<span class="rar" style="--rc:${RARITIES[r].color}">${RARITIES[r].label}</span>`;
const flags = it => (it.stattrak ? '<span class="flag flag--st">StatTrak™</span>' : "") + (it.souvenir ? '<span class="flag flag--sv">Souvenir</span>' : "");

function card(it, i = 0) {
  const m = aiMetrics(it);
  return `<article class="card" style="--d:${(i % 8) * 60}ms" data-id="${it.id}">
    <a class="card__img" href="#/item/${it.id}" aria-label="${it.name}">
      ${thumbSVG(it)}
      <span class="card__trend ${m.w7 >= 0 ? "up" : "down"}">${pct(m.w7)} / 7д</span>
    </a>
    <div class="card__body">
      <div class="card__top">
        <h3><a href="#/item/${it.id}">${it.name}</a></h3>
        <button class="fav ${favs.has(it.id) ? "on" : ""}" data-fav="${it.id}" aria-label="В избранное">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.6-9.2-9C1.2 7.7 3 4.5 6.4 4.5c2 0 3.4 1.1 4.1 2.2.3.5.8.5 1.1 0 .7-1.1 2-2.2 4-2.2 3.4 0 5.2 3.2 3.6 6.5C17 15.4 12 20 12 20Z"/></svg>
        </button>
      </div>
      <p class="card__meta">${CATEGORIES[it.category]} · ${it.quality} ${flags(it)}</p>
      ${rarityDot(it.rarity)}
      <div class="card__foot">
        <span class="price">${fmtRub(it.price)}</span>
        <a class="btn btn--sm" href="#/item/${it.id}">Смотреть</a>
      </div>
    </div>
  </article>`;
}

/* ================= графики (canvas) ================= */
function drawChart(canvas, series, { color = "#2DD4BF", emaN = 20, grid = true } = {}) {
  const dpr = Math.min(devicePixelRatio, 2);
  const W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const g = canvas.getContext("2d"); g.scale(dpr, dpr);
  const pad = { l: 8, r: 62, t: 10, b: 18 };
  const min = Math.min(...series), max = Math.max(...series), sp = max - min || 1;
  const X = i => pad.l + (W - pad.l - pad.r) * i / (series.length - 1);
  const Y = v => pad.t + (H - pad.t - pad.b) * (1 - (v - min) / sp);

  if (grid) {
    g.strokeStyle = "rgba(255,255,255,.06)"; g.fillStyle = "rgba(200,210,230,.45)";
    g.font = "10px JetBrains Mono"; g.textAlign = "left";
    for (let i = 0; i <= 4; i++) {
      const v = min + sp * i / 4, y = Y(v);
      g.beginPath(); g.moveTo(pad.l, y); g.lineTo(W - pad.r, y); g.stroke();
      g.fillText(Math.round(v).toLocaleString("ru-RU"), W - pad.r + 6, y + 3);
    }
  }
  const fill = g.createLinearGradient(0, pad.t, 0, H);
  fill.addColorStop(0, color + "33"); fill.addColorStop(1, color + "00");
  g.beginPath(); series.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)));
  g.lineTo(X(series.length - 1), H - pad.b); g.lineTo(X(0), H - pad.b); g.closePath();
  g.fillStyle = fill; g.fill();
  g.beginPath(); series.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)));
  g.strokeStyle = color; g.lineWidth = 1.8; g.stroke();
  if (emaN) {
    const e = ema(series, emaN);
    g.beginPath(); e.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)));
    g.strokeStyle = "#FF7A1A"; g.setLineDash([4, 4]); g.lineWidth = 1.2; g.stroke(); g.setLineDash([]);
  }
}
function spark(series, up) {
  const min = Math.min(...series), max = Math.max(...series), sp = max - min || 1;
  const pts = series.map((v, i) => `${(i / (series.length - 1) * 60).toFixed(1)},${(18 - (v - min) / sp * 16).toFixed(1)}`).join(" ");
  return `<svg class="spark" viewBox="0 0 60 20"><polyline points="${pts}" fill="none" stroke="${up ? "var(--teal)" : "var(--red)"}" stroke-width="1.6"/></svg>`;
}

/* ================= уведомления ================= */
function pushNotif(text, kind = "info") {
  notifs.unshift({ text, kind, t: Date.now() });
  notifs = notifs.slice(0, 30);
  LS.set("notifs", notifs);
  renderNotifs();
  const el = document.createElement("div");
  el.className = "toast toast--" + kind;
  el.textContent = text;
  $("#toasts").appendChild(el);
  setTimeout(() => el.classList.add("out"), 3800);
  setTimeout(() => el.remove(), 4300);
}
function renderNotifs() {
  $("#notifCount").hidden = notifs.length === 0;
  $("#notifCount").textContent = notifs.length;
  $("#notifList").innerHTML = notifs.length
    ? notifs.map(n => `<li class="n--${n.kind}"><span>${n.text}</span><time>${new Date(n.t).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</time></li>`).join("")
    : "<li class='empty'>Пока пусто</li>";
}

/* ================= модальные окна ================= */
function openModal(html) { $("#modalBox").innerHTML = html; $("#modalBg").hidden = false; requestAnimationFrame(() => $("#modalBg").classList.add("show")); }
function closeModal() { $("#modalBg").classList.remove("show"); setTimeout(() => { $("#modalBg").hidden = true; }, 250); }
$("#modalBg").addEventListener("click", e => { if (e.target.id === "modalBg" || e.target.closest("[data-close]")) closeModal(); });

/* ================= steam (демо) ================= */
function steamLogin(after) {
  openModal(`<h3>Вход через Steam</h3>
    <p class="dim">Демо-режим: настоящий OpenID-вход требует бэкенда. Будет создан тестовый профиль.</p>
    <button class="btn btn--steam" id="doLogin">Sign in through Steam (демо)</button>
    <button class="btn btn--ghost" data-close>Отмена</button>`);
  $("#doLogin").onclick = () => {
    user = { nick: "Operator_" + Math.floor(1000 + Math.random() * 9000), steamid: "7656119" + Math.floor(1e10 + Math.random() * 9e9), tradeUrl: "", balance: 50000 };
    LS.set("user", user);
    refreshSteamBtn();
    closeModal();
    pushNotif("Steam-аккаунт привязан: " + user.nick, "ok");
    if (after) after(); else route();
  };
}
function refreshSteamBtn() {
  $("#steamBtnText").textContent = user ? user.nick : "Войти через Steam";
}
$("#steamBtn").addEventListener("click", () => user ? (location.hash = "#/cabinet") : steamLogin());

/* ================= покупка (демо-сделка) ================= */
const DEAL_STEPS = ["Оплата зарезервирована", "Продавец отправил Trade Offer", "Подтверждение в Steam Guard", "Обмен завершён"];
function buyFlow(it) {
  if (!user) return steamLogin(() => buyFlow(it));
  openModal(`<h3>Покупка</h3>
    <div class="deal-item">${thumbSVG(it)}<div><b>${it.name}</b><span class="dim">${it.quality} · float ${it.float}</span></div><span class="price">${fmtRub(it.price)}</span></div>
    ${user.tradeUrl ? "" : `<p class="warn">Trade URL не указан — задайте его в кабинете, для демо продолжим без него.</p>`}
    <ol class="deal-steps" id="dealSteps">${DEAL_STEPS.map(s => `<li>${s}</li>`).join("")}</ol>
    <button class="btn" id="dealGo">Оплатить ${fmtRub(it.price)} (демо)</button>
    <button class="btn btn--ghost" data-close>Отмена</button>`);
  $("#dealGo").onclick = () => {
    $("#dealGo").disabled = true;
    const lis = [...$("#dealSteps").children];
    lis.forEach((li, i) => setTimeout(() => {
      li.classList.add("done");
      if (i === lis.length - 1) {
        deals.unshift({ type: "buy", id: it.id, name: it.name, price: it.price, t: Date.now() });
        LS.set("deals", deals);
        pushNotif(`Сделка завершена: ${it.name}`, "ok");
        setTimeout(closeModal, 700);
      }
    }, 800 * (i + 1)));
  };
}

/* ================= роутер ================= */
const routes = { "": home, catalog, item: itemPage, cabinet, assistant, sniper: sniperPage, favorites };
function route() {
  if (disposeViewer) { disposeViewer(); disposeViewer = null; }
  const [_, r = "", arg] = location.hash.split("/");
  (routes[r] || home)(arg);
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("act", a.dataset.route === (r || "home")));
  $("#nav").classList.remove("open");
  $("#burger").setAttribute("aria-expanded", "false");
  app.classList.remove("enter"); void app.offsetWidth; app.classList.add("enter");
  scrollTo(0, 0);
  $("#favCount").hidden = favs.size === 0; $("#favCount").textContent = favs.size;
}
addEventListener("hashchange", route);

/* ================= ГЛАВНАЯ ================= */
function movers() {
  return ITEMS.map(it => { const m = aiMetrics(it); return { it, m }; });
}
function home() {
  const mv = movers();
  const idx = mv.reduce((s, x) => s + x.m.w7, 0) / mv.length;
  const up = [...mv].sort((a, b) => b.m.w7 - a.m.w7).slice(0, 4);
  const dn = [...mv].sort((a, b) => a.m.w7 - b.m.w7).slice(0, 4);
  const popular = [...ITEMS].sort((a, b) => b.pop - a.pop).slice(0, 4);
  const fresh = [...ITEMS].sort((a, b) => a.days - b.days).slice(0, 4);

  const row = x => `<li><a href="#/item/${x.it.id}">
      <span class="mini">${thumbSVG(x.it)}</span><span class="mv-name">${x.it.name}</span>
      ${spark(priceHistory(x.it).slice(-30).map(p => p.p), x.m.w7 >= 0)}
      <b class="${x.m.w7 >= 0 ? "up" : "down"}">${pct(x.m.w7)}</b></a></li>`;

  app.innerHTML = `
  <section class="hero">
    <div class="hero__txt">
      <p class="kick">Аналитика · 3D-осмотр · P2P-сделки</p>
      <h1>Скины CS как <em>актив</em>, а не картинка</h1>
      <p class="dim">Живой индекс рынка, AI-оценка справедливой цены и 3D-модель каждого предмета — решайте на данных, а не на скриншотах.</p>
      <form class="bigsearch" id="bigSearch">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
        <input placeholder="Название, коллекция, редкость — например, AK-47 Redline" id="bigSearchInput" autocomplete="off">
        <button class="btn btn--sm">Найти</button>
      </form>
      <div class="hero__stats">
        <div><span class="dim">Индекс рынка (7д)</span><b class="mono ${idx >= 0 ? "up" : "down"}">${pct(idx)}</b></div>
        <div><span class="dim">Предметов в листинге</span><b class="mono">${ITEMS.length + listings.length}</b></div>
        <div><span class="dim">Сделок за сутки</span><b class="mono">1 284</b></div>
      </div>
    </div>
    <div class="hero__panel panel">
      <div class="panel__head">Рынок сейчас</div>
      <div class="mv2">
        <div><h4 class="up">Растут</h4><ul class="mvlist">${up.map(row).join("")}</ul></div>
        <div><h4 class="down">Падают</h4><ul class="mvlist">${dn.map(row).join("")}</ul></div>
      </div>
    </div>
  </section>

  <section class="sec"><div class="sec__head"><h2>Популярно сейчас</h2><a href="#/catalog" class="lnk">Весь каталог →</a></div>
    <div class="grid">${popular.map(card).join("")}</div></section>

  <section class="sec"><div class="sec__head"><h2>Новые поступления</h2></div>
    <div class="grid">${fresh.map(card).join("")}</div></section>

  <section class="sec">
    <div class="sec__head"><h2>Новости рынка</h2><span class="dim">AI-комментарий — как событие влияет на цены</span></div>
    <div class="news">
      ${[
        ["Анонсирован мейджор в Шанхае", "Исторически за 3 недели до мейджора сувенирные предметы прибавляют 8–15%. Следите за коллекцией Cobblestone."],
        ["Valve выпустила операцию с новыми кейсами", "Приток новых скинов краткосрочно давит на середину рынка; ножи и перчатки обычно не задевает."],
        ["Крупный трейд-хаб приостановил вывод", "Часть ликвидности перетекает на P2P-площадки — спред на популярных AK сузился."],
        ["Обновление античита", "Нейтрально для цен; вырос интерес к предметам стримеров из вайтлиста."],
      ].map(([t, ai]) => `<article class="news__item panel"><h4>${t}</h4><p class="ai-note"><b>AI:</b> ${ai}</p></article>`).join("")}
    </div>
  </section>`;

  $("#bigSearch").addEventListener("submit", e => {
    e.preventDefault();
    sessionStorage.setItem("q", $("#bigSearchInput").value);
    location.hash = "#/catalog";
  });
}

/* ================= КАТАЛОГ ================= */
const F = { q: "", cat: "all", pmin: "", pmax: "", rar: new Set(), qual: new Set(), coll: "all", st: false, sv: false, sort: "pop" };
function catalog() {
  F.q = sessionStorage.getItem("q") ?? F.q; sessionStorage.removeItem("q");
  app.innerHTML = `
  <section class="cat">
    <aside class="filters panel">
      <div class="panel__head">Фильтры</div>
      <label class="f-lbl">Цена, ₽
        <div class="f-range"><input id="fMin" type="number" placeholder="от" value="${F.pmin}"><input id="fMax" type="number" placeholder="до" value="${F.pmax}"></div>
      </label>
      <div class="f-lbl">Редкость
        ${Object.entries(RARITIES).map(([k, r]) => `<label class="f-check"><input type="checkbox" data-rar="${k}" ${F.rar.has(k) ? "checked" : ""}><i style="--rc:${r.color}"></i>${r.label}</label>`).join("")}
      </div>
      <div class="f-lbl">Качество
        ${QUALITIES.map(q => `<label class="f-check"><input type="checkbox" data-qual="${q}" ${F.qual.has(q) ? "checked" : ""}><i></i>${q}</label>`).join("")}
      </div>
      <label class="f-lbl">Коллекция
        <select id="fColl"><option value="all">Все коллекции</option>${COLLECTIONS.map(c => `<option ${F.coll === c ? "selected" : ""}>${c}</option>`).join("")}</select>
      </label>
      <label class="f-check"><input type="checkbox" id="fSt" ${F.st ? "checked" : ""}><i></i>Только StatTrak™</label>
      <label class="f-check"><input type="checkbox" id="fSv" ${F.sv ? "checked" : ""}><i></i>Только Souvenir</label>
      <button class="btn btn--ghost btn--sm" id="fReset">Сбросить всё</button>
    </aside>
    <div class="cat__main">
      <div class="cat__bar">
        <div class="search"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
          <input id="fQ" placeholder="Поиск по названию…" value="${F.q}"></div>
        <select id="fSort">
          <option value="pop" ${F.sort === "pop" ? "selected" : ""}>По популярности</option>
          <option value="new" ${F.sort === "new" ? "selected" : ""}>По новизне</option>
          <option value="asc" ${F.sort === "asc" ? "selected" : ""}>Цена: по возрастанию</option>
          <option value="desc" ${F.sort === "desc" ? "selected" : ""}>Цена: по убыванию</option>
        </select>
      </div>
      <div class="chips" id="fCats">
        <button data-cat="all" class="${F.cat === "all" ? "on" : ""}">Все</button>
        ${Object.entries(CATEGORIES).map(([k, v]) => `<button data-cat="${k}" class="${F.cat === k ? "on" : ""}">${v}</button>`).join("")}
      </div>
      <div class="grid" id="catGrid"></div>
    </div>
  </section>`;

  const apply = () => {
    let list = [...ITEMS, ...listings];
    if (F.cat !== "all") list = list.filter(i => i.category === F.cat);
    if (F.q) { const q = F.q.toLowerCase(); list = list.filter(i => (i.name + i.collection + RARITIES[i.rarity].label).toLowerCase().includes(q)); }
    if (F.pmin) list = list.filter(i => i.price >= +F.pmin);
    if (F.pmax) list = list.filter(i => i.price <= +F.pmax);
    if (F.rar.size) list = list.filter(i => F.rar.has(i.rarity));
    if (F.qual.size) list = list.filter(i => F.qual.has(i.quality));
    if (F.coll !== "all") list = list.filter(i => i.collection === F.coll);
    if (F.st) list = list.filter(i => i.stattrak);
    if (F.sv) list = list.filter(i => i.souvenir);
    list.sort({ pop: (a, b) => b.pop - a.pop, new: (a, b) => a.days - b.days, asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price }[F.sort]);
    $("#catGrid").innerHTML = list.length ? list.map(card).join("") : `<p class="empty-note">Ничего не найдено — ослабьте фильтры.</p>`;
  };
  apply();

  $("#fQ").addEventListener("input", e => { F.q = e.target.value; apply(); });
  $("#fMin").addEventListener("input", e => { F.pmin = e.target.value; apply(); });
  $("#fMax").addEventListener("input", e => { F.pmax = e.target.value; apply(); });
  $("#fColl").addEventListener("change", e => { F.coll = e.target.value; apply(); });
  $("#fSort").addEventListener("change", e => { F.sort = e.target.value; apply(); });
  $("#fSt").addEventListener("change", e => { F.st = e.target.checked; apply(); });
  $("#fSv").addEventListener("change", e => { F.sv = e.target.checked; apply(); });
  $("#fCats").addEventListener("click", e => {
    const b = e.target.closest("[data-cat]"); if (!b) return;
    F.cat = b.dataset.cat;
    $("#fCats").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    apply();
  });
  app.querySelectorAll("[data-rar]").forEach(c => c.addEventListener("change", () => { c.checked ? F.rar.add(c.dataset.rar) : F.rar.delete(c.dataset.rar); apply(); }));
  app.querySelectorAll("[data-qual]").forEach(c => c.addEventListener("change", () => { c.checked ? F.qual.add(c.dataset.qual) : F.qual.delete(c.dataset.qual); apply(); }));
  $("#fReset").addEventListener("click", () => { Object.assign(F, { q: "", cat: "all", pmin: "", pmax: "", rar: new Set(), qual: new Set(), coll: "all", st: false, sv: false, sort: "pop" }); catalog(); });
}

function favorites() {
  const list = [...ITEMS, ...listings].filter(i => favs.has(i.id));
  app.innerHTML = `<section class="sec"><div class="sec__head"><h2>Избранное</h2></div>
    ${list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<p class="empty-note">Пусто. Отмечайте предметы сердцем — они появятся здесь.</p>`}</section>`;
}

/* ================= СТРАНИЦА ПРЕДМЕТА ================= */
function itemPage(id) {
  const it = [...ITEMS, ...listings].find(x => x.id === id);
  if (!it) return home();
  const m = aiMetrics(it);
  const hist = priceHistory(it);
  const sim = ITEMS.filter(x => x.id !== it.id && (x.category === it.category || x.rarity === it.rarity)).slice(0, 4);
  const sales = hist.slice(-7).map((p, i) => ({ t: Date.now() - i * 864e5 * 0.8, p: Math.round(p.p * (0.98 + i * 0.005)) }));

  app.innerHTML = `
  <nav class="crumbs"><a href="#/catalog">Каталог</a> / <a href="#/catalog">${CATEGORIES[it.category]}</a> / <span>${it.name}</span></nav>
  <section class="item">
    <div class="item__left">
      <div class="viewer panel" id="viewer">
        <div class="viewer__hint">Вращайте мышью · колесо — зум</div>
      </div>
      <div class="panel chartbox">
        <div class="panel__head">История цены · 180 дней <span class="legend"><i style="background:var(--teal)"></i>цена <i style="background:var(--accent)"></i>EMA-20</span></div>
        <canvas id="priceChart" height="220"></canvas>
      </div>
    </div>
    <div class="item__right">
      <div class="item__title">
        <h1>${it.name}</h1>
        <button class="fav big ${favs.has(it.id) ? "on" : ""}" data-fav="${it.id}" aria-label="В избранное">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.6-9.2-9C1.2 7.7 3 4.5 6.4 4.5c2 0 3.4 1.1 4.1 2.2.3.5.8.5 1.1 0 .7-1.1 2-2.2 4-2.2 3.4 0 5.2 3.2 3.6 6.5C17 15.4 12 20 12 20Z"/></svg>
        </button>
      </div>
      <p class="item__meta">${rarityDot(it.rarity)} ${flags(it)}</p>
      <p class="dim">${it.desc}</p>
      <dl class="specs">
        <div><dt>Качество</dt><dd>${it.quality}</dd></div>
        <div><dt>Float</dt><dd class="mono">${it.float.toFixed(4)}</dd></div>
        <div><dt>Коллекция</dt><dd>${it.collection}</dd></div>
        <div><dt>Тип</dt><dd>${CATEGORIES[it.category]} · ${it.weapon}</dd></div>
      </dl>
      <div class="buybox panel">
        <div><span class="dim">Цена</span><div class="price price--xl">${fmtRub(it.price)}</div></div>
        <button class="btn btn--lg" id="buyBtn">Купить</button>
      </div>

      <div class="panel ai">
        <div class="panel__head">AI-анализ <span class="dim">на симулированных данных</span></div>
        <p>${m.diffAvg < 0
            ? `Сейчас предмет ниже своей средней за 90 дней на <b class="up">${Math.abs(m.diffAvg * 100).toFixed(1)}%</b> — исторически такие зоны чаще выкупались.`
            : `Предмет торгуется выше средней за 90 дней на <b class="down">${(m.diffAvg * 100).toFixed(1)}%</b> — часть роста уже в цене.`}
           За месяц котировка изменилась на <b class="${m.m30 >= 0 ? "up" : "down"}">${pct(m.m30)}</b>.</p>
        <div class="ai__probs">
          <div><span class="dim">Вероятность роста</span><div class="bar"><i style="width:${m.growProb}%;background:var(--teal)"></i></div><b class="mono up">${m.growProb}%</b></div>
          <div><span class="dim">Вероятность падения</span><div class="bar"><i style="width:${m.fallProb}%;background:var(--red)"></i></div><b class="mono down">${m.fallProb}%</b></div>
        </div>
        <p class="dim small">Покупка: ${m.growProb > 55 ? "текущие уровни выглядят разумно" : "лучше дождаться отката к средней"} · Продажа: ${m.diffAvg > 0.03 ? "хорошее окно сейчас" : "после возврата к справедливой цене"}</p>
      </div>

      <div class="panel aiprice">
        <div class="panel__head">AI Price</div>
        <div class="aiprice__grid mono">
          <div><span class="dim">Справедливая цена</span><b>${fmtRub(m.fair)}</b></div>
          <div><span class="dim">${m.underval >= 0 ? "Недооценён" : "Переоценён"}</span><b class="${m.underval >= 0 ? "up" : "down"}">${Math.abs(m.underval * 100).toFixed(1)}%</b></div>
          <div><span class="dim">Продажа за сутки</span><b>${m.sellProb24}%</b></div>
          <div><span class="dim">Рекомендуемая цена</span><b class="acc">${fmtRub(m.recPrice)}</b></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel__head">Последние продажи</div>
        <ul class="sales mono">${sales.map(s => `<li><time>${new Date(s.t).toLocaleDateString("ru-RU")}</time><span>${fmtRub(s.p)}</span></li>`).join("")}</ul>
      </div>
    </div>
  </section>
  <section class="sec"><div class="sec__head"><h2>Похожие предметы</h2></div><div class="grid">${sim.map(card).join("")}</div></section>`;

  disposeViewer = initViewer($("#viewer"), it);
  drawChart($("#priceChart"), hist.map(p => p.p));
  $("#buyBtn").addEventListener("click", () => buyFlow(it));
}

/* ================= КАБИНЕТ ================= */
function avatarSVG(nick) {
  const h = hashCode(nick) % 360;
  return `<svg viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="hsl(${h} 40% 22%)"/><circle cx="32" cy="26" r="11" fill="hsl(${h} 60% 60%)"/><path d="M12 58c2-12 10-17 20-17s18 5 20 17" fill="hsl(${h} 60% 60%)"/></svg>`;
}
function cabinet() {
  if (!user) {
    app.innerHTML = `<section class="authbox panel">
      <h2>Личный кабинет</h2>
      <p class="dim">Привяжите Steam-аккаунт, чтобы видеть инвентарь, портфель и историю сделок. В демо создаётся тестовый профиль.</p>
      <button class="btn btn--steam" id="cabLogin">Войти через Steam</button></section>`;
    $("#cabLogin").onclick = () => steamLogin();
    return;
  }
  const inv = ITEMS.filter((_, i) => hashCode(user.steamid + i) % 3 === 0).slice(0, 6);
  const invVal = inv.reduce((s, i) => s + i.price, 0);
  const monthAgo = inv.reduce((s, i) => { const h = priceHistory(i); return s + h[h.length - 31].p; }, 0);
  const yield_ = (invVal - monthAgo) / monthAgo;
  const pf = Array.from({ length: 30 }, (_, d) => inv.reduce((s, i) => s + priceHistory(i)[151 + d].p, 0));
  const best = [...inv].sort((a, b) => aiMetrics(b).m30 - aiMetrics(a).m30);

  app.innerHTML = `
  <section class="cab">
    <div class="cab__side">
      <div class="panel profile">
        <span class="avatar">${avatarSVG(user.nick)}</span>
        <div><b>${user.nick}</b><span class="dim mono small">SteamID ${user.steamid}</span></div>
        <div class="profile__bal"><span class="dim">Баланс</span><b class="mono">${fmtRub(user.balance)}</b></div>
        <button class="btn btn--ghost btn--sm" id="logout">Отвязать аккаунт</button>
      </div>
      <div class="panel">
        <div class="panel__head">Trade URL</div>
        <p class="dim small">Используется автоматически при каждой сделке. Изменить можно в любой момент.</p>
        <form id="tradeForm" class="tradeform">
          <input id="tradeUrl" placeholder="https://steamcommunity.com/tradeoffer/new/?partner=…" value="${user.tradeUrl || ""}">
          <button class="btn btn--sm">Сохранить</button>
        </form>
        <p class="small ${user.tradeUrl ? "up" : "warn"}" id="tradeState">${user.tradeUrl ? "✓ Ссылка привязана" : "Ссылка не указана"}</p>
      </div>
      <div class="panel">
        <div class="panel__head">История сделок</div>
        <ul class="deals mono">${deals.length ? deals.slice(0, 8).map(d =>
          `<li><span class="${d.type === "buy" ? "down" : "up"}">${d.type === "buy" ? "Покупка" : "Продажа"}</span><span class="dealname">${d.name}</span><b>${fmtRub(d.price)}</b></li>`).join("") : "<li class='empty'>Сделок пока нет</li>"}</ul>
      </div>
    </div>
    <div class="cab__main">
      <div class="panel">
        <div class="panel__head">Портфель</div>
        <div class="pf mono">
          <div><span class="dim">Сегодня</span><b>${fmtRub(invVal)}</b></div>
          <div><span class="dim">Месяц назад</span><b>${fmtRub(monthAgo)}</b></div>
          <div><span class="dim">Доходность 30д</span><b class="${yield_ >= 0 ? "up" : "down"}">${pct(yield_)}</b></div>
        </div>
        <canvas id="pfChart" height="160"></canvas>
        <div class="pf2">
          <div><h4 class="up">Прибыльные</h4>${best.slice(0, 2).map(i => `<a href="#/item/${i.id}">${i.name} <b class="up mono">${pct(aiMetrics(i).m30)}</b></a>`).join("")}</div>
          <div><h4 class="down">Убыточные</h4>${best.slice(-2).reverse().map(i => `<a href="#/item/${i.id}">${i.name} <b class="down mono">${pct(aiMetrics(i).m30)}</b></a>`).join("")}</div>
        </div>
      </div>
      <div class="panel">
        <div class="panel__head">Инвентарь <span class="dim">${inv.length} предметов · AI-рекомендации</span></div>
        <ul class="inv">${inv.map(i => {
          const mm = aiMetrics(i);
          const advice = mm.growProb >= 60 ? ["держать", "hold"] : mm.growProb <= 42 ? ["лучше продать сейчас", "sell"] : ["нейтрально", "neu"];
          const listed = listings.some(l => l.srcId === i.id);
          return `<li>
            <a class="mini" href="#/item/${i.id}">${thumbSVG(i)}</a>
            <div><a href="#/item/${i.id}"><b>${i.name}</b></a><span class="dim small">${i.quality} · ${fmtRub(i.price)}</span></div>
            <span class="advice advice--${advice[1]}">AI: вероятность роста ${mm.growProb}% — ${advice[0]}</span>
            ${listed ? `<span class="flag flag--sv">на продаже</span>` : `<button class="btn btn--sm btn--ghost" data-sell="${i.id}">Продать</button>`}
          </li>`;}).join("")}</ul>
      </div>
      ${listings.length ? `<div class="panel"><div class="panel__head">Мои объявления</div>
        <ul class="inv">${listings.map(l => `<li><span class="mini">${thumbSVG(l)}</span><div><b>${l.name}</b><span class="dim small">выставлен за ${fmtRub(l.price)}</span></div><button class="btn btn--sm btn--ghost" data-unlist="${l.id}">Снять</button></li>`).join("")}</ul></div>` : ""}
    </div>
  </section>`;

  drawChart($("#pfChart"), pf, { emaN: 0 });
  $("#logout").onclick = () => { user = null; LS.set("user", null); refreshSteamBtn(); route(); };
  $("#tradeForm").addEventListener("submit", e => {
    e.preventDefault();
    const v = $("#tradeUrl").value.trim();
    if (v && !/^https:\/\/steamcommunity\.com\/tradeoffer\/new\/\?partner=/.test(v)) {
      $("#tradeState").textContent = "Похоже, это не Trade URL — проверьте ссылку"; $("#tradeState").className = "small warn"; return;
    }
    user.tradeUrl = v; LS.set("user", user);
    $("#tradeState").textContent = v ? "✓ Ссылка привязана" : "Ссылка не указана";
    $("#tradeState").className = "small " + (v ? "up" : "warn");
    if (v) pushNotif("Trade URL обновлён", "ok");
  });
  app.querySelectorAll("[data-sell]").forEach(b => b.addEventListener("click", () => sellFlow(b.dataset.sell)));
  app.querySelectorAll("[data-unlist]").forEach(b => b.addEventListener("click", () => {
    listings = listings.filter(l => l.id !== b.dataset.unlist); LS.set("listings", listings); cabinet();
  }));
}

function sellFlow(srcId) {
  const it = ITEMS.find(x => x.id === srcId);
  const m = aiMetrics(it);
  openModal(`<h3>Выставить на продажу</h3>
    <div class="deal-item">${thumbSVG(it)}<div><b>${it.name}</b><span class="dim">${it.quality}</span></div></div>
    <p class="dim small">AI Price: справедливая цена ${fmtRub(m.fair)}, рекомендуемая — <b class="acc">${fmtRub(m.recPrice)}</b> (вероятность продажи за сутки ${m.sellProb24}%).</p>
    <label class="f-lbl">Ваша цена, ₽<input type="number" id="sellPrice" value="${m.recPrice}"></label>
    <button class="btn" id="sellGo">Разместить объявление</button>
    <button class="btn btn--ghost" data-close>Отмена</button>`);
  $("#sellGo").onclick = () => {
    const price = Math.max(1, +$("#sellPrice").value || m.recPrice);
    listings.push({ ...it, id: it.id + "-my-" + Date.now(), srcId: it.id, price, pop: 50, days: 0, desc: it.desc + " (лот пользователя " + user.nick + ")" });
    LS.set("listings", listings);
    deals.unshift({ type: "sell", id: it.id, name: it.name, price, t: Date.now() });
    LS.set("deals", deals);
    pushNotif("Объявление размещено: " + it.name, "ok");
    closeModal(); cabinet();
  };
}

/* ================= AI-АССИСТЕНТ ================= */
function assistant() {
  app.innerHTML = `
  <section class="chatwrap">
    <div class="sec__head"><h2>AI-ассистент</h2><span class="dim">отвечает по симулированным данным площадки</span></div>
    <div class="chat panel" id="chat">
      <div class="msg msg--ai">Привет! Могу подобрать предметы под бюджет, объяснить движение цены или оценить перспективы. Спросите, например: «Есть 50 000 рублей. Что купить?»</div>
    </div>
    <form class="chatform" id="chatForm">
      <input id="chatInput" placeholder="Ваш вопрос…" autocomplete="off">
      <button class="btn">Отправить</button>
    </form>
    <div class="chips chips--sug" id="sug">
      <button>Есть 50 000 рублей. Что купить?</button>
      <button>Почему ножи дорожают?</button>
      <button>Что продать из инвентаря?</button>
      <button>Во что вложить на год?</button>
    </div>
  </section>`;

  const say = (html, who = "ai") => {
    const d = document.createElement("div");
    d.className = "msg msg--" + who; d.innerHTML = html;
    $("#chat").appendChild(d); $("#chat").scrollTop = 1e6;
  };
  const pick = (max, n = 3) => movers().filter(x => x.it.price <= max).sort((a, b) => b.m.growProb - a.m.growProb).slice(0, n);
  const answer = q => {
    const lq = q.toLowerCase();
    const money = (lq.match(/(\d[\d\s]{2,})/) || [])[1]?.replace(/\s/g, "");
    if (money) {
      const list = pick(+money);
      if (!list.length) return "В этот бюджет на площадке сейчас ничего не помещается — попробуйте сумму от 3 000 ₽.";
      return `Под бюджет ${fmtRub(+money)} я бы смотрел на:<ul>` + list.map(x =>
        `<li><a href="#/item/${x.it.id}">${x.it.name}</a> — ${fmtRub(x.it.price)}, вероятность роста <b class="up">${x.m.growProb}%</b>${x.m.underval > 0 ? `, недооценён на ${(x.m.underval * 100).toFixed(1)}%` : ""}</li>`).join("") +
        `</ul>Риск: ликвидность у ${list[0].it.name.split("|")[0].trim()} выше среднего, у ножей спред шире. Это демо-оценка, не инвестиционная рекомендация.`;
    }
    if (lq.includes("нож")) return "Ножи растут из-за фиксированного предложения: новые почти не поступают, а аудитория игры расширяется. За последние 30 дней сегмент прибавил в среднем " + pct(movers().filter(x => x.it.category === "knife").reduce((s, x) => s + x.m.m30, 0) / 4) + ". Сильнее всего — предметы с чистыми паттернами (Fade, Doppler Phase 2).";
    if (lq.includes("наклей")) return "Перспективнее всего наклейки закрытых турниров: их предложение больше не пополняется. На этой демо-площадке наклейки не листингуются, но логика та же, что и у сувенирных предметов — смотрите Souvenir-фильтр в каталоге.";
    if (lq.includes("продать")) return user ? "Загляните в кабинет — в инвентаре AI помечает позиции «лучше продать сейчас», когда вероятность роста опускается ниже 42%." : "Сначала привяжите Steam в кабинете — тогда я проанализирую ваш инвентарь и скажу, что продавать.";
    if (lq.includes("влож")) { const l = pick(1e9, 3); return "На горизонте года устойчивее всего выглядят предметы с ограниченным предложением:<ul>" + l.map(x => `<li><a href="#/item/${x.it.id}">${x.it.name}</a> — рост ${pct(x.m.m30)} за месяц</li>`).join("") + "</ul>Диверсифицируйте: не более 30% в один предмет."; }
    return "Могу подобрать предметы под бюджет («есть 20 000, что купить?»), объяснить динамику («почему этот нож дорожает?») или помочь с инвентарём. Сформулируйте вопрос с суммой или названием предмета.";
  };
  const submit = q => { say(q, "me"); setTimeout(() => say(answer(q)), 450); };
  $("#chatForm").addEventListener("submit", e => { e.preventDefault(); const v = $("#chatInput").value.trim(); if (v) { submit(v); $("#chatInput").value = ""; } });
  $("#sug").addEventListener("click", e => { if (e.target.tagName === "BUTTON") submit(e.target.textContent); });
}

/* ================= СНАЙПЕР ================= */
function sniperPage() {
  app.innerHTML = `
  <section class="snp">
    <div class="sec__head"><h2>Снайпер лотов</h2><span class="dim">следит за появлением лотов по вашим параметрам (демо-симуляция потока)</span></div>
    <div class="snp__grid">
      <form class="panel snp__form" id="snpForm">
        <div class="panel__head">Параметры</div>
        <label class="f-lbl">Бюджет до, ₽<input type="number" id="snBudget" value="${sniper?.budget ?? 20000}"></label>
        <label class="f-lbl">Тип оружия<select id="snCat"><option value="all">Любой</option>${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${sniper?.cat === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        <label class="f-lbl">Float до<input type="number" step="0.01" min="0" max="1" id="snFloat" value="${sniper?.float ?? 0.3}"></label>
        <label class="f-lbl">Скидка к рынку от, %<input type="number" id="snDisc" value="${sniper?.disc ?? 7}"></label>
        <label class="f-check"><input type="checkbox" id="snAuto" ${sniper?.auto ? "checked" : ""}><i></i>Автовыкуп (демо)</label>
        <button class="btn">${sniper ? "Обновить правило" : "Запустить снайпер"}</button>
        ${sniper ? '<button type="button" class="btn btn--ghost btn--sm" id="snStop">Остановить</button>' : ""}
      </form>
      <div class="panel snp__feed">
        <div class="panel__head">Живая лента лотов <span class="pulse"></span></div>
        <ul id="snFeed"><li class="empty">Лента запустится после включения снайпера…</li></ul>
      </div>
    </div>
  </section>`;

  $("#snpForm").addEventListener("submit", e => {
    e.preventDefault();
    sniper = { budget: +$("#snBudget").value || 20000, cat: $("#snCat").value, float: +$("#snFloat").value || 1, disc: +$("#snDisc").value || 0, auto: $("#snAuto").checked };
    LS.set("sniper", sniper);
    pushNotif("Снайпер запущен: до " + fmtRub(sniper.budget), "ok");
    sniperPage();
  });
  $("#snStop")?.addEventListener("click", () => { sniper = null; LS.set("sniper", null); sniperPage(); });
  if (sniper) startSniperFeed();
}
function startSniperFeed() {
  clearInterval(sniperTimer);
  const feed = $("#snFeed");
  if (feed) feed.innerHTML = "";
  const tick = () => {
    const f = $("#snFeed"); if (!f || !sniper) return;
    const it = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    const disc = Math.random() * 0.18;
    const lot = { name: it.name, cat: it.category, float: Math.random() * 0.6, price: Math.round(it.price * (1 - disc)), disc, id: it.id };
    const hit = lot.price <= sniper.budget && (sniper.cat === "all" || lot.cat === sniper.cat) && lot.float <= sniper.float && disc * 100 >= sniper.disc;
    const li = document.createElement("li");
    li.className = hit ? "hit" : "";
    li.innerHTML = `<span class="mono small">${new Date().toLocaleTimeString("ru-RU")}</span>
      <a href="#/item/${lot.id}">${lot.name}</a>
      <span class="mono small">float ${lot.float.toFixed(3)}</span>
      <b class="mono">${fmtRub(lot.price)}</b>
      <span class="${disc > 0.05 ? "up" : "dim"} mono small">−${(disc * 100).toFixed(1)}%</span>
      ${hit ? `<span class="flag flag--st">${sniper.auto ? "автовыкуп" : "совпадение"}</span>` : ""}`;
    f.prepend(li);
    while (f.children.length > 9) f.lastChild.remove();
    if (hit) pushNotif(sniper.auto ? `Снайпер выкупил: ${lot.name} за ${fmtRub(lot.price)} (демо)` : `Снайпер нашёл лот: ${lot.name}, −${(lot.disc * 100).toFixed(1)}%`, "snipe");
  };
  tick();
  sniperTimer = setInterval(tick, 3400);
}

/* ================= глобальные обработчики ================= */
document.addEventListener("click", e => {
  const f = e.target.closest("[data-fav]");
  if (f) {
    const id = f.dataset.fav;
    favs.has(id) ? favs.delete(id) : favs.add(id);
    LS.set("favs", [...favs]);
    f.classList.toggle("on", favs.has(id));
    $("#favCount").hidden = favs.size === 0; $("#favCount").textContent = favs.size;
  }
});
$("#favBtn").addEventListener("click", () => location.hash = "#/favorites");
$("#notifBtn").addEventListener("click", e => { e.stopPropagation(); $("#notifPop").hidden = !$("#notifPop").hidden; });
document.addEventListener("click", e => { if (!e.target.closest("#notifPop") && !e.target.closest("#notifBtn")) $("#notifPop").hidden = true; });
$("#notifClear").addEventListener("click", () => { notifs = []; LS.set("notifs", []); renderNotifs(); });
$("#burger").addEventListener("click", () => {
  const open = $("#nav").classList.toggle("open");
  $("#burger").setAttribute("aria-expanded", open);
});

/* ================= старт ================= */
refreshSteamBtn();
renderNotifs();
route();
})();
