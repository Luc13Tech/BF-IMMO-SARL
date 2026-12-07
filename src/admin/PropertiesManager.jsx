import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Loader2, Trash2, X, ImagePlus, Save, Pencil, Film, MapPin, BedDouble, Ruler, Image as ImageIcon, Building2 } from 'lucide-react';
import {
  getAllPropertiesAdmin, createProperty, updateProperty, deleteProperty,
  uploadMultipleImages, deleteImage, deleteVideoAsset,
} from '../api/client';
import PropertyVideosField from './PropertyVideosField';
import { PageHeader, SearchBox, Chip, MiniStat, SkeletonGrid, EmptyState, useToast } from './ui';
import { LISTING_LABELS, canonicalListing } from '../utils/propertyLabels';

const STATUS_STYLES = {
  disponible: 'bg-emerald-500 text-white',
  nouveau: 'bg-brand-gold text-white',
  sous_offre: 'bg-amber-500 text-white',
  loue: 'bg-ink text-white',
  vendu: 'bg-brand-red text-white',
};
const STATUS_LABELS = {
  disponible: 'Disponible',
  nouveau: 'Nouveau',
  sous_offre: 'Sous offre',
  loue: 'Loué',
  vendu: 'Vendu',
};

// Types de biens existants et nouveaux types autorisés par le backend.
const TYPE_OPTIONS = [
  'villa',
  'appartement',
  'maison',
  'chambre',
  'hotel',
  'terrain',
  'bureau',
  'commerce',
  'autre',
  'realisation_en_cours',
  'projet_en_cours',
  'immeuble',
  'studio',
  'mini_studio',
];

// Les 4 modes de transaction existants.
const LISTING_OPTIONS = [
  { value: 'vente', label: 'À vendre' },
  { value: 'location', label: 'À louer (classique)' },
  { value: 'location_nuitee', label: 'Location par nuitée' },
  { value: 'location_journaliere', label: 'Location journalière' },
];

const TYPE_LABELS = {
  villa: 'Villa',
  appartement: 'Appartement',
  maison: 'Maison',
  chambre: 'Chambre',
  hotel: 'Hôtel',
  terrain: 'Terrain',
  bureau: 'Bureau',
  commerce: 'Commerce',
  autre: 'Autre',
  realisation_en_cours: 'Réalisation en cours',
  projet_en_cours: 'Projet en cours',
  immeuble: 'Immeuble',
  studio: 'Studio',
  mini_studio: 'Mini-studio',
};

const EMPTY = {
  title: '',
  type: 'villa',
  listingType: 'vente',
  price: '',
  location: '',
  bedrooms: 0,
  bathrooms: 0,
  surface: 0,
  description: '',
  status: 'disponible',
  images: [],
  videos: [],
  featured: false,
  active: true,
};

// Affiche un prix uniquement lorsqu'il est réellement renseigné.
function formatPrice(price) {
  if (
    price === null ||
    price === undefined ||
    price === '' ||
    (typeof price === 'string' && price.trim() === '')
  ) {
    return 'Prix sur demande';
  }

  const amount = Number(price);

  if (!Number.isFinite(amount) || amount < 0) {
    return 'Prix sur demande';
  }

  return `${amount.toLocaleString('fr-FR')} FCFA`;
}

function PropertyEditorModal({ property, onClose, onSaved }) {
  // Préserve les champs et les images déjà présents sur un bien.
  const [draft, setDraft] = useState(() => ({
    ...EMPTY,
    ...(property || {}),
    price: property?.price ?? '',
    images: Array.isArray(property?.images) ? property.images : [],
    videos: Array.isArray(property?.videos) ? property.videos : [],
  }));

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const fileInputRef = useRef(null);
  // Vidéos téléversées pendant cette ouverture de l'éditeur (nettoyées si on annule).
  const sessionVideoIds = useRef(new Set());

  function updateVideos(next) {
    setDraft((d) => ({
      ...d,
      videos: typeof next === 'function' ? next(Array.isArray(d.videos) ? d.videos : []) : next,
    }));
  }

  // Annulation : supprime de Cloudinary les vidéos téléversées mais jamais enregistrées.
  function handleCancel() {
    sessionVideoIds.current.forEach((publicId) => {
      deleteVideoAsset(publicId).catch(() => {});
    });
    sessionVideoIds.current.clear();
    onClose();
  }

  async function handleFiles(e) {
    const files = e.target.files;
    if (!files?.length) return;

    setUploading(true);

    try {
      const results = await uploadMultipleImages(files, 'properties');

      setDraft((d) => ({
        ...d,
        images: [...(Array.isArray(d.images) ? d.images : []), ...results],
      }));
    } catch {
      alert("Échec de l'upload. Vérifiez la configuration Cloudinary.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function removeImage(index) {
    const img = draft.images[index];

    setDraft((d) => ({
      ...d,
      images: d.images.filter((_, i) => i !== index),
    }));

    if (img?.publicId) {
      deleteImage(img.publicId).catch(() => {});
    }
  }

  async function handleSave() {
    if (saving || uploading || videoBusy) return;

    if (!draft.title.trim()) {
      alert('Veuillez renseigner le titre du bien.');
      return;
    }

    if (
      draft.price !== '' &&
      draft.price !== null &&
      draft.price !== undefined &&
      (
        !Number.isFinite(Number(draft.price)) ||
        Number(draft.price) < 0
      )
    ) {
      alert('Veuillez saisir un prix valide ou laisser le champ vide.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...draft,
        title: draft.title.trim(),
        // Un champ vide reste vide côté formulaire et devient null à l'envoi.
        price:
          draft.price === '' ||
          draft.price === null ||
          draft.price === undefined
            ? null
            : Number(draft.price),
        images: Array.isArray(draft.images) ? draft.images : [],
        videos: Array.isArray(draft.videos) ? draft.videos : [],
      };

      if (draft._id) {
        const updated = await updateProperty(draft._id, payload);
        onSaved(updated);
      } else {
        const created = await createProperty(payload);
        onSaved(created, true);
      }

      // Enregistré : les vidéos de la session font maintenant partie du bien.
      sessionVideoIds.current.clear();
      onClose();
    } catch (err) {
      alert(err?.response?.data?.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={handleCancel}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.97 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[26px] w-full max-w-2xl max-h-[88vh] overflow-y-auto p-8"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-sans font-extrabold text-xl text-ink">
            {draft._id ? 'Modifier le bien' : 'Nouveau bien'}
          </h3>
          <button
            type="button"
            onClick={handleCancel}
            className="text-ink/40 hover:text-ink"
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <input
            placeholder="Titre (ex : Villa 4 pièces)"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-line text-sm outline-none focus:border-brand-gold"
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wide text-ink/40 mb-1.5">
                Type de bien
              </label>
              <select
                value={draft.type}
                onChange={(e) => setDraft({ ...draft, type: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-line text-sm outline-none"
              >
                {TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABELS[t] || t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wide text-ink/40 mb-1.5">
                Mode
              </label>
              <select
                value={draft.listingType}
                onChange={(e) => setDraft({ ...draft, listingType: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-line text-sm outline-none"
              >
                {LISTING_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wide text-ink/40 mb-1.5">
                Prix en FCFA (facultatif)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="Prix sur demande"
                value={draft.price ?? ''}
                onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-line text-sm outline-none focus:border-brand-gold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wide text-ink/40 mb-1.5">
                Statut
              </label>
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-line text-sm outline-none"
              >
                {['disponible', 'nouveau', 'sous_offre', 'loue', 'vendu'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <input
            placeholder="Localisation (ex : Sicap Keur Massar, Dakar)"
            value={draft.location ?? ''}
            onChange={(e) => setDraft({ ...draft, location: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-line text-sm outline-none focus:border-brand-gold"
          />

          <div className="grid grid-cols-3 gap-4">
            <input
              type="number"
              placeholder="Chambres"
              value={draft.bedrooms ?? 0}
              onChange={(e) => setDraft({ ...draft, bedrooms: e.target.value })}
              className="px-4 py-3 rounded-xl border border-line text-sm outline-none"
            />
            <input
              type="number"
              placeholder="Sdb"
              value={draft.bathrooms ?? 0}
              onChange={(e) => setDraft({ ...draft, bathrooms: e.target.value })}
              className="px-4 py-3 rounded-xl border border-line text-sm outline-none"
            />
            <input
              type="number"
              placeholder="Surface m²"
              value={draft.surface ?? 0}
              onChange={(e) => setDraft({ ...draft, surface: e.target.value })}
              className="px-4 py-3 rounded-xl border border-line text-sm outline-none"
            />
          </div>

          <textarea
            placeholder="Description"
            rows={3}
            value={draft.description ?? ''}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-line text-sm outline-none focus:border-brand-gold"
          />

          <div>
            <p className="text-xs font-mono uppercase tracking-wide text-ink/40 mb-2">
              Photos (Cloudinary)
            </p>
            <div className="flex flex-wrap gap-3">
              {draft.images.map((img, i) => (
                <div
                  key={img.publicId || img.url || i}
                  className="relative w-20 h-20 rounded-xl overflow-hidden group"
                >
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    aria-label="Supprimer cette photo"
                    className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                  >
                    <Trash2 size={16} className="text-white" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                aria-label="Ajouter des photos"
                className="w-20 h-20 rounded-xl border-2 border-dashed border-line flex items-center justify-center text-ink/40 hover:border-brand-gold hover:text-brand-gold transition-colors"
              >
                {uploading
                  ? <Loader2 size={18} className="animate-spin" />
                  : <ImagePlus size={18} />}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={handleFiles}
              />
            </div>
            <p className="text-[11px] text-ink/40 mt-2">
              Sélectionnez une ou plusieurs images depuis la galerie du téléphone ou de l'ordinateur.
            </p>
          </div>

          <PropertyVideosField
            videos={draft.videos}
            onChange={updateVideos}
            sessionIds={sessionVideoIds}
            onBusyChange={setVideoBusy}
          />

          <label className="flex items-center gap-2 text-sm text-ink/60">
            <input
              type="checkbox"
              checked={Boolean(draft.featured)}
              onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
            />
            Mettre en avant sur la page d'accueil
          </label>
        </div>

        <motion.button
          type="button"
          onClick={handleSave}
          disabled={saving || uploading || videoBusy}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          className="mt-6 w-full flex items-center justify-center gap-2 bg-brand-red text-white font-semibold py-3.5 rounded-full disabled:opacity-70"
        >
          {saving
            ? <Loader2 size={16} className="animate-spin" />
            : <Save size={16} />}
          Enregistrer le bien
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

export default function PropertiesManager() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [mediaFilter, setMediaFilter] = useState('');
  const [query, setQuery] = useState('');
  const [listingFilter, setListingFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const toast = useToast();

  function load() {
    setLoading(true);

    getAllPropertiesAdmin()
      .then(setProperties)
      .catch((err) => {
        console.error('Erreur de chargement des biens :', err);
        toast.error('Impossible de charger les biens immobiliers.');
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  function handleSaved(updated, isNew) {
    if (!updated?._id) {
      load();
      return;
    }

    setProperties((list) =>
      isNew
        ? [updated, ...list]
        : list.map((p) => (p._id === updated._id ? updated : p))
    );
    toast.success(isNew ? 'Bien ajouté.' : 'Modifications enregistrées.');
  }

  async function handleDelete(id) {
    if (!confirm('Supprimer ce bien, ses photos et ses vidéos définitivement ?')) return;

    try {
      await deleteProperty(id);
      setProperties((list) => list.filter((p) => p._id !== id));
      toast.success('Bien supprimé.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Impossible de supprimer ce bien.');
    }
  }

  const q = query.trim().toLowerCase();
  const visibleProperties = properties.filter((p) => {
    const photos = Array.isArray(p.images) && p.images.length > 0;
    const vids = Array.isArray(p.videos) && p.videos.length > 0;
    if (q && !`${p.title || ''} ${p.location || ''}`.toLowerCase().includes(q)) return false;
    if (listingFilter && canonicalListing(p.listingType) !== listingFilter) return false;
    if (statusFilter && p.status !== statusFilter) return false;
    switch (mediaFilter) {
      case 'videos': return vids;
      case 'videos_only': return vids && !photos;
      case 'photos_only': return photos && !vids;
      case 'none': return !photos && !vids;
      default: return true;
    }
  });

  const total = properties.length;
  const forSale = properties.filter((p) => canonicalListing(p.listingType) === 'vente').length;
  const forRent = properties.filter((p) => String(canonicalListing(p.listingType)).startsWith('location')).length;
  const available = properties.filter((p) => p.status === 'disponible' || p.status === 'nouveau').length;
  const withVideo = properties.filter((p) => Array.isArray(p.videos) && p.videos.length > 0).length;
  const filtersActive = Boolean(q || listingFilter || statusFilter || mediaFilter);

  return (
    <div>
      <PageHeader
        title="Biens immobiliers"
        subtitle="Ajoutez des photos et des vidéos directement depuis votre galerie."
        actions={
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setEditing({ ...EMPTY, images: [], videos: [] })}
            className="flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-soft"
          >
            <Plus size={16} /> Ajouter un bien
          </motion.button>
        }
      />

      {!loading && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <MiniStat label="Biens au total" value={total} />
          <MiniStat label="À vendre" value={forSale} tone="gold" />
          <MiniStat label="À louer" value={forRent} tone="gold" />
          <MiniStat label="Disponibles" value={available} tone="green" />
          <MiniStat label="Avec vidéo" value={withVideo} tone="red" />
        </div>
      )}

      <div className="mt-6 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchBox value={query} onChange={setQuery} placeholder="Rechercher un bien ou un quartier…" className="min-w-[14rem] flex-1 sm:max-w-sm" />
          <select
            value={mediaFilter}
            onChange={(e) => setMediaFilter(e.target.value)}
            aria-label="Filtrer par médias"
            className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-gold"
          >
            <option value="">Tous les biens</option>
            <option value="videos">Avec vidéo</option>
            <option value="videos_only">Vidéo uniquement (sans photo)</option>
            <option value="photos_only">Photos uniquement (sans vidéo)</option>
            <option value="none">Sans photo ni vidéo</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip active={!listingFilter} onClick={() => setListingFilter('')}>Tous</Chip>
          <Chip active={listingFilter === 'vente'} onClick={() => setListingFilter('vente')}>Vente</Chip>
          <Chip active={listingFilter === 'location'} onClick={() => setListingFilter('location')}>Location</Chip>
          <span className="mx-1 hidden h-6 w-px self-center bg-line sm:block" />
          <Chip active={!statusFilter} onClick={() => setStatusFilter('')}>Toutes disponibilités</Chip>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <Chip key={value} active={statusFilter === value} onClick={() => setStatusFilter(statusFilter === value ? '' : value)}>
              {label}
            </Chip>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-8">
          <SkeletonGrid count={6} cardClass="h-72" />
        </div>
      ) : visibleProperties.length === 0 ? (
        <div className="mt-8">
          <EmptyState>
            {filtersActive ? 'Aucun bien ne correspond à ces filtres.' : 'Aucun bien pour le moment. Ajoutez le premier avec le bouton ci-dessus.'}
          </EmptyState>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visibleProperties.map((p, i) => {
            const cover = p.images?.[0]?.url || p.videos?.[0]?.thumbnail;
            const photoCount = p.images?.length || 0;
            return (
              <motion.div
                key={p._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 9) * 0.04 }}
                className="group overflow-hidden rounded-[22px] border border-line/50 bg-white shadow-soft transition-shadow hover:shadow-[0_18px_40px_-18px_rgba(30,32,39,0.35)]"
              >
                <div className="relative h-44 overflow-hidden bg-gradient-to-br from-ink-soft to-ink">
                  {cover ? (
                    <img
                      src={cover}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-white/25">
                      <Building2 size={40} />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/70 to-transparent" />
                  <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-bold shadow ${STATUS_STYLES[p.status] || 'bg-white text-ink'}`}>
                    {STATUS_LABELS[p.status] || p.status}
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-ink shadow">
                    {LISTING_LABELS[p.listingType] || p.listingType}
                  </span>
                  <span className="absolute bottom-3 left-3 flex items-center gap-1.5">
                    <span className="flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur">
                      <ImageIcon size={10} /> {photoCount}
                    </span>
                    {p.videos?.length > 0 && (
                      <span className="flex items-center gap-1 rounded-full bg-brand-red px-2.5 py-1 text-[10.5px] font-semibold text-white">
                        <Film size={10} /> {p.videos.length}
                      </span>
                    )}
                  </span>
                </div>

                <div className="p-5">
                  <p className="line-clamp-2 text-[15px] font-bold leading-snug text-ink">{p.title}</p>
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-light text-ink/55">
                    <MapPin size={12} className="shrink-0 text-brand-gold" />
                    <span className="truncate">{p.location}</span>
                  </p>
                  <p className="mt-3 font-sans text-base font-extrabold text-brand-gold">{formatPrice(p.price)}</p>

                  {(p.bedrooms > 0 || p.surface > 0) && (
                    <p className="mt-2 flex items-center gap-4 text-xs text-ink/50">
                      {p.bedrooms > 0 && (
                        <span className="flex items-center gap-1"><BedDouble size={13} /> {p.bedrooms} ch.</span>
                      )}
                      {p.surface > 0 && (
                        <span className="flex items-center gap-1"><Ruler size={13} /> {p.surface} m²</span>
                      )}
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(p)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-line py-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand-gold hover:text-brand-gold"
                    >
                      <Pencil size={13} /> Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p._id)}
                      aria-label="Supprimer le bien"
                      className="rounded-full border border-line p-2.5 text-ink/40 transition-colors hover:border-brand-red hover:text-brand-red"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {editing && (
          <PropertyEditorModal
            key={editing._id || 'new-property'}
            property={editing._id ? editing : null}
            onClose={() => setEditing(null)}
            onSaved={handleSaved}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
