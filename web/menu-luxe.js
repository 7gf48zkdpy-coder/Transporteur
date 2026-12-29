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
  { id: "clim", tab: EN ? "Climate" : "Climat", note: "Climatisation", name: EN ? "Climate control" : "Climatisation",
    desc: EN ? "The car is at your temperature before you get in." : "Voiture à votre température avant votre montée.",
    climate: true,
    ic: S('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>') },
  { id: "son", tab: EN ? "Sound" : "Son", note: "Ambiance sonore", name: EN ? "Sound on board" : "Ambiance sonore",
    desc: EN ? "Your mood, from the first minute." : "Votre atmosphère, dès la première minute.",
    opts: [["Silence", "Silence"], ["Jazz", "Jazz"], ["Classique", "Classical"], ["Lounge", "Lounge"]],
    ic: S('<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>') },
  { id: "dispo", tab: EN ? "On call" : "À disposition", note: "Mise à disposition", once: true, name: EN ? "Driver at your disposal" : "Mise à disposition",
    desc: EN ? "Your driver stays with you between meetings." : "Le chauffeur reste avec vous entre vos rendez-vous.",
    opts: [["2 h", "2 h", 90], ["4 h", "4 h", 170], ["8 h", "8 h", 320]],
    ic: S('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12.5h18M12 11v3"/>') },
  { id: "commande", tab: EN ? "Order" : "Commande", note: "Récupérer une commande avant la prise en charge", once: true, price: 15, name: EN ? "Collect an order first" : "Récupération de commande",
    desc: EN ? "Your driver collects your prepaid order, then picks you up." : "Le chauffeur récupère votre commande déjà payée, puis passe vous prendre.",
    ask: EN ? "Shop, address, order name or number" : "Boutique, adresse, nom ou n° de commande",
    ic: S('<path d="M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4"/>') },
  { id: "boisson", tab: EN ? "Drinks" : "Boissons", note: "Boisson", name: EN ? "Drinks on board" : "Boissons à bord",
    desc: EN ? "Chilled and ready when you get in." : "Fraîches, prêtes à votre arrivée.",
    opts: [["Eau plate", "Still water"], ["Eau gazeuse", "Sparkling water"], ["Jus de fruits", "Fruit juice", 4]],
    ic: S('<path d="M6 4h12l-1.5 17h-9zM6.6 10h10.8"/>') },
  { id: "bagages", tab: EN ? "Luggage" : "Bagages", note: "Service bagages", name: EN ? "Luggage service" : "Service bagages",
    desc: EN ? "Suitcases loaded, then carried to your door or room." : "Valises chargées, puis montées jusqu'à votre porte ou votre chambre.",
    ic: S('<rect x="5" y="8" width="14" height="12" rx="2"/><path d="M9 8V4h6v4M9 12v4M15 12v4M8 20v1.5M16 20v1.5"/>') },
  { id: "accueil", tab: EN ? "Welcome" : "Accueil", price: 10, note: "Accueil à la réception de l'hôtel ou aux arrivées, avec pancarte", name: EN ? "Hotel or airport welcome" : "Accueil hôtel ou aéroport",
    desc: EN ? "At reception or arrivals, with your name on a sign." : "À la réception ou aux arrivées, avec une pancarte à votre nom.",
    ic: S('<path d="M4 18h16M5.5 18a6.5 6.5 0 0 1 13 0M12 11.5V8.5M10 8.5h4M3 21h18"/>') },
  { id: "costume", tab: EN ? "Suit" : "Costume", note: "Chauffeur en costume", name: EN ? "Driver in a suit" : "Chauffeur en costume",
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
.lx-opts { display: flex; flex-wrap: wrap; gap: 8px; }
.lx-opts button { min-height: 40px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--line2); background: transparent; color: var(--text); font: inherit; font-size: 14px; cursor: pointer; }
.lx-opts button[aria-pressed="true"] { background: #f5f5f7; border-color: #f5f5f7; color: var(--ink); font-weight: 600; }
.lx-extra { margin: 14px 0 0; padding: 12px 14px; border: 1px solid var(--line2); border-radius: 14px; font-size: 14px; }
.lx-extra div { display: flex; justify-content: space-between; gap: 12px; padding: 3px 0; color: var(--muted); } .lx-extra .tot { margin-top: 5px; padding-top: 9px; border-top: 1px solid var(--line); color: var(--text); font-size: 17px; font-weight: 700; }
.lx-price { display: block; margin-top: 4px; font-size: 13px; font-weight: 600; color: var(--text); } .lx-price.free { color: var(--ok); }
.lx-cab { position: fixed; inset: 0; z-index: 1600; display: flex; flex-direction: column; align-items: center; overflow: hidden auto; background: var(--bg); color: var(--text); padding: calc(16px + env(safe-area-inset-top)) 20px calc(16px + env(safe-area-inset-bottom)); animation: cfade .3s ease-out; }
.lx-cab::before { content: ""; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(85% 38% at 50% 27%, var(--t), transparent 75%); opacity: .3; }
.lx-cab > * { position: relative; width: 100%; max-width: 420px; flex: 0 0 auto; }
.lx-cab header { display: flex; align-items: center; justify-content: space-between; } .lx-cab h2 { margin: 0; font-size: 22px; }
.lx-cab .car { flex: 1 1 110px; min-height: 104px; overflow: visible; }
.lx-cab .car .opt { opacity: 0; transition: opacity .4s, transform .5s cubic-bezier(.2, .8, .2, 1); transform: translateX(-16px); } .lx-cab .car .opt.on { opacity: 1; transform: none; }
.lx-cab .car .wave path { fill: none; stroke: var(--t); stroke-width: 1.6; stroke-linecap: round; animation: lxpulse 1.8s ease-out infinite; } .lx-cab .car .wave path:nth-child(2) { animation-delay: .25s; } .lx-cab .car .wave path:nth-child(3) { animation-delay: .5s; }
@keyframes lxpulse { 0%, 100% { opacity: .1; } 40% { opacity: .95; } }
.lx-panel { height: 318px; display: flex; flex-direction: column; } .lx-panel > .in { flex: 1; display: flex; flex-direction: column; min-height: 0; animation: lxin .35s cubic-bezier(.2, .8, .2, 1); } @keyframes lxin { from { opacity: 0; transform: translateY(10px); } }
.lx-panel .lx-svc { border: 0; padding: 4px 0 8px; } .lx-panel .lx-price { display: inline; margin: 0 0 0 8px; }
.lx-vis { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; } .lx-vis svg.v { width: 100%; height: 100%; max-height: 190px; }
.lx-vis svg.v [data-line] { fill: none; stroke: var(--t); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.lx-panel .lx-opts { justify-content: center; padding: 8px 0 4px; }
.lx-eq { display: flex; align-items: center; gap: 4px; height: 120px; } .lx-eq i { width: 4px; border-radius: 3px; background: var(--t); height: calc(var(--h) * 1%); animation: lxeq var(--s) ease-in-out infinite alternate; animation-delay: var(--d); transition: height .5s; } @keyframes lxeq { from { transform: scaleY(.25); } } .lx-eq.off i { animation: none; }
.lx-scan { animation: lxscan 3s ease-in-out infinite alternate; } @keyframes lxscan { to { transform: translateY(92px); } }
.lx-bub circle { animation: lxbub 2.4s linear infinite; } @keyframes lxbub { to { transform: translateY(-80px); opacity: 0; } }
.lx-suit { position: relative; width: 100%; height: 100%; } .lx-suit .lx-man { width: 100%; height: 100%; -webkit-mask-image: radial-gradient(70% 90% at 50% 40%, #000 45%, transparent); mask-image: radial-gradient(70% 90% at 50% 40%, #000 45%, transparent); }
.lx-rail { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 10px 0 12px; max-width: 420px; } .lx-rail::-webkit-scrollbar { display: none; }
.lx-rail button { position: relative; flex: 0 0 86px; height: 62px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; padding: 0; border-radius: 14px; border: 1px solid var(--line); background: rgba(255, 255, 255, .03); color: var(--muted); font: inherit; font-size: 12px; white-space: nowrap; cursor: pointer; }
.lx-rail button[aria-selected="true"] { border-color: var(--t); color: var(--text); background: color-mix(in srgb, var(--t) 13%, transparent); }
.lx-rail button.has::after { content: ""; position: absolute; top: 7px; right: 8px; width: 7px; height: 7px; border-radius: 50%; background: var(--t); box-shadow: 0 0 8px var(--t); }
.lx-rail button:focus-visible { outline: 2px solid var(--text); outline-offset: -2px; }
.lx-cab input.miss { border-color: var(--bad); }
.lx-cab footer { display: flex; align-items: center; gap: 16px; } .lx-cab footer .btn { margin: 0; flex: 1; } .lx-sum { min-width: 92px; color: var(--muted); font-size: 13px; } .lx-sum strong { display: block; color: var(--text); font-size: 20px; line-height: 1.2; }
.lx-cab .air path { fill: none; stroke: var(--t); stroke-width: 1.6; stroke-linecap: round; stroke-dasharray: 16 34; animation: lxair 1.9s linear infinite; }
.lx-cab .air path:nth-child(2n) { animation-duration: 2.6s; stroke-dasharray: 9 41; } .lx-cab .air path:nth-child(3n) { animation-duration: 3.2s; }
@keyframes lxair { to { stroke-dashoffset: -100; } }
.lx-cab .breath { animation: lxbreath 3.6s ease-in-out infinite; } @keyframes lxbreath { 50% { opacity: .55; } }
.lx-dial { max-width: 250px !important; width: 100%; margin: 0 auto; touch-action: none; cursor: pointer; outline: none; border-radius: 50%; display: block; }
.lx-dial:focus-visible { box-shadow: 0 0 0 2px var(--text); }
.lx-dial .deg { fill: var(--text); font-size: 66px; font-weight: 200; letter-spacing: -.04em; } .lx-dial .feel { fill: var(--muted); font-size: 15px; }
.lx-step { display: flex; justify-content: center; gap: 0; justify-content: space-between !important; position: absolute; left: 0; right: 0; bottom: 6px; pointer-events: none; } .lx-step button { width: 52px; height: 52px; border-radius: 50%; border: 1px solid var(--line2); background: var(--card); color: var(--text); font-family: inherit; font-size: 28px; font-weight: 300; line-height: 1; cursor: pointer; pointer-events: auto; }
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
  box.innerHTML = `<svg class="lx-dial" viewBox="0 0 300 300" role="slider" tabindex="0" aria-valuemin="${T_MIN}" aria-valuemax="${T_MAX}" aria-label="${EN ? "Temperature" : "Température"}">
      <circle cx="150" cy="150" r="98" fill="var(--t)" opacity=".07"/><g data-ticks></g><circle data-knob r="11" fill="#fff" stroke="var(--t)" stroke-width="5"/>
      <text class="deg" x="150" y="166" text-anchor="middle" data-deg></text><text class="feel" x="150" y="195" text-anchor="middle" data-feel></text></svg>
    <div class="lx-step"><button data-d="-0.5" aria-label="${EN ? "Cooler" : "Plus frais"}">−</button><button data-d="0.5" aria-label="${EN ? "Warmer" : "Plus chaud"}">+</button></div>`;
  const $q = (x) => box.querySelector(x), dial = $q(".lx-dial");
  box.querySelector("[data-ticks]").innerHTML = Array.from({ length: N }, (_, k) => {
    const a = A0 + SPAN * k / (N - 1), big = k % 6 === 0, [x1, y1] = pt(a, big ? 112 : 117), [x2, y2] = pt(a, 130);
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke-width="${big ? 3 : 2}" stroke-linecap="round"/>`;
  }).join("");
  const ticks = [...box.querySelectorAll("[data-ticks] path")];
  const feel = () => d < 18.5 ? (EN ? "Icy fresh" : "Glacial") : d < 20.5 ? (EN ? "Fresh" : "Frais") : d < 22.5 ? (EN ? "Ideal" : "Idéal") : d < 24.5 ? (EN ? "Mild" : "Doux") : (EN ? "Warm cocoon" : "Cocon");
  const draw = () => {
    const f = (d - T_MIN) / (T_MAX - T_MIN), [kx, ky] = pt(A0 + SPAN * f, 121);
    ticks.forEach((p, k) => { const x = k / (N - 1); p.setAttribute("stroke", x <= f + .001 ? tempColor(T_MIN + x * (T_MAX - T_MIN)) : "#3a3a41"); });
    $q("[data-knob]").setAttribute("cx", kx); $q("[data-knob]").setAttribute("cy", ky);
    $q("[data-deg]").textContent = degTxt(d) + "°"; $q("[data-feel]").textContent = feel();
    dial.setAttribute("aria-valuenow", d); dial.setAttribute("aria-valuetext", `${degTxt(d)} °C, ${feel()}`);
  };
  const set = (x) => { x = Math.min(T_MAX, Math.max(T_MIN, Math.round(x * 2) / 2)); if (x === d) return; d = x; navigator.vibrate?.(6); draw(); onChange(d); };
  const aim = (e) => {
    const b = dial.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
    let a = (Math.atan2(y, x) * 180 / Math.PI - A0 + 720) % 360;
    if (a > SPAN) a = a > SPAN + 45 ? 0 : SPAN; // dans l'ouverture du bas : le bord le plus proche
    set(T_MIN + a / SPAN * (T_MAX - T_MIN));
  };
  let drag = false;
  dial.onpointerdown = (e) => {
    const b = dial.getBoundingClientRect(), dist = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / b.width;
    if (dist < .27) return; drag = true; dial.setPointerCapture(e.pointerId); aim(e);
  };
  dial.onpointermove = (e) => { if (drag) aim(e); };
  dial.onpointerup = dial.onpointercancel = () => { drag = false; };
  dial.onkeydown = (e) => { const k = { ArrowUp: .5, ArrowRight: .5, ArrowDown: -.5, ArrowLeft: -.5 }[e.key]; if (k) { e.preventDefault(); set(d + k); } };
  box.querySelectorAll("[data-d]").forEach((b) => b.onclick = () => set(d + +b.dataset.d));
  draw();
}

// ------------------------------------------------------------------ « Ma voiture sur mesure » : un visuel animé par option
const EQ = { Jazz: [62, .62], Classique: [88, 1.15], Lounge: [46, .95] };
const VISUALS = {
  son: (v) => { const [a, sp] = EQ[v] || [4, 1]; return `<div class="lx-eq ${EQ[v] ? "" : "off"}">${Array.from({ length: 33 }, (_, i) => `<i style="--h:${Math.max(3, Math.round(a * (.3 + .7 * Math.abs(Math.sin(i * 1.7) * Math.cos((i - 16) / 13)))))};--s:${(sp * (.7 + (i * 7 % 10) / 16)).toFixed(2)}s;--d:-${(i * 13 % 10) / 10}s"></i>`).join("")}</div>`; },
  dispo: (v) => { const n = parseInt(v) || 0; return `<svg class="v" viewBox="0 0 200 200">${Array.from({ length: 8 }, (_, i) => {
    const p = (deg) => { const a = (deg - 90) * Math.PI / 180; return `${(100 + 78 * Math.cos(a)).toFixed(1)} ${(100 + 78 * Math.sin(a)).toFixed(1)}`; };
    return `<path fill="none" stroke-width="9" stroke-linecap="round" stroke="${i < n ? "var(--t)" : "#2a2a30"}" d="M${p(i * 45 + 8)}A78 78 0 0 1 ${p(i * 45 + 37)}"/>`; }).join("")}
    <text x="100" y="${n ? 116 : 112}" text-anchor="middle" fill="var(--text)" font-size="${n ? 50 : 34}" font-weight="200">${n ? n + " h" : "–"}</text></svg>`; },
  commande: () => `<svg class="v" viewBox="0 0 340 110"><path fill="none" stroke="#3a3a41" stroke-width="2" d="M50 48C110 6 130 90 170 48S250 6 290 48"/><path fill="none" stroke="var(--t)" stroke-width="2.4" stroke-dasharray="14 200" stroke-linecap="round" d="M50 48C110 6 130 90 170 48S250 6 290 48">${CALM ? "" : '<animate attributeName="stroke-dashoffset" from="0" to="-214" dur="2.6s" repeatCount="indefinite"/>'}</path>
    ${[[50, EN ? "Your order" : "Commande"], [170, EN ? "You" : "Vous"], [290, EN ? "Destination" : "Destination"]].map(([x, l], i) => `<circle cx="${x}" cy="48" r="9" fill="var(--bg)" stroke="var(--t)" stroke-width="2.4"/>${i === 1 ? `<circle cx="${x}" cy="48" r="4" fill="var(--t)"/>` : ""}<text x="${x}" y="88" text-anchor="middle" fill="var(--text)" font-size="14">${l}</text>`).join("")}</svg>`,
  boisson: (v) => { const c = v === "Jus de fruits" ? "#ffa03c" : "#bfe0ff"; return `<svg class="v" viewBox="0 0 200 170"><defs><clipPath id="lxG"><path d="M66 14h68l-9 138H75z"/></clipPath><linearGradient id="lxL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity=".2"/></linearGradient></defs>
    <ellipse cx="100" cy="155" rx="52" ry="6" fill="${c}" opacity=".3"/><g clip-path="url(#lxG)">${v ? `<path fill="url(#lxL)" d="M50 50q25-7 50 0t50 0v110H50z">${CALM ? "" : '<animate attributeName="d" dur="3s" repeatCount="indefinite" values="M50 50q25-7 50 0t50 0v110H50z;M50 50q25 7 50 0t50 0v110H50z;M50 50q25-7 50 0t50 0v110H50z"/>'}</path>` : ""}
    ${v === "Eau gazeuse" ? `<g class="lx-bub" fill="#fff">${[82, 90, 97, 104, 111, 118].map((x, i) => `<circle cx="${x}" cy="${138 - i % 3 * 6}" r="${1.6 + i % 2}" style="animation-delay:-${i * .4}s"/>`).join("")}</g>` : ""}</g>
    <path fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linejoin="round" d="M66 14l9 138h50l9-138"/><path stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round" d="M78 34l5 84"/></svg>`; },
  bagages: () => `<svg class="v" viewBox="0 0 240 150"><ellipse cx="120" cy="138" rx="90" ry="7" fill="var(--t)" opacity=".25"/><g data-line><rect x="62" y="38" width="62" height="96" rx="9"/><path d="M80 38V16h26v22M78 54v64M93 54v64M108 54v64"/><rect x="134" y="66" width="46" height="68" rx="8"/><path d="M147 66V50h20v16M148 80v40M166 80v40"/></g><path class="lx-scan" stroke="var(--t)" stroke-width="2" opacity=".8" d="M48 40h144"/></svg>`,
  accueil: (v, name) => `<svg class="v" viewBox="0 0 280 150"><ellipse cx="140" cy="142" rx="80" ry="5" fill="var(--t)" opacity=".25"/><path stroke="#6c6c75" stroke-width="5" stroke-linecap="round" d="M140 100v38"/><rect x="32" y="16" width="216" height="86" rx="10" fill="#0c0c0e" stroke="var(--t)" stroke-width="2"/><text x="140" y="${name ? 58 : 66}" text-anchor="middle" fill="#fff" font-size="${name.length > 16 ? 18 : 24}" font-weight="500">${esc(name || (EN ? "Your name" : "Votre nom"))}</text>${name ? `<text x="140" y="82" text-anchor="middle" fill="#8d8d95" font-size="13">Transporteur</text>` : ""}</svg>`,
  costume: () => `<div class="lx-suit">${HERO}</div>`,
};
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;

function openCabin(name, onDone) {
  if (document.querySelector(".lx-cab")) return;
  const v = picks(); let cur = SERVICES[0];
  const el = document.createElement("div"); el.className = "lx-cab";
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", EN ? "My tailored car" : "Ma voiture sur mesure");
  const glass = "M116 69C140 47 166 38 205 38c43 0 68 11 94 32l-6 5H122z";
  el.innerHTML = `<header><h2>${EN ? "My tailored car" : "Ma voiture sur mesure"}</h2><button class="iconbtn" data-x aria-label="${t("close")}">${icon("x")}</button></header>
    <svg class="car" viewBox="-34 0 434 152" aria-hidden="true">
      <defs><clipPath id="lxGl"><path d="${glass}"/></clipPath><filter id="lxBl" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="9"/></filter>
        <linearGradient id="lxBody" x1="0" y1="30" x2="0" y2="125" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#34343a"/><stop offset=".5" stop-color="#17171a"/><stop offset="1" stop-color="#08080a"/></linearGradient></defs>
      <ellipse class="breath" cx="200" cy="133" rx="178" ry="9" fill="var(--t)" opacity=".75" filter="url(#lxBl)"/>
      <path class="breath" d="${glass}" fill="var(--t)" filter="url(#lxBl)" opacity=".9"/>
      <path fill="url(#lxBody)" stroke="var(--t)" stroke-width="1.4" stroke-linejoin="round" d="M14 108c-1-13 6-21 24-26 22-6 48-8 68-12 28-26 58-39 99-39 46 0 77 13 105 37 28 2 54 6 66 14 8 6 11 15 10 27l-6 9H346a29 29 0 0 0-58 0H124a29 29 0 0 0-58 0H22z"/>
      <path d="${glass}" fill="#0a0a0c"/><path d="${glass}" fill="var(--t)" opacity=".3"/>
      <g clip-path="url(#lxGl)"><path fill="#050506" opacity=".8" d="M158 80V59q0-7 7-7h5q7 0 7 7v21zM236 80V59q0-7 7-7h5q7 0 7 7v21z"/>
        <g class="air">${[46, 51, 56, 61, 66, 71].map((y, k) => `<path d="M112 ${y + 6}q28-${10 + k} 56-3t58-2 80 4"/>`).join("")}</g></g>
      <path fill="none" stroke="#0a0a0c" stroke-width="4" d="M206 37v40"/><path fill="none" stroke="#fff" stroke-opacity=".2" d="M206 78v44M116 78l-4 28M296 78l6 20M48 92c90-8 220-9 318-2"/>
      <path stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round" d="M182 87h13M274 87h13"/>
      <path fill="#fff" d="M366 84c8 3 13 7 15 13l-17-4z"/><path fill="#ff4d4d" d="M22 92l18-6 2 5-22 7z"/>
      ${[95, 317].map((x) => `<circle cx="${x}" cy="118" r="23" fill="#060607" stroke="#4a4a52" stroke-width="2"/><circle cx="${x}" cy="118" r="15" fill="none" stroke="#a9a9b2" stroke-width="1.4"/>${[0, 36, 72, 108, 144].map((a) => `<path d="M${x - 14} 118h28" stroke="#85858e" stroke-width="1.6" transform="rotate(${a} ${x} 118)"/>`).join("")}<circle cx="${x}" cy="118" r="3.5" fill="#d8d8de"/>`).join("")}
      <g class="wave opt" data-c="son"><path d="M192 27q13-9 26 0"/><path d="M182 18q23-15 46 0"/><path d="M172 9q33-20 66 0"/></g>
      <g class="opt" data-c="bagages" fill="#17171a" stroke="var(--t)" stroke-width="1.5"><path d="M-22 104v-8h9v8M-6 112v-6h7v6" fill="none"/><rect x="-28" y="104" width="21" height="36" rx="4"/><rect x="-10" y="112" width="16" height="28" rx="3"/><path d="M-22 110v24M-13 110v24M-2 117v18" stroke-opacity=".5"/></g>
      <g class="opt" data-c="commande" fill="none" stroke="#fff" stroke-width="1.6"><path fill="#17171a" d="M240 62h15l2 16h-19z"/><path d="M243.5 62v-3a4 4 0 0 1 8 0v3"/></g>
      <g class="opt" data-c="boisson" fill="none" stroke="#fff" stroke-width="1.6"><path fill="var(--t)" fill-opacity=".5" d="M217 63h9l-1.5 14h-6z"/></g>
    </svg>
    <div class="lx-panel"></div>
    <div class="lx-rail" role="tablist">${SERVICES.map((s) => `<button type="button" role="tab" data-s="${s.id}">${s.ic}${s.tab}</button>`).join("")}</div>
    <footer><div class="lx-sum" aria-live="polite"></div><button class="btn" data-ok>${EN ? "Confirm" : "Valider"}</button></footer>`;
  const $q = (x) => el.querySelector(x), panel = $q(".lx-panel");
  const first = (s) => s.climate ? "21 °C" : s.opts ? s.opts[0][0] : "";
  // tout ce qui dépend des choix, sans redessiner le panneau (le cadran garde le doigt)
  const sync = () => {
    el.style.setProperty("--t", tempColor(num(v.clim) || 21));
    el.querySelectorAll("[data-c]").forEach((g) => g.classList.toggle("on", g.dataset.c in v && v[g.dataset.c] !== "Silence"));
    el.querySelectorAll("[data-s]").forEach((b) => { const s = b.dataset.s; b.setAttribute("aria-selected", s === cur.id); b.classList.toggle("has", s in v); });
    const n = totalOf(v), c = Object.keys(v).length, min = cur.opts ? Math.min(...cur.opts.map((o) => o[2] || 0)) : 0;
    $q(".lx-sum").innerHTML = `${c} option${c > 1 ? "s" : ""}<strong>${n ? "+" + eur(n) : c ? (EN ? "Free" : "Offert") : "0 €"}</strong>`;
    panel.querySelector(".lx-svc").setAttribute("aria-checked", cur.id in v);
    panel.querySelector("[data-price]").innerHTML = !(cur.id in v) && min ? `<b class="lx-price">${EN ? "from" : "dès"} ${eur(min)}</b>` : priceTag(priceOf(cur, v[cur.id]));
    panel.querySelectorAll("[data-o]").forEach((b) => b.setAttribute("aria-pressed", v[cur.id] === b.dataset.o));
  };
  const visual = () => { const b = panel.querySelector(".lx-vis"); if (!cur.climate) b.innerHTML = VISUALS[cur.id](v[cur.id], name || ""); };
  const show = (s) => {
    cur = s;
    panel.innerHTML = `<div class="in"><button type="button" class="lx-svc" role="checkbox"><span class="grow"><strong>${s.name}<span data-price></span></strong><small>${s.desc}</small></span><span class="tick">${icon("check")}</span></button>
      <div class="lx-vis"></div>
      ${s.opts ? `<div class="lx-opts">${s.opts.map(([k]) => `<button type="button" data-o="${esc(k)}">${esc(optLabel(s, k))}${priceOf(s, k) ? " · +" + eur(priceOf(s, k)) : ""}</button>`).join("")}</div>` : ""}
      ${s.ask ? `<input data-ask maxlength="120" autocomplete="off" placeholder="${esc(s.ask)}" aria-label="${esc(s.ask)}" value="${esc(v[s.id] || "")}">` : ""}</div>`;
    const ask = panel.querySelector("[data-ask]");
    panel.querySelector(".lx-svc").onclick = () => { if (s.id in v) delete v[s.id]; else v[s.id] = first(s) || ask?.value.trim() || ""; if (s.climate) dial(); visual(); sync(); };
    panel.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => { v[s.id] = b.dataset.o; navigator.vibrate?.(6); visual(); sync(); });
    if (ask) ask.oninput = () => { v[s.id] = ask.value.trim(); ask.classList.remove("miss"); sync(); };
    const dial = () => climateDial(panel.querySelector(".lx-vis"), num(v.clim) || 21, (d) => { v.clim = `${String(d).replace(".", ",")} °C`; sync(); });
    if (s.climate) dial();
    visual(); sync();
  };
  const go = (id) => { show(SERVICES.find((x) => x.id === id)); const b = $q(`[data-s="${id}"]`), rail = b.parentNode; rail.scrollTo({ left: b.offsetLeft - rail.clientWidth / 2 + 43, behavior: CALM ? "auto" : "smooth" }); };
  el.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => go(b.dataset.s));
  const close = closable(() => el.remove());
  $q("[data-x]").onclick = close;
  $q("[data-ok]").onclick = () => {
    // une commande sans adresse est inutilisable pour le chauffeur
    if ("commande" in v && !v.commande) { go("commande"); const i = $q("[data-ask]"); i.classList.add("miss"); i.focus(); toast(EN ? "Tell us where to collect your order." : "Indiquez où récupérer votre commande.", true); return; }
    savePicks(v); close(); onDone?.();
  };
  show(cur); document.body.appendChild(el); $q("[data-x]").focus({ preventScroll: true });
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
    else if (k === "services") openCabin(name, applyServices);
    else if (k === "help") location.href = "legal.html#aide";
    else if (k === "lang") { toggleLang(); location.reload(); }
    else if (k === "logout") { await sb.auth.signOut(); location.reload(); }
    else tab(k)?.click();
  };
  function applyServices() {
    const slot = q("#svcSlot"); if (!slot) return;
    slot.innerHTML = servicesRow();
    q("#svcBtn").onclick = () => openCabin(name, applyServices);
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
      q("#svcBtn").onclick = () => openCabin(name, applyServices);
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
