import React, { useState } from 'react';
import { ArrowUpRight, Instagram, Mail, MapPin, MessageCircle, Phone, Sparkles } from 'lucide-react';
import { SITE } from '../site/siteConfig';

const field = 'mt-2 w-full rounded-xl border border-white/15 bg-white/[.04] px-4 py-3.5 text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30';

export const Contact: React.FC = () => {
  const [sent, setSent] = useState(false);
  const submit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const body = `Name: ${d.get('name')}\nEmail: ${d.get('email')}\n\n${d.get('message')}`;
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(`HATUENDI enquiry from ${d.get('name')}`)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };
  return (
    <section id="contact" className="scroll-mt-16 border-t border-white/10 bg-[#17110d]">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 py-24 sm:px-8 lg:grid-cols-[.9fr_1.1fr]">
        <div>
          <p className="eyebrow inline-flex items-center gap-2"><Sparkles className="h-4 w-4" /> Let's make something happen</p>
          <h2 className="mt-5 max-w-xl font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl">Your next great memory starts here.</h2>
          <p className="mt-5 max-w-md leading-7 text-muted">Questions about an event, tickets, partnerships or bringing an idea to life? We would love to hear from you.</p>
          <ul className="mt-9 space-y-4 text-sm text-white/75">
            <li className="flex items-center gap-3"><Mail className="h-5 w-5 text-accent" /><a className="hover:text-accent" href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
            {SITE.phone && <li className="flex items-center gap-3"><Phone className="h-5 w-5 text-accent" /><a href={`tel:${SITE.phone.replace(/\s/g, '')}`}>{SITE.phone}</a></li>}
            {SITE.whatsapp && <li className="flex items-center gap-3"><MessageCircle className="h-5 w-5 text-accent" /><a href={`https://wa.me/${SITE.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">WhatsApp us</a></li>}
            {SITE.instagram && <li className="flex items-center gap-3"><Instagram className="h-5 w-5 text-accent" /><a href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noopener noreferrer">@{SITE.instagram}</a></li>}
            <li className="flex items-center gap-3"><MapPin className="h-5 w-5 text-accent" />{SITE.city}</li>
          </ul>
        </div>
        <form onSubmit={submit} className="rounded-3xl border border-white/10 bg-bg/70 p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-medium text-white/75">Your name<input name="name" required autoComplete="name" placeholder="Name" className={field} /></label>
            <label className="block text-sm font-medium text-white/75">Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={field} /></label>
          </div>
          <label className="mt-5 block text-sm font-medium text-white/75">How can we help?<textarea name="message" required rows={5} placeholder="Tell us what you have in mind…" className={field} /></label>
          <button type="submit" className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 font-bold text-on-accent transition hover:-translate-y-0.5 hover:bg-accent-hover">Send an enquiry <ArrowUpRight className="h-4 w-4" /></button>
          {sent && <p role="status" className="mt-4 text-sm text-muted">Your email app should open with the enquiry ready to send.</p>}
        </form>
      </div>
    </section>
  );
};
