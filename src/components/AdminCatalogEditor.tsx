import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Category } from '../types/store';

interface AdminCatalogEditorProps {
  onClose: () => void;
  onUpdated: () => Promise<void>;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function AdminCatalogEditor({ onClose, onUpdated, onNotify }: AdminCatalogEditorProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [newCat, setNewCat] = useState({ name: '', slug: '', description: '', sortOrder: 6 });

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ categories: Category[] }>('/api/admin/categories', { isAdmin: true });
      setCategories(res.categories);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load catalog categories.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveCategory = async (cat: Category) => {
    setSavingId(cat.id);
    try {
      await apiRequest(`/api/admin/categories/${cat.id}`, {
        method: 'PUT',
        isAdmin: true,
        body: JSON.stringify({
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          sortOrder: Number(cat.sortOrder),
        }),
      });
      onNotify(`Saved category "${cat.name}".`, 'success');
      await loadCategories();
      await onUpdated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update category.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    try {
      await apiRequest(`/api/admin/categories/${cat.id}`, {
        method: 'DELETE',
        isAdmin: true,
      });
      setConfirmDeleteId(null);
      onNotify(`Removed category "${cat.name}".`, 'info');
      await loadCategories();
      await onUpdated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete category.', 'error');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await apiRequest<{ category: Category }>('/api/admin/categories', {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify(newCat),
      });
      setNewCat({ name: '', slug: '', description: '', sortOrder: categories.length + 1 });
      onNotify(`Added category "${res.category.name}".`, 'success');
      await loadCategories();
      await onUpdated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not add category.', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="border border-[#09090B] bg-white p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-500">Catalog Structure</p>
          <h3 className="font-display text-2xl font-bold uppercase text-[#09090B]">
            Edit Catalog &amp; Categories
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close catalog editor"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-300 text-xs uppercase tracking-wider hover:border-[#09090B]"
        >
          <X className="w-3.5 h-3.5" /> Close
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-zinc-500">Loading catalog categories...</p>
      ) : (
        <div className="space-y-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="border border-zinc-200 p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-zinc-50/40"
            >
              <div className="md:col-span-3">
                <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600 mb-1">
                  Category Name
                </label>
                <input
                  value={cat.name}
                  onChange={(e) =>
                    setCategories((prev) => prev.map((c) => (c.id === cat.id ? { ...c, name: e.target.value } : c)))
                  }
                  aria-label={`Category name for ${cat.slug}`}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600 mb-1">
                  Slug
                </label>
                <input
                  value={cat.slug}
                  onChange={(e) =>
                    setCategories((prev) => prev.map((c) => (c.id === cat.id ? { ...c, slug: e.target.value } : c)))
                  }
                  aria-label={`Category slug for ${cat.name}`}
                  className="w-full px-3 py-2 text-xs font-mono border border-zinc-300 bg-white focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600 mb-1">
                  Description
                </label>
                <input
                  value={cat.description}
                  onChange={(e) =>
                    setCategories((prev) =>
                      prev.map((c) => (c.id === cat.id ? { ...c, description: e.target.value } : c))
                    )
                  }
                  aria-label={`Description for ${cat.name}`}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div className="md:col-span-1">
                <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600 mb-1">
                  Order
                </label>
                <input
                  type="number"
                  min={0}
                  value={cat.sortOrder}
                  onChange={(e) =>
                    setCategories((prev) =>
                      prev.map((c) => (c.id === cat.id ? { ...c, sortOrder: Number(e.target.value) } : c))
                    )
                  }
                  aria-label={`Sort order for ${cat.name}`}
                  className="w-full px-2.5 py-2 text-sm font-mono border border-zinc-300 bg-white focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div className="md:col-span-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={savingId === cat.id}
                  onClick={() => void handleSaveCategory(cat)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingId === cat.id ? 'Saving' : 'Save'}
                </button>
                {confirmDeleteId === cat.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(cat)}
                      className="px-2.5 py-2 bg-red-700 text-white text-[11px] font-semibold uppercase tracking-wider"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-2 border border-zinc-300 bg-white text-[11px] uppercase"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(cat.id)}
                    aria-label={`Delete category ${cat.name}`}
                    className="p-2 border border-zinc-300 text-zinc-500 hover:text-red-700 hover:border-red-300 bg-white"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleCreateCategory} className="border-t border-zinc-200 pt-5 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">Add New Catalog Category</p>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <input
              required
              placeholder="Category Name (e.g. Cargo Trousers)"
              value={newCat.name}
              onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-zinc-300"
            />
          </div>
          <div className="md:col-span-2">
            <input
              placeholder="Slug (auto if blank)"
              value={newCat.slug}
              onChange={(e) => setNewCat({ ...newCat, slug: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-zinc-300"
            />
          </div>
          <div className="md:col-span-4">
            <input
              placeholder="Editorial Category Description"
              value={newCat.description}
              onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-zinc-300"
            />
          </div>
          <div className="md:col-span-1">
            <input
              type="number"
              min={0}
              value={newCat.sortOrder}
              onChange={(e) => setNewCat({ ...newCat, sortOrder: Number(e.target.value) })}
              aria-label="New category sort order"
              className="w-full px-2.5 py-2 text-sm font-mono border border-zinc-300"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creating}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Add Category
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
