import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'https://backend-bf-immo-sarl.onrender.com';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bfimmo_admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ===== Affichage instantané (cache « stale-while-revalidate ») =====
// Le serveur gratuit peut mettre plusieurs secondes à se réveiller. Pour que le
// site s'affiche tout de suite : si une version de la page est déjà enregistrée
// dans le navigateur, on l'affiche immédiatement, puis on la met à jour en
// arrière-plan. Les données ne sont jamais modifiées, seulement mises en mémoire.
const PUB_PREFIX = 'bfimmo_pub_';
export const DATA_UPDATED_EVENT = 'bfimmo:data-updated';

function readPub(key) {
  try {
    const raw = window.localStorage.getItem(PUB_PREFIX + key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return parsed && 'data' in parsed ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function swr(key, fetcher) {
  const cached = readPub(key);
  const fresh = fetcher().then((data) => {
    try {
      const next = JSON.stringify({ data, savedAt: Date.now() });
      window.localStorage.setItem(PUB_PREFIX + key, next);
      // Données différentes de celles affichées : on prévient l'application.
      if (cached && JSON.stringify(cached.data) !== JSON.stringify(data)) {
        window.dispatchEvent(new CustomEvent(DATA_UPDATED_EVENT, { detail: key }));
      }
    } catch {
      // stockage plein ou indisponible : sans conséquence
    }
    return data;
  });

  if (cached) {
    fresh.catch(() => {}); // une erreur réseau ne casse pas l'affichage du cache
    return Promise.resolve(cached.data);
  }
  return fresh;
}

/** Vide la mémoire du site public (après une modification dans l'administration). */
export function clearPublicCache() {
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(PUB_PREFIX))
      .forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignoré
  }
}

// Toute modification faite depuis l'admin invalide la mémoire locale
api.interceptors.response.use((response) => {
  const method = (response.config?.method || 'get').toLowerCase();
  const url = response.config?.url || '';
  if (method !== 'get' && !url.startsWith('/visits') && !url.startsWith('/analytics')) clearPublicCache();
  return response;
});

// ===== Public =====
export const getServices = () => swr('services', () => api.get('/services').then((r) => r.data.data));
export const getService = (slug) =>
  swr(`service:${slug}`, () => api.get(`/services/${slug}`).then((r) => r.data.data));

export const getProperties = (params = {}) =>
  swr(`properties:${JSON.stringify(params)}`, () => api.get('/properties', { params }).then((r) => r.data.data));
// Accepte aussi bien un slug lisible (/biens/villa-4-pieces-abc12) qu'un
// ancien ID Mongo — le backend gère les deux de façon transparente.
export const getProperty = (idOrSlug) =>
  swr(`property:${idOrSlug}`, () => api.get(`/properties/${idOrSlug}`).then((r) => r.data.data));

export const getContent = () => swr('content', () => api.get('/content').then((r) => r.data.data));

export const submitLead = (service, payload) => api.post(`/leads/${service}`, payload).then((r) => r.data);

// ===== Assistant IA — FAQ par mots-clés (aucune clé API) =====
export const getFaqs = () => swr('faqs', () => api.get('/ai-assistant/faqs').then((r) => r.data.data));

// ===== Admin =====
export const login = (email, password) => api.post('/auth/login', { email, password }).then((r) => r.data);
export const adminLogout = () =>
  api
    .post('/auth/logout')
    .then((r) => r.data)
    .finally(clearAdminCache);
export const getMe = () => api.get('/auth/me').then((r) => r.data.admin);

export const getAllServicesAdmin = () => api.get('/services/admin/all').then((r) => r.data.data);
export const updateService = (id, payload) => api.put(`/services/admin/${id}`, payload).then((r) => r.data.data);
export const reorderServices = (order) => api.put('/services/admin/reorder/bulk', { order }).then((r) => r.data.data);

export const getAllPropertiesAdmin = () => api.get('/properties/admin/all').then((r) => r.data.data);
export const createProperty = (payload) => api.post('/properties', payload).then((r) => r.data.data);
export const updateProperty = (id, payload) => api.put(`/properties/${id}`, payload).then((r) => r.data.data);
export const deleteProperty = (id) => api.delete(`/properties/${id}`).then((r) => r.data);

export const getAllLeads = (params = {}) => api.get('/leads/admin/all', { params }).then((r) => r.data.data);
export const getLead = (id) => api.get(`/leads/admin/${id}`).then((r) => r.data.data);
export const updateLeadStatus = (id, status) => api.put(`/leads/admin/${id}/status`, { status }).then((r) => r.data.data);
export const deleteLead = (id) => api.delete(`/leads/admin/${id}`).then((r) => r.data);

export const getAllContentAdmin = () => api.get('/content/admin/all').then((r) => r.data.data);
export const updateContent = (key, payload) => api.put(`/content/admin/${key}`, payload).then((r) => r.data.data);
export const bulkUpdateContent = (items) => api.put('/content/admin/bulk/update', { items }).then((r) => r.data.data);

export const uploadImage = (file, folder = 'misc') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);
  return api.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data.data);
};

export const uploadMultipleImages = (files, folder = 'misc') => {
  const formData = new FormData();
  Array.from(files).forEach((f) => formData.append('files', f));
  formData.append('folder', folder);
  return api.post('/upload/multiple', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data.data);
};

export const deleteImage = (publicId) => api.delete(`/upload/${encodeURIComponent(publicId)}`).then((r) => r.data);

// Vidéos : signature de téléversement direct vers Cloudinary + suppression d'une vidéo abandonnée
export const getVideoUploadSignature = () => api.post('/upload/video-signature').then((r) => r.data.data);
export const deleteVideoAsset = (publicId) => api.delete(`/upload/video/${encodeURIComponent(publicId)}`).then((r) => r.data);

// Base de connaissance de l'Assistant IA (admin)
export const getAdminFaqs = () => api.get('/ai-assistant/admin/faqs').then((r) => r.data.data);
export const createFaq = (payload) => api.post('/ai-assistant/admin/faqs', payload).then((r) => r.data.data);
export const updateFaq = (id, payload) => api.put(`/ai-assistant/admin/faqs/${id}`, payload).then((r) => r.data.data);
export const deleteFaq = (id) => api.delete(`/ai-assistant/admin/faqs/${id}`).then((r) => r.data);

export const getAuditLogs = (params = {}) => api.get('/admin-audit', { params }).then((r) => r.data);

// ===== Comptes utilisateurs publics =====
export const userApi = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

userApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('bfimmo_user_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const registerUser = (payload) => userApi.post('/users/register', payload).then((r) => r.data);
export const loginUser = (email, password) => userApi.post('/users/login', { email, password }).then((r) => r.data);
export const getUserMe = () => userApi.get('/users/me').then((r) => r.data.user);
export const getUserFavorites = () => userApi.get('/users/favorites').then((r) => r.data.data);
export const toggleUserFavorite = (propertyId) => userApi.put(`/users/favorites/${propertyId}`).then((r) => r.data);

// ===== Statistiques et utilisateurs (admin, lecture seule) =====
// Les derniers chiffres vus restent en mémoire : la page s'ouvre tout de suite
// avec eux, puis se met à jour dès que le serveur répond.
const ADMIN_OV = 'bfimmo_admin_ov_';
export function getCachedOverview(days = 30) {
  try {
    const raw = window.localStorage.getItem(ADMIN_OV + days);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function clearAdminCache() {
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(ADMIN_OV))
      .forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignoré
  }
}
export const getAnalyticsOverview = (days = 30) =>
  api.get('/visits/admin/overview', { params: { days } }).then((r) => {
    try {
      window.localStorage.setItem(ADMIN_OV + days, JSON.stringify(r.data.data));
    } catch {
      // stockage plein : sans conséquence
    }
    return r.data.data;
  });
export const getAllUsersAdmin = () => api.get('/users/admin/all').then((r) => r.data.data);

// ===== Espace propriétaire : propositions de biens =====
export const getOwnerSubmissions = () => userApi.get('/owner/submissions').then((r) => r.data.data);
export const getOwnerSubmission = (id) => userApi.get(`/owner/submissions/${id}`).then((r) => r.data.data);
export const createOwnerSubmission = (payload) => userApi.post('/owner/submissions', payload).then((r) => r.data.data);
export const updateOwnerSubmission = (id, payload) =>
  userApi.put(`/owner/submissions/${id}`, payload).then((r) => r.data.data);
export const sendOwnerMessage = (id, text) =>
  userApi.post(`/owner/submissions/${id}/messages`, { text }).then((r) => r.data.data);
export const getOwnerUnread = () => userApi.get('/owner/unread').then((r) => r.data.data.count);
export const uploadOwnerImages = (files) => {
  const form = new FormData();
  files.forEach((f) => form.append('files', f));
  return userApi
    .post('/owner/upload/images', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 })
    .then((r) => r.data.data);
};
export const getOwnerVideoSignature = () => userApi.post('/owner/upload/video-signature').then((r) => r.data.data);

// Administration : propositions reçues des propriétaires
export const getAllSubmissionsAdmin = () => api.get('/owner/admin/all').then((r) => r.data.data);
export const getSubmissionsSummary = () => api.get('/owner/admin/summary').then((r) => r.data.data);
export const updateSubmissionStatus = (id, status) =>
  api.put(`/owner/admin/${id}/status`, { status }).then((r) => r.data.data);
export const updateSubmissionNote = (id, adminNote) =>
  api.put(`/owner/admin/${id}/note`, { adminNote }).then((r) => r.data.data);
export const sendSubmissionMessage = (id, text) =>
  api.post(`/owner/admin/${id}/messages`, { text }).then((r) => r.data.data);
export const markSubmissionRead = (id) => api.put(`/owner/admin/${id}/read`).then((r) => r.data);
