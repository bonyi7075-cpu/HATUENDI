import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, LogOut, ShieldCheck, XCircle } from 'lucide-react';
import { API_BASE } from '../site/siteConfig';

type User = { id: string; email: string; firstName: string; lastName: string };
type QueueItem = { id: string; status?: string; [key: string]: any };
const button = 'rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:opacity-50';
const api = async <T,>(path: string, options: RequestInit = {}, token?: string): Promise<T> => {
  if (!API_BASE) throw new Error('HATUENDI API is not configured.');
  const response = await fetch(API_BASE + path, { ...options, credentials: 'include', headers: {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers,
  }});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Request failed.');
  return data as T;
};
const money = (minor: number, currency: string) => new Intl.NumberFormat('en-KE', { style: 'currency', currency }).format(minor / 100);

export const AdminPortal: React.FC = () => {
  const [token, setToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [organisations, setOrganisations] = useState<QueueItem[]>([]);
  const [events, setEvents] = useState<QueueItem[]>([]);
  const [refunds, setRefunds] = useState<QueueItem[]>([]);
  const [settlements, setSettlements] = useState<QueueItem[]>([]);
  const [verificationLinks, setVerificationLinks] = useState<Record<string, string[]>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const loadQueues = useCallback(async (access: string) => {
    const [orgs, pendingEvents, pendingRefunds, pendingSettlements] = await Promise.all([
      api<QueueItem[]>('/admin/organisation-verifications/pending', {}, access),
      api<QueueItem[]>('/admin/events/pending', {}, access),
      api<QueueItem[]>('/admin/refunds/pending', {}, access),
      api<QueueItem[]>('/admin/settlements/pending', {}, access),
    ]);
    setOrganisations(orgs); setEvents(pendingEvents); setRefunds(pendingRefunds); setSettlements(pendingSettlements);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const pair = await api<{ accessToken: string; user: User }>('/auth/web/refresh', { method: 'POST' });
      setToken(pair.accessToken); setUser(pair.user); await loadQueues(pair.accessToken);
    } catch (err) { setToken(''); setUser(null); setError(err instanceof Error ? err.message : 'Sign in to continue.'); }
  }, [loadQueues]);
  useEffect(() => { void refresh().finally(() => setBusy(false)); }, [refresh]);

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      const pair = await api<{ accessToken: string; user: User }>('/auth/web/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
      setToken(pair.accessToken); setUser(pair.user); await loadQueues(pair.accessToken);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to sign in or access the administrator console.'); }
    finally { setBusy(false); }
  };
  const signOut = async () => { await api('/auth/web/logout', { method: 'POST' }).catch(() => undefined); setToken(''); setUser(null); };

  const loadVerificationDocuments = async (id: string) => {
    setError('');
    try {
      const docs = await api<{ registrationDocument: { downloadUrl: string } | null; supportingDocuments: { downloadUrl: string }[] }>(`/admin/organisation-verifications/${id}/documents`, {}, token);
      setVerificationLinks(current => ({ ...current, [id]: [docs.registrationDocument?.downloadUrl, ...docs.supportingDocuments.map(doc => doc.downloadUrl)].filter((url): url is string => !!url) }));
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to load verification documents.'); }
  };

  const action = async (path: string, body: unknown, success: string) => {
    setBusy(true); setError(''); setNotice('');
    try { await api(path, { method: 'POST', body: JSON.stringify(body) }, token); await loadQueues(token); setNotice(success); }
    catch (err) { setError(err instanceof Error ? err.message : 'Action failed.'); }
    finally { setBusy(false); }
  };

  if (!API_BASE) return <main className="min-h-screen bg-bg p-8">Configure VITE_API_BASE_URL before using the admin console.</main>;
  return <main className="min-h-screen bg-bg px-5 py-10 sm:px-8"><div className="mx-auto max-w-6xl">
    <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted"><ArrowLeft className="h-4 w-4" /> HATUENDI home</a>
    <div className="mt-8 flex flex-wrap items-end justify-between gap-4"><div><p className="font-semibold text-accent-text">Platform administration</p><h1 className="mt-2 font-display text-4xl font-extrabold text-ink">Control room.</h1></div>
      {user && <button onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold"><LogOut className="h-4 w-4" /> Sign out</button>}</div>
    {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="mt-6 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{notice}</p>}
    {!user ? <form onSubmit={signIn} className="mt-10 max-w-md rounded-3xl bg-white p-8"><ShieldCheck className="h-8 w-8 text-accent-text" /><h2 className="mt-4 font-display text-2xl font-bold">Administrator sign in</h2><label className="mt-5 block text-sm font-semibold">Email<input name="email" type="email" required className="mt-2 w-full rounded-xl border border-line px-4 py-3" /></label><label className="mt-4 block text-sm font-semibold">Password<input name="password" type="password" required className="mt-2 w-full rounded-xl border border-line px-4 py-3" /></label><button disabled={busy} className={button + ' mt-6 w-full'}>Sign in</button><p className="mt-3 text-xs text-muted">Access is independently enforced by the server-side HATUENDI administrator allowlist.</p></form> : (
      <>
        <p className="mt-4 text-sm text-muted">Signed in as {user.firstName} {user.lastName}. Actions are checked again by the API; this interface does not grant administrator permissions.</p>
        <section className="mt-8 rounded-3xl bg-white p-7"><h2 className="font-display text-2xl font-bold">Organisation verification</h2>
          {organisations.length === 0 ? <p className="mt-3 text-sm text-muted">No pending submissions.</p> : <ul className="mt-4 space-y-3">{organisations.map(item => <li key={item.id} className="rounded-2xl border border-line p-4"><strong>{item.organisation?.displayName || item.organisation?.legalName}</strong><p className="mt-1 text-sm text-muted">Submitted by {item.submittedBy?.email} · {item.status} · scan: {item.documentScanStatus}</p>
            {item.documentScanStatus !== 'CLEAN' ? <p className="mt-2 text-sm text-amber-800">Document review is locked until the trusted malware scanner reports CLEAN. Infected files remain quarantined.</p> : <div className="mt-3 flex flex-wrap gap-2"><button disabled={busy} onClick={() => void loadVerificationDocuments(item.id)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold">Load secure documents</button><button disabled={busy || !verificationLinks[item.id]?.length} onClick={() => void action('/admin/organisation-verifications/' + item.id + '/review',{decision:'APPROVED',notes:'Private verification documents reviewed and organisation verified.'},'Organisation verified.')} className={button}>Approve organisation</button><button disabled={busy} onClick={() => { const notes=window.prompt('Reason for rejection'); if(notes) void action('/admin/organisation-verifications/' + item.id + '/review',{decision:'REJECTED',notes},'Organisation verification rejected.'); }} className="rounded-full border border-line px-4 py-2 text-sm font-semibold">Reject</button></div>}
            {verificationLinks[item.id]?.map((url,index) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="mr-4 mt-3 inline-block text-sm font-semibold text-accent-text">Open document {index + 1}</a>)}
          </li>)}</ul>}
        </section>
        <section className="mt-8 rounded-3xl bg-white p-7"><h2 className="font-display text-2xl font-bold">Event approval and publishing</h2>
          {events.length === 0 ? <p className="mt-3 text-sm text-muted">No events awaiting review.</p> : <ul className="mt-4 space-y-3">{events.map(item => <li key={item.id} className="rounded-2xl border border-line p-4"><div className="flex flex-wrap justify-between gap-2"><strong>{item.title}</strong><span className="text-xs font-bold">{item.status}</span></div><p className="mt-1 text-sm text-muted">{item.organisation?.displayName} · {item.venue?.name} · {item.startsAt ? new Date(item.startsAt).toLocaleString() : ''}</p><div className="mt-3 flex flex-wrap gap-2">{item.status === 'SUBMITTED' && <><button disabled={busy} onClick={() => void action('/admin/events/' + item.id + '/review', { decision: 'APPROVED', notes: 'Approved after platform review.' }, 'Event approved. Publish it separately when ready.')} className={button}><CheckCircle2 className="mr-1 inline h-4 w-4" /> Approve</button><button disabled={busy} onClick={() => { const notes = window.prompt('Reason for rejection'); if (notes) void action('/admin/events/' + item.id + '/review', { decision: 'REJECTED', notes }, 'Event rejected with notes.'); }} className="rounded-full border border-line px-4 py-2 text-sm font-semibold"><XCircle className="mr-1 inline h-4 w-4" /> Reject</button></>}{item.status === 'APPROVED' && <button disabled={busy} onClick={() => void action('/admin/events/' + item.id + '/publish', {}, 'Event published to public discovery.')} className="rounded-full border border-accent px-4 py-2 text-sm font-semibold text-accent-text">Publish approved event</button>}</div></li>)}</ul>}
        </section>
        <section className="mt-8 rounded-3xl bg-white p-7"><h2 className="font-display text-2xl font-bold">Refund requests</h2>
          {refunds.length === 0 ? <p className="mt-3 text-sm text-muted">No pending refund requests.</p> : <ul className="mt-4 space-y-3">{refunds.map(item => <li key={item.id} className="rounded-2xl border border-line p-4"><strong>{item.order?.event?.title} · {item.order?.reference}</strong><p className="mt-1 text-sm text-muted">{money(item.amountMinor,item.order?.currency)} · {item.requestedBy?.email}</p><p className="mt-2 text-sm">{item.reason}</p><div className="mt-3 flex gap-2"><button disabled={busy} onClick={() => void action('/admin/refunds/' + item.id + '/review', { decision: 'APPROVE', notes: 'Approved for full provider refund.' }, 'Refund submitted to Pesapal for processing.')} className={button}>Approve refund</button><button disabled={busy} onClick={() => { const notes=window.prompt('Reason for rejection'); if(notes) void action('/admin/refunds/' + item.id + '/review',{decision:'REJECT',notes},'Refund request rejected.'); }} className="rounded-full border border-line px-4 py-2 text-sm font-semibold">Reject</button></div></li>)}</ul>}
        </section>
        <section className="mt-8 rounded-3xl bg-white p-7"><h2 className="font-display text-2xl font-bold">Organiser settlements</h2>
          {settlements.length === 0 ? <p className="mt-3 text-sm text-muted">No settlement requests awaiting review.</p> : <ul className="mt-4 space-y-3">{settlements.map(item => <li key={item.id} className="rounded-2xl border border-line p-4"><strong>{item.organisation?.displayName}</strong><p className="mt-1 text-sm text-muted">{money(item.netPayableMinor,item.currency)} net · {item.lines?.length || 0} orders · {item.status}</p><div className="mt-3 flex flex-wrap gap-2">{item.status === 'REQUESTED' && <><button disabled={busy} onClick={() => void action('/admin/settlements/' + item.id + '/review', { decision: 'APPROVE', notes: 'Approved after finance reconciliation.' }, 'Settlement approved. Record payout after funds are transferred.')} className={button}>Approve</button><button disabled={busy} onClick={() => { const notes=window.prompt('Reason for rejection'); if(notes) void action('/admin/settlements/' + item.id + '/review',{decision:'REJECT',notes},'Settlement rejected.'); }} className="rounded-full border border-line px-4 py-2 text-sm font-semibold">Reject</button></>}{item.status === 'APPROVED' && <button disabled={busy} onClick={() => { const payoutReference=window.prompt('Enter verified bank/mobile-money payout reference'); if(payoutReference) void action('/admin/settlements/' + item.id + '/mark-paid',{payoutReference},'Payout recorded and ledger updated.'); }} className="rounded-full border border-accent px-4 py-2 text-sm font-semibold text-accent-text">Mark paid</button>}</div></li>)}</ul>}
        </section>
      </>
    )}
  </div></main>;
};
