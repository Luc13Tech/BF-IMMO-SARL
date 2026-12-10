import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Save,
  Send,
  Smartphone,
} from 'lucide-react';
import {
  getAllSubmissionsAdmin,
  markSubmissionRead,
  sendSubmissionMessage,
  updateSubmissionNote,
  updateSubmissionStatus,
} from '../api/client';
import { PageHeader, Card, Chip, SearchBox, Skeleton, EmptyState, useToast } from './ui';
import { fmt } from './labels';
import {
  OWNER_TYPES,
  SUBMISSION_STATUS,
  contactLabel,
  formatDateTime,
  formatPrice,
  listingLabel,
  typeLabel,
  waNumber,
} from '../utils/ownerLabels';

const STATUS_ORDER = ['nouveau', 'en_cours', 'accepte', 'refuse'];

function StatusBadge({ status }) {
  const s = SUBMISSION_STATUS[status] || SUBMISSION_STATUS.nouveau;
  return <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${s.adminTone}`}>{s.label}</span>;
}

function ActionButton({ href, onClick, icon: Icon, children, tone = 'forest', disabled }) {
  const tones = {
    forest: 'bg-forest text-white hover:bg-forest-d',
    terra: 'bg-terra text-white hover:bg-terra-d',
    wa: 'bg-[#1F8A4C] text-white hover:bg-[#186F3D]',
    sand: 'bg-gsand text-gink hover:bg-[#E8DFD0]',
  };
  const cls = `inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-colors ${tones[tone]} ${
    disabled ? 'pointer-events-none opacity-40' : ''
  }`;
  if (href) {
    return (
      <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className={cls}>
        <Icon size={15} /> {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      <Icon size={15} /> {children}
    </button>
  );
}

/* ---------------------------- Détail ---------------------------- */

function Detail({ item, onBack, onChange }) {
  const toast = useToast();
  const [note, setNote] = useState(item.adminNote || '');
  const [savingNote, setSavingNote] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const composer = useRef(null);
  const endRef = useRef(null);

  // Nouvelle proposition ouverte : on recharge la note et on marque les messages lus
  useEffect(() => {
    setNote(item.adminNote || '');
    setText('');
    if (item.unread > 0) {
      markSubmissionRead(item._id)
        .then(() => onChange({ ...item, unread: 0 }))
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item._id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [item.messages?.length]);

  const owner = item.owner || {};
  const phone = item.contactPhone || owner.phone || '';
  const wa = waNumber(item.contactWhatsapp || phone);
  const email = item.contactEmail || owner.email || '';
  const firstName = (owner.fullName || '').split(' ')[0] || '';

  const intro = `Bonjour ${firstName}, ici BF IMMO SARL. Merci pour votre proposition « ${item.title} » (réf. ${item.reference}).`;
  const mailHref = email
    ? `mailto:${email}?subject=${encodeURIComponent(`BF IMMO — votre proposition ${item.reference}`)}&body=${encodeURIComponent(
        `${intro}\n\n\nCordialement,\nBF IMMO SARL`
      )}`
    : '';

  async function changeStatus(status) {
    if (status === item.status) return;
    onChange({ ...item, status });
    try {
      const updated = await updateSubmissionStatus(item._id, status);
      onChange({ ...item, ...updated });
      toast.success('Statut mis à jour.');
    } catch {
      onChange(item);
      toast.error('Le statut n\'a pas pu être modifié.');
    }
  }

  async function saveNote() {
    setSavingNote(true);
    try {
      const updated = await updateSubmissionNote(item._id, note);
      onChange({ ...item, ...updated });
      toast.success('Note enregistrée.');
    } catch {
      toast.error('Note non enregistrée.');
    } finally {
      setSavingNote(false);
    }
  }

  async function send(e) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const updated = await sendSubmissionMessage(item._id, text.trim());
      onChange({ ...item, ...updated });
      setText('');
      toast.success('Message envoyé dans l\'espace du propriétaire.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Message non envoyé.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 text-sm font-medium text-gink/55 hover:text-gink xl:hidden"
      >
        <ChevronLeft size={16} /> Retour à la liste
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-wide text-terra">
              {item.reference} · {formatDateTime(item.createdAt)}
            </p>
            <h2 className="mt-1 font-brand text-[1.5rem] leading-tight text-gink">{item.title}</h2>
            <p className="mt-1 text-sm text-gink/55">
              {typeLabel(item.type)} · {listingLabel(item.listingType)} ·{' '}
              <strong className="text-forest">{formatPrice(item.price)}</strong>
              {item.priceNote ? ` (${item.priceNote})` : ''}
            </p>
          </div>
          <StatusBadge status={item.status} />
        </div>

        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Changer le statut">
          {STATUS_ORDER.map((s) => (
            <Chip key={s} active={item.status === s} onClick={() => changeStatus(s)}>
              {SUBMISSION_STATUS[s].label}
            </Chip>
          ))}
        </div>
      </Card>

      <Card title="Répondre au propriétaire" hint={`Il préfère : ${contactLabel(item.preferredContact).toLowerCase()}`}>
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest text-base font-bold text-white">
            {(owner.fullName || '?').charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 text-sm">
            <p className="font-bold text-gink">{owner.fullName || 'Compte supprimé'}</p>
            <p className="break-all text-gink/55">
              Compte : {owner.email}
              {owner.phone ? ` · ${owner.phone}` : ''}
            </p>
            <p className="mt-0.5 break-all text-gink/55">
              Contact indiqué : {phone}
              {item.contactWhatsapp && item.contactWhatsapp !== phone ? ` · WhatsApp ${item.contactWhatsapp}` : ''}
              {item.contactEmail ? ` · ${item.contactEmail}` : ''}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <ActionButton href={phone ? `tel:${phone.replace(/\s/g, '')}` : ''} icon={Phone} disabled={!phone}>
            Appeler
          </ActionButton>
          <ActionButton
            href={wa ? `https://wa.me/${wa}?text=${encodeURIComponent(intro)}` : ''}
            icon={Smartphone}
            tone="wa"
            disabled={!wa}
          >
            WhatsApp
          </ActionButton>
          <ActionButton href={mailHref} icon={Mail} tone="terra" disabled={!email}>
            E-mail pro
          </ActionButton>
          <ActionButton onClick={() => composer.current?.focus()} icon={MessageCircle} tone="sand">
            Écrire ici
          </ActionButton>
        </div>
      </Card>

      <Card title="Le bien">
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-gink/65">
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={14} /> {[item.location, item.city].filter(Boolean).join(', ')}
          </span>
          {item.surface > 0 && <span>{fmt(item.surface)} m²</span>}
          {item.bedrooms > 0 && <span>{item.bedrooms} chambre(s)</span>}
          {item.bathrooms > 0 && <span>{item.bathrooms} salle(s) de bain</span>}
          {item.titleDeed && <span>Papiers : {item.titleDeed}</span>}
        </div>
        {item.features?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.features.map((f) => (
              <span key={f} className="rounded-full bg-gsand px-3 py-1 text-xs text-gink/70">
                {f}
              </span>
            ))}
          </div>
        )}
        <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-gink/80">{item.description}</p>
      </Card>

      {(item.images?.length > 0 || item.videos?.length > 0) && (
        <Card title={`Photos et vidéos (${(item.images?.length || 0) + (item.videos?.length || 0)})`}>
          {item.images?.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {item.images.map((img, i) => (
                <a
                  key={img.publicId}
                  href={img.url}
                  target="_blank"
                  rel="noreferrer"
                  className="aspect-square overflow-hidden rounded-xl bg-gsand"
                >
                  <img src={img.url} alt={`Photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
                </a>
              ))}
            </div>
          )}
          {item.videos?.length > 0 && (
            <div className={`grid gap-3 sm:grid-cols-2 ${item.images?.length ? 'mt-4' : ''}`}>
              {item.videos.map((v) => (
                <video
                  key={v.publicId}
                  src={v.url}
                  poster={v.thumbnail}
                  controls
                  preload="none"
                  className="aspect-video w-full rounded-xl bg-black"
                />
              ))}
            </div>
          )}
        </Card>
      )}

      <Card title="Messages" hint="Visibles par le propriétaire dans son espace.">
        <div className="max-h-96 min-h-[7rem] space-y-2.5 overflow-y-auto pr-1">
          {item.messages?.length === 0 && (
            <p className="py-6 text-center text-sm font-light text-gink/45">Aucun message pour l'instant.</p>
          )}
          {item.messages?.map((m) => (
            <div key={m._id} className={`flex ${m.from === 'admin' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.from === 'admin' ? 'rounded-br-md bg-forest text-white' : 'rounded-bl-md bg-gsand text-gink'
                }`}
              >
                <p className="whitespace-pre-line break-words">{m.text}</p>
                <p className={`mt-1 text-[10px] ${m.from === 'admin' ? 'text-white/55' : 'text-gink/40'}`}>
                  {m.from === 'admin' ? m.adminEmail || 'BF IMMO' : owner.fullName || 'Propriétaire'} ·{' '}
                  {formatDateTime(m.createdAt)}
                </p>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form onSubmit={send} className="mt-4 flex items-end gap-2">
          <textarea
            ref={composer}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder="Votre réponse au propriétaire…"
            aria-label="Votre réponse"
            className="flex-1 resize-none rounded-xl border border-gline bg-white px-4 py-2.5 text-sm outline-none focus:border-forest"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="flex h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
            Envoyer
          </button>
        </form>
      </Card>

      <Card title="Note interne" hint="Réservée à l'équipe : le propriétaire ne la voit jamais.">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Ex. rappeler jeudi, visite prévue, prix à négocier…"
          aria-label="Note interne"
          className="w-full resize-y rounded-xl border border-gline bg-white px-4 py-2.5 text-sm outline-none focus:border-forest"
        />
        <button
          type="button"
          onClick={saveNote}
          disabled={savingNote || note === (item.adminNote || '')}
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-gsand px-4 py-2 text-[13px] font-semibold text-gink transition-colors hover:bg-[#E8DFD0] disabled:opacity-40"
        >
          {savingNote ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Enregistrer la note
        </button>
      </Card>
    </div>
  );
}

/* ----------------------------- Page ----------------------------- */

export default function OwnerSubmissionsManager() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    getAllSubmissionsAdmin()
      .then(setItems)
      .catch((err) =>
        setError(err?.response?.data?.message || 'Impossible de charger les propositions. Réessayez dans un instant.')
      )
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    const c = { '': items.length };
    STATUS_ORDER.forEach((s) => {
      c[s] = items.filter((i) => i.status === s).length;
    });
    c.unread = items.filter((i) => i.unread > 0).length;
    return c;
  }, [items]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((i) => {
      if (status && i.status !== status) return false;
      if (type && i.type !== type) return false;
      if (!needle) return true;
      return [i.title, i.reference, i.location, i.city, i.contactPhone, i.owner?.fullName, i.owner?.email].some((v) =>
        String(v || '').toLowerCase().includes(needle)
      );
    });
  }, [items, status, type, q]);

  const selected = items.find((i) => i._id === selectedId) || null;

  function patch(updated) {
    setItems((list) => list.map((i) => (i._id === updated._id ? { ...i, ...updated } : i)));
  }

  return (
    <div>
      <PageHeader
        title="Propriétaires"
        subtitle={`${fmt(counts.nouveau)} nouvelle(s) · ${fmt(items.length)} proposition(s) reçue(s) via l'espace propriétaire`}
      />

      <div className="flex flex-wrap items-center gap-2">
        {[{ value: '', label: 'Toutes' }, ...STATUS_ORDER.map((s) => ({ value: s, label: SUBMISSION_STATUS[s].label }))].map(
          (s) => (
            <Chip key={s.value} active={status === s.value} count={counts[s.value]} onClick={() => setStatus(s.value)}>
              {s.label}
            </Chip>
          )
        )}
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          aria-label="Filtrer par type de bien"
          className="rounded-xl border border-gline bg-white px-3 py-2 text-xs font-semibold text-gink/70 outline-none focus:border-forest"
        >
          <option value="">Tous les types</option>
          {OWNER_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <SearchBox value={q} onChange={setQ} placeholder="Rechercher (titre, nom, quartier…)" className="w-full sm:ml-auto sm:w-72" />
      </div>

      {error && <p className="mt-6 font-medium text-gdanger">{error}</p>}

      {loading ? (
        <div className="mt-6 space-y-3" role="status" aria-label="Chargement">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-[18px]" />
          ))}
        </div>
      ) : items.length === 0 && !error ? (
        <div className="mt-6">
          <EmptyState>
            Aucune proposition pour l'instant. Dès qu'un propriétaire enverra un bien depuis son espace, il apparaîtra ici.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          {/* Liste */}
          <div className={`space-y-3 ${selected ? 'hidden xl:block' : ''}`}>
            {visible.length === 0 && <p className="font-light text-gink/50">Aucune proposition pour ce filtre.</p>}
            {visible.map((i, idx) => (
              <motion.button
                key={i._id}
                type="button"
                onClick={() => setSelectedId(i._id)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx, 8) * 0.03 }}
                className={`flex w-full gap-3 rounded-[18px] border bg-white p-3 text-left shadow-gnah transition-colors ${
                  selectedId === i._id ? 'border-forest ring-1 ring-forest' : 'border-gline hover:border-forest/40'
                }`}
              >
                <span className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gsand">
                  {i.images?.[0] ? (
                    <img src={i.images[0].url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[11px] text-gink/35">Vidéo</span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={i.status} />
                    {i.unread > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-terra px-2 py-1 text-[11px] font-semibold text-white">
                        <MessageCircle size={10} /> {i.unread}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block truncate text-[14px] font-bold text-gink">{i.title}</span>
                  <span className="block truncate text-xs text-gink/55">
                    {i.owner?.fullName || 'Propriétaire'} · {typeLabel(i.type)} · {listingLabel(i.listingType)}
                  </span>
                  <span className="block text-[11px] text-gink/35">{formatDateTime(i.createdAt)}</span>
                </span>
              </motion.button>
            ))}
          </div>

          {/* Détail */}
          <div className={selected ? '' : 'hidden xl:block'}>
            {selected ? (
              <Detail key={selected._id} item={selected} onBack={() => setSelectedId(null)} onChange={patch} />
            ) : (
              <div className="rounded-[18px] border border-dashed border-gline bg-white/60 p-12 text-center text-gink/45">
                Choisissez une proposition dans la liste pour voir les détails, appeler, écrire sur WhatsApp, par e-mail ou depuis ici.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
