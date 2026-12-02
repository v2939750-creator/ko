import React, { useState } from 'react';
import { X } from 'lucide-react';

const OVERSIZED_SPEC = [
  { size: 'XS', chest: '42"', length: '27.5"', shoulder: '20.5"' },
  { size: 'S', chest: '44"', length: '28.5"', shoulder: '21.5"' },
  { size: 'M', chest: '46"', length: '29.5"', shoulder: '22.5"' },
  { size: 'L', chest: '48"', length: '30.5"', shoulder: '23.5"' },
  { size: 'XL', chest: '50"', length: '31.5"', shoulder: '24.5"' },
  { size: 'XXL', chest: '52"', length: '32.5"', shoulder: '25.5"' },
];

const REGULAR_SPEC = [
  { size: 'XS', chest: '38"', length: '26.5"', shoulder: '17.0"' },
  { size: 'S', chest: '40"', length: '27.5"', shoulder: '17.8"' },
  { size: 'M', chest: '42"', length: '28.5"', shoulder: '18.5"' },
  { size: 'L', chest: '44"', length: '29.5"', shoulder: '19.3"' },
  { size: 'XL', chest: '46"', length: '30.5"', shoulder: '20.0"' },
  { size: 'XXL', chest: '48"', length: '31.5"', shoulder: '20.8"' },
];

export function SizeGuideContent() {
  const [fitType, setFitType] = useState<'oversized' | 'regular'>('oversized');
  const rows = fitType === 'oversized' ? OVERSIZED_SPEC : REGULAR_SPEC;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-zinc-200 pb-4">
        <button
          type="button"
          onClick={() => setFitType('oversized')}
          className={`px-4 py-2 text-xs font-medium tracking-[0.14em] uppercase transition-colors ${
            fitType === 'oversized' ? 'bg-[#09090B] text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
          }`}
        >
          Oversized &amp; Hoodies
        </button>
        <button
          type="button"
          onClick={() => setFitType('regular')}
          className={`px-4 py-2 text-xs font-medium tracking-[0.14em] uppercase transition-colors ${
            fitType === 'regular' ? 'bg-[#09090B] text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
          }`}
        >
          Regular Fit
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 bg-zinc-50 border border-zinc-200 p-6 flex flex-col items-center">
          <svg viewBox="0 0 180 180" className="w-36 h-36 text-zinc-800" fill="none" aria-hidden="true">
            <path
              d="M55 24L25 46L38 74L54 64V156H126V64L142 74L155 46L125 24C115 36 65 36 55 24Z"
              stroke="currentColor"
              strokeWidth="2"
            />
            <line x1="54" y1="86" x2="126" y2="86" stroke="#71717A" strokeDasharray="3 3" />
            <line x1="90" y1="30" x2="90" y2="156" stroke="#71717A" strokeDasharray="3 3" />
            <text x="90" y="81" textAnchor="middle" fill="#18181B" fontSize="9" fontWeight="600">CHEST</text>
            <text x="108" y="122" fill="#18181B" fontSize="9" fontWeight="600">LENGTH</text>
          </svg>
          <p className="text-[11px] text-zinc-500 text-center mt-2">
            Measurements taken flat in inches. Tolerance ±0.5&quot;.
          </p>
        </div>

        <div className="md:col-span-8 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-300 text-xs uppercase tracking-wider text-zinc-500">
                <th className="py-2.5 pr-4">Size</th>
                <th className="py-2.5 pr-4">Chest</th>
                <th className="py-2.5 pr-4">Length</th>
                <th className="py-2.5">Shoulder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 font-mono tabular-nums text-xs sm:text-sm">
              {rows.map((r) => (
                <tr key={r.size}>
                  <td className="py-2.5 pr-4 font-semibold text-[#09090B]">{r.size}</td>
                  <td className="py-2.5 pr-4 text-zinc-700">{r.chest}</td>
                  <td className="py-2.5 pr-4 text-zinc-700">{r.length}</td>
                  <td className="py-2.5 text-zinc-700">{r.shoulder}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SizeGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="ZEVRN Size Guide">
      <div className="bg-white w-full max-w-2xl border border-zinc-200 shadow-2xl p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close size guide"
          className="absolute top-4 right-4 p-2 text-zinc-500 hover:text-[#09090B]"
        >
          <X className="w-5 h-5" />
        </button>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#09090B] mb-1">
          Garment Size Guide
        </h2>
        <p className="text-xs text-zinc-500 mb-6">
          Boxy drop-shoulder blocks run intentionally relaxed. Choose your true size for the signature ZEVRN drape.
        </p>
        <SizeGuideContent />
      </div>
    </div>
  );
}
