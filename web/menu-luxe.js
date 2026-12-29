// Transporteur VTC — menu « prestige » : chauffeur en costume, navigation épurée, services à la demande.
// Client : bouton menu dans l'en-tête et ligne « Services » dans la réservation. Les services choisis partent dans la
// note de la course (champ #notes, masqué par ride-extras.js) : le chauffeur les lit sur la demande et pendant la course.
// Chauffeur : le menu latéral existant reçoit la même présentation, plus la page « Tenue et service ».
import { sb, lang, t, esc, icon, toast, euro, toggleLang, currentProfile } from "./core.js";

const EN = lang === "en";
const S = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

// « note » et les valeurs envoyées restent en français : c'est le texte lu par le chauffeur.
// opts : choix proposés [valeur envoyée, libellé anglais, prix en €] ; ask : précision à écrire ; once : vaut pour une seule course.
// PRIX : ils se changent ici, en euros (price, ou 3e valeur de opts). Sans prix, l'option est offerte.
// Le supplément est réglé au chauffeur en plus de la course : il n'entre pas dans le prix calculé par la base.
const SERVICES = [
  { id: "clim", note: "Climatisation", name: EN ? "Climate control" : "Climatisation",
    desc: EN ? "The car is at your temperature before you get in." : "Voiture à votre température avant votre montée.",
    climate: true,
    ic: S('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>') },
  { id: "son", note: "Ambiance sonore", name: EN ? "Sound on board" : "Ambiance sonore",
    desc: EN ? "Your mood, from the first minute." : "Votre atmosphère, dès la première minute.",
    opts: [["Silence", "Silence"], ["Jazz", "Jazz"], ["Classique", "Classical"], ["Lounge", "Lounge"]],
    ic: S('<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>') },
  { id: "dispo", note: "Mise à disposition", once: true, name: EN ? "Driver at your disposal" : "Mise à disposition",
    desc: EN ? "Your driver stays with you between meetings." : "Le chauffeur reste avec vous entre vos rendez-vous.",
    opts: [["2 h", "2 h", 90], ["4 h", "4 h", 170], ["8 h", "8 h", 320]],
    ic: S('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12.5h18M12 11v3"/>') },
  { id: "commande", note: "Récupérer une commande avant la prise en charge", once: true, price: 15, name: EN ? "Collect an order first" : "Récupération de commande",
    desc: EN ? "Your driver collects your prepaid order, then picks you up." : "Le chauffeur récupère votre commande déjà payée, puis passe vous prendre.",
    ask: EN ? "Shop, address, order name or number" : "Boutique, adresse, nom ou n° de commande",
    ic: S('<path d="M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4"/>') },
  { id: "boisson", note: "Boisson", name: EN ? "Drinks on board" : "Boissons à bord",
    desc: EN ? "Chilled and ready when you get in." : "Fraîches, prêtes à votre arrivée.",
    opts: [["Eau plate", "Still water"], ["Eau gazeuse", "Sparkling water"], ["Jus de fruits", "Fruit juice", 4]],
    ic: S('<path d="M6 4h12l-1.5 17h-9zM6.6 10h10.8"/>') },
  { id: "bagages", note: "Service bagages", name: EN ? "Luggage service" : "Service bagages",
    desc: EN ? "Suitcases loaded, then carried to your door or room." : "Valises chargées, puis montées jusqu'à votre porte ou votre chambre.",
    ic: S('<rect x="5" y="8" width="14" height="12" rx="2"/><path d="M9 8V4h6v4M9 12v4M15 12v4M8 20v1.5M16 20v1.5"/>') },
  { id: "accueil", price: 10, note: "Accueil à la réception de l'hôtel ou aux arrivées, avec pancarte", name: EN ? "Hotel or airport welcome" : "Accueil hôtel ou aéroport",
    desc: EN ? "At reception or arrivals, with your name on a sign." : "À la réception ou aux arrivées, avec une pancarte à votre nom.",
    ic: S('<path d="M4 18h16M5.5 18a6.5 6.5 0 0 1 13 0M12 11.5V8.5M10 8.5h4M3 21h18"/>') },
  { id: "costume", note: "Chauffeur en costume", name: EN ? "Driver in a suit" : "Chauffeur en costume",
    desc: EN ? "Dark suit, white shirt and tie." : "Costume sombre, chemise blanche et cravate.",
    ic: S('<path d="M8 3 4 6v15h16V6l-4-3M8 3l4 9 4-9M8 3h8M12 12v9M10.8 5h2.4l-.5 2.5h-1.4z"/>') },
];

const KEY = "services2";
/** { id: précision } ; la précision est vide quand il n'y en a pas. */
function picks() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
function savePicks(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* stockage indisponible */ } }
const chosenServices = () => { const v = picks(); return SERVICES.filter((s) => s.id in v).map((s) => ({ ...s, detail: String(v[s.id] || "") })); };
const optLabel = (s, v) => (EN && s.opts?.find((o) => o[0] === v)?.[1]) || v;
const priceOf = (s, v) => s.opts?.find((o) => o[0] === v)?.[2] || s.price || 0;
const eur = (n) => euro(n * 100).replace(/[,.]00(?=\s|$)/, "");
const priceTag = (n) => n ? `<b class="lx-price">+${eur(n)}</b>` : `<b class="lx-price free">${EN ? "Free" : "Offert"}</b>`;
const totalOf = (v) => SERVICES.reduce((n, s) => n + (s.id in v ? priceOf(s, v[s.id]) : 0), 0);
const servicesNote = () => {
  const c = chosenServices(), sum = totalOf(picks());
  return c.length ? (sum ? `SUPPLÉMENT À ENCAISSER : ${sum} €. ` : "") + "Services : " + c.map((s) => s.note + (s.detail ? ` (${s.detail})` : "") + (priceOf(s, s.detail) ? ` +${priceOf(s, s.detail)} €` : "")).join(" ; ") : "";
};
/** Demandes ponctuelles et options payantes : une seule course. Température, musique… restent mémorisées pour la suivante. */
function clearOnce() { const v = picks(); SERVICES.forEach((s) => { if (s.once || (s.id in v && priceOf(s, v[s.id]))) delete v[s.id]; }); savePicks(v); }

// ------------------------------------------------------------------ le chauffeur (dessin original)
const HERO = `<svg class="lx-man" viewBox="18 0 390 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
  <defs>
    <radialGradient id="lxGlow" cx="262" cy="70" r="210" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="lxJk" x1="130" y1="0" x2="390" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a3a41"/><stop offset=".2" stop-color="#202024"/><stop offset=".55" stop-color="#17171a"/><stop offset="1" stop-color="#0c0c0e"/></linearGradient>
    <linearGradient id="lxLpL" x1="190" y1="60" x2="258" y2="200" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3f3f47"/><stop offset="1" stop-color="#222227"/></linearGradient>
    <linearGradient id="lxLpR" x1="330" y1="60" x2="262" y2="200" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b2b30"/><stop offset="1" stop-color="#19191c"/></linearGradient>
    <linearGradient id="lxSh" x1="215" y1="0" x2="305" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#ececf0"/><stop offset="1" stop-color="#b9b9c2"/></linearGradient>
    <linearGradient id="lxTie" x1="246" y1="0" x2="276" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#34343b"/><stop offset=".45" stop-color="#19191d"/><stop offset="1" stop-color="#08080a"/></linearGradient>
    <linearGradient id="lxNk" x1="226" y1="0" x2="296" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a87f66"/><stop offset=".5" stop-color="#7c5a47"/><stop offset="1" stop-color="#3f2d25"/></linearGradient>
  </defs>
  <rect width="440" height="250" fill="url(#lxGlow)"/>
  <path fill="url(#lxNk)" d="M228 0h66l-2 40-31 26-31-26z"/>
  <path fill="url(#lxJk)" d="M222 30C196 46 160 54 142 68c-16 13-24 40-30 78l-14 104h316V120c-6-30-14-42-32-52-22-12-58-22-82-38z"/>
  <path fill="url(#lxSh)" d="M224 30l37 22 37-22 10 34-46 146-48-146z"/>
  <path fill="#fff" d="M226 18l35 36-22 25-19-42z"/><path fill="#d3d3da" d="M296 18l-35 36 22 25 19-42z"/>
  <path fill="url(#lxTie)" d="M250 54h22l5 17-9 11h-14l-9-11z"/>
  <path fill="url(#lxTie)" d="M254 83h14l11 84-18 26-18-26z"/>
  <path fill="#fff" opacity=".1" d="M254 83h4l-6 90-9-6z"/>
  <path fill="url(#lxLpL)" d="M217 32l44 182-8 36-60-116 17-13-28-13z"/>
  <path fill="url(#lxLpR)" d="M305 32l-44 182 8 36 60-116-17-13 28-13z"/>
  <path fill="none" stroke="#fff" stroke-opacity=".2" d="M217 32l-35 76 28 13-17 13 60 116"/>
  <path fill="none" stroke="#fff" stroke-opacity=".09" d="M305 32l35 76-28 13 17 13-60 116"/>
  <path fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="1.3" d="M222 30C196 46 160 54 142 68c-16 13-24 40-30 78L98 250"/>
  <path fill="#f3f3f6" d="M324 140l26-5 1 12-27 2z"/><path fill="none" stroke="#000" stroke-opacity=".6" stroke-width="2" d="M321 150l34-3"/>
  <path fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1.5" d="M152 130c6 40 4 80 0 120"/>
</svg>`;

const css = document.createElement("style");
css.textContent = `
.drawer.luxe { width: min(390px, 90vw); padding: 0 0 calc(18px + env(safe-area-inset-bottom)); overflow-y: auto; overscroll-behavior: contain; border-right-color: var(--line2); animation-duration: .32s; animation-timing-function: cubic-bezier(.2, .8, .2, 1); }
.luxe .lx-hero { position: relative; flex: 0 0 auto; height: calc(232px + env(safe-area-inset-top)); overflow: hidden; }
.luxe .lx-man { position: absolute; inset: 0; width: 100%; height: 100%; -webkit-mask-image: linear-gradient(#000 55%, transparent); mask-image: linear-gradient(#000 55%, transparent); }
.luxe .lx-hero .logo { position: absolute; top: calc(18px + env(safe-area-inset-top)); left: 24px; width: 42px; height: 42px; border-radius: 12px; }
.luxe .lx-hi { position: absolute; left: 24px; right: 24px; bottom: 6px; }
.luxe .lx-hi h2 { margin: 0; font-size: 28px; font-weight: 600; line-height: 1.12; letter-spacing: -.025em; text-shadow: 0 2px 18px rgba(0, 0, 0, .75); overflow-wrap: anywhere; }
.luxe .lx-hi p { margin: 5px 0 0; color: #c2c2ca; font-size: 14px; text-shadow: 0 1px 10px #000; }
.luxe .dclose { z-index: 2; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: rgba(10, 10, 12, .55); padding: 0; }
.luxe nav { margin: 14px 0 0; padding: 0 24px; gap: 0; flex: 1 0 auto; }
.luxe nav button { min-height: 58px; padding: 0; border-radius: 0; border-bottom: 1px solid var(--line); font-size: 18px; font-weight: 500; letter-spacing: -.01em; color: var(--text) !important; }
.luxe nav button.on { background: none !important; box-shadow: none !important; font-weight: 700; }
.luxe nav button svg.i { width: 21px; height: 21px; stroke-width: 1.5; color: var(--muted); }
.luxe nav button.on svg.i { color: var(--text); }
.luxe nav button small { display: block; margin-top: 1px; font-size: 13px; font-weight: 400; letter-spacing: 0; color: var(--muted); }
.luxe nav button:focus-visible, .luxe .dclose:focus-visible, .lx-foot button:focus-visible, .lx-svc:focus-visible { outline: 2px solid var(--text); outline-offset: -2px; }
.luxe nav button.logout { border-bottom: 0; font-size: 15px; font-weight: 400; color: var(--muted) !important; }
.luxe nav + nav { margin-top: 8px; flex: 0 0 auto !important; }
.lx-foot { display: flex; justify-content: space-between; padding: 12px 24px 0; }
.lx-foot button { min-height: 44px; padding: 0; background: none; border: 0; color: var(--muted); font: inherit; font-size: 15px; cursor: pointer; }
.lx-svc { width: 100%; display: flex; align-items: center; gap: 16px; padding: 15px 0; background: none; border: 0; border-bottom: 1px solid var(--line); color: var(--text); font: inherit; text-align: left; }
button.lx-svc { cursor: pointer; }
.lx-svc > svg.i { width: 26px; height: 26px; stroke-width: 1.4; }
.lx-svc .grow { flex: 1; min-width: 0; } .lx-svc strong { display: block; font-size: 16px; font-weight: 600; }
.lx-svc small { display: block; color: var(--muted); font-size: 13px; line-height: 1.35; }
.lx-svc .tick { width: 26px; height: 26px; flex: 0 0 auto; border-radius: 50%; border: 1.5px solid #6c6c75; display: flex; align-items: center; justify-content: center; }
.lx-svc .tick svg.i { width: 15px; height: 15px; stroke-width: 3; opacity: 0; }
.lx-svc[aria-checked="true"] .tick { background: #f5f5f7; border-color: #f5f5f7; color: var(--ink); }
.lx-svc[aria-checked="true"] .tick svg.i { opacity: 1; }
.lx-extra { margin: 14px 0 0; padding: 12px 14px; border: 1px solid var(--line2); border-radius: 14px; font-size: 14px; }
.lx-extra div { display: flex; justify-content: space-between; gap: 12px; padding: 3px 0; color: var(--muted); } .lx-extra .tot { margin-top: 5px; padding-top: 9px; border-top: 1px solid var(--line); color: var(--text); font-size: 17px; font-weight: 700; }
.lx-price { display: block; margin-top: 4px; font-size: 13px; font-weight: 600; color: var(--text); } .lx-price.free { color: var(--ok); }
.lx-cab { position: fixed; inset: 0; z-index: 1600; display: flex; flex-direction: column; align-items: center; overflow: hidden auto; background: #040405; color: #f5f5f7; padding: calc(16px + env(safe-area-inset-top)) 22px calc(18px + env(safe-area-inset-bottom)); animation: cfade .5s ease-out; }
.lx-cab > * { position: relative; width: 100%; max-width: 420px; flex: 0 0 auto; }
.lx-cab > canvas.fog { position: absolute; inset: 0; max-width: none; height: 100%; pointer-events: none; }
.lx-cab header { display: flex; align-items: center; justify-content: space-between; } .lx-cab h2 { margin: 0; font-size: 20px; font-weight: 500; }
.lx-cab .iconbtn { background: rgba(255, 255, 255, .06); border-color: transparent; }
.lx-cab .car { flex: 1 1 130px; min-height: 120px; overflow: visible; }
.lx-cab .car .led { animation: lxled 1.7s .25s both; } .lx-cab .car .rim { animation: lxrim 1.8s .6s ease-out both; }
@keyframes lxled { 0% { opacity: 0; } 12% { opacity: .9; } 20%, 34% { opacity: .15; } 100% { opacity: 1; } } @keyframes lxrim { from { opacity: 0; } }
.lx-panel { height: 304px; } .lx-panel > .in { height: 100%; display: flex; flex-direction: column; align-items: center; animation: lxrim .5s ease-out; }
.lx-stage { flex: 1; min-height: 0; width: 100%; position: relative; display: flex; align-items: center; justify-content: center; } .lx-stage canvas { width: 100%; height: 170px; }
.lx-line { margin: 0 0 12px; color: #a2a2ab; font-size: 14px; text-align: center; }
.lx-choice { display: flex; width: 100%; } .lx-choice button { flex: 1; min-height: 48px; padding: 4px 2px; background: none; border: 0; border-bottom: 1px solid rgba(255, 255, 255, .14); color: #92929a; font: inherit; font-size: 15px; cursor: pointer; transition: color .3s; position: relative; }
.lx-choice button::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; background: #fff; box-shadow: 0 0 12px 1px var(--t); transform: scaleX(0); transition: transform .4s cubic-bezier(.2, .8, .2, 1); }
.lx-choice button[aria-pressed="true"] { color: #fff; } .lx-choice button[aria-pressed="true"]::after { transform: none; } .lx-choice small { display: block; font-size: 12px; opacity: .8; }
.lx-dial { width: 100%; max-width: 262px; touch-action: none; cursor: pointer; outline: none; display: block; } .lx-dial:focus-visible .feel { fill: #fff; text-decoration: underline; }
.lx-dial .deg, .lx-hours { fill: #fff; font-weight: 200; letter-spacing: -.045em; } .lx-dial .deg { font-size: 84px; } .lx-dial .feel { fill: #a2a2ab; font-size: 16px; }
.lx-step { position: absolute; inset: auto 0 0; display: flex; justify-content: space-between; pointer-events: none; } .lx-step button { width: 48px; height: 48px; border-radius: 50%; border: 0; background: rgba(255, 255, 255, .07); color: #fff; font-family: inherit; font-size: 25px; font-weight: 300; line-height: 1; cursor: pointer; pointer-events: auto; }
.lx-ring .arc { transition: stroke-dashoffset .9s cubic-bezier(.2, .8, .2, 1), opacity .4s; }
.lx-list { width: 100%; height: 100%; overflow-y: auto; scrollbar-width: none; -webkit-mask-image: linear-gradient(#000 88%, transparent); mask-image: linear-gradient(#000 88%, transparent); padding-bottom: 28px; } .lx-list::-webkit-scrollbar { display: none; }
.lx-list .it { border-bottom: 1px solid rgba(255, 255, 255, .09); } .lx-list .lx-svc { border: 0; padding: 13px 0; } .lx-list .lx-svc strong { font-weight: 500; } .lx-list .lx-price { margin: 0; font-weight: 400; color: #a2a2ab; white-space: nowrap; }
.lx-list .more { display: none; padding: 0 0 14px; } .lx-list .it.on .more { display: block; } .lx-list input { background: rgba(255, 255, 255, .06); border-color: transparent; } .lx-cab input.miss { border-color: var(--bad); }
.lx-tabs { display: flex; justify-content: space-between; padding: 14px 0 16px; } .lx-tabs button { position: relative; min-height: 44px; padding: 0 4px; background: none; border: 0; color: #85858e; font: inherit; font-size: 15px; cursor: pointer; transition: color .3s; } .lx-tabs button[aria-selected="true"] { color: #fff; font-weight: 600; }
.lx-tabs button.has::after { content: ""; position: absolute; top: 4px; left: 50%; width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; background: #fff; box-shadow: 0 0 9px 2px var(--t); }
.lx-cab button:focus-visible { outline: 1px solid #fff; outline-offset: 2px; }
.lx-cab footer { display: flex; align-items: center; gap: 16px; } .lx-cab footer .btn { margin: 0; flex: 1; } .lx-sum { min-width: 92px; color: #a2a2ab; font-size: 13px; } .lx-sum strong { display: block; color: #fff; font-size: 20px; font-weight: 500; line-height: 1.2; }
.lx-pick { width: 100%; display: flex; align-items: center; gap: 12px; margin-top: 14px; padding: 13px 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--bg2); color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.lx-pick .grow { flex: 1; min-width: 0; } .lx-pick small { display: block; color: var(--muted); font-size: 13px; line-height: 1.35; }
.lx-pick .chev { color: var(--muted); display: flex; }`;
document.head.appendChild(css);

const heroHtml = (title, sub) => `<div class="lx-hero">${HERO}<img class="logo" src="icon.svg" alt=""><div class="lx-hi"><h2>${esc(title)}</h2><p>${esc(sub)}</p></div></div>`;
const hello = (name) => {
  const h = new Date().getHours(), first = String(name || "").trim().split(/\s+/)[0];
  const g = EN ? (h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening") : (h >= 5 && h < 18 ? "Bonjour" : "Bonsoir");
  return first ? `${g}, ${first}` : g;
};
/** Échap ferme la fenêtre, et le bouton d'origine retrouve la sélection. */
const stack = [];
function closable(remove) {
  const from = document.activeElement;
  const me = {}; stack.push(me);
  const key = (e) => { if (e.key === "Escape" && stack.at(-1) === me) { e.stopImmediatePropagation(); close(); } };
  const close = () => { const k = stack.indexOf(me); if (k >= 0) stack.splice(k, 1); document.removeEventListener("keydown", key); remove(); if (from?.isConnected) from.focus({ preventScroll: true }); };
  document.addEventListener("keydown", key);
  return close;
}

// ------------------------------------------------------------------ menu client
/** go(k) reçoit : home, later, services, rides, profile, help, lang, logout. */
function openClientMenu({ name, view, go }) {
  if (document.querySelector(".drawer")) return;
  const items = [
    ["home", "car", EN ? "Book a driver" : "Réserver un chauffeur"],
    ["later", "clock", EN ? "Schedule a ride" : "Planifier une course"],
    ["services", "sliders", EN ? "My tailored car" : "Ma voiture sur mesure", EN ? "Temperature, music, drinks, services" : "Température, musique, boissons, services"],
    ["rides", "rides", EN ? "My rides" : "Mes courses"],
    ["profile", "user", EN ? "My profile" : "Mon profil"],
  ];
  const bg = document.createElement("div"); bg.className = "drawer-bg";
  const d = document.createElement("aside"); d.className = "drawer luxe";
  d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Menu");
  d.innerHTML = `<button class="dclose" aria-label="${t("close")}">${icon("x")}</button>${heroHtml(hello(name), EN ? "Your private driver" : "Votre chauffeur privé")}
    <nav>${items.map(([k, ic, label, sub]) => `<button data-k="${k}" class="${k === view ? "on" : ""}">${icon(ic)}<span class="grow">${label}${sub ? `<small>${sub}</small>` : ""}</span></button>`).join("")}</nav>
    <div class="lx-foot"><button data-k="help">${EN ? "Help" : "Aide"}</button><button data-k="lang">${EN ? "Français" : "English"}</button><button data-k="logout">${EN ? "Log out" : "Se déconnecter"}</button></div>`;
  const close = closable(() => { bg.remove(); d.remove(); });
  bg.onclick = close; d.querySelector(".dclose").onclick = close;
  d.querySelectorAll("[data-k]").forEach((b) => b.onclick = () => { close(); go(b.dataset.k); });
  document.body.append(bg, d);
  d.querySelector(".dclose").focus({ preventScroll: true });
}

// ------------------------------------------------------------------ température à bord
const num = (x) => parseFloat(String(x || "").replace(",", "."));
const T_MIN = 16, T_MAX = 26;
/** Bleu glacé → blanc → ambre. */
function tempColor(d) {
  const A = [64, 156, 255], B = [226, 236, 255], C = [255, 132, 48], x = (d - T_MIN) / (T_MAX - T_MIN);
  const [p, q, k] = x < .5 ? [A, B, x * 2] : [B, C, x * 2 - 1];
  return `rgb(${p.map((n, i) => Math.round(n + (q[i] - n) * k)).join(",")})`;
}
const degTxt = (d) => String(d).replace(".", EN ? "." : ",");
/** Cadran de température : onChange(d) à chaque demi-degré. */
function climateDial(box, start, onChange) {
  let d = start;
  const A0 = 135, SPAN = 270, N = 61; // cadran ouvert vers le bas
  const pt = (a, rad) => [150 + rad * Math.cos(a * Math.PI / 180), 150 + rad * Math.sin(a * Math.PI / 180)];
  box.innerHTML = `<svg class="lx-dial" viewBox="0 0 300 270" role="slider" tabindex="0" aria-valuemin="${T_MIN}" aria-valuemax="${T_MAX}" aria-label="${EN ? "Temperature" : "Température"}">
      <g data-glow filter="url(#lxSoft)" opacity=".75"></g><g data-ticks></g><circle data-halo r="17" fill="var(--t)" opacity=".4" filter="url(#lxSoft)"/><circle data-knob r="8" fill="#fff"/>
      <text class="deg" x="156" y="172" text-anchor="middle" data-deg></text><text class="feel" x="150" y="206" text-anchor="middle" data-feel></text></svg>
    <div class="lx-step"><button data-d="-0.5" aria-label="${EN ? "Cooler" : "Plus frais"}">−</button><button data-d="0.5" aria-label="${EN ? "Warmer" : "Plus chaud"}">+</button></div>`;
  const $q = (x) => box.querySelector(x), dial = $q(".lx-dial");
  const seg = Array.from({ length: N - 1 }, (_, k) => { const [x1, y1] = pt(A0 + SPAN * k / (N - 1), 124), [x2, y2] = pt(A0 + SPAN * (k + 1.25) / (N - 1), 124); return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke-width="3"/>`; }).join("");
  $q("[data-ticks]").innerHTML = seg; $q("[data-glow]").innerHTML = seg;
  const ticks = [...box.querySelectorAll("[data-ticks] path")], glow = [...box.querySelectorAll("[data-glow] path")];
  const feel = () => d < 18.5 ? (EN ? "Icy fresh" : "Glacial") : d < 20.5 ? (EN ? "Fresh" : "Frais") : d < 22.5 ? (EN ? "Ideal" : "Idéal") : d < 24.5 ? (EN ? "Mild" : "Doux") : (EN ? "Warm cocoon" : "Cocon");
  const draw = () => {
    const f = (d - T_MIN) / (T_MAX - T_MIN), [kx, ky] = pt(A0 + SPAN * f, 124);
    ticks.forEach((p, k) => { const x = k / (N - 1), on = x < f, c = tempColor(T_MIN + x * (T_MAX - T_MIN)); p.setAttribute("stroke", on ? c : "#2b2b31"); glow[k].setAttribute("stroke", on ? c : "none"); });
    ["knob", "halo"].forEach((n) => { const c = $q(`[data-${n}]`); c.setAttribute("cx", kx); c.setAttribute("cy", ky); });
    $q("[data-deg]").textContent = degTxt(d) + "°"; $q("[data-feel]").textContent = feel();
    dial.setAttribute("aria-valuenow", d); dial.setAttribute("aria-valuetext", `${degTxt(d)} °C, ${feel()}`);
  };
  const set = (x) => { x = Math.min(T_MAX, Math.max(T_MIN, Math.round(x * 2) / 2)); if (x === d) return; d = x; navigator.vibrate?.(6); draw(); onChange(d); };
  const aim = (e) => {
    const b = dial.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.width / 2;
    let a = (Math.atan2(y, x) * 180 / Math.PI - A0 + 720) % 360;
    if (a > SPAN) a = a > SPAN + 45 ? 0 : SPAN; // dans l'ouverture du bas : le bord le plus proche
    set(T_MIN + a / SPAN * (T_MAX - T_MIN));
  };
  let drag = false;
  dial.onpointerdown = (e) => {
    const b = dial.getBoundingClientRect(), dist = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.width / 2) / b.width;
    if (dist < .27) return; drag = true; dial.setPointerCapture(e.pointerId); aim(e);
  };
  dial.onpointermove = (e) => { if (drag) aim(e); };
  dial.onpointerup = dial.onpointercancel = () => { drag = false; };
  dial.onkeydown = (e) => { const k = { ArrowUp: .5, ArrowRight: .5, ArrowDown: -.5, ArrowLeft: -.5 }[e.key]; if (k) { e.preventDefault(); set(d + k); } };
  box.querySelectorAll("[data-d]").forEach((b) => b.onclick = () => set(d + +b.dataset.d));
  draw();
}

// ------------------------------------------------------------------ « Ma voiture sur mesure » : tout est dessiné avec de la lumière
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MOOD = { Jazz: [.62, 1.5], Classique: [.95, .75], Lounge: [.42, .95], Silence: [.02, .4] }; // amplitude, vitesse

/** Voile lumineux en fond (WebGL). st = { c: [r, g, b], e: énergie }. S'arrête tout seul quand l'écran est fermé. */
function fog(cv, st) {
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) { cv.remove(); return; }
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 r;uniform float t,e,o;uniform vec3 c;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float f(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
    void main(){float x=gl_FragCoord.x/r.x-.5,y=(gl_FragCoord.y/r.y-o)*r.y/r.x;
      vec2 q=vec2(x*1.7,y*2.6);float w=f(q+vec2(t*.05,t*.02)),s=f(q*1.4+w*2.1+vec2(-t*.07,t*.03));
      float silk=pow(smoothstep(.28,.85,s),1.6);
      float m=exp(-(x*x*3.2+(y-.1)*(y-.1)*9.));
      float g=exp(-abs(y+.245)*17.)*exp(-x*x*5.);
      float low=exp(-max(-y-.2,0.)*3.4);
      vec3 k=vec3(.016,.016,.019)+c*(m*(.10+silk*(.62+e*.35))+g*(.13+.16*w))*low;
      k+=(h(gl_FragCoord.xy*.01+fract(t))-.5)*.014;gl_FragColor=vec4(pow(max(k,0.),vec3(.92)),1.);}`));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(["r", "t", "e", "o", "c"].map((k) => [k, gl.getUniformLocation(pr, k)]));
  const now = [...st.c], t0 = performance.now(), car = cv.parentNode.querySelector(".car"); let e = st.e, last = 0;
  const frame = (ms) => {
    if (!cv.isConnected) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return; }
    requestAnimationFrame(frame);
    if (ms - last < 32) return; last = ms; // 30 images/s : fluide sans vider la batterie
    const W = Math.round(cv.clientWidth * .75), H = Math.round(cv.clientHeight * .75);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
    const b = car.getBoundingClientRect(), k = CALM ? 1 : .07;
    st.c.forEach((x, i) => { now[i] += (x - now[i]) * k; }); e += (st.e - e) * k;
    gl.uniform2f(U.r, W, H); gl.uniform1f(U.t, CALM ? 8 : 8 + (ms - t0) / 1000); gl.uniform1f(U.e, e);
    gl.uniform1f(U.o, 1 - (b.top + b.height / 2 - cv.getBoundingClientRect().top) / cv.clientHeight); gl.uniform3f(U.c, ...now);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  requestAnimationFrame(frame);
}

/** Rubans sonores : des ondes fines superposées. */
function ribbons(cv, st) {
  const g = cv.getContext("2d"); let a = 0, sp = 1, ph = 0, last = 0;
  const frame = (ms) => {
    if (!cv.isConnected) return; requestAnimationFrame(frame);
    const dt = Math.min(50, ms - last) / 1000; last = ms;
    const [A, V] = MOOD[st.mood], D = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, w = Math.round(W * D), h = Math.round(H * D);
    a += (A - a) * (CALM ? 1 : .05); sp += (V - sp) * .05; ph += CALM ? 0 : dt * sp * 2.2;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
    const col = st.c.map((x) => Math.round(x * 255));
    for (let l = 0; l < 26; l++) {
      const k = l / 25, core = l === 12, gr = g.createLinearGradient(0, 0, W, 0), al = core ? .95 : .06 + .3 * Math.pow(1 - Math.abs(k - .5) * 2, 2);
      gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(.5, core ? `rgba(255,255,255,${al})` : `rgba(${col},${al.toFixed(3)})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.strokeStyle = gr; g.lineWidth = core ? 1.6 : 1; g.beginPath();
      for (let x = 0; x <= W; x += 3) {
        const u = x / W, y = Math.sin(u * 8 + ph + k * 2.2) * .6 + Math.sin(u * 14 - ph * 1.3 + k * 3) * .3 + Math.sin(u * 23 + ph * 1.9 + k) * .1;
        const Y = H / 2 + y * Math.pow(Math.sin(Math.PI * u), 2.2) * a * H * .5 * (.45 + k * .75);
        if (x) g.lineTo(x, Y); else g.moveTo(x, Y);
      }
      g.stroke();
    }
  };
  requestAnimationFrame(frame);
}

/** Berline vue de face, dans l'ombre : on ne voit que ses reflets et ses phares (dessin original, sans marque). */
const MIR = 'transform="matrix(-1 0 0 1 400 0)"';
const both = (id) => `<use href="#${id}"/><use href="#${id}" ${MIR}/>`;
const GLASS = "M200 48C232 48 254 51 266 59C278 69 290 85 297 97C270 103 235 105 200 105S130 103 103 97C110 85 122 69 134 59C146 51 168 48 200 48z";
const CAR = `<svg class="car" viewBox="20 22 360 216" aria-hidden="true"><defs>
    <filter id="lxSoft" filterUnits="userSpaceOnUse" x="-60" y="-60" width="520" height="420"><feGaussianBlur stdDeviation="5"/></filter><filter id="lxWide" filterUnits="userSpaceOnUse" x="-60" y="-60" width="520" height="420"><feGaussianBlur stdDeviation="15"/></filter><filter id="lxTiny" filterUnits="userSpaceOnUse" x="-60" y="-60" width="520" height="420"><feGaussianBlur stdDeviation="1.8"/></filter>
    <linearGradient id="lxRim" x1="200" y1="0" x2="352" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset=".85" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity=".03"/></linearGradient>
    <linearGradient id="lxPaint" x1="0" y1="38" x2="0" y2="200" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0b0b0d"/><stop offset=".45" stop-color="#101013"/><stop offset=".62" stop-color="#08080a"/><stop offset="1" stop-color="#030303"/></linearGradient>
    <linearGradient id="lxCabin" x1="0" y1="48" x2="0" y2="105" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--t)" stop-opacity=".03"/><stop offset="1" stop-color="var(--t)" stop-opacity=".42"/></linearGradient>
    <linearGradient id="lxHood" x1="0" y1="100" x2="0" y2="138" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="lxSide" x1="262" y1="0" x2="348" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff" stop-opacity=".13"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="lxShade" x1="0" y1="168" x2="0" y2="201" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#030303" stop-opacity="0"/><stop offset="1" stop-color="#030303"/></linearGradient>
    <linearGradient id="lxFade" x1="0" y1="200" x2="0" y2="240" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <path id="lxRoof" fill="none" stroke="url(#lxRim)" d="M199 38C236 38 262 42 276 53C290 66 301 84 309 98C328 102 341 110 346 124C351 140 352 160 349 178"/>
    <g id="lxHalf"><path fill="url(#lxSide)" filter="url(#lxTiny)" d="M300 101C326 105 341 112 345 126C330 124 300 128 276 135C276 122 270 112 262 106z"/>
      <path fill="#070708" stroke="#fff" stroke-opacity=".2" stroke-width=".7" d="M307 93C315 86 331 85 338 90C341 96 338 101 330 102L311 100z"/>
      <path fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".8" d="M252 107C265 116 272 126 275 136"/>
      <path fill="#020202" d="M286 160L334 152L331 170L292 177z"/><path fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".8" d="M200 185H292C322 184 338 177 347 165M286 160L334 152"/></g>
    <g id="lxLed" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M272 141L329 130Q340 128 341 137L339 146"/><path stroke-width="1" opacity=".7" d="M282 149L325 142"/></g></defs>
  <path fill="url(#lxPaint)" d="M200 38C236 38 262 42 276 53C290 66 301 84 309 98C328 102 341 110 346 124C351 140 352 160 349 178L346 200H316L312 190H88L84 200H54L51 178C48 160 49 140 54 124C59 110 72 102 91 98C99 84 110 66 124 53C138 42 164 38 200 38z"/>
  <path fill="#040405" d="${GLASS}"/><path fill="url(#lxCabin)" d="${GLASS}"/>
  <path fill="#030304" opacity=".6" filter="url(#lxTiny)" d="M128 104C130 88 137 84 143 83C143 75 147 72 152 72S161 75 161 83C167 84 174 88 176 104zM224 104C226 88 233 84 239 83C239 75 243 72 248 72S257 75 257 83C263 84 270 88 272 104z"/>
  <path fill="#fff" opacity=".07" filter="url(#lxTiny)" d="M206 49C232 49 252 52 264 60L236 104H214z"/>
  <path fill="url(#lxHood)" d="M103 99C140 107 260 107 297 99C285 112 277 125 275 138H125C123 125 115 112 103 99z"/>
  <path fill="#020202" d="M150 142H250L258 150L250 176H150L142 150z"/><path stroke="#fff" stroke-opacity=".14" stroke-width=".8" d="${Array.from({ length: 17 }, (_, k) => `M${152 + k * 6} 146V172`).join("")}"/><path fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".9" d="M142 150L150 142H250L258 150"/>
  ${both("lxHalf")}
  <g class="rim"><g stroke-width="7" opacity=".4" filter="url(#lxSoft)">${both("lxRoof")}</g><g stroke-width="1.2">${both("lxRoof")}</g></g>
  <g class="led"><g filter="url(#lxWide)" opacity=".42"><path fill="#fff" d="M270 132L342 122V152L272 158zM130 132L58 122V152L128 158z"/></g><g filter="url(#lxSoft)">${both("lxLed")}</g>${both("lxLed")}
    <path fill="url(#lxShade)" d="M50 168L51 178L54 200H84L88 190H312L316 200H346L349 178L350 168z"/><path filter="url(#lxSoft)" fill="url(#lxFade)" d="M282 203H336L344 240H272zM118 203H64L56 240H128z"/></g></svg>`;

const TABS = [["clim", EN ? "Climate" : "Climat"], ["son", EN ? "Sound" : "Ambiance"], ["dispo", EN ? "On call" : "À disposition"], ["services", "Services"]];
const LIST = ["commande", "boisson", "bagages", "accueil", "costume"];

function openCabin(onDone) {
  if (document.querySelector(".lx-cab")) return;
  const v = picks(), by = (id) => SERVICES.find((s) => s.id === id); let tab;
  const st = { c: [1, 1, 1], e: 0, mood: "Silence" };
  const el = document.createElement("div"); el.className = "lx-cab";
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", EN ? "My tailored car" : "Ma voiture sur mesure");
  el.innerHTML = `<canvas class="fog"></canvas><header><h2>${EN ? "My tailored car" : "Ma voiture sur mesure"}</h2><button class="iconbtn" data-x aria-label="${t("close")}">${icon("x")}</button></header>
    ${CAR}<div class="lx-panel"></div>
    <div class="lx-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}">${l}</button>`).join("")}</div>
    <footer><div class="lx-sum" aria-live="polite"></div><button class="btn" data-ok>${EN ? "Confirm" : "Valider"}</button></footer>`;
  const $q = (x) => el.querySelector(x), panel = $q(".lx-panel");
  const choice = (s) => `<div class="lx-choice">${s.opts.map(([k]) => `<button type="button" data-for="${s.id}" data-o="${esc(k)}">${esc(optLabel(s, k))}${s.opts.some((o) => o[2]) ? `<small>${priceOf(s, k) ? "+" + eur(priceOf(s, k)) : EN ? "free" : "offert"}</small>` : ""}</button>`).join("")}</div>`;
  // ce qui dépend des choix, sans redessiner le panneau (le cadran garde le doigt)
  const sync = () => {
    const c = tempColor(num(v.clim) || 21); el.style.setProperty("--t", c);
    st.c = c.match(/\d+/g).map((x) => x / 255); st.mood = MOOD[v.son] ? v.son : "Silence"; st.e = MOOD[st.mood][0];
    el.querySelectorAll("[data-tab]").forEach((b) => { const k = b.dataset.tab; b.setAttribute("aria-selected", k === tab); b.classList.toggle("has", k === "services" ? LIST.some((x) => x in v) : k in v); });
    panel.querySelectorAll("[data-o]").forEach((b) => b.setAttribute("aria-pressed", v[b.dataset.for] === b.dataset.o));
    panel.querySelectorAll("[data-s]").forEach((d) => { const on = d.dataset.s in v; d.classList.toggle("on", on); d.querySelector(".lx-svc").setAttribute("aria-checked", on); });
    const h = parseInt(v.dispo) || 0;
    panel.querySelectorAll(".arc").forEach((a) => { a.style.strokeDashoffset = 100 - h / 8 * 100; a.style.opacity = h ? 1 : 0; });
    const hours = panel.querySelector(".lx-hours"); if (hours) hours.textContent = `${h} h`;
    const n = totalOf(v), k = Object.keys(v).length;
    $q(".lx-sum").innerHTML = `${k} option${k > 1 ? "s" : ""}<strong>${n ? "+" + eur(n) : k ? (EN ? "Free" : "Offert") : "0 €"}</strong>`;
  };
  const row = (s) => {
    const min = s.opts ? Math.min(...s.opts.map((o) => o[2] || 0)) : s.price || 0;
    return `<div class="it" data-s="${s.id}"><button type="button" class="lx-svc" role="checkbox"><span class="grow"><strong>${s.name}</strong><small>${s.desc}</small></span><b class="lx-price">${min ? "+" + eur(min) : EN ? "Free" : "Offert"}</b><span class="tick">${icon("check")}</span></button>
      ${s.opts ? `<div class="more">${choice(s)}</div>` : s.ask ? `<div class="more"><input data-ask maxlength="120" autocomplete="off" placeholder="${esc(s.ask)}" aria-label="${esc(s.ask)}" value="${esc(v[s.id] || "")}"></div>` : ""}</div>`;
  };
  const RING = `<svg class="lx-ring" viewBox="0 0 200 200" width="190" height="190"><circle cx="100" cy="100" r="88" fill="none" stroke="#2b2b31" stroke-width="2"/>${['filter="url(#lxSoft)" stroke="var(--t)"', 'stroke="#fff"'].map((x) => `<circle class="arc" cx="100" cy="100" r="88" pathLength="100" fill="none" stroke-width="2.4" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 100 100)" ${x}/>`).join("")}<text class="lx-hours" x="100" y="120" text-anchor="middle" font-size="58"></text></svg>`;
  const show = (k) => {
    tab = k; const s = by(k);
    panel.innerHTML = `<div class="in">${k === "services" ? `<div class="lx-list">${LIST.map((x) => row(by(x))).join("")}</div>`
      : `<div class="lx-stage">${k === "son" ? "<canvas></canvas>" : k === "dispo" ? RING : ""}</div>${s.opts ? `<p class="lx-line">${s.desc}</p>${choice(s)}` : ""}`}</div>`;
    if (k === "clim") climateDial(panel.querySelector(".lx-stage"), num(v.clim) || 21, (d) => { v.clim = `${String(d).replace(".", ",")} °C`; sync(); });
    if (k === "dispo") panel.offsetWidth; // l'anneau part de zéro
    panel.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => {
      const id = b.dataset.for;
      if (v[id] === b.dataset.o && !LIST.includes(id)) delete v[id]; else v[id] = b.dataset.o; // retoucher le même choix l'enlève
      navigator.vibrate?.(6); sync();
    });
    const ask = panel.querySelector("[data-ask]");
    panel.querySelectorAll(".lx-svc").forEach((b) => b.onclick = () => { const s = by(b.parentNode.dataset.s); if (s.id in v) delete v[s.id]; else v[s.id] = s.opts?.[0][0] || (s.ask && ask.value.trim()) || ""; sync(); });
    if (ask) ask.oninput = () => { v.commande = ask.value.trim(); ask.classList.remove("miss"); };
    sync();
    if (k === "son") ribbons(panel.querySelector("canvas"), st);
  };
  el.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => show(b.dataset.tab));
  const close = closable(() => el.remove());
  $q("[data-x]").onclick = close;
  $q("[data-ok]").onclick = () => {
    // une commande sans adresse est inutilisable pour le chauffeur
    if ("commande" in v && !v.commande) { show("services"); const i = $q("[data-ask]"); i.classList.add("miss"); i.focus(); toast(EN ? "Tell us where to collect your order." : "Indiquez où récupérer votre commande.", true); return; }
    savePicks(v); close(); onDone?.();
  };
  document.body.appendChild(el); show("clim"); fog($q(".fog"), st); $q("[data-x]").focus({ preventScroll: true });
}
/** Ligne « Services » du formulaire de réservation. */
function servicesRow() {
  const c = chosenServices();
  return `<button type="button" class="lx-pick" id="svcBtn">${icon("sliders")}<span class="grow">${EN ? "My tailored car" : "Ma voiture sur mesure"}<small>${c.length ? esc(c.map((s) => s.name + (s.detail ? ` (${optLabel(s, s.detail)})` : "")).join(", ")) : (EN ? "Temperature, music, drinks, services" : "Température, musique, boissons, services")}</small></span><span class="chev">${icon("chevR")}</span></button>`;
}

// ------------------------------------------------------------------ espace chauffeur
function openStandards() {
  const m = document.createElement("div"); m.className = "modal";
  m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div><h2 style="margin:0 0 4px;font-size:22px">${EN ? "Dress and service" : "Tenue et service"}</h2>
    <p class="muted" style="margin:0 0 6px">${EN ? "What clients can request. Their choices appear in the booking note. Collect the supplement shown there, on top of the fare." : "Ce que le client peut demander. Ses choix s'affichent dans la note de la course. Encaissez le supplément indiqué, en plus de la course."}</p>
    ${SERVICES.map((s) => `<div class="lx-svc">${s.ic}<span class="grow"><strong>${s.name}</strong><small>${s.desc}</small>${s.opts?.some((o) => o[2]) ? `<b class="lx-price">${s.opts.map((o) => `${optLabel(s, o[0])} ${o[2] ? "+" + eur(o[2]) : "0 €"}`).join(" · ")}</b>` : priceTag(s.price)}</span></div>`).join("")}
    <button class="btn secondary" data-ok>${t("close")}</button></div>`;
  const close = closable(() => m.remove());
  m.onclick = (e) => { if (e.target === m) close(); };
  m.querySelector("[data-ok]").onclick = close;
  document.body.appendChild(m);
}
if (/chauffeur/.test(location.pathname)) {
  new MutationObserver(() => {
    const d = document.querySelector(".drawer:not(.luxe)"); if (!d) return;
    d.classList.add("luxe");
    const sub = d.querySelector(":scope > .muted")?.textContent || "";
    d.querySelectorAll(":scope > .logo, :scope > h2, :scope > .muted").forEach((x) => x.remove());
    d.querySelector(".dclose").insertAdjacentHTML("afterend", heroHtml("Transporteur", sub));
    const b = document.createElement("button");
    b.innerHTML = `${icon("star")}<span class="grow">${EN ? "Dress and service" : "Tenue et service"}</span>`;
    b.onclick = () => { d.querySelector("#dClose").click(); openStandards(); };
    d.querySelector("#dHelp").before(b);
  }).observe(document.body, { childList: true });
}

// ------------------------------------------------------------------ espace client
if (!/chauffeur|admin/.test(location.pathname)) {
  const q = (x) => document.querySelector(x);
  const tab = (k) => q(`#tabbar [data-v="${k}"]`);
  let name = "";
  const loadName = () => currentProfile().then((p) => { name = p?.display_name || ""; }).catch(() => {});

  const setWhen = (k) => { const b = q(`#whenSeg [data-w="${k}"]`); if (b && !b.classList.contains("on")) b.click(); };
  const goHome = (when) => {
    if (q("#whenSeg")) { setWhen(when); q("#whenSeg").scrollIntoView({ block: "center" }); return; }
    tab("home")?.click();
    let n = 0; const wait = setInterval(() => { if (q("#whenSeg")) { clearInterval(wait); setWhen(when); } else if (++n > 50) clearInterval(wait); }, 100);
  };
  const go = async (k) => {
    if (k === "home") goHome("now");
    else if (k === "later") goHome("later");
    else if (k === "services") openCabin(applyServices);
    else if (k === "help") location.href = "legal.html#aide";
    else if (k === "lang") { toggleLang(); location.reload(); }
    else if (k === "logout") { await sb.auth.signOut(); location.reload(); }
    else tab(k)?.click();
  };
  function applyServices() {
    const slot = q("#svcSlot"); if (!slot) return;
    slot.innerHTML = servicesRow();
    q("#svcBtn").onclick = () => openCabin(applyServices);
    q("#notes").value = servicesNote();
    if (q("#bookBtn")) q("#quoteBtn").click(); // prix déjà affichés : on les redemande pour que la note soit à jour
  }
  function install() {
    // connecté (barre d'onglets visible) : le bouton de langue laisse la place au menu, où la langue se trouve aussi
    const l = q("#top #langBtn"), signedIn = !q("#tabbar").classList.contains("hidden");
    if (l && signedIn) {
      const b = document.createElement("button"); b.className = "iconbtn"; b.id = "menuBtn"; b.setAttribute("aria-label", "Menu"); b.innerHTML = icon("menu");
      b.onclick = () => openClientMenu({ name, view: q("#tabbar button.on")?.dataset.v, go });
      l.replaceWith(b); loadName();
    }
    const notes = q("#app #notes");
    if (notes && !q("#svcSlot")) {
      const slot = document.createElement("div"); slot.id = "svcSlot";
      notes.previousElementSibling.before(slot);
      slot.innerHTML = servicesRow(); notes.value = servicesNote();
      q("#svcBtn").onclick = () => openCabin(applyServices);
      // « Plus tard » resté choisi mais heure perdue en changeant d'onglet : on remet l'heure proposée (sinon départ immédiat)
      const later = q('#whenSeg [data-w="later"].on'); if (later && !q("#at").value) setTimeout(() => later.click());
    }
  }
  // prix affichés : on rappelle ce qui n'y est pas compris ; course créée (écran de suivi) : on oublie les demandes ponctuelles
  function notices() {
    const book = q("#bookBtn"); if (!book) return;
    const extra = totalOf(picks()), priceEl = q("#quotes .vehicle.on .price"); let box = q(".lx-extra");
    if (!extra || !priceEl) { box?.remove(); return; }
    const raw = priceEl.textContent.replace(/[^\d.,]/g, ""), fare = parseFloat(EN ? raw.replace(/,/g, "") : raw.replace(",", "."));
    const html = `<div><span>${EN ? "Ride" : "Course"}</span><span>${eur(fare)}</span></div><div><span>${EN ? "Options, paid to the driver" : "Options, à régler au chauffeur"}</span><span>+${eur(extra)}</span></div><div class="tot"><span>Total</span><span>${eur(fare + extra)}</span></div>`;
    if (!box) { box = document.createElement("div"); box.className = "lx-extra"; book.before(box); }
    if (box.dataset.k !== fare + "|" + extra) { box.dataset.k = fare + "|" + extra; box.innerHTML = html; }
  }
  new MutationObserver(() => { if (q("#tMap")) clearOnce(); }).observe(q("#overlay"), { childList: true });
  const mo = new MutationObserver(() => { install(); notices(); });
  for (const id of ["#top", "#app", "#tabbar"]) mo.observe(q(id), { childList: true, subtree: id === "#app", attributes: id === "#tabbar", attributeFilter: id === "#tabbar" ? ["class"] : undefined });
  install();
}
