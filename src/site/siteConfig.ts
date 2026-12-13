// HATUENDI public brand and contact settings.
export const SITE = {
  name: 'HATUENDI',
  slogan: 'Events worth remembering.',
  city: 'Nairobi, Kenya',
  email: 'hello@hatuendi.com',
  phone: '',
  whatsapp: '',
  instagram: 'hatuendievents',
  twitter: 'hatuendievents',
  tiktok: 'hatuendievents',
  youtube: 'hatuendievents',
};

export const SERVICES = [
  { title: 'Curated experiences', text: 'Distinctive events shaped around music, culture and the people in the room.' },
  { title: 'Event production', text: 'Creative direction and thoughtful production from first idea to showtime.' },
  { title: 'Artist experiences', text: 'Line-ups and performances designed to make each event feel like its own moment.' },
  { title: 'Brand partnerships', text: 'Meaningful collaborations that bring brands and audiences together.' },
];

export const STEPS = [
  { title: 'Imagine', text: 'Start with an idea, a feeling and the people you want to bring together.' },
  { title: 'Create', text: 'Shape the concept, programme and details into a real experience.' },
  { title: 'Celebrate', text: 'Bring everyone together and make the moment count.' },
];

export const AUDIENCES = [
  { title: 'Our community', text: 'For people who want more from their nights out.' },
  { title: 'Artists and creatives', text: 'For the talent and culture-makers who give every experience its energy.' },
  { title: 'Partners and brands', text: 'For partners who want to connect with people through meaningful experiences.' },
];

export interface SiteEvent {
  title: string;
  date: string;
  startsAt: string;
  time: string;
  venue: string;
  area: string;
  description: string;
  ticketUrl: string;
}

// The public events section is driven by published events from the HATUENDI API.
// Do not add placeholder dates or ticket prices here.
export const EVENTS: SiteEvent[] = [];

export const TICKETS_URL = '';
export const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/$/, '');
export const TICKETS_HREF = TICKETS_URL || '#ticket-store';
export const TICKETS_LIVE = Boolean(TICKETS_URL || API_BASE);
export const isExternal = (url: string) => /^https?:\/\//.test(url);

export const TICKET_TIERS: { name: string; price: string; note: string }[] = [];

export const ABOUT = {
  heading: 'Music. Culture. People. One incredible feeling.',
  text: 'HATUENDI creates experiences that bring people together. Discover the next event, find your people and make a night of it.',
  highlights: [
    { title: 'Music & culture', text: 'Experiences with their own sound, spirit and identity.' },
    { title: 'Made for people', text: 'A welcoming atmosphere built around shared moments.' },
    { title: 'The full experience', text: 'Thoughtful details from doors open to the final song.' },
  ],
};

export const LINEUP: { name: string; tier: 'headliner' | 'support' | 'dj'; time: string }[] = [];
