// Transporteur VTC — menu « prestige » : chauffeur en costume, navigation épurée, services à la demande.
// Client : bouton menu dans l'en-tête et ligne « Services » dans la réservation. Les services choisis partent dans la
// note de la course (champ #notes, masqué par ride-extras.js) : le chauffeur les lit sur la demande et pendant la course.
// Chauffeur : le menu latéral existant reçoit la même présentation, plus la page « Tenue et service ».
import { sb, lang, t, esc, icon, toast, euro, toggleLang, currentProfile } from "./core.js";
import { MODELS, loadCar } from "./car-models.js";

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
  { id: "accueil", price: 10, note: "Accueil hôtel ou aéroport avec pancarte", name: EN ? "Hotel or airport welcome" : "Accueil hôtel ou aéroport",
    desc: EN ? "At reception or arrivals, with your name on a sign." : "À la réception ou aux arrivées, avec une pancarte à votre nom.",
    ic: S('<path d="M4 18h16M5.5 18a6.5 6.5 0 0 1 13 0M12 11.5V8.5M10 8.5h4M3 21h18"/>') },
];

// ------------------------------------------------------------------ musique du client
// Pas de connexion au compte Spotify, Deezer… : ces services ne l'ouvrent pas aux petites applis. Le client partage un lien
// (le chauffeur l'ouvre dans sa propre appli) ou met sa musique lui-même en Bluetooth. Seuls ces sites sont acceptés.
const PHONE = "Téléphone du client en Bluetooth";
const MUSIC = [[/^open\.spotify\.com$|^spotify\.link$/, "Spotify"], [/^(geo\.)?music\.apple\.com$/, "Apple Music"], [/^(www\.)?deezer\.com$|^link\.deezer\.com$|^deezer\.page\.link$/, "Deezer"],
  [/^music\.youtube\.com$|^(www\.|m\.)?youtube\.com$|^youtu\.be$/, "YouTube"], [/^(www\.|on\.|m\.)?soundcloud\.com$/, "SoundCloud"], [/^(www\.|listen\.)?tidal\.com$/, "Tidal"]];
/** Trouve un lien de musique autorisé dans un texte collé → { url, app }, ou null. */
function musicLink(text) {
  for (const raw of String(text || "").match(/https:\/\/[^\s<>"']+/g) || []) {
    try {
      const u = new URL(raw.replace(/[).,;]+$/, "")), app = MUSIC.find(([re]) => re.test(u.hostname))?.[1];
      if (!app || u.protocol !== "https:" || u.username || u.port) continue;
      const keep = new URLSearchParams(); for (const k of ["list", "v"]) if (app === "YouTube" && u.searchParams.get(k)) keep.set(k, u.searchParams.get(k));
      if (app === "Apple Music" && u.searchParams.get("i")) keep.set("i", u.searchParams.get("i"));
      const url = u.origin + u.pathname.replace(/[();]/g, encodeURIComponent) + (keep.size ? "?" + keep : "");
      if (u.pathname.length > 1 && url.length <= 160) return { url, app };
    } catch { /* lien illisible */ }
  }
  return null;
}
const listenBtn = (m) => `<a class="lx-listen" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${EN ? `Open in ${m.app}` : `Ouvrir dans ${m.app}`}</a>`;
const HOW = EN ? "In Spotify, Deezer or Apple Music: Share, then Copy link." : "Dans Spotify, Deezer ou Apple Music : Partager, puis Copier le lien.";

const KEY = "services2";
/** { id: précision } ; la précision est vide quand il n'y en a pas. */
function picks() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => SERVICES.some((s) => s.id === k))) : {}; } catch { return {}; }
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
const INCLUDED = EN ? "Always included: a driver in a suit." : "Toujours inclus : un chauffeur en costume.";
const DRIVER = /chauffeur/.test(location.pathname);
/** Relit la note d'une course → { sum, items: [{ s, name, detail, price }] }, ou null si elle ne contient pas de choix. */
function parseNote(text) {
  const m = String(text || "").match(/^(?:SUPPLÉMENT À ENCAISSER : (\d+) €\. )?Services : (.+)$/s); if (!m) return null;
  return { sum: +(m[1] || 0), items: m[2].split(" ; ").map((x) => {
    const [, note, detail, price] = x.match(/^(.*?)(?: \((.*)\))?(?: \+(\d+) €)?$/s), s = SERVICES.find((o) => o.note === note);
    return { s, name: s?.name || note, detail: s ? optLabel(s, detail || "") : detail || "", price: +(price || 0) };
  }) };
}
/** Choix du client en évidence : une tuile par réglage. */
function recapTiles(items) {
  // nombre impair de petites tuiles : la dernière prend toute la largeur, sans trou dans la grille
  const small = items.filter((x) => !x.s?.ask), last = small.length % 2 ? small.at(-1) : null;
  items = [...small, ...items.filter((x) => x.s?.ask)];
  return `<div class="lx-tiles">${items.map((x) => { const { s, name, price } = x, m = s?.id === "son" ? musicLink(x.detail) : null;
    const detail = m ? `Playlist ${m.app}` : x.detail === PHONE && !DRIVER ? (EN ? "My phone" : "Mon téléphone") : x.detail; return `<div class="${s?.ask || x === last ? "wide" : ""}"${s?.climate ? ` style="--t:${tempColor(num(detail) || 21)}" data-hot` : ""}>${s?.ic || icon("star")}<span><small>${esc(name)}</small><span class="val"><strong>${esc(detail || (EN ? "Planned" : "Prévu"))}</strong>${price ? `<b>+${eur(price)}</b>` : ""}</span>${m && DRIVER ? listenBtn(m) : ""}</span></div>`; }).join("")}</div>`;
}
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
/* pas de zoom ni de sélection quand on appuie vite plusieurs fois (iPhone) ; le zoom à deux doigts reste possible */
button, a, label, select, .vehicle, .list-row { touch-action: manipulation; }
.lx-cab, .lx-cab *:not(input) { touch-action: manipulation; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
.lx-cab .lx-dial, .lx-cab .lx-dial * { touch-action: none; } .lx-cab .car, .lx-cab .car * { touch-action: pan-y; } .lx-cab .lx-list, .lx-cab .lx-list *:not(input) { touch-action: pan-y; }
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
.lx-cab header small { display: block; color: #8d8d95; font-size: 13px; }
.lx-cab .car { flex: 1 1 130px; min-height: 126px; display: flex; align-items: center; justify-content: center; touch-action: pan-y; }
.lx-cab .car .ph { position: relative; width: min(100%, 390px); aspect-ratio: 1040 / 492; margin-top: 14px; }
.lx-cab .car .ph > * { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; }
.lx-cab .car .ph::before { content: ""; position: absolute; left: 3%; right: 1%; bottom: -7%; height: 34%; border-radius: 50%; background: radial-gradient(closest-side, #000 35%, transparent); opacity: .9; }
.lx-cab .car .base { animation: lxrim 1.1s ease-out both; }
.lx-cab .car .led { animation: lxled 1.7s .35s both; mix-blend-mode: screen; }
.lx-cab .car .tint { background: linear-gradient(180deg, var(--t), transparent 62%); mix-blend-mode: overlay; opacity: .55; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; transition: opacity .6s; }
.lx-cab .car .mirror { top: 91%; transform: scaleY(-1); opacity: .2; filter: blur(3px); -webkit-mask-image: linear-gradient(transparent 62%, #000); mask-image: linear-gradient(transparent 62%, #000); }
.lx-models { display: flex; justify-content: center; gap: 22px; } .lx-models button { min-height: 40px; padding: 0 4px; background: none; border: 0; color: #85858e; font: inherit; font-size: 13px; cursor: pointer; } .lx-models button[aria-pressed="true"] { color: #fff; text-decoration: underline; text-decoration-color: var(--t); text-underline-offset: 7px; }
@keyframes lxled { 0% { opacity: 0; } 12% { opacity: .9; } 20%, 34% { opacity: .15; } 100% { opacity: 1; } } @keyframes lxrim { from { opacity: 0; } }
.lx-panel { height: 296px; } .lx-panel > .in { height: 100%; display: flex; flex-direction: column; align-items: center; animation: lxrim .5s ease-out; }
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
@media (max-height: 700px) { .lx-panel { height: 256px; } .lx-models button { min-height: 32px; } .lx-tabs { padding: 8px 0 10px; } .lx-cab .car { min-height: 118px; } .lx-dial { max-width: 226px; } .lx-stage canvas { height: 130px; } .lx-ring { width: 150px; height: 150px; } }
.lx-pick { width: 100%; display: flex; align-items: center; gap: 12px; margin-top: 14px; padding: 13px 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--bg2); color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.lx-pick .grow { flex: 1; min-width: 0; } .lx-pick small { display: block; color: var(--muted); font-size: 13px; line-height: 1.35; }
.lx-pick.full { display: block; padding: 16px 14px 14px; border-color: var(--line2); background: linear-gradient(180deg, var(--card2), var(--bg2)); } .lx-pick .hd, .lx-pick .ft { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; } .lx-pick .hd .grow { font-size: 17px; font-weight: 600; } .lx-pick em { font-style: normal; font-size: 14px; color: var(--muted); text-decoration: underline; text-underline-offset: 4px; } .lx-pick .ft { margin-top: 12px; color: var(--muted); font-size: 13px; } .lx-pick .ft strong { color: var(--text); font-size: 17px; }
.lx-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.lx-tiles > div { position: relative; display: flex; align-items: flex-start; gap: 10px; min-height: 64px; padding: 11px 12px; border-radius: 13px; background: rgba(255, 255, 255, .055); color: var(--text); } .lx-tiles > .wide { grid-column: 1 / -1; }
.lx-tiles > [data-hot] { background: linear-gradient(120deg, color-mix(in srgb, var(--t) 30%, transparent), rgba(255, 255, 255, .05) 80%); }
.lx-tiles svg.i { width: 20px; height: 20px; margin-top: 2px; stroke-width: 1.5; } .lx-tiles span { flex: 1; min-width: 0; } .lx-tiles small { display: block; color: #a2a2ab; font-size: 12px; line-height: 1.3; } .lx-tiles strong { display: block; margin-top: 2px; font-size: 16px; font-weight: 600; line-height: 1.25; overflow-wrap: anywhere; } .lx-tiles .val { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; } .lx-tiles b { color: #c9c9d0; font-size: 13px; font-weight: 600; white-space: nowrap; }
.lx-recap { padding: 14px 0; border-top: 1px solid var(--line); } .lx-recap h3 { margin: 0; font-size: 16px; font-weight: 600; }
.lx-due { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 10px; padding: 12px 14px; border-radius: 13px; background: #f5f5f7; color: #0a0a0b; font-size: 15px; font-weight: 600; } .lx-due strong { font-size: 20px; }
.lx-mine { display: flex; width: 100%; gap: 8px; margin-top: 12px; } .lx-mine button { flex: 1; min-height: 44px; padding: 0 8px; border: 1px solid rgba(255, 255, 255, .16); border-radius: 12px; background: rgba(255, 255, 255, .05); color: #d8d8de; font: inherit; font-size: 14px; cursor: pointer; transition: background .3s, border-color .3s; } .lx-mine button[aria-pressed="true"] { border-color: var(--t); color: #fff; background: color-mix(in srgb, var(--t) 22%, transparent); }
.lx-how { width: 100%; } .lx-how p { margin: 8px 0 0; color: #a2a2ab; font-size: 13px; line-height: 1.35; text-align: center; } .lx-how input { margin-top: 10px; background: rgba(255, 255, 255, .07); border-color: transparent; }
.lx-panel .mine .lx-line { display: none; } .lx-panel .mine .lx-stage { min-height: 40px; } .lx-stage { overflow: hidden; }
.lx-listen { display: flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 10px; padding: 0 14px; border-radius: 12px; background: #f5f5f7; color: #0a0a0b; font-size: 14px; font-weight: 600; text-decoration: none; }
.lx-live { width: 100%; min-height: 48px; margin-top: 10px; border: 1px solid var(--line2); border-radius: 13px; background: rgba(255, 255, 255, .05); color: var(--text); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; }
.lx-incl { margin: 14px 0 0; color: #a2a2ab; font-size: 14px; }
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
      float g=exp(-abs(y+.19)*17.)*exp(-x*x*4.);
      float low=exp(-max(-y-.2,0.)*3.4);
      vec3 k=vec3(.016,.016,.019)+c*(m*(.13+silk*(.70+e*.35))+g*(.13+.16*w))*low;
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

/** Filtre de lueur partagé par le cadran et l'anneau. */
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lxSoft" filterUnits="userSpaceOnUse" x="-60" y="-60" width="520" height="420"><feGaussianBlur stdDeviation="5"/></filter></svg>`;

const TABS = [["clim", EN ? "Climate" : "Climat"], ["son", EN ? "Sound" : "Ambiance"], ["dispo", EN ? "On call" : "À disposition"], ["services", "Services"]];
const LIST = ["commande", "boisson", "bagages", "accueil"];

function openCabin(onDone) {
  if (document.querySelector(".lx-cab")) return;
  const v = picks(), by = (id) => SERVICES.find((s) => s.id === id); let tab;
  const st = { c: [1, 1, 1], e: 0, mood: "Silence" };
  const el = document.createElement("div"); el.className = "lx-cab";
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", EN ? "My tailored car" : "Ma voiture sur mesure");
  el.innerHTML = `<canvas class="fog"></canvas><header><div><h2>${EN ? "My tailored car" : "Ma voiture sur mesure"}</h2><small>${EN ? "Model depends on the available driver" : "Modèle selon le chauffeur disponible"}</small></div><button class="iconbtn" data-x aria-label="${t("close")}">${icon("x")}</button></header>
    ${DEFS}<div class="car"><div class="ph"></div></div>
    <div class="lx-models">${MODELS.map((m) => `<button type="button" data-m="${m.key}">${m.name.replace(/^(Mercedes|Renault) /, "")}</button>`).join("")}</div><div class="lx-panel"></div>
    <div class="lx-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}">${l}</button>`).join("")}</div>
    <footer><div class="lx-sum" aria-live="polite"></div><button class="btn" data-ok>${EN ? "Confirm" : "Valider"}</button></footer>`;
  const $q = (x) => el.querySelector(x), panel = $q(".lx-panel");
  const choice = (s) => `<div class="lx-choice">${s.opts.map(([k]) => `<button type="button" data-for="${s.id}" data-o="${esc(k)}">${esc(optLabel(s, k))}${s.opts.some((o) => o[2]) ? `<small>${priceOf(s, k) ? "+" + eur(priceOf(s, k)) : EN ? "free" : "offert"}</small>` : ""}</button>`).join("")}</div>`;
  // ce qui dépend des choix, sans redessiner le panneau (le cadran garde le doigt)
  const sync = () => {
    const c = tempColor(num(v.clim) || 21); el.style.setProperty("--t", c);
    st.c = c.match(/\d+/g).map((x) => x / 255); st.mood = MOOD[v.son] ? v.son : v.son ? "Jazz" : "Silence"; st.e = MOOD[st.mood][0];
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
  // « Ma musique » : lien de playlist ou téléphone du client
  const MINE = `<div class="lx-mine"><button type="button" data-mine="link">${EN ? "My playlist" : "Ma playlist"}</button><button type="button" data-mine="phone">${EN ? "My phone" : "Mon téléphone"}</button></div><div class="lx-how"></div>`;
  let linking = false;
  const myMusic = () => {
    const how = panel.querySelector(".lx-how"), link = musicLink(v.son);
    const mark = () => panel.querySelectorAll("[data-mine]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mine === "phone" ? v.son === PHONE : linking || !!musicLink(v.son)));
    panel.querySelector(".in").classList.toggle("mine", linking || !!link || v.son === PHONE);
    if (linking || link) {
      how.innerHTML = `<input data-link inputmode="url" autocomplete="off" maxlength="600" placeholder="${EN ? "Paste your playlist link" : "Collez le lien de votre playlist"}" aria-label="${EN ? "Playlist link" : "Lien de la playlist"}" value="${esc(link?.url || "")}"><p></p>`;
      const i = how.querySelector("input"), msg = how.querySelector("p");
      const read = () => { const m = musicLink(i.value); i.classList.toggle("miss", !!i.value.trim() && !m); msg.textContent = m ? (EN ? `${m.app} link ready. Your driver starts it before you get in.` : `Lien ${m.app} prêt. Le chauffeur le lance avant votre montée.`) : i.value.trim() ? (EN ? "Link not recognised. " : "Lien non reconnu. ") + HOW : HOW; return m; };
      i.oninput = () => { const m = read(); if (m) v.son = m.url; else delete v.son; sync(); mark(); };
      read();
    } else how.innerHTML = v.son === PHONE ? `<p>${EN ? "On board, connect your phone to the car and play what you like." : "À bord, connectez votre téléphone à la voiture et mettez ce que vous voulez."}</p>` : "";
    mark();
    panel.querySelectorAll("[data-mine]").forEach((b) => b.onclick = () => {
      const on = b.getAttribute("aria-pressed") === "true"; linking = !on && b.dataset.mine === "link";
      if (on || linking) delete v.son; else v.son = PHONE;
      sync(); myMusic(); if (linking) panel.querySelector("[data-link]").focus();
    });
  };
  const show = (k) => {
    tab = k; linking = false; const s = by(k);
    panel.innerHTML = `<div class="in">${k === "services" ? `<div class="lx-list">${LIST.map((x) => row(by(x))).join("")}<p class="lx-incl">${INCLUDED}</p></div>`
      : `<div class="lx-stage">${k === "son" ? "<canvas></canvas>" : k === "dispo" ? RING : ""}</div>${s.opts ? `<p class="lx-line">${s.desc}</p>${choice(s)}` : ""}${k === "son" ? MINE : ""}`}</div>`;
    if (k === "son") myMusic();
    if (k === "clim") climateDial(panel.querySelector(".lx-stage"), num(v.clim) || 21, (d) => { v.clim = `${String(d).replace(".", ",")} °C`; sync(); });
    if (k === "dispo") panel.offsetWidth; // l'anneau part de zéro
    panel.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => {
      const id = b.dataset.for;
      if (v[id] === b.dataset.o && !LIST.includes(id)) delete v[id]; else v[id] = b.dataset.o; // retoucher le même choix l'enlève
      navigator.vibrate?.(6); sync(); if (id === "son") { linking = false; myMusic(); }
    });
    const ask = panel.querySelector("[data-ask]");
    panel.querySelectorAll(".lx-svc").forEach((b) => b.onclick = () => { const s = by(b.parentNode.dataset.s); if (s.id in v) delete v[s.id]; else v[s.id] = s.opts?.[0][0] || (s.ask && ask.value.replace(/;/g, ",").trim()) || ""; sync(); });
    if (ask) ask.oninput = () => { v.commande = ask.value.replace(/;/g, ",").trim(); ask.classList.remove("miss"); };
    sync();
    if (k === "son") ribbons(panel.querySelector("canvas"), st);
  };
  el.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => show(b.dataset.tab));
  // vraies photos : on passe d'un modèle à l'autre, les phares s'allument
  let shown = null;
  const showCar = async (key) => {
    shown = key;
    el.querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.m === key));
    const c = await loadCar(key).catch(() => null); if (!c || shown !== key) return;
    const m = MODELS.find((x) => x.key === key), box = $q(".car .ph");
    box.innerHTML = `<img class="base" src="${c.photo}" alt="${m.name}"><i class="tint" style="-webkit-mask-image:url(${c.photo});mask-image:url(${c.photo})"></i><img class="led" src="${c.on}" alt=""><img class="mirror" src="${c.photo}" alt="">`;
  };
  el.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => showCar(b.dataset.m));
  let x0 = null; const car = $q(".car");
  car.onpointerdown = (e) => { x0 = e.clientX; };
  car.onpointerup = (e) => { if (x0 == null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) < 40) return; const i = MODELS.findIndex((m) => m.key === shown); showCar(MODELS[(i + (d < 0 ? 1 : MODELS.length - 1)) % MODELS.length].key); };
  el.addEventListener("dblclick", (e) => e.preventDefault());
  const close = closable(() => el.remove());
  $q("[data-x]").onclick = close;
  $q("[data-ok]").onclick = () => {
    const pasted = $q("[data-link]");
    if (pasted?.value.trim() && !musicLink(pasted.value)) { pasted.classList.add("miss"); pasted.focus(); toast(EN ? "This music link is not recognised." : "Ce lien de musique n'est pas reconnu.", true); return; }
    // une commande sans adresse est inutilisable pour le chauffeur
    if ("commande" in v && !v.commande) { show("services"); const i = $q("[data-ask]"); i.classList.add("miss"); i.focus(); toast(EN ? "Tell us where to collect your order." : "Indiquez où récupérer votre commande.", true); return; }
    savePicks(v); close(); onDone?.();
  };
  document.body.appendChild(el); show("clim"); showCar(MODELS[0].key); fog($q(".fog"), st); $q("[data-x]").focus({ preventScroll: true });
}
/** Ligne « Services » du formulaire de réservation. */
function servicesRow() {
  const c = chosenServices(), title = EN ? "My tailored car" : "Ma voiture sur mesure", sum = totalOf(picks());
  if (!c.length) return `<button type="button" class="lx-pick" id="svcBtn">${icon("sliders")}<span class="grow">${title}<small>${EN ? "Temperature, music, drinks, services" : "Température, musique, boissons, services"}</small></span><span class="chev">${icon("chevR")}</span></button>`;
  return `<button type="button" class="lx-pick full" id="svcBtn"><span class="hd"><span class="grow">${title}</span><em>${EN ? "Edit" : "Modifier"}</em></span>
    ${recapTiles(c.map((s) => ({ s, name: s.name, detail: optLabel(s, s.detail), price: priceOf(s, s.detail) })))}
    <span class="ft"><span>${INCLUDED}</span>${sum ? `<strong>+${eur(sum)}</strong>` : ""}</span></button>`;
}

const recapHtml = (p, title, due) => `<div class="lx-recap"><h3>${title}</h3>${recapTiles(p.items)}${p.sum ? `<div class="lx-due"><span>${due}</span><strong>${eur(p.sum)}</strong></div>` : ""}</div>`;

// ------------------------------------------------------------------ espace chauffeur
function openStandards() {
  const m = document.createElement("div"); m.className = "modal";
  m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div><h2 style="margin:0 0 4px;font-size:22px">${EN ? "Dress and service" : "Tenue et service"}</h2>
    <p class="muted" style="margin:0 0 6px">${EN ? "Suit, white shirt and tie on every ride. Clients can also request the services below. Their choices appear on the ride. Collect the supplement shown there, on top of the fare." : "Costume, chemise blanche et cravate à chaque course. Le client peut aussi demander les services ci-dessous. Ses choix s'affichent sur la course. Encaissez le supplément indiqué, en plus de la course."}</p>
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
  // messagerie : un lien de musique envoyé par le client devient un bouton
  new MutationObserver(() => document.querySelectorAll(".chat .bubble:not(.me):not([data-m])").forEach((b) => {
    b.dataset.m = "1"; const m = musicLink(b.firstChild?.textContent); if (!m) return;
    b.firstChild.textContent = EN ? `The client's music, on ${m.app}` : `La musique du client, sur ${m.app}`; b.firstChild.after(Object.assign(document.createElement("div"), { innerHTML: listenBtn(m) }));
  })).observe(document.body, { childList: true, subtree: true });
  // demande et course : la note devient des tuiles lisibles d'un coup d'œil, avec le supplément à encaisser
  new MutationObserver(() => document.querySelectorAll("#overlay .kv > span:last-child, #overlay p.muted, #app .kv > span:last-child").forEach((n) => {
    const p = parseNote(n.textContent.replace(/^📝\s*/, "")); if (!p) return;
    (n.matches("p") ? n : n.parentNode).outerHTML = recapHtml(p, EN ? "Client's choices" : "Les choix du client", EN ? "Supplement to collect" : "Supplément à encaisser");
  })).observe(document.body, { childList: true, subtree: true });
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
  // pendant la course : le client retrouve ses choix (relus dans la réservation)
  let ride = null;
  const rideInfo = () => { if (!ride || Date.now() - ride.at > 60e3) ride = { at: Date.now(), p: (async () => {
    const { data: { session } } = await sb.auth.getSession(); if (!session) return null;
    const { data } = await sb.from("bookings").select("id, notes").eq("client_user_id", session.user.id).in("status", ["REQUESTED", "ACCEPTED", "DRIVER_ARRIVING", "IN_PROGRESS"]).order("created_at", { ascending: false }).limit(1);
    return data?.[0] ? { id: data[0].id, note: parseNote(data[0].notes) } : null;
  })().catch(() => null) }; return ride.p; };
  /** Musique en direct : le lien part dans la messagerie de la course, le chauffeur a un bouton pour l'ouvrir. */
  function sendMusic(id) {
    const m = document.createElement("div"); m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.innerHTML = `<div><h2 style="margin:0 0 6px;font-size:22px">${EN ? "Play my music" : "Mettre ma musique"}</h2><p class="muted" style="margin:0 0 12px">${HOW}</p>
      <input data-link inputmode="url" autocomplete="off" maxlength="600" placeholder="${EN ? "Paste a song or playlist link" : "Collez le lien d'un titre ou d'une playlist"}" aria-label="${EN ? "Music link" : "Lien de la musique"}">
      <button class="btn" data-send>${EN ? "Send to the driver" : "Envoyer au chauffeur"}</button>
      <p class="muted" style="margin:14px 0 0">${EN ? "Or connect your phone to the car by Bluetooth and choose your songs live." : "Ou connectez votre téléphone à la voiture en Bluetooth et choisissez vos titres en direct."}</p><button class="btn secondary" data-no>${t("close")}</button></div>`;
    const close = closable(() => m.remove()), i = m.querySelector("[data-link]"), b = m.querySelector("[data-send]");
    m.onclick = (e) => { if (e.target === m) close(); }; m.querySelector("[data-no]").onclick = close;
    b.onclick = async () => {
      const l = musicLink(i.value); if (!l) { i.focus(); toast(EN ? "This music link is not recognised." : "Ce lien de musique n'est pas reconnu.", true); return; }
      b.disabled = true; const { error } = await sb.from("messages").insert({ booking_id: id, body: `Ma musique : ${l.url}` }); b.disabled = false;
      if (error) { toast(EN ? "Not sent. Try again in a moment." : "Non envoyé. Réessayez dans un instant.", true); return; }
      close(); toast(EN ? "Music sent to your driver" : "Musique envoyée au chauffeur");
    };
    document.body.appendChild(m); i.focus();
  }
  new MutationObserver(async () => {
    if (!q("#tMap")) { ride = null; return; }
    if (!q("#tPanel .kv") || q("#tPanel .lx-recap")) return;
    const x = await rideInfo(), kv = q("#tPanel .kv"), live = q("#tPanel #chatBtn"); if (!x || !kv || q("#tPanel .lx-recap") || (!x.note && !live)) return;
    const box = document.createElement("div"); box.innerHTML = x.note ? recapHtml(x.note, EN ? "Your tailored car" : "Votre voiture sur mesure", EN ? "Options, paid to the driver" : "Options, à régler au chauffeur") : '<div class="lx-recap"></div>';
    const recap = box.firstElementChild;
    if (live) { const b = document.createElement("button"); b.type = "button"; b.className = "lx-live"; b.textContent = EN ? "Play my music" : "Mettre ma musique"; b.onclick = () => sendMusic(x.id); recap.append(b); }
    kv.before(recap);
  }).observe(q("#overlay"), { childList: true, subtree: true });
  const mo = new MutationObserver(() => { install(); notices(); });
  for (const id of ["#top", "#app", "#tabbar"]) mo.observe(q(id), { childList: true, subtree: id === "#app", attributes: id === "#tabbar", attributeFilter: id === "#tabbar" ? ["class"] : undefined });
  install();
}
