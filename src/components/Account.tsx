import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, LogOut, MapPin, Ticket, UserRound } from 'lucide-react';
import { API_BASE } from '../site/siteConfig';
import { TicketQr } from './TicketQr';

type User = { id: string; email: string; firstName: string; lastName: string };
type EventItem = {
  id: string; slug: string; title: string; description: string; startsAt: string; currency: 'KES' | 'USD';
  venue: { name: string; city: string };
  artists: { artist: { name: string } }[];
  ticketTypes: { id: string; name: string; description?: string; priceMinor: number; quantity: number; soldQuantity: number; isActive: boolean }[];
};
type TicketItem = { id: string; ticketCode: string; status: string; qrToken: string; event: { title: string; startsAt: string; venue: { name: string; city: string } }; ticketType: { name: string } };
type Order = { reference: string; status: string; totalMinor: number; currency: string; tickets: { ticketCode: string; status: string }[] };

const field = 'mt-2 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/20';
const button = 'rounded-full bg-accent px-6 py-3 font-semibold text-on-accent transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50';
const money = (minor: number, currency: string) => new Intl.NumberFormat('en-KE', { style: 'currency', currency, maximumFractionDigits: 2 }).format(minor / 100);
const dateTime = (value: string) => new Date(value).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' });

async function api<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  if (!API_BASE) throw new Error('The HATUENDI ticketing API is not configured.');
  const response = await fetch(API_BASE + path, {
    ...options, credentials: 'include',
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    throw new Error(message || 'The request could not be completed.');
  }
  return data as T;
}

export const VerifyEmail: React.FC = () => {
  const [message, setMessage] = useState('Verifying your email address…');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token');
    if (!token) { setMessage('This verification link is incomplete.'); setFailed(true); return; }
    api<{ message: string }>('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
      .then(result => setMessage(result.message)).catch(error => { setMessage(error.message); setFailed(true); });
  }, []);
  return <main className="min-h-screen bg-bg px-6 py-24"><div className="mx-auto max-w-lg rounded-3xl bg-white p-8 shadow-xl">
    <h1 className="font-display text-3xl font-bold text-ink">Email verification</h1><p className="mt-4 text-muted">{message}</p>
    <a href="/account" className="mt-7 inline-block font-semibold text-accent-text">{failed ? 'Go to sign in' : 'Continue to HATUENDI'}</a>
  </div></main>;
};

export const Account: React.FC = () => {
  const [accessToken, setAccessToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const selectedSlug = new URLSearchParams(window.location.search).get('event');
  const checkoutReference = new URLSearchParams(window.location.search).get('reference');
  const selectedEvent = useMemo(() => events.find(event => event.slug === selectedSlug), [events, selectedSlug]);

  const loadEvents = useCallback(async () => {
    if (!API_BASE) return;
    setEvents(await api<EventItem[]>('/public/events'));
  }, []);
  const refreshSession = useCallback(async () => {
    try {
      const pair = await api<{ accessToken: string; user: User }>('/auth/web/refresh', { method: 'POST' });
      setAccessToken(pair.accessToken); setUser(pair.user); return pair.accessToken;
    } catch { setAccessToken(''); setUser(null); return ''; }
  }, []);
  const loadPrivateData = useCallback(async (token: string) => {
    if (token) setTickets(await api<TicketItem[]>('/tickets/mine', {}, token));
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadEvents(), refreshSession()]).then(async ([, token]) => {
      if (token) await loadPrivateData(token);
      if (active) setLoading(false);
    }).catch(err => { if (active) { setError(err.message); setLoading(false); } });
    return () => { active = false; };
  }, [loadEvents, refreshSession, loadPrivateData]);

  useEffect(() => {
    if (!checkoutReference || !accessToken) return;
    api<Order>('/payments/orders/' + encodeURIComponent(checkoutReference), {}, accessToken)
      .then(setOrder).catch(err => setError(err.message));
  }, [checkoutReference, accessToken]);

  const submitAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const form = new FormData(event.currentTarget);
    try {
      if (mode === 'register') {
        await api('/auth/register', { method: 'POST', body: JSON.stringify({
          firstName: form.get('firstName'), lastName: form.get('lastName'), email: form.get('email'), password: form.get('password'),
        }) });
        setNotice('Account created. Check your inbox for the verification link, then sign in.');
        setMode('login');
      } else {
        const pair = await api<{ accessToken: string; user: User }>('/auth/web/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
        setAccessToken(pair.accessToken); setUser(pair.user); await loadPrivateData(pair.accessToken);
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to continue.'); }
    finally { setBusy(false); }
  };

  const resendVerification = async (email: string) => {
    setBusy(true); setError(''); setNotice('');
    try { const result = await api<{ message: string }>('/auth/resend-verification', { method: 'POST', body: JSON.stringify({ email }) }); setNotice(result.message); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to resend verification.'); }
    finally { setBusy(false); }
  };
  const signOut = async () => {
    await api('/auth/web/logout', { method: 'POST' }).catch(() => undefined);
    setAccessToken(''); setUser(null); setTickets([]);
  };
  const startCheckout = async () => {
    if (!selectedEvent || !accessToken) { setError('Sign in to continue to checkout.'); return; }
    const items = Object.entries(selected).filter(([, quantity]) => quantity > 0).map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));
    if (!items.length) { setError('Choose at least one ticket category.'); return; }
    setBusy(true); setError('');
    try {
      const checkout = await api<{ checkoutUrl: string }>('/payments/orders', { method: 'POST', body: JSON.stringify({ items }) }, accessToken);
      window.location.assign(checkout.checkoutUrl);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to start checkout.'); setBusy(false); }
  };

  if (!API_BASE) return <main className="min-h-screen bg-bg px-6 py-24"><div className="mx-auto max-w-xl rounded-3xl bg-white p-8"><h1 className="font-display text-3xl font-bold">Ticketing is not connected yet</h1><p className="mt-3 text-muted">Configure the HATUENDI API URL before account and ticket checkout can be used.</p><a href="/" className="mt-6 inline-block font-semibold text-accent-text">Back to HATUENDI</a></div></main>;

  return <main className="min-h-screen bg-bg px-5 py-10 sm:px-8 sm:py-16"><div className="mx-auto max-w-5xl">
    <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> Back to HATUENDI</a>
    <div className="mt-8 flex flex-wrap items-end justify-between gap-4"><div><p className="font-semibold text-accent-text">HATUENDI account</p><h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Your nights, sorted.</h1></div>
      {user && <button onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink"><LogOut className="h-4 w-4" /> Sign out</button>}</div>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="mt-6 rounded-xl border border-teal-300 bg-teal-50 px-4 py-3 text-sm text-teal-900">{notice}</p>}
    {loading ? <p className="mt-12 text-muted">Loading your HATUENDI account…</p> : !user ? (
      <div className="mt-10 grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
        <section className="rounded-3xl bg-ink p-8 text-white"><UserRound className="h-9 w-9 text-sun" /><h2 className="mt-6 font-display text-3xl font-bold">Be part of the night.</h2><p className="mt-3 leading-relaxed text-white/75">Create an account to check out securely, keep your tickets together and move through the gate faster.</p>
          <div className="mt-8 flex gap-2"><button onClick={() => setMode('login')} className={mode === 'login' ? 'rounded-full bg-white px-5 py-2 font-semibold text-ink' : 'rounded-full border border-white/30 px-5 py-2'}>Sign in</button><button onClick={() => setMode('register')} className={mode === 'register' ? 'rounded-full bg-white px-5 py-2 font-semibold text-ink' : 'rounded-full border border-white/30 px-5 py-2'}>Create account</button></div>
        </section>
        <form onSubmit={submitAuth} className="rounded-3xl bg-white p-8 shadow-[0_20px_60px_-40px_rgba(30,27,75,.5)]">
          <h2 className="font-display text-2xl font-bold text-ink">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          {mode === 'register' && <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-ink">First name<input name="firstName" required className={field} /></label><label className="text-sm font-semibold text-ink">Last name<input name="lastName" required className={field} /></label></div>}
          <label className="mt-5 block text-sm font-semibold text-ink">Email address<input name="email" type="email" required autoComplete="email" className={field} /></label>
          <label className="mt-5 block text-sm font-semibold text-ink">Password<input name="password" type="password" required minLength={mode === 'register' ? 12 : 1} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className={field} /></label>
          <button disabled={busy} className={button + ' mt-7 w-full'}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          {mode === 'login' && <div className="mt-4 flex flex-wrap gap-4"><button type="button" disabled={busy} onClick={() => { const email = window.prompt('Enter your account email'); if (email) void resendVerification(email); }} className="text-sm font-semibold text-accent-text">Resend verification email</button><button type="button" disabled={busy} onClick={async () => { const email = window.prompt('Enter your account email'); if (!email) return; setBusy(true); setError(''); setNotice(''); try { const result = await api<{ message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }); setNotice(result.message); } catch (err) { setError(err instanceof Error ? err.message : 'Unable to request a password reset.'); } finally { setBusy(false); } }} className="text-sm font-semibold text-accent-text">Forgot password?</button></div>}
        </form>
      </div>
    ) : (
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-3xl bg-white p-7 shadow-sm"><p className="text-sm font-semibold text-accent-text">Signed in as</p><h2 className="mt-2 font-display text-2xl font-bold text-ink">{user.firstName} {user.lastName}</h2><p className="mt-1 text-muted">{user.email}</p>
          <div className="mt-8 flex items-center justify-between"><h3 className="font-display text-xl font-bold text-ink">Your tickets</h3><Ticket className="h-5 w-5 text-accent-text" /></div>
          {tickets.length === 0 ? <p className="mt-4 text-sm text-muted">Your tickets appear here after successful payment.</p> : <ul className="mt-4 space-y-3">{tickets.map(ticket => <li key={ticket.id} className="rounded-2xl border border-line p-4"><div className="flex items-center justify-between gap-3"><strong className="text-ink">{ticket.event.title}</strong><span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-bold text-teal">{ticket.status}</span></div><p className="mt-1 text-sm text-muted">{ticket.ticketType.name} · {dateTime(ticket.event.startsAt)}</p><p className="mt-3 font-mono text-sm font-bold tracking-wider text-ink">{ticket.ticketCode}</p><details className="mt-2"><summary className="cursor-pointer text-xs font-semibold text-accent-text">Show ticket QR for gate entry</summary><div className="mt-3"><TicketQr payload={ticket.qrToken} /></div><p className="mt-2 break-all rounded-lg bg-panel p-3 font-mono text-xs text-ink">{ticket.qrToken}</p><button type="button" onClick={() => navigator.clipboard.writeText(ticket.qrToken)} className="mt-2 text-xs font-semibold text-accent-text">Copy gate payload</button></details></li>)}</ul>}
        </section>
        <section className="rounded-3xl bg-white p-7 shadow-sm"><div className="flex items-center justify-between"><h3 className="font-display text-xl font-bold text-ink">Find your next event</h3><CalendarDays className="h-5 w-5 text-accent-text" /></div>
          {selectedEvent ? <div className="mt-5"><h4 className="font-display text-2xl font-bold text-ink">{selectedEvent.title}</h4><p className="mt-2 flex items-center gap-2 text-sm text-muted"><MapPin className="h-4 w-4" />{selectedEvent.venue.name}, {selectedEvent.venue.city}</p><p className="mt-1 flex items-center gap-2 text-sm text-muted"><Clock className="h-4 w-4" />{dateTime(selectedEvent.startsAt)}</p><p className="mt-4 text-sm leading-relaxed text-muted">{selectedEvent.description}</p>
            <div className="mt-6 space-y-3">{selectedEvent.ticketTypes.filter(type => type.isActive).map(type => { const remaining = Math.max(0, type.quantity - type.soldQuantity); return <div key={type.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3"><div><strong className="text-ink">{type.name}</strong><p className="text-sm text-muted">{money(type.priceMinor, selectedEvent.currency)} · {remaining} left</p></div><select aria-label={type.name + ' quantity'} className="rounded-lg border border-line bg-bg px-3 py-2" value={selected[type.id] || 0} onChange={e => setSelected(prev => ({ ...prev, [type.id]: Number(e.target.value) }))}><option value={0}>0</option>{Array.from({ length: Math.min(10, remaining) }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}</select></div>; })}</div>
            <button disabled={busy} onClick={startCheckout} className={button + ' mt-6 w-full'}>{busy ? 'Preparing checkout…' : 'Continue to secure checkout'}</button><a href="/account" className="mt-4 inline-block text-sm font-semibold text-accent-text">Browse all events</a>
          </div> : <ul className="mt-5 space-y-3">{events.map(event => <li key={event.id} className="rounded-2xl border border-line p-4"><h4 className="font-display text-lg font-bold text-ink">{event.title}</h4><p className="mt-1 text-sm text-muted">{dateTime(event.startsAt)} · {event.venue.name}, {event.venue.city}</p><a href={'/account?event=' + encodeURIComponent(event.slug)} className="mt-3 inline-block text-sm font-bold text-accent-text">Choose tickets →</a></li>)}</ul>}
        </section>
      </div>
    )}
    {order && <section className="mt-8 rounded-3xl bg-white p-7"><div className="flex items-center gap-3"><CheckCircle2 className="h-6 w-6 text-teal" /><h3 className="font-display text-xl font-bold text-ink">Order status: {order.status}</h3></div><p className="mt-2 text-sm text-muted">Reference {order.reference} · {money(order.totalMinor, order.currency)}</p><p className="mt-3 text-sm text-muted">Tickets appear in your wallet after the payment provider confirms the transaction.</p></section>}
  </div></main>;
};


export const ResetPassword: React.FC = () => {
  const [token] = useState(() => new URLSearchParams(window.location.search).get('token') || '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') || '');
    const confirmation = String(form.get('confirmation') || '');
    if (password !== confirmation) { setMessage('The passwords do not match.'); setFailed(true); return; }
    setBusy(true); setMessage(''); setFailed(false);
    try {
      const result = await api<{ message: string }>('/auth/reset-password', {
        method: 'POST', body: JSON.stringify({ token, newPassword: password }),
      });
      setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to reset your password.');
      setFailed(true);
    } finally { setBusy(false); }
  };
  return <main className="min-h-screen bg-bg px-6 py-24"><div className="mx-auto max-w-lg rounded-3xl bg-white p-8 shadow-xl">
    <h1 className="font-display text-3xl font-bold text-ink">Reset your password</h1>
    {!token ? <p className="mt-4 text-sm text-red-700">This password reset link is incomplete. Request a new link from sign in.</p> : message ? <p role={failed ? 'alert' : 'status'} className="mt-4 text-sm text-muted">{message}</p> : <form onSubmit={submit} className="mt-6 space-y-5">
      <label className="block text-sm font-semibold text-ink">New password<input name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" required className={field} /></label>
      <label className="block text-sm font-semibold text-ink">Confirm new password<input name="confirmation" type="password" minLength={12} maxLength={128} autoComplete="new-password" required className={field} /></label>
      <button disabled={busy} className={button + ' w-full'}>{busy ? 'Updating password…' : 'Update password'}</button>
    </form>}
    <a href="/account" className="mt-7 inline-block font-semibold text-accent-text">Return to sign in</a>
  </div></main>;
};
