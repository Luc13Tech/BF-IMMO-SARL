// Libellés partagés par les pages de l'administration (affichage uniquement).

export const SERVICE_LABELS = {
  achat: 'Achat',
  location: 'Location',
  gerance: 'Gérance',
  vente: 'Vente',
  conseils: 'Conseils',
  btp: 'Construction BTP',
  'suivi-chantier': 'Suivi de chantier',
  contact: 'Contact général',
};

export const DEVICE_LABELS = {
  mobile: 'Téléphone',
  tablet: 'Tablette',
  desktop: 'Ordinateur',
};

const PAGE_LABELS = {
  '/': 'Accueil',
  '/biens': 'Liste des biens',
  '/galerie-video': 'Galerie vidéo',
  '/a-propos': 'À propos',
  '/contact': 'Contact',
  '/connexion': 'Connexion',
  '/inscription': 'Inscription',
  '/mon-compte': 'Mon compte',
  '/proposer-mon-bien': 'Proposer mon bien',
  '/espace-proprietaire': 'Espace propriétaire',
};

export function pageLabel(path) {
  if (PAGE_LABELS[path]) return PAGE_LABELS[path];
  if (path.startsWith('/services/')) return `Service : ${path.split('/').pop()}`;
  if (path.startsWith('/biens/')) return 'Fiche d’un bien';
  if (path.startsWith('/galerie-video/')) return 'Vidéo d’un bien';
  return path;
}

export const fmt = (n) => Number(n || 0).toLocaleString('fr-FR');

export function downloadCsv(filename, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = `﻿${rows.map((r) => r.map(esc).join(';')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
