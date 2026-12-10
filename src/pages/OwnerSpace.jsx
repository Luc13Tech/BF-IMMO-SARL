import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BedDouble,
  CheckCircle2,
  ChevronLeft,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Ruler,
  Send,
} from 'lucide-react';
import SEO from '../components/ui/SEO';
import { getOwnerSubmission, getOwnerSubmissions, sendOwnerMessage } from '../api/client';
import {
  SUBMISSION_STATUS,
  contactVia,
  formatDateTime,
  formatPrice,
  listingLabel,
  typeLabel,
} from '../utils/ownerLabels';

const EDITABLE = ['nouveau', 'en_cours'];

function StatusPill({ status }) {
  const s = SUBMISSION_STATUS[status] || SUBMISSION_STATUS.nouveau;
  return <span className={`inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full ${s.tone}`}>{s.label}</span>;
}

/* ------------------------------ Liste ------------------------------ */

function SubmissionList() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getOwnerSubmissions()
      .then(setItems)
      .catch(() => setError('Impossible de charger vos propositions. Réessayez dans un instant.'));
  }, []);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <span className="font-mono text-[11px] tracking-[0.25em] uppercase text-brand-gold">Espace propriétaire</span>
          <h1 className="font-sans font-extrabold text-3xl text-ink mt-2">Mes propositions</h1>
          <p className="text-ink/55 font-light mt-1">Suivez vos biens proposés et échangez avec notre équipe.</p>
        </div>
        <Link
          to="/proposer-mon-bien"
          className="inline-flex items-center gap-2 bg-ink text-white text-sm font-semibold px-6 py-3 rounded-full hover:-translate-y-0.5 transition-transform"
        >
          <Plus size={16} /> Proposer un bien
        </Link>
      </div>

      {error && <p className="text-brand-redDark font-medium">{error}</p>}

      {!items && !error && (
        <div className="grid gap-5 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-40 rounded-[24px] bg-white animate-pulse" />
          ))}
        </div>
      )}

      {items && items.length === 0 && (
        <div className="bg-white rounded-[24px] p-10 sm:p-14 text-center shadow-soft">
          <p className="font-sans font-bold text-xl text-ink">Vous n'avez encore proposé aucun bien</p>
          <p className="text-ink/50 font-light mt-2 max-w-md mx-auto">
            Villa, appartement, terrain… Envoyez-nous les informations, des photos et des vidéos : nous revenons vers vous rapidement.
          </p>
          <Link
            to="/proposer-mon-bien"
            className="inline-flex items-center gap-2 bg-brand-red text-white text-sm font-semibold px-7 py-3.5 rounded-full mt-7 hover:-translate-y-0.5 transition-transform"
          >
            <Plus size={16} /> Proposer mon premier bien
          </Link>
        </div>
      )}

      {items && items.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2">
          {items.map((s, i) => (
            <motion.div
              key={s._id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link
                to={`/espace-proprietaire/${s._id}`}
                className="flex gap-4 bg-white rounded-[24px] p-4 shadow-soft hover:-translate-y-1 transition-transform"
              >
                <div className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-2xl overflow-hidden bg-ink/5">
                  {s.images?.[0] ? (
                    <img src={s.images[0].url} alt="" className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-ink/25 text-xs">Vidéo</div>
                  )}
                </div>
                <div className="min-w-0 flex-1 py-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill status={s.status} />
                    {s.unread > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-brand-red text-white px-2 py-1 rounded-full">
                        <MessageCircle size={11} /> {s.unread} nouveau{s.unread > 1 ? 'x' : ''}
                      </span>
                    )}
                  </div>
                  <h2 className="font-sans font-bold text-ink leading-snug mt-2 line-clamp-2">{s.title}</h2>
                  <p className="text-xs text-ink/50 mt-1">
                    {typeLabel(s.type)} · {listingLabel(s.listingType)}
                  </p>
                  <p className="text-[11px] font-mono text-ink/35 mt-2">
                    {s.reference} · {formatDateTime(s.createdAt)}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </>
  );
}

/* ----------------------------- Détail ------------------------------ */

function SubmissionDetail({ id, justSent }) {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [msgError, setMsgError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    setS(null);
    getOwnerSubmission(id)
      .then(setS)
      .catch(() => setError('Cette proposition est introuvable.'));
  }, [id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [s?.messages?.length]);

  async function send(e) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setMsgError('');
    try {
      const updated = await sendOwnerMessage(id, text.trim());
      setS((prev) => ({ ...prev, ...updated }));
      setText('');
    } catch (err) {
      setMsgError(err?.response?.data?.message || 'Message non envoyé. Réessayez.');
    } finally {
      setSending(false);
    }
  }

  if (error) return <p className="text-brand-redDark font-medium">{error}</p>;
  if (!s) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="animate-spin text-brand-gold" size={28} />
      </div>
    );
  }

  return (
    <>
      <Link
        to="/espace-proprietaire"
        className="inline-flex items-center gap-1.5 text-sm text-ink/50 hover:text-ink mb-6 transition-colors"
      >
        <ChevronLeft size={16} /> Mes propositions
      </Link>

      {justSent && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-4 mb-6"
        >
          <CheckCircle2 size={20} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Votre proposition a bien été envoyée.</p>
            <p className="text-sm font-light">
              Notre équipe l'étudie et vous répond {contactVia(s.preferredContact)} ou ici même.
            </p>
          </div>
        </motion.div>
      )}

      <div className="grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-soft">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <StatusPill status={s.status} />
              <span className="font-mono text-[11px] text-ink/40">{s.reference}</span>
            </div>
            <h1 className="font-sans font-extrabold text-2xl text-ink leading-snug">{s.title}</h1>
            <p className="text-brand-gold font-semibold mt-1">
              {formatPrice(s.price)} {s.priceNote && <span className="text-ink/45 font-normal text-sm">· {s.priceNote}</span>}
            </p>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink/60 mt-4">
              <span>{typeLabel(s.type)} · {listingLabel(s.listingType)}</span>
              <span className="inline-flex items-center gap-1"><MapPin size={14} /> {[s.location, s.city].filter(Boolean).join(', ')}</span>
              {s.surface > 0 && <span className="inline-flex items-center gap-1"><Ruler size={14} /> {s.surface} m²</span>}
              {s.bedrooms > 0 && <span className="inline-flex items-center gap-1"><BedDouble size={14} /> {s.bedrooms} ch.</span>}
            </div>

            {s.features?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-5">
                {s.features.map((f) => (
                  <span key={f} className="text-xs bg-offwhite text-ink/70 px-3 py-1.5 rounded-full">{f}</span>
                ))}
              </div>
            )}

            <p className="text-ink/70 font-light leading-relaxed whitespace-pre-line mt-5">{s.description}</p>

            {EDITABLE.includes(s.status) && (
              <Link
                to={`/proposer-mon-bien/${s._id}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-ink border border-line hover:border-brand-gold rounded-full px-5 py-2.5 mt-6 transition-colors"
              >
                <Pencil size={14} /> Modifier ma proposition
              </Link>
            )}
          </div>

          {(s.images?.length > 0 || s.videos?.length > 0) && (
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-soft">
              {s.images?.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {s.images.map((img, i) => (
                    <a key={img.publicId} href={img.url} target="_blank" rel="noreferrer" className="aspect-square rounded-2xl overflow-hidden bg-ink/5">
                      <img src={img.url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" loading="lazy" />
                    </a>
                  ))}
                </div>
              )}
              {s.videos?.length > 0 && (
                <div className={`grid gap-4 sm:grid-cols-2 ${s.images?.length ? 'mt-5' : ''}`}>
                  {s.videos.map((v) => (
                    <video key={v.publicId} src={v.url} poster={v.thumbnail} controls preload="none" className="w-full rounded-2xl bg-black aspect-video" />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Messagerie */}
        <aside className="lg:col-span-2">
          <div className="bg-white rounded-[24px] shadow-soft overflow-hidden lg:sticky lg:top-28 flex flex-col">
            <div className="px-6 py-4 border-b border-line flex items-center gap-2">
              <MessageCircle size={17} className="text-brand-gold" />
              <h2 className="font-sans font-bold text-ink">Échanges avec BF IMMO</h2>
            </div>

            <div className="px-5 py-4 space-y-3 max-h-[26rem] overflow-y-auto min-h-[10rem]">
              {s.messages?.length === 0 && (
                <p className="text-sm text-ink/45 font-light text-center py-8">
                  Aucun message pour l'instant. Notre équipe vous écrira ici, ou vous contactera {contactVia(s.preferredContact)}.
                </p>
              )}
              {s.messages?.map((m) => (
                <div key={m._id} className={`flex ${m.from === 'owner' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.from === 'owner' ? 'bg-ink text-white rounded-br-md' : 'bg-offwhite text-ink rounded-bl-md'
                    }`}
                  >
                    {m.from === 'admin' && <p className="text-[10px] font-mono uppercase tracking-wider text-brand-gold mb-0.5">BF IMMO</p>}
                    <p className="whitespace-pre-line break-words">{m.text}</p>
                    <p className={`text-[10px] mt-1 ${m.from === 'owner' ? 'text-white/45' : 'text-ink/35'}`}>{formatDateTime(m.createdAt)}</p>
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>

            <form onSubmit={send} className="border-t border-line p-4">
              {msgError && <p className="text-xs text-brand-redDark mb-2">{msgError}</p>}
              <div className="flex items-end gap-2">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={2}
                  maxLength={2000}
                  placeholder="Écrire à l'équipe…"
                  aria-label="Votre message"
                  className="flex-1 resize-none px-4 py-2.5 rounded-2xl border border-line focus:border-brand-gold outline-none text-sm"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  aria-label="Envoyer"
                  className="w-11 h-11 shrink-0 rounded-full bg-ink text-white flex items-center justify-center disabled:opacity-40"
                >
                  {sending ? <Loader2 size={17} className="animate-spin" /> : <Send size={16} />}
                </button>
              </div>
            </form>
          </div>
        </aside>
      </div>
    </>
  );
}

export default function OwnerSpace() {
  const { id } = useParams();
  const { state } = useLocation();

  return (
    <div className="pt-28 pb-24 bg-offwhite min-h-screen">
      <SEO title="Espace propriétaire" description="Suivez vos biens proposés à BF IMMO SARL." path="/espace-proprietaire" />
      <div className="container-bf">{id ? <SubmissionDetail id={id} justSent={Boolean(state?.justSent)} /> : <SubmissionList />}</div>
    </div>
  );
}
