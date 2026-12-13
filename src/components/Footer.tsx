import React from 'react';
import { ArrowUpRight, Instagram, Mail, Music2, Twitter, Youtube } from 'lucide-react';
import { SITE } from '../site/siteConfig';
import { Logo } from './Logo';

const SOCIALS = [
  { label: 'Instagram', handle: SITE.instagram, href: `https://instagram.com/${SITE.instagram}`, Icon: Instagram },
  { label: 'X / Twitter', handle: SITE.twitter, href: `https://x.com/${SITE.twitter}`, Icon: Twitter },
  { label: 'TikTok', handle: SITE.tiktok, href: `https://www.tiktok.com/@${SITE.tiktok}`, Icon: Music2 },
  { label: 'YouTube', handle: SITE.youtube, href: `https://www.youtube.com/@${SITE.youtube}`, Icon: Youtube },
];

export const Footer: React.FC = () => (
  <footer className="border-t border-white/10 bg-[#100d0b] text-ink">
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1.2fr]">
      <div>
        <a href="#top" aria-label="HATUENDI home" className="block h-12 w-56"><Logo className="h-full w-full" /></a>
        <p className="mt-4 max-w-sm text-sm leading-7 text-muted">We create the kind of experiences you talk about long after the lights come on.</p>
      </div>
      <div><p className="eyebrow">Explore</p><div className="mt-4 flex flex-col gap-3 text-sm text-muted">
        <a href="#discover" className="hover:text-accent">Upcoming events</a><a href="#about" className="hover:text-accent">The HATUENDI experience</a><a href="#ticket-store" className="hover:text-accent">Tickets & bookings</a>
      </div></div>
      <div><p className="eyebrow">Say hello</p><div className="mt-4 flex flex-col gap-3 text-sm text-muted">
        <a href={`mailto:${SITE.email}`} className="inline-flex items-center gap-2 hover:text-accent"><Mail className="h-4 w-4" />{SITE.email}</a>
        <div className="mt-2 flex flex-wrap gap-3">
          {SOCIALS.map(({ label, handle, href, Icon }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`HATUENDI on ${label}`} title={`${label}: @${handle}`} className="group inline-flex h-10 items-center gap-2 border border-white/15 px-3 text-xs text-muted transition hover:border-accent hover:text-accent"><Icon className="h-4 w-4" /><span>{label}</span></a>)}
        </div>
        <p className="text-[10px] tracking-[.12em] text-muted/70">@hatuendievents across social platforms</p>
        <a href="#contact" className="inline-flex items-center gap-1 hover:text-accent">Work with us <ArrowUpRight className="h-3 w-3" /></a>
      </div></div>
    </div>
    <div className="border-t border-white/10"><div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <span>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</span><span>Made for nights worth remembering.</span>
    </div></div>
  </footer>
);
