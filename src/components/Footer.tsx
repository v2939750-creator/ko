import React from 'react';
import { useStore } from '../context/StoreContext';
import { ZevrnLogo } from './ZevrnLogo';

export function Footer() {
  const { navigate } = useStore();

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="bg-[#09090B] text-zinc-300 border-t border-zinc-800">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-zinc-800/80">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <ZevrnLogo className="text-white" />
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-zinc-400">
              WEAR YOUR IDENTITY.
            </p>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-sm">
              ZEVRN is an independent Indian streetwear label crafting heavyweight silhouettes with architectural precision.
            </p>
            <div className="pt-2 flex items-center gap-4 text-xs tracking-wider uppercase">
              <a
                href="https://www.instagram.com/zevrn.in?utm_source=qr&lqvp=ZTgwZWM5MjZxcXJj"
                target="_blank"
                rel="noreferrer"
                className="text-white hover:text-zinc-300 underline underline-offset-4"
              >
                Instagram
              </a>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <a
                href="https://wa.me/917838990698"
                target="_blank"
                rel="noreferrer"
                className="text-white hover:text-zinc-300 underline underline-offset-4"
              >
                WhatsApp
              </a>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <a
                href="/track-order"
                onClick={(e) => go(e, '/track-order')}
                className="text-zinc-300 hover:text-white transition-colors"
              >
                Track Order
              </a>
            </div>
          </div>

          {/* Shop Column */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold tracking-[0.16em] uppercase text-white">Shop</h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li><a href="/shop" onClick={(e) => go(e, '/shop')} className="hover:text-white transition-colors">Shop All</a></li>
              <li><a href="/new-arrivals" onClick={(e) => go(e, '/new-arrivals')} className="hover:text-white transition-colors">New Arrivals</a></li>
              <li><a href="/best-sellers" onClick={(e) => go(e, '/best-sellers')} className="hover:text-white transition-colors">Best Sellers</a></li>
              <li><a href="/collections" onClick={(e) => go(e, '/collections')} className="hover:text-white transition-colors">Collections</a></li>
              <li><a href="/size-guide" onClick={(e) => go(e, '/size-guide')} className="hover:text-white transition-colors">Size Guide</a></li>
            </ul>
          </div>

          {/* Brand & Support Column */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold tracking-[0.16em] uppercase text-white">Company & Support</h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li><a href="/about" onClick={(e) => go(e, '/about')} className="hover:text-white transition-colors">About ZEVRN</a></li>
              <li><a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-white transition-colors">Contact Us</a></li>
              <li><a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-white transition-colors">Customer Support</a></li>
              <li>
                <a href="https://wa.me/917838990698" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  WhatsApp: +91 7838990698
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/zevrn.in?utm_source=qr&lqvp=ZTgwZWM5MjZxcXJj"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram: @zevrn.in
                </a>
              </li>
              <li><a href="/faqs" onClick={(e) => go(e, '/faqs')} className="hover:text-white transition-colors">FAQs</a></li>
              <li><a href="/orders" onClick={(e) => go(e, '/orders')} className="hover:text-white transition-colors">My Orders</a></li>
            </ul>
          </div>

          {/* Legal & Operations Column */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold tracking-[0.16em] uppercase text-white">Policies</h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li><a href="/privacy-policy" onClick={(e) => go(e, '/privacy-policy')} className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-white transition-colors">Terms &amp; Conditions</a></li>
              <li><a href="/shipping-policy" onClick={(e) => go(e, '/shipping-policy')} className="hover:text-white transition-colors">Shipping Policy</a></li>
              <li><a href="/return-refund-policy" onClick={(e) => go(e, '/return-refund-policy')} className="hover:text-white transition-colors">Return &amp; Refund Policy</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} ZEVRN Apparel Private Limited · zevrn.in · All rights reserved.</p>
          <p className="font-mono tabular-nums">INR (₹) · Pan-India Dispatch</p>
        </div>
      </div>
    </footer>
  );
}
