import React, { useEffect, useState } from 'react';
import { Check, Heart, Ruler, ShieldCheck, Truck } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { SafeProductImage } from '../components/ZevrnLogo';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { formatINR, getVariantStock } from '../lib/commerce';
import { ALL_SIZES, type GarmentSize, type PinServiceability, type Product } from '../types/store';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { navigate, addToCart, setCartOpen, wishlistItems, toggleWishlist } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState<GarmentSize | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [pinCode, setPinCode] = useState('');
  const [pinResult, setPinResult] = useState<PinServiceability | null>(null);
  const [pinLoading, setPinLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setActiveImage(0);
    setSelectedSize(null);
    setPinResult(null);
    setPinLoading(false);
    void apiRequest<{ product: Product; related: Product[] }>(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (cancelled) return;
        setProduct(res.product);
        setRelated(res.related);
        const firstColor = res.product.colors[0]?.name || '';
        setSelectedColor(firstColor);
        const firstAvail = res.product.variants.find(
          (v) => v.color === firstColor && v.stock > 0
        );
        if (firstAvail) setSelectedSize(firstAvail.size);
      })
      .catch(() => {
        if (!cancelled) setProduct(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Inject Schema.org Product Structured Data dynamically for SEO
  useEffect(() => {
    if (!product) return;
    const scriptId = 'zevrn-product-jsonld';
    let el = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!el) {
      el = document.createElement('script');
      el.id = scriptId;
      el.type = 'application/ld+json';
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      description: product.description,
      brand: { '@type': 'Brand', name: 'ZEVRN' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: product.sellingPrice,
        availability: product.totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
    });
    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [product]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[3/4] bg-zinc-200 animate-pulse" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-8 bg-zinc-200 w-3/4 animate-pulse" />
            <div className="h-6 bg-zinc-200 w-1/3 animate-pulse" />
            <div className="h-32 bg-zinc-200 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold uppercase text-[#09090B]">Product Not Found</h1>
        <p className="text-sm text-zinc-600">This item may have been archived or moved.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const currentStock = selectedSize && selectedColor
    ? getVariantStock(product.variants, selectedSize, selectedColor)
    : 0;

  const handlePinCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinLoading(true);
    try {
      const res = await apiRequest<PinServiceability>('/api/shipping/serviceability', {
        method: 'POST',
        body: JSON.stringify({ pinCode }),
      });
      setPinResult(res);
    } catch (err) {
      setPinResult({
        serviceable: false,
        pinCode,
        zone: 'Invalid',
        estimatedDays: 'N/A',
        courierOptions: [],
        message: err instanceof Error ? err.message : 'Enter a valid 6-digit PIN code.',
      });
    } finally {
      setPinLoading(false);
    }
  };

  const handleAdd = (buyNow: boolean) => {
    if (!selectedSize || currentStock <= 0) return;
    addToCart(product, selectedSize, selectedColor, 1);
    if (buyNow) {
      navigate('/checkout');
    } else {
      setCartOpen(true);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-zinc-500 mb-6 flex items-center gap-2">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="hover:text-[#09090B]">Home</a>
        <span>/</span>
        <a
          href={`/shop?category=${product.categorySlug}`}
          onClick={(e) => { e.preventDefault(); navigate(`/shop?category=${product.categorySlug}`); }}
          className="hover:text-[#09090B]"
        >
          {product.categoryName}
        </a>
        <span>/</span>
        <span className="text-[#09090B] font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Sticky Left Image Gallery */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-4 lg:sticky lg:top-28">
          <div className="sm:col-span-2 flex sm:flex-col gap-3 order-2 sm:order-1">
            {product.images.map((img, i) => (
              <button
                key={`${img}-${i}`}
                type="button"
                onClick={() => setActiveImage(i)}
                aria-label={`View photo ${i + 1}`}
                className={`aspect-[3/4] w-16 sm:w-full overflow-hidden border transition-colors bg-[#F4F4F5] ${
                  activeImage === i ? 'border-[#09090B]' : 'border-zinc-200 opacity-70 hover:opacity-100'
                }`}
              >
                <SafeProductImage src={img} alt={`${product.name} angle ${i + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          <div className="sm:col-span-10 aspect-[3/4] bg-[#F4F4F5] overflow-hidden order-1 sm:order-2">
            <SafeProductImage
              src={product.images[activeImage] || product.images[0] || ''}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 border-b border-zinc-200 pb-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-zinc-500">
              <span>{product.categoryName}</span>
              <span className="font-mono">SKU: {product.sku}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#09090B]">
              {product.name}
            </h1>
            <div className="flex items-baseline gap-3 pt-1 font-mono tabular-nums">
              <span className="text-2xl font-bold text-[#09090B]">{formatINR(product.sellingPrice)}</span>
              {product.originalPrice > product.sellingPrice && (
                <>
                  <span className="text-base text-zinc-400 line-through">{formatINR(product.originalPrice)}</span>
                  <span className="text-xs font-medium text-zinc-700">Save {product.discountPct}%</span>
                </>
              )}
            </div>
            <p className="text-[11px] text-zinc-500">Inclusive of all taxes · Free India shipping above ₹2,499</p>
          </div>

          {/* Colour Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-[0.14em] font-semibold text-[#09090B]">Colour</span>
              <span className="text-zinc-600">{selectedColor}</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    setSelectedColor(c.name);
                    const avail = product.variants.find((v) => v.color === c.name && v.stock > 0);
                    setSelectedSize(avail ? avail.size : null);
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 border text-xs font-medium transition-colors ${
                    selectedColor === c.name
                      ? 'border-[#09090B] bg-zinc-50 text-[#09090B]'
                      : 'border-zinc-300 text-zinc-600 hover:border-zinc-500'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full border border-zinc-300" style={{ backgroundColor: c.hex }} />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector (Unavailable Sizes Disabled) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.14em] font-semibold text-[#09090B]">
                Select Size
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-600 hover:text-[#09090B] underline underline-offset-4"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {ALL_SIZES.map((size) => {
                const stock = getVariantStock(product.variants, size, selectedColor);
                const available = stock > 0;
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedSize(size)}
                    aria-label={`Size ${size}${available ? '' : ' (Out of stock)'}`}
                    className={`py-3 text-xs font-mono font-medium border transition-colors ${
                      !available
                        ? 'bg-zinc-100 text-zinc-400 border-zinc-200 line-through cursor-not-allowed'
                        : active
                        ? 'bg-[#09090B] text-white border-[#09090B]'
                        : 'bg-white text-[#09090B] border-zinc-300 hover:border-[#09090B]'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-zinc-600 font-mono tabular-nums">
              {selectedSize
                ? currentStock > 0
                  ? currentStock <= 4
                    ? `Low stock · Only ${currentStock} left in ${selectedSize}`
                    : `In stock · ${currentStock} available in ${selectedSize}`
                  : `Size ${selectedSize} is sold out`
                : 'Select an available size'}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!selectedSize || currentStock <= 0}
                onClick={() => handleAdd(false)}
                className="py-4 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800 transition-colors disabled:bg-zinc-300 disabled:text-zinc-500 disabled:cursor-not-allowed"
              >
                Add to Cart
              </button>
              <button
                type="button"
                disabled={!selectedSize || currentStock <= 0}
                onClick={() => handleAdd(true)}
                className="py-4 border border-[#09090B] text-[#09090B] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-100 transition-colors disabled:border-zinc-300 disabled:text-zinc-400 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>
            </div>
            {(() => {
              const isSaved = wishlistItems.some((w) => w.productId === product.id);
              return (
                <button
                  type="button"
                  onClick={() => void toggleWishlist(product)}
                  className="w-full py-3 border border-zinc-300 text-xs font-medium tracking-[0.14em] uppercase text-zinc-700 hover:border-[#09090B] hover:text-[#09090B] transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#09090B] text-[#09090B]' : ''}`} />
                  {isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}
                </button>
              );
            })()}
          </div>

          {/* PIN Delivery Checker */}
          <div className="border border-zinc-200 bg-zinc-50 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#09090B]">
              <Truck className="w-4 h-4" /> Check Delivery &amp; COD Availability
            </div>
            <form onSubmit={handlePinCheck} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit PIN (e.g. 400001)"
                aria-label="Delivery PIN code"
                className="flex-1 px-3 py-2 text-xs bg-white border border-zinc-300 font-mono focus:outline-none focus:border-[#09090B]"
              />
              <button
                type="submit"
                disabled={pinLoading}
                className="px-4 py-2 bg-[#09090B] text-white text-xs font-medium uppercase tracking-wider"
              >
                {pinLoading ? '...' : 'Check'}
              </button>
            </form>
            {pinResult && (
              <p className={`text-xs ${pinResult.serviceable ? 'text-zinc-800' : 'text-red-700'}`}>
                {pinResult.message}
              </p>
            )}
          </div>

          {/* Description, Fabric & Care */}
          <div className="border-t border-zinc-200 pt-5 space-y-5 text-sm text-zinc-700 leading-relaxed">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#09090B] mb-1.5">
                Design &amp; Silhouette
              </h2>
              <p>{product.description}</p>
            </div>

            {(product.fitNote || product.gsm || product.modelInfo || product.countryOfOrigin) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-zinc-200 bg-zinc-50/70 p-4 text-xs">
                {product.fitNote && (
                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500">Fit &amp; Silhouette</span>
                    <span className="font-medium text-[#09090B]">{product.fitNote}</span>
                  </div>
                )}
                {product.gsm && (
                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500">Fabric Weight</span>
                    <span className="font-medium text-[#09090B]">{product.gsm}</span>
                  </div>
                )}
                {product.modelInfo && (
                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500">Model &amp; Sizing</span>
                    <span className="font-medium text-[#09090B]">{product.modelInfo}</span>
                  </div>
                )}
                {product.countryOfOrigin && (
                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500">Origin</span>
                    <span className="font-medium text-[#09090B]">{product.countryOfOrigin}</span>
                  </div>
                )}
              </div>
            )}

            {product.highlights && product.highlights.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#09090B] mb-2">
                  Key Garment Highlights
                </h2>
                <ul className="space-y-1.5 text-sm text-zinc-700">
                  {product.highlights.map((hl, idx) => (
                    <li key={`${idx}-${hl}`} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#09090B] shrink-0 mt-0.5" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#09090B] mb-1.5">
                Fabric Specification
              </h2>
              <p>{product.fabricInfo}</p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#09090B] mb-1.5">
                Washing &amp; Care
              </h2>
              <p>{product.washingInstructions}</p>
            </div>
            <div className="flex flex-wrap gap-5 pt-2 text-xs text-zinc-600 border-t border-zinc-200">
              <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5" /> 7-Day Easy Returns</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Verified ZEVRN Quality</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-zinc-200 pt-12">
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[#09090B] mb-8">
            Complete The Silhouette
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </div>
  );
}
