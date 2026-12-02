import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ZevrnLogo } from './ZevrnLogo';

export function Navbar() {
  const { route, navigate, cartCount, setCartOpen, setSearchOpen, user } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const rawPath = route.split('?')[0] || '/';
  const currentPath = (rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath).toLowerCase();

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Shop', href: '/shop' },
    { label: 'New Arrivals', href: '/new-arrivals' },
    { label: 'Collections', href: '/collections' },
    { label: 'About Us', href: '/about' },
    { label: 'Contact Us', href: '/contact' },
  ];

  const handleNav = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(href);
  };

  return (
    <div className="sticky top-0 z-40 w-full">
      {/* Slim Announcement Bar (<= 32px) */}
      <div className="bg-[#09090B] text-white h-8 flex items-center justify-center px-4 border-b border-zinc-800">
        <p className="text-[11px] font-medium tracking-[0.22em] uppercase whitespace-nowrap truncate">
          WELCOME TO THE WORLD OF ZEVRN.
        </p>
      </div>

      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 -ml-2 text-zinc-900 hover:bg-zinc-100 rounded-sm transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <a
              href="/"
              onClick={(e) => handleNav(e, '/')}
              aria-label="ZEVRN Home"
              className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-900"
            >
              <ZevrnLogo className="text-[#09090B]" />
            </a>
          </div>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-4 lg:gap-7">
            {navLinks.map((link) => {
              const isActive = currentPath === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNav(e, link.href)}
                  className={`text-xs font-medium tracking-[0.12em] uppercase whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                    isActive
                      ? 'text-[#09090B] border-[#09090B]'
                      : 'text-zinc-600 border-transparent hover:text-[#09090B] hover:border-zinc-300'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Search, Account & Bag */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium tracking-wider uppercase text-zinc-700 hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span className="hidden lg:inline">Search</span>
            </button>

            <a
              href="/account"
              onClick={(e) => handleNav(e, '/account')}
              aria-label={user ? `Account (${user.name})` : 'Account'}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium tracking-wider uppercase text-zinc-700 hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-4 h-4" />
              <span className="hidden lg:inline">{user ? user.name.split(' ')[0] : 'Account'}</span>
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping bag, ${cartCount} items`}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#09090B] text-white text-xs font-medium tracking-[0.12em] uppercase hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Bag</span>
              <span className="font-mono tabular-nums">({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="md:hidden border-t border-zinc-200 bg-white px-4 py-4 flex flex-col gap-1"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNav(e, link.href)}
                className="py-3 px-2 text-sm font-medium tracking-[0.1em] uppercase text-zinc-900 border-b border-zinc-100"
              >
                {link.label}
              </a>
            ))}
            <a
              href="/best-sellers"
              onClick={(e) => handleNav(e, '/best-sellers')}
              className="py-3 px-2 text-sm font-medium tracking-[0.1em] uppercase text-zinc-700 border-b border-zinc-100"
            >
              Best Sellers
            </a>
            <a
              href="/track-order"
              onClick={(e) => handleNav(e, '/track-order')}
              className="py-3 px-2 text-sm font-medium tracking-[0.1em] uppercase text-zinc-700"
            >
              Track Order
            </a>
          </nav>
        )}
      </header>
    </div>
  );
}
