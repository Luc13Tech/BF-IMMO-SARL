import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Camera,
  Check,
  ChevronLeft,
  Film,
  Home,
  ImagePlus,
  Loader2,
  Send,
  X,
} from 'lucide-react';
import SEO from '../components/ui/SEO';
import { useUserAuth } from '../context/UserAuthContext';
import {
  createOwnerSubmission,
  getOwnerSubmission,
  getOwnerVideoSignature,
  updateOwnerSubmission,
  uploadOwnerImages,
} from '../api/client';
import { compressImage } from '../utils/compressImage';
import { uploadVideoToCloudinary } from '../utils/uploadVideo';
import { OWNER_CONTACTS, OWNER_FEATURES, OWNER_LISTINGS, OWNER_TYPES } from '../utils/ownerLabels';

const MAX_IMAGES = 12;
const MAX_VIDEOS = 3;
const MAX_VIDEO_MB = 100;

const inputCls =
  'w-full px-4 py-3 rounded-2xl border border-line bg-white focus:border-brand-gold outline-none text-sm text-ink placeholder:text-ink/35';
const labelCls = 'block text-[13px] font-semibold text-ink mb-1.5';

function Section({ n, title, hint, children }) {
  return (
    <section className="bg-white rounded-[24px] p-6 sm:p-8 shadow-soft">
      <div className="flex items-start gap-4 mb-6">
        <span className="w-9 h-9 shrink-0 rounded-full bg-ink text-brand-goldSoft font-mono text-sm flex items-center justify-center">
          {n}
        </span>
        <div>
          <h2 className="font-sans font-bold text-lg text-ink leading-tight">{title}</h2>
          {hint && <p className="text-ink/50 text-sm font-light mt-0.5">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Pill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 rounded-full border text-sm font-medium transition-colors ${
        active
          ? 'bg-ink text-white border-ink'
          : 'bg-white text-ink/65 border-line hover:border-brand-gold hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}

const EMPTY = {
  title: '',
  type: '',
  listingType: 'vente',
  price: '',
  priceNote: '',
  city: 'Dakar',
  location: '',
  surface: '',
  bedrooms: '',
  bathrooms: '',
  features: [],
  description: '',
  titleDeed: '',
  contactPhone: '',
  contactWhatsapp: '',
  contactEmail: '',
  preferredContact: 'telephone',
};

export default function OwnerSubmit() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { user } = useUserAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    ...EMPTY,
    contactPhone: user?.phone || '',
    contactEmail: user?.email || '',
  });
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [imgBusy, setImgBusy] = useState(0); // nombre de photos en cours d'envoi
  const [vidJobs, setVidJobs] = useState([]); // [{ key, name, percent, error }]
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mediaError, setMediaError] = useState('');
  const imgInput = useRef(null);
  const vidInput = useRef(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!editing) return;
    getOwnerSubmission(id)
      .then((s) => {
        setForm({
          ...EMPTY,
          ...s,
          price: s.price || '',
          surface: s.surface || '',
          bedrooms: s.bedrooms || '',
          bathrooms: s.bathrooms || '',
          features: s.features || [],
        });
        setImages(s.images || []);
        setVideos(s.videos || []);
      })
      .catch(() => setError('Impossible de charger cette proposition.'))
      .finally(() => setLoading(false));
  }, [id, editing]);

  function toggleFeature(f) {
    setForm((s) => ({
      ...s,
      features: s.features.includes(f) ? s.features.filter((x) => x !== f) : [...s.features, f],
    }));
  }

  async function handleImages(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setMediaError('');

    const room = MAX_IMAGES - images.length;
    if (room <= 0) return setMediaError(`Vous pouvez ajouter ${MAX_IMAGES} photos au maximum.`);
    const picked = files.slice(0, room);
    if (files.length > room) setMediaError(`Seules ${room} photo(s) ont été ajoutées (maximum ${MAX_IMAGES}).`);

    setImgBusy(picked.length);
    try {
      const compressed = await Promise.all(picked.map((f) => compressImage(f)));
      const added = [];
      for (let i = 0; i < compressed.length; i += 3) {
        // eslint-disable-next-line no-await-in-loop
        const res = await uploadOwnerImages(compressed.slice(i, i + 3));
        added.push(...res);
        setImages((list) => [...list, ...res]);
      }
    } catch (err) {
      setMediaError(err?.response?.data?.message || 'Une photo n\'a pas pu être envoyée. Réessayez.');
    } finally {
      setImgBusy(0);
    }
  }

  async function handleVideo(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setMediaError('');

    const room = MAX_VIDEOS - videos.length - vidJobs.filter((j) => !j.error).length;
    if (room <= 0) return setMediaError(`Vous pouvez ajouter ${MAX_VIDEOS} vidéos au maximum.`);

    files.slice(0, room).forEach(async (file) => {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (!file.type.startsWith('video/')) {
        return setMediaError('Choisissez un fichier vidéo (MP4, MOV…).');
      }
      if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
        return setMediaError(`« ${file.name} » dépasse ${MAX_VIDEO_MB} Mo. Envoyez-nous plutôt un lien par WhatsApp.`);
      }
      setVidJobs((j) => [...j, { key, name: file.name, percent: 0 }]);
      try {
        const r = await uploadVideoToCloudinary(
          file,
          (percent) => setVidJobs((j) => j.map((x) => (x.key === key ? { ...x, percent } : x))),
          getOwnerVideoSignature
        );
        setVideos((list) => [...list, { url: r.url, publicId: r.publicId, duration: r.duration }]);
        setVidJobs((j) => j.filter((x) => x.key !== key));
      } catch (err) {
        setVidJobs((j) =>
          j.map((x) => (x.key === key ? { ...x, error: err.message || 'Envoi interrompu.' } : x))
        );
      }
      return undefined;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.type) return setError('Choisissez le type de bien.');
    if (imgBusy || vidJobs.some((j) => !j.error)) {
      return setError('Patientez : vos photos ou vidéos sont encore en cours d\'envoi.');
    }
    if (!images.length && !videos.length) return setError('Ajoutez au moins une photo ou une vidéo.');

    setSaving(true);
    try {
      const payload = { ...form, images, videos };
      const saved = editing ? await updateOwnerSubmission(id, payload) : await createOwnerSubmission(payload);
      navigate(`/espace-proprietaire/${saved._id}`, { state: { justSent: !editing } });
    } catch (err) {
      setError(err?.response?.data?.message || 'L\'envoi a échoué. Vérifiez votre connexion et réessayez.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center pt-24">
        <Loader2 className="animate-spin text-brand-gold" size={28} />
      </div>
    );
  }

  return (
    <div className="pt-28 pb-24 bg-offwhite min-h-screen">
      <SEO
        title="Proposer mon bien"
        description="Propriétaire d'un bien à Dakar ? Proposez-le à BF IMMO SARL depuis votre espace : photos, vidéos et informations."
        path="/proposer-mon-bien"
      />
      <div className="container-bf max-w-3xl">
        <Link
          to="/espace-proprietaire"
          className="inline-flex items-center gap-1.5 text-sm text-ink/50 hover:text-ink mb-6 transition-colors"
        >
          <ChevronLeft size={16} /> Mon espace propriétaire
        </Link>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <span className="font-mono text-[11px] tracking-[0.25em] uppercase text-brand-gold">
            {editing ? 'Modifier ma proposition' : 'Espace propriétaire'}
          </span>
          <h1 className="font-sans font-extrabold text-3xl text-ink mt-2">
            {editing ? 'Modifier mon bien' : 'Proposer mon bien'}
          </h1>
          <p className="text-ink/55 font-light mt-2">
            Remplissez les informations, ajoutez vos photos et vidéos, puis envoyez. Notre équipe étudie votre
            dossier et vous répond par téléphone, WhatsApp, e-mail ou directement ici.
          </p>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div role="alert" className="rounded-2xl bg-brand-red/10 border border-brand-red/20 text-brand-redDark text-sm font-medium px-5 py-3.5">
              {error}
            </div>
          )}

          <Section n="1" title="Votre bien" hint="Le type d'abord, puis ce que vous souhaitez en faire.">
            <p className={labelCls}>Type de bien *</p>
            <div className="flex flex-wrap gap-2 mb-6">
              {OWNER_TYPES.map((t) => (
                <Pill key={t.value} active={form.type === t.value} onClick={() => set('type', t.value)}>
                  {t.label}
                </Pill>
              ))}
            </div>

            <p className={labelCls}>Que souhaitez-vous faire ? *</p>
            <div className="flex flex-wrap gap-2 mb-6">
              {OWNER_LISTINGS.map((t) => (
                <Pill key={t.value} active={form.listingType === t.value} onClick={() => set('listingType', t.value)}>
                  {t.label}
                </Pill>
              ))}
            </div>

            <label className={labelCls} htmlFor="o-title">Titre de l'annonce *</label>
            <input
              id="o-title"
              required
              maxLength={140}
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Ex. Villa 4 chambres avec cour, Keur Massar"
              className={`${inputCls} mb-5`}
            />

            <div className="grid sm:grid-cols-2 gap-5 mb-5">
              <div>
                <label className={labelCls} htmlFor="o-city">Ville</label>
                <input id="o-city" value={form.city} onChange={(e) => set('city', e.target.value)} className={inputCls} placeholder="Dakar" />
              </div>
              <div>
                <label className={labelCls} htmlFor="o-loc">Quartier / adresse *</label>
                <input id="o-loc" required value={form.location} onChange={(e) => set('location', e.target.value)} className={inputCls} placeholder="Ex. Sicap Keur Massar, près de…" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-5 mb-5">
              <div>
                <label className={labelCls} htmlFor="o-price">Prix souhaité (FCFA)</label>
                <input id="o-price" inputMode="numeric" value={form.price} onChange={(e) => set('price', e.target.value)} className={inputCls} placeholder="Ex. 45000000" />
              </div>
              <div>
                <label className={labelCls} htmlFor="o-pn">Précision sur le prix</label>
                <input id="o-pn" value={form.priceNote} onChange={(e) => set('priceNote', e.target.value)} className={inputCls} placeholder="Ex. par mois, négociable…" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-5">
              <div>
                <label className={labelCls} htmlFor="o-surf">Surface (m²)</label>
                <input id="o-surf" inputMode="numeric" value={form.surface} onChange={(e) => set('surface', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="o-bed">Chambres</label>
                <input id="o-bed" inputMode="numeric" value={form.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="o-bath">Salles de bain</label>
                <input id="o-bath" inputMode="numeric" value={form.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} className={inputCls} />
              </div>
            </div>

            <p className={labelCls}>Ce que le bien offre</p>
            <div className="flex flex-wrap gap-2 mb-5">
              {OWNER_FEATURES.map((f) => (
                <Pill key={f} active={form.features.includes(f)} onClick={() => toggleFeature(f)}>
                  {form.features.includes(f) && <Check size={13} className="inline -mt-0.5 mr-1" />}
                  {f}
                </Pill>
              ))}
            </div>

            <label className={labelCls} htmlFor="o-deed">Papiers du bien</label>
            <input id="o-deed" value={form.titleDeed} onChange={(e) => set('titleDeed', e.target.value)} className={`${inputCls} mb-5`} placeholder="Ex. titre foncier, bail, délibération…" />

            <label className={labelCls} htmlFor="o-desc">Description *</label>
            <textarea
              id="o-desc"
              required
              rows={6}
              maxLength={4000}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Décrivez le bien : état, pièces, environnement, atouts, conditions…"
              className={`${inputCls} resize-y`}
            />
          </Section>

          <Section n="2" title="Photos" hint={`Jusqu'à ${MAX_IMAGES} photos. Elles sont réduites automatiquement pour un envoi rapide.`}>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {images.map((img, i) => (
                <div key={img.publicId} className="relative aspect-square rounded-2xl overflow-hidden bg-ink/5 group">
                  <img src={img.url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
                  {i === 0 && (
                    <span className="absolute left-1.5 bottom-1.5 text-[10px] font-semibold bg-ink/80 text-white px-2 py-0.5 rounded-full">
                      Principale
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setImages((l) => l.filter((x) => x.publicId !== img.publicId))}
                    aria-label="Retirer cette photo"
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-ink/80 text-white flex items-center justify-center hover:bg-brand-red transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
              {Array.from({ length: imgBusy }).map((_, i) => (
                <div key={`busy-${i}`} className="aspect-square rounded-2xl bg-ink/5 flex items-center justify-center">
                  <Loader2 size={22} className="animate-spin text-brand-gold" />
                </div>
              ))}
              {images.length + imgBusy < MAX_IMAGES && (
                <button
                  type="button"
                  onClick={() => imgInput.current?.click()}
                  className="aspect-square rounded-2xl border-2 border-dashed border-line hover:border-brand-gold text-ink/45 hover:text-ink flex flex-col items-center justify-center gap-1.5 transition-colors"
                >
                  <ImagePlus size={24} />
                  <span className="text-xs font-medium">Ajouter</span>
                </button>
              )}
            </div>
            <input ref={imgInput} type="file" accept="image/jpeg,image/png,image/webp,image/*" multiple className="hidden" onChange={handleImages} />
          </Section>

          <Section n="3" title="Vidéos" hint={`Facultatif · jusqu'à ${MAX_VIDEOS} vidéos de ${MAX_VIDEO_MB} Mo maximum.`}>
            <div className="space-y-3">
              {videos.map((v, i) => (
                <div key={v.publicId} className="flex items-center gap-3 bg-offwhite rounded-2xl p-3">
                  <span className="w-12 h-12 rounded-xl bg-ink text-brand-goldSoft flex items-center justify-center shrink-0">
                    <Film size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">Vidéo {i + 1}</p>
                    <p className="text-xs text-emerald-700 flex items-center gap-1"><Check size={12} /> Envoyée{v.duration ? ` · ${v.duration} s` : ''}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVideos((l) => l.filter((x) => x.publicId !== v.publicId))}
                    aria-label="Retirer cette vidéo"
                    className="w-8 h-8 rounded-full text-ink/40 hover:text-brand-red hover:bg-brand-red/10 flex items-center justify-center"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}

              {vidJobs.map((j) => (
                <div key={j.key} className="bg-offwhite rounded-2xl p-3">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-ink">{j.name}</span>
                    {j.error ? (
                      <button type="button" onClick={() => setVidJobs((l) => l.filter((x) => x.key !== j.key))} className="text-xs text-brand-red font-semibold shrink-0">
                        Fermer
                      </button>
                    ) : (
                      <span className="text-xs text-ink/50 shrink-0">{j.percent} %</span>
                    )}
                  </div>
                  {j.error ? (
                    <p className="text-xs text-brand-red mt-1.5">{j.error}</p>
                  ) : (
                    <div className="h-1.5 rounded-full bg-ink/10 mt-2 overflow-hidden">
                      <div className="h-full bg-brand-gold transition-all" style={{ width: `${j.percent}%` }} />
                    </div>
                  )}
                </div>
              ))}

              {videos.length + vidJobs.filter((j) => !j.error).length < MAX_VIDEOS && (
                <button
                  type="button"
                  onClick={() => vidInput.current?.click()}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line hover:border-brand-gold text-ink/50 hover:text-ink py-5 text-sm font-medium transition-colors"
                >
                  <Camera size={18} /> Ajouter une vidéo
                </button>
              )}
            </div>
            <input ref={vidInput} type="file" accept="video/*" multiple className="hidden" onChange={handleVideo} />
          </Section>

          {mediaError && (
            <p role="alert" className="text-sm font-medium text-brand-redDark px-1">{mediaError}</p>
          )}

          <Section n="4" title="Comment vous joindre" hint="Seule l'équipe BF IMMO voit ces informations.">
            <div className="grid sm:grid-cols-2 gap-5 mb-5">
              <div>
                <label className={labelCls} htmlFor="o-phone">Téléphone *</label>
                <input id="o-phone" required type="tel" value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} className={inputCls} placeholder="+221 …" />
              </div>
              <div>
                <label className={labelCls} htmlFor="o-wa">WhatsApp</label>
                <input id="o-wa" type="tel" value={form.contactWhatsapp} onChange={(e) => set('contactWhatsapp', e.target.value)} className={inputCls} placeholder="Si différent du téléphone" />
              </div>
            </div>
            <label className={labelCls} htmlFor="o-mail">E-mail</label>
            <input id="o-mail" type="email" value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} className={`${inputCls} mb-5`} />

            <p className={labelCls}>Comment préférez-vous être contacté ?</p>
            <div className="flex flex-wrap gap-2">
              {OWNER_CONTACTS.map((c) => (
                <Pill key={c.value} active={form.preferredContact === c.value} onClick={() => set('preferredContact', c.value)}>
                  {c.label}
                </Pill>
              ))}
            </div>
          </Section>

          <motion.button
            type="submit"
            disabled={saving}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="w-full flex items-center justify-center gap-2.5 bg-ink text-white font-semibold py-4 rounded-full disabled:opacity-60 shadow-soft"
          >
            {saving ? <Loader2 size={18} className="animate-spin" /> : editing ? <Check size={18} /> : <Send size={17} />}
            {editing ? 'Enregistrer les modifications' : 'Envoyer ma proposition'}
          </motion.button>
          <p className="text-center text-xs text-ink/40 font-light flex items-center justify-center gap-1.5">
            <Home size={12} /> Votre bien n'est jamais publié sans votre accord.
          </p>
        </form>
      </div>
    </div>
  );
}
