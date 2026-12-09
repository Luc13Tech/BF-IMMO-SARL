import React, { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Mail, Phone, Search, Heart } from 'lucide-react';
import { getAllUsersAdmin } from '../api/client';
import { PageHeader, Card, EmptyState, Skeleton } from './ui';
import { downloadCsv, fmt } from './labels';

const PAGE_SIZE = 25;

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

export default function UsersManager() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    getAllUsersAdmin()
      .then(setUsers)
      .catch((err) =>
        setError(err?.response?.data?.message || 'Impossible de charger la liste. Réessayez dans un instant.')
      )
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return users;
    return users.filter((u) =>
      [u.fullName, u.email, u.phone].some((v) => String(v || '').toLowerCase().includes(needle))
    );
  }, [users, q]);

  useEffect(() => setPage(1), [q]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const last30 = useMemo(() => {
    const limit = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return users.filter((u) => new Date(u.createdAt).getTime() >= limit).length;
  }, [users]);

  function exportCsv() {
    downloadCsv('utilisateurs-bf-immo.csv', [
      ['Nom', 'E-mail', 'Téléphone', 'Inscrit le', 'Favoris'],
      ...filtered.map((u) => [u.fullName, u.email, u.phone, formatDate(u.createdAt), u.favoritesCount]),
    ]);
  }

  return (
    <div>
      <PageHeader
        title="Utilisateurs inscrits"
        subtitle={`${fmt(users.length)} compte(s) · ${fmt(last30)} nouveau(x) ces 30 derniers jours`}
        actions={
          <button
            type="button"
            onClick={exportCsv}
            disabled={!filtered.length}
            className="flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Download size={14} /> Exporter (CSV)
          </button>
        }
      />

      <Card>
        <label className="relative block">
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gink/35" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher par nom, e-mail ou téléphone"
            aria-label="Rechercher un utilisateur"
            className="w-full rounded-xl border border-gline py-2.5 pl-11 pr-4 text-sm outline-none focus:border-forest"
          />
        </label>

        {loading ? (
        <div className="mt-6 space-y-3" role="status" aria-label="Chargement">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-[18px]" />
          ))}
        </div>
        ) : error ? (
          <EmptyState>{error}</EmptyState>
        ) : filtered.length === 0 ? (
          <EmptyState>{users.length ? 'Aucun résultat pour cette recherche.' : "Aucun utilisateur inscrit pour l'instant."}</EmptyState>
        ) : (
          <>
            <div className="mt-5 hidden overflow-hidden rounded-2xl border border-gline/70 md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory font-mono text-[10.5px] uppercase tracking-wide text-gink/45">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nom</th>
                    <th className="px-4 py-3 font-medium">Contact</th>
                    <th className="px-4 py-3 font-medium">Inscrit le</th>
                    <th className="px-4 py-3 text-right font-medium">Favoris</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gline/60">
                  {visible.map((u) => (
                    <tr key={u._id} className="hover:bg-ivory/60">
                      <td className="px-4 py-3">
                        <span className="font-semibold text-gink">{u.fullName}</span>
                        {!u.active && (
                          <span className="ml-2 rounded-full bg-forest/10 px-2 py-0.5 text-[10px] font-semibold text-gink/50">
                            Désactivé
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gink/65">
                        <a href={`mailto:${u.email}`} className="flex items-center gap-1.5 hover:text-gink">
                          <Mail size={13} /> {u.email}
                        </a>
                        {u.phone && (
                          <a href={`tel:${u.phone}`} className="mt-0.5 flex items-center gap-1.5 hover:text-gink">
                            <Phone size={13} /> {u.phone}
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gink/55">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-gink/60">{fmt(u.favoritesCount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="mt-5 space-y-3 md:hidden">
              {visible.map((u) => (
                <li key={u._id} className="rounded-2xl border border-gline/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-gink">{u.fullName}</p>
                    <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] text-gink/45">
                      <Heart size={11} /> {fmt(u.favoritesCount)}
                    </span>
                  </div>
                  <a href={`mailto:${u.email}`} className="mt-1.5 flex items-center gap-1.5 break-all text-sm text-gink/65">
                    <Mail size={13} className="shrink-0" /> {u.email}
                  </a>
                  {u.phone && (
                    <a href={`tel:${u.phone}`} className="mt-1 flex items-center gap-1.5 text-sm text-gink/65">
                      <Phone size={13} /> {u.phone}
                    </a>
                  )}
                  <p className="mt-2 text-xs text-gink/40">Inscrit le {formatDate(u.createdAt)}</p>
                </li>
              ))}
            </ul>

            {pages > 1 && (
              <div className="mt-5 flex items-center justify-between text-sm text-gink/55">
                <span>
                  Page {page} sur {pages} · {fmt(filtered.length)} résultat(s)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="rounded-full border border-gline px-4 py-1.5 text-xs font-semibold disabled:opacity-40"
                  >
                    Précédent
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(pages, p + 1))}
                    disabled={page === pages}
                    className="rounded-full border border-gline px-4 py-1.5 text-xs font-semibold disabled:opacity-40"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
