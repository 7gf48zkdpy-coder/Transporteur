// Transporteur VTC — accueils « prestige » : client, chauffeur, administrateur (et leur écran de connexion).
// Module d'habillage : il réorganise les écrans dessinés par client.js, driver.js et admin.js, sans toucher à leur logique.
//  • Client : la voiture de nuit, puis une réservation épurée ; la carte passe juste au-dessus des prix.
//  • Chauffeur : sa voiture ; les phares s'allument quand il est en ligne.
//  • Administrateur : trois voitures alignées, le chiffre d'affaires du jour et la courbe des 7 derniers jours.
import { sb, lang, icon, esc, currentProfile } from "./core.js";
import { loadCar, retouchedHtml, studioHtml } from "./car-models.js";
import { fog, hello, heroHtml } from "./menu-luxe.js";

const EN = lang === "en", q = (x) => document.querySelector(x);
const css = document.createElement("style");
css.textContent = `
body.lx-open header.top { background: transparent !important; transition: background .3s; } body.lx-open.lx-down header.top { background: linear-gradient(var(--bg) 70%, transparent) !important; }
.pushbar { top: auto !important; bottom: calc(82px + env(safe-area-inset-bottom)); background: rgba(24, 24, 28, .97) !important; border-color: rgba(255, 255, 255, .14) !important; } .pushbar .on { background: #f5f5f7 !important; color: #0a0a0b !important; }
body.lx-open header.top img { box-shadow: none !important; }
.lx-open-hero { position: relative; height: clamp(330px, 48svh, 430px); margin: calc(-86px - env(safe-area-inset-top)) calc(50% - 50vw) 0; padding: calc(86px + env(safe-area-inset-top)) 0 0; overflow: hidden; background: #040405 url(nuages.webp) center top / cover no-repeat; display: flex; flex-direction: column; }
.lx-open-hero::after { content: ""; position: absolute; inset: auto 0 0; height: 46%; background: linear-gradient(transparent, var(--bg) 92%); pointer-events: none; }
.lx-open-hero canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.lx-open-hero .car { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
.lx-open-hero .ph { position: relative; width: min(100%, 460px); aspect-ratio: 1040 / 492; }
.lx-open-hero .ph::before { content: ""; position: absolute; left: 6%; right: 6%; bottom: -5%; height: 30%; border-radius: 50%; background: radial-gradient(closest-side, #000 40%, transparent); }
.lx-open-hero .ph img { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 0; box-shadow: none !important; }
.lx-open-hero .base { animation: lxoin 1.4s ease-out both; } .lx-open-hero .led { mix-blend-mode: screen; animation: lxoled 2s .7s both; }
@keyframes lxoin { from { opacity: 0; transform: scale(1.03); } } @keyframes lxoled { 0% { opacity: 0; } 12% { opacity: .9; } 20%, 34% { opacity: .12; } 100% { opacity: 1; } }
.lx-open-txt { position: relative; z-index: 1; width: 100%; max-width: 560px; margin: 0 auto; padding: 0 20px 18px; }
.lx-open-txt h1 { margin: 0; font-size: 32px; font-weight: 600; line-height: 1.1; letter-spacing: -.03em; overflow-wrap: anywhere; } .lx-open-txt p { margin: 6px 0 0; color: #b9b9c2; font-size: 16px; }
.lx-book.card { margin-top: 0; padding: 0; background: none !important; border: 0; box-shadow: none; }
.lx-book > h2 { display: none; }
.lx-trip { position: relative; border: 1px solid var(--line2); border-radius: 20px; background: linear-gradient(180deg, var(--card2), var(--card)); }
.lx-trip .leg { position: relative; padding: 13px 16px 11px 46px; } .lx-trip .leg + .leg { border-top: 1px solid var(--line); }
.lx-trip .leg::before { content: ""; position: absolute; left: 19px; top: 34px; width: 9px; height: 9px; border-radius: 50%; border: 2px solid #f5f5f7; } .lx-trip .leg.to::before { border-radius: 2px; background: #f5f5f7; }
.lx-trip .leg:not(.to)::after { content: ""; position: absolute; left: 25px; top: 54px; bottom: -29px; width: 1px; background: linear-gradient(#77777f, #44444b); z-index: 1; }
.lx-trip label { margin: 0; color: var(--muted); font-size: 13px; } .lx-trip input { width: 100%; min-height: 34px; margin: 0; padding: 2px 0; border: 0 !important; border-radius: 0; background: none !important; box-shadow: none !important; outline: none; font-size: 18px; font-weight: 500; text-overflow: ellipsis; }
.lx-trip .leg:focus-within { background: rgba(255, 255, 255, .04); } .lx-trip .leg:first-child:focus-within { border-radius: 20px 20px 0 0; } .lx-trip .leg.to:focus-within { border-radius: 0 0 20px 20px; }
.lx-trip .leg.from { padding-right: 62px; } .lx-trip #locBtn { position: absolute; right: 9px; top: 17px; width: 44px; height: 44px; margin: 0 !important; padding: 0; justify-content: center; border-radius: 50%; background: rgba(255, 255, 255, .07); color: var(--text); font-size: 0; gap: 0 !important; } .lx-trip #locBtn svg.i { width: 20px; height: 20px; }
.lx-trip .chips { padding: 6px 0 4px; margin-right: -46px; } .lx-trip .to .chips { margin-right: -6px; } .lx-trip .leg:not(:has(input:placeholder-shown)) .chips { display: none; } .lx-trip .chips button { padding: 7px 12px; background: rgba(255, 255, 255, .06); border-color: transparent; }
.lx-book > .row > div { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; } .lx-book > .row label { margin: 0; font-size: 16px; color: var(--text); } .lx-book > .row select { width: 92px; margin: 0; } .lx-book > label { margin-top: 18px; }
.lx-book .btn { min-height: 56px; margin-top: 18px; border-radius: 18px; font-size: 17px; }
.lx-promise { margin: 14px 0 0; color: var(--muted); font-size: 14px; text-align: center; }
.lx-near { margin: 30px 0 10px; font-size: 20px; font-weight: 600; } #bkMap.lx-map { height: 230px !important; margin: 0; border-radius: 20px; }
.lx-open-hero.studio-car .ph .studio, .lx-open-hero .ph .studio { position: absolute; inset: 0; width: 100%; height: 100%; aspect-ratio: auto; } .lx-open-hero .ph .studio img + img { transition: opacity .5s; } .lx-open-hero .ph.own { aspect-ratio: auto; height: 100%; width: 100%; max-width: none; } .lx-open-hero .ph.own::before { display: none; } .lx-open-hero .ph.own img { object-fit: cover; filter: brightness(.62) saturate(.7); -webkit-mask-image: linear-gradient(#000 40%, transparent); mask-image: linear-gradient(#000 40%, transparent); }
/* chauffeur : phares éteints hors ligne, allumage au passage en ligne */
.lx-drv .ph img:first-child { filter: brightness(.62); transition: filter .9s; } .lx-drv.lit .ph img:first-child { filter: none; } .lx-drv .ph .studio img + img { opacity: 0; animation: none; } .lx-drv.lit .ph .studio img + img { opacity: 1; } .lx-drv.ignite .ph .studio img + img { animation: lxoled 1.5s both; }
.lx-drive .avail { margin: 0; padding: 16px 18px; border-radius: 20px; border-color: var(--line2) !important; transition: background .4s, color .4s; } .lx-drive .avail strong { font-size: 19px; } .lx-drive .avail.on { background: #f5f5f7 !important; color: #0a0a0b; } .lx-drive .avail.on strong { color: #0a0a0b; } .lx-drive .avail.on small { color: #55555d; } .lx-drive .avail.on input.tg:checked { background: #0a0a0b !important; } .lx-drive .avail.on input.tg:checked::after { background: #fff !important; }
.lx-drive .stats.card { margin: 18px 0 8px; padding: 8px 2px; background: none !important; border: 0; box-shadow: none; } .lx-drive .stats strong { font-size: 28px; font-weight: 500; letter-spacing: -.03em; } .lx-drive .stats span { font-size: 13px; } .lx-drive .stats > div { padding: 2px 12px; } .lx-drive .stats > div:first-child { padding-left: 0; }
.lx-drive #homeMap { border-radius: 20px; margin-bottom: 0; } .lx-drive .section-title { font-size: 20px; margin-top: 26px; }
/* administrateur */
.lx-open-hero.lx-adm { height: auto; min-height: 0; padding-bottom: 6px; } .lx-adm .car { flex: 0 0 auto; padding: 8px 0 0; } .lx-adm .lx-open-txt { padding: 0 20px; }
/* trois voitures de trois quarts, tournées du même côté : Range Rover devant, puis BMW, puis Classe S (photo retournée) */
.lx-open-hero .ph.fleet { width: min(100%, 480px); aspect-ratio: 100 / 47; } .lx-open-hero .ph.fleet::before { left: -8%; right: -8%; bottom: -4%; height: 54%; background: radial-gradient(closest-side, #000 48%, transparent); } .lx-open-hero .fleet > span { position: absolute; }
.fleet .f1 { left: 54.5%; top: 14%; width: 44%; aspect-ratio: 1040 / 492; transform: scaleX(-1); } .fleet .f2 { left: 29%; top: 17%; width: 48%; aspect-ratio: 1040 / 492; } .fleet .f3 { left: 1.5%; top: 14%; width: 51%; aspect-ratio: 1000 / 634; }
.fleet .f1 .base, .fleet .f2 .base { filter: brightness(.8); } .lx-open-hero .fleet .f1 .led { animation-delay: .5s; } .lx-open-hero .fleet .f2 .led { animation-delay: 1s; } .lx-open-hero .fleet .f3 .led { animation-delay: 1.6s; } .lx-adm .hd { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; } .lx-adm .hd h1 { font-size: 24px; font-weight: 500; } .lx-adm .hd p { font-size: 14px; } .lx-adm .hd p::first-letter { text-transform: uppercase; }
.lx-adm .ca { display: block; margin: 20px 0 0; padding: 0; background: none; border: 0; color: var(--text); font: inherit; text-align: left; cursor: pointer; } .lx-adm .ca b { display: block; font-size: clamp(56px, 17vw, 76px); font-weight: 200; line-height: 1; letter-spacing: -.055em; } .lx-adm .ca small { display: block; margin-top: 8px; color: #b9b9c2; font-size: 15px; }
.lx-adm .live { background: rgba(255, 255, 255, .07); border-color: transparent; font-weight: 500; }
.lx-curve { display: block; width: 100%; height: 104px; margin-top: 18px; overflow: visible; } .lx-days { display: grid; grid-template-columns: repeat(7, 1fr); margin: 4px calc(-100% / 14) 0; color: #8d8d95; font-size: 12px; text-align: center; } .lx-days :last-child { color: #fff; } .lx-week { display: flex; justify-content: space-between; margin: 14px 0 0; color: #b9b9c2; font-size: 14px; } .lx-week strong { color: #fff; font-weight: 600; }
.lx-curve .ln { animation: lxdraw 1.8s .2s cubic-bezier(.4, 0, .2, 1) both; } @keyframes lxdraw { from { clip-path: inset(-20px 100% -20px -20px); } to { clip-path: inset(-20px -20px -20px -20px); } } .lx-curve .end, .lx-curve .fill { animation: lxoin .8s 1.6s both; transform-box: fill-box; transform-origin: center; }
.lx-board .kpis { grid-template-columns: repeat(3, 1fr); gap: 0; margin: 16px 0 6px; padding: 16px 0; border: solid var(--line); border-width: 1px 0; } .lx-board .kpi { padding: 0 12px; background: none !important; border: 0; border-left: 1px solid var(--line); border-radius: 0; } .lx-board .kpi:nth-child(2) { padding-left: 0; border-left: 0; } .lx-board .kpi::after, .lx-board .kpi .ic, .lx-board .kpi:first-child { display: none; } .lx-board .kpi strong { font-size: 25px; font-weight: 500; } .lx-board .kpi > span { display: block; margin-top: 4px; font-size: 13px; line-height: 1.3; }
.lx-board .section-title { font-size: 20px; margin-top: 28px; } .lx-board .mapcard { border-radius: 20px; } .lx-board .mapcard .pill { background: rgba(20, 20, 23, .9); border-color: rgba(255, 255, 255, .12); } .lx-board .empty-hero .art { width: 60px; height: 60px; background: rgba(255, 255, 255, .05); border-color: transparent; box-shadow: none; color: var(--text); }
.still * { animation: none !important; }
.lx-login.hero { padding: 0; text-align: left; } .lx-login .lx-open-hero { height: clamp(320px, 46svh, 430px); }
.lx-login ~ .card { margin-top: 4px; background: none !important; border: 0; box-shadow: none; padding: 0 4px; }
@media (max-height: 700px) { .lx-open-hero { height: 300px; } .lx-open-txt h1 { font-size: 28px; } }
@media (prefers-reduced-motion: reduce) { .lx-open-hero * { animation: none !important; } }`;
document.head.appendChild(css);

/** Ouverture : voile de lumière, voiture (facultative), puis le texte. */
function opening(title, sub, car = "classe-e") {
  const h = document.createElement("section"); h.className = "lx-open-hero";
  h.innerHTML = `<canvas aria-hidden="true"></canvas><div class="car"><div class="ph"></div></div><div class="lx-open-txt"><h1></h1><p></p></div>`;
  h.querySelector("h1").textContent = title; h.querySelector("p").textContent = sub;
  if (car === "fleet") Promise.all(["classe-s", "i5", "range"].map(loadCar)).then((all) => {
    const ph = h.querySelector(".ph"); ph.classList.add("fleet");
    ph.innerHTML = all.map((c, i) => `<span class="f${i + 1}"><img class="base" src="${c.photo}" alt=""><img class="led" src="${c.on}" alt=""></span>`).join("");
  }).catch(() => {});
  else if (car) loadCar(car).then((c) => { h.querySelector(".ph").innerHTML = `<img class="base" src="${c.photo}" alt=""><img class="led" src="${c.on}" alt="">`; }).catch(() => {});
  h.light = { c: [.82, .88, 1], e: .35 };
  requestAnimationFrame(() => { if (h.isConnected) fog(h.querySelector("canvas"), h.light); });
  return h;
}
/** Les écrans chauffeur et admin se redessinent souvent : on garde la même ouverture, sans relancer ses animations. */
let kept = null;
function keep(make) {
  if (kept) return kept;
  const h = kept = make();
  setTimeout(() => h.classList.add("still"), 3500);
  const watch = () => { if (h.isConnected) requestAnimationFrame(watch); else if (kept === h) kept = null; };
  requestAnimationFrame(watch);
  return h;
}

let name = null;
function dressHome(map) {
  const card = map.nextElementSibling; if (!card?.querySelector("#pickup") || card.classList.contains("lx-book")) return;
  card.classList.add("lx-book"); map.classList.add("lx-map");
  const hero = opening(hello(name), EN ? "Where would you like to go?" : "Où souhaitez-vous aller ?"); map.before(hero);
  if (name === null) currentProfile().then((p) => { name = p?.display_name || ""; hero.querySelector("h1").textContent = hello(name); }).catch(() => {});
  // départ et arrivée réunis dans un seul bloc
  const chips = Object.fromEntries([...card.querySelectorAll("[data-chips]")].map((x) => [x.dataset.chips, x]));
  const trip = document.createElement("div"); trip.className = "lx-trip";
  for (const [id, cls] of [["pickup", "from"], ["dest", "to"]]) {
    const input = card.querySelector("#" + id), box = input.closest(".lx-book > div"), label = box.previousElementSibling, leg = document.createElement("div");
    leg.className = "leg " + cls; label.htmlFor = id; leg.append(label, box, chips[id === "pickup" ? "pickup" : "destination"] || ""); trip.append(leg);
  }
  const loc = card.querySelector("#locBtn"); loc.setAttribute("aria-label", loc.textContent.trim()); trip.firstChild.append(loc);
  card.prepend(trip);
  const promise = document.createElement("p"); promise.className = "lx-promise";
  promise.textContent = EN ? "Guaranteed price before you book. Driver in a suit." : "Prix garanti avant de réserver. Chauffeur en costume.";
  card.querySelector("#quoteBtn").after(promise);
  // la carte sous le formulaire : le trajet s'affiche là où arrivent les prix
  const near = document.createElement("h2"); near.className = "lx-near"; near.textContent = EN ? "Around you" : "Autour de vous";
  card.after(near, map); window.dispatchEvent(new Event("resize"));
}
// ------------------------------------------------------------------ chauffeur
let ownCar; // rendu de nuit de sa photo, photo du modèle, ou sa photo telle quelle
const findCar = async () => {
  const { data: { session } } = await sb.auth.getSession(); if (!session) return "";
  const { data } = await sb.from("vehicles").select("photo_url, make, model").eq("driver_user_id", session.user.id).order("created_at", { ascending: false }).limit(1);
  const v = data?.[0]; if (!v) return "";
  return await retouchedHtml(v.photo_url) || (v.photo_url ? `<img src="${esc(v.photo_url)}" alt="">` : await studioHtml(`${v.make} ${v.model}`)) || "";
};
function dressDriver(avail) {
  const card = avail.closest(".avail"); if (card.parentNode.classList.contains("lx-drive")) return;
  const box = document.createElement("div"); box.className = "lx-drive"; box.append(...q("#app").childNodes);
  const fresh = !kept, hero = keep(() => {
    const h = opening(hello(name), "", null); h.classList.add("lx-drv");
    (ownCar ||= findCar().catch(() => "")).then((x) => { const ph = h.querySelector(".ph"); ph.innerHTML = x; ph.classList.toggle("own", !!x && !ph.querySelector(".studio")); });
    if (name === null) currentProfile().then((p) => { name = p?.display_name || ""; h.querySelector("h1").textContent = hello(name); }).catch(() => {});
    return h;
  });
  const lit = (on, spark) => {
    if (on && spark && !hero.classList.contains("lit")) { hero.classList.remove("still"); hero.classList.add("ignite"); setTimeout(() => hero.classList.add("still"), 1700); }
    if (!on) hero.classList.remove("ignite");
    hero.classList.toggle("lit", on); hero.light.e = on ? .35 : .2; hero.light.c = on ? [.82, .88, 1] : [.58, .63, .74];
    hero.querySelector(".lx-open-txt p").textContent = on ? (EN ? "Your car is visible to clients." : "Votre voiture est visible des clients.") : (EN ? "Ready to hit the road?" : "Prêt à prendre la route ?");
  };
  lit(avail.checked, true); if (fresh) hero.classList.remove("still");
  // les demandes d'abord, la carte ensuite
  box.append(box.querySelector("#homeMap"));
  q("#app").replaceChildren(hero, box); window.dispatchEvent(new Event("resize"));
}

// ------------------------------------------------------------------ administrateur
/** Courbe lumineuse des 7 derniers jours, tirée des barres du tableau de bord. */
function curve(vals) {
  const W = 336, H = 96, max = Math.max(...vals, 1), P = vals.map((v, i) => [i * W / 6, H - 8 - v / max * (H - 22)]);
  const d = P.reduce((a, [x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = P[i - 1], m = (px + x) / 2; return `${a}C${m} ${py} ${m} ${y} ${x} ${y}`; }, ""), [ex, ey] = P[6];
  return `<svg class="lx-curve" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lxCv" x1="0" x2="1"><stop stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff"/></linearGradient><linearGradient id="lxCf" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#cfdcff" stop-opacity=".2"/><stop offset="1" stop-color="#cfdcff" stop-opacity="0"/></linearGradient><filter id="lxCb" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="5"/></filter></defs>
    <path class="fill" d="${d}V${H}H0z" fill="url(#lxCf)"/><path class="ln" d="${d}" fill="none" stroke="#cfdcff" stroke-width="5" opacity=".5" filter="url(#lxCb)"/><path class="ln" d="${d}" fill="none" stroke="url(#lxCv)" stroke-width="2" vector-effect="non-scaling-stroke"/>
    <path class="end" d="M${ex} ${ey}h.01" stroke="#fff" stroke-width="9" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function dressAdmin(head) {
  const app = q("#app"), box = document.createElement("div"); box.className = "lx-board"; box.append(...app.childNodes);
  const kpi = box.querySelector(".kpi"), bars = [...box.querySelectorAll(".bars7 > div")], chart = box.querySelector(".bars7").closest(".card");
  const vals = bars.map((b) => { const i = b.querySelector("i"); return i.classList.contains("zero") ? 0 : parseFloat(i.style.height); });
  const hero = keep(() => { const h = opening("", "", "fleet"); h.classList.add("lx-adm"); return h; }), txt = hero.querySelector(".lx-open-txt");
  const who = head.querySelector("h1").textContent.trim().split(/\s+/).slice(1).join(" ");
  const html = `<div class="hd"><div><h1>${esc(hello(who))}</h1><p>${esc(head.querySelector(".muted").textContent)}</p></div>${head.querySelector(".live").outerHTML}</div>
    <button type="button" class="ca"><b>${esc(kpi.querySelector("strong").textContent)}</b><small>${esc(kpi.querySelector(":scope > span").textContent)}</small></button>
    ${curve(vals)}<div class="lx-days">${bars.map((b) => `<span>${esc(b.querySelector("small").textContent)}</span>`).join("")}</div>
    <p class="lx-week"><span>${EN ? "Last 7 days" : "7 derniers jours"}</span><strong>${esc(chart.querySelector(".chart-head strong").textContent)} · ${esc(chart.querySelector(".chart-head .muted").textContent)}</strong></p>`;
  if (hero.html !== html) { hero.html = html; txt.innerHTML = html; }
  hero.querySelector(".ca").onclick = () => kpi.click();
  chart.previousElementSibling.remove(); chart.remove(); head.remove();
  // ce qui attend une décision passe avant la carte
  const map = box.querySelector(".mapcard"); box.querySelectorAll(".card.todo").forEach((c) => map.before(c.previousElementSibling, c));
  app.replaceChildren(hero, box); window.dispatchEvent(new Event("resize"));
}
/** Menu latéral de l'admin : même présentation que les deux autres. */
function dressDrawer() {
  const d = q(".drawer:not(.luxe)"); if (!d) return;
  const bg = d.previousElementSibling, sub = d.querySelector(":scope > .muted")?.textContent || "";
  d.classList.add("luxe"); d.querySelectorAll(":scope > .logo, :scope > h2, :scope > .muted").forEach((x) => x.remove());
  d.insertAdjacentHTML("afterbegin", `<button class="dclose" aria-label="${EN ? "Close" : "Fermer"}">${icon("x")}</button>${heroHtml("Transporteur", sub)}`);
  d.querySelector(".dclose").onclick = () => bg.click();
}

// ------------------------------------------------------------------ connexion, puis aiguillage
const DRIVER = /chauffeur/.test(location.pathname), ADMIN = /admin/.test(location.pathname);
function dressLogin(hero) {
  hero.classList.add("lx-login");
  hero.replaceChildren(opening(ADMIN ? "Administration" : DRIVER ? (EN ? "Driver space" : "Espace chauffeur") : EN ? "Your private driver" : "Votre chauffeur privé",
    ADMIN ? (EN ? "Drivers, rides and revenue" : "Chauffeurs, courses et revenus") : DRIVER ? (EN ? "Your rides, your earnings" : "Vos courses, vos revenus") : EN ? "In Paris and Île-de-France" : "À Paris et en Île-de-France", ADMIN ? "fleet" : undefined));
}
function dress() {
  const map = q("#app > #bkMap:not(.lx-map)"), login = q("#app > .hero:not(.lx-login)"), avail = q("#app > .avail #avail"), adm = q("#app > .adm-hello");
  if (login) dressLogin(login);
  if (map) dressHome(map); else if (avail) dressDriver(avail); else if (adm) dressAdmin(adm);
  document.body.classList.toggle("lx-open", !!q("#app .lx-open-hero"));
}
new MutationObserver(dress).observe(q("#app"), { childList: true });
if (ADMIN) new MutationObserver(dressDrawer).observe(document.body, { childList: true });
addEventListener("scroll", () => document.body.classList.toggle("lx-down", scrollY > 150), { passive: true });
dress();
