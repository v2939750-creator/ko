import React, { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { ALL_SIZES, type GarmentSize, type Product } from '../types/store';

export function ShopPage({ mode = 'all' }: { mode?: 'all' | 'new' | 'best' | 'collections' }) {
  const { route, categories, navigate } = useStore();

  const searchParams = useMemo(() => {
    const idx = route.indexOf('?');
    return new URLSearchParams(idx >= 0 ? route.slice(idx) : '');
  }, [route]);

  const initialCat = searchParams.get('category') || 'all';
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [selectedSize, setSelectedSize] = useState<GarmentSize | ''>('');
  const [selectedColor, setSelectedColor] = useState('');
  const [maxPrice, setMaxPrice] = useState<number>(10000);
  const [sortBy, setSortBy] = useState('featured');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (selectedSize) params.set('size', selectedSize);
    if (selectedColor) params.set('color', selectedColor);
    if (maxPrice < 10000) params.set('maxPrice', String(maxPrice));
    if (sortBy) params.set('sort', sortBy);
    if (mode === 'new') params.set('new', '1');
    if (mode === 'best') params.set('best', '1');

    void apiRequest<{ products: Product[] }>(`/api/products?${params.toString()}`)
      .then((res) => setProducts(res.products))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [selectedCategory, selectedSize, selectedColor, maxPrice, sortBy, mode]);

  const title =
    mode === 'new'
      ? 'New Arrivals'
      : mode === 'best'
      ? 'Best Sellers'
      : mode === 'collections'
      ? 'ZEVRN Collections'
      : 'Shop All Apparel';

  const subtitle =
    mode === 'new'
      ? 'Latest drop featuring heavyweight cottons and structured outerwear.'
      : mode === 'best'
      ? 'Signature silhouettes most sought after across India.'
      : 'Minimalist Indian streetwear engineered with 240–480 GSM fabrics.';

  const availableColors = ['Obsidian', 'Ash', 'Charcoal', 'Bone', 'Black'];

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedSize('');
    setSelectedColor('');
    setMaxPrice(10000);
    setSortBy('featured');
    navigate('/shop');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      {/* Header */}
      <div className="border-b border-zinc-200 pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-zinc-500">ZEVRN Catalog</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-[#09090B] mt-1">
            {title}
          </h1>
          <p className="text-sm text-zinc-600 mt-1.5">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-zinc-300 text-xs font-medium uppercase tracking-wider text-[#09090B] hover:border-[#09090B] lg:hidden"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>

          <label htmlFor="catalog-sort" className="sr-only">Sort products</label>
          <select
            id="catalog-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3.5 py-2.5 border border-zinc-300 bg-white text-xs font-medium uppercase tracking-wider text-[#09090B] focus:outline-none focus:border-[#09090B]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside className={`lg:col-span-3 space-y-6 ${filtersOpen ? 'block' : 'hidden lg:block'}`}>
          {/* Category Filter */}
          <div className="border-b border-zinc-200 pb-5">
            <h2 className="text-xs font-semibold tracking-[0.16em] uppercase text-[#09090B] mb-3">
              Category
            </h2>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`text-left text-sm py-1 transition-colors ${
                  selectedCategory === 'all' ? 'font-semibold text-[#09090B]' : 'text-zinc-500 hover:text-[#09090B]'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`text-left text-sm py-1 transition-colors ${
                    selectedCategory === cat.slug
                      ? 'font-semibold text-[#09090B]'
                      : 'text-zinc-500 hover:text-[#09090B]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Size Filter */}
          <div className="border-b border-zinc-200 pb-5">
            <h2 className="text-xs font-semibold tracking-[0.16em] uppercase text-[#09090B] mb-3">
              Size
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {ALL_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(selectedSize === size ? '' : size)}
                  className={`py-2 text-xs font-mono border transition-colors ${
                    selectedSize === size
                      ? 'bg-[#09090B] text-white border-[#09090B]'
                      : 'bg-white text-zinc-700 border-zinc-300 hover:border-[#09090B]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Colour Filter */}
          <div className="border-b border-zinc-200 pb-5">
            <h2 className="text-xs font-semibold tracking-[0.16em] uppercase text-[#09090B] mb-3">
              Colour Tone
            </h2>
            <div className="flex flex-wrap gap-2">
              {availableColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(selectedColor === color ? '' : color)}
                  className={`px-3 py-1.5 text-xs border transition-colors ${
                    selectedColor === color
                      ? 'bg-[#09090B] text-white border-[#09090B]'
                      : 'bg-white text-zinc-700 border-zinc-300 hover:border-[#09090B]'
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          {/* Price Ceiling */}
          <div className="border-b border-zinc-200 pb-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold tracking-[0.16em] uppercase text-[#09090B]">Max Price</span>
              <span className="font-mono tabular-nums text-zinc-700">₹{maxPrice.toLocaleString('en-IN')}</span>
            </div>
            <input
              type="range"
              min={1500}
              max={10000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              aria-label="Maximum price filter"
              className="w-full accent-[#09090B]"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium uppercase tracking-wider text-zinc-500 hover:text-[#09090B] underline underline-offset-4"
          >
            Reset All Filters
          </button>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="mb-4 text-xs text-zinc-500 font-mono tabular-nums">
            Showing {products.length} product{products.length === 1 ? '' : 's'}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="aspect-[3/4] bg-zinc-200 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="border border-zinc-200 bg-white p-12 text-center space-y-3">
              <p className="font-display text-2xl font-bold uppercase text-[#09090B]">
                No Matching Garments
              </p>
              <p className="text-sm text-zinc-500">Try clearing one or more filters to view the full collection.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-2.5 bg-[#09090B] text-white text-xs font-medium uppercase tracking-wider"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-7">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
