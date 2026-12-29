// Transporteur VTC — photo du modèle selon le véhicule du chauffeur (marque + modèle enregistrés dans son espace).
// Ajouter un modèle : deux images car-<clé>.webp (voiture détourée) et car-<clé>-on.webp (phares) et une ligne ici. La vraie photo du chauffeur passe toujours avant.
export const MODELS = [
  { key: "i5", name: "BMW i5", re: /\bi\s?5\b/i },
  { key: "classe-e", name: "Mercedes Classe E", re: /mercedes.*(\bclasse?[\s-]+e\b|\be[\s-]?class|\be\s?\d{3})/i },
  { key: "classe-s", name: "Mercedes Classe S", re: /mercedes.*(\bclasse?[\s-]+s\b|\bs[\s-]?class|\bs\s?\d{3})/i },
];
export const modelOf = (text) => MODELS.find((m) => m.re.test(String(text || "")))?.key || null;
const ready = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(src); i.onerror = ko; i.src = src; });
/** Charge les deux images ; échoue si l'une manque (l'appli s'affiche alors sans voiture). */
export async function loadCar(key) {
  const [photo, on] = await Promise.all([ready(`car-${key}.webp`), ready(`car-${key}-on.webp`)]);
  return { photo, on };
}
/** Photo (voiture détourée, phares allumés) pour « marque modèle », ou null si le modèle n'est pas connu. */
export async function studioHtml(text) {
  const key = modelOf(text); if (!key) return null;
  const c = await loadCar(key).catch(() => null);
  return c ? `<span class="studio"><img src="${c.photo}" alt=""><img src="${c.on}" alt=""></span>` : null;
}
