import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  Inbox,
  RefreshCw,
  Users,
  Globe,
  AlertTriangle,
} from 'lucide-react';
import { getAnalyticsOverview, getCachedOverview, getAllLeads, getAllPropertiesAdmin, getAllServicesAdmin } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PageHeader, Card, AreaChart, Skeleton, SkeletonGrid } from './ui';
import { CountUp, Trend, StatTile } from './charts';
import { SERVICE_LABELS, fmt } from './labels';

const LEAD_STATUS = {
  nouveau: { label: 'Nouveau', color: '#B5603B' },
  en_cours: { label: 'En cours', color: '#B7791F' },
  traite: { label: 'Traité', color: '#2F7A52' },
  archive: { label: 'Archivé', color: '#9A938A' },
};

function timeAgo(iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.round(h / 24)} j`;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Bonsoir';
  if (h < 18) return 'Bonjour';
  return 'Bonsoir';
}

function Reveal({ i = 0, className = '', children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i, 4) * 0.025, duration: 0.2 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Shortcut({ to, icon: Icon, title, text }) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3.5 rounded-2xl border border-gline bg-white p-4 shadow-gnah transition-all hover:-translate-y-0.5 hover:border-sun/50"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest text-sun-l transition-colors group-hover:bg-sun group-hover:text-white">
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-gink">{title}</span>
        <span className="block truncate text-xs font-light text-gink/50">{text}</span>
      </span>
      <ArrowUpRight size={16} className="shrink-0 text-gink/25 transition-colors group-hover:text-terra" />
    </Link>
  );
}

/** Repli si l'API de statistiques n'est pas disponible : les chiffres de base restent visibles. */
function BasicFallback({ onRetry }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    Promise.all([getAllLeads(), getAllPropertiesAdmin(), getAllServicesAdmin()])
      .then(([leads, properties, services]) =>
        setStats({
          leads: leads.length,
          newLeads: leads.filter((l) => l.status === 'nouveau').length,
          properties: properties.length,
          services: services.filter((s) => s.active).length,
        })
      )
      .catch(() => setStats(null));
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        <AlertTriangle size={18} className="mt-0.5 shrink-0" />
        <div className="flex-1">
          <p className="font-semibold">Les statistiques de visites ne sont pas disponibles pour le moment.</p>
          <p className="mt-0.5 font-light">Le serveur est peut-être en cours de mise à jour. Réessayez dans une minute.</p>
        </div>
        <button type="button" onClick={onRetry} className="shrink-0 rounded-full bg-amber-700 px-4 py-1.5 text-xs font-semibold text-white">
          Réessayer
        </button>
      </div>
      {stats && (
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <StatTile icon={Inbox} label="Demandes reçues" value={stats.leads} tone="red" sub={`${stats.newLeads} à traiter`} />
          <StatTile icon={Building2} label="Biens publiés" value={stats.properties} tone="gold" />
          <StatTile icon={Users} label="Métiers actifs" value={stats.services} tone="ink" />
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const { admin } = useAuth();
  const [data, setData] = useState(() => getCachedOverview(7));
  const [loading, setLoading] = useState(() => !getCachedOverview(7));

  const load = useCallback(() => {
    if (!getCachedOverview(7)) setLoading(true);
    getAnalyticsOverview(7)
      .then(setData)
      .catch(() => {
        if (!getCachedOverview(7)) setData(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') getAnalyticsOverview(7).then(setData).catch(() => {});
    }, 60000);
    return () => clearInterval(id);
  }, []);

  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const name = (admin?.email || '').split('@')[0];
  const prev = data?.previous || {};

  return (
    <div>
      <PageHeader
        title={`${greeting()}${name ? `, ${name}` : ''}`}
        subtitle={`${today.charAt(0).toUpperCase()}${today.slice(1)} · voici l'essentiel de BF IMMO SARL`}
        actions={
          <button
            type="button"
            onClick={load}
            disabled={loading}
            aria-label="Actualiser"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gline bg-white text-gink/60 transition-colors hover:text-gink disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        }
      />

      {loading && !data && (
        <div className="space-y-6">
          <Skeleton className="h-44 rounded-[18px]" />
          <SkeletonGrid count={4} className="grid-cols-2 lg:grid-cols-4" cardClass="h-32" />
        </div>
      )}

      {!loading && !data && <BasicFallback onRetry={load} />}

      {data && (
        <div className="space-y-6">
          {/* ===== Aujourd'hui ===== */}
          <Reveal i={0}>
            <section className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-forest via-[#27503b] to-forest-d p-6 text-white shadow-gnah sm:p-8">
              <div className="pointer-events-none absolute -right-14 -top-20 h-64 w-64 rounded-full bg-sun/25 blur-3xl" />
              <div className="relative flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p className="text-sm font-light text-white/60">Visiteurs aujourd'hui</p>
                  <p className="mt-1 text-6xl font-bold leading-none tracking-tight sm:text-7xl">
                    <CountUp value={data.visitors.today} />
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-3.5 py-2 font-semibold text-emerald-300">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    {fmt(data.visitors.online)} en ligne
                  </span>
                  <span className="rounded-full bg-white/10 px-3.5 py-2 font-medium text-white/75">{fmt(data.visitors.last7)} cette semaine</span>
                  <span className="rounded-full bg-white/10 px-3.5 py-2 font-medium text-white/75">{fmt(data.visitors.allTime)} depuis le début</span>
                </div>
              </div>
            </section>
          </Reveal>

          {/* ===== 4 chiffres essentiels ===== */}
          <Reveal i={1}>
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
              <StatTile
                icon={Users}
                label="Visiteurs · 7 jours"
                value={data.visitors.period}
                tone="gold"
                trend={<Trend current={data.visitors.period} previous={prev.visitors} />}
              />
              <StatTile icon={Inbox} label="Demandes à traiter" value={data.leads.new} tone="red" sub={`${fmt(data.leads.total)} reçues au total`} />
              <StatTile icon={Building2} label="Biens publiés" value={data.content.properties} tone="ink" sub={`${fmt(data.content.videos)} vidéo(s) en ligne`} />
              <StatTile icon={Users} label="Utilisateurs inscrits" value={data.users.total} tone="green" sub={`+${fmt(data.users.period)} cette semaine`} />
            </div>
          </Reveal>

          {/* ===== Courbe + raccourcis ===== */}
          <Reveal i={2}>
            <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
              <Card
                title="Visites des 7 derniers jours"
                right={
                  <Link to="/admin/statistiques" className="flex items-center gap-1 text-xs font-semibold text-terra hover:underline">
                    Toutes les statistiques <ArrowUpRight size={12} />
                  </Link>
                }
              >
                {data.pageViews === 0 ? (
                  <p className="py-10 text-center text-sm font-light text-gink/50">Les premières visites apparaîtront ici.</p>
                ) : (
                  <AreaChart
                    height={240}
                    data={data.daily}
                    series={[
                      { key: 'visitors', label: 'Visiteurs', color: '#2F5D46', fill: true },
                      { key: 'pageViews', label: 'Pages vues', color: '#B5603B', dash: '5 4', width: 1.6 },
                    ]}
                  />
                )}
              </Card>

              <div className="space-y-3">
                <Shortcut to="/admin/biens" icon={Building2} title="Gérer les biens" text="Ajouter, modifier, vidéos" />
                <Shortcut to="/admin/demandes" icon={Inbox} title="Voir les demandes" text={`${fmt(data.leads.new)} à traiter`} />
                <Shortcut to="/admin/statistiques" icon={BarChart3} title="Statistiques" text="Visiteurs, provenance, appareils" />
                <Shortcut to="/admin/contenu" icon={Globe} title="Contenu du site" text="Modifier les textes" />
              </div>
            </div>
          </Reveal>

          {/* ===== Activité récente ===== */}
          {data.recent && (
            <Reveal i={3}>
              <div className="grid gap-6 lg:grid-cols-2">
                <Card title="Dernières demandes" right={<Link to="/admin/demandes" className="text-xs font-semibold text-terra hover:underline">Tout voir</Link>}>
                  {data.recent.leads.length === 0 ? (
                    <p className="py-4 text-sm font-light text-gink/45">Aucune demande pour l'instant.</p>
                  ) : (
                    <ul className="divide-y divide-gline/60">
                      {data.recent.leads.map((l) => (
                        <li key={l._id} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gink">{l.fullName}</p>
                            <p className="text-xs font-light text-gink/50">{SERVICE_LABELS[l.service] || l.service}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <span
                              className="rounded-full px-2.5 py-1 text-[10.5px] font-bold"
                              style={{ background: `${LEAD_STATUS[l.status]?.color || '#999'}1f`, color: LEAD_STATUS[l.status]?.color || '#666' }}
                            >
                              {LEAD_STATUS[l.status]?.label || l.status}
                            </span>
                            <p className="mt-1 text-[11px] text-gink/40">{timeAgo(l.createdAt)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card title="Nouveaux inscrits" right={<Link to="/admin/utilisateurs" className="text-xs font-semibold text-terra hover:underline">Voir la liste</Link>}>
                  {data.recent.users.length === 0 ? (
                    <p className="py-4 text-sm font-light text-gink/45">Aucun inscrit pour l'instant.</p>
                  ) : (
                    <ul className="divide-y divide-gline/60">
                      {data.recent.users.map((u) => (
                        <li key={u._id} className="flex items-center justify-between gap-3 py-3">
                          <span className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sun/15 text-sm font-bold text-terra">
                              {(u.fullName || '?').trim().charAt(0).toUpperCase()}
                            </span>
                            <span className="truncate text-sm font-semibold text-gink">{u.fullName}</span>
                          </span>
                          <span className="shrink-0 text-[11px] text-gink/40">{timeAgo(u.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            </Reveal>
          )}
        </div>
      )}
    </div>
  );
}
