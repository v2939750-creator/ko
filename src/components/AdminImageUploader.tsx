import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../lib/api';

export const ZEVRN_IMAGE_PRESETS = [
  { label: 'Oversized Obsidian Tee', url: '/src/assets/images/product_oversized_tee_obsidian_1795937926001.jpg' },
  { label: '480GSM Washed Ash Hoodie', url: '/src/assets/images/product_heavyweight_hoodie_ash_1795937925494.jpg' },
  { label: 'Bone Crewneck Sweatshirt', url: '/src/assets/images/product_sweatshirt_bone_1795937926834.jpg' },
  { label: 'Utility Cargo & Jacket', url: '/src/assets/images/product_essentials_cargo_1795937927478.jpg' },
  { label: 'Brutalist Campaign Hero', url: '/src/assets/images/hero_zevrn_campaign_1795937925276.jpg' },
];

export async function uploadAdminImageFile(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Please upload a PNG, JPEG, or WebP image.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('Image must be 4 MB or smaller.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
  const res = await apiRequest<{ url: string }>('/api/admin/upload-image', {
    method: 'POST',
    isAdmin: true,
    body: JSON.stringify({ filename: file.name, dataUrl }),
  });
  return res.url;
}

interface AdminImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
  single?: boolean;
  label?: string;
}

export function AdminImageUploader({
  images,
  onChange,
  onNotify,
  single = false,
  label = 'Product Images',
}: AdminImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadAdminImageFile(file);
        uploadedUrls.push(url);
        if (single) break;
      }
      if (single) {
        onChange([uploadedUrls[0]]);
      } else {
        onChange([...images, ...uploadedUrls]);
      }
      onNotify(
        uploadedUrls.length > 1 ? `${uploadedUrls.length} images uploaded.` : 'Image uploaded successfully.',
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('/uploads/') && !trimmed.startsWith('/src/') && !/^https?:\/\//i.test(trimmed)) {
      onNotify('Enter a valid https:// image URL or upload an image file.', 'error');
      return;
    }
    if (single) {
      onChange([trimmed]);
    } else if (!images.includes(trimmed)) {
      onChange([...images, trimmed]);
    }
    setUrlInput('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="block text-xs font-medium uppercase tracking-wider text-zinc-700">{label}</span>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple={!single}
            onChange={(e) => void handleFileChange(e)}
            aria-label={`Choose file for ${label}`}
            className="sr-only"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload Image'}
          </button>
          <select
            value=""
            aria-label="Add ZEVRN studio image preset"
            onChange={(e) => {
              const val = e.target.value;
              if (!val) return;
              if (single) onChange([val]);
              else if (!images.includes(val)) onChange([...images, val]);
            }}
            className="px-3 py-2 text-xs border border-zinc-300 bg-white text-zinc-800"
          >
            <option value="">+ Add Studio Preset</option>
            {ZEVRN_IMAGE_PRESETS.map((p) => (
              <option key={p.url} value={p.url}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Or paste https:// image URL..."
          aria-label="Paste image URL"
          className="flex-1 px-3 py-2 text-xs border border-zinc-300 focus:outline-none focus:border-[#09090B]"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
        >
          <ImagePlus className="w-3.5 h-3.5" /> Add URL
        </button>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 pt-1">
          {images.map((url, idx) => (
            <div key={`${url}-${idx}`} className="relative border border-zinc-200 bg-zinc-50 group">
              <div className="aspect-[3/4] overflow-hidden bg-zinc-100">
                <img src={url} alt={`Asset preview ${idx + 1}`} className="w-full h-full object-cover" />
              </div>
              {idx === 0 && (
                <span className="absolute top-1.5 left-1.5 bg-[#09090B] text-white text-[10px] font-mono uppercase px-1.5 py-0.5">
                  Primary
                </span>
              )}
              {(!single || images.length > 1) && (
                <button
                  type="button"
                  aria-label={`Remove image ${idx + 1}`}
                  onClick={() => onChange(images.filter((_, i) => i !== idx))}
                  className="absolute top-1.5 right-1.5 p-1 bg-white/90 text-zinc-700 hover:text-red-700 border border-zinc-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
