import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { apiRequest, setCustomerToken } from '../lib/api';
import { calculateOrderTotals } from '../lib/commerce';
import {
  addWishlistItem,
  auth,
  removeWishlistItem,
  signInWithGooglePopup,
  signOutFirebaseUser,
  subscribeFirebaseAuth,
  subscribeUserWishlist,
  testConnection,
  type FirestoreWishlistItem,
} from '../lib/firebase';
import type { Banner, CartItem, Category, Coupon, GarmentSize, Product, User } from '../types/store';

interface PublicSettings {
  codEnabled: boolean;
  freeShippingThreshold: number;
  razorpayKeyId: string;
  razorpayMode: 'test' | 'live';
  shiprocketConnected: boolean;
}

interface ToastMessage {
  id: number;
  text: string;
  type: 'info' | 'success' | 'error';
}

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  user: User | null;
  setUser: (user: User | null) => void;
  firebaseUser: FirebaseUser | null;
  firebaseReady: boolean;
  signInWithGoogle: () => Promise<User | null>;
  wishlistItems: FirestoreWishlistItem[];
  toggleWishlist: (product: Product) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  categories: Category[];
  banners: Banner[];
  refreshCategories: () => Promise<void>;
  refreshBanners: () => Promise<void>;
  settings: PublicSettings;
  cart: CartItem[];
  appliedCoupon: Coupon | null;
  setAppliedCoupon: (coupon: Coupon | null) => void;
  cartTotals: { subtotal: number; discountAmount: number; shippingFee: number; totalAmount: number };
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  addToCart: (product: Product, size: GarmentSize, color: string, qty?: number) => void;
  removeFromCart: (index: number) => void;
  updateCartQty: (index: number, qty: number) => void;
  updateCartVariant: (index: number, size: GarmentSize, color: string, maxStock: number) => void;
  clearCart: () => void;
  notify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

const CART_STORAGE_KEY = 'zevrn_bag_v1';
const COUPON_STORAGE_KEY = 'zevrn_coupon_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search);
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [wishlistItems, setWishlistItems] = useState<FirestoreWishlistItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [settings, setSettings] = useState<PublicSettings>({
    codEnabled: true,
    freeShippingThreshold: 2499,
    razorpayKeyId: 'rzp_test_zevrn_sandbox',
    razorpayMode: 'test',
    shiprocketConnected: false,
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(() => {
    try {
      const raw = localStorage.getItem(COUPON_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Coupon) : null;
    } catch {
      return null;
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      if (appliedCoupon) localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(appliedCoupon));
      else localStorage.removeItem(COUPON_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [appliedCoupon]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: User | null }>('/api/auth/me');
      setUser(res.user);
    } catch {
      setUser(null);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    try {
      await signOutFirebaseUser();
    } catch {
      // ignore
    }
    setCustomerToken(null);
    setUser(null);
    setWishlistItems([]);
    notify('Signed out of your ZEVRN account.', 'info');
  }, [notify]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    try {
      const fbUser = await signInWithGooglePopup();
      setFirebaseUser(fbUser);
      const idToken = await fbUser.getIdToken();
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/firebase', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      });
      setCustomerToken(res.token);
      setUser(res.user);
      notify(`Signed in with Google as ${res.user.name}.`, 'success');
      return res.user;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.', 'error');
      return null;
    }
  }, [notify]);

  const toggleWishlist = useCallback(
    async (product: Product) => {
      let activeUser = firebaseUser;
      if (!activeUser || !activeUser.emailVerified) {
        const signedIn = await signInWithGoogle();
        activeUser = auth.currentUser;
        if (!signedIn || !activeUser || !activeUser.emailVerified) {
          return;
        }
      }
      const exists = wishlistItems.some((w) => w.productId === product.id);
      try {
        if (exists) {
          await removeWishlistItem(activeUser.uid, product.id);
          notify(`Removed ${product.name} from wishlist.`, 'info');
        } else {
          await addWishlistItem(activeUser.uid, product);
          notify(`Saved ${product.name} to wishlist.`, 'success');
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to update wishlist.', 'error');
      }
    },
    [firebaseUser, notify, signInWithGoogle, wishlistItems]
  );

  const refreshCategories = useCallback(async () => {
    try {
      const d = await apiRequest<{ categories: Category[] }>('/api/categories');
      setCategories(d.categories);
    } catch {
      // ignore
    }
  }, []);

  const refreshBanners = useCallback(async () => {
    try {
      const d = await apiRequest<{ banners: Banner[] }>('/api/banners');
      setBanners(d.banners);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsubAuth = subscribeFirebaseAuth((fbUser) => {
      setFirebaseUser(fbUser);
      setFirebaseReady(true);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!firebaseReady || !firebaseUser || !firebaseUser.emailVerified) {
      setWishlistItems([]);
      return;
    }
    const unsub = subscribeUserWishlist(firebaseUser.uid, setWishlistItems);
    return () => unsub();
  }, [firebaseReady, firebaseUser]);

  useEffect(() => {
    void refreshUser();
    void refreshCategories();
    void refreshBanners();
    void apiRequest<PublicSettings>('/api/settings/public')
      .then((s) => setSettings(s))
      .catch(() => {});
  }, [refreshUser, refreshCategories, refreshBanners]);

  const addToCart = useCallback(
    (product: Product, size: GarmentSize, color: string, qty = 1) => {
      const variant = product.variants.find(
        (v) => v.size === size && v.color.toLowerCase() === color.toLowerCase()
      );
      if (!variant || variant.stock <= 0) {
        notify(`${product.name} (${size}) is currently out of stock.`, 'error');
        return;
      }

      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.size === size && i.color === variant.color
        );
        if (idx !== -1) {
          const updated = [...prev];
          const nextQty = Math.min(variant.stock, updated[idx].quantity + qty);
          updated[idx] = { ...updated[idx], quantity: nextQty, maxStock: variant.stock };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            sku: product.sku,
            image: product.images[0] || '',
            size,
            color: variant.color,
            quantity: Math.min(qty, variant.stock),
            unitPrice: product.sellingPrice,
            originalPrice: product.originalPrice,
            maxStock: variant.stock,
          },
        ];
      });
      notify(`Added ${product.name} (${size}) to bag.`, 'success');
    },
    [notify]
  );

  const removeFromCart = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateCartQty = useCallback((index: number, qty: number) => {
    setCart((prev) =>
      prev
        .map((item, i) => {
          if (i !== index) return item;
          const clamped = Math.max(0, Math.min(item.maxStock, qty));
          return { ...item, quantity: clamped };
        })
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const updateCartVariant = useCallback((index: number, size: GarmentSize, color: string, maxStock: number) => {
    setCart((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, size, color, maxStock, quantity: Math.min(item.quantity, Math.max(1, maxStock)) } : item
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const cartTotals = useMemo(
    () =>
      calculateOrderTotals({
        items: cart.map((c) => ({ unitPrice: c.unitPrice, quantity: c.quantity })),
        coupon: appliedCoupon,
        paymentMethod: 'RAZORPAY',
        freeThreshold: settings.freeShippingThreshold,
      }),
    [cart, appliedCoupon, settings.freeShippingThreshold]
  );

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        user,
        setUser,
        firebaseUser,
        firebaseReady,
        signInWithGoogle,
        wishlistItems,
        toggleWishlist,
        refreshUser,
        logout,
        categories,
        banners,
        refreshCategories,
        refreshBanners,
        settings,
        cart,
        appliedCoupon,
        setAppliedCoupon,
        cartTotals,
        cartCount,
        cartOpen,
        setCartOpen,
        searchOpen,
        setSearchOpen,
        addToCart,
        removeFromCart,
        updateCartQty,
        updateCartVariant,
        clearCart,
        notify,
      }}
    >
      {children}
      {/* Accessible Live Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto px-4 py-3 text-xs font-medium tracking-wide border shadow-lg transition-all ${
              t.type === 'error'
                ? 'bg-[#18181B] text-red-200 border-red-800'
                : t.type === 'success'
                ? 'bg-[#09090B] text-white border-zinc-700'
                : 'bg-white text-[#09090B] border-zinc-200'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
