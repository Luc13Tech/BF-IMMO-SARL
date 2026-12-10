import React, { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import FloatingButtons from './components/layout/FloatingButtons';
import AIAssistant from './components/layout/AIAssistant';
import Home from './pages/Home';
import ServicePage from './pages/ServicePage';
import Properties from './pages/Properties';
import PropertyDetail from './pages/PropertyDetail';
import VideoGallery from './pages/VideoGallery';
import VideoDetail from './pages/VideoDetail';
import About from './pages/About';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Register from './pages/Register';
import OwnerSubmit from './pages/OwnerSubmit';
import OwnerSpace from './pages/OwnerSpace';
import Account from './pages/Account';
import RequireUser from './components/ui/RequireUser';
import { getContent, DATA_UPDATED_EVENT } from './api/client';
import { trackPage } from './utils/analytics';

import AdminLogin from './admin/AdminLogin';
import AdminLayout from './admin/AdminLayout';
import AdminDashboard from './admin/AdminDashboard';
import AdminStats from './admin/AdminStats';
import ServicesManager from './admin/ServicesManager';
import PropertiesManager from './admin/PropertiesManager';
import LeadsManager from './admin/LeadsManager';
import ContentManager from './admin/ContentManager';
import AIKnowledgeManager from './admin/AIKnowledgeManager';
import AuditLogManager from './admin/AuditLogManager';
import UsersManager from './admin/UsersManager';
import OwnerSubmissionsManager from './admin/OwnerSubmissionsManager';
import ProtectedRoute from './admin/ProtectedRoute';
import RequireRole from './components/ui/RequireRole';

function PublicLayout({ content }) {
  const [assistantOpen, setAssistantOpen] = useState(false);
  const { pathname } = useLocation();
  const [dataVersion, setDataVersion] = useState(0);

  // Quand le serveur renvoie des données plus récentes que celles affichées
  // depuis la mémoire du navigateur, les pages de consultation se rafraîchissent
  // toutes seules (jamais les pages avec formulaire : Contact, Connexion…).
  useEffect(() => {
    let timer;
    const refreshable = ['/', '/biens', '/galerie-video', '/a-propos'];
    const onUpdate = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (refreshable.includes(window.location.pathname)) setDataVersion((v) => v + 1);
      }, 400);
    };
    window.addEventListener(DATA_UPDATED_EVENT, onUpdate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(DATA_UPDATED_EVENT, onUpdate);
    };
  }, []);

  // Statistiques de l'administration : une page vue par changement de page
  useEffect(() => {
    trackPage(pathname);
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        <Routes key={dataVersion}>
          <Route path="/" element={<Home />} />
          <Route path="/services/:slug" element={<ServicePage />} />
          <Route path="/biens" element={<Properties />} />
          <Route path="/biens/:id" element={<PropertyDetail />} />
          <Route path="/galerie-video" element={<VideoGallery />} />
          <Route path="/galerie-video/:id" element={<VideoDetail />} />
          <Route path="/a-propos" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/connexion" element={<Login />} />
          <Route path="/inscription" element={<Register />} />
          <Route
            path="/proposer-mon-bien"
            element={
              <RequireUser>
                <OwnerSubmit />
              </RequireUser>
            }
          />
          <Route
            path="/proposer-mon-bien/:id"
            element={
              <RequireUser>
                <OwnerSubmit />
              </RequireUser>
            }
          />
          <Route
            path="/espace-proprietaire"
            element={
              <RequireUser>
                <OwnerSpace />
              </RequireUser>
            }
          />
          <Route
            path="/espace-proprietaire/:id"
            element={
              <RequireUser>
                <OwnerSpace />
              </RequireUser>
            }
          />
          <Route
            path="/mon-compte"
            element={
              <RequireUser>
                <Account />
              </RequireUser>
            }
          />
        </Routes>
      </main>

      <Footer content={content} />

      <FloatingButtons
        whatsapp={(content['contact.whatsapp'] || '+221778294142').replace(/[^\d]/g, '')}
        onOpenAssistant={() => setAssistantOpen((v) => !v)}
      />
      <AIAssistant open={assistantOpen} onClose={() => setAssistantOpen(false)} />
    </div>
  );
}

export default function App() {
  const [content, setContent] = useState({});

  useEffect(() => {
    const load = () => getContent().then(setContent).catch(() => {});
    load();
    window.addEventListener(DATA_UPDATED_EVENT, load);
    return () => window.removeEventListener(DATA_UPDATED_EVENT, load);
  }, []);

  return (
    <Routes>
      {/* Espace admin — pas de Header/Footer/boutons flottants publics */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="statistiques" element={<AdminStats />} />
        <Route path="services" element={<ServicesManager />} />
        <Route path="biens" element={<PropertiesManager />} />
        <Route path="demandes" element={<LeadsManager />} />
        <Route path="utilisateurs" element={<UsersManager />} />
        <Route path="proprietaires" element={<OwnerSubmissionsManager />} />
        <Route path="contenu" element={<ContentManager />} />
        <Route path="assistant" element={<AIKnowledgeManager />} />
        <Route
          path="audit"
          element={
            <RequireRole roles={['superadmin']}>
              <AuditLogManager />
            </RequireRole>
          }
        />
      </Route>

      {/* Site public */}
      <Route path="/*" element={<PublicLayout content={content} />} />
    </Routes>
  );
}
