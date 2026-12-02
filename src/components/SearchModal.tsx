import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/commerce';
import type { Product } from '../types/store';
import { SafeProductImage } from './ZevrnLogo';

export function SearchModal() {
  const { searchOpen, setSearchOpen, navigate } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiRequest<{ products: Product[] }>(
          `/api/products?q=${encodeURIComponent(query.trim())}`
        );
        setResults(res.products.slice(0, 6));
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-24 px-4" role="dialog" aria-modal="true" aria-label="Search ZEVRN Catalog">
      <div className="bg-white w-full max-w-2xl border border-zinc-200 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-200">
          <Search className="w-4 h-4 text-zinc-500 shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search oversized tees, 480gsm hoodies, cargos, SKU..."
            aria-label="Search products input"
            className="flex-1 text-sm text-[#09090B] placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 text-zinc-500 hover:text-[#09090B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-5">
          {loading ? (
            <p className="text-xs text-zinc-500 uppercase tracking-wider">Searching catalog...</p>
          ) : results.length === 0 ? (
            <p className="text-sm text-zinc-500 py-6 text-center">No garments matched "{query}".</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {results.map((p) => (
                <a
                  key={p.id}
                  href={`/product/${p.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setSearchOpen(false);
                    navigate(`/product/${p.slug}`);
                  }}
                  className="flex items-center gap-3 p-2 hover:bg-zinc-50 transition-colors border border-transparent hover:border-zinc-200"
                >
                  <div className="w-16 h-20 bg-zinc-100 shrink-0 overflow-hidden">
                    <SafeProductImage src={p.images[0] || ''} alt={p.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-zinc-500">{p.categoryName}</p>
                    <p className="text-sm font-semibold text-[#09090B] truncate">{p.name}</p>
                    <p className="text-xs font-mono tabular-nums text-zinc-700 mt-0.5">{formatINR(p.sellingPrice)}</p>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
