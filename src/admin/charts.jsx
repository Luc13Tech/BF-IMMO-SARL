import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { fmt } from './labels';

/**
 * Visuels « vivants » du tableau de bord (SVG / CSS, aucune bibliothèque).
 */

/** Nombre qui s'anime de 0 jusqu'à sa valeur (désactivé si l'utilisateur limite les animations). */
export function CountUp({ value, duration = 900, suffix = '', decimals = 0 }) {
  const target = Number(value) || 0;
  const [shown, setShown] = useState(target);
  const frame = useRef(0);
  const from = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || target === from.current) {
      setShown(target);
      from.current = target;
      return undefined;
    }
    const start = performance.now();
    const begin = from.current;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setShown(begin + (target - begin) * eased);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else from.current = target;
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [target, duration]);

  const text = decimals
    ? shown.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : fmt(Math.round(shown));
  return (
    <>
      {text}
      {suffix}
    </>
  );
}

/** Pastille de tendance : variation par rapport à la période précédente. */
export function Trend({ current, previous, invert = false, light = false }) {
  const cur = Number(current) || 0;
  const prev = Number(previous) || 0;

  let label;
  let dir = 0;
  if (prev === 0 && cur === 0) {
    label = 'stable';
  } else if (prev === 0) {
    label = 'nouveau';
    dir = 1;
  } else {
    const pct = Math.round(((cur - prev) / prev) * 100);
    dir = pct === 0 ? 0 : pct > 0 ? 1 : -1;
    label = `${pct > 0 ? '+' : ''}${pct} %`;
  }

  const good = invert ? dir < 0 : dir > 0;
  const bad = invert ? dir > 0 : dir < 0;
  const tone = light
    ? 'bg-white/10 text-white'
    : good
    ? 'bg-emerald-50 text-emerald-700'
    : bad
    ? 'bg-red-50 text-brand-red'
    : 'bg-ink/[0.06] text-ink/55';
  const Icon = dir > 0 ? ArrowUpRight : dir < 0 ? ArrowDownRight : Minus;

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}
      title="Par rapport à la période précédente de même durée"
    >
      <Icon size={12} />
      {label}
    </span>
  );
}

/** Mini courbe d'évolution (carte KPI). */
export function Sparkline({ data, color = '#B8923A', height = 38 }) {
  const id = useMemo(() => `sp-${Math.random().toString(36).slice(2, 8)}`, []);
  const W = 120;
  const max = Math.max(1, ...data);
  const pts = data.map((v, i) => [(i / Math.max(1, data.length - 1)) * W, height - 3 - (v / max) * (height - 8)]);
  if (pts.length < 2) return null;
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${W},${height} L0,${height} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="h-9 w-full" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Carte chiffre-clé : valeur animée, tendance, mini courbe. */
export function StatTile({ icon: Icon, label, value, decimals, suffix, sub, tone = 'gold', trend, spark, pulse }) {
  const tones = {
    gold: { chip: 'bg-brand-gold/15 text-brand-gold', line: '#B8923A' },
    ink: { chip: 'bg-ink text-brand-goldSoft', line: '#1E2027' },
    red: { chip: 'bg-brand-red/10 text-brand-red', line: '#E2231A' },
    green: { chip: 'bg-emerald-50 text-emerald-600', line: '#3E8E6A' },
  }[tone];

  return (
    <div className="group relative overflow-hidden rounded-[22px] border border-line/60 bg-white p-5 shadow-soft transition-transform duration-300 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-2">
        <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tones.chip}`}>
          <Icon size={19} />
        </span>
        <div className="flex items-center gap-2">
          {pulse && (
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
          )}
          {trend}
        </div>
      </div>
      <p className="mt-4 font-sans text-[1.9rem] font-extrabold leading-none text-ink">
        <CountUp value={value} decimals={decimals} suffix={suffix} />
      </p>
      <p className="mt-1.5 text-sm font-medium text-ink/70">{label}</p>
      {sub && <p className="mt-0.5 text-xs font-light text-ink/45">{sub}</p>}
      {spark && spark.length > 1 && (
        <div className="-mx-1 mt-3">
          <Sparkline data={spark} color={tones.line} />
        </div>
      )}
    </div>
  );
}

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

/** Carte de chaleur : quels jours et à quelle heure les visiteurs arrivent. */
export function Heatmap({ matrix }) {
  const max = Math.max(1, ...matrix.flat());
  const cell = 22;
  const gap = 3;
  const left = 34;
  const top = 18;
  const W = left + 24 * (cell + gap);
  const H = top + 7 * (cell + gap);

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[560px]" role="img" aria-label="Affluence par jour et par heure">
        {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
          <text key={h} x={left + h * (cell + gap) + cell / 2} y={11} textAnchor="middle" fontSize="9" fill="rgba(30,32,39,0.4)">
            {h}h
          </text>
        ))}
        {matrix.map((row, d) => (
          <g key={DAYS[d]}>
            <text x={left - 8} y={top + d * (cell + gap) + cell / 2 + 3} textAnchor="end" fontSize="10" fill="rgba(30,32,39,0.5)">
              {DAYS[d]}
            </text>
            {row.map((v, h) => {
              const ratio = v / max;
              return (
                <rect
                  key={h}
                  x={left + h * (cell + gap)}
                  y={top + d * (cell + gap)}
                  width={cell}
                  height={cell}
                  rx="5"
                  fill={v === 0 ? 'rgba(30,32,39,0.05)' : '#B8923A'}
                  fillOpacity={v === 0 ? 1 : 0.18 + ratio * 0.82}
                >
                  <title>{`${DAYS[d]} ${h} h : ${fmt(v)} page(s) vue(s)`}</title>
                </rect>
              );
            })}
          </g>
        ))}
      </svg>
      <div className="mt-2 flex items-center gap-2 text-[11px] text-ink/45">
        Moins
        {[0.15, 0.4, 0.65, 0.9].map((o) => (
          <span key={o} className="h-3 w-5 rounded" style={{ background: '#B8923A', opacity: o }} />
        ))}
        Plus
      </div>
    </div>
  );
}

/** Entonnoir : du visiteur à la demande. steps = [{ label, value, color }] */
export function Funnel({ steps }) {
  const top = Math.max(1, steps[0]?.value || 1);
  return (
    <ol className="space-y-3">
      {steps.map((st, i) => {
        const pct = Math.round((st.value / top) * 100);
        return (
          <li key={st.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-ink/80">
                <span className="mr-2 font-mono text-[11px] text-ink/35">{i + 1}</span>
                {st.label}
              </span>
              <span className="shrink-0 font-mono text-xs text-ink/55">
                {fmt(st.value)} {i > 0 && <span className="text-ink/35">· {pct} %</span>}
              </span>
            </div>
            <div className="mt-1.5 h-7 overflow-hidden rounded-xl bg-ink/[0.05]">
              <div
                className="flex h-full items-center justify-end rounded-xl pr-2 text-[11px] font-bold text-white transition-all duration-700"
                style={{ width: `${Math.max(st.value ? 6 : 0, pct)}%`, background: st.color }}
              >
                {pct >= 14 ? `${pct} %` : ''}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Jauge circulaire en pourcentage. */
export function Gauge({ percent, label, hint, color = '#B8923A', size = 118 }) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0));
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center text-center">
      <svg width={size} height={size} viewBox="0 0 110 110" role="img" aria-label={`${label} : ${p} %`}>
        <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(30,32,39,0.07)" strokeWidth="11" />
        <circle
          cx="55"
          cy="55"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={`${(p / 100) * c} ${c}`}
          transform="rotate(-90 55 55)"
          style={{ transition: 'stroke-dasharray 0.9s ease' }}
        />
        <text x="55" y="61" textAnchor="middle" fontSize="20" fontWeight="800" fill="#1E2027">
          {p % 1 ? p.toFixed(1).replace('.', ',') : p} %
        </text>
      </svg>
      <p className="mt-1 text-sm font-semibold text-ink/80">{label}</p>
      {hint && <p className="mt-0.5 max-w-[11rem] text-[11px] font-light text-ink/45">{hint}</p>}
    </div>
  );
}

/** 24 dernières heures : colonnes avec heures en légende. data = [{ t, visitors }] */
export function HourBars({ data, color = '#B8923A', height = 96, light = false }) {
  const max = Math.max(1, ...data.map((d) => d.visitors));
  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height }} role="img" aria-label="Visiteurs par heure sur les dernières 24 heures">
        {data.map((d) => {
          const hour = new Date(d.t).getUTCHours();
          return (
            <div
              key={d.t}
              title={`${hour} h : ${fmt(d.visitors)} visiteur(s)`}
              className="flex-1 rounded-t-[4px] transition-all duration-500"
              style={{
                height: d.visitors === 0 ? 3 : `${Math.max(8, (d.visitors / max) * 100)}%`,
                background: d.visitors === 0 ? (light ? 'rgba(255,255,255,0.14)' : 'rgba(30,32,39,0.1)') : color,
              }}
            />
          );
        })}
      </div>
      <div className={`mt-1.5 flex justify-between font-mono text-[10px] ${light ? 'text-white/45' : 'text-ink/40'}`}>
        <span>{new Date(data[0].t).getUTCHours()} h</span>
        <span>{new Date(data[Math.floor(data.length / 2)].t).getUTCHours()} h</span>
        <span>maintenant</span>
      </div>
    </div>
  );
}

/** Colonnes verticales étiquetées : [{ label, value }] */
export function ColumnChart({ items, color = '#B8923A', height = 150 }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const best = items.reduce((b, i) => (i.value > b.value ? i : b), items[0]);
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {items.map((it) => (
        <div key={it.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
          <span className="font-mono text-[10px] text-ink/45">{it.value ? fmt(it.value) : ''}</span>
          <div
            className="w-full rounded-t-xl transition-all duration-700"
            style={{
              height: it.value === 0 ? 3 : `${Math.max(6, (it.value / max) * 78)}%`,
              background: it === best && it.value > 0 ? color : `${color}66`,
            }}
          />
          <span className="text-[11px] font-medium text-ink/55">{it.label}</span>
        </div>
      ))}
    </div>
  );
}
