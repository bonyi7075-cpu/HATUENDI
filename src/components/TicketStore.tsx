import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock3, LockKeyhole, LogIn, Mail, Ticket, UserPlus } from 'lucide-react';
import { API_BASE } from '../site/siteConfig';
import { Reveal } from '../site/effects';

type ApiEvent = {
  id: string;
  title: string;
  description: string;
  venueName: string;
  city: string;
  startsAt: string;
  timezone: string;
  currency: 'KES' | 'USD';
};
type Category = {
  id: string;
  name: string;
  description?: string | null;
  priceMinor: number;
  currency: 'KES' | 'USD';
  availableQuantity: number;
  maxPerOrder: number;
  salesStartAt?: string | null;
  salesEndAt?: string | null;
};
type TicketOrder = {
  reference: string;
  status: string;
  totalMinor: number;
  currency: 'KES' | 'USD';
  expiresAt: string;
  createdAt?: string;
  items?: Array<{ quantity: number; category?: { name: string; event?: { title: string; startsAt: string; venueName: string; city: string } } }>;
  tickets?: Array<{ ticketCode: string; status: string }>;
};
type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: { firstName: string; lastName: string; email: string };
};

const money = (amount: number, currency: 'KES' | 'USD') =>
  new Intl.NumberFormat('en-KE', { style: 'currency', currency, maximumFractionDigits: currency === 'KES' ? 0 : 2 })
    .format(currency === 'KES' ? amount : amount / 100);

async function api<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  if (!API_BASE) throw new Error('Ticket sales are not connected yet. Please check back soon.');
  const response = await fetch(API_BASE + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload.message;
    const failure = new Error(Array.isArray(message) ? message.join(', ') : message || 'Something went wrong. Please try again.') as Error & { status?: number };
    failure.status = response.status;
    throw failure;
  }
  return payload as T;
}

export const TicketStore: React.FC = () => {
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [eventId, setEventId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [auth, setAuth] = useState<AuthResponse | null>(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', attendeeName: '', phone: '' });
  const [orderReference, setOrderReference] = useState('');
  const [order, setOrder] = useState<TicketOrder | null>(null);
  const [orders, setOrders] = useState<TicketOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);

  const selectedCategory = categories.find(category => category.id === categoryId);
  const selectedEvent = events.find(event => event.id === eventId);
  const maximum = selectedCategory ? Math.min(20, selectedCategory.maxPerOrder, selectedCategory.availableQuantity) : 1;
  const total = selectedCategory ? selectedCategory.priceMinor * quantity : 0;

  useEffect(() => {
    if (!API_BASE) return;
    const savedOrder = window.sessionStorage.getItem('hatuendi:lastOrderReference');
    if (savedOrder) setOrderReference(savedOrder);
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token') || params.get('verifyToken');
    if (token) {
      setLoading(true);
      api<{ message: string }>('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
        .then(result => { setVerified(true); setMessage(result.message); })
        .catch(reason => setError(reason instanceof Error ? reason.message : 'Email verification failed.'))
        .finally(() => setLoading(false));
      window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
    }
    api<ApiEvent[]>('/events/upcoming')
      .then(data => {
        setEvents(data);
        if (data[0]) setEventId(data[0].id);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : 'Could not load events.'));
  }, []);

  useEffect(() => {
    if (!eventId || !API_BASE) { setCategories([]); return; }
    setCategoryId('');
    api<Category[]>(`/events/${encodeURIComponent(eventId)}/ticket-categories`)
      .then(data => setCategories(data))
      .catch(reason => setError(reason instanceof Error ? reason.message : 'Could not load ticket categories.'));
  }, [eventId]);

  useEffect(() => {
    if (selectedCategory && quantity > maximum) setQuantity(Math.max(1, maximum));
  }, [selectedCategory, maximum, quantity]);

  const setField = (key: keyof typeof form, value: string) => setForm(current => ({ ...current, [key]: value }));
  const authenticatedApi = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    if (!auth) throw new Error('Sign in to continue.');
    try {
      return await api<T>(path, init, auth.accessToken);
    } catch (reason) {
      const status = reason && typeof reason === 'object' && 'status' in reason
        ? (reason as { status?: number }).status
        : undefined;
      if (status !== 401 || !auth.refreshToken) throw reason;
      const renewed = await api<AuthResponse>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ token: auth.refreshToken }),
      });
      setAuth(renewed);
      return api<T>(path, init, renewed.accessToken);
    }
  };

  const signOut = async () => {
    if (auth?.refreshToken) {
      try {
        await api<{ message: string }>('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ token: auth.refreshToken }),
        });
      } catch {
        // Local sign-out still completes if the API session has already expired.
      }
    }
    setAuth(null);
    setOrder(null);
    setOrders([]);
    setMessage('You have signed out.');
  };
  const clearNotices = () => { setError(''); setMessage(''); };

  const submitAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    clearNotices();
    setLoading(true);
    try {
      if (authMode === 'register') {
        const result = await api<{ message: string }>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ firstName: form.firstName, lastName: form.lastName, email: form.email, password: form.password }),
        });
        setMessage(result.message + ' Open the verification link in that email, then sign in here.');
        setAuthMode('login');
      } else {
        const result = await api<AuthResponse>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: form.email, password: form.password }),
        });
        setAuth(result);
        setForm(current => ({ ...current, firstName: result.user.firstName, lastName: result.user.lastName, attendeeName: `${result.user.firstName} ${result.user.lastName}` }));
        setMessage(`Signed in as ${result.user.email}.`);
        try {
          const history = await api<TicketOrder[]>('/ticket-orders', {}, result.accessToken);
          setOrders(history);
        } catch (historyError) {
          setError(historyError instanceof Error ? historyError.message : 'Could not load order history.');
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const reserveAndPay = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!auth || !selectedCategory) return;
    clearNotices();
    setLoading(true);
    try {
      const reserved = await authenticatedApi<{ orderReference: string; totalMinor: number; currency: 'KES' | 'USD'; expiresAt: string }>(
        '/ticket-orders',
        { method: 'POST', body: JSON.stringify({ categoryId: selectedCategory.id, quantity, buyerEmail: auth.user.email, buyerPhone: form.phone, attendeeName: form.attendeeName }) },
      );
      setOrderReference(reserved.orderReference);
      window.sessionStorage.setItem('hatuendi:lastOrderReference', reserved.orderReference);
      const payment = await authenticatedApi<{ checkoutUrl: string }>(
        `/ticket-orders/${encodeURIComponent(reserved.orderReference)}/payments`,
        { method: 'POST' },
      );
      window.location.assign(payment.checkoutUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not start checkout.');
    } finally {
      setLoading(false);
    }
  };

  const findOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!auth || !orderReference.trim()) return;
    clearNotices();
    setLoading(true);
    try {
      const result = await authenticatedApi<TicketOrder>(`/ticket-orders/${encodeURIComponent(orderReference.trim())}`);
      setOrder(result);
      setOrders(current => [result, ...current.filter(item => item.reference !== result.reference)]);
      setMessage(`Order ${result.reference} status: ${result.status}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Order not found.');
    } finally {
      setLoading(false);
    }
  };

  const eventLabel = useMemo(() => selectedEvent
    ? `${selectedEvent.title} · ${new Date(selectedEvent.startsAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: selectedEvent.timezone || 'Africa/Nairobi' })}`
    : '', [selectedEvent]);

  return (
    <section id="ticket-store" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <Reveal>
          <div className="flex items-center gap-3 text-accent-text"><Ticket className="h-6 w-6" /><p className="font-semibold">HATUENDI Tickets · official ticketing</p></div>
          <h2 className="mt-3 max-w-3xl font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Your tickets. All in one place.</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">Choose an announced event, complete secure checkout and return here to track your bookings and issued tickets. Tickets are issued only after payment is confirmed.</p>
        </Reveal>

        {!API_BASE && <p className="mt-8 rounded-2xl border border-line bg-white p-5 text-muted">Online ticketing is being connected. Ticket sales will appear here when the HATUENDI API is deployed and configured.</p>}
        {error && <p role="alert" className="mt-6 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
        {message && <p role="status" className="mt-6 rounded-xl border border-teal-300 bg-teal-50 p-4 text-sm text-teal-900">{message}</p>}
        {verified && <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-teal-800"><CheckCircle2 className="h-5 w-5" />Email verification complete. You can now sign in.</p>}

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_.9fr]">
          <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
            <h3 className="font-display text-2xl font-bold text-ink">Choose your tickets</h3>
            {events.length === 0 ? (
              <p className="mt-5 rounded-xl bg-panel p-4 text-sm text-muted">No events are currently published for ticket sales. Please check again soon.</p>
            ) : (
              <form className="mt-6 space-y-5" onSubmit={reserveAndPay}>
                <label className="block text-sm font-semibold text-ink">Event
                  <select value={eventId} onChange={e => setEventId(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 font-normal" required>
                    {events.map(event => <option key={event.id} value={event.id}>{event.title} — {event.city}</option>)}
                  </select>
                </label>
                <p className="text-sm text-muted">{eventLabel}{selectedEvent ? ` · ${selectedEvent.venueName}, ${selectedEvent.city}` : ''}</p>
                <label className="block text-sm font-semibold text-ink">Ticket type
                  <select value={categoryId} onChange={e => setCategoryId(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 font-normal" required>
                    <option value="">Select a ticket type</option>
                    {categories.map(category => <option key={category.id} value={category.id} disabled={category.availableQuantity < 1}>{category.name} — {money(category.priceMinor, category.currency)} ({category.availableQuantity} left)</option>)}
                  </select>
                </label>
                {selectedCategory?.description && <p className="text-sm text-muted">{selectedCategory.description}</p>}
                <label className="block text-sm font-semibold text-ink">Attendee name<input required minLength={2} maxLength={200} value={form.attendeeName} onChange={e => setField('attendeeName', e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-3 py-3 font-normal" /></label>
                <label className="block text-sm font-semibold text-ink">Mobile number<input required type="tel" minLength={7} maxLength={30} placeholder="+254 7XX XXX XXX" value={form.phone} onChange={e => setField('phone', e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-3 py-3 font-normal" /></label>
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="ticket-quantity" className="text-sm font-semibold text-ink">Quantity</label>
                  <input id="ticket-quantity" type="number" min="1" max={maximum} value={quantity} onChange={e => setQuantity(Math.max(1, Math.min(maximum, Number(e.target.value) || 1)))} className="w-24 rounded-xl border border-line bg-bg px-3 py-2 text-center" />
                </div>
                <div className="flex items-center justify-between rounded-xl bg-panel p-4">
                  <span className="font-semibold text-ink">Total</span>
                  <span className="font-display text-2xl font-extrabold text-ink">{selectedCategory ? money(total, selectedCategory.currency) : '—'}</span>
                </div>
                {!auth && <p className="text-sm text-muted">Sign in on the right to reserve tickets and continue to checkout.</p>}
                <button disabled={!auth || !selectedCategory || selectedCategory.availableQuantity < 1 || loading} className="flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-4 font-bold text-on-accent transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50">
                  {loading ? 'Please wait…' : 'Reserve and continue to payment'} <ArrowRight className="h-5 w-5" />
                </button>
                <p className="text-xs leading-relaxed text-muted">Reservations are held for 15 minutes. Tickets are issued only after the payment provider confirms a successful payment.</p>
              </form>
            )}
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-2xl font-bold text-ink">{auth ? 'Your account' : authMode === 'login' ? 'Welcome back' : 'Create an account'}</h3>
                {auth ? <CheckCircle2 className="h-6 w-6 text-teal" /> : authMode === 'login' ? <LogIn className="h-6 w-6 text-accent-text" /> : <UserPlus className="h-6 w-6 text-accent-text" />}
              </div>
              {auth ? (
                <div className="mt-5 space-y-4">
                  <p className="text-muted">Signed in as <strong className="text-ink">{auth.user.firstName} {auth.user.lastName}</strong><br />{auth.user.email}</p>
                  <button type="button" onClick={() => { void signOut(); }} className="rounded-full border border-line px-5 py-2 text-sm font-semibold text-ink hover:bg-panel">Sign out</button>
                </div>
              ) : (
                <>
                  <div className="mt-5 grid grid-cols-2 rounded-full bg-panel p-1">
                    <button type="button" onClick={() => { setAuthMode('login'); clearNotices(); }} className={`rounded-full px-4 py-2 text-sm font-semibold ${authMode === 'login' ? 'bg-white text-ink shadow-sm' : 'text-muted'}`}>Sign in</button>
                    <button type="button" onClick={() => { setAuthMode('register'); clearNotices(); }} className={`rounded-full px-4 py-2 text-sm font-semibold ${authMode === 'register' ? 'bg-white text-ink shadow-sm' : 'text-muted'}`}>Create account</button>
                  </div>
                  <form className="mt-5 space-y-4" onSubmit={submitAuth}>
                    {authMode === 'register' && (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="text-sm font-semibold text-ink">First name<input required minLength={1} maxLength={100} value={form.firstName} onChange={e => setField('firstName', e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-3 py-3 font-normal" /></label>
                        <label className="text-sm font-semibold text-ink">Last name<input required minLength={1} maxLength={100} value={form.lastName} onChange={e => setField('lastName', e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-3 py-3 font-normal" /></label>
                      </div>
                    )}
                    <label className="block text-sm font-semibold text-ink">Email address<input required type="email" maxLength={320} autoComplete="email" value={form.email} onChange={e => setField('email', e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-3 py-3 font-normal" /></label>
                    <label className="block text-sm font-semibold text-ink">Password<input required type="password" minLength={authMode === 'register' ? 12 : 1} maxLength={128} autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} value={form.password} onChange={e => setField('password', e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-3 py-3 font-normal" />{authMode === 'register' && <span className="mt-1 block text-xs font-normal text-muted">Use at least 12 characters.</span>}</label>
                    <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 font-semibold text-white hover:bg-ink/90 disabled:opacity-50">{loading ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight className="h-4 w-4" /></button>
                  </form>
                  <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />Your password is processed by HATUENDI's secure authentication service and is never stored by this page.</p>
                </>
              )}
            </div>

            {auth && (
              <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
                <h3 className="font-display text-xl font-bold text-ink">Find an order</h3>
                <p className="mt-2 text-sm text-muted">After checkout, use your order reference to view its status and issued ticket codes.</p>
                {orders.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {orders.map(item => (
                      <li key={item.reference} className="flex items-center justify-between gap-3 rounded-xl bg-panel p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{item.items?.[0]?.category?.event?.title || item.reference}</p>
                          <p className="text-xs text-muted">{item.reference} · {item.status.replaceAll('_', ' ')} · {money(item.totalMinor, item.currency)}</p>
                        </div>
                        <button type="button" onClick={() => setOrderReference(item.reference)} className="shrink-0 rounded-full bg-white px-3 py-2 text-xs font-semibold text-ink">Select</button>
                      </li>
                    ))}
                  </ul>
                )}
                <form onSubmit={findOrder} className="mt-4 flex gap-2">
                  <input aria-label="Order reference" placeholder="e.g. HT..." value={orderReference} onChange={e => setOrderReference(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-3 text-sm" required />
                  <button disabled={loading} className="rounded-xl bg-accent px-4 py-3 text-sm font-bold text-on-accent">Find</button>
                </form>
                {order && (
                  <div className="mt-5 rounded-2xl bg-panel p-4">
                    <div className="flex items-center justify-between gap-2"><strong className="text-ink">{order.reference}</strong><span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-ink">{order.status.replaceAll('_', ' ')}</span></div>
                    <p className="mt-2 text-sm text-muted">{money(order.totalMinor, order.currency)} · {order.items?.map(item => `${item.quantity} × ${item.category?.name || 'Ticket'}`).join(', ')}</p>
                    {order.status === 'PENDING_PAYMENT' && <p className="mt-2 flex items-center gap-2 text-xs text-muted"><Clock3 className="h-4 w-4" />Reservation expires {new Date(order.expiresAt).toLocaleString('en-KE')}.</p>}
                    {order.tickets?.map((ticket, index) => <div key={ticket.ticketCode} className="mt-3 rounded-xl bg-white p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Ticket {index + 1} · {ticket.status}</p><p className="mt-1 break-all font-mono text-sm font-bold text-ink">{ticket.ticketCode}</p></div>)}
                    {order.status === 'PAID' && !order.tickets?.length && <p className="mt-2 text-sm text-muted">Payment received. Ticket issuance is being finalised; refresh this order shortly.</p>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <p className="mt-8 text-center text-xs text-muted"><Mail className="mr-1 inline h-3.5 w-3.5" />Account verification is required before purchasing. Flutterwave securely processes card and supported mobile-money payments.</p>
      </div>
    </section>
  );
};
