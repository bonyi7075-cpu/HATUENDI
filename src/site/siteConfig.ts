// Edit this file to update contact details and copy across the whole site.
// TODO: replace the placeholder contact details below before publishing.
export const SITE = {
  name: 'HATUENDI',
  slogan: "The night's not over, neither are we.",
  city: 'Nairobi CBD, Kenya',
  email: 'hello@hatuendi.com',
  phone: '',
  whatsapp: '',
  instagram: '',
};

export const SERVICES = [
  {
    title: 'Curated CBD nights',
    text: 'Recurring and one-off nights with a clear concept, line-up and run-of-show.',
  },
  {
    title: 'Venue partnerships',
    text: 'We fill quiet rooms with the right crowd and handle the night end to end.',
  },
  {
    title: 'DJs and live acts',
    text: 'Booking, contracts, technical riders and on-the-night artist care.',
  },
  {
    title: 'Security and licensing',
    text: 'Permits, door staff and safety planning sorted before doors open.',
  },
  {
    title: 'Ticketing and door',
    text: 'Online sales, guest lists and a fast, organised entry.',
  },
  {
    title: 'Marketing and content',
    text: 'Campaigns, posters, social content and sponsor visibility.',
  },
];

export const STEPS = [
  { title: 'Brief', text: 'We agree the goal, date, budget and the crowd you want.' },
  { title: 'Plan', text: 'Concept, line-up, permits, security and a costed plan you sign off.' },
  { title: 'Produce', text: 'We run the night on the ground, start to last song.' },
  { title: 'Debrief', text: 'A clear report on attendance, spend and what to improve next time.' },
];

export const AUDIENCES = [
  {
    title: 'Venues',
    text: 'Turn empty nights into full ones. We bring the crowd, the artists and the operations.',
  },
  {
    title: 'Sponsors and brands',
    text: 'Reach young Nairobi in the setting where they choose to spend their evenings.',
  },
  {
    title: 'Artists and DJs',
    text: 'Paid, well-run bookings in a city that is ready for more late-night music.',
  },
];

// Upcoming events. Add one entry per night; past dates hide automatically.
// date: 'YYYY-MM-DD' (leave '' if not confirmed yet)
// ticketUrl: link to buy tickets (leave '' to show "Get updates" instead)
export interface SiteEvent {
  title: string;
  date: string;
  startsAt: string; // ISO with timezone, e.g. 2026-12-05T16:00:00+03:00 ('' if unknown)
  time: string;
  venue: string;
  area: string;
  description: string;
  ticketUrl: string;
}

// To announce a real night, fill in the fields below (or add more entries).
// Example: date '2026-12-05', startsAt '2026-12-05T16:00:00+03:00', time '4pm till late'.
// A date + startsAt switches on the countdown, the ticker and "Add to calendar" automatically.
export const EVENTS: SiteEvent[] = [
  {
    title: 'Our next night',
    date: '',
    startsAt: '',
    time: 'Time to be announced',
    venue: 'Venue to be announced',
    area: 'Nairobi',
    description: 'The next HATUENDI night is being planned. Join the list and be first to hear the date, venue and line-up.',
    ticketUrl: '',
  },
];

// ---- Tickets -------------------------------------------------------------
// Paste your ticket link (Tix, Mookh, Eventbrite, etc.) to switch every "Get tickets" button to it.
export const TICKETS_URL = '';

// Set VITE_API_BASE_URL (for example https://tickets.example.com/api/v1) ONLY when the ticketing platform is live.
// While it is empty the site never contacts a server and "Get tickets" uses TICKETS_URL or the Tickets section.
export const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/$/, '');
export const TICKETS_HREF = API_BASE ? '/account' : TICKETS_URL || '#tickets';
export const TICKETS_LIVE = Boolean(API_BASE || TICKETS_URL);
export const isExternal = (url: string) => /^https?:\/\//.test(url);

// Optional ticket types. Leave empty until prices are confirmed. Example:
// { name: 'Early bird', price: 'KES 1,000', note: 'Limited' }
export const TICKET_TIERS: { name: string; price: string; note: string }[] = [];

// ---- About the event -------------------------------------------------------
export const ABOUT = {
  heading: 'Good music. Good people. Done properly.',
  text: 'HATUENDI nights bring Nairobi together for live music, great company and an evening that runs smoothly from the first song to the last. Come with friends, leave with stories.',
  highlights: [
    { title: 'Live music', text: 'Artists and DJs chosen for the crowd.' },
    { title: 'Organised entry', text: 'Clear ticketing and a fast, friendly door.' },
    { title: 'Great company', text: 'A crowd that comes to celebrate.' },
  ],
};

// ---- Line-up -----------------------------------------------------------------
// tier: 'headliner' (biggest), 'support', or 'dj'. Replace the placeholders with real names when confirmed.
export const LINEUP: { name: string; tier: 'headliner' | 'support' | 'dj'; time: string }[] = [
  { name: 'Headliner to be announced', tier: 'headliner', time: '' },
  { name: 'Special guests', tier: 'support', time: '' },
  { name: 'Resident DJs', tier: 'dj', time: '' },
];
