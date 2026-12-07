import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  Eye,
  Users,
  UserPlus,
  Inbox,
  Building2,
  Film,
  MousePointerClick,
  RefreshCw,
  AlertTriangle,
  Loader2,
  ArrowUpRight,
  Lightbulb,
  Clock,
  CalendarDays,
  Smartphone,
  Share2,
  Target,
} from 'lucide-react';
import {
  getAnalyticsOverview,
  getAllLeads,
  getAllPropertiesAdmin,
  getAllServicesAdmin,
} from '../api/client';
import { PageHeader, Card, Segmented, KpiCard, AreaChart, MiniBars, BarList, Donut } from './ui';
import { CountUp, Trend, StatTile, Heatmap, Funnel, Gauge, HourBars, ColumnChart } from './charts';
import { TYPE_LABELS, LISTING_LABELS } from '../utils/propertyLabels';
import { DEVICE_LABELS, SERVICE_LABELS, fmt, pageLabel } from './labels';

const PERIODS = [
  { value: 7, label: '7 jours' },
  { value: 30, label: '30 jours' },
  { value: 90, label: '90 jours' },
  { value: 365, label: '1 an' },
];

const DEVICE_COLORS = { mobile: '#B8923A', tablet: '#E2231A', desktop: '#1E2027' };
const PALETTE = ['#B8923A', '#1E2027', '#E2231A', '#3E8E6A', '#7C8DB0', '#D8BD7E', '#A8140F', '#5B6770'];

const LEAD_STATUS = {
  nouveau: { label: 'Nouveau', color: '#E2231A' },
  en_cours: { label: 'En cours', color: '#D98E1F' },
  traite: { label: 'Traité', color: '#3E8E6A' },
  archive: { label: 'Archivé', color: '#9AA0A6' },
};
const PROPERTY_STATUS = {
  disponible: 'Disponible',
  nouveau: 'Nouveau',
  sous_offre: 'Sous offre',
  loue: 'Loué',
  vendu: 'Vendu',
};
const WEEKDAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

function Reveal({ i = 0, className = '', children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i, 8) * 0.06, duration: 0.5 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function timeAgo(iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.round(h / 24)} j`;
}

function Insight({ icon: Icon, title, text }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-mono uppercase tracking-wide text-ink/40">{title}</p>
        <p className="text-sm font-medium leading-snug text-ink/85">{text}</p>
      </div>
    </li>
  );
}

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

/** Repli si l'API de statistiques n'est pas encore disponible : les chiffres de base restent visibles. */
function BasicFallback({ onRetry, error }) {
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
    <>
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        <AlertTriangle size={18} className="mt-0.5 shrink-0" />
        <div className="flex-1">
          <p className="font-semibold">Les statistiques de visites ne sont pas disponibles pour le moment.</p>
          <p className="mt-0.5 font-light">
            {error || 'Le serveur est peut-être en cours de mise à jour.'} Réessayez dans une minute.
          </p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-full bg-amber-700 px-4 py-1.5 text-xs font-semibold text-white"
        >
          Réessayer
        </button>
      </div>

      {stats && (
        <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          <KpiCard icon={Inbox} label="Demandes reçues" value={fmt(stats.leads)} sub={`${stats.newLeads} nouvelle(s)`} tone="red" />
          <KpiCard icon={Building2} label="Biens publiés" value={fmt(stats.properties)} tone="gold" />
          <KpiCard icon={Users} label="Métiers actifs" value={fmt(stats.services)} tone="ink" />
        </div>
      )}
    </>
  );
}

export default function AdminDashboard() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    getAnalyticsOverview(days)
      .then(setData)
      .catch((err) => {
        setData(null);
        setError(err?.response?.data?.message || '');
      })
      .finally(() => setLoading(false));
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  // Rafraîchit les chiffres « en direct » toutes les 60 s (onglet visible uniquement)
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        getAnalyticsOverview(days).then(setData).catch(() => {});
      }
    }, 60000);
    return () => clearInterval(id);
  }, [days]);

  const periodLabel = PERIODS.find((p) => p.value === days)?.label.toLowerCase();

  // ----- Données dérivées (tolère un serveur pas encore à jour) -----
  const view = useMemo(() => {
    if (!data) return null;
    const heat = data.heatmap || [];
    const hourly = data.hourly || [];
    const prev = data.previous || {};
    const daySums = heat.map((row) => row.reduce((a, b) => a + b, 0));
    const hourSums = Array.from({ length: 24 }, (_, h) => heat.reduce((a, row) => a + (row[h] || 0), 0));
    const heatTotal = daySums.reduce((a, b) => a + b, 0);
    const bestDay = heatTotal ? daySums.indexOf(Math.max(...daySums)) : -1;
    const peakHour = heatTotal ? hourSums.indexOf(Math.max(...hourSums)) : -1;

    const devTotal = data.devices.reduce((a, d) => a + d.count, 0);
    const mobile = data.devices.find((d) => d.label === 'mobile')?.count || 0;
    const mobilePct = devTotal ? Math.round((mobile / devTotal) * 100) : 0;

    const topSource = data.sources[0];
    const visitors = data.visitors.period;
    const leadRate = visitors ? Math.round((data.leads.period / visitors) * 1000) / 10 : 0;
    const signupRate = visitors ? Math.round((data.users.period / visitors) * 1000) / 10 : 0;
    const f = data.funnel || { visitors, viewedProperty: 0, leads: data.leads.period };
    const viewRate = f.visitors ? Math.round((f.viewedProperty / f.visitors) * 100) : 0;

    return {
      heat,
      hourly,
      prev,
      daySums,
      bestDay,
      peakHour,
      mobilePct,
      topSource,
      leadRate,
      signupRate,
      viewRate,
      funnel: f,
      visitorsSpark: data.daily.map((d) => d.visitors),
      viewsSpark: data.daily.map((d) => d.pageViews),
      usersSpark: data.users.daily.map((d) => d.users),
      leadsSpark: (data.leadsDaily || []).map((d) => d.leads),
      hasTraffic: data.pageViews > 0,
    };
  }, [data]);

  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div>
      <PageHeader
        title="Tableau de bord"
        subtitle={
          data
            ? `Vue d'ensemble de BF IMMO SARL · mis à jour à ${formatTime(data.generatedAt)}`
            : "Vue d'ensemble de BF IMMO SARL"
        }
        actions={
          <>
            <Segmented value={days} onChange={setDays} options={PERIODS} />
            <button
              type="button"
              onClick={load}
              disabled={loading}
              aria-label="Actualiser"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink/60 transition-colors hover:text-ink disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </>
        }
      />

      {loading && !data && (
        <div className="flex justify-center py-24">
          <Loader2 className="animate-spin text-brand-gold" size={28} />
        </div>
      )}

      {!loading && !data && <BasicFallback onRetry={load} error={error} />}

      {data && view && (
        <div className="space-y-6">
          {/* ===== Bandeau principal ===== */}
          <Reveal i={0}>
            <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-ink via-[#23252e] to-[#15161b] p-6 text-white shadow-soft sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-brand-gold/25 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 left-10 h-60 w-60 rounded-full bg-brand-red/15 blur-3xl" />

              <div className="relative grid items-end gap-8 lg:grid-cols-[1.1fr_1fr]">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-brand-goldSoft/80">
                    {today}
                  </p>
                  <p className="mt-3 text-sm font-light text-white/60">Visiteurs aujourd'hui</p>
                  <p className="mt-1 font-sans text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">
                    <CountUp value={data.visitors.today} />
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-3 py-1.5 font-semibold text-emerald-300">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                      </span>
                      {fmt(data.visitors.online)} en ligne maintenant
                    </span>
                    <span className="rounded-full bg-white/10 px-3 py-1.5 font-medium text-white/75">
                      {fmt(data.visitors.last7)} cette semaine
                    </span>
                    <span className="rounded-full bg-white/10 px-3 py-1.5 font-medium text-white/75">
                      {fmt(data.visitors.allTime)} depuis le début
                    </span>
                  </div>
                </div>

                <div>
                  <p className="mb-3 flex items-center justify-between text-xs text-white/55">
                    <span>Visiteurs par heure · 24 dernières heures</span>
                  </p>
                  {view.hourly.length === 24 ? (
                    <HourBars data={view.hourly} color="#D8BD7E" light />
                  ) : (
                    <p className="text-sm font-light text-white/40">Disponible après la mise à jour du serveur.</p>
                  )}
                </div>
              </div>
            </section>
          </Reveal>

          {/* ===== Chiffres clés ===== */}
          <Reveal i={1}>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <StatTile
                icon={Users}
                label={`Visiteurs (${periodLabel})`}
                value={data.visitors.period}
                tone="gold"
                trend={<Trend current={data.visitors.period} previous={view.prev.visitors} />}
                spark={view.visitorsSpark}
                sub="personnes différentes"
              />
              <StatTile
                icon={MousePointerClick}
                label="Pages vues"
                value={data.pageViews}
                tone="ink"
                trend={<Trend current={data.pageViews} previous={view.prev.pageViews} />}
                spark={view.viewsSpark}
                sub={
                  data.visitors.period
                    ? `${(data.pageViews / data.visitors.period).toFixed(1).replace('.', ',')} pages par visiteur`
                    : undefined
                }
              />
              <StatTile
                icon={UserPlus}
                label="Utilisateurs inscrits"
                value={data.users.total}
                tone="green"
                trend={<Trend current={data.users.period} previous={view.prev.users} />}
                spark={view.usersSpark}
                sub={`+${fmt(data.users.period)} sur la période`}
              />
              <StatTile
                icon={Inbox}
                label="Demandes reçues"
                value={data.leads.total}
                tone="red"
                trend={<Trend current={data.leads.period} previous={view.prev.leads} />}
                spark={view.leadsSpark}
                sub={`${fmt(data.leads.new)} à traiter · ${fmt(data.leads.period)} sur la période`}
              />
              <StatTile icon={Building2} label="Biens publiés" value={data.content.properties} tone="ink" sub={`${fmt(data.content.services)} métiers actifs`} />
              <StatTile icon={Film} label="Vidéos en ligne" value={data.content.videos} tone="red" sub="dans la Galerie Vidéo" />
              <StatTile icon={Target} label="Taux de demande" value={view.leadRate} decimals={1} suffix=" %" tone="gold" sub="demandes ÷ visiteurs" />
              <StatTile icon={Smartphone} label="Visiteurs sur téléphone" value={view.mobilePct} suffix=" %" tone="green" sub="sur la période" />
            </div>
          </Reveal>

          {/* ===== Courbe + points à retenir ===== */}
          <Reveal i={2}>
            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
              <Card title="Visites du site" hint={`Visiteurs uniques et pages vues · ${periodLabel}`}>
                {!view.hasTraffic ? (
                  <p className="py-10 text-center text-sm font-light text-ink/50">
                    Le comptage vient de démarrer : les premières visites apparaîtront ici dès que des visiteurs
                    naviguent sur le site.
                  </p>
                ) : (
                  <AreaChart
                    data={data.daily}
                    series={[
                      { key: 'visitors', label: 'Visiteurs', color: '#B8923A', fill: true },
                      { key: 'pageViews', label: 'Pages vues', color: '#1E2027' },
                    ]}
                  />
                )}
              </Card>

              <Card title="À retenir" hint="L'essentiel en un coup d'œil" right={<Lightbulb size={18} className="text-brand-gold" />}>
                {!view.hasTraffic ? (
                  <p className="text-sm font-light text-ink/50">Les points clés s'afficheront dès les premières visites.</p>
                ) : (
                  <ul className="space-y-4">
                    {view.bestDay >= 0 && (
                      <Insight
                        icon={CalendarDays}
                        title="Meilleur jour"
                        text={`Le ${WEEKDAYS[view.bestDay]} attire le plus de monde (${fmt(view.daySums[view.bestDay])} pages vues).`}
                      />
                    )}
                    {view.peakHour >= 0 && (
                      <Insight icon={Clock} title="Heure de pointe" text={`Le pic d'affluence est vers ${view.peakHour} h.`} />
                    )}
                    <Insight icon={Smartphone} title="Appareil" text={`${view.mobilePct} % des visiteurs utilisent un téléphone.`} />
                    {view.topSource && (
                      <Insight icon={Share2} title="Source n°1" text={`${view.topSource.label} amène le plus de visiteurs.`} />
                    )}
                    <Insight
                      icon={Target}
                      title="Conversion"
                      text={`${String(view.leadRate).replace('.', ',')} % des visiteurs envoient une demande, ${String(view.signupRate).replace('.', ',')} % créent un compte.`}
                    />
                  </ul>
                )}
              </Card>
            </div>
          </Reveal>

          {/* ===== Entonnoir + jauges ===== */}
          <Reveal i={3}>
            <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
              <Card title="Parcours des visiteurs" hint={`Du premier clic à la demande · ${periodLabel}`}>
                <Funnel
                  steps={[
                    { label: 'Visiteurs du site', value: view.funnel.visitors, color: '#1E2027' },
                    { label: 'Ont consulté la fiche d’un bien', value: view.funnel.viewedProperty, color: '#B8923A' },
                    { label: 'Ont envoyé une demande', value: view.funnel.leads, color: '#E2231A' },
                  ]}
                />
              </Card>
              <Card title="Indicateurs de performance">
                <div className="grid grid-cols-3 gap-2">
                  <Gauge percent={view.viewRate} label="Consultent un bien" color="#B8923A" size={96} />
                  <Gauge percent={view.leadRate} label="Envoient une demande" color="#E2231A" size={96} />
                  <Gauge percent={view.signupRate} label="Créent un compte" color="#3E8E6A" size={96} />
                </div>
              </Card>
            </div>
          </Reveal>

          {/* ===== Quand viennent-ils ? ===== */}
          {view.heat.length === 7 && (
            <Reveal i={4}>
              <Card title="Quand vos visiteurs arrivent" hint={`Pages vues par jour de la semaine et par heure · ${periodLabel}`}>
                <div className="grid items-start gap-6 xl:grid-cols-[1.8fr_1fr]">
                  <Heatmap matrix={view.heat} />
                  <div>
                    <p className="mb-3 text-xs font-medium text-ink/55">Pages vues par jour de la semaine</p>
                    <ColumnChart
                      items={['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((label, i) => ({ label, value: view.daySums[i] }))}
                    />
                  </div>
                </div>
              </Card>
            </Reveal>
          )}

          {/* ===== Trafic ===== */}
          <Reveal i={5}>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Provenance du trafic" hint="Comment les visiteurs arrivent sur le site">
                <Donut
                  unit="arrivées"
                  items={data.sources.map((s, i) => ({ label: s.label, value: s.count, color: PALETTE[i % PALETTE.length] }))}
                />
              </Card>
              <Card title="Appareils" hint="Téléphone, tablette ou ordinateur">
                <Donut
                  items={data.devices.map((d) => ({
                    label: DEVICE_LABELS[d.label] || d.label,
                    value: d.count,
                    color: DEVICE_COLORS[d.label] || '#999',
                  }))}
                />
              </Card>
            </div>
          </Reveal>

          {/* ===== Contenus les plus consultés ===== */}
          <Reveal i={6}>
            <div className="grid gap-6 lg:grid-cols-3">
              <Card title="Biens les plus consultés" right={<Link to="/admin/biens" className="text-xs font-semibold text-brand-gold hover:underline">Gérer</Link>}>
                <BarList
                  items={data.topProperties.map((p) => ({ key: p.path, label: p.title, value: p.views, sub: `${fmt(p.visitors)} visiteur(s)` }))}
                  empty="Aucune fiche de bien consultée sur la période."
                />
              </Card>
              <Card title="Vidéos les plus vues" hint="Galerie Vidéo">
                <BarList
                  color="#E2231A"
                  items={data.topVideos.map((p) => ({ key: p.path, label: p.title, value: p.views, sub: `${fmt(p.visitors)} visiteur(s)` }))}
                  empty="Aucune vidéo consultée sur la période."
                />
              </Card>
              <Card title="Pages les plus vues">
                <BarList color="#1E2027" items={data.topPages.map((p) => ({ key: p.path, label: pageLabel(p.path), value: p.views }))} />
              </Card>
            </div>
          </Reveal>

          {/* ===== Demandes ===== */}
          <Reveal i={7}>
            <div className="grid gap-6 lg:grid-cols-3">
              <Card title="Demandes par service" right={<Link to="/admin/demandes" className="flex items-center gap-1 text-xs font-semibold text-brand-gold hover:underline">Voir tout <ArrowUpRight size={12} /></Link>}>
                <BarList
                  color="#E2231A"
                  items={data.leads.byService.map((s) => ({ label: SERVICE_LABELS[s.label] || s.label, value: s.count }))}
                  empty="Aucune demande sur la période."
                />
              </Card>
              <Card title="État des demandes" hint="Toutes périodes">
                <Donut
                  unit="demandes"
                  items={(data.leadsByStatus || []).map((s) => ({
                    label: LEAD_STATUS[s.label]?.label || s.label,
                    value: s.count,
                    color: LEAD_STATUS[s.label]?.color || '#999',
                  }))}
                />
              </Card>
              <Card title="Demandes par jour" hint={periodLabel}>
                <MiniBars data={data.leadsDaily || []} valueKey="leads" color="#E2231A" height={120} />
              </Card>
            </div>
          </Reveal>

          {/* ===== Catalogue ===== */}
          {data.catalog && (
            <Reveal i={8}>
              <div className="grid gap-6 lg:grid-cols-3">
                <Card title="Biens : vente ou location" hint="Biens publiés">
                  <Donut
                    unit="biens"
                    items={data.catalog.byListing.map((r, i) => ({ label: LISTING_LABELS[r.label] || r.label, value: r.count, color: PALETTE[i % PALETTE.length] }))}
                  />
                </Card>
                <Card title="Types de biens">
                  <BarList items={data.catalog.byType.slice(0, 6).map((r) => ({ label: TYPE_LABELS[r.label] || r.label, value: r.count }))} />
                </Card>
                <Card title="Disponibilité">
                  <BarList color="#3E8E6A" items={data.catalog.byStatus.map((r) => ({ label: PROPERTY_STATUS[r.label] || r.label, value: r.count }))} />
                </Card>
              </div>
            </Reveal>
          )}

          {/* ===== Activité récente ===== */}
          {data.recent && (
            <Reveal i={9}>
              <div className="grid gap-6 lg:grid-cols-2">
                <Card title="Dernières demandes" right={<Link to="/admin/demandes" className="text-xs font-semibold text-brand-gold hover:underline">Tout voir</Link>}>
                  {data.recent.leads.length === 0 ? (
                    <p className="py-4 text-sm font-light text-ink/45">Aucune demande pour l'instant.</p>
                  ) : (
                    <ul className="divide-y divide-line/60">
                      {data.recent.leads.map((l) => (
                        <li key={l._id} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">{l.fullName}</p>
                            <p className="text-xs font-light text-ink/50">{SERVICE_LABELS[l.service] || l.service}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <span
                              className="rounded-full px-2.5 py-1 text-[10.5px] font-bold"
                              style={{ background: `${LEAD_STATUS[l.status]?.color || '#999'}1f`, color: LEAD_STATUS[l.status]?.color || '#666' }}
                            >
                              {LEAD_STATUS[l.status]?.label || l.status}
                            </span>
                            <p className="mt-1 text-[11px] text-ink/40">{timeAgo(l.createdAt)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card title="Nouveaux inscrits" right={<Link to="/admin/utilisateurs" className="text-xs font-semibold text-brand-gold hover:underline">Voir la liste</Link>}>
                  {data.recent.users.length === 0 ? (
                    <p className="py-4 text-sm font-light text-ink/45">Aucun inscrit pour l'instant.</p>
                  ) : (
                    <ul className="divide-y divide-line/60">
                      {data.recent.users.map((u) => (
                        <li key={u._id} className="flex items-center justify-between gap-3 py-3">
                          <span className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gold/15 text-sm font-bold text-brand-gold">
                              {(u.fullName || '?').trim().charAt(0).toUpperCase()}
                            </span>
                            <span className="truncate text-sm font-semibold text-ink">{u.fullName}</span>
                          </span>
                          <span className="shrink-0 text-[11px] text-ink/40">{timeAgo(u.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-4 border-t border-line/60 pt-4">
                    <p className="mb-2 text-xs font-medium text-ink/55">Inscriptions · {periodLabel}</p>
                    <MiniBars data={data.users.daily} valueKey="users" color="#3E8E6A" height={60} />
                  </div>
                </Card>
              </div>
            </Reveal>
          )}

          <p className="rounded-2xl bg-ink px-6 py-5 text-sm font-light leading-relaxed text-white/80">
            <span className="mr-2 font-mono text-[11px] uppercase tracking-[0.2em] text-brand-goldSoft">Rappel</span>
            Tout ce que vous modifiez ici (métiers, biens, textes, base de connaissance de l'Assistant IA)
            s'affiche immédiatement sur la plateforme publique. Les statistiques sont anonymes : aucune adresse IP
            ni donnée personnelle n'est enregistrée. Chaque visite du site public est comptée (les pages
            d'administration ne le sont pas).
          </p>
        </div>
      )}
    </div>
  );
}
