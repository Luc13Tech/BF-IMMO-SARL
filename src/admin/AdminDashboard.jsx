import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import {
  getAnalyticsOverview,
  getAllLeads,
  getAllPropertiesAdmin,
  getAllServicesAdmin,
} from '../api/client';
import { PageHeader, Card, Segmented, KpiCard, AreaChart, MiniBars, BarList, Donut } from './ui';
import { DEVICE_LABELS, SERVICE_LABELS, fmt, pageLabel } from './labels';

const PERIODS = [
  { value: 7, label: '7 jours' },
  { value: 30, label: '30 jours' },
  { value: 90, label: '90 jours' },
  { value: 365, label: '1 an' },
];

const DEVICE_COLORS = { mobile: '#B8923A', tablet: '#E2231A', desktop: '#1E2027' };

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

  // Rafraîchit le compteur « en ligne » toutes les 60 s (onglet visible uniquement)
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        getAnalyticsOverview(days).then(setData).catch(() => {});
      }
    }, 60000);
    return () => clearInterval(id);
  }, [days]);

  const periodLabel = PERIODS.find((p) => p.value === days)?.label.toLowerCase();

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

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <KpiCard
              icon={Activity}
              label="En ligne maintenant"
              value={fmt(data.visitors.online)}
              sub="actifs ces 5 dernières minutes"
              tone="green"
              pulse
            />
            <KpiCard
              icon={Eye}
              label="Visiteurs aujourd'hui"
              value={fmt(data.visitors.today)}
              sub={`7 j : ${fmt(data.visitors.last7)} · 30 j : ${fmt(data.visitors.last30)}`}
              tone="gold"
            />
            <KpiCard
              icon={Users}
              label={`Visiteurs (${periodLabel})`}
              value={fmt(data.visitors.period)}
              sub={`${fmt(data.visitors.allTime)} depuis le début`}
              tone="ink"
            />
            <KpiCard
              icon={MousePointerClick}
              label={`Pages vues (${periodLabel})`}
              value={fmt(data.pageViews)}
              sub={
                data.visitors.period
                  ? `${(data.pageViews / data.visitors.period).toFixed(1).replace('.', ',')} par visiteur`
                  : undefined
              }
              tone="ink"
            />
            <KpiCard
              icon={UserPlus}
              label="Utilisateurs inscrits"
              value={fmt(data.users.total)}
              sub={`+${fmt(data.users.period)} sur la période`}
              tone="gold"
            />
            <KpiCard
              icon={Inbox}
              label="Demandes reçues"
              value={fmt(data.leads.total)}
              sub={`${fmt(data.leads.new)} nouvelle(s) · ${fmt(data.leads.period)} sur la période`}
              tone="red"
            />
            <KpiCard icon={Building2} label="Biens publiés" value={fmt(data.content.properties)} sub={`${fmt(data.content.services)} métiers actifs`} tone="ink" />
            <KpiCard icon={Film} label="Vidéos en ligne" value={fmt(data.content.videos)} sub="dans la Galerie Vidéo" tone="ink" />
          </div>

          <Card title="Visites du site" hint={`Visiteurs uniques et pages vues · ${periodLabel}`}>
            {data.pageViews === 0 ? (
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

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Provenance du trafic" hint="Comment les visiteurs arrivent sur le site">
              <BarList
                items={data.sources.map((s) => ({ label: s.label, value: s.count }))}
                empty="Pas encore de données sur la période."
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

            <Card title="Biens les plus consultés" right={<Link to="/admin/biens" className="text-xs font-semibold text-brand-gold hover:underline">Gérer</Link>}>
              <BarList
                items={data.topProperties.map((p) => ({
                  key: p.path,
                  label: p.title,
                  value: p.views,
                  sub: `${fmt(p.visitors)} visiteur(s)`,
                }))}
                empty="Aucune fiche de bien consultée sur la période."
              />
            </Card>

            <Card title="Vidéos les plus vues" hint="Pages de la Galerie Vidéo">
              <BarList
                color="#E2231A"
                items={data.topVideos.map((p) => ({
                  key: p.path,
                  label: p.title,
                  value: p.views,
                  sub: `${fmt(p.visitors)} visiteur(s)`,
                }))}
                empty="Aucune vidéo consultée sur la période."
              />
            </Card>

            <Card title="Pages les plus vues">
              <BarList
                color="#1E2027"
                items={data.topPages.map((p) => ({ key: p.path, label: pageLabel(p.path), value: p.views }))}
              />
            </Card>

            <Card title="Demandes par service" right={<Link to="/admin/demandes" className="flex items-center gap-1 text-xs font-semibold text-brand-gold hover:underline">Voir tout <ArrowUpRight size={12} /></Link>}>
              <BarList
                color="#E2231A"
                items={data.leads.byService.map((s) => ({ label: SERVICE_LABELS[s.label] || s.label, value: s.count }))}
                empty="Aucune demande sur la période."
              />
            </Card>
          </div>

          <Card
            title="Nouvelles inscriptions"
            hint={`${fmt(data.users.period)} nouvel(le)s utilisateur(s) · ${periodLabel}`}
            right={<Link to="/admin/utilisateurs" className="flex items-center gap-1 text-xs font-semibold text-brand-gold hover:underline">Voir la liste <ArrowUpRight size={12} /></Link>}
          >
            <MiniBars data={data.users.daily} valueKey="users" />
          </Card>

          <p className="rounded-2xl bg-ink px-6 py-5 text-sm font-light leading-relaxed text-white/80">
            <span className="mr-2 font-mono text-[11px] uppercase tracking-[0.2em] text-brand-goldSoft">Rappel</span>
            Tout ce que vous modifiez ici (métiers, biens, textes, base de connaissance de l'Assistant IA)
            s'affiche immédiatement sur la plateforme publique. Les statistiques sont anonymes : aucune adresse IP
            ni donnée personnelle n'est enregistrée, et vos propres visites d'administrateur ne sont pas comptées.
          </p>
        </div>
      )}
    </div>
  );
}
