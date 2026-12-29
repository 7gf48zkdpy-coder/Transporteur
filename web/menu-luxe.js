// Transporteur VTC — menu « prestige » : chauffeur en costume, navigation épurée, services à la demande.
// Client : bouton menu dans l'en-tête et ligne « Services » dans la réservation. Les services choisis partent dans la
// note de la course (champ #notes, masqué par ride-extras.js) : le chauffeur les lit sur la demande et pendant la course.
// Chauffeur : le menu latéral existant reçoit la même présentation, plus la page « Tenue et service ».
import { sb, lang, t, esc, icon, toggleLang, currentProfile } from "./core.js";

const EN = lang === "en";
const S = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

// « note » reste en français : c'est le texte lu par le chauffeur.
const SERVICES = [
  { id: "bagages", note: "Montage des bagages", name: EN ? "Luggage carried up" : "Montage des bagages",
    desc: EN ? "Your suitcases carried to your door." : "Vos valises portées jusqu'à votre porte.",
    ic: S('<rect x="5" y="8" width="14" height="12" rx="2"/><path d="M9 8V4h6v4M9 12v4M15 12v4M8 20v1.5M16 20v1.5"/>') },
  { id: "costume", note: "Chauffeur en costume", name: EN ? "Driver in a suit" : "Chauffeur en costume",
    desc: EN ? "Dark suit, white shirt and tie." : "Costume sombre, chemise blanche et cravate.",
    ic: S('<path d="M8 3 4 6v15h16V6l-4-3M8 3l4 9 4-9M8 3h8M12 12v9M10.8 5h2.4l-.5 2.5h-1.4z"/>') },
  { id: "hotel", note: "Accueil à la réception de l'hôtel", name: EN ? "Hotel pickup" : "Accueil à l'hôtel",
    desc: EN ? "Your driver comes to meet you at reception." : "Le chauffeur vient vous chercher à la réception.",
    ic: S('<path d="M4 18h16M5.5 18a6.5 6.5 0 0 1 13 0M12 11.5V8.5M10 8.5h4M3 21h18"/>') },
  { id: "pancarte", note: "Accueil avec pancarte", name: EN ? "Name sign welcome" : "Accueil avec pancarte",
    desc: EN ? "Your driver waits with your name, at the station or airport." : "Le chauffeur vous attend avec votre nom, en gare ou à l'aéroport.",
    ic: S('<rect x="3" y="4" width="18" height="10" rx="1.5"/><path d="M12 14v7M7 8h10M9 11h6"/>') },
  { id: "portiere", note: "Ouverture de la portière", name: EN ? "Door opened for you" : "Ouverture de la portière",
    desc: EN ? "On departure and on arrival." : "Au départ comme à l'arrivée.",
    ic: S('<path d="M5 21V10l6-7h8v18zM5 11h14M15 14.5h2"/>') },
  { id: "calme", note: "Trajet au calme", name: EN ? "Quiet ride" : "Trajet au calme",
    desc: EN ? "No music, no small talk." : "Sans musique ni conversation.",
    ic: S('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>') },
];

const KEY = "services";
function chosenServices() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? SERVICES.filter((s) => v.includes(s.id)) : []; } catch { return []; }
}
const servicesNote = () => { const c = chosenServices(); return c.length ? "Services : " + c.map((s) => s.note).join(", ") : ""; };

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
function closable(remove) {
  const from = document.activeElement;
  const key = (e) => { if (e.key === "Escape") close(); };
  const close = () => { document.removeEventListener("keydown", key); remove(); if (from?.isConnected) from.focus({ preventScroll: true }); };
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
    ["services", "star", EN ? "Our services" : "Nos services", EN ? "Luggage, suit, hotel…" : "Bagages, costume, hôtel…"],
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

// ------------------------------------------------------------------ services (client)
function openServices(onDone) {
  const on = new Set(chosenServices().map((s) => s.id));
  const m = document.createElement("div"); m.className = "modal";
  m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div><h2 style="margin:0 0 4px;font-size:22px">${EN ? "Our services" : "Nos services"}</h2>
    <p class="muted" style="margin:0 0 6px">${EN ? "Choose what you would like. Your driver receives your requests with the booking, subject to availability." : "Choisissez vos attentions. Le chauffeur reçoit vos demandes avec la réservation, selon ses possibilités."}</p>
    ${SERVICES.map((s) => `<button type="button" class="lx-svc" role="checkbox" aria-checked="${on.has(s.id)}" data-s="${s.id}">${s.ic}<span class="grow"><strong>${s.name}</strong><small>${s.desc}</small></span><span class="tick">${icon("check")}</span></button>`).join("")}
    <button class="btn" data-ok>${t("save")}</button></div>`;
  const close = closable(() => m.remove());
  m.onclick = (e) => { if (e.target === m) close(); };
  m.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => {
    const id = b.dataset.s; if (on.has(id)) on.delete(id); else on.add(id);
    b.setAttribute("aria-checked", on.has(id));
  });
  m.querySelector("[data-ok]").onclick = () => {
    try { localStorage.setItem(KEY, JSON.stringify([...on])); } catch { /* stockage indisponible */ }
    close(); onDone?.();
  };
  document.body.appendChild(m);
}
/** Ligne « Services » du formulaire de réservation. */
function servicesRow() {
  const c = chosenServices();
  return `<button type="button" class="lx-pick" id="svcBtn">${icon("star")}<span class="grow">Services<small>${c.length ? c.map((s) => s.name).join(", ") : (EN ? "Luggage, suit, hotel…" : "Bagages, costume, hôtel…")}</small></span><span class="chev">${icon("chevR")}</span></button>`;
}

// ------------------------------------------------------------------ espace chauffeur
function openStandards() {
  const m = document.createElement("div"); m.className = "modal";
  m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div><h2 style="margin:0 0 4px;font-size:22px">${EN ? "Dress and service" : "Tenue et service"}</h2>
    <p class="muted" style="margin:0 0 6px">${EN ? "What clients can request. Their choices appear in the booking note." : "Ce que le client peut demander. Ses choix s'affichent dans la note de la course."}</p>
    ${SERVICES.map((s) => `<div class="lx-svc">${s.ic}<span class="grow"><strong>${s.name}</strong><small>${s.desc}</small></span></div>`).join("")}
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
    else if (k === "services") openServices(applyServices);
    else if (k === "help") location.href = "legal.html#aide";
    else if (k === "lang") { toggleLang(); location.reload(); }
    else if (k === "logout") { await sb.auth.signOut(); location.reload(); }
    else tab(k)?.click();
  };
  function applyServices() {
    const slot = q("#svcSlot"); if (!slot) return;
    slot.innerHTML = servicesRow();
    q("#svcBtn").onclick = () => openServices(applyServices);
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
      q("#svcBtn").onclick = () => openServices(applyServices);
      // « Plus tard » resté choisi mais heure perdue en changeant d'onglet : on remet l'heure proposée (sinon départ immédiat)
      const later = q('#whenSeg [data-w="later"].on'); if (later && !q("#at").value) setTimeout(() => later.click());
    }
  }
  const mo = new MutationObserver(install);
  for (const id of ["#top", "#app", "#tabbar"]) mo.observe(q(id), { childList: true, subtree: id === "#app", attributes: id === "#tabbar", attributeFilter: id === "#tabbar" ? ["class"] : undefined });
  install();
}
