import React, { useCallback, useEffect, useState } from 'react';
import { Eye, FolderCog, Layers, Lock, LogOut, Pencil, Plus, Save, Search, Trash2, Upload } from 'lucide-react';
import { AdminCatalogEditor } from '../components/AdminCatalogEditor';
import { AdminColorEditor } from '../components/AdminColorEditor';
import { AdminImageUploader, ZEVRN_IMAGE_PRESETS, uploadAdminImageFile } from '../components/AdminImageUploader';
import { AdminOrderDetailModal } from '../components/AdminOrderDetailModal';
import { AdminOrderEditModal } from '../components/AdminOrderEditModal';
import { AdminProductEditModal } from '../components/AdminProductEditModal';
import { SafeProductImage } from '../components/ZevrnLogo';
import { useStore } from '../context/StoreContext';
import { apiRequest, setAdminToken } from '../lib/api';
import { ALL_ORDER_STATUSES, formatINR, matchesOrderSearch } from '../lib/commerce';
import { auth, syncCatalogToFirestore } from '../lib/firebase';
import {
  ALL_SIZES,
  type AdminStats,
  type Banner,
  type Coupon,
  type GarmentSize,
  type Order,
  type OrderStatus,
  type PaymentStatus,
  type Product,
  type ProductColor,
} from '../types/store';

interface BulkProductDraft {
  id: number;
  sku: string;
  name: string;
  categorySlug: string;
  originalPrice: number;
  sellingPrice: number;
  status: Product['status'];
  isNewArrival: boolean;
  isBestSeller: boolean;
  images: string[];
}

export function AdminDashboardPage() {
  const { notify, categories, refreshCategories, refreshBanners, firebaseUser, signInWithGoogle } = useStore();
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'coupons' | 'banners' | 'customers'>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: number; name: string; email: string; phone: string; order_count: number; total_spent: number }>>([]);
  const [returnsList, setReturnsList] = useState<Array<{ id: number; order_number: string; type: string; reason: string; status: string; refund_amount: number }>>([]);

  // New Product, Edit Product, Catalog & Bulk Edit State
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showEditCatalog, setShowEditCatalog] = useState(false);
  const [bulkEditMode, setBulkEditMode] = useState(false);
  const [bulkDrafts, setBulkDrafts] = useState<Record<number, BulkProductDraft>>({});
  const [savingBulk, setSavingBulk] = useState(false);
  const [uploadingRowId, setUploadingRowId] = useState<number | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<number | null>(null);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [newProd, setNewProd] = useState({
    sku: '',
    name: '',
    categorySlug: 'oversized-t-shirts',
    description: '',
    fabricInfo: '100% Combed Ring-Spun Cotton · 280 GSM',
    washingInstructions: 'Machine wash cold inside out.',
    fitNote: 'Oversized Boxy Drop-Shoulder',
    gsm: '280 GSM Heavyweight Jersey',
    modelInfo: '',
    countryOfOrigin: 'India',
    highlightsText: '',
    originalPrice: 2499,
    sellingPrice: 1899,
    images: [ZEVRN_IMAGE_PRESETS[0].url],
    colors: [{ name: 'Obsidian Black', hex: '#0F0F12' }] as ProductColor[],
    isNewArrival: true,
    isBestSeller: false,
    stockBySize: { XS: 5, S: 10, M: 15, L: 15, XL: 8, XXL: 4 } as Record<GarmentSize, number>,
  });

  // New Coupon Form
  const [newCoupon, setNewCoupon] = useState({ code: '', type: 'percent' as 'percent' | 'flat', value: 15, minOrder: 1999 });

  // Shipment Editor State
  const [shipOrder, setShipOrder] = useState<{ id: number; courier: string; tracking: string; etd: string } | null>(null);

  // Admin Passcode Rotation
  const [currentAdminPass, setCurrentAdminPass] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [changingAdminPass, setChangingAdminPass] = useState(false);
  const [syncingSupabase, setSyncingSupabase] = useState(false);
  const [syncingFirestore, setSyncingFirestore] = useState(false);

  const checkAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const s = await apiRequest<{ configured: boolean; authenticated: boolean }>('/api/admin/status', { isAdmin: true });
      setConfigured(s.configured);
      setAuthenticated(s.authenticated);
    } catch {
      setAuthenticated(false);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!authenticated) return;
    try {
      const [st, pr, or, cp, bn, cu, rt] = await Promise.all([
        apiRequest<{ stats: AdminStats }>('/api/admin/stats', { isAdmin: true }),
        apiRequest<{ products: Product[] }>('/api/admin/products', { isAdmin: true }),
        apiRequest<{ orders: Order[] }>('/api/admin/orders', { isAdmin: true }),
        apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons', { isAdmin: true }),
        apiRequest<{ banners: Banner[] }>('/api/admin/banners', { isAdmin: true }),
        apiRequest<{ customers: typeof customers }>('/api/admin/customers', { isAdmin: true }),
        apiRequest<{ returns: typeof returnsList }>('/api/admin/returns', { isAdmin: true }),
      ]);
      setStats(st.stats);
      setProducts(pr.products);
      setOrders(or.orders);
      setCoupons(cp.coupons);
      setBanners(bn.banners);
      setCustomers(cu.customers);
      setReturnsList(rt.returns);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    }
  }, [authenticated, notify]);

  useEffect(() => {
    void checkAdminStatus();
  }, [checkAdminStatus]);

  useEffect(() => {
    if (authenticated) void loadAllAdminData();
  }, [authenticated, loadAllAdminData]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      const endpoint = configured ? '/api/admin/login' : '/api/admin/claim';
      const res = await apiRequest<{ ok: boolean; token: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ password: passcodeInput }),
        isAdmin: true,
      });
      setAdminToken(res.token);
      setConfigured(true);
      setAuthenticated(true);
      setPasscodeInput('');
      notify(configured ? 'Admin session authenticated.' : 'Admin passcode claimed & locked.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Authentication failed.', 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogout = async () => {
    await apiRequest('/api/admin/logout', { method: 'POST', isAdmin: true }).catch(() => {});
    setAdminToken(null);
    setAuthenticated(false);
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingAdminPass(true);
    try {
      const res = await apiRequest<{ ok: boolean; token: string; message: string }>('/api/admin/change-password', {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify({ currentPassword: currentAdminPass, newPassword: newAdminPass }),
      });
      setAdminToken(res.token);
      setCurrentAdminPass('');
      setNewAdminPass('');
      notify(res.message || 'Admin passcode updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update passcode.', 'error');
    } finally {
      setChangingAdminPass(false);
    }
  };

  const handleSupabaseSync = async () => {
    setSyncingSupabase(true);
    try {
      const res = await apiRequest<{
        ok: boolean;
        synced: { products: number; orders: number; categories: number };
      }>('/api/admin/supabase/sync', { method: 'POST', isAdmin: true });
      notify(
        `Synced ${res.synced.products} products and ${res.synced.orders} orders to Supabase.`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Supabase sync failed.', 'error');
    } finally {
      setSyncingSupabase(false);
    }
  };

  const handleFirestoreSync = async () => {
    setSyncingFirestore(true);
    try {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        const signedIn = await signInWithGoogle();
        if (!signedIn || !auth.currentUser || !auth.currentUser.emailVerified) {
          return;
        }
      }
      const count = await syncCatalogToFirestore(products);
      notify(`Synced ${count} products to Firebase Firestore.`, 'success');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Firebase Firestore sync failed. Sign in with the admin Google account first.',
        'error'
      );
    } finally {
      setSyncingFirestore(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const highlights = newProd.highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await apiRequest('/api/admin/products', {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify({
          sku: newProd.sku,
          name: newProd.name,
          categorySlug: newProd.categorySlug,
          description: newProd.description,
          fabricInfo: newProd.fabricInfo,
          washingInstructions: newProd.washingInstructions,
          fitNote: newProd.fitNote,
          gsm: newProd.gsm,
          modelInfo: newProd.modelInfo,
          countryOfOrigin: newProd.countryOfOrigin,
          highlights,
          originalPrice: Number(newProd.originalPrice),
          sellingPrice: Number(newProd.sellingPrice),
          isNewArrival: newProd.isNewArrival,
          isBestSeller: newProd.isBestSeller,
          images: newProd.images.length > 0 ? newProd.images : [ZEVRN_IMAGE_PRESETS[0].url],
          colors: newProd.colors.length > 0 ? newProd.colors : [{ name: 'Obsidian Black', hex: '#0F0F12' }],
          stockBySize: newProd.stockBySize,
        }),
      });
      setShowAddProduct(false);
      setNewProd({
        ...newProd,
        sku: '',
        name: '',
        description: '',
        modelInfo: '',
        highlightsText: '',
        images: [ZEVRN_IMAGE_PRESETS[0].url],
        colors: [{ name: 'Obsidian Black', hex: '#0F0F12' }],
      });
      notify('Product added to catalog.', 'success');
      void loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create product.', 'error');
    }
  };

  const enterBulkEditMode = () => {
    if (bulkEditMode) {
      setBulkEditMode(false);
      return;
    }
    const drafts: Record<number, BulkProductDraft> = {};
    for (const p of products) {
      drafts[p.id] = {
        id: p.id,
        sku: p.sku,
        name: p.name,
        categorySlug: p.categorySlug,
        originalPrice: p.originalPrice,
        sellingPrice: p.sellingPrice,
        status: p.status,
        isNewArrival: p.isNewArrival,
        isBestSeller: p.isBestSeller,
        images: p.images,
      };
    }
    setBulkDrafts(drafts);
    setShowAddProduct(false);
    setBulkEditMode(true);
  };

  const handleSaveAllProducts = async () => {
    const updates = Object.values(bulkDrafts);
    if (updates.length === 0) return;
    setSavingBulk(true);
    try {
      const res = await apiRequest<{ ok: boolean; updatedCount: number; products: Product[] }>(
        '/api/admin/products/bulk',
        {
          method: 'PUT',
          isAdmin: true,
          body: JSON.stringify({ updates }),
        }
      );
      setProducts(res.products);
      setBulkEditMode(false);
      notify(`Updated all ${res.updatedCount} products in catalog.`, 'success');
      void loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bulk product save failed.', 'error');
    } finally {
      setSavingBulk(false);
    }
  };

  const handleBulkRowImageUpload = async (productId: number, file: File | undefined) => {
    if (!file) return;
    setUploadingRowId(productId);
    try {
      const url = await uploadAdminImageFile(file);
      setBulkDrafts((prev) => {
        const cur = prev[productId];
        if (!cur) return prev;
        return {
          ...prev,
          [productId]: {
            ...cur,
            images: [url, ...cur.images.filter((u) => u !== url)],
          },
        };
      });
      notify('Uploaded primary product image.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploadingRowId(null);
    }
  };

  const handleUpdateVariantStock = async (product: Product, variantId: number, stock: number) => {
    try {
      await apiRequest(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        isAdmin: true,
        body: JSON.stringify({ variantStocks: [{ id: variantId, stock }] }),
      });
      void loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Stock update failed.', 'error');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE', isAdmin: true });
      setConfirmDeleteProductId(null);
      notify('Product removed.', 'info');
      void loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete product.', 'error');
    }
  };

  const handleOrderStatus = async (orderId: number, orderStatus: OrderStatus) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        isAdmin: true,
        body: JSON.stringify({ orderStatus }),
      });
      notify(`Order updated to ${orderStatus}.`, 'success');
      void loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  const handleRefundOrder = async (orderId: number) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}/refund`, { method: 'POST', isAdmin: true });
      notify('Order marked as refunded.', 'success');
      void loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Refund failed.', 'error');
    }
  };

  const handleCancelAdminOrder = async (order: Order) => {
    try {
      await apiRequest(`/api/admin/orders/${order.id}/cancel`, {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify({ reason: 'Cancelled by administrator from ZEVRN Admin Console' }),
      });
      notify(`Order ${order.orderNumber} cancelled and variant stock restored.`, 'info');
      await loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to cancel order.', 'error');
    }
  };

  const handleAssignShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipOrder) return;
    try {
      await apiRequest(`/api/admin/orders/${shipOrder.id}/shipment`, {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify({
          courierName: shipOrder.courier,
          trackingNumber: shipOrder.tracking,
          estimatedDelivery: shipOrder.etd,
        }),
      });
      setShipOrder(null);
      notify('Shipment tracking updated and order marked SHIPPED.', 'success');
      void loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update shipment.', 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify(newCoupon),
      });
      setNewCoupon({ code: '', type: 'percent', value: 15, minOrder: 1999 });
      notify('Coupon created.', 'success');
      void loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create coupon.', 'error');
    }
  };

  const handleToggleBanner = async (banner: Banner) => {
    try {
      await apiRequest(`/api/admin/banners/${banner.id}`, {
        method: 'PUT',
        isAdmin: true,
        body: JSON.stringify(banner),
      });
      notify('Banner updated.', 'success');
      await Promise.all([loadAllAdminData(), refreshBanners()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  if (statusLoading) {
    return <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-zinc-500">Checking administrator access...</div>;
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <form onSubmit={handleClaimOrLogin} className="border border-zinc-200 bg-white p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-[#09090B]">
            <Lock className="w-5 h-5" />
            <h1 className="font-display text-3xl font-bold uppercase tracking-tight">
              {configured ? 'ZEVRN Admin Sign In' : 'Claim Admin Access'}
            </h1>
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            {configured
              ? 'Enter your administrator passcode to manage products, inventory, Razorpay refunds, shipments, and banners.'
              : 'First-run setup: choose a strong administrator passcode (minimum 8 characters) to initialize and lock the ZEVRN Admin Portal.'}
          </p>
          <div>
            <label htmlFor="adm-pass" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              {configured ? 'Admin Passcode' : 'Set Initial Admin Passcode'}
            </label>
            <input
              id="adm-pass"
              type="password"
              required
              minLength={configured ? 1 : 8}
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <button
            type="submit"
            disabled={authSubmitting}
            className="w-full py-3.5 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800"
          >
            {authSubmitting ? 'Verifying...' : configured ? 'Unlock Admin Dashboard' : 'Claim & Enter Dashboard'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="border-b border-zinc-200 pb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Operations Console</p>
          <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B]">
            ZEVRN Admin Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void handleAdminLogout()}
          className="inline-flex items-center gap-2 px-4 py-2 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
        >
          <LogOut className="w-3.5 h-3.5" /> Lock Console
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-4">
        {(['overview', 'products', 'orders', 'coupons', 'banners', 'customers'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
              tab === t ? 'bg-[#09090B] text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && stats && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="border border-zinc-200 bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500">Total Sales</p>
              <p className="text-2xl font-mono tabular-nums font-bold mt-1">{formatINR(stats.totalSales)}</p>
            </div>
            <div className="border border-zinc-200 bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500">Total Orders</p>
              <p className="text-2xl font-mono tabular-nums font-bold mt-1">{stats.totalOrders}</p>
            </div>
            <div className="border border-zinc-200 bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500">Pending Dispatch</p>
              <p className="text-2xl font-mono tabular-nums font-bold mt-1">{stats.pendingOrders}</p>
            </div>
            <div className="border border-zinc-200 bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500">Delivered</p>
              <p className="text-2xl font-mono tabular-nums font-bold mt-1">{stats.deliveredOrders}</p>
            </div>
            <div className="border border-zinc-200 bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500">Customers</p>
              <p className="text-2xl font-mono tabular-nums font-bold mt-1">{stats.totalCustomers}</p>
            </div>
            <div className="border border-zinc-200 bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500">Low / Sold-Out SKUs</p>
              <p className="text-2xl font-mono tabular-nums font-bold mt-1">
                {stats.lowStockVariants} / {stats.outOfStockVariants}
              </p>
            </div>
          </div>

          {/* Store Configuration Controls */}
          <div className="border border-zinc-200 bg-white p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">Payment Gateway</p>
              <p className="text-sm text-zinc-600 mt-1">
                Razorpay Mode: <strong className="uppercase">{stats.razorpayMode}</strong>
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">Logistics Integration</p>
              <p className="text-sm text-zinc-600 mt-1">
                {stats.shiprocketConnected ? 'Shiprocket Live API Connected' : 'PAN-India Zone Matrix + Manual AWB Fallback'}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">Cash on Delivery</p>
                <p className="text-sm text-zinc-600 mt-1">{stats.codEnabled ? 'Enabled (+₹49)' : 'Disabled'}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void apiRequest('/api/admin/settings', {
                    method: 'PATCH',
                    isAdmin: true,
                    body: JSON.stringify({ codEnabled: !stats.codEnabled }),
                  })
                    .then(() => {
                      notify(stats.codEnabled ? 'Cash on Delivery disabled.' : 'Cash on Delivery enabled.', 'info');
                      return loadAllAdminData();
                    })
                    .catch((err) => {
                      notify(err instanceof Error ? err.message : 'Failed to update COD setting.', 'error');
                    })
                }
                className="px-4 py-2 border border-[#09090B] text-xs font-medium uppercase"
              >
                {stats.codEnabled ? 'Disable COD' : 'Enable COD'}
              </button>
            </div>
          </div>

          {/* Recent Orders Snapshot */}
          <div className="border border-zinc-200 bg-white">
            <div className="p-5 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase text-[#09090B]">
                  Recent Orders
                </h2>
                <p className="text-xs text-zinc-500">Latest customer orders across ZEVRN.</p>
              </div>
              <button
                type="button"
                onClick={() => setTab('orders')}
                className="px-4 py-2 border border-zinc-300 text-xs font-semibold uppercase tracking-wider hover:border-[#09090B]"
              >
                Manage All Orders ({orders.length})
              </button>
            </div>
            {orders.length === 0 ? (
              <p className="p-6 text-sm text-zinc-500">No orders placed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-200 font-mono uppercase tracking-wider text-zinc-500 bg-zinc-50">
                    <tr>
                      <th className="py-3 px-4">Order #</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Destination</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {orders.slice(0, 6).map((o) => (
                      <tr key={o.id} className="hover:bg-zinc-50/60">
                        <td className="py-3 px-4 font-mono font-bold text-[#09090B]">{o.orderNumber}</td>
                        <td className="py-3 px-4 font-mono text-zinc-500">{o.createdAt.slice(0, 10)}</td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-[#09090B] block">{o.customerName}</span>
                          <span className="font-mono text-[11px] text-zinc-500">{o.customerPhone}</span>
                        </td>
                        <td className="py-3 px-4 text-zinc-600">
                          {o.shippingAddress.city}, {o.shippingAddress.pinCode}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          {o.items.reduce((sum, i) => sum + i.quantity, 0)}
                        </td>
                        <td className="py-3 px-4 font-mono">{o.paymentMethod} · {o.paymentStatus}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-[#09090B]">{o.orderStatus}</td>
                        <td className="py-3 px-4 font-mono tabular-nums font-bold text-right">
                          {formatINR(o.totalAmount)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setViewingOrder(o)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-zinc-300 text-[11px] font-medium uppercase tracking-wider hover:border-[#09090B]"
                          >
                            <Eye className="w-3 h-3" /> Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Sales Report by Category */}
          <div className="border border-zinc-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold uppercase text-[#09090B]">
              Sales Report by Category
            </h2>
            {!stats.salesByCategory || stats.salesByCategory.length === 0 ? (
              <p className="text-sm text-zinc-500">No non-cancelled order sales recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {stats.salesByCategory.map((row) => {
                  const pct = stats.totalSales > 0 ? Math.min(100, Math.round((row.revenue / stats.totalSales) * 100)) : 0;
                  return (
                    <div key={row.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#09090B]">{row.category}</span>
                        <span className="font-mono tabular-nums text-zinc-600">
                          {row.units} units · {formatINR(row.revenue)} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-zinc-100 overflow-hidden">
                        <div className="h-full bg-[#09090B]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Update Admin Passcode */}
          <form onSubmit={handleChangeAdminPassword} className="border border-zinc-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold uppercase text-[#09090B]">
              Administrator Security
            </h2>
            <p className="text-xs text-zinc-600">
              Update your admin dashboard passcode (minimum 8 characters).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label htmlFor="adm-cur-pass" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  Current Passcode
                </label>
                <input
                  id="adm-cur-pass"
                  type="password"
                  required
                  value={currentAdminPass}
                  onChange={(e) => setCurrentAdminPass(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div>
                <label htmlFor="adm-new-pass" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  New Passcode
                </label>
                <input
                  id="adm-new-pass"
                  type="password"
                  required
                  minLength={8}
                  value={newAdminPass}
                  onChange={(e) => setNewAdminPass(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <button
                type="submit"
                disabled={changingAdminPass}
                className="px-5 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50"
              >
                {changingAdminPass ? 'Updating...' : 'Update Passcode'}
              </button>
            </div>
          </form>

          {/* Firebase Firestore Sync */}
          <div className="border border-zinc-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase text-[#09090B]">
                Firebase Firestore Sync
              </h2>
              <p className="text-xs text-zinc-600 mt-1">
                {firebaseUser
                  ? `Connected via Google (${firebaseUser.email}). Push active catalog items to Firestore.`
                  : 'Firebase Firestore & Google Sign-In are active. Sign in with your admin Google account to sync the catalog.'}
              </p>
            </div>
            <button
              type="button"
              disabled={syncingFirestore}
              onClick={() => void handleFirestoreSync()}
              className="px-5 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
            >
              {syncingFirestore ? 'Syncing...' : 'Sync Catalog to Firestore'}
            </button>
          </div>

          {/* Supabase Cloud Sync */}
          <div className="border border-zinc-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase text-[#09090B]">
                Supabase Cloud Sync
              </h2>
              <p className="text-xs text-zinc-600 mt-1">
                {stats.supabaseConfigured
                  ? 'Supabase PostgreSQL is connected via server Secrets. Orders mirror automatically.'
                  : 'Set SUPABASE_URL and SUPABASE_SECRET_KEY in Settings -> Secrets and apply supabase/schema.sql to enable sync.'}
              </p>
            </div>
            <button
              type="button"
              disabled={syncingSupabase}
              onClick={() => void handleSupabaseSync()}
              className="px-5 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
            >
              {syncingSupabase ? 'Syncing...' : 'Sync Catalog & Orders'}
            </button>
          </div>
        </div>
      )}

      {/* PRODUCTS & CATALOG */}
      {tab === 'products' && (
        <div className="space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="font-display text-2xl font-bold uppercase">Catalog &amp; Size-Wise Inventory</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEditCatalog((v) => !v)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 border text-xs font-semibold uppercase tracking-wider transition-colors ${
                  showEditCatalog
                    ? 'bg-[#09090B] text-white border-[#09090B]'
                    : 'bg-white text-[#09090B] border-zinc-300 hover:border-[#09090B]'
                }`}
              >
                <FolderCog className="w-4 h-4" /> Edit Catalog
              </button>
              <button
                type="button"
                onClick={enterBulkEditMode}
                className={`inline-flex items-center gap-2 px-4 py-2.5 border text-xs font-semibold uppercase tracking-wider transition-colors ${
                  bulkEditMode
                    ? 'bg-[#09090B] text-white border-[#09090B]'
                    : 'bg-white text-[#09090B] border-zinc-300 hover:border-[#09090B]'
                }`}
              >
                <Layers className="w-4 h-4" /> {bulkEditMode ? 'Exit Bulk Edit' : 'Edit All Products'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBulkEditMode(false);
                  setShowAddProduct((v) => !v);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800"
              >
                <Plus className="w-4 h-4" /> Add Product
              </button>
            </div>
          </div>

          {showEditCatalog && (
            <AdminCatalogEditor
              onClose={() => setShowEditCatalog(false)}
              onUpdated={async () => {
                await Promise.all([refreshCategories(), loadAllAdminData()]);
              }}
              onNotify={notify}
            />
          )}

          {showAddProduct && (
            <form onSubmit={handleCreateProduct} className="border border-zinc-200 bg-white p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                required
                placeholder="SKU (e.g. ZVR-OST-009)"
                value={newProd.sku}
                onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                className="px-3 py-2 text-sm border border-zinc-300 font-mono"
              />
              <input
                required
                placeholder="Product Name"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="px-3 py-2 text-sm border border-zinc-300"
              />
              <select
                value={newProd.categorySlug}
                onChange={(e) => setNewProd({ ...newProd, categorySlug: e.target.value })}
                aria-label="New product category"
                className="px-3 py-2 text-sm border border-zinc-300 bg-white"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <input
                required
                type="number"
                placeholder="Original Price (₹)"
                value={newProd.originalPrice}
                onChange={(e) => setNewProd({ ...newProd, originalPrice: Number(e.target.value) })}
                className="px-3 py-2 text-sm border border-zinc-300 font-mono"
              />
              <input
                required
                type="number"
                placeholder="Selling Price (₹)"
                value={newProd.sellingPrice}
                onChange={(e) => setNewProd({ ...newProd, sellingPrice: Number(e.target.value) })}
                className="px-3 py-2 text-sm border border-zinc-300 font-mono"
              />
              <div className="flex items-center gap-5 px-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium uppercase">
                  <input
                    type="checkbox"
                    checked={newProd.isNewArrival}
                    onChange={(e) => setNewProd({ ...newProd, isNewArrival: e.target.checked })}
                    className="accent-[#09090B]"
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium uppercase">
                  <input
                    type="checkbox"
                    checked={newProd.isBestSeller}
                    onChange={(e) => setNewProd({ ...newProd, isBestSeller: e.target.checked })}
                    className="accent-[#09090B]"
                  />
                  Best Seller
                </label>
              </div>
              <textarea
                placeholder="Product Description"
                value={newProd.description}
                onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                className="sm:col-span-3 px-3 py-2 text-sm border border-zinc-300"
              />
              <input
                placeholder="Fit & Silhouette (e.g. Oversized Boxy Drop-Shoulder)"
                value={newProd.fitNote}
                onChange={(e) => setNewProd({ ...newProd, fitNote: e.target.value })}
                className="px-3 py-2 text-sm border border-zinc-300"
              />
              <input
                placeholder="Fabric Weight / GSM (e.g. 280 GSM Heavyweight Jersey)"
                value={newProd.gsm}
                onChange={(e) => setNewProd({ ...newProd, gsm: e.target.value })}
                className="px-3 py-2 text-sm border border-zinc-300"
              />
              <input
                placeholder="Country of Origin (e.g. India)"
                value={newProd.countryOfOrigin}
                onChange={(e) => setNewProd({ ...newProd, countryOfOrigin: e.target.value })}
                className="px-3 py-2 text-sm border border-zinc-300"
              />
              <input
                placeholder="Fabric Information"
                value={newProd.fabricInfo}
                onChange={(e) => setNewProd({ ...newProd, fabricInfo: e.target.value })}
                className="px-3 py-2 text-sm border border-zinc-300"
              />
              <input
                placeholder="Washing Instructions"
                value={newProd.washingInstructions}
                onChange={(e) => setNewProd({ ...newProd, washingInstructions: e.target.value })}
                className="px-3 py-2 text-sm border border-zinc-300"
              />
              <input
                placeholder='Model & Sizing (e.g. Model is 6&apos;1" wearing L)'
                value={newProd.modelInfo}
                onChange={(e) => setNewProd({ ...newProd, modelInfo: e.target.value })}
                className="px-3 py-2 text-sm border border-zinc-300"
              />
              <textarea
                rows={2}
                placeholder="Key Highlights (one per line)"
                value={newProd.highlightsText}
                onChange={(e) => setNewProd({ ...newProd, highlightsText: e.target.value })}
                className="sm:col-span-3 px-3 py-2 text-sm border border-zinc-300"
              />
              <div className="sm:col-span-3 border-t border-zinc-100 pt-4">
                <AdminColorEditor
                  colors={newProd.colors}
                  onChange={(colors) => setNewProd({ ...newProd, colors })}
                  onNotify={notify}
                />
              </div>
              <div className="sm:col-span-3 border-t border-zinc-100 pt-4">
                <AdminImageUploader
                  images={newProd.images}
                  onChange={(images) => setNewProd({ ...newProd, images })}
                  onNotify={notify}
                  label="Product Photos (Upload or Select Preset)"
                />
              </div>
              <div className="sm:col-span-3 grid grid-cols-6 gap-2">
                {ALL_SIZES.map((s) => (
                  <label key={s} className="text-xs font-mono">
                    {s} Stock
                    <input
                      type="number"
                      min={0}
                      value={newProd.stockBySize[s]}
                      onChange={(e) =>
                        setNewProd({
                          ...newProd,
                          stockBySize: { ...newProd.stockBySize, [s]: Number(e.target.value) },
                        })
                      }
                      className="w-full px-2 py-1 border border-zinc-300 mt-1"
                    />
                  </label>
                ))}
              </div>
              <div className="sm:col-span-3 flex gap-3">
                <button type="submit" className="px-6 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider">
                  Publish Product
                </button>
              </div>
            </form>
          )}

          {bulkEditMode ? (
            <div className="border border-[#09090B] bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-500">
                    Bulk Catalog Editor · {products.length} Products
                  </p>
                  <h3 className="font-display text-2xl font-bold uppercase text-[#09090B]">
                    Edit All Products
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkEditMode(false)}
                    className="px-4 py-2 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={savingBulk}
                    onClick={() => void handleSaveAllProducts()}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingBulk ? 'Saving All...' : 'Save All Changes'}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {products.map((p) => {
                  const draft = bulkDrafts[p.id];
                  if (!draft) return null;
                  return (
                    <div
                      key={p.id}
                      className="border border-zinc-200 p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center bg-zinc-50/40"
                    >
                      <div className="lg:col-span-2 flex items-center gap-3">
                        <div className="w-12 h-16 bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0">
                          <SafeProductImage src={draft.images[0] || ''} alt={draft.name} className="w-full h-full object-cover" />
                        </div>
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-zinc-300 bg-white text-[11px] font-medium uppercase tracking-wider cursor-pointer hover:border-[#09090B]">
                          <Upload className="w-3 h-3" />
                          {uploadingRowId === p.id ? '...' : 'Image'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            aria-label={`Upload image for ${p.name}`}
                            onChange={(e) => {
                              void handleBulkRowImageUpload(p.id, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      <div className="lg:col-span-3">
                        <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">Name</label>
                        <input
                          value={draft.name}
                          onChange={(e) =>
                            setBulkDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, name: e.target.value },
                            }))
                          }
                          aria-label={`Bulk edit name for ${p.sku}`}
                          className="w-full px-2.5 py-1.5 text-sm border border-zinc-300 bg-white"
                        />
                      </div>

                      <div className="lg:col-span-2">
                        <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">Category</label>
                        <select
                          value={draft.categorySlug}
                          onChange={(e) =>
                            setBulkDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, categorySlug: e.target.value },
                            }))
                          }
                          aria-label={`Bulk edit category for ${p.sku}`}
                          className="w-full px-2.5 py-1.5 text-xs border border-zinc-300 bg-white"
                        >
                          {categories.map((c) => (
                            <option key={c.slug} value={c.slug}>{c.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="lg:col-span-1">
                        <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">MRP (₹)</label>
                        <input
                          type="number"
                          min={1}
                          value={draft.originalPrice}
                          onChange={(e) =>
                            setBulkDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, originalPrice: Number(e.target.value) },
                            }))
                          }
                          aria-label={`Bulk edit MRP for ${p.sku}`}
                          className="w-full px-2 py-1.5 text-xs font-mono border border-zinc-300 bg-white"
                        />
                      </div>

                      <div className="lg:col-span-1">
                        <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">Price (₹)</label>
                        <input
                          type="number"
                          min={1}
                          value={draft.sellingPrice}
                          onChange={(e) =>
                            setBulkDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, sellingPrice: Number(e.target.value) },
                            }))
                          }
                          aria-label={`Bulk edit selling price for ${p.sku}`}
                          className="w-full px-2 py-1.5 text-xs font-mono border border-zinc-300 bg-white"
                        />
                      </div>

                      <div className="lg:col-span-1">
                        <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">Status</label>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setBulkDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, status: e.target.value as Product['status'] },
                            }))
                          }
                          aria-label={`Bulk edit status for ${p.sku}`}
                          className="w-full px-2 py-1.5 text-xs border border-zinc-300 bg-white"
                        >
                          <option value="active">Active</option>
                          <option value="draft">Draft</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>

                      <div className="lg:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-3 lg:pt-0">
                        <div className="flex items-center gap-3 text-[11px] font-medium uppercase">
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.isNewArrival}
                              onChange={(e) =>
                                setBulkDrafts((prev) => ({
                                  ...prev,
                                  [p.id]: { ...draft, isNewArrival: e.target.checked },
                                }))
                              }
                              className="accent-[#09090B]"
                            />
                            New
                          </label>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.isBestSeller}
                              onChange={(e) =>
                                setBulkDrafts((prev) => ({
                                  ...prev,
                                  [p.id]: { ...draft, isBestSeller: e.target.checked },
                                }))
                              }
                              className="accent-[#09090B]"
                            />
                            Best
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingProduct(p)}
                          className="px-2.5 py-1 border border-zinc-300 bg-white text-[11px] font-medium uppercase hover:border-[#09090B]"
                        >
                          Full Edit
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {products.map((p) => (
                <div key={p.id} className="border border-zinc-200 bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-16 bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0">
                        <SafeProductImage src={p.images[0] || ''} alt={p.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="text-xs font-mono text-zinc-500">
                          {p.sku} · {p.categoryName} · {p.status.toUpperCase()}
                        </p>
                        <h3 className="text-base font-bold text-[#09090B]">{p.name}</h3>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          {p.colors.map((c) => (
                            <span
                              key={c.name}
                              className="inline-flex items-center gap-1 text-[11px] text-zinc-600"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-zinc-300"
                                style={{ backgroundColor: c.hex }}
                              />
                              {c.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-semibold">{formatINR(p.sellingPrice)}</span>
                      <button
                        type="button"
                        onClick={() => setEditingProduct(p)}
                        aria-label={`Edit ${p.name}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>
                      {confirmDeleteProductId === p.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleDeleteProduct(p.id)}
                            className="px-2.5 py-1 bg-red-700 text-white text-[11px] font-semibold uppercase tracking-wider"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProductId(null)}
                            className="px-2 py-1 border border-zinc-300 text-[11px] uppercase"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProductId(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="text-zinc-400 hover:text-red-700 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    {p.variants.slice(0, 6).map((v) => (
                      <div key={`${v.id}-${v.stock}`} className="border border-zinc-200 p-2 text-xs flex items-center justify-between gap-1">
                        <span className="font-mono font-semibold truncate" title={`${v.color} · ${v.size}`}>
                          {p.colors.length > 1 ? `${v.color.slice(0, 3).toUpperCase()}·${v.size}` : v.size}
                        </span>
                        <input
                          type="number"
                          min={0}
                          defaultValue={v.stock}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val) && val >= 0 && val !== v.stock) {
                              void handleUpdateVariantStock(p, v.id, Math.floor(val));
                            }
                          }}
                          aria-label={`Stock for ${p.name} ${v.color} size ${v.size}`}
                          className="w-14 px-1.5 py-0.5 border border-zinc-300 font-mono text-right"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {editingProduct && (
            <AdminProductEditModal
              product={editingProduct}
              categories={categories}
              onClose={() => setEditingProduct(null)}
              onSaved={async () => {
                await loadAllAdminData();
              }}
              onNotify={notify}
            />
          )}
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (() => {
        const filteredOrders = orders.filter((o) => {
          if (orderStatusFilter !== 'ALL' && o.orderStatus !== orderStatusFilter) return false;
          if (orderPaymentFilter !== 'ALL' && o.paymentStatus !== orderPaymentFilter) return false;
          return matchesOrderSearch(o, orderSearch);
        });
        const filteredTotal = filteredOrders.reduce((s, o) => s + o.totalAmount, 0);

        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase">Orders, Shipments &amp; Refunds</h2>
                <p className="text-xs font-mono text-zinc-500 mt-0.5 tabular-nums">
                  Showing {filteredOrders.length} of {orders.length} order{orders.length === 1 ? '' : 's'} · Filtered Value {formatINR(filteredTotal)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order #, customer, SKU, AWB..."
                    aria-label="Search orders"
                    className="pl-8 pr-3 py-2 text-xs border border-zinc-300 bg-white w-64 focus:outline-none focus:border-[#09090B]"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value as 'ALL' | OrderStatus)}
                  aria-label="Filter orders by status"
                  className="px-3 py-2 text-xs font-mono border border-zinc-300 bg-white"
                >
                  <option value="ALL">ALL ORDER STATUSES</option>
                  {ALL_ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <select
                  value={orderPaymentFilter}
                  onChange={(e) => setOrderPaymentFilter(e.target.value as 'ALL' | PaymentStatus)}
                  aria-label="Filter orders by payment status"
                  className="px-3 py-2 text-xs font-mono border border-zinc-300 bg-white"
                >
                  <option value="ALL">ALL PAYMENTS</option>
                  {(['PAID', 'PENDING', 'FAILED', 'REFUNDED'] as PaymentStatus[]).map((ps) => (
                    <option key={ps} value={ps}>{ps}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="border border-zinc-200 bg-white p-10 text-center space-y-3">
                <p className="font-display text-xl font-bold uppercase text-[#09090B]">
                  {orders.length === 0 ? 'No Orders Placed Yet' : 'No Matching Orders Found'}
                </p>
                <p className="text-xs text-zinc-500">
                  {orders.length === 0
                    ? 'Customer orders placed through checkout will appear here automatically.'
                    : 'Clear or adjust your search query and status filters to view all orders.'}
                </p>
                {(orderSearch || orderStatusFilter !== 'ALL' || orderPaymentFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setOrderSearch('');
                      setOrderStatusFilter('ALL');
                      setOrderPaymentFilter('ALL');
                    }}
                    className="px-4 py-2 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
                  >
                    Reset Order Filters
                  </button>
                )}
              </div>
            ) : (
              filteredOrders.map((o) => {
                const totalUnits = o.items.reduce((sum, i) => sum + i.quantity, 0);
                return (
                  <div key={o.id} className="border border-zinc-200 bg-white p-5 space-y-4">
                    {/* Top Header */}
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setViewingOrder(o)}
                            className="font-mono font-bold text-base text-[#09090B] hover:underline underline-offset-4"
                          >
                            {o.orderNumber}
                          </button>
                          <span className="text-[11px] font-mono text-zinc-500">
                            · {o.createdAt.slice(0, 16).replace('T', ' ')}
                          </span>
                          <span className="text-[11px] font-mono text-zinc-500">
                            · {totalUnits} item{totalUnits === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-[#09090B] tabular-nums">
                          {formatINR(o.totalAmount)}
                        </span>
                        <span
                          className={`text-[11px] font-mono font-semibold px-2.5 py-1 border ${
                            o.paymentStatus === 'PAID'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : o.paymentStatus === 'REFUNDED'
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
                              : 'border-zinc-200 bg-zinc-100 text-zinc-700'
                          }`}
                        >
                          {o.paymentMethod} · {o.paymentStatus}
                        </span>
                        <select
                          value={o.orderStatus}
                          onChange={(e) => void handleOrderStatus(o.id, e.target.value as OrderStatus)}
                          aria-label={`Order status for ${o.orderNumber}`}
                          className="px-2.5 py-1.5 border border-zinc-300 text-xs font-mono bg-white"
                        >
                          {ALL_ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* 3-Column Customer, Shipping & Fulfillment Breakdown */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="border border-zinc-100 bg-zinc-50/70 p-3 space-y-0.5">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Customer</p>
                        <p className="font-semibold text-[#09090B]">{o.customerName}</p>
                        <p className="font-mono text-zinc-700">{o.customerPhone || '—'}</p>
                        <p className="text-zinc-600 break-all">{o.customerEmail || '—'}</p>
                      </div>
                      <div className="border border-zinc-100 bg-zinc-50/70 p-3 space-y-0.5">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Shipping Address</p>
                        <p className="font-semibold text-[#09090B]">
                          {o.shippingAddress.fullName || o.customerName} ({o.shippingAddress.phone || o.customerPhone})
                        </p>
                        <p className="text-zinc-700">{o.shippingAddress.street}</p>
                        <p className="text-zinc-700">
                          {o.shippingAddress.city}, {o.shippingAddress.state} —{' '}
                          <span className="font-mono font-semibold">{o.shippingAddress.pinCode}</span>
                        </p>
                      </div>
                      <div className="border border-zinc-100 bg-zinc-50/70 p-3 space-y-0.5">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Fulfillment &amp; Payment Ref</p>
                        <p className="font-semibold text-[#09090B]">
                          {o.shipment?.courierName || 'Courier Pending'}
                        </p>
                        <p className="font-mono text-zinc-700">
                          {o.shipment?.trackingNumber
                            ? `AWB: ${o.shipment.trackingNumber}`
                            : 'Tracking not assigned'}
                        </p>
                        <p className="text-zinc-600">
                          {o.shipment?.estimatedDelivery ? `ETA: ${o.shipment.estimatedDelivery}` : 'Delivery window pending'}
                          {o.payment?.gatewayPaymentId ? ` · Ref: ${o.payment.gatewayPaymentId}` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Line Items Table */}
                    {o.items.length > 0 && (
                      <div className="border border-zinc-200 overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-zinc-50 border-b border-zinc-200 font-mono uppercase text-[10px] tracking-wider text-zinc-500">
                            <tr>
                              <th className="py-2 px-3">Product</th>
                              <th className="py-2 px-3">SKU</th>
                              <th className="py-2 px-3">Variant</th>
                              <th className="py-2 px-3 text-right">Unit Price</th>
                              <th className="py-2 px-3 text-right">Qty</th>
                              <th className="py-2 px-3 text-right">Line Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100">
                            {o.items.map((item) => (
                              <tr key={item.id}>
                                <td className="py-2 px-3">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-10 bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0">
                                      {item.image && (
                                        <SafeProductImage
                                          src={item.image}
                                          alt={item.productName}
                                          className="w-full h-full object-cover"
                                        />
                                      )}
                                    </div>
                                    <span className="font-semibold text-[#09090B]">{item.productName}</span>
                                  </div>
                                </td>
                                <td className="py-2 px-3 font-mono text-zinc-500">{item.sku}</td>
                                <td className="py-2 px-3 text-zinc-700">
                                  Size <span className="font-mono font-semibold">{item.size}</span> · {item.color}
                                </td>
                                <td className="py-2 px-3 font-mono tabular-nums text-right">
                                  {formatINR(item.unitPrice)}
                                </td>
                                <td className="py-2 px-3 font-mono tabular-nums text-right font-semibold">
                                  {item.quantity}
                                </td>
                                <td className="py-2 px-3 font-mono tabular-nums text-right font-bold text-[#09090B]">
                                  {formatINR(item.lineTotal)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Price Summary Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-700 bg-zinc-50 px-3 py-2 border border-zinc-200">
                      <span>
                        Subtotal {formatINR(o.subtotal)}
                        {o.discountAmount > 0
                          ? ` · Discount −${formatINR(o.discountAmount)}${o.couponCode ? ` (${o.couponCode})` : ''}`
                          : ''}
                        {` · Shipping ${o.shippingFee === 0 ? 'Complimentary' : formatINR(o.shippingFee)}`}
                      </span>
                      <span className="font-bold text-[#09090B]">
                        Grand Total: {formatINR(o.totalAmount)}
                      </span>
                    </div>

                    {o.returnRequests && o.returnRequests.length > 0 && (
                      <div className="text-xs bg-zinc-100 border border-zinc-300 px-3 py-2 space-y-0.5">
                        <span className="font-mono uppercase text-[10px] font-bold text-[#09090B]">
                          {o.returnRequests[0].type} Request ({o.returnRequests[0].status}):
                        </span>{' '}
                        <span className="text-zinc-700">{o.returnRequests[0].reason}</span>
                      </div>
                    )}

                    {o.adminNotes && (
                      <p className="text-xs bg-amber-50 border border-amber-200 px-3 py-1.5 text-amber-900">
                        <span className="font-mono uppercase text-[10px] font-semibold mr-2">Admin Note:</span>
                        {o.adminNotes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-zinc-100 text-xs">
                      <button
                        type="button"
                        onClick={() => setViewingOrder(o)}
                        aria-label={`View full details for ${o.orderNumber}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#09090B] text-white hover:bg-zinc-800 uppercase tracking-wider font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Details &amp; Invoice
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingOrder(o)}
                        aria-label={`Edit order ${o.orderNumber}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-300 hover:border-[#09090B] uppercase tracking-wider font-medium"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit Order
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setShipOrder({
                            id: o.id,
                            courier: o.shipment?.courierName || 'BlueDart Air Express',
                            tracking: o.shipment?.trackingNumber || '',
                            etd: o.shipment?.estimatedDelivery || '2–4 business days',
                          })
                        }
                        className="px-3 py-1.5 border border-zinc-300 hover:border-[#09090B] uppercase tracking-wider font-medium"
                      >
                        Update Courier / AWB
                      </button>
                      {o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'RETURNED' && o.orderStatus !== 'DELIVERED' && (
                        <button
                          type="button"
                          onClick={() => void handleCancelAdminOrder(o)}
                          className="px-3 py-1.5 border border-zinc-300 text-zinc-700 hover:border-red-500 hover:text-red-700 uppercase tracking-wider font-medium"
                        >
                          Cancel Order
                        </button>
                      )}
                      {o.paymentStatus === 'PAID' && (
                        <button
                          type="button"
                          onClick={() => void handleRefundOrder(o.id)}
                          className="px-3 py-1.5 border border-red-300 text-red-700 hover:bg-red-50 uppercase tracking-wider font-medium"
                        >
                          Process Refund
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        );
      })()}

      {/* COUPONS */}
      {tab === 'coupons' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateCoupon} className="border border-zinc-200 bg-white p-6 flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-xs uppercase text-zinc-600 mb-1">Code</label>
              <input
                required
                placeholder="STREET15"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                className="px-3 py-2 text-sm font-mono border border-zinc-300"
              />
            </div>
            <div>
              <label className="block text-xs uppercase text-zinc-600 mb-1">Type</label>
              <select
                value={newCoupon.type}
                onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as 'percent' | 'flat' })}
                className="px-3 py-2 text-sm border border-zinc-300 bg-white"
              >
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase text-zinc-600 mb-1">Value</label>
              <input
                required
                type="number"
                value={newCoupon.value}
                onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                className="w-24 px-3 py-2 text-sm font-mono border border-zinc-300"
              />
            </div>
            <div>
              <label className="block text-xs uppercase text-zinc-600 mb-1">Min Order (₹)</label>
              <input
                required
                type="number"
                value={newCoupon.minOrder}
                onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: Number(e.target.value) })}
                className="w-28 px-3 py-2 text-sm font-mono border border-zinc-300"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider">
              Create Coupon
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {coupons.map((c) => (
              <div key={c.id} className="border border-zinc-200 bg-white p-5 flex items-center justify-between">
                <div>
                  <p className="font-mono font-bold text-base">{c.code}</p>
                  <p className="text-xs text-zinc-600">
                    {c.type === 'percent' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`} · Min {formatINR(c.minOrder)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void apiRequest(`/api/admin/coupons/${c.id}`, {
                      method: 'PATCH',
                      isAdmin: true,
                      body: JSON.stringify({ active: !c.active }),
                    })
                      .then(() => {
                        notify(`Coupon ${c.code} ${c.active ? 'paused' : 'activated'}.`, 'info');
                        return loadAllAdminData();
                      })
                      .catch((err) => {
                        notify(err instanceof Error ? err.message : 'Unable to update coupon.', 'error');
                      })
                  }
                  className="px-3 py-1 border border-zinc-300 text-xs uppercase"
                >
                  {c.active ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BANNERS */}
      {tab === 'banners' && (
        <div className="space-y-4">
          {banners.map((b) => (
            <div key={b.id} className="border border-zinc-200 bg-white p-6 space-y-4">
              <p className="text-xs font-mono uppercase text-zinc-500">Slot: {b.slot}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={b.headline}
                  onChange={(e) =>
                    setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, headline: e.target.value } : x)))
                  }
                  className="px-3 py-2 text-sm border border-zinc-300 font-semibold"
                />
                <input
                  value={b.subheading}
                  onChange={(e) =>
                    setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, subheading: e.target.value } : x)))
                  }
                  className="px-3 py-2 text-sm border border-zinc-300"
                />
              </div>
              <AdminImageUploader
                images={b.imageUrl ? [b.imageUrl] : []}
                single
                label={`Banner Image (${b.slot})`}
                onChange={(imgs) =>
                  setBanners((prev) =>
                    prev.map((x) => (x.id === b.id ? { ...x, imageUrl: imgs[0] || x.imageUrl } : x))
                  )
                }
                onNotify={notify}
              />
              <button
                type="button"
                onClick={() => void handleToggleBanner(b)}
                className="px-5 py-2 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider"
              >
                Save Banner
              </button>
            </div>
          ))}
        </div>
      )}

      {/* CUSTOMERS & RETURNS */}
      {tab === 'customers' && (
        <div className="space-y-8">
          <div className="border border-zinc-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 text-xs uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Orders</th>
                  <th className="p-4">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="p-4 font-medium">{c.name}</td>
                    <td className="p-4 text-zinc-600">{c.email}</td>
                    <td className="p-4 font-mono text-xs">{c.phone || '—'}</td>
                    <td className="p-4 font-mono tabular-nums">{c.order_count}</td>
                    <td className="p-4 font-mono tabular-nums font-semibold">{formatINR(c.total_spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {returnsList.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-2xl font-bold uppercase">Cancellations &amp; Return Requests</h3>
              {returnsList.map((r) => (
                <div key={r.id} className="border border-zinc-200 bg-white p-4 flex justify-between items-center text-sm">
                  <div>
                    <p className="font-mono font-bold">{r.order_number} · {r.type}</p>
                    <p className="text-xs text-zinc-600">{r.reason}</p>
                  </div>
                  <span className="text-xs font-mono uppercase px-2.5 py-1 bg-zinc-100">{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {viewingOrder && (
        <AdminOrderDetailModal
          order={viewingOrder}
          onClose={() => setViewingOrder(null)}
          onEdit={(order) => setEditingOrder(order)}
          onUpdateShipment={(order) =>
            setShipOrder({
              id: order.id,
              courier: order.shipment?.courierName || 'BlueDart Air Express',
              tracking: order.shipment?.trackingNumber || '',
              etd: order.shipment?.estimatedDelivery || '2–4 business days',
            })
          }
          onCancelOrder={handleCancelAdminOrder}
          onRefundOrder={handleRefundOrder}
        />
      )}

      {editingOrder && (
        <AdminOrderEditModal
          order={editingOrder}
          onClose={() => setEditingOrder(null)}
          onSaved={async () => {
            await loadAllAdminData();
          }}
          onNotify={notify}
        />
      )}

      {shipOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleAssignShipment} className="bg-white w-full max-w-md border border-zinc-200 p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold uppercase">Assign Shipment &amp; AWB</h3>
            <input
              required
              placeholder="Courier Partner (e.g. BlueDart / Delhivery)"
              value={shipOrder.courier}
              onChange={(e) => setShipOrder({ ...shipOrder, courier: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-zinc-300"
            />
            <input
              required
              placeholder="AWB / Tracking Number"
              value={shipOrder.tracking}
              onChange={(e) => setShipOrder({ ...shipOrder, tracking: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-zinc-300"
            />
            <input
              placeholder="Estimated Delivery"
              value={shipOrder.etd}
              onChange={(e) => setShipOrder({ ...shipOrder, etd: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-zinc-300"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShipOrder(null)} className="px-4 py-2 border border-zinc-300 text-xs uppercase">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 bg-[#09090B] text-white text-xs font-semibold uppercase">
                Save &amp; Mark Shipped
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
