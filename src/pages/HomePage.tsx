import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeProductImage } from '../components/ZevrnLogo';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import type { Product } from '../types/store';

export function HomePage() {
  const { navigate, banners, categories, notify } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  useEffect(() => {
    void apiRequest<{ products: Product[] }>('/api/products')
      .then((res) => setProducts(res.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const heroBanner = banners.find((b) => b.slot === 'hero') || {
    headline: 'DEFINE YOUR OWN STYLE.',
    subheading: 'Not made to fit in. Made to stand out.',
    ctaText: 'SHOP NOW',
    ctaLink: '/shop',
    imageUrl: '/src/assets/images/hero_zevrn_campaign_1795937925276.jpg',
  };

  const campaignBanner = banners.find((b) => b.slot === 'campaign') || {
    headline: 'WEAR YOUR IDENTITY.',
    subheading: 'Drop 01 · Architectural heavyweight cottons crafted in India.',
    ctaText: 'EXPLORE COLLECTION',
    ctaLink: '/collections',
    imageUrl: '/src/assets/images/campaign_editorial_duo_1795937927456.jpg',
  };

  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNews(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      setNewsletterEmail('');
      notify(res.message, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to subscribe.', 'error');
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div>
      {/* C. Hero Campaign Section */}
      <section className="relative w-full h-[76vh] min-h-[520px] max-h-[820px] bg-[#09090B] overflow-hidden">
        <SafeProductImage
          src={heroBanner.imageUrl}
          alt="ZEVRN Streetwear Editorial Campaign"
          className="w-full h-full object-cover object-center opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15" />

        <div className="absolute inset-0 max-w-[1440px] mx-auto px-4 sm:px-8 flex flex-col justify-end pb-12 sm:pb-16">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-medium tracking-[0.26em] uppercase text-zinc-300">
              ZEVRN · WEAR YOUR IDENTITY
            </p>
            <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight uppercase text-white leading-[0.95] [text-wrap:balance]">
              {heroBanner.headline}
            </h1>
            <p className="text-base sm:text-lg text-zinc-200 max-w-lg">
              {heroBanner.subheading}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(heroBanner.ctaLink || '/shop')}
                className="px-7 py-3.5 bg-white text-[#09090B] text-xs font-semibold tracking-[0.18em] uppercase hover:bg-zinc-200 transition-colors whitespace-nowrap"
              >
                {heroBanner.ctaText || 'SHOP NOW'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/collections')}
                className="px-7 py-3.5 border border-white/60 text-white text-xs font-semibold tracking-[0.18em] uppercase hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                EXPLORE COLLECTION
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* D. New Arrivals */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 sm:py-20">
        <div className="flex items-end justify-between gap-4 border-b border-zinc-200 pb-4 mb-8">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-zinc-500">Latest Drop</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#09090B] mt-1">
              New Arrivals
            </h2>
          </div>
          <a
            href="/new-arrivals"
            onClick={(e) => {
              e.preventDefault();
              navigate('/new-arrivals');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#09090B] hover:underline underline-offset-4 whitespace-nowrap"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[3/4] bg-zinc-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* F. Shop by Category */}
      <section className="bg-[#F4F4F5] border-y border-zinc-200 py-14 sm:py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-zinc-500">Curated Silhouettes</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#09090B] mt-1">
                Shop by Category
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {categories.map((cat, idx) => {
              const categoryImages = [
                '/src/assets/images/product_oversized_tee_obsidian_1795937926001.jpg',
                '/src/assets/images/product_sweatshirt_bone_1795937926834.jpg',
                '/src/assets/images/product_heavyweight_hoodie_ash_1795937925494.jpg',
                '/src/assets/images/product_sweatshirt_bone_1795937926834.jpg',
                '/src/assets/images/product_essentials_cargo_1795937927478.jpg',
              ];
              return (
                <a
                  key={cat.slug}
                  href={`/shop?category=${cat.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/shop?category=${cat.slug}`);
                  }}
                  className="group relative aspect-[3/4] overflow-hidden bg-zinc-900 block"
                >
                  <SafeProductImage
                    src={categoryImages[idx % categoryImages.length]}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-zinc-300 mt-1 line-clamp-2">{cat.description}</p>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. Best Sellers */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 sm:py-20">
        <div className="flex items-end justify-between gap-4 border-b border-zinc-200 pb-4 mb-8">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-zinc-500">Most Requested</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#09090B] mt-1">
              Best Sellers
            </h2>
          </div>
          <a
            href="/best-sellers"
            onClick={(e) => {
              e.preventDefault();
              navigate('/best-sellers');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#09090B] hover:underline underline-offset-4 whitespace-nowrap"
          >
            Shop Best Sellers <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* G & H. Brand Story + Fashion Campaign Gallery */}
      <section className="bg-[#09090B] text-white py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-medium tracking-[0.24em] uppercase text-zinc-400">
                Brand Manifesto
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight leading-none [text-wrap:balance]">
                Not Made To Fit In. Made To Stand Out.
              </h2>
              <p className="text-base text-zinc-300 leading-relaxed">
                ZEVRN is built for individuals who believe style is an expression of identity. We don&apos;t follow trends. We create our own direction.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="px-6 py-3 border border-white/50 text-xs font-semibold tracking-[0.16em] uppercase hover:bg-white hover:text-[#09090B] transition-colors"
                >
                  Read Our Story
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative aspect-[16/9] overflow-hidden bg-zinc-900">
                <SafeProductImage
                  src={campaignBanner.imageUrl}
                  alt="ZEVRN Fall Winter Campaign Lookbook"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] tracking-[0.2em] uppercase text-zinc-300">Campaign 01</p>
                    <p className="font-display text-2xl font-bold uppercase text-white">
                      {campaignBanner.headline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(campaignBanner.ctaLink || '/collections')}
                    className="px-5 py-2.5 bg-white text-[#09090B] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-200 transition-colors self-start sm:self-auto"
                  >
                    {campaignBanner.ctaText || 'EXPLORE COLLECTION'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* I. Newsletter */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-20">
        <div className="border border-zinc-200 bg-white px-6 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-lg space-y-2">
            <p className="text-xs font-medium tracking-[0.22em] uppercase text-zinc-500">Private Drops</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#09090B]">
              JOIN THE ZEVRN MOVEMENT.
            </h2>
            <p className="text-sm text-zinc-600">
              Early access to numbered streetwear drops, restock alerts, and private editorial previews across India.
            </p>
          </div>

          <form onSubmit={handleNewsletter} className="w-full lg:w-auto flex flex-col sm:flex-row gap-3 min-w-0 lg:min-w-[420px]">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Newsletter email address"
              className="flex-1 px-4 py-3.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
            <button
              type="submit"
              disabled={submittingNews}
              className="px-7 py-3.5 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {submittingNews ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
