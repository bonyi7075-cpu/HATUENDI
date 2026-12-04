import React, { useState } from 'react';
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
            Tell us about your night
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-muted">
            Share the date, the venue and what you want to achieve. We reply with a clear plan and a quote.
          </p>
          <dl className="mt-8 space-y-3 text-ink/80">
            <div><dt className="text-sm text-muted">Email</dt><dd><a className="hover:text-accent" href={`mailto:${SITE.email}`}>{SITE.email}</a></dd></div>
            {SITE.phone && <div><dt className="text-sm text-muted">Phone</dt><dd>{SITE.phone}</dd></div>}
            <div><dt className="text-sm text-muted">Based in</dt><dd>{SITE.city}</dd></div>
          </dl>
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
          <button type="submit" data-magnetic className="rounded-md bg-accent px-7 py-3.5 font-semibold text-bg transition-colors hover:bg-accent-hover">
            Send enquiry
          </button>
          {sent && <p role="status" className="text-sm text-muted">Your email app should open with the enquiry ready to send.</p>}
        </form>
      </div>
    </section>
  );
};
