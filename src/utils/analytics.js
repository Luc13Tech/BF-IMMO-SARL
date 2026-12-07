import { api } from '../api/client';

/**
 * Comptage anonyme des visites (statistiques de l'administration).
 * - aucun cookie, aucune donnée personnelle : un identifiant aléatoire par navigateur
 * - ne ralentit jamais le site : envoi en arrière-plan, erreurs ignorées
 * - toutes les visites du site public sont comptées, y compris celles faites depuis un
 *   navigateur où l'administrateur est connecté (pages /admin exclues)
 */

const VISITOR_KEY = 'bfimmo_vid';
const SESSION_KEY = 'bfimmo_sid';
const ENTRY_KEY = 'bfimmo_entry';

function randomId() {
  try {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  } catch {
    /* repli ci-dessous */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function readOrCreate(storage, key) {
  try {
    let value = storage.getItem(key);
    if (!value) {
      value = randomId();
      storage.setItem(key, value);
    }
    return value;
  } catch {
    return null;
  }
}

let memoryId = null;
let lastHit = { path: '', at: 0 };

export function trackPage(pathname) {
  try {
    if (typeof window === 'undefined' || !pathname) return;
    if (pathname.startsWith('/admin')) return;

    const now = Date.now();
    if (lastHit.path === pathname && now - lastHit.at < 1500) return;
    lastHit = { path: pathname, at: now };

    memoryId = memoryId || randomId();
    const visitorId = readOrCreate(localStorage, VISITOR_KEY) || memoryId;
    const sessionId = readOrCreate(sessionStorage, SESSION_KEY) || memoryId;

    let entry = false;
    try {
      if (!sessionStorage.getItem(ENTRY_KEY)) {
        sessionStorage.setItem(ENTRY_KEY, '1');
        entry = true;
      }
    } catch {
      /* stockage indisponible : pas de page d'entrée */
    }

    const body = { visitorId, sessionId, path: pathname, entry };

    if (entry) {
      const params = new URLSearchParams(window.location.search);
      body.utm = params.get('utm_source') || params.get('src') || '';
      try {
        const ref = document.referrer;
        if (ref && new URL(ref).host !== window.location.host) body.ref = ref;
      } catch {
        /* référent illisible */
      }
    }

    fetch(`${api.defaults.baseURL}/visits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* le comptage ne doit jamais casser le site */
  }
}
