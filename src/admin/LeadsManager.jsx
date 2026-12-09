import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Trash2, Phone, Mail, Search, Download } from 'lucide-react';
import { getAllLeads, updateLeadStatus, deleteLead } from '../api/client';
import { PageHeader, Skeleton } from './ui';
import { downloadCsv, fmt, SERVICE_LABELS } from './labels';

const SERVICES = [
  { value: '', label: 'Tous les services' },
  ...Object.entries(SERVICE_LABELS).map(([value, label]) => ({ value, label })),
];

const STATUS = [
  { value: 'nouveau', label: 'Nouveau', color: 'bg-gdanger/10 text-gdanger' },
  { value: 'en_cours', label: 'En cours', color: 'bg-amber-50 text-amber-700' },
  { value: 'traite', label: 'Traité', color: 'bg-emerald-50 text-emerald-700' },
  { value: 'archive', label: 'Archivé', color: 'bg-forest/10 text-gink/50' },
];

function formatDateTime(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function LeadsManager() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');

  function load() {
    setLoading(true);
    getAllLeads(filter ? { service: filter } : {})
      .then(setLeads)
      .finally(() => setLoading(false));
  }

  useEffect(load, [filter]);

  async function handleStatusChange(id, status) {
    setLeads((list) => list.map((l) => (l._id === id ? { ...l, status } : l)));
    await updateLeadStatus(id, status);
  }

  async function handleDelete(id) {
    if (!confirm('Supprimer cette demande ?')) return;
    await deleteLead(id);
    setLeads((list) => list.filter((l) => l._id !== id));
  }

  const counts = useMemo(() => {
    const c = { '': leads.length };
    STATUS.forEach((s) => {
      c[s.value] = leads.filter((l) => l.status === s.value).length;
    });
    return c;
  }, [leads]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter && l.status !== statusFilter) return false;
      if (!needle) return true;
      return [l.fullName, l.email, l.phone, l.message].some((v) =>
        String(v || '').toLowerCase().includes(needle)
      );
    });
  }, [leads, statusFilter, q]);

  function exportCsv() {
    downloadCsv('demandes-bf-immo.csv', [
      ['Date', 'Service', 'Nom', 'Téléphone', 'E-mail', 'Statut', 'Message'],
      ...visible.map((l) => [
        formatDateTime(l.createdAt),
        SERVICE_LABELS[l.service] || l.service,
        l.fullName,
        l.phone,
        l.email,
        STATUS.find((s) => s.value === l.status)?.label || l.status,
        l.message,
      ]),
    ]);
  }

  return (
    <div>
      <PageHeader
        title="Demandes reçues"
        subtitle={`${fmt(counts.nouveau)} nouvelle(s) · ${fmt(leads.length)} demande(s) au total`}
        actions={
          <>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filtrer par service"
              className="rounded-xl border border-gline bg-white px-4 py-2.5 text-sm outline-none focus:border-forest"
            >
              {SERVICES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={exportCsv}
              disabled={!visible.length}
              className="flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Download size={14} /> Exporter (CSV)
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {[{ value: '', label: 'Toutes' }, ...STATUS].map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setStatusFilter(s.value)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === s.value
                  ? 'border-forest bg-forest text-white'
                  : 'border-gline bg-white text-gink/60 hover:text-gink'
              }`}
            >
              {s.label} <span className="ml-1 opacity-60">{fmt(counts[s.value])}</span>
            </button>
          ))}
        </div>

        <label className="relative ml-auto block w-full sm:w-72">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gink/35" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher (nom, téléphone, e-mail…)"
            aria-label="Rechercher une demande"
            className="w-full rounded-xl border border-gline bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-forest"
          />
        </label>
      </div>

      {loading ? (
        <div className="mt-6 space-y-3" role="status" aria-label="Chargement">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-[18px]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-10 font-light text-gink/50">Aucune demande pour ce filtre.</p>
      ) : (
        <div className="mt-6 space-y-4">
          {visible.map((lead, i) => (
            <motion.div
              key={lead._id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 8) * 0.04 }}
              className="rounded-[18px] border border-gline bg-white p-6 shadow-gnah"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10.5px] uppercase tracking-wide text-terra">
                      {SERVICE_LABELS[lead.service] || lead.service}
                    </span>
                    <span className="text-xs text-gink/30">{formatDateTime(lead.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 font-bold text-gink">{lead.fullName}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gink/55">
                    <a href={`tel:${lead.phone}`} className="flex items-center gap-1.5 hover:text-gink">
                      <Phone size={13} /> {lead.phone}
                    </a>
                    {lead.email && (
                      <a href={`mailto:${lead.email}`} className="flex items-center gap-1.5 break-all hover:text-gink">
                        <Mail size={13} /> {lead.email}
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={lead.status}
                    onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                    aria-label="Statut de la demande"
                    className={`rounded-full border-0 px-3 py-1.5 text-xs font-semibold outline-none ${
                      STATUS.find((s) => s.value === lead.status)?.color
                    }`}
                  >
                    {STATUS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleDelete(lead._id)}
                    aria-label="Supprimer la demande"
                    className="p-2 text-gink/30 transition-colors hover:text-gdanger"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {lead.data && Object.keys(lead.data).length > 0 && (
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5 border-t border-gline pt-4">
                  {Object.entries(lead.data).map(([key, value]) => (
                    <span key={key} className="text-xs text-gink/55">
                      <span className="font-mono text-gink/35">{key} :</span> {String(value)}
                    </span>
                  ))}
                </div>
              )}

              {lead.message && (
                <p className="mt-3 text-sm font-light italic text-gink/65">« {lead.message} »</p>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
