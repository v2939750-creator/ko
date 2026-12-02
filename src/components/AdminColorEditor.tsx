import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { ProductColor } from '../types/store';

export const ZEVRN_COLOR_PRESETS: ProductColor[] = [
  { name: 'Obsidian Black', hex: '#0F0F12' },
  { name: 'Washed Ash', hex: '#52525B' },
  { name: 'Bone White', hex: '#EDEBE6' },
  { name: 'Charcoal Slate', hex: '#27272A' },
  { name: 'Olive Slate', hex: '#4A5240' },
  { name: 'Raw Espresso', hex: '#3B2F2F' },
  { name: 'Steel Grey', hex: '#71717A' },
];

interface AdminColorEditorProps {
  colors: ProductColor[];
  onChange: (colors: ProductColor[]) => void;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function AdminColorEditor({ colors, onChange, onNotify }: AdminColorEditorProps) {
  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#4A5240');

  const addColor = (candidate: ProductColor) => {
    const cleanName = candidate.name.trim();
    if (!cleanName) {
      onNotify('Enter a colour name before adding.', 'error');
      return;
    }
    if (colors.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
      onNotify(`Colour "${cleanName}" is already added.`, 'error');
      return;
    }
    const cleanHex = /^#[0-9A-Fa-f]{6}$/.test(candidate.hex.trim()) ? candidate.hex.trim() : '#09090B';
    onChange([...colors, { name: cleanName, hex: cleanHex }]);
    setColorName('');
  };

  const handleRemove = (name: string) => {
    if (colors.length <= 1) {
      onNotify('Each product must keep at least one colour.', 'error');
      return;
    }
    onChange(colors.filter((c) => c.name !== name));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="block text-xs font-medium uppercase tracking-wider text-zinc-700">
          Product Colours ({colors.length})
        </span>
        <select
          value=""
          aria-label="Add preset colour"
          onChange={(e) => {
            const preset = ZEVRN_COLOR_PRESETS.find((p) => p.name === e.target.value);
            if (preset) addColor(preset);
          }}
          className="px-3 py-1.5 text-xs border border-zinc-300 bg-white text-zinc-800"
        >
          <option value="">+ Quick Add ZEVRN Colour</option>
          {ZEVRN_COLOR_PRESETS.filter(
            (p) => !colors.some((c) => c.name.toLowerCase() === p.name.toLowerCase())
          ).map((p) => (
            <option key={p.name} value={p.name}>
              {p.name} ({p.hex})
            </option>
          ))}
        </select>
      </div>

      {/* Active Colour Swatches */}
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <div
            key={c.name}
            className="inline-flex items-center gap-2 px-3 py-1.5 border border-zinc-300 bg-zinc-50 text-xs"
          >
            <span
              className="w-3.5 h-3.5 rounded-full border border-zinc-400 shrink-0"
              style={{ backgroundColor: c.hex }}
            />
            <span className="font-medium text-[#09090B]">{c.name}</span>
            <span className="font-mono text-[10px] text-zinc-500 uppercase">{c.hex}</span>
            <button
              type="button"
              onClick={() => handleRemove(c.name)}
              aria-label={`Remove colour ${c.name}`}
              className="text-zinc-400 hover:text-red-700 ml-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Custom Add Colour Controls */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <input
          type="text"
          value={colorName}
          onChange={(e) => setColorName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addColor({ name: colorName, hex: colorHex });
            }
          }}
          placeholder="New colour name (e.g. Olive Slate)"
          aria-label="New colour name"
          className="flex-1 min-w-[180px] px-3 py-2 text-xs border border-zinc-300 focus:outline-none focus:border-[#09090B]"
        />
        <label className="inline-flex items-center gap-2 px-2.5 py-1.5 border border-zinc-300 bg-white text-xs cursor-pointer">
          <input
            type="color"
            value={colorHex}
            onChange={(e) => setColorHex(e.target.value)}
            aria-label="Pick colour swatch"
            className="w-6 h-5 p-0 border-0 bg-transparent cursor-pointer"
          />
          <span className="font-mono text-[11px] uppercase text-zinc-700">{colorHex}</span>
        </label>
        <button
          type="button"
          onClick={() => addColor({ name: colorName, hex: colorHex })}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800"
        >
          <Plus className="w-3.5 h-3.5" /> Add Colour
        </button>
      </div>
    </div>
  );
}
