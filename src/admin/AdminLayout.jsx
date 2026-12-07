import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Layers,
  Building2,
  Inbox,
  Users,
  BarChart3,
  FileText,
  Bot,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminLogout } from '../api/client';
import { ToastProvider } from './ui';
import logo from '../assets/images/logo.png';

// Menu rangé par sections. Mêmes pages qu'avant + « Utilisateurs ».
const SECTIONS = [
  {
    title: 'Pilotage',
    items: [
      { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
      { to: '/admin/statistiques', label: 'Statistiques', icon: BarChart3 },
    ],
  },
  {
    title: 'Catalogue',
    items: [
      { to: '/admin/biens', label: 'Biens immobiliers', icon: Building2 },
      { to: '/admin/services', label: 'Les 7 métiers', icon: Layers },
    ],
  },
  {
    title: 'Clients',
    items: [
      { to: '/admin/demandes', label: 'Demandes reçues', icon: Inbox },
      { to: '/admin/utilisateurs', label: 'Utilisateurs', icon: Users },
    ],
  },
  {
    title: 'Site',
    items: [
      { to: '/admin/contenu', label: 'Contenu du site', icon: FileText },
      { to: '/admin/assistant', label: 'Assistant IA', icon: Bot },
    ],
  },
];

const AUDIT_ITEM = { to: '/admin/audit', label: 'Journal de surveillance', icon: ShieldCheck };

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  // « Journal de surveillance » n'apparaît que pour le rôle superadmin.
  // Rappel : ceci est uniquement cosmétique — la vraie protection est
  // côté backend (requireRole sur /api/admin-audit).
  const sections =
    admin?.role === 'superadmin'
      ? [...SECTIONS, { title: 'Sécurité', items: [AUDIT_ITEM] }]
      : SECTIONS;

  const current = sections
    .flatMap((s) => s.items)
    .filter((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)))
    .sort((a, b) => b.to.length - a.to.length)[0];

  // Ferme le menu mobile à chaque changement de page
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function handleLogout() {
    try {
      await adminLogout(); // trace l'événement LOGOUT avant de vider le token
    } catch {
      // même en cas d'échec réseau, on déconnecte quand même localement
    }
    logout();
    navigate('/admin/login');
  }

  const initial = (admin?.email || 'A').trim().charAt(0).toUpperCase();

  // Barre du bas (téléphone) : les 4 pages les plus utilisées + le menu complet
  const BOTTOM = [
    { to: '/admin', label: 'Accueil', icon: LayoutDashboard, end: true },
    { to: '/admin/statistiques', label: 'Stats', icon: BarChart3 },
    { to: '/admin/biens', label: 'Biens', icon: Building2 },
    { to: '/admin/demandes', label: 'Demandes', icon: Inbox },
  ];

  const SidebarContent = (
    <>
      <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
        <img src={logo} alt="BF IMMO" className="h-10 w-10 rounded-xl object-cover ring-1 ring-white/15" />
        <div className="leading-tight">
          <span className="block text-lg text-white" style={{ fontFamily: '"Times New Roman", Times, serif' }}>
            BF <em className="not-italic text-brand-red">Immo</em>
          </span>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-brand-goldSoft/80">
            Administration
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-6" aria-label="Menu d'administration">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="mb-2 px-4 font-mono text-[10px] uppercase tracking-[0.22em] text-white/30">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-white/10 text-white'
                        : 'text-white/55 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-gold" />
                      )}
                      <item.icon size={17} className={isActive ? 'text-brand-goldSoft' : ''} />
                      {item.label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gold/20 text-sm font-bold text-brand-goldSoft">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate font-mono text-[11px] text-white/60">{admin?.email}</p>
            <p className="font-mono text-[10px] uppercase tracking-wide text-white/30">
              {admin?.role === 'superadmin' ? 'Superadmin' : 'Administrateur'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-4 flex items-center gap-2 text-sm font-medium text-white/60 transition-colors hover:text-brand-red"
        >
          <LogOut size={15} /> Déconnexion
        </button>
      </div>
    </>
  );

  return (
    <ToastProvider>
    <div className="admin-skin flex min-h-screen bg-[#F4F1EA]">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-gradient-to-b from-ink to-[#15161b] lg:flex">
        {SidebarContent}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-gradient-to-b from-ink to-[#15161b] lg:hidden"
            >
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Fermer le menu"
                className="absolute right-5 top-5 text-white/60"
              >
                <X size={22} />
              </button>
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line/60 bg-[#F4F1EA]/85 px-5 py-3.5 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir le menu"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white lg:hidden"
            >
              <Menu size={18} />
            </button>
            <p className="truncate font-mono text-[11px] uppercase tracking-[0.18em] text-ink/45">
              <span className="hidden sm:inline">
                Administration <span className="mx-1 text-ink/25">/</span>
              </span>
              <span className="text-ink/70">{current?.label || 'Page'}</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink/70 transition-colors hover:text-ink"
            >
              Voir le site <ExternalLink size={12} />
            </a>
            <span className="hidden items-center gap-2.5 sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm font-bold text-brand-goldSoft">
                {initial}
              </span>
              <span className="hidden max-w-[14rem] truncate text-sm font-medium text-ink/70 xl:block">{admin?.email}</span>
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] p-5 pb-28 sm:p-8 sm:pb-28 lg:p-10 lg:pb-10">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Barre de navigation du bas (téléphone et petite tablette) */}
      <nav
        aria-label="Navigation rapide"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-[22px] bg-ink/95 px-2 py-2 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.5)] backdrop-blur-md lg:hidden"
      >
        {BOTTOM.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex min-w-[3.6rem] flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-[10.5px] font-semibold transition-colors ${
                isActive ? 'bg-white/12 text-brand-goldSoft' : 'text-white/55'
              }`
            }
          >
            <item.icon size={19} />
            {item.label}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex min-w-[3.6rem] flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-[10.5px] font-semibold text-white/55"
        >
          <Menu size={19} />
          Menu
        </button>
      </nav>
    </div>
    </ToastProvider>
  );
}
