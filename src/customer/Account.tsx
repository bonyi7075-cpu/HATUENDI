import { FormEvent, useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

const API = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');
type User = { id: string; email: string; firstName: string; lastName: string };
type EventItem = { id: string; title: string; description: string; startsAt: string; venue: { name: string; city: string }; ticketTypes: { id: string; name: string; currency: string; priceMinor: number; quantityTotal: number; quantitySold: number; quantityReserved: number }[] };
type Order = { id: string; orderNumber: string; status: string; totalMinor: number; currency: string; expiresAt: string | null; createdAt: string; items: { quantity: number; ticketType: { name: string; event: { title: string } } }[] };
type Ticket = { id: string; status: string; issuedAt: string; qrToken: string; event: { title: string; startsAt: string; venue: { name: string; city: string } }; orderNumber: string };
async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(API + path, { ...init, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(init.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed (' + response.status + ')');
  return data as T;
}
const money = (minor: number, currency: string) => new Intl.NumberFormat('en-KE', { style: 'currency', currency }).format(minor / 100);
const fmt = (value: string) => new Date(value).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' });

export default function Account() {
  const [user,setUser] = useState<User|null>(null);
  const [mode,setMode] = useState<'login'|'register'|'forgot'|'reset'>('login');
  const [authNotice,setAuthNotice] = useState('');
  const [resetToken,setResetToken] = useState('');
  const [form,setForm] = useState({ email:'', password:'', firstName:'', lastName:'', phone:'' });
  const [events,setEvents] = useState<EventItem[]>([]);
  const [orders,setOrders] = useState<Order[]>([]);
  const [tickets,setTickets] = useState<Ticket[]>([]);
  const [selection,setSelection] = useState<Record<string,number>>({});
  const [phone,setPhone] = useState('');
  const [provider,setProvider] = useState<'DARAJA'|'FLUTTERWAVE'>('DARAJA');
  const [notice,setNotice] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const [e,o,t] = await Promise.all([
        api<EventItem[]>('/events'),
        api<Order[]>('/orders/me'),
        api<Ticket[]>('/tickets/me'),
      ]);
      setEvents(e); setOrders(o); setTickets(t);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to refresh account'); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verificationToken = params.get('verify');
    const passwordToken = params.get('reset');
    if (verificationToken) {
      api('/auth/verify-email',{method:'POST',body:JSON.stringify({token:verificationToken})})
        .then(()=>setAuthNotice('Email verified. You can now sign in.'))
        .catch(err=>setAuthNotice(err instanceof Error?err.message:'Unable to verify email'));
      window.history.replaceState({},'',window.location.pathname);
    }
    if (passwordToken) {
      setResetToken(passwordToken); setMode('reset');
      window.history.replaceState({},'',window.location.pathname);
    }
    api<{user:User}>('/auth/me').then(x=>setUser(x.user)).catch(()=>setUser(null));
  }, []);
  useEffect(() => { if(user) void refresh(); }, [user,refresh]);

  async function authenticate(e:FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setAuthNotice('');
    try {
      if (mode === 'forgot') {
        await api('/auth/password/forgot',{method:'POST',body:JSON.stringify({email:form.email})});
        setAuthNotice('If an account exists for that email, a password reset link will be sent.');
        return;
      }
      if (mode === 'reset') {
        await api('/auth/password/reset',{method:'POST',body:JSON.stringify({token:resetToken,password:form.password})});
        setAuthNotice('Your password has been changed. Please sign in with your new password.');
        setForm({...form,password:''}); setMode('login');
        return;
      }
      if (mode === 'register') {
        await api('/auth/register',{method:'POST',body:JSON.stringify(form)});
        setAuthNotice('Account created. Check your email for a verification link before signing in.');
        setMode('login');
        return;
      }
      const result = await api<{user:User}>('/auth/login',{method:'POST',body:JSON.stringify({email:form.email,password:form.password})});
      setUser(result.user);
    } catch(err) { setError(err instanceof Error ? err.message : 'Unable to continue'); }
    finally { setBusy(false); }
  }
  async function resendVerification() {
    setBusy(true); setError('');
    try {
      await api('/auth/resend-verification',{method:'POST',body:JSON.stringify({email:form.email})});
      setAuthNotice('If your account needs verification, a new link will be sent.');
    } catch(err) { setError(err instanceof Error?err.message:'Unable to resend verification'); }
    finally { setBusy(false); }
  }
  async function buy(event:EventItem) {
    const items = event.ticketTypes.filter(t=>(selection[t.id]||0)>0).map(t=>({ticketTypeId:t.id,quantity:selection[t.id]}));
    if(!items.length){setError('Choose at least one ticket.');return;}
    const selectedTypes = event.ticketTypes.filter(t => (selection[t.id] || 0) > 0);
    const currencies = new Set(selectedTypes.map(t => t.currency));
    if (currencies.size !== 1) { setError('Choose tickets in one currency per order.'); return; }
    if (provider === 'DARAJA' && currencies.values().next().value !== 'KES') { setError('M-Pesa checkout is only available for KES tickets. Choose card checkout.'); return; }
    setBusy(true);setError('');setNotice('');
    let orderId: string | null = null;
    try {
      const order=await api<Order>('/orders',{method:'POST',body:JSON.stringify({items})});
      orderId = order.id;
      const payment=await api<{provider:string;status:string;checkoutUrl?:string;customerMessage?:string}>('/orders/'+order.id+'/payments',{
        method:'POST',body:JSON.stringify(provider==='DARAJA'?{provider,phoneNumber:phone}:{provider,customerName:user?.firstName+' '+user?.lastName}),
      });
      setNotice(payment.checkoutUrl ? 'Your secure card checkout is opening.' : (payment.customerMessage || 'Payment request sent. Complete the prompt on your phone.'));
      if(payment.checkoutUrl) window.location.assign(payment.checkoutUrl);
      else await refresh();
    } catch(err) {
      if (orderId) await api('/orders/'+orderId+'/cancel',{method:'POST'}).catch(()=>undefined);
      setError(err instanceof Error ? err.message : 'Unable to start checkout');
    }
    finally { setBusy(false); }
  }
  async function logout() { await api('/auth/logout',{method:'POST'}).catch(()=>undefined);setUser(null);setOrders([]);setTickets([]); }
  async function cancelOrder(id:string) {
    try { await api('/orders/'+id+'/cancel',{method:'POST'});setNotice('Order cancelled and reserved inventory released.');await refresh(); }
    catch(err){setError(err instanceof Error?err.message:'Unable to cancel order');}
  }

  if(!user) return <main className="min-h-screen bg-[#17152c] px-5 py-12 text-white">
    <div className="mx-auto max-w-md"><a href="/" className="text-sm font-bold tracking-[.35em] text-[#ff7657]">HATUENDI</a>
      <form onSubmit={authenticate} className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-7">
        <h1 className="text-3xl font-bold">{mode==='login'?'Welcome back':'Create your account'}</h1><p className="mt-2 text-sm text-white/60">Manage your bookings and event tickets.</p>
        {mode==='register'&&<div className="mt-6 grid grid-cols-2 gap-3"><input required placeholder="First name" className="rounded-xl bg-black/20 p-3" value={form.firstName} onChange={e=>setForm({...form,firstName:e.target.value})}/><input required placeholder="Last name" className="rounded-xl bg-black/20 p-3" value={form.lastName} onChange={e=>setForm({...form,lastName:e.target.value})}/></div>}
        {mode!=='reset'&&<input required type="email" placeholder="Email address" className="mt-4 w-full rounded-xl bg-black/20 p-3" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/>}
        {mode!=='forgot'&&<input required minLength={10} type="password" placeholder={mode==='reset'?'New password (10+ characters)':'Password (10+ characters)'} className="mt-3 w-full rounded-xl bg-black/20 p-3" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>}
        {mode==='register'&&<input placeholder="Phone (optional)" className="mt-3 w-full rounded-xl bg-black/20 p-3" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/>}
        {error&&<p className="mt-4 text-sm text-red-300">{error}</p>}
        {authNotice&&<p className="mt-4 text-sm text-emerald-300">{authNotice}</p>}
        <button disabled={busy} className="mt-5 w-full rounded-xl bg-[#ff7657] p-3 font-semibold text-[#17152c]">{busy?'Please wait…':mode==='login'?'Sign in':mode==='register'?'Create account':mode==='forgot'?'Send reset link':'Change password'}</button>
        {mode==='login'&&<><button type="button" onClick={()=>setMode('forgot')} className="mt-3 w-full text-sm text-white/60">Forgot your password?</button><button type="button" disabled={busy||!form.email} onClick={()=>void resendVerification()} className="mt-2 w-full text-sm text-white/60">Resend verification email</button></>}
        {mode!=='login'&&<button type="button" onClick={()=>{setMode('login');setError('');setAuthNotice('');}} className="mt-4 w-full text-sm text-white/60">Back to sign in</button>}
        {mode==='login'&&<button type="button" onClick={()=>setMode('register')} className="mt-4 w-full text-sm text-white/60">New to HATUENDI? Create an account</button>}
      </form><a href="/" className="mt-5 block text-center text-sm text-white/50">Back to HATUENDI</a>
    </div>
  </main>;

  return <main className="min-h-screen bg-[#f7f5f0] px-5 py-8 text-[#211d3a] md:px-10">
    <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4"><div><a href="/" className="text-sm font-bold tracking-[.35em] text-[#e65d43]">HATUENDI</a><h1 className="mt-3 text-3xl font-bold">Your account</h1><p className="mt-1 text-sm text-[#68647a]">Welcome, {user.firstName}.</p></div><div className="flex gap-2"><button onClick={()=>void refresh()} className="rounded-xl border bg-white px-4 py-2 text-sm">Refresh</button><button onClick={logout} className="rounded-xl bg-[#211d3a] px-4 py-2 text-sm text-white">Sign out</button></div></header>
    <div className="mx-auto mt-8 max-w-6xl">{error&&<p className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{notice&&<p className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
      <section><h2 className="text-xl font-bold">Upcoming events</h2><div className="mt-4 grid gap-4 md:grid-cols-2">{events.filter(e=>new Date(e.startsAt)>new Date()).map(event=><article key={event.id} className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-widest text-[#e65d43]">{event.venue.city} · {fmt(event.startsAt)}</p><h3 className="mt-2 text-xl font-bold">{event.title}</h3><p className="mt-2 text-sm text-[#68647a]">{event.description}</p><p className="mt-2 text-sm font-semibold">{event.venue.name}</p><div className="mt-4 space-y-3">{event.ticketTypes.map(t=><div key={t.id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"><div><p className="font-semibold">{t.name}</p><p className="text-sm text-[#68647a]">{money(t.priceMinor,t.currency)} · {Math.max(0,t.quantityTotal-t.quantitySold-t.quantityReserved)} left</p></div><input aria-label={'Quantity for '+t.name} type="number" min="0" max="10" className="w-20 rounded-lg border p-2" value={selection[t.id]||0} onChange={e=>setSelection({...selection,[t.id]:Math.min(10,Math.max(0,Number(e.target.value)))})}/></div>)}</div><div className="mt-4 flex flex-wrap gap-2"><select className="min-w-0 flex-1 rounded-lg border p-2 text-sm" value={provider} onChange={e=>setProvider(e.target.value as 'DARAJA'|'FLUTTERWAVE')}><option value="DARAJA" disabled={event.ticketTypes.some(t => (selection[t.id] || 0) > 0 && t.currency !== 'KES')}>M-Pesa (KES)</option><option value="FLUTTERWAVE">Card / Flutterwave</option></select><button disabled={busy} onClick={()=>void buy(event)} className="rounded-lg bg-[#ff7657] px-4 py-2 text-sm font-semibold">Continue to payment</button></div>{provider==='DARAJA'&&<input placeholder="M-Pesa number e.g. 2547XXXXXXXX" className="mt-3 w-full rounded-lg border p-2 text-sm" value={phone} onChange={e=>setPhone(e.target.value)}/>}</article>)}</div>{!events.length&&<p className="mt-3 text-sm text-[#68647a]">No published events are available yet.</p>}</section>
      <section className="mt-10"><h2 className="text-xl font-bold">Your tickets</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{tickets.map(ticket=><article key={ticket.id} className="rounded-2xl bg-white p-5 text-center shadow-sm"><p className="text-xs font-bold uppercase tracking-widest text-[#e65d43]">{ticket.status}</p><h3 className="mt-2 text-lg font-bold">{ticket.event.title}</h3><p className="mt-1 text-sm text-[#68647a]">{ticket.event.venue.name} · {fmt(ticket.event.startsAt)}</p><div className="mx-auto mt-4 w-fit rounded-xl border p-3"><QRCodeSVG value={ticket.qrToken} size={176} level="M" marginSize={3} title={'Ticket QR code for '+ticket.event.title}/></div><p className="mt-3 text-xs text-[#68647a]">Order {ticket.orderNumber}</p><button onClick={()=>navigator.clipboard.writeText(ticket.qrToken)} className="mt-3 text-xs font-semibold text-[#e65d43]">Copy secure ticket code</button></article>)}</div>{!tickets.length&&<p className="mt-3 text-sm text-[#68647a]">Tickets appear here after your payment is verified.</p>}</section>
      <section className="mt-10"><h2 className="text-xl font-bold">Orders</h2><div className="mt-4 space-y-3">{orders.map(order=><article key={order.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5"><div><p className="font-bold">{order.orderNumber} <span className="ml-2 text-xs font-medium uppercase text-[#e65d43]">{order.status}</span></p><p className="mt-1 text-sm text-[#68647a]">{order.items.map(i=>i.ticketType.event.title+' × '+i.quantity).join(', ')}</p><p className="mt-1 text-xs text-[#68647a]">{fmt(order.createdAt)}</p></div><div className="text-right"><p className="font-bold">{money(order.totalMinor,order.currency)}</p>{order.status==='PENDING'&&<button onClick={()=>void cancelOrder(order.id)} className="mt-2 text-xs font-semibold text-red-600">Cancel reservation</button>}</div></article>)}</div>{!orders.length&&<p className="mt-3 text-sm text-[#68647a]">You have no orders yet.</p>}</section>
    </div>
  </main>;
}
