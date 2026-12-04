import React, { useState } from 'react';
import { SITE } from '../site/siteConfig';

const field = 'mt-2 w-full rounded-md border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-zinc-500 focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/40';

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
    <section id="contact" className="scroll-mt-16 border-t border-white/10 bg-[#0e0e12]">
      <div className="mx-auto grid max-w-6xl gap-14 px-6 py-24 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
            Tell us about your night
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-zinc-400">
            Share the date, the venue and what you want to achieve. We reply with a clear plan and a quote.
          </p>
          <dl className="mt-8 space-y-3 text-zinc-300">
            <div><dt className="text-sm text-zinc-500">Email</dt><dd><a className="hover:text-[#F59E0B]" href={`mailto:${SITE.email}`}>{SITE.email}</a></dd></div>
            {SITE.phone && <div><dt className="text-sm text-zinc-500">Phone</dt><dd>{SITE.phone}</dd></div>}
            <div><dt className="text-sm text-zinc-500">Based in</dt><dd>{SITE.city}</dd></div>
          </dl>
        </div>
        <form onSubmit={submit} className="space-y-5 lg:col-span-7">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-medium text-zinc-300">Your name
              <input name="name" required autoComplete="name" className={field} />
            </label>
            <label className="block text-sm font-medium text-zinc-300">Organisation
              <input name="org" autoComplete="organization" className={field} />
            </label>
          </div>
          <label className="block text-sm font-medium text-zinc-300">Email
            <input name="email" type="email" required autoComplete="email" className={field} />
          </label>
          <label className="block text-sm font-medium text-zinc-300">What do you need?
            <textarea name="message" required rows={5} placeholder="Date, venue, expected crowd, budget" className={field} />
          </label>
          <button type="submit" className="rounded-md bg-[#F59E0B] px-7 py-3.5 font-semibold text-[#09090B] transition-colors hover:bg-[#fbbf24]">
            Send enquiry
          </button>
          {sent && <p role="status" className="text-sm text-zinc-400">Your email app should open with the enquiry ready to send.</p>}
        </form>
      </div>
    </section>
  );
};
