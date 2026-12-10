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
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminLogout, getSubmissionsSummary } from '../api/client';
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
      { to: '/admin/proprietaires', label: 'Propriétaires', icon: UserCheck, badgeKey: 'owners' },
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
  const [badges, setBadges] = useState({ owners: 0 });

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

  // Pastille « nouvelles propositions / messages » du menu Propriétaires
  useEffect(() => {
    let cancelled = false;
    getSubmissionsSummary()
      .then((s) => {
        if (!cancelled) setBadges({ owners: (s.nouveau || 0) + (s.unreadThreads || 0) });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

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
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 pb-4 pt-5">
        <img src={logo} alt="BF IMMO" className="h-11 w-11 rounded-xl object-cover ring-1 ring-white/15" />
        <div className="leading-tight">
          <span className="block text-lg text-white" style={{ fontFamily: '"Times New Roman", Times, serif' }}>
            BF <em className="not-italic text-[#E58A63]">Immo</em>
          </span>
          <span className="text-[11px] uppercase tracking-[0.2em] text-sun-l">Administration</span>
        </div>
      </div>

      <nav className="flex-1 space-y-2 overflow-y-auto px-3 py-3" aria-label="Menu d'administration">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="px-2.5 pb-1.5 pt-3 text-[11px] uppercase tracking-[0.16em] text-sun-l/70">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-[9px] px-3 py-[9px] text-[15px] transition-colors ${
                      isActive
                        ? 'bg-gradient-to-r from-sun/25 to-sun/[0.06] text-white shadow-[inset_3px_0_0_#C9A45C]'
                        : 'text-[#EFE9DF]/80 hover:bg-white/[0.06] hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon size={18} className={isActive ? 'text-sun-l' : ''} />
                      {item.label}
                      {item.badgeKey && badges[item.badgeKey] > 0 && (
                        <span className="ml-auto rounded-full bg-terra px-2 py-0.5 text-[11px] font-bold leading-none text-white">
                          {badges[item.badgeKey] > 99 ? '99+' : badges[item.badgeKey]}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/[0.07] px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs text-white/70">{admin?.email}</p>
            <p className="text-[10px] uppercase tracking-wider text-white/35">
              {admin?.role === 'superadmin' ? 'Superadmin' : 'Administrateur'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-3 flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-[#E58A63]"
        >
          <LogOut size={15} /> Déconnexion
        </button>
      </div>
    </>
  );

  return (
    <ToastProvider>
    <div className="admin-skin flex min-h-screen bg-gbg">
      <aside className="sticky top-0 hidden h-screen w-[268px] shrink-0 flex-col bg-side lg:flex">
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
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-side lg:hidden"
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
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-gline bg-gbg/90 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir le menu"
              className="flex h-10 w-10 items-center justify-center rounded-[9px] border border-gline bg-white text-gink lg:hidden"
            >
              <Menu size={18} />
            </button>
            <p className="truncate font-semibold text-gink">{current?.label || 'Administration'}</p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-[9px] border border-[#D9CFBF] bg-white px-3 py-1.5 text-[13px] font-semibold text-gink transition-colors hover:bg-gsand sm:flex"
            >
              Voir le site <ExternalLink size={12} />
            </a>
            <span className="flex items-center gap-2.5">
              <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-forest text-sm font-bold text-white">
                {initial}
              </span>
              <span className="hidden max-w-[16rem] truncate text-sm text-[#75706A] md:block">{admin?.email}</span>
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] px-4 pb-28 pt-6 sm:px-8 lg:px-9 lg:pb-16">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Barre de navigation du bas (téléphone et petite tablette) */}
      <nav
        aria-label="Navigation rapide"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-[22px] bg-side/95 px-2 py-2 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.5)] backdrop-blur-md lg:hidden"
      >
        {BOTTOM.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex min-w-[3.6rem] flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-[10.5px] font-semibold transition-colors ${
                isActive ? 'bg-white/10 text-sun-l' : 'text-white/60'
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
