import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { calculateDiscountPct, formatINR } from '../lib/commerce';
import { ALL_SIZES, type Category, type GarmentSize, type Product, type ProductColor } from '../types/store';
import { AdminColorEditor } from './AdminColorEditor';
import { AdminImageUploader } from './AdminImageUploader';

interface AdminProductEditModalProps {
  product: Product;
  categories: Category[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function AdminProductEditModal({
  product,
  categories,
  onClose,
  onSaved,
  onNotify,
}: AdminProductEditModalProps) {
  const [sku, setSku] = useState(product.sku);
  const [name, setName] = useState(product.name);
  const [slug, setSlug] = useState(product.slug);
  const [categorySlug, setCategorySlug] = useState(product.categorySlug);
  const [status, setStatus] = useState<Product['status']>(product.status);
  const [originalPrice, setOriginalPrice] = useState(product.originalPrice);
  const [sellingPrice, setSellingPrice] = useState(product.sellingPrice);
  const [description, setDescription] = useState(product.description);
  const [fabricInfo, setFabricInfo] = useState(product.fabricInfo);
  const [washingInstructions, setWashingInstructions] = useState(product.washingInstructions);
  const [fitNote, setFitNote] = useState(product.fitNote || '');
  const [gsm, setGsm] = useState(product.gsm || '');
  const [modelInfo, setModelInfo] = useState(product.modelInfo || '');
  const [countryOfOrigin, setCountryOfOrigin] = useState(product.countryOfOrigin || 'India');
  const [highlights, setHighlights] = useState<string[]>(product.highlights || []);
  const [newHighlight, setNewHighlight] = useState('');
  const [isNewArrival, setIsNewArrival] = useState(product.isNewArrival);
  const [isBestSeller, setIsBestSeller] = useState(product.isBestSeller);
  const [images, setImages] = useState<string[]>(product.images);
  const [colors, setColors] = useState<ProductColor[]>(
    product.colors.length > 0 ? product.colors : [{ name: 'Obsidian Black', hex: '#0F0F12' }]
  );
  const [stockMatrix, setStockMatrix] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const v of product.variants) {
      map[`${v.color.toLowerCase()}::${v.size}`] = v.stock;
    }
    return map;
  });
  const [bulkStockInput, setBulkStockInput] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  const previewDiscountPct = calculateDiscountPct(Number(originalPrice), Number(sellingPrice));
  const savingsAmount = Math.max(0, Number(originalPrice) - Number(sellingPrice));

  const getStockFor = (colorName: string, size: GarmentSize): number => {
    const key = `${colorName.toLowerCase()}::${size}`;
    return stockMatrix[key] ?? 10;
  };

  const setStockFor = (colorName: string, size: GarmentSize, val: number) => {
    const key = `${colorName.toLowerCase()}::${size}`;
    setStockMatrix((prev) => ({ ...prev, [key]: Math.max(0, Math.floor(val)) }));
  };

  const applyStockToAllSizesForColor = (colorName: string) => {
    const targetVal = Math.max(0, Math.floor(Number(bulkStockInput[colorName] ?? 10)));
    setStockMatrix((prev) => {
      const next = { ...prev };
      for (const s of ALL_SIZES) {
        next[`${colorName.toLowerCase()}::${s}`] = targetVal;
      }
      return next;
    });
    onNotify(`Set stock to ${targetVal} across all sizes for ${colorName}.`, 'info');
  };

  const totalDraftStock = colors.reduce(
    (sum, c) => sum + ALL_SIZES.reduce((cSum, s) => cSum + getStockFor(c.name, s), 0),
    0
  );

  const handleAddHighlight = () => {
    const trimmed = newHighlight.trim();
    if (!trimmed) return;
    setHighlights((prev) => [...prev, trimmed]);
    setNewHighlight('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      onNotify('Please keep or upload at least one product image.', 'error');
      return;
    }
    if (colors.length === 0) {
      onNotify('Please keep or add at least one product colour.', 'error');
      return;
    }
    setSaving(true);
    try {
      const variantMatrix = colors.flatMap((c) =>
        ALL_SIZES.map((s) => ({
          color: c.name,
          size: s,
          stock: getStockFor(c.name, s),
        }))
      );
      await apiRequest(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        isAdmin: true,
        body: JSON.stringify({
          sku,
          name,
          slug,
          categorySlug,
          status,
          originalPrice: Number(originalPrice),
          sellingPrice: Number(sellingPrice),
          description,
          fabricInfo,
          washingInstructions,
          fitNote,
          gsm,
          modelInfo,
          countryOfOrigin,
          highlights,
          isNewArrival,
          isBestSeller,
          images,
          colors,
          variantMatrix,
        }),
      });
      onNotify(`Saved changes to "${name}".`, 'success');
      await onSaved();
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save product changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${product.name}`}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full max-w-4xl border border-zinc-200 p-6 sm:p-8 space-y-5 my-8 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-500">
              Edit Product Specifications &amp; Inventory
            </p>
            <h3 className="font-display text-2xl font-bold uppercase text-[#09090B]">{product.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product editor"
            className="p-1.5 border border-zinc-300 text-zinc-600 hover:border-[#09090B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Identity & Merchandising */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="edit-prod-name" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Product Name
            </label>
            <input
              id="edit-prod-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div>
            <label htmlFor="edit-prod-sku" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              SKU
            </label>
            <input
              id="edit-prod-sku"
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div>
            <label htmlFor="edit-prod-slug" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              URL Slug (/product/...)
            </label>
            <input
              id="edit-prod-slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div>
            <label htmlFor="edit-prod-cat" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Category
            </label>
            <select
              id="edit-prod-cat"
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white focus:outline-none focus:border-[#09090B]"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="edit-prod-status" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Status
            </label>
            <select
              id="edit-prod-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as Product['status'])}
              className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white focus:outline-none focus:border-[#09090B]"
            >
              <option value="active">Active (Visible in Store)</option>
              <option value="draft">Draft (Hidden)</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="flex items-end pb-1">
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                  className="accent-[#09090B]"
                />
                New Arrival
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBestSeller}
                  onChange={(e) => setIsBestSeller(e.target.checked)}
                  className="accent-[#09090B]"
                />
                Best Seller
              </label>
            </div>
          </div>
        </div>

        {/* Pricing & Live Discount Preview */}
        <div className="border border-zinc-200 bg-zinc-50/70 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="edit-prod-orig" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Original MRP (₹)
            </label>
            <input
              id="edit-prod-orig"
              required
              type="number"
              min={1}
              value={originalPrice}
              onChange={(e) => setOriginalPrice(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div>
            <label htmlFor="edit-prod-sell" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Selling Price (₹)
            </label>
            <input
              id="edit-prod-sell"
              required
              type="number"
              min={1}
              value={sellingPrice}
              onChange={(e) => setSellingPrice(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div className="bg-white border border-zinc-200 px-3 py-2">
            <span className="block text-[10px] font-mono uppercase text-zinc-500">Customer Discount Preview</span>
            {sellingPrice > originalPrice ? (
              <span className="text-xs font-medium text-amber-700">
                Note: Selling price exceeds MRP (MRP will match selling price)
              </span>
            ) : (
              <span className="text-sm font-mono font-bold text-[#09090B]">
                {previewDiscountPct}% OFF · Save {formatINR(savingsAmount)}
              </span>
            )}
          </div>
        </div>

        {/* Description & Garment Specs */}
        <div>
          <label htmlFor="edit-prod-desc" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
            Product Description
          </label>
          <textarea
            id="edit-prod-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-prod-fit" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Fit &amp; Silhouette
            </label>
            <input
              id="edit-prod-fit"
              placeholder="e.g. Oversized Boxy Drop-Shoulder"
              value={fitNote}
              onChange={(e) => setFitNote(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div>
            <label htmlFor="edit-prod-gsm" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Fabric Weight / GSM
            </label>
            <input
              id="edit-prod-gsm"
              placeholder="e.g. 280 GSM Heavyweight Jersey"
              value={gsm}
              onChange={(e) => setGsm(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div>
            <label htmlFor="edit-prod-model" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Model &amp; Sizing Reference
            </label>
            <input
              id="edit-prod-model"
              placeholder='e.g. Model is 6&apos;1" (185 cm) wearing size L'
              value={modelInfo}
              onChange={(e) => setModelInfo(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div>
            <label htmlFor="edit-prod-origin" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Country of Origin / Atelier
            </label>
            <input
              id="edit-prod-origin"
              placeholder="e.g. India"
              value={countryOfOrigin}
              onChange={(e) => setCountryOfOrigin(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div>
            <label htmlFor="edit-prod-fabric" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Fabric Composition &amp; Finish
            </label>
            <input
              id="edit-prod-fabric"
              value={fabricInfo}
              onChange={(e) => setFabricInfo(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
          <div>
            <label htmlFor="edit-prod-wash" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Washing &amp; Care Instructions
            </label>
            <input
              id="edit-prod-wash"
              value={washingInstructions}
              onChange={(e) => setWashingInstructions(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
          </div>
        </div>

        {/* Key Product Highlights */}
        <div className="border-t border-zinc-200 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-700">
              Key Product Highlights ({highlights.length})
            </span>
          </div>
          <div className="space-y-2">
            {highlights.map((item, idx) => (
              <div key={`${idx}-${item}`} className="flex items-center gap-2">
                <input
                  value={item}
                  onChange={(e) =>
                    setHighlights((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))
                  }
                  aria-label={`Highlight ${idx + 1}`}
                  className="flex-1 px-3 py-1.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
                <button
                  type="button"
                  onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label={`Remove highlight ${idx + 1}`}
                  className="p-2 border border-zinc-300 text-zinc-500 hover:text-red-700 hover:border-red-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              placeholder="Add detail highlight (e.g. 1.2-inch heavyweight ribbed collar)"
              value={newHighlight}
              onChange={(e) => setNewHighlight(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddHighlight();
                }
              }}
              className="flex-1 px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
            <button
              type="button"
              onClick={handleAddHighlight}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        <div className="border-t border-zinc-200 pt-4">
          <AdminColorEditor colors={colors} onChange={setColors} onNotify={onNotify} />
        </div>

        <div className="border-t border-zinc-200 pt-4">
          <AdminImageUploader images={images} onChange={setImages} onNotify={onNotify} label="Product Gallery Images" />
        </div>

        <div className="border-t border-zinc-200 pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="block text-xs font-medium uppercase tracking-wider text-zinc-700">
              Variant Inventory by Colour &amp; Size
            </span>
            <span className="text-xs font-mono text-zinc-600">
              Total Units Across Variants: <strong className="text-[#09090B]">{totalDraftStock}</strong>
            </span>
          </div>
          {colors.map((c) => {
            const colorCode = c.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || 'CLR';
            return (
              <div key={c.name} className="space-y-2 border border-zinc-200 p-3 bg-zinc-50/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#09090B]">
                    <span className="w-3 h-3 rounded-full border border-zinc-300" style={{ backgroundColor: c.hex }} />
                    <span>{c.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="text-zinc-500 uppercase tracking-wider">Set all sizes:</span>
                    <input
                      type="number"
                      min={0}
                      value={bulkStockInput[c.name] ?? 10}
                      onChange={(e) =>
                        setBulkStockInput((prev) => ({ ...prev, [c.name]: Number(e.target.value) }))
                      }
                      aria-label={`Bulk stock quantity for ${c.name}`}
                      className="w-16 px-2 py-1 border border-zinc-300 bg-white font-mono text-right"
                    />
                    <button
                      type="button"
                      onClick={() => applyStockToAllSizesForColor(c.name)}
                      className="px-2.5 py-1 border border-zinc-300 bg-white uppercase tracking-wider font-medium hover:border-[#09090B]"
                    >
                      Apply
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {ALL_SIZES.map((s) => (
                    <label key={`${c.name}-${s}`} className="border border-zinc-200 bg-white p-2 text-xs flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-[#09090B]">{s}</span>
                        <span className="text-[9px] font-mono text-zinc-400">
                          {sku.trim().toUpperCase() || 'ZVR'}-{colorCode}-{s}
                        </span>
                      </div>
                      <input
                        type="number"
                        min={0}
                        value={getStockFor(c.name, s)}
                        onChange={(e) => setStockFor(c.name, s, Number(e.target.value))}
                        aria-label={`Stock for ${c.name} size ${s}`}
                        className="w-full px-2 py-1 border border-zinc-300 font-mono text-right"
                      />
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-3 border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Product Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
