import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { fmt } from './labels';

/**
 * Petits composants partagés par l'administration (affichage uniquement).
 * Les graphiques sont dessinés en SVG : aucune bibliothèque supplémentaire.
 */

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-sans text-2xl font-extrabold text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 font-light text-ink/55">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ title, hint, right, children, className = '' }) {
  return (
    <section className={`rounded-[22px] border border-line/60 bg-white p-5 shadow-soft sm:p-6 ${className}`}>
      {(title || right) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="font-sans text-[15px] font-bold text-ink">{title}</h2>}
            {hint && <p className="mt-0.5 text-xs font-light text-ink/45">{hint}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex rounded-full border border-line bg-white p-1" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            value === o.value ? 'bg-ink text-white' : 'text-ink/55 hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function KpiCard({ icon: Icon, label, value, sub, tone = 'ink', pulse = false }) {
  const tones = {
    ink: 'bg-ink text-brand-goldSoft',
    gold: 'bg-brand-gold/15 text-brand-gold',
    red: 'bg-brand-red/10 text-brand-red',
    green: 'bg-emerald-50 text-emerald-600',
  };
  return (
    <div className="rounded-[22px] border border-line/60 bg-white p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tones[tone]}`}>
          <Icon size={19} />
        </span>
        {pulse && (
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
        )}
      </div>
      <p className="mt-4 font-sans text-[1.75rem] font-extrabold leading-none text-ink">{value}</p>
      <p className="mt-1.5 text-sm font-medium text-ink/70">{label}</p>
      {sub && <p className="mt-0.5 text-xs font-light text-ink/45">{sub}</p>}
    </div>
  );
}

function shortDate(iso) {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

/**
 * Courbe (aire) à une ou deux séries. `series` : [{ key, label, color, fill }]
 */
export function AreaChart({ data, series, height = 230 }) {
  const [hover, setHover] = useState(null);
  const W = 640;
  const H = height;
  const pad = { l: 36, r: 12, t: 12, b: 26 };

  const geo = useMemo(() => {
    const max = Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key] || 0)));
    const niceMax = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
    const innerW = W - pad.l - pad.r;
    const innerH = H - pad.t - pad.b;
    const x = (i) => pad.l + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (v) => pad.t + innerH - (v / niceMax) * innerH;
    return { niceMax, innerW, innerH, x, y };
  }, [data, series, H]);

  const ticks = [0, 1, 2, 3, 4].map((i) => Math.round((geo.niceMax / 4) * i));
  const labelEvery = Math.max(1, Math.ceil(data.length / 7));

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const ratio = (px - pad.l) / geo.innerW;
    setHover(Math.min(data.length - 1, Math.max(0, Math.round(ratio * (data.length - 1)))));
  }

  const hovered = hover !== null ? data[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-pan-y select-none"
        role="img"
        aria-label="Courbe des visites"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={s.fill ? 0.28 : 0} />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={geo.y(t)} y2={geo.y(t)} stroke="rgba(30,32,39,0.08)" />
            <text x={pad.l - 8} y={geo.y(t) + 4} textAnchor="end" fontSize="10" fill="rgba(30,32,39,0.4)">
              {fmt(t)}
            </text>
          </g>
        ))}

        {data.map((d, i) =>
          i % labelEvery === 0 || i === data.length - 1 ? (
            <text key={d.date} x={geo.x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="rgba(30,32,39,0.4)">
              {shortDate(d.date)}
            </text>
          ) : null
        )}

        {series.map((s) => {
          const pts = data.map((d, i) => [geo.x(i), geo.y(d[s.key] || 0)]);
          const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
          const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${geo.y(0)} L${pts[0][0].toFixed(1)},${geo.y(0)} Z`;
          return (
            <g key={s.key}>
              {s.fill && <path d={area} fill={`url(#fill-${s.key})`} />}
              <path d={line} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          );
        })}

        {hovered && (
          <g>
            <line x1={geo.x(hover)} x2={geo.x(hover)} y1={pad.t} y2={H - pad.b} stroke="rgba(30,32,39,0.2)" strokeDasharray="3 3" />
            {series.map((s) => (
              <circle key={s.key} cx={geo.x(hover)} cy={geo.y(hovered[s.key] || 0)} r="4" fill="#fff" stroke={s.color} strokeWidth="2" />
            ))}
          </g>
        )}
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: `${Math.min(88, Math.max(12, (geo.x(hover) / W) * 100))}%` }}
        >
          <p className="font-mono text-[10px] text-white/60">{shortDate(hovered.date)}</p>
          {series.map((s) => (
            <p key={s.key} className="mt-0.5 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              {fmt(hovered[s.key])} {s.label.toLowerCase()}
            </p>
          ))}
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink/55">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Colonnes compactes (ex. inscriptions par jour). */
export function MiniBars({ data, valueKey, color = '#B8923A', height = 90 }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey] || 0));
  return (
    <div className="flex items-end gap-[3px]" style={{ height }} role="img" aria-label="Évolution">
      {data.map((d) => {
        const v = d[valueKey] || 0;
        return (
          <div
            key={d.date}
            title={`${shortDate(d.date)} : ${fmt(v)}`}
            className="flex-1 rounded-t-[3px]"
            style={{
              height: v === 0 ? 2 : `${Math.max(6, (v / max) * 100)}%`,
              background: v === 0 ? 'rgba(30,32,39,0.1)' : color,
            }}
          />
        );
      })}
    </div>
  );
}

/** Liste de barres horizontales : [{ label, value, sub? }] */
export function BarList({ items, color = '#B8923A', empty = 'Pas encore de données.' }) {
  if (!items.length) return <p className="py-6 text-sm font-light text-ink/45">{empty}</p>;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.key || it.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium text-ink/80" title={it.label}>
              {it.label}
            </span>
            <span className="shrink-0 font-mono text-xs text-ink/55">{fmt(it.value)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/[0.06]">
            <div className="h-full rounded-full" style={{ width: `${Math.max(3, (it.value / max) * 100)}%`, background: color }} />
          </div>
          {it.sub && <p className="mt-1 text-[11px] font-light text-ink/40">{it.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Anneau : [{ label, value, color }] */
export function Donut({ items, size = 150, unit = 'visiteurs' }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;

  if (!total) return <p className="py-6 text-sm font-light text-ink/45">Pas encore de données.</p>;

  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label="Répartition">
        <circle cx="70" cy="70" r={r} fill="none" stroke="rgba(30,32,39,0.06)" strokeWidth="16" />
        {items.map((it) => {
          const len = (it.value / total) * c;
          const el = (
            <circle
              key={it.label}
              cx="70"
              cy="70"
              r={r}
              fill="none"
              stroke={it.color}
              strokeWidth="16"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
            />
          );
          offset += len;
          return el;
        })}
        <text x="70" y="68" textAnchor="middle" fontSize="20" fontWeight="800" fill="#1E2027">
          {fmt(total)}
        </text>
        <text x="70" y="86" textAnchor="middle" fontSize="9" fill="rgba(30,32,39,0.45)">
          {unit}
        </text>
      </svg>
      <ul className="min-w-0 flex-1 space-y-2.5 text-sm">
        {items.map((it) => (
          <li key={it.label} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-ink/75">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: it.color }} />
              <span className="truncate">{it.label}</span>
            </span>
            <span className="shrink-0 font-mono text-xs text-ink/55">
              {Math.round((it.value / total) * 100)} %
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EmptyState({ children }) {
  return <p className="py-12 text-center font-light text-ink/50">{children}</p>;
}

// ---------------------------------------------------------------------------
// Chargement, recherche, pastilles et notifications
// ---------------------------------------------------------------------------

export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-ink/[0.07] ${className}`} />;
}

/** Grille de cartes « squelette » affichée pendant un chargement. */
export function SkeletonGrid({ count = 6, className = 'sm:grid-cols-2 lg:grid-cols-3', cardClass = 'h-64' }) {
  return (
    <div className={`grid gap-5 ${className}`} role="status" aria-label="Chargement">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={`${cardClass} rounded-[22px]`} />
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Rechercher…', className = '' }) {
  return (
    <label className={`relative block ${className}`}>
      <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-brand-gold"
      />
    </label>
  );
}

/** Pastille de filtre : <Chip active count>Libellé</Chip> */
export function Chip({ active, count, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
        active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink/60 hover:text-ink'
      }`}
    >
      {children}
      {count !== undefined && <span className="ml-1.5 opacity-60">{fmt(count)}</span>}
    </button>
  );
}

/** Petite carte-chiffre pour les en-têtes de page. */
export function MiniStat({ label, value, tone = 'ink' }) {
  const tones = {
    ink: 'text-ink',
    gold: 'text-brand-gold',
    red: 'text-brand-red',
    green: 'text-emerald-600',
  };
  return (
    <div className="rounded-2xl border border-line/60 bg-white px-4 py-3 shadow-soft">
      <p className={`font-sans text-xl font-extrabold leading-none ${tones[tone]}`}>{value}</p>
      <p className="mt-1.5 text-[11px] font-medium text-ink/50">{label}</p>
    </div>
  );
}

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const push = useCallback((kind, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setItems((list) => [...list.slice(-3), { id, kind, message }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), kind === 'error' ? 5500 : 3200);
  }, []);

  const api = useMemo(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-[80] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end lg:bottom-8"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex max-w-sm items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-xl animate-[toast-in_.28s_ease-out] ${
              t.kind === 'error' ? 'bg-brand-red' : t.kind === 'success' ? 'bg-emerald-600' : 'bg-ink'
            }`}
          >
            <span className="mt-0.5 shrink-0">{t.kind === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}</span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const NOOP_TOAST = { success() {}, error() {}, info() {} };
export function useToast() {
  return useContext(ToastContext) || NOOP_TOAST;
}
