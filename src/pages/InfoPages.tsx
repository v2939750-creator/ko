import React, { useState } from 'react';
import { Instagram, MessageCircle } from 'lucide-react';
import { SizeGuideContent } from '../components/SizeGuideModal';
import { SafeProductImage } from '../components/ZevrnLogo';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';

const WHATSAPP_URL = 'https://wa.me/917838990698?text=Hi%20ZEVRN%20Support%2C%20I%20would%20like%20assistance.';
const INSTAGRAM_URL = 'https://www.instagram.com/zevrn.in?utm_source=qr&lqvp=ZTgwZWM5MjZxcXJj';

export function AboutPage() {
  const { navigate } = useStore();
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">About ZEVRN</p>
          <h1 className="font-display text-5xl sm:text-6xl font-bold uppercase tracking-tight leading-[0.95] text-[#09090B]">
            WEAR YOUR IDENTITY.
          </h1>
          <p className="text-base text-zinc-700 leading-relaxed">
            ZEVRN is built for individuals who believe style is an expression of identity. We don&apos;t follow trends. We create our own direction.
          </p>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Born in India for modern street culture, every ZEVRN silhouette is engineered around high-GSM combed cottons, clean architectural proportions, and lasting construction that ages with character.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-7 py-3.5 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase"
          >
            Shop The Collection
          </button>
        </div>
        <div className="lg:col-span-6 aspect-[16/9] bg-zinc-900 overflow-hidden">
          <SafeProductImage
            src="/src/assets/images/campaign_editorial_duo_1795937927456.jpg"
            alt="ZEVRN Studio Lookbook"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { notify } = useStore();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ name: '', email: '', subject: '', message: '' });
      notify(res.message, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-8">
      <div className="border-b border-zinc-200 pb-5">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Customer Support</p>
        <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B] mt-1">
          Contact Us
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Support hours: Monday–Saturday, 10:00 AM – 7:00 PM IST · support@zevrn.in · WhatsApp: +91 7838990698
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-zinc-200 bg-white p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Instant Support</p>
            <p className="text-base font-semibold text-[#09090B]">
              WhatsApp Concierge · <span className="font-mono">+91 7838990698</span>
            </p>
            <p className="text-xs text-zinc-600">
              Reach our team directly on WhatsApp for sizing help, order updates, or exchanges.
            </p>
          </div>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Message on WhatsApp
          </a>
        </div>

        <div className="border border-zinc-200 bg-white p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Official Social</p>
            <p className="text-base font-semibold text-[#09090B]">
              Instagram · <span className="font-mono">@zevrn.in</span>
            </p>
            <p className="text-xs text-zinc-600">
              Follow drop previews, campaign lookbooks, and DM us directly on Instagram.
            </p>
          </div>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-[#09090B] text-[#09090B] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-100 transition-colors"
          >
            <Instagram className="w-4 h-4" />
            Follow @zevrn.in
          </a>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="border border-zinc-200 bg-white p-6 sm:p-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Your Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
          />
          <input
            required
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
          />
        </div>
        <input
          required
          placeholder="Subject / Order Number"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
        />
        <textarea
          required
          rows={4}
          placeholder="How can we assist you?"
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
        />
        <button
          type="submit"
          disabled={sending}
          className="px-7 py-3.5 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase"
        >
          {sending ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}

export function FaqsPage() {
  const items = [
    {
      q: 'How do ZEVRN oversized fits run?',
      a: 'Our oversized tees and 480gsm hoodies feature dropped shoulders and a boxy chest cut. Order your normal size for the intended relaxed drape, or size down one size for a closer fit.',
    },
    {
      q: 'What payment methods are accepted?',
      a: 'We accept UPI (GPay, PhonePe, Paytm), Debit & Credit Cards, Netbanking, and major wallets via Razorpay, as well as Cash on Delivery across serviceable Indian PIN codes.',
    },
    {
      q: 'How long does shipping take across India?',
      a: 'Metro orders dispatch within 24 hours and arrive in 2–3 business days. Rest of India deliveries take 3–6 business days.',
    },
    {
      q: 'What is your return and exchange policy?',
      a: 'Unworn garments with original tags can be returned or exchanged within 7 days of delivery from your My Orders page.',
    },
  ];
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-8">
      <div className="border-b border-zinc-200 pb-5">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Help Center</p>
        <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B] mt-1">
          Frequently Asked Questions
        </h1>
      </div>
      <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
        {items.map((it) => (
          <div key={it.q} className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[#09090B]">{it.q}</h2>
            <p className="text-sm text-zinc-600 leading-relaxed">{it.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SizeGuidePage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-6">
      <div className="border-b border-zinc-200 pb-5">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Measurements</p>
        <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B] mt-1">
          ZEVRN Size Guide
        </h1>
      </div>
      <div className="bg-white border border-zinc-200 p-6 sm:p-8">
        <SizeGuideContent />
      </div>
    </div>
  );
}

export function LegalPage({
  title,
  sections,
}: {
  title: string;
  sections: Array<{ heading: string; body: string }>;
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-8">
      <div className="border-b border-zinc-200 pb-5">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">ZEVRN Apparel Private Limited</p>
        <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B] mt-1">
          {title}
        </h1>
      </div>
      <div className="space-y-6 text-sm text-zinc-700 leading-relaxed">
        {sections.map((s) => (
          <section key={s.heading} className="space-y-1.5">
            <h2 className="text-base font-semibold text-[#09090B]">{s.heading}</h2>
            <p>{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
