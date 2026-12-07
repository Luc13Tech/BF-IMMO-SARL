
import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Plus, Trash2, Save, Bot, Tag } from 'lucide-react';
import {
  getAdminFaqs,
  createFaq,
  updateFaq,
  deleteFaq,
} from '../api/client';
import { PageHeader, SearchBox, Chip, SkeletonGrid, EmptyState } from './ui';

const CATEGORIES = [
  'general',
  'achat',
  'location',
  'gerance',
  'vente',
  'conseils',
  'btp',
  'suivi-chantier',
  'contact',
];

function getErrorMessage(err, fallback) {
  const responseData = err?.response?.data;
  const validationErrors = responseData?.errors;

  // Affiche les erreurs précises renvoyées par le backend.
  if (Array.isArray(validationErrors) && validationErrors.length > 0) {
    const details = validationErrors
      .map((error) =>
        typeof error === 'string' ? error : error?.message
      )
      .filter(Boolean);

    if (details.length > 0) {
      return [
        responseData?.message || fallback,
        ...details,
      ].join('\n');
    }
  }

  return (
    responseData?.message ||
    responseData?.error ||
    err?.message ||
    fallback
  );
}

/**
 * Chaque entrée = une question type + une liste de mots-clés.
 * Aucune clé API ni aucun service externe.
 */
function FaqCard({ item, onUpdate, onDelete, onCreate }) {
  const cardRef = useRef(null);

  const [draft, setDraft] = useState({
    ...item,
    keywordsText: (item.keywords || []).join(', '),
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Affiche automatiquement la nouvelle carte à l'écran.
  useEffect(() => {
    if (item.isNew) {
      cardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [item.isNew]);

  async function handleSave() {
    if (saving || deleting) return;

    if (!draft.question?.trim()) {
      alert('Veuillez saisir une question.');
      return;
    }

    if (!draft.answer?.trim()) {
      alert('Veuillez saisir une réponse.');
      return;
    }

    const keywords = (draft.keywordsText || '')
      .split(',')
      .map((keyword) => keyword.trim())
      .filter(Boolean);

    if (keywords.length === 0) {
      alert('Veuillez saisir au moins un mot-clé.');
      return;
    }

    const payload = {
      question: draft.question.trim(),
      answer: draft.answer.trim(),
      category: CATEGORIES.includes(draft.category)
        ? draft.category
        : 'general',
      active: Boolean(draft.active),
      keywords,
    };

    setSaving(true);

    try {
      if (item.isNew) {
        // L'appel API se fait uniquement lors de l'enregistrement.
        await onCreate(item._id, payload);
      } else {
        const updated = await updateFaq(draft._id, payload);

        onUpdate({
          ...updated,
          keywordsText: (updated.keywords || []).join(', '),
        });
      }

      alert('Question enregistrée avec succès.');
    } catch (err) {
      alert(
        getErrorMessage(
          err,
          "Erreur lors de l'enregistrement."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (deleting || saving) return;

    // Une nouvelle carte n'existe pas encore dans la base.
    if (item.isNew) {
      onDelete(item._id);
      return;
    }

    await onDelete(
      draft._id,
      () => setDeleting(true),
      () => setDeleting(false)
    );
  }

  return (
    <motion.div
      ref={cardRef}
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      className={`space-y-3 rounded-[20px] border border-line/50 bg-white p-6 shadow-soft ${
        item.isNew ? 'ring-2 ring-brand-gold' : ''
      }`}
    >
      {item.isNew && (
        <p className="text-sm font-semibold text-ink">
          Nouvelle question — remplissez les champs puis cliquez sur
          « Enregistrer ».
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <select
          value={draft.category || 'general'}
          onChange={(e) =>
            setDraft((previous) => ({
              ...previous,
              category: e.target.value,
            }))
          }
          className="text-xs font-mono uppercase px-2.5 py-1 rounded-full border border-line outline-none"
          aria-label="Catégorie de la question"
        >
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-ink/50">
            <input
              type="checkbox"
              checked={Boolean(draft.active)}
              onChange={(e) =>
                setDraft((previous) => ({
                  ...previous,
                  active: e.target.checked,
                }))
              }
            />
            Active
          </label>

          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting || saving}
            className="text-ink/30 hover:text-brand-red disabled:opacity-50"
            aria-label="Supprimer cette question"
          >
            {deleting ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Trash2 size={15} />
            )}
          </button>
        </div>
      </div>

      <input
        value={draft.question || ''}
        onChange={(e) =>
          setDraft((previous) => ({
            ...previous,
            question: e.target.value,
          }))
        }
        placeholder="Question type (ex : Comment louer un bien ?)"
        className="w-full px-4 py-2.5 rounded-xl border border-line text-sm font-semibold outline-none focus:border-brand-gold"
        aria-label="Question"
      />

      <div>
        <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wide text-ink/40 mb-1.5">
          <Tag size={11} />
          Mots-clés déclencheurs (séparés par des virgules)
        </label>

        <input
          value={draft.keywordsText || ''}
          onChange={(e) =>
            setDraft((previous) => ({
              ...previous,
              keywordsText: e.target.value,
            }))
          }
          placeholder="louer, location appartement, trouver location"
          className="w-full px-4 py-2.5 rounded-xl border border-line text-sm outline-none focus:border-brand-gold font-mono"
          aria-label="Mots-clés"
        />
      </div>

      <textarea
        value={draft.answer || ''}
        onChange={(e) =>
          setDraft((previous) => ({
            ...previous,
            answer: e.target.value,
          }))
        }
        placeholder="Réponse que l'Assistant donnera au visiteur…"
        rows={3}
        className="w-full px-4 py-2.5 rounded-xl border border-line text-sm outline-none focus:border-brand-gold"
        aria-label="Réponse"
      />

      <motion.button
        type="button"
        onClick={handleSave}
        disabled={saving || deleting}
        whileTap={{ scale: 0.97 }}
        className="flex items-center gap-2 text-sm font-semibold text-ink disabled:opacity-50"
      >
        {saving ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Save size={14} />
        )}
        {saving ? 'Enregistrement...' : 'Enregistrer'}
      </motion.button>
    </motion.div>
  );
}

export default function AIKnowledgeManager() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [search, setSearch] = useState('');

  async function load() {
    setLoading(true);
    setLoadError('');

    try {
      const data = await getAdminFaqs();

      if (!Array.isArray(data)) {
        throw new Error(
          'Le serveur a retourné une réponse inattendue.'
        );
      }

      setItems(
        data.map((item) => ({
          ...item,
          keywordsText: (item.keywords || []).join(', '),
          isNew: false,
        }))
      );
    } catch (err) {
      setLoadError(
        getErrorMessage(
          err,
          'Impossible de charger les questions.'
        )
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function handleAdd() {
    // Aucun appel API et aucune écriture dans MongoDB à cette étape.
    const temporaryId = `new-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    setFilterCategory('');

    setItems((list) => [
      {
        _id: temporaryId,
        question: '',
        keywords: [],
        keywordsText: '',
        answer: '',
        category: 'general',
        active: true,
        isNew: true,
      },
      ...list,
    ]);
  }

  async function handleCreate(temporaryId, payload) {
    const created = await createFaq(payload);

    if (!created?._id) {
      throw new Error(
        'Le serveur n’a pas confirmé la création de la question.'
      );
    }

    // La carte temporaire devient l'entrée réellement enregistrée.
    setItems((list) =>
      list.map((entry) =>
        entry._id === temporaryId
          ? {
              ...created,
              keywordsText: (created.keywords || []).join(', '),
              isNew: false,
            }
          : entry
      )
    );

    return created;
  }

  function handleUpdate(updated) {
    setItems((list) =>
      list.map((item) =>
        item._id === updated._id ? updated : item
      )
    );
  }

  async function handleDelete(id, onStart, onFinish) {
    // Suppression locale uniquement pour une carte non enregistrée.
    if (String(id).startsWith('new-')) {
      setItems((list) =>
        list.filter((item) => item._id !== id)
      );
      return;
    }

    if (!window.confirm('Supprimer cette entrée de la FAQ ?')) {
      return;
    }

    onStart?.();

    try {
      await deleteFaq(id);

      setItems((list) =>
        list.filter((item) => item._id !== id)
      );
    } catch (err) {
      alert(
        getErrorMessage(
          err,
          'Erreur lors de la suppression.'
        )
      );
    } finally {
      onFinish?.();
    }
  }

  // Une carte nouvelle reste visible même si un filtre est appliqué.
  const byCategory = filterCategory
    ? items.filter(
        (item) => item.isNew || item.category === filterCategory
      )
    : items;
  const term = search.trim().toLowerCase();
  const filtered = term
    ? byCategory.filter(
        (item) =>
          item.isNew ||
          `${item.question || ''} ${item.keywordsText || ''} ${item.answer || ''}`
            .toLowerCase()
            .includes(term)
      )
    : byCategory;
  const countFor = (category) =>
    items.filter((item) => !item.isNew && item.category === category).length;

  return (
    <div>
      <PageHeader
        title="Assistant Virtuel"
        subtitle={`${items.length} question(s) type — répond par mots-clés, sans clé API ni service externe.`}
        actions={
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleAdd}
            className="flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-soft"
          >
            <Plus size={16} />
            Ajouter une question
          </motion.button>
        }
      />

      <div className="space-y-3">
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder="Rechercher une question, un mot-clé…"
          className="sm:max-w-sm"
        />
        <div className="flex flex-wrap gap-2">
          <Chip active={!filterCategory} count={items.filter((i) => !i.isNew).length} onClick={() => setFilterCategory('')}>
            Toutes
          </Chip>
          {CATEGORIES.map((category) => (
            <Chip
              key={category}
              active={filterCategory === category}
              count={countFor(category)}
              onClick={() => setFilterCategory(category)}
            >
              {category}
            </Chip>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-6">
          <SkeletonGrid count={4} className="sm:grid-cols-2" cardClass="h-56" />
        </div>
      ) : loadError ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{loadError}</p>
          <button
            type="button"
            onClick={load}
            className="mt-3 underline font-semibold"
          >
            Réessayer
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {filtered.length === 0 && (
            <div className="sm:col-span-2">
              <EmptyState>Aucune question ne correspond à cette recherche.</EmptyState>
            </div>
          )}
          <AnimatePresence>
            {filtered.map((item) => (
              <FaqCard
                key={item._id}
                item={item}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
                onCreate={handleCreate}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
