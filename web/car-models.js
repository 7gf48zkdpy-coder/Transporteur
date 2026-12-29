// Transporteur VTC — photo du modèle selon le véhicule du chauffeur (marque + modèle enregistrés dans son espace).
// Ajouter un modèle : deux photos montées de nuit, place Vendôme : scene-<clé>.webp (phares éteints) et scene-<clé>-on.webp (phares allumés, même cadrage), et une ligne ici. La vraie photo du chauffeur passe toujours avant.
export const MODELS = [
  // Le Captur est une vraie voiture de l'équipe : son image vient de la photo du chauffeur (ci-dessous), pas du nom du modèle.
  { key: "captur", name: "Renault Captur", re: null },
  { key: "i5", name: "BMW i5", re: /\bi\s?5\b/i },
  { key: "classe-e", name: "Mercedes Classe E", re: /mercedes.*(\bclasse?[\s-]+e\b|\be[\s-]?class|\be\s?\d{3})/i },
  { key: "classe-s", name: "Mercedes Classe S", re: /mercedes.*(\bclasse?[\s-]+s\b|\bs[\s-]?class|\bs\s?\d{3})/i },
];
export const modelOf = (text) => MODELS.find((m) => m.re?.test(String(text || "")))?.key || null;
const ready = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(src); i.onerror = ko; i.src = src; });
/** Charge les deux images ; échoue si l'une manque (l'appli s'affiche alors sans voiture). */
export async function loadCar(key) {
  const [photo, on] = await Promise.all([ready(`scene-${key}.webp`), ready(`scene-${key}-on.webp`)]);
  return { photo, on };
}
/** Photos de chauffeurs déjà passées en rendu de nuit : nom du fichier envoyé → clé. Une nouvelle photo reprend l'affichage normal. */
const RETOUCHED = { "vehicle-1793454558368.jpg": "captur" };
const html = async (key) => {
  const c = key ? await loadCar(key).catch(() => null) : null;
  return c ? `<span class="studio"><img src="${c.photo}" alt=""><img src="${c.on}" alt=""></span>` : null;
};
/** Clé du rendu de nuit pour une voiture : sa photo retouchée ; sans photo, son modèle ; sinon null (on montre sa vraie photo). */
export const keyFor = (url, text) => url ? RETOUCHED[String(url).split("/").pop()] || null : modelOf(text);
/** Rendu de nuit de la photo d'un chauffeur, ou null si elle n'a pas été retouchée. */
export const retouchedHtml = (url) => html(RETOUCHED[String(url || "").split("/").pop()]);
/** Scène de nuit (phares allumés) pour « marque modèle », ou null si le modèle n'est pas connu. */
export const studioHtml = (text) => html(modelOf(text));
