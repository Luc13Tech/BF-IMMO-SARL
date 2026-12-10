// Libellés et petits outils partagés par l'espace propriétaire (site) et
// la page « Propriétaires » de l'administration. Affichage uniquement.

export const OWNER_TYPES = [
  { value: 'villa', label: 'Villa' },
  { value: 'appartement', label: 'Appartement' },
  { value: 'maison', label: 'Maison' },
  { value: 'immeuble', label: 'Immeuble' },
  { value: 'studio', label: 'Studio' },
  { value: 'chambre', label: 'Chambre' },
  { value: 'terrain', label: 'Terrain' },
  { value: 'bureau', label: 'Bureau' },
  { value: 'commerce', label: 'Local commercial' },
  { value: 'hotel', label: 'Hôtel / résidence' },
  { value: 'autre', label: 'Autre' },
];

export const OWNER_LISTINGS = [
  { value: 'vente', label: 'À vendre' },
  { value: 'location', label: 'À louer' },
  { value: 'location_nuitee', label: 'Location à la nuitée' },
  { value: 'gerance', label: 'À gérer (gérance)' },
];

export const OWNER_CONTACTS = [
  { value: 'telephone', label: 'Appel téléphonique' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'E-mail' },
  { value: 'message', label: 'Message dans mon espace' },
];

export const OWNER_FEATURES = [
  'Titre foncier',
  'Eau courante',
  'Électricité',
  'Climatisation',
  'Parking / garage',
  'Cuisine équipée',
  'Meublé',
  'Piscine',
  'Jardin / cour',
  'Gardien',
  'Terrasse / balcon',
  'Ascenseur',
  'Forage',
  'Groupe électrogène',
];

export const SUBMISSION_STATUS = {
  nouveau: { label: 'Reçu', tone: 'bg-brand-gold/15 text-[#8A6A1F]', adminTone: 'bg-gdanger/10 text-gdanger' },
  en_cours: { label: 'En cours d’examen', tone: 'bg-sky-50 text-sky-700', adminTone: 'bg-amber-50 text-amber-700' },
  accepte: { label: 'Accepté', tone: 'bg-emerald-50 text-emerald-700', adminTone: 'bg-emerald-50 text-emerald-700' },
  refuse: { label: 'Non retenu', tone: 'bg-ink/[0.06] text-ink/55', adminTone: 'bg-gsand text-gink/50' },
};

export const typeLabel = (v) => OWNER_TYPES.find((t) => t.value === v)?.label || v;
export const listingLabel = (v) => OWNER_LISTINGS.find((t) => t.value === v)?.label || v;
export const contactLabel = (v) => OWNER_CONTACTS.find((t) => t.value === v)?.label || v;
// Tournure pour une phrase : « par WhatsApp », « par e-mail »…
export const contactVia = (v) =>
  ({ telephone: 'par téléphone', whatsapp: 'par WhatsApp', email: 'par e-mail', message: 'dans votre espace' }[v] || 'par téléphone');

export function formatPrice(n) {
  const v = Number(n) || 0;
  return v > 0 ? `${v.toLocaleString('fr-FR')} FCFA` : 'Prix à discuter';
}

export function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

/** Numéro au format international sans « + » (Sénégal par défaut). */
export function waNumber(value) {
  let d = String(value || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 9) d = `221${d}`;
  return d;
}
