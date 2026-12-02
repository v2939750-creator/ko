import React from 'react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/commerce';
import type { Product } from '../types/store';
import { SafeProductImage } from './ZevrnLogo';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, addToCart, setCartOpen } = useStore();

  const handleOpenProduct = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(`/product/${product.slug}`);
  };

  const firstInStockVariant = product.variants.find((v) => v.stock > 0);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!firstInStockVariant) {
      navigate(`/product/${product.slug}`);
      return;
    }
    addToCart(product, firstInStockVariant.size, firstInStockVariant.color, 1);
    setCartOpen(true);
  };

  const tagLabel = product.totalStock === 0
    ? 'Sold Out'
    : product.isNewArrival
    ? 'New Arrival'
    : product.isBestSeller
    ? 'Best Seller'
    : null;

  return (
    <article className="group flex flex-col">
      <a
        href={`/product/${product.slug}`}
        onClick={handleOpenProduct}
        className="relative aspect-[3/4] w-full overflow-hidden bg-[#F4F4F5] block"
      >
        <SafeProductImage
          src={product.images[0] || ''}
          alt={product.name}
          className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 hidden sm:block">
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={!firstInStockVariant}
            className="w-full py-2.5 bg-[#09090B]/95 text-white text-[11px] font-medium tracking-[0.16em] uppercase hover:bg-[#09090B] disabled:bg-zinc-500 transition-colors"
          >
            {firstInStockVariant ? `Quick Add · ${firstInStockVariant.size}` : 'Out of Stock'}
          </button>
        </div>
      </a>

      <div className="pt-3.5 flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-zinc-500">
          <span>{product.categoryName}</span>
          {tagLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className={product.totalStock === 0 ? 'text-red-700 font-medium' : 'text-zinc-800'}>
                {tagLabel}
              </span>
            </>
          )}
        </div>

        <a
          href={`/product/${product.slug}`}
          onClick={handleOpenProduct}
          className="text-sm sm:text-[15px] font-semibold text-[#09090B] hover:underline underline-offset-4 leading-snug"
        >
          {product.name}
        </a>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-baseline gap-2 font-mono tabular-nums text-sm">
            <span className="font-semibold text-[#09090B]">{formatINR(product.sellingPrice)}</span>
            {product.originalPrice > product.sellingPrice && (
              <span className="text-xs text-zinc-400 line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
            {product.discountPct > 0 && (
              <span className="text-[11px] text-zinc-600">−{product.discountPct}%</span>
            )}
          </div>

          <div className="flex items-center gap-1.5" aria-label="Available colours">
            {product.colors.map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="w-3 h-3 rounded-full border border-zinc-300 inline-block"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
