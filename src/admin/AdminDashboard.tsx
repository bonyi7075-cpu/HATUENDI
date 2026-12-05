import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Activity, CalendarDays, CheckCircle2, CreditCard, DoorOpen, LogOut, Plus, RefreshCw, Ticket, Users, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const API = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');
type User = { id: string; email: string; firstName: string; lastName: string; role: string };
type Venue = { id: string; name: string; city: string; address: string };
type EventItem = { id: string; title: string; slug: string; status: string; startsAt: string; venue: Venue; ticketTypes: { id: string; name: string; priceMinor: number; currency: string; quantityTotal: number; quantitySold: number }[]; _count?: { tickets: number } };
type Summary = { events: number; upcomingEvents: number; orders: number; paidOrders: number; ticketsIssued: number; checkIns: number; revenue: { currency: string; grossMinor: number; commissionMinor: number }[] };
type OrderItem = { id: string; orderNumber: string; status: string; currency: string; totalMinor: number; createdAt: string; customer: { email: string; firstName: string; lastName: string }; items: { quantity: number; ticketType: { name: string; event: { title: string } } }[]; _count: { tickets: number } };
type Payment = { id: string; provider: string; status: string; amountMinor: number; currency: string; createdAt: string; order: { orderNumber: string; customer: { email: string } } };
type AdminUser = { id: string; email: string; firstName: string; lastName: string; role: string; isActive: boolean; createdAt: string };
type AuditEntry = { id: string; actorId: string | null; action: string; entityType: string; entityId: string | null; metadata: unknown; createdAt: string };
type Refund = { id: string; orderId: string; amountMinor: number; currency: string; reason: string; status: string; providerReference: string | null; createdAt: string; order: { orderNumber: string; customer: { email: string } }; payment: { provider: string; status: string } };

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(API + path, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed (' + response.status + ')');
  return data as T;
}
const money = (minor: number, currency: string) => new Intl.NumberFormat('en-KE', { style: 'currency', currency }).format(minor / 100);
const date = (value: string) => new Date(value).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' });

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('Overview');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [staff, setStaff] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [eventForm, setEventForm] = useState({ title: '', slug: '', description: '', startsAt: '', endsAt: '', venueId: '' });
  const [venueForm, setVenueForm] = useState({ name: '', slug: '', address: '', city: 'Nairobi', country: 'Kenya' });
  const [ticketForm, setTicketForm] = useState({ eventId: '', name: 'General admission', currency: 'KES', price: '', quantity: '100' });
  const [scanToken, setScanToken] = useState('');
  const [scanResult, setScanResult] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scannerMessage, setScannerMessage] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const scanningRef = useRef(false);

  const load = useCallback(async (currentUser: User) => {
    setBusy(true); setError('');
    try {
      const role = currentUser.role;
      if (role === 'DOOR_STAFF') {
        setSummary(null); setEvents([]); setVenues([]); setOrders([]); setPayments([]); setRefunds([]);
        return;
      }
      const canEvents = ['SUPER_ADMIN', 'ADMIN', 'EVENT_OPERATIONS'].includes(role);
      const canFinance = ['SUPER_ADMIN', 'ADMIN', 'FINANCE'].includes(role);
      const canOrders = ['SUPER_ADMIN', 'ADMIN', 'FINANCE', 'EVENT_OPERATIONS'].includes(role);
      const canManageUsers = ['SUPER_ADMIN', 'ADMIN'].includes(role);
      const canAudit = ['SUPER_ADMIN', 'ADMIN', 'FINANCE'].includes(role);
      const [s, e, v, o, p, u, a, r] = await Promise.all([
        api<Summary>('/admin/dashboard/summary'),
        canEvents ? api<EventItem[]>('/events/admin') : Promise.resolve([] as EventItem[]),
        canEvents ? api<Venue[]>('/events/admin/venues') : Promise.resolve([] as Venue[]),
        canOrders ? api<{ items: OrderItem[] }>('/admin/orders') : Promise.resolve({ items: [] as OrderItem[] }),
        canFinance ? api<{ items: Payment[] }>('/admin/payments') : Promise.resolve({ items: [] as Payment[] }),
        canManageUsers ? api<AdminUser[]>('/admin/users') : Promise.resolve([] as AdminUser[]),
        canAudit ? api<AuditEntry[]>('/admin/audit-logs') : Promise.resolve([] as AuditEntry[]),
        canFinance ? api<{ items: Refund[] }>('/admin/refunds') : Promise.resolve({ items: [] as Refund[] }),
      ]);
      setSummary(s); setEvents(e); setVenues(v); setOrders(o.items); setPayments(p.items); setStaff(u); setAuditLogs(a); setRefunds(r.items);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load dashboard'); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => {
    api<{ user: User }>('/auth/me').then(result => setUser(result.user)).catch(() => setUser(null));
  }, []);
  useEffect(() => { if (user) { if (user.role === 'DOOR_STAFF') setTab('Check-in'); void load(user); } }, [user, load]);

  async function login(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const result = await api<{ user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      setUser(result.user);
    } catch (e) { setError(e instanceof Error ? e.message : 'Login failed'); }
    finally { setBusy(false); }
  }
  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setUser(null); setSummary(null);
  }
  async function action(path: string, body?: unknown, method = 'POST') {
    setBusy(true); setError(''); setMessage('');
    try {
      await api(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
      setMessage('Saved successfully.'); if (user) await load(user);
    } catch (e) { setError(e instanceof Error ? e.message : 'Action failed'); }
    finally { setBusy(false); }
  }
  async function createEvent(e: FormEvent) {
    e.preventDefault();
    await action('/events/admin', { ...eventForm, startsAt: new Date(eventForm.startsAt).toISOString(), endsAt: new Date(eventForm.endsAt).toISOString() });
    setEventForm({ title: '', slug: '', description: '', startsAt: '', endsAt: '', venueId: '' });
  }
  async function createVenue(e: FormEvent) {
    e.preventDefault(); await action('/events/admin/venues', venueForm);
    setVenueForm({ name: '', slug: '', address: '', city: 'Nairobi', country: 'Kenya' });
  }
  async function createTicket(e: FormEvent) {
    e.preventDefault();
    await action('/events/admin/' + ticketForm.eventId + '/ticket-types', {
      name: ticketForm.name, currency: ticketForm.currency, priceMinor: Math.round(Number(ticketForm.price) * 100), quantityTotal: Number(ticketForm.quantity),
    });
  }

  function stopScanner() {
    scanningRef.current = false;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setScanning(false);
  }

  async function startScanner() {
    type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
    type DetectorConstructor = new (options: { formats: string[] }) => Detector;
    const BarcodeDetector = (window as unknown as { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
    if (!BarcodeDetector) {
      setScannerMessage('This browser does not support built-in QR scanning. Paste the QR token manually below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      streamRef.current = stream;
      if (!videoRef.current) { stopScanner(); return; }
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      const detector = new BarcodeDetector({ formats: ['qr_code'] });
      scanningRef.current = true;
      setScanning(true);
      setScannerMessage('Camera active. Hold the QR code steady inside the frame.');
      const scanFrame = async () => {
        if (!scanningRef.current || !videoRef.current) return;
        try {
          if (videoRef.current.readyState >= 2) {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) {
              setScanToken(codes[0].rawValue);
              setScannerMessage('QR captured. Press Verify and check in.');
              stopScanner();
              return;
            }
          }
        } catch {
          setScannerMessage('Could not read this QR code. Try again or paste the token.');
        }
        if (scanningRef.current) frameRef.current = requestAnimationFrame(() => void scanFrame());
      };
      frameRef.current = requestAnimationFrame(() => void scanFrame());
    } catch {
      setScannerMessage('Camera access failed. Allow camera permission or paste the QR token manually.');
      stopScanner();
    }
  }

  useEffect(() => () => {
    scanningRef.current = false;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  async function checkIn(e: FormEvent) {
    e.preventDefault(); setScanResult('');
    try {
      const result = await api<{ valid: boolean; event: string; checkedInAt: string }>('/tickets/check-in', { method: 'POST', body: JSON.stringify({ token: scanToken.trim() }) });
      setScanResult('VALID — ' + result.event + ' — checked in ' + date(result.checkedInAt)); setScanToken('');
    } catch (e) { setScanResult(e instanceof Error ? e.message : 'Check-in failed'); }
  }

  if (!user) return <main className="min-h-screen bg-[#17152c] text-white grid place-items-center p-6">
    <form onSubmit={login} className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl">
      <a href="/" className="text-sm font-bold tracking-[.35em] text-[#ff7657]">HATUENDI</a>
      <h1 className="mt-8 text-3xl font-bold">Admin sign in</h1>
      <p className="mt-2 text-sm text-white/60">Use your authorised HATUENDI administrator account.</p>
      <label className="mt-7 block text-sm">Email<input className="mt-2 w-full rounded-xl border border-white/15 bg-black/20 p-3 outline-none focus:border-[#ff7657]" type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <label className="mt-4 block text-sm">Password<input className="mt-2 w-full rounded-xl border border-white/15 bg-black/20 p-3 outline-none focus:border-[#ff7657]" type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
      {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
      <button disabled={busy} className="mt-6 w-full rounded-xl bg-[#ff7657] p-3 font-semibold text-[#17152c] disabled:opacity-50">{busy ? 'Signing in…' : 'Sign in'}</button>
      <a href="/" className="mt-5 block text-center text-sm text-white/50 hover:text-white">Back to HATUENDI</a>
    </form>
  </main>;

  const allowed = ['SUPER_ADMIN', 'ADMIN', 'FINANCE', 'EVENT_OPERATIONS', 'DOOR_STAFF'];
  if (!allowed.includes(user.role)) return <main className="min-h-screen bg-[#17152c] p-8 text-white"><h1 className="text-2xl">Access denied</h1><p className="mt-2 text-white/60">Your account does not have HATUENDI dashboard permissions.</p><button onClick={logout} className="mt-6 rounded-lg bg-white/10 px-4 py-2">Sign out</button></main>;

  const nav = [
    { name: 'Overview', icon: Activity, roles: allowed.filter(role => role !== 'DOOR_STAFF') },
    { name: 'Events', icon: CalendarDays, roles: ['SUPER_ADMIN', 'ADMIN', 'EVENT_OPERATIONS'] },
    { name: 'Orders', icon: Ticket, roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE', 'EVENT_OPERATIONS'] },
    { name: 'Payments', icon: CreditCard, roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE'] },
    { name: 'Refunds', icon: Wallet, roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE'] },
    { name: 'Staff', icon: Users, roles: ['SUPER_ADMIN', 'ADMIN'] },
    { name: 'Audit log', icon: Activity, roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE'] },
    { name: 'Venues', icon: DoorOpen, roles: ['SUPER_ADMIN', 'ADMIN', 'EVENT_OPERATIONS'] },
    { name: 'Check-in', icon: CheckCircle2, roles: ['SUPER_ADMIN', 'ADMIN', 'EVENT_OPERATIONS', 'DOOR_STAFF'] },
  ].filter(item => item.roles.includes(user.role));

  return <div className="min-h-screen bg-[#f7f5f0] text-[#211d3a] md:flex">
    <aside className="bg-[#17152c] p-5 text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0">
      <a href="/" className="text-sm font-bold tracking-[.35em] text-[#ff7657]">HATUENDI</a>
      <p className="mt-2 text-xs text-white/45">PLATFORM CONTROL</p>
      <nav className="mt-8 flex gap-2 overflow-x-auto md:flex-col">{nav.map(item => <button key={item.name} onClick={() => setTab(item.name)} className={'flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm ' + (tab === item.name ? 'bg-[#ff7657] font-semibold text-[#17152c]' : 'text-white/65 hover:bg-white/10')}><item.icon size={17}/>{item.name}</button>)}</nav>
      <div className="mt-8 border-t border-white/10 pt-5 md:absolute md:bottom-5 md:left-5 md:right-5">
        <p className="text-sm font-semibold">{user.firstName} {user.lastName}</p><p className="mt-1 text-xs text-white/45">{user.role.replace('_', ' ')}</p>
        <button onClick={logout} className="mt-4 flex items-center gap-2 text-sm text-white/60 hover:text-white"><LogOut size={15}/> Sign out</button>
      </div>
    </aside>
    <main className="min-w-0 flex-1 p-5 md:p-9">
      <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold tracking-[.2em] text-[#e65d43]">HATUENDI / CONTROL ROOM</p><h1 className="mt-2 text-3xl font-bold">{tab}</h1><p className="mt-1 text-sm text-[#68647a]">Manage events, payments and live entry operations.</p></div><button onClick={() => void load(user)} disabled={busy} className="flex items-center gap-2 rounded-xl border border-[#211d3a]/15 bg-white px-4 py-2 text-sm"><RefreshCw size={15} className={busy ? 'animate-spin' : ''}/> Refresh</button></header>
      {error && <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{message}</div>}
      {tab === 'Overview' && <section className="mt-8">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {([
            { label: 'Events', value: summary?.events ?? '—', icon: CalendarDays },
            { label: 'Upcoming', value: summary?.upcomingEvents ?? '—', icon: Activity },
            { label: 'Orders', value: summary?.orders ?? '—', icon: Ticket },
            { label: 'Tickets issued', value: summary?.ticketsIssued ?? '—', icon: Users },
            { label: 'Paid orders', value: summary?.paidOrders ?? '—', icon: Wallet },
            { label: 'Door check-ins', value: summary?.checkIns ?? '—', icon: CheckCircle2 },
          ] as { label: string; value: string | number; icon: LucideIcon }[]).map(({ label, value, icon: Icon }) => <div key={label} className="rounded-2xl border border-[#211d3a]/8 bg-white p-5"><div className="flex items-center justify-between text-sm text-[#68647a]"><span>{label}</span><Icon size={18}/></div><p className="mt-4 text-3xl font-bold">{String(value)}</p></div>)}
        </div>
        <h2 className="mt-8 text-xl font-bold">Sales and commission</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">{(summary?.revenue || []).map(row => <div key={row.currency} className="rounded-2xl bg-white p-5"><p className="text-sm text-[#68647a]">{row.currency} settled orders</p><p className="mt-2 text-2xl font-bold">{money(row.grossMinor,row.currency)}</p><p className="mt-2 text-sm text-[#68647a]">Platform commission: {money(row.commissionMinor,row.currency)}</p></div>)}</div>
      </section>}
      {tab === 'Events' && <section className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl bg-white p-5"><h2 className="font-bold">All events</h2><div className="mt-4 space-y-3">{events.map(event => <div key={event.id} className="rounded-xl border border-[#211d3a]/10 p-4"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold">{event.title}</p><p className="mt-1 text-xs text-[#68647a]">{event.venue?.name} · {date(event.startsAt)}</p><p className="mt-1 text-xs uppercase tracking-wider text-[#e65d43]">{event.status}</p></div><div className="flex flex-wrap gap-2">{event.status === 'DRAFT' && <button onClick={() => void action('/events/admin/' + event.id + '/publish')} className="rounded-lg bg-[#211d3a] px-3 py-2 text-xs text-white">Publish</button>}{['SUPER_ADMIN','ADMIN'].includes(user.role) && !['CANCELLED','COMPLETED'].includes(event.status) && <button onClick={() => void action('/events/admin/' + event.id + '/cancel')} className="rounded-lg border px-3 py-2 text-xs">Cancel</button>}</div></div><p className="mt-3 text-xs text-[#68647a]">{event.ticketTypes?.length || 0} ticket types · {event._count?.tickets || 0} tickets issued</p></div>)}</div></div>
        <div className="space-y-6"><form onSubmit={createEvent} className="rounded-2xl bg-white p-5"><h2 className="font-bold">Create event draft</h2><div className="mt-4 grid gap-3">{[['title','Event title'],['slug','URL slug'],['description','Description']].map(([key,label]) => <label key={key} className="text-xs text-[#68647a]">{label}<input required className="mt-1 w-full rounded-lg border p-2 text-sm text-[#211d3a]" value={eventForm[key as keyof typeof eventForm]} onChange={e => setEventForm({...eventForm,[key]:e.target.value})}/></label>)}<label className="text-xs text-[#68647a]">Venue<select required className="mt-1 w-full rounded-lg border p-2 text-sm text-[#211d3a]" value={eventForm.venueId} onChange={e => setEventForm({...eventForm,venueId:e.target.value})}><option value="">Choose venue</option>{venues.map(v=><option key={v.id} value={v.id}>{v.name} · {v.city}</option>)}</select></label><label className="text-xs text-[#68647a]">Starts<input required type="datetime-local" className="mt-1 w-full rounded-lg border p-2 text-sm text-[#211d3a]" value={eventForm.startsAt} onChange={e => setEventForm({...eventForm,startsAt:e.target.value})}/></label><label className="text-xs text-[#68647a]">Ends<input required type="datetime-local" className="mt-1 w-full rounded-lg border p-2 text-sm text-[#211d3a]" value={eventForm.endsAt} onChange={e => setEventForm({...eventForm,endsAt:e.target.value})}/></label></div><button disabled={busy || !['SUPER_ADMIN','ADMIN'].includes(user.role)} className="mt-4 flex items-center gap-2 rounded-lg bg-[#ff7657] px-4 py-2 text-sm font-semibold disabled:opacity-40"><Plus size={15}/> Save draft</button></form>
        <form onSubmit={createTicket} className="rounded-2xl bg-white p-5"><h2 className="font-bold">Add ticket type</h2><div className="mt-3 grid gap-3"><select required className="rounded-lg border p-2 text-sm" value={ticketForm.eventId} onChange={e=>setTicketForm({...ticketForm,eventId:e.target.value})}><option value="">Select draft event</option>{events.filter(e=>e.status==='DRAFT').map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select><input className="rounded-lg border p-2 text-sm" value={ticketForm.name} onChange={e=>setTicketForm({...ticketForm,name:e.target.value})} placeholder="Ticket name"/><div className="grid grid-cols-3 gap-2"><select className="rounded-lg border p-2 text-sm" value={ticketForm.currency} onChange={e=>setTicketForm({...ticketForm,currency:e.target.value})}><option>KES</option><option>USD</option></select><input required type="number" min="1" step=".01" className="min-w-0 rounded-lg border p-2 text-sm" placeholder="Price" value={ticketForm.price} onChange={e=>setTicketForm({...ticketForm,price:e.target.value})}/><input required type="number" min="1" className="min-w-0 rounded-lg border p-2 text-sm" placeholder="Qty" value={ticketForm.quantity} onChange={e=>setTicketForm({...ticketForm,quantity:e.target.value})}/></div></div><button disabled={busy || !['SUPER_ADMIN','ADMIN'].includes(user.role)} className="mt-4 rounded-lg bg-[#211d3a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Add ticket type</button></form></div>
      </section>}
      {tab === 'Venues' && <section className="mt-8 grid gap-6 lg:grid-cols-2"><div className="rounded-2xl bg-white p-5"><h2 className="font-bold">Venue directory</h2><div className="mt-4 space-y-3">{venues.map(v=><div key={v.id} className="rounded-xl border p-4"><p className="font-semibold">{v.name}</p><p className="mt-1 text-sm text-[#68647a]">{v.address}, {v.city}</p></div>)}</div></div><form onSubmit={createVenue} className="rounded-2xl bg-white p-5"><h2 className="font-bold">Add venue</h2><div className="mt-4 grid gap-3">{[['name','Venue name'],['slug','URL slug'],['address','Street address'],['city','City'],['country','Country']].map(([key,label])=><label key={key} className="text-xs text-[#68647a]">{label}<input required className="mt-1 w-full rounded-lg border p-2 text-sm text-[#211d3a]" value={venueForm[key as keyof typeof venueForm]} onChange={e=>setVenueForm({...venueForm,[key]:e.target.value})}/></label>)}</div><button disabled={busy || !['SUPER_ADMIN','ADMIN'].includes(user.role)} className="mt-4 rounded-lg bg-[#ff7657] px-4 py-2 text-sm font-semibold disabled:opacity-40">Save venue</button></form></section>}
      {tab === 'Orders' && <section className="mt-8 overflow-x-auto rounded-2xl bg-white p-5"><h2 className="font-bold">Recent orders</h2><table className="mt-4 w-full min-w-[760px] text-left text-sm"><thead className="text-xs text-[#68647a]"><tr><th className="p-3">Order</th><th>Customer</th><th>Event / tickets</th><th>Total</th><th>Status</th><th>Created</th></tr></thead><tbody>{orders.map(o=><tr key={o.id} className="border-t"><td className="p-3 font-semibold">{o.orderNumber}</td><td>{o.customer.email}</td><td>{o.items.map(i=>i.ticketType.event.title+' × '+i.quantity).join(', ')}</td><td>{money(o.totalMinor,o.currency)}</td><td>{o.status}</td><td>{date(o.createdAt)}{(o.status==='PAID'||o.status==='PAYMENT_REVIEW') && ['SUPER_ADMIN','ADMIN','FINANCE'].includes(user.role) && <button onClick={()=>{const reason=window.prompt('Reason for full refund?');if(reason)void action('/admin/orders/'+o.id+'/refunds',{reason});}} className="ml-3 text-xs font-semibold text-red-600">Request refund</button>}</td></tr>)}</tbody></table></section>}
      {tab === 'Payments' && <section className="mt-8 overflow-x-auto rounded-2xl bg-white p-5"><h2 className="font-bold">Payment transactions</h2><table className="mt-4 w-full min-w-[680px] text-left text-sm"><thead className="text-xs text-[#68647a]"><tr><th className="p-3">Order</th><th>Customer</th><th>Provider</th><th>Amount</th><th>Status</th><th>Created</th></tr></thead><tbody>{payments.map(p=><tr key={p.id} className="border-t"><td className="p-3 font-semibold">{p.order.orderNumber}</td><td>{p.order.customer.email}</td><td>{p.provider}</td><td>{money(p.amountMinor,p.currency)}</td><td>{p.status}</td><td>{date(p.createdAt)}</td></tr>)}</tbody></table></section>}

      {tab === 'Staff' && <section className="mt-8 overflow-x-auto rounded-2xl bg-white p-5"><h2 className="font-bold">Staff and user access control</h2><p className="mt-1 text-sm text-[#68647a]">Only Super Admins can change roles or deactivate accounts. Super Admin elevation remains a separate bootstrap operation.</p><table className="mt-4 w-full min-w-[700px] text-left text-sm"><thead className="text-xs text-[#68647a]"><tr><th className="p-3">Staff member</th><th>Role</th><th>Active</th><th>Created</th></tr></thead><tbody>{staff.map(member=><tr key={member.id} className="border-t"><td className="p-3"><p className="font-semibold">{member.firstName} {member.lastName}</p><p className="text-xs text-[#68647a]">{member.email}</p></td><td><select disabled={user.role!=='SUPER_ADMIN'} className="rounded-lg border p-2 text-sm disabled:opacity-50" value={member.role} onChange={e=>void action('/admin/users/'+member.id,{role:e.target.value},'PATCH')}><option value="ADMIN">ADMIN</option><option value="FINANCE">FINANCE</option><option value="EVENT_OPERATIONS">EVENT_OPERATIONS</option><option value="DOOR_STAFF">DOOR_STAFF</option><option value="CUSTOMER">CUSTOMER</option></select></td><td><input type="checkbox" checked={member.isActive} disabled={user.role!=='SUPER_ADMIN' || member.id===user.id} onChange={e=>void action('/admin/users/'+member.id,{isActive:e.target.checked},'PATCH')}/></td><td>{date(member.createdAt)}</td></tr>)}</tbody></table>{!staff.length&&<p className="mt-4 text-sm text-[#68647a]">No user accounts are available yet.</p>}</section>}

      {tab === 'Refunds' && <section className="mt-8 overflow-x-auto rounded-2xl bg-white p-5"><h2 className="font-bold">Full refund workflow</h2><p className="mt-1 text-sm text-[#68647a]">Process the refund in the payment provider first. Then record its reference here to complete the accounting and revoke unused tickets.</p><table className="mt-4 w-full min-w-[900px] text-left text-sm"><thead className="text-xs text-[#68647a]"><tr><th className="p-3">Order</th><th>Customer</th><th>Provider</th><th>Amount</th><th>Status</th><th>Reason</th><th>Action</th></tr></thead><tbody>{refunds.map(refund=><tr key={refund.id} className="border-t"><td className="p-3 font-semibold">{refund.order.orderNumber}</td><td>{refund.order.customer.email}</td><td>{refund.payment.provider}</td><td>{money(refund.amountMinor,refund.currency)}</td><td>{refund.status}</td><td className="max-w-xs truncate">{refund.reason}</td><td>{['REQUESTED','PROCESSING'].includes(refund.status)&&user.role!=='ADMIN'&&<div className="flex gap-2"><button onClick={()=>{const reference=window.prompt('Provider refund reference / receipt',refund.providerReference || '');if(reference)void action('/admin/refunds/'+refund.id+'/complete',{providerReference:reference},'PATCH');}} className="rounded-lg bg-[#211d3a] px-3 py-2 text-xs text-white">Confirm refunded</button><button onClick={()=>{const reason=window.prompt('Why is this refund rejected?');if(reason)void action('/admin/refunds/'+refund.id+'/reject',{reason},'PATCH');}} className="rounded-lg border px-3 py-2 text-xs">Reject</button></div>}{refund.providerReference&&<span className="text-xs">{refund.providerReference}</span>}</td></tr>)}</tbody></table>{!refunds.length&&<p className="mt-4 text-sm text-[#68647a]">No refund requests yet.</p>}</section>}
      {tab === 'Audit log' && <section className="mt-8 overflow-x-auto rounded-2xl bg-white p-5"><h2 className="font-bold">Administrative audit trail</h2><table className="mt-4 w-full min-w-[760px] text-left text-sm"><thead className="text-xs text-[#68647a]"><tr><th className="p-3">Time</th><th>Action</th><th>Entity</th><th>Actor ID</th><th>Details</th></tr></thead><tbody>{auditLogs.map(log=><tr key={log.id} className="border-t"><td className="p-3">{date(log.createdAt)}</td><td className="font-semibold">{log.action}</td><td>{log.entityType} {log.entityId||''}</td><td className="text-xs">{log.actorId||'system'}</td><td className="max-w-xs truncate text-xs">{JSON.stringify(log.metadata)}</td></tr>)}</tbody></table>{!auditLogs.length&&<p className="mt-4 text-sm text-[#68647a]">No audit entries recorded yet.</p>}</section>}
      {tab === 'Check-in' && <section className="mt-8 max-w-xl rounded-2xl bg-white p-6"><h2 className="text-xl font-bold">Validate ticket</h2><p className="mt-2 text-sm text-[#68647a]">Use a camera-enabled browser to scan a QR code, or paste its token manually. Online API access is required.</p><div className="mt-5 space-y-3"><video ref={videoRef} muted playsInline className={scanning ? 'w-full rounded-xl bg-black' : 'hidden'} />{scanning ? <button type="button" onClick={stopScanner} className="rounded-xl border px-4 py-2 text-sm">Stop camera</button> : <button type="button" onClick={() => void startScanner()} className="rounded-xl bg-[#ff7657] px-4 py-2 text-sm font-semibold">Start camera scanner</button>}{scannerMessage && <p className="text-sm text-[#68647a]">{scannerMessage}</p>}</div><form onSubmit={checkIn} className="mt-5"><textarea required rows={4} value={scanToken} onChange={e=>setScanToken(e.target.value)} className="w-full rounded-xl border p-3 text-sm" placeholder="Scanned QR token appears here, or paste it manually"/><button disabled={busy} className="mt-3 rounded-xl bg-[#211d3a] px-5 py-3 text-sm font-semibold text-white">Verify and check in</button></form>{scanResult && <p className="mt-4 rounded-xl bg-[#f1eee7] p-4 text-sm font-semibold">{scanResult}</p>}</section>}
    </main>
  </div>;
}
