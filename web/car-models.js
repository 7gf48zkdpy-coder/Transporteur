// Transporteur VTC — vraies photos de voitures, prises telles quelles : aucun détourage, seulement recadrage et lumière.
// Ajouter un modèle : une photo de nuit scene-<clé>.webp (1170 x 1080, voiture dans la moitié basse) et une ligne ici.
// La vraie photo du chauffeur passe toujours avant.
const MODELS = [
  { key: "classe-s", re: /mercedes.*(\bclasse?[\s-]+s\b|\bs[\s-]?class|\bs\s?\d{3})/i },
];
const modelOf = (text) => MODELS.find((m) => m.re.test(String(text || "")))?.key || null;
/** Charge la photo ; échoue si elle manque (l'appli s'affiche alors sans voiture). */
export const loadCar = (key) => new Promise((ok, ko) => { const i = new Image(), src = `scene-${key}.webp`; i.onload = () => ok(src); i.onerror = ko; i.src = src; });
/** Photos de chauffeurs déjà assombries : nom du fichier envoyé → clé. Une nouvelle photo reprend l'affichage normal. */
const RETOUCHED = { "vehicle-1793454558368.jpg": "captur" };
const html = async (key) => {
  const src = key ? await loadCar(key).catch(() => null) : null;
  return src ? `<span class="studio"><img src="${src}" alt=""></span>` : null;
};
/** Clé pour une voiture : sa photo assombrie ; sans photo, son modèle ; sinon null (on montre sa vraie photo). */
export const keyFor = (url, text) => url ? RETOUCHED[String(url).split("/").pop()] || null : modelOf(text);
/** Version de nuit de la photo d'un chauffeur, ou null si elle n'en a pas. */
export const retouchedHtml = (url) => html(RETOUCHED[String(url || "").split("/").pop()]);
/** Photo du modèle pour « marque modèle », ou null si le modèle n'est pas connu. */
export const studioHtml = (text) => html(modelOf(text));
