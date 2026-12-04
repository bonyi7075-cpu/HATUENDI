import React, { useState } from 'react';
import { Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SITE } from '../site/siteConfig';

const field = 'mt-2 w-full rounded-md border border-ink/20 bg-ink/5 px-4 py-3 text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40';

export const Contact: React.FC = () => {
  const [sent, setSent] = useState(false);

  const submit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const body = `Name: ${d.get('name')}\nOrganisation: ${d.get('org')}\nEmail: ${d.get('email')}\n\n${d.get('message')}`;
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(`Hatuendi enquiry from ${d.get('name')}`)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <section id="contact" className="scroll-mt-16 border-t border-line bg-panel">
      <div className="mx-auto grid max-w-6xl gap-14 px-6 py-24 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl text-balance">
            Talk to us
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-muted">
            Share the date, the venue and what you want to achieve. We reply with a clear plan and a quote.
          </p>
          <ul className="mt-8 space-y-4 text-ink">
            <li className="flex items-center gap-3"><Mail className="h-5 w-5 text-accent-text" aria-hidden="true" /><a className="hover:text-accent-text" href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
            {SITE.phone && <li className="flex items-center gap-3"><Phone className="h-5 w-5 text-accent-text" aria-hidden="true" /><a className="hover:text-accent-text" href={`tel:${SITE.phone.replace(/\s/g, '')}`}>{SITE.phone}</a></li>}
            {SITE.whatsapp && <li className="flex items-center gap-3"><MessageCircle className="h-5 w-5 text-accent-text" aria-hidden="true" /><a className="hover:text-accent-text" href={`https://wa.me/${SITE.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">WhatsApp us</a></li>}
            {SITE.instagram && <li className="flex items-center gap-3"><Instagram className="h-5 w-5 text-accent-text" aria-hidden="true" /><a className="hover:text-accent-text" href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noopener noreferrer">@{SITE.instagram}</a></li>}
            <li className="flex items-center gap-3"><MapPin className="h-5 w-5 text-accent-text" aria-hidden="true" />{SITE.city}</li>
          </ul>
        </div>
        <form onSubmit={submit} className="space-y-5 lg:col-span-7">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-medium text-ink/80">Your name
              <input name="name" required autoComplete="name" className={field} />
            </label>
            <label className="block text-sm font-medium text-ink/80">Organisation
              <input name="org" autoComplete="organization" className={field} />
            </label>
          </div>
          <label className="block text-sm font-medium text-ink/80">Email
            <input name="email" type="email" required autoComplete="email" className={field} />
          </label>
          <label className="block text-sm font-medium text-ink/80">What do you need?
            <textarea name="message" required rows={5} placeholder="Date, venue, expected crowd, budget" className={field} />
          </label>
          <button type="submit" data-magnetic className="rounded-full bg-accent px-7 py-3.5 font-semibold text-on-accent transition-colors hover:bg-accent-hover">
            Send enquiry
          </button>
          {sent && <p role="status" className="text-sm text-muted">Your email app should open with the enquiry ready to send.</p>}
        </form>
      </div>
    </section>
  );
};
