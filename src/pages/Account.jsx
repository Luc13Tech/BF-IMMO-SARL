import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, Heart, User, Building2, ArrowRight } from 'lucide-react';
import { useUserAuth } from '../context/UserAuthContext';
import PropertyCard from '../components/properties/PropertyCard';

export default function Account() {
  const { user, favorites, logout } = useUserAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="pt-32 pb-24 bg-offwhite min-h-screen">
      <div className="container-bf">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-6 mb-12"
        >
          <div className="flex items-center gap-4">
            <span className="w-14 h-14 rounded-full bg-ink flex items-center justify-center">
              <User size={22} className="text-brand-goldSoft" />
            </span>
            <div>
              <h1 className="font-sans font-extrabold text-2xl text-ink">{user?.fullName}</h1>
              <p className="text-ink/50 font-light text-sm">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-ink/50 hover:text-brand-red text-sm font-medium transition-colors"
          >
            <LogOut size={16} /> Déconnexion
          </button>
        </motion.div>

        <Link
          to="/espace-proprietaire"
          className="group flex items-center gap-4 bg-ink text-white rounded-[24px] p-5 sm:p-6 mb-12 shadow-soft hover:-translate-y-0.5 transition-transform"
        >
          <span className="w-12 h-12 shrink-0 rounded-full bg-brand-gold/20 text-brand-goldSoft flex items-center justify-center">
            <Building2 size={22} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-sans font-bold">Vous avez un bien à vendre, louer ou faire gérer ?</span>
            <span className="block text-sm text-white/60 font-light">
              Ouvrez votre espace propriétaire : proposez-le avec photos et vidéos, puis échangez avec notre équipe.
            </span>
          </span>
          <ArrowRight size={20} className="shrink-0 text-brand-goldSoft group-hover:translate-x-1 transition-transform" />
        </Link>

        <div className="flex items-center gap-2 mb-6">
          <Heart size={18} className="text-brand-red" />
          <h2 className="font-sans font-bold text-lg text-ink">
            Mes biens favoris ({favorites.length})
          </h2>
        </div>

        {favorites.length === 0 ? (
          <div className="bg-white rounded-[24px] p-12 text-center shadow-soft">
            <p className="text-ink/50 font-light">
              Vous n'avez pas encore de bien favori. Parcourez{' '}
              <a href="/biens" className="text-brand-red font-semibold hover:underline">
                nos biens
              </a>{' '}
              et cliquez sur le cœur pour les sauvegarder ici.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {favorites.map((p, i) => (
              <PropertyCard key={p._id} property={p} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
