import React, { useState } from 'react';
import { Activity, ArrowUpRight, BarChart3, CheckCircle2, CircleDashed, Compass, LockKeyhole, RadioTower, ShieldCheck, Ticket, Wallet } from 'lucide-react';
import { API_BASE } from '../site/siteConfig';

type Session = { accessToken: string; user: { firstName: string; lastName: string; email: string } };
type Organisation = { id: string; displayName: string; status: string; countryCode: string; memberships?: Array<{ role: string }> };
type Dashboard = {
  organisation: { displayName: string; status: string; countryCode: string };
  membershipRole: string;
  eventCounts: { total: number; drafts: number; awaitingApproval: number; approved: number; published: number; rejected: number };
  salesByCurrency: Record<'KES' | 'USD', { grossMinor: number; platformCommissionMinor: number; organiserNetMinor: number; paidOrders: number }>;
  events: Array<{ id: string; title: string; status: string; startsAt: string; city: string; currency: 'KES' | 'USD'; inventory: { total: number; available: number; soldOrReserved: number }; sales: { grossMinor: number; ticketsSold: number; paidOrders: number } }>;
};

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  if (!API_BASE) throw new Error('The HATUENDI API is not configured yet.');
  const response = await fetch(API_BASE + path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body.message;
    throw new Error(Array.isArray(message) ? message.join(', ') : message || `Request failed (${response.status}).`);
  }
  return body as T;
}

const money = (minor: number, currency: 'KES' | 'USD') => new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(currency === 'KES' ? minor : minor / 100);

const ModuleCard: React.FC<{ icon: React.ElementType; name: string; copy: string; status: string; ready?: boolean }> = ({ icon: Icon, name, copy, status, ready }) => (
  <article className="surface rounded-3xl p-6">
    <div className="flex items-start justify-between gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/10 text-accent"><Icon className="h-5 w-5" /></span>
      <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${ready ? 'bg-accent/10 text-accent' : 'bg-white/5 text-muted'}`}>{status}</span>
    </div>
    <h3 className="mt-5 font-display text-xl font-bold">{name}</h3>
    <p className="mt-2 text-sm leading-6 text-muted">{copy}</p>
  </article>
);

export const PlatformExperience: React.FC = () => {
  const [insiderEmail, setInsiderEmail] = useState('');
  const [workspaceMode, setWorkspaceMode] = useState<'organiser' | 'admin'>('organiser');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [organisationId, setOrganisationId] = useState('');
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [eventId, setEventId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice(''); setDashboard(null);
    try {
      const auth = await request<Session>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      setSession(auth);
      if (workspaceMode === 'organiser') {
        const rows = await request<Organisation[]>('/organisations/mine', {}, auth.accessToken);
        setOrganisations(rows);
        if (rows[0]) {
          setOrganisationId(rows[0].id);
          const data = await request<Dashboard>(`/organisations/${encodeURIComponent(rows[0].id)}/dashboard`, {}, auth.accessToken);
          setDashboard(data);
        }
        setNotice(rows.length ? 'Your organisation workspace is ready.' : 'No organisation is linked to this account yet.');
      } else {
        setNotice('Signed in. Administrator permissions are checked by the server when you publish an event.');
      }
    } catch (reason) { setSession(null); setError(reason instanceof Error ? reason.message : 'Sign-in failed.'); }
    finally { setBusy(false); }
  };

  const loadOrganisation = async (id: string) => {
    setOrganisationId(id); setDashboard(null); setError(''); setBusy(true);
    try { setDashboard(await request<Dashboard>(`/organisations/${encodeURIComponent(id)}/dashboard`, {}, session?.accessToken)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load dashboard.'); }
    finally { setBusy(false); }
  };

  const publishEvent = async (event: React.FormEvent) => {
    event.preventDefault(); if (!session || !eventId.trim()) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await request<{ message?: string }>(`/admin/events/${encodeURIComponent(eventId.trim())}/publish`, { method: 'POST' }, session.accessToken);
      setNotice(result.message || 'Publish request accepted by the API.');
      setEventId('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Publishing failed.'); }
    finally { setBusy(false); }
  };

  return (
    <>
      <section id="insider" className="border-y border-line bg-panel/40">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
            <div>
              <p className="eyebrow">HATUENDI Insider</p>
              <h2 className="mt-4 max-w-xl font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Be closer to the moments that matter.</h2>
              <p className="mt-5 max-w-xl leading-7 text-muted">A home for early announcements, culture picks and experiences worth travelling for. Insider subscriptions are planned; we will not collect your email until the service is connected.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#discover" className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-bold text-on-accent">Explore events <ArrowUpRight className="h-4 w-4" /></a>
                <span className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm text-muted"><CircleDashed className="h-4 w-4 text-accent" /> Insider sign-up in development</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="surface rounded-3xl p-5"><Compass className="h-6 w-6 text-accent" /><p className="mt-8 font-display text-xl font-bold">Discover</p><p className="mt-2 text-sm text-muted">Find experiences across cities and cultures.</p></div>
              <div className="surface mt-8 rounded-3xl p-5"><Ticket className="h-6 w-6 text-accent" /><p className="mt-8 font-display text-xl font-bold">Your Pass</p><p className="mt-2 text-sm text-muted">Keep your bookings and ticket history together.</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="organise" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="max-w-3xl">
            <p className="eyebrow">HATUENDI for creators</p>
            <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Your event. Your audience. One command centre.</h2>
            <p className="mt-5 text-lg leading-8 text-muted">Manage your organisation's event pipeline, ticket inventory and verified sales reporting. Sign in to load live data from your HATUENDI organiser account.</p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ModuleCard icon={Activity} name="Event pipeline" copy="Track drafts, approvals and published events." status="API connected" ready />
            <ModuleCard icon={BarChart3} name="Sales insights" copy="View paid orders, ticket sales and revenue by currency." status="API connected" ready />
            <ModuleCard icon={Wallet} name="Settlements" copy="Commission and organiser net are reported; payout execution is not exposed in this dashboard API." status="Partial" />
            <ModuleCard icon={RadioTower} name="Gate operations" copy="Staff scanning and offline admission need a dedicated gate workflow integration." status="Integration pending" />
          </div>

          <div className="mt-8 overflow-hidden rounded-3xl border border-line bg-panel">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line p-6">
              <div><p className="eyebrow">Organiser workspace</p><h3 className="mt-2 font-display text-2xl font-bold">Live performance</h3></div>
              <span className="rounded-full border border-line px-3 py-1 text-xs text-muted">Protected API · sign-in required</span>
            </div>
            {!API_BASE ? <p className="p-6 text-sm text-muted">Connect the HATUENDI API using VITE_API_BASE_URL to enable this workspace.</p> : !session || workspaceMode !== 'organiser' ? (
              <div className="grid gap-8 p-6 lg:grid-cols-[.8fr_1.2fr]">
                <div><LockKeyhole className="h-7 w-7 text-accent" /><h4 className="mt-4 font-display text-xl font-bold">Sign in to your account</h4><p className="mt-2 text-sm leading-6 text-muted">Your organisation data is private and loaded only after the API confirms your membership.</p></div>
                <form onSubmit={signIn} className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-muted sm:col-span-2">Email<input required type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink" /></label>
                  <label className="text-xs font-semibold text-muted sm:col-span-2">Password<input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink" /></label>
                  <button disabled={busy} className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-on-accent disabled:opacity-50 sm:col-span-2">{busy ? 'Signing in…' : 'Open organiser workspace'}</button>
                </form>
              </div>
            ) : (
              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><p className="text-sm text-muted">Signed in as {session.user.email}</p><h4 className="mt-1 font-display text-xl font-bold">{dashboard?.organisation.displayName || 'Select an organisation'}</h4></div>
                  <button onClick={() => { setSession(null); setDashboard(null); setOrganisations([]); }} className="rounded-full border border-line px-4 py-2 text-xs font-semibold">Sign out</button>
                </div>
                {organisations.length > 1 && <label className="mt-5 block max-w-md text-xs font-semibold text-muted">Organisation<select value={organisationId} onChange={e => loadOrganisation(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-3 py-3 text-sm text-ink">{organisations.map(org => <option key={org.id} value={org.id}>{org.displayName}</option>)}</select></label>}
                {busy && <p className="mt-6 text-sm text-muted">Loading live organisation data…</p>}
                {dashboard && <>
                  <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {Object.entries({ 'Total events': dashboard.eventCounts.total, 'Awaiting approval': dashboard.eventCounts.awaitingApproval, 'Published': dashboard.eventCounts.published, 'Drafts': dashboard.eventCounts.drafts }).map(([label, value]) => <div key={label} className="rounded-2xl border border-line bg-bg p-4"><p className="text-xs text-muted">{label}</p><p className="mt-2 font-display text-3xl font-bold tabular-nums">{value}</p></div>)}
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {(['KES', 'USD'] as const).map(currency => <div key={currency} className="rounded-2xl border border-line bg-bg p-4"><p className="text-xs text-muted">{currency} gross sales</p><p className="mt-2 font-display text-2xl font-bold">{money(dashboard.salesByCurrency[currency].grossMinor, currency)}</p><p className="mt-2 text-xs text-muted">Platform commission {money(dashboard.salesByCurrency[currency].platformCommissionMinor, currency)} · Organiser net {money(dashboard.salesByCurrency[currency].organiserNetMinor, currency)}</p></div>)}
                  </div>
                  <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="text-xs text-muted"><tr><th className="pb-3">Event</th><th className="pb-3">Status</th><th className="pb-3">City</th><th className="pb-3">Tickets sold</th><th className="pb-3">Available</th></tr></thead><tbody>{dashboard.events.map(event => <tr key={event.id} className="border-t border-line"><td className="py-4 pr-4 font-semibold">{event.title}</td><td className="py-4 pr-4">{event.status}</td><td className="py-4 pr-4">{event.city}</td><td className="py-4 pr-4 tabular-nums">{event.sales.ticketsSold}</td><td className="py-4 tabular-nums">{event.inventory.available}</td></tr>)}</tbody></table></div>
                </>}
                {!dashboard && !busy && <p className="mt-6 text-sm text-muted">{organisations.length ? 'Choose an organisation to view its dashboard.' : 'This account has no active organisation membership yet.'}</p>}
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="control" className="border-y border-line bg-panel/40">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
            <div><p className="eyebrow">Platform operations</p><h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">The control room.</h2><p className="mt-5 leading-7 text-muted">Publishing is restricted to authorised HATUENDI administrators. The API remains the authority for permissions and event status.</p></div>
            <div className="rounded-3xl border border-line bg-panel p-6 sm:p-8">
              <div className="flex items-center gap-3"><ShieldCheck className="h-6 w-6 text-accent" /><div><p className="eyebrow">Administrator access</p><h3 className="mt-1 font-display text-2xl font-bold">Publish approved events</h3></div></div>
              {!API_BASE ? <p className="mt-6 text-sm text-muted">Connect the API to enable administrator actions.</p> : !session || workspaceMode !== 'admin' ? (
                <form onSubmit={signIn} className="mt-6 grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-muted sm:col-span-2">Administrator email<input required type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink" /></label>
                  <label className="text-xs font-semibold text-muted sm:col-span-2">Password<input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink" /></label>
                  <button type="button" onClick={() => { setWorkspaceMode('admin'); setSession(null); setNotice(''); setError(''); }} className="rounded-full border border-line px-5 py-3 text-sm font-semibold">Use admin sign-in</button>
                  <button disabled={busy} className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-on-accent disabled:opacity-50">{busy ? 'Signing in…' : 'Sign in'}</button>
                </form>
              ) : (
                <form onSubmit={publishEvent} className="mt-6 space-y-3">
                  <p className="text-sm text-muted">Signed in as {session.user.email}. Enter the ID of an event already approved by HATUENDI. The server will reject accounts without administrator privileges.</p>
                  <label className="block text-xs font-semibold text-muted">Approved event ID<input required value={eventId} onChange={e => setEventId(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink" placeholder="Paste event ID" /></label>
                  <div className="flex flex-wrap gap-3"><button disabled={busy} className="rounded-full bg-accent px-6 py-3 text-sm font-bold text-on-accent disabled:opacity-50">{busy ? 'Submitting…' : 'Publish event'}</button><button type="button" onClick={() => { setSession(null); setWorkspaceMode('organiser'); setNotice(''); }} className="rounded-full border border-line px-5 py-3 text-sm">Sign out</button></div>
                </form>
              )}
              {notice && <p role="status" className="mt-4 rounded-xl border border-accent/20 bg-accent/5 p-3 text-sm text-accent">{notice}</p>}
              {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
            </div>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <ModuleCard icon={ShieldCheck} name="Event governance" copy="Server-side admin guard protects event publishing." status="API connected" ready />
            <ModuleCard icon={BarChart3} name="Platform insights" copy="Organisation sales insights are available to members; global admin analytics are not yet exposed by the API." status="Partial" />
            <ModuleCard icon={RadioTower} name="Gate command" copy="QR validation exists in the API; staff assignment, scanner UI and offline sync are separate integrations." status="Integration pending" />
          </div>
        </div>
      </section>
    </>
  );
};
