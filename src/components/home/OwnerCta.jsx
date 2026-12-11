import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Camera, MessageCircle, UserPlus } from 'lucide-react';

const STEPS = [
  { icon: UserPlus, title: 'Créez votre compte', text: 'Inscription gratuite, ou connexion si vous avez déjà un compte.' },
  { icon: Camera, title: 'Décrivez votre bien', text: 'Informations, photos et vidéos : villa, appartement, terrain…' },
  { icon: MessageCircle, title: 'Nous vous répondons', text: 'Par téléphone, WhatsApp, e-mail ou dans votre espace.' },
];

// Bandeau d'accueil : accès à l'espace propriétaire (« Proposer mon bien »).
export default function OwnerCta() {
  return (
    <section className="bg-offwhite py-16 sm:py-20">
      <div className="container-bf">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-[32px] bg-ink text-white p-8 sm:p-12 lg:p-14"
        >
          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-gold/20 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-brand-goldSoft">
                Nouveau · Espace propriétaire
              </span>
              <h2 className="mt-3 font-sans text-3xl font-extrabold leading-tight sm:text-4xl">
                Vous êtes propriétaire&nbsp;? Proposez-nous votre bien.
              </h2>
              <p className="mt-4 max-w-xl font-light text-white/65">
                Vous avez une villa, un appartement, un terrain ou un immeuble à vendre, à louer ou à faire gérer&nbsp;?
                Envoyez-le en ligne avec vos photos et vidéos&nbsp;: notre équipe étudie votre dossier et vous recontacte.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/proposer-mon-bien"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-red px-7 py-3.5 font-semibold text-white transition-transform hover:-translate-y-0.5"
                >
                  Proposer mon bien <ArrowRight size={18} />
                </Link>
                <Link
                  to="/espace-proprietaire"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 px-7 py-3.5 font-semibold text-white/85 transition-colors hover:border-brand-gold hover:text-white"
                >
                  Suivre mes propositions
                </Link>
              </div>
            </div>
            <ol className="space-y-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex items-start gap-4 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-gold text-ink">
                    <s.icon size={20} />
                  </span>
                  <span>
                    <span className="block font-semibold">
                      {i + 1}. {s.title}
                    </span>
                    <span className="block text-sm font-light text-white/60">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
