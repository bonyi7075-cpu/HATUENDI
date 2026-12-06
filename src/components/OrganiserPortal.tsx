import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Building2, CalendarDays, CheckCircle2, ClipboardList, LogOut, ShieldCheck, Wallet } from 'lucide-react';
import { API_BASE } from '../site/siteConfig';

type User = { id: string; email: string; firstName: string; lastName: string };
type Organisation = { id: string; displayName: string; legalName: string; status: string; countryCode: string; verificationCases?: { id: string; status: string; documentScanStatus: string; submittedAt: string; reviewNotes?: string }[] };
type OrgEvent = { id: string; title: string; slug: string; status: string; startsAt: string; endsAt: string; ticketTypes: { id: string; name: string; priceMinor: number; quantity: number; soldQuantity: number }[] };
type Summary = { paidOrders: number; salesByCurrency: { currency: string; paidOrders: number; grossSalesMinor: number; commissionMinor: number; organiserNetMinor: number }[]; validTickets: number; usedTickets: number };
type Ops = { readiness: { requiredTasks: number; completedTasks: number; completionPercent: number }; incidents: { open: number; highPriority: number }; attendance: { issuedTickets: number; checkedIn: number; remaining: number }; activeStaff: number };
type Task = { id: string; title: string; category: string; status: string; isRequired: boolean };
type Incident = { id: string; summary: string; severity: string; status: string; escalationRequired: boolean };
type Member = { user: { id: string; email: string; firstName: string; lastName: string }; role: string };
type RunItem = { id: string; sequence: number; title: string; startsAt: string; endsAt: string; status: string };
type StaffItem = { id: string; role: string; zoneName?: string; user: { email: string; firstName: string; lastName: string } };
type ZoneItem = { id: string; name: string; capacity: number };
const field = 'mt-2 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/20';
const button = 'rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent disabled:opacity-50';
const api = async <T,>(path: string, options: RequestInit = {}, token?: string): Promise<T> => {
  if (!API_BASE) throw new Error('HATUENDI API is not configured.');
  const response = await fetch(API_BASE + path, { ...options, credentials: 'include', headers: {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers,
  }});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Request failed.');
  return data as T;
};
const cash = (minor: number, currency = 'KES') => new Intl.NumberFormat('en-KE', { style: 'currency', currency }).format(minor / 100);
const date = (value: string) => new Date(value).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' });

export const OrganiserPortal: React.FC = () => {
  const [token, setToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [organisationDetails, setOrganisationDetails] = useState<Organisation | null>(null);
  const [organisationId, setOrganisationId] = useState('');
  const [events, setEvents] = useState<OrgEvent[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [ops, setOps] = useState<Ops | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [runOfShow, setRunOfShow] = useState<RunItem[]>([]);
  const [staff, setStaff] = useState<StaffItem[]>([]);
  const [zones, setZones] = useState<ZoneItem[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOrganisations = useCallback(async (access: string) => {
    const data = await api<Organisation[]>('/organisations/mine', {}, access);
    setOrganisations(data);
    setOrganisationId(current => current || data[0]?.id || '');
  }, []);

  const loadOrgData = useCallback(async (access: string, id: string) => {
    const [orgEvents, finance, batches, details, orgMembers] = await Promise.all([
      api<OrgEvent[]>(`/organisations/${id}/events`, {}, access),
      api<Summary>(`/organisations/${id}/finance/summary`, {}, access),
      api<any[]>(`/organisations/${id}/settlements`, {}, access),
      api<Organisation>(`/organisations/${id}`, {}, access),
      api<Member[]>(`/organisations/${id}/members`, {}, access),
    ]);
    setEvents(orgEvents); setSummary(finance); setSettlements(batches); setOrganisationDetails(details); setMembers(orgMembers);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const pair = await api<{ accessToken: string; user: User }>('/auth/web/refresh', { method: 'POST' });
      setToken(pair.accessToken); setUser(pair.user);
      await loadOrganisations(pair.accessToken);
    } catch { setToken(''); setUser(null); }
  }, [loadOrganisations]);

  useEffect(() => { void refresh().finally(() => setBusy(false)); }, [refresh]);
  useEffect(() => { if (token && organisationId) void loadOrgData(token, organisationId).catch(err => setError(err.message)); }, [token, organisationId, loadOrgData]);
  useEffect(() => {
    if (!token || !selectedEvent) { setOps(null); setTasks([]); setIncidents([]); return; }
    Promise.all([
      api<Ops>(`/events/${selectedEvent}/operations`, {}, token),
      api<Task[]>(`/events/${selectedEvent}/readiness`, {}, token),
      api<Incident[]>(`/events/${selectedEvent}/incidents`, {}, token),
      api<RunItem[]>(`/events/${selectedEvent}/run-of-show`, {}, token),
      api<StaffItem[]>(`/events/${selectedEvent}/staff`, {}, token),
      api<ZoneItem[]>(`/events/${selectedEvent}/zones`, {}, token),
    ]).then(([dashboard, readiness, reports, schedule, assignedStaff, eventZones]) => { setOps(dashboard); setTasks(readiness); setIncidents(reports); setRunOfShow(schedule); setStaff(assignedStaff); setZones(eventZones); })
      .catch(err => setError(err.message));
  }, [token, selectedEvent]);

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const pair = await api<{ accessToken: string; user: User }>('/auth/web/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
      setToken(pair.accessToken); setUser(pair.user); await loadOrganisations(pair.accessToken);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to sign in.'); }
    finally { setBusy(false); }
  };
  const signOut = async () => { await api('/auth/web/logout', { method: 'POST' }).catch(() => undefined); setToken(''); setUser(null); setOrganisations([]); setOrganisationId(''); };

  const createOrganisation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const org = await api<Organisation>('/organisations', { method: 'POST', body: JSON.stringify({
        legalName: form.get('legalName'), displayName: form.get('displayName'),
        registrationNumber: form.get('registrationNumber'), countryCode: form.get('countryCode') || 'KE',
      }) }, token);
      await loadOrganisations(token); setOrganisationId(org.id); setNotice('Organisation created. Complete private document verification before creating events.');
      formElement.reset();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to create organisation.'); }
    finally { setBusy(false); }
  };

  const submitVerificationDocuments = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!organisationId) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const registration = form.get('registrationDocument');
    const supporting = form.getAll('supportingDocuments').filter((item): item is File => item instanceof File && item.size > 0);
    if (!(registration instanceof File) || registration.size < 1) { setError('Choose the organisation registration document.'); return; }
    if (supporting.length > 10) { setError('You can upload at most 10 supporting documents.'); return; }
    const allFiles = [registration, ...supporting];
    if (allFiles.some(file => file.size > 10 * 1024 * 1024)) { setError('Each document must be 10 MB or smaller.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      const upload = async (file: File) => {
        const signed = await api<{ storageKey: string; uploadUrl: string; requiredHeaders: Record<string,string> }>(`/organisations/${organisationId}/verification/upload-url`, {
          method: 'POST', body: JSON.stringify({ fileName: file.name, contentType: file.type, sizeBytes: file.size }),
        }, token);
        const response = await fetch(signed.uploadUrl, { method: 'PUT', headers: signed.requiredHeaders, body: file });
        if (!response.ok) throw new Error('A verification document failed to upload to private storage.');
        return signed.storageKey;
      };
      const keys = await Promise.all(allFiles.map(upload));
      await api(`/organisations/${organisationId}/verification`, {
        method: 'POST', body: JSON.stringify({ registrationDocumentKey: keys[0], supportingDocumentKeys: keys.slice(1) }),
      }, token);
      await loadOrganisations(token); await loadOrgData(token, organisationId);
      setNotice('Documents uploaded to private storage. The malware scanner must mark them CLEAN before HATUENDI administrators can review the organisation.');
      formElement.reset();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to submit verification documents.'); }
    finally { setBusy(false); }
  };

  const createEvent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!organisationId) return;
    setBusy(true); setError(''); setNotice('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const artists = String(form.get('artists') || '').split(',').map(name => name.trim()).filter(Boolean).map(name => ({ name }));
    try {
      await api(`/organisations/${organisationId}/events`, { method: 'POST', body: JSON.stringify({
        title: form.get('title'), description: form.get('description'),
        startsAt: new Date(String(form.get('startsAt'))).toISOString(), endsAt: new Date(String(form.get('endsAt'))).toISOString(),
        timezone: form.get('timezone') || 'Africa/Nairobi', currency: form.get('currency'),
        venue: { name: form.get('venueName'), address: form.get('venueAddress'), city: form.get('city'), countryCode: 'KE', capacity: Number(form.get('capacity')) || undefined },
        artists,
        ticketTypes: [{ name: form.get('ticketName'), priceMinor: Math.round(Number(form.get('price')) * 100), quantity: Number(form.get('quantity')), maxPerOrder: Number(form.get('maxPerOrder')) || 10 }],
      }) }, token);
      await loadOrgData(token, organisationId); setNotice('Event draft created. Review the details and submit it for HATUENDI approval.');
      formElement.reset();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to create event.'); }
    finally { setBusy(false); }
  };

  const submitEvent = async (eventId: string) => {
    setBusy(true); setError('');
    try { await api(`/events/${eventId}/submit`, { method: 'POST' }, token); await loadOrgData(token, organisationId); setNotice('Event submitted for HATUENDI review. Only HATUENDI administrators can publish it.'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to submit event.'); }
    finally { setBusy(false); }
  };

  const createTask = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!selectedEvent) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement); setBusy(true); setError('');
    try {
      await api(`/events/${selectedEvent}/readiness`, { method: 'POST', body: JSON.stringify({ category: form.get('category'), title: form.get('title'), description: form.get('description'), isRequired: true }) }, token);
      const list = await api<Task[]>(`/events/${selectedEvent}/readiness`, {}, token); setTasks(list); setNotice('Readiness task added.');
      formElement.reset();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to add task.'); }
    finally { setBusy(false); }
  };

  const updateTask = async (task: Task, status: string) => {
    try {
      await api(`/events/${selectedEvent}/readiness/${task.id}`, { method: 'PATCH', body: JSON.stringify({ status }) }, token);
      setTasks(await api<Task[]>(`/events/${selectedEvent}/readiness`, {}, token));
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update task.'); }
  };

  const createRunOfShow = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!selectedEvent) return;
    const formElement = event.currentTarget; const form = new FormData(formElement); setBusy(true); setError('');
    try {
      await api(`/events/${selectedEvent}/run-of-show`, { method: 'POST', body: JSON.stringify({
        sequence: Number(form.get('sequence')), title: form.get('title'), description: form.get('description'),
        startsAt: new Date(String(form.get('startsAt'))).toISOString(), endsAt: new Date(String(form.get('endsAt'))).toISOString(),
        assignedToUserId: form.get('assignedToUserId') || undefined,
      }) }, token);
      setRunOfShow(await api<RunItem[]>(`/events/${selectedEvent}/run-of-show`, {}, token)); formElement.reset(); setNotice('Run-of-show item added.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to add schedule item.'); }
    finally { setBusy(false); }
  };

  const updateRunItem = async (item: RunItem, status: string) => {
    try {
      await api(`/events/${selectedEvent}/run-of-show/${item.id}`, { method: 'PATCH', body: JSON.stringify({ status }) }, token);
      setRunOfShow(await api<RunItem[]>(`/events/${selectedEvent}/run-of-show`, {}, token));
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update schedule item.'); }
  };

  const assignStaff = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!selectedEvent) return;
    const formElement = event.currentTarget; const form = new FormData(formElement); setBusy(true); setError('');
    try {
      await api(`/events/${selectedEvent}/staff`, { method: 'POST', body: JSON.stringify({
        userId: form.get('userId'), role: form.get('role'), zoneName: form.get('zoneName') || undefined,
      }) }, token);
      setStaff(await api<StaffItem[]>(`/events/${selectedEvent}/staff`, {}, token)); formElement.reset(); setNotice('Event staff assignment saved.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to assign event staff.'); }
    finally { setBusy(false); }
  };

  const revokeStaff = async (assignmentId: string) => {
    try {
      await api(`/events/${selectedEvent}/staff/${assignmentId}/revoke`, { method: 'POST' }, token);
      setStaff(await api<StaffItem[]>(`/events/${selectedEvent}/staff`, {}, token));
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to revoke staff assignment.'); }
  };

  const reportIncident = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!selectedEvent) return;
    const formElement = event.currentTarget; const form = new FormData(formElement); setBusy(true); setError('');
    try {
      await api(`/events/${selectedEvent}/incidents`, { method: 'POST', body: JSON.stringify({
        category: form.get('category'), severity: form.get('severity'), summary: form.get('summary'),
        description: form.get('description'), location: form.get('location') || undefined,
      }) }, token);
      setIncidents(await api<Incident[]>(`/events/${selectedEvent}/incidents`, {}, token)); formElement.reset(); setNotice('Incident recorded. Follow your event escalation and emergency procedures.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to report incident.'); }
    finally { setBusy(false); }
  };

  const createZone = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!selectedEvent) return;
    const formElement = event.currentTarget; const form = new FormData(formElement); setBusy(true); setError('');
    try {
      await api(`/events/${selectedEvent}/zones`, { method: 'POST', body: JSON.stringify({
        name: form.get('name'), capacity: Number(form.get('capacity')), description: form.get('description') || undefined,
      }) }, token);
      setZones(await api<ZoneItem[]>(`/events/${selectedEvent}/zones`, {}, token)); formElement.reset(); setNotice('Venue zone added.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to add venue zone.'); }
    finally { setBusy(false); }
  };

  const requestSettlement = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!organisationId) return;
    const form = new FormData(event.currentTarget); setBusy(true); setError('');
    try {
      await api(`/organisations/${organisationId}/settlements`, { method: 'POST', body: JSON.stringify({
        currency: form.get('currency'), periodStart: new Date(String(form.get('periodStart'))).toISOString(),
        periodEnd: new Date(String(form.get('periodEnd'))).toISOString(),
      }) }, token);
      await loadOrgData(token, organisationId); setNotice('Settlement request submitted for platform review.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to request settlement.'); }
    finally { setBusy(false); }
  };

  if (!API_BASE) return <main className="min-h-screen bg-bg p-8">Configure VITE_API_BASE_URL to use the organiser portal.</main>;
  return <main className="min-h-screen bg-bg px-5 py-10 sm:px-8"><div className="mx-auto max-w-6xl">
    <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted"><ArrowLeft className="h-4 w-4" /> HATUENDI home</a>
    <div className="mt-8 flex flex-wrap items-end justify-between gap-4"><div><p className="font-semibold text-accent-text">Organiser Command Centre</p><h1 className="mt-2 font-display text-4xl font-extrabold text-ink">Run your event.</h1></div>
      {user && <button onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold"><LogOut className="h-4 w-4" /> Sign out</button>}</div>
    {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="mt-6 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{notice}</p>}
    {!user ? <form onSubmit={signIn} className="mt-10 max-w-md rounded-3xl bg-white p-8"><h2 className="font-display text-2xl font-bold">Sign in to manage events</h2><label className="mt-5 block text-sm font-semibold">Email<input name="email" type="email" required className={field} /></label><label className="mt-4 block text-sm font-semibold">Password<input name="password" type="password" required className={field} /></label><button disabled={busy} className={button + ' mt-6 w-full'}>Sign in</button><p className="mt-4 text-sm text-muted">Need an account? <a href="/account" className="font-semibold text-accent-text">Create one</a></p></form> : (
      <>
        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4"><Building2 className="h-5 w-5 text-accent-text" /><label className="text-sm font-semibold">Organisation<select value={organisationId} onChange={e => { setOrganisationId(e.target.value); setSelectedEvent(''); }} className="ml-3 rounded-xl border border-line bg-bg px-3 py-2">{organisations.map(org => <option key={org.id} value={org.id}>{org.displayName} — {org.status}</option>)}</select></label></div>
        {organisations.length === 0 && <form onSubmit={createOrganisation} className="mt-8 grid gap-4 rounded-3xl bg-white p-7 md:grid-cols-2"><h2 className="md:col-span-2 font-display text-2xl font-bold">Register your organisation</h2><label className="text-sm font-semibold">Legal name<input name="legalName" required className={field} /></label><label className="text-sm font-semibold">Public name<input name="displayName" required className={field} /></label><label className="text-sm font-semibold">Registration number<input name="registrationNumber" className={field} /></label><label className="text-sm font-semibold">Country code<input name="countryCode" defaultValue="KE" className={field} /></label><button disabled={busy} className={button + ' md:col-span-2'}>Create organisation</button></form>}
        {organisations.length > 0 && <>
          {organisations.find(o => o.id === organisationId)?.status !== 'VERIFIED' && <section className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5">
            <div className="flex items-center gap-2 font-semibold text-amber-950"><ShieldCheck className="h-5 w-5" />Organisation verification · {organisations.find(o => o.id === organisationId)?.status}</div>
            {organisationDetails?.verificationCases?.[0] && <p className="mt-2 text-sm text-amber-900">Latest submission: {organisationDetails.verificationCases[0].status} · document scan: {organisationDetails.verificationCases[0].documentScanStatus}</p>}
            {(!organisationDetails?.verificationCases?.[0] || organisationDetails.verificationCases[0].status !== 'PENDING' || organisationDetails.verificationCases[0].documentScanStatus === 'INFECTED') ? <form onSubmit={submitVerificationDocuments} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold text-amber-950">Registration certificate (PDF/JPEG/PNG)<input name="registrationDocument" type="file" required accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="mt-2 block w-full rounded-xl border border-amber-300 bg-white p-3 text-sm" /></label>
              <label className="text-sm font-semibold text-amber-950">Supporting documents (optional)<input name="supportingDocuments" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="mt-2 block w-full rounded-xl border border-amber-300 bg-white p-3 text-sm" /></label>
              <p className="text-xs text-amber-900 sm:col-span-2">Maximum 10 MB per file. Files are uploaded to private storage; only an external malware scanner can mark them clean. Do not upload personal documents unrelated to organisation verification.</p>
              <button disabled={busy} className={button + ' sm:col-span-2'}>Upload and submit for verification</button>
            </form> : <p className="mt-4 text-sm text-amber-900">This submission is awaiting malware scan or administrator review. You can upload replacement documents if the scanner quarantines the current submission.</p>}
          </section>}
          {summary && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-white p-5"><p className="text-sm text-muted">Paid orders</p><p className="mt-2 font-display text-2xl font-bold text-ink">{summary.paidOrders}</p></div>
            <div className="rounded-2xl bg-white p-5"><p className="text-sm text-muted">Valid tickets</p><p className="mt-2 font-display text-2xl font-bold text-ink">{summary.validTickets}</p></div>
            <div className="rounded-2xl bg-white p-5"><p className="text-sm text-muted">Checked in</p><p className="mt-2 font-display text-2xl font-bold text-ink">{summary.usedTickets}</p></div>
            {summary.salesByCurrency.map(row => <div key={row.currency} className="rounded-2xl bg-white p-5"><p className="text-sm text-muted">{row.currency} gross sales</p><p className="mt-2 font-display text-2xl font-bold text-ink">{cash(row.grossSalesMinor,row.currency)}</p><p className="mt-1 text-xs text-muted">Commission {cash(row.commissionMinor,row.currency)} · Net {cash(row.organiserNetMinor,row.currency)}</p></div>)}
          </div>}
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <form onSubmit={createEvent} className="rounded-3xl bg-white p-7"><h2 className="font-display text-2xl font-bold">Create event draft</h2><p className="mt-1 text-sm text-muted">Only verified organisations can create event drafts.</p>
              <label className="mt-4 block text-sm font-semibold">Event title<input name="title" required minLength={3} className={field} /></label>
              <label className="mt-4 block text-sm font-semibold">Description<textarea name="description" required minLength={20} rows={3} className={field} /></label>
              <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Starts<input name="startsAt" type="datetime-local" required className={field} /></label><label className="text-sm font-semibold">Ends<input name="endsAt" type="datetime-local" required className={field} /></label></div>
              <label className="mt-4 block text-sm font-semibold">Artists (comma-separated)<input name="artists" className={field} /></label>
              <div className="mt-5 border-t border-line pt-4"><h3 className="font-semibold">Venue</h3><div className="mt-2 grid gap-3 sm:grid-cols-2"><label className="text-sm">Venue name<input name="venueName" required className={field} /></label><label className="text-sm">City<input name="city" required defaultValue="Nairobi" className={field} /></label><label className="text-sm sm:col-span-2">Address<input name="venueAddress" required className={field} /></label><label className="text-sm">Capacity<input name="capacity" type="number" min="1" className={field} /></label><label className="text-sm">Timezone<input name="timezone" defaultValue="Africa/Nairobi" className={field} /></label></div></div>
              <div className="mt-5 border-t border-line pt-4"><h3 className="font-semibold">First ticket category</h3><div className="mt-2 grid gap-3 sm:grid-cols-2"><label className="text-sm">Category name<input name="ticketName" required defaultValue="General Admission" className={field} /></label><label className="text-sm">Price<input name="price" type="number" min="0.01" step="0.01" required className={field} /></label><label className="text-sm">Quantity<input name="quantity" type="number" min="1" required className={field} /></label><label className="text-sm">Max per order<input name="maxPerOrder" type="number" min="1" max="20" defaultValue="10" className={field} /></label><label className="text-sm">Currency<select name="currency" className={field}><option>KES</option><option>USD</option></select></label></div></div>
              <button disabled={busy || organisations.find(o => o.id === organisationId)?.status !== 'VERIFIED'} className={button + ' mt-6 w-full'}>Save draft</button>
            </form>
            <section className="rounded-3xl bg-white p-7"><div className="flex items-center justify-between"><h2 className="font-display text-2xl font-bold">Your events</h2><CalendarDays className="h-5 w-5 text-accent-text" /></div>
              {events.length === 0 ? <p className="mt-4 text-sm text-muted">No events yet.</p> : <ul className="mt-4 space-y-3">{events.map(event => <li key={event.id} className="rounded-2xl border border-line p-4"><div className="flex items-center justify-between gap-3"><strong>{event.title}</strong><span className="rounded-full bg-panel px-3 py-1 text-xs font-bold">{event.status}</span></div><p className="mt-1 text-sm text-muted">{date(event.startsAt)} · {event.ticketTypes.length} ticket categories</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => setSelectedEvent(event.id)} className="rounded-full border border-line px-4 py-2 text-xs font-semibold">Operations</button>{(event.status === 'DRAFT' || event.status === 'REJECTED') && <button disabled={busy} onClick={() => void submitEvent(event.id)} className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white">Submit for approval</button>}</div></li>)}</ul>}
            </section>
          </div>
          {selectedEvent && <section className="mt-8 rounded-3xl bg-white p-7"><div className="flex items-center gap-3"><ClipboardList className="h-5 w-5 text-accent-text" /><h2 className="font-display text-2xl font-bold">Event operations</h2></div>
            {ops && <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[['Readiness', ops.readiness.completionPercent + '%'],['Open incidents', String(ops.incidents.open)],['Tickets checked in', ops.attendance.checkedIn + ' / ' + ops.attendance.issuedTickets],['Active staff', String(ops.activeStaff)]].map(([label,value]) => <div key={label} className="rounded-xl bg-panel p-4"><p className="text-sm text-muted">{label}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p></div>)}</div>}
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <div><h3 className="font-display text-lg font-bold">Readiness checklist</h3><form onSubmit={createTask} className="mt-3 grid gap-2 sm:grid-cols-2"><input name="title" required placeholder="Task title" className={field} /><select name="category" className={field}><option>LICENSING</option><option>VENUE</option><option>SAFETY</option><option>SECURITY</option><option>MEDICAL</option><option>ARTISTS</option><option>PRODUCTION</option><option>ACCESSIBILITY</option><option>INSURANCE</option><option>TICKETING</option><option>STAFFING</option><option>OTHER</option></select><textarea name="description" placeholder="Notes" className={field + ' sm:col-span-2'} /><button className={button + ' sm:col-span-2'}>Add task</button></form><ul className="mt-4 space-y-2">{tasks.map(task => <li key={task.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3"><span className="text-sm"><strong>{task.title}</strong><span className="block text-xs text-muted">{task.category} · {task.status}</span></span><select aria-label={'Status for ' + task.title} value={task.status} onChange={e => void updateTask(task,e.target.value)} className="rounded-lg border border-line bg-bg px-2 py-1 text-xs"><option>NOT_STARTED</option><option>IN_PROGRESS</option><option>BLOCKED</option><option>COMPLETE</option></select></li>)}</ul></div>
              <div><h3 className="font-display text-lg font-bold">Incident log</h3><form onSubmit={reportIncident} className="mt-3 grid gap-2"><input name="summary" required placeholder="Incident summary" className={field} /><div className="grid grid-cols-2 gap-2"><select name="category" className={field}><option>SAFETY</option><option>MEDICAL</option><option>SECURITY</option><option>CAPACITY</option><option>TECHNICAL</option><option>OTHER</option></select><select name="severity" className={field}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select></div><input name="location" placeholder="Location / zone" className={field} /><textarea name="description" required minLength={10} placeholder="What happened? Record factual details." rows={3} className={field} /><button disabled={busy} className={button}>Report incident</button></form><ul className="mt-4 space-y-2">{incidents.map(incident => <li key={incident.id} className="rounded-xl border border-line p-3"><div className="flex justify-between gap-2"><strong className="text-sm">{incident.summary}</strong><span className="text-xs font-bold">{incident.severity}</span></div><p className="mt-1 text-xs text-muted">{incident.status}{incident.escalationRequired ? ' · Escalation required' : ''}</p></li>)}</ul><p className="mt-3 text-xs text-muted">This incident log does not replace emergency services, a medical/security response team or the event safety plan.</p></div>
            </div>
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div><h3 className="font-display text-lg font-bold">Run of show</h3><form onSubmit={createRunOfShow} className="mt-3 grid gap-2 sm:grid-cols-2"><input name="sequence" type="number" min="1" required placeholder="Sequence #" className={field} /><input name="title" required placeholder="Schedule item" className={field} /><label className="text-xs text-muted">Start<input name="startsAt" type="datetime-local" required className={field} /></label><label className="text-xs text-muted">End<input name="endsAt" type="datetime-local" required className={field} /></label><select name="assignedToUserId" className={field + ' sm:col-span-2'}><option value="">Unassigned</option>{members.map(member => <option key={member.user.id} value={member.user.id}>{member.user.firstName} {member.user.lastName} · {member.user.email}</option>)}</select><textarea name="description" placeholder="Production notes" className={field + ' sm:col-span-2'} /><button disabled={busy} className={button + ' sm:col-span-2'}>Add schedule item</button></form><ul className="mt-4 space-y-2">{runOfShow.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3"><span className="text-sm"><strong>{item.sequence}. {item.title}</strong><span className="block text-xs text-muted">{date(item.startsAt)} – {date(item.endsAt)}</span></span><select aria-label={'Schedule status ' + item.title} value={item.status} onChange={e => void updateRunItem(item,e.target.value)} className="rounded-lg border border-line bg-bg px-2 py-1 text-xs"><option>PLANNED</option><option>IN_PROGRESS</option><option>COMPLETED</option><option>SKIPPED</option></select></li>)}</ul></div>
              <div><h3 className="font-display text-lg font-bold">Event staff</h3><form onSubmit={assignStaff} className="mt-3 grid gap-2 sm:grid-cols-2"><select name="userId" required className={field + ' sm:col-span-2'}><option value="">Select an organisation member</option>{members.map(member => <option key={member.user.id} value={member.user.id}>{member.user.firstName} {member.user.lastName} · {member.user.email} ({member.role})</option>)}</select><select name="role" className={field}><option>GATE_STAFF</option><option>EVENT_OPERATIONS</option><option>SAFETY_LEAD</option><option>MEDICAL_LEAD</option><option>SECURITY_LEAD</option><option>RUNNER</option><option>FINANCE</option></select><input name="zoneName" placeholder="Zone (optional)" className={field} /><button disabled={busy} className={button + ' sm:col-span-2'}>Assign staff</button></form><ul className="mt-4 space-y-2">{staff.map(item => <li key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-line p-3"><span className="text-sm"><strong>{item.user.firstName} {item.user.lastName}</strong><span className="block text-xs text-muted">{item.role} · {item.zoneName || 'All zones'}</span></span><button onClick={() => void revokeStaff(item.id)} className="text-xs font-semibold text-red-700">Revoke</button></li>)}</ul></div>
            </div>
            <div className="mt-8"><h3 className="font-display text-lg font-bold">Venue zones and capacities</h3><form onSubmit={createZone} className="mt-3 grid gap-2 sm:grid-cols-3"><input name="name" required placeholder="Zone name" className={field} /><input name="capacity" type="number" min="1" required placeholder="Capacity" className={field} /><input name="description" placeholder="Description" className={field} /><button disabled={busy} className={button + ' sm:col-span-3'}>Add venue zone</button></form><ul className="mt-4 flex flex-wrap gap-2">{zones.map(zone => <li key={zone.id} className="rounded-full bg-panel px-4 py-2 text-sm">{zone.name} · {zone.capacity}</li>)}</ul></div>
          </section>}
          <section className="mt-8 rounded-3xl bg-white p-7"><div className="flex items-center gap-3"><Wallet className="h-5 w-5 text-accent-text" /><h2 className="font-display text-xl font-bold">Settlements</h2></div><form onSubmit={requestSettlement} className="mt-4 grid gap-3 sm:grid-cols-3"><label className="text-sm">Currency<select name="currency" className={field}><option>KES</option><option>USD</option></select></label><label className="text-sm">Period start<input name="periodStart" type="date" required className={field} /></label><label className="text-sm">Period end (exclusive)<input name="periodEnd" type="date" required className={field} /></label><button disabled={busy} className={button + ' sm:col-span-3'}>Request settlement</button></form><ul className="mt-4 space-y-2">{settlements.map(batch => <li key={batch.id} className="flex flex-wrap justify-between gap-3 rounded-xl border border-line p-3 text-sm"><span>{batch.currency} · {cash(batch.netPayableMinor,batch.currency)}</span><strong>{batch.status}</strong></li>)}</ul></section>
        </>}
      </>
    )}
  </div></main>;
};
