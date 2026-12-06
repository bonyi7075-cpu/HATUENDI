import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, CameraOff, CheckCircle2, LogOut, ScanLine, XCircle } from 'lucide-react';
import { API_BASE } from '../site/siteConfig';

type User = { id: string; email: string; firstName: string; lastName: string };
type GateEvent = { id: string; title: string; status: string; startsAt: string; endsAt: string; venue: { name: string; city: string } };
type ScanResult = { accepted: boolean; reason?: string; ticketCode: string };
const api = async <T,>(path: string, options: RequestInit = {}, token?: string): Promise<T> => {
  if (!API_BASE) throw new Error('HATUENDI API is not configured.');
  const response = await fetch(API_BASE + path, { ...options, credentials: 'include', headers: {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers,
  }});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Request failed.');
  return data as T;
};

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorConstructor = new (options?: { formats: string[] }) => Detector;

export const GateScanner: React.FC = () => {
  const [token, setToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<GateEvent[]>([]);
  const [eventId, setEventId] = useState('');
  const [qrToken, setQrToken] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const busyRef = useRef(false);
  const lastTokenRef = useRef('');

  const loadEvents = useCallback(async (access: string) => {
    const list = await api<GateEvent[]>('/gate/events', {}, access);
    setEvents(list); setEventId(current => list.some(event => event.id === current) ? current : list[0]?.id || '');
  }, []);

  const refresh = useCallback(async () => {
    try {
      const pair = await api<{ accessToken: string; user: User }>('/auth/web/refresh', { method: 'POST' });
      setToken(pair.accessToken); setUser(pair.user); await loadEvents(pair.accessToken);
    } catch { setToken(''); setUser(null); }
  }, [loadEvents]);

  useEffect(() => { void refresh(); }, [refresh]);

  const scanToken = useCallback(async (value: string) => {
    if (!value.trim() || !eventId || !token || busyRef.current || lastTokenRef.current === value.trim()) return;
    busyRef.current = true; lastTokenRef.current = value.trim(); setBusy(true); setError(''); setResult(null);
    try {
      const scanned = await api<ScanResult>(`/events/${eventId}/scan`, { method: 'POST', body: JSON.stringify({ qrToken: value.trim() }) }, token);
      setResult(scanned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ticket scan failed.');
    } finally { busyRef.current = false; setBusy(false); }
  }, [eventId, token]);

  const stopCamera = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }, []);

  const startCamera = async () => {
    setError('');
    const DetectorCtor = (window as Window & { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
    if (!DetectorCtor) { setError('Camera QR detection is not supported in this browser. Use the manual scanner field or a supported Chromium browser.'); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setError('Camera access requires HTTPS and browser permission.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      streamRef.current = stream;
      if (!videoRef.current) return;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      const detector = new DetectorCtor({ formats: ['qr_code'] });
      setCameraOn(true);
      const tick = async () => {
        const video = videoRef.current;
        if (video && video.readyState >= 2 && !busyRef.current) {
          try {
            const codes = await detector.detect(video);
            if (codes[0]?.rawValue && codes[0].rawValue !== lastTokenRef.current) {
              setQrToken(codes[0].rawValue);
              void scanToken(codes[0].rawValue);
            }
          } catch { /* Camera frames can fail transiently while focus adjusts. */ }
        }
        if (streamRef.current) frameRef.current = requestAnimationFrame(() => void tick());
      };
      frameRef.current = requestAnimationFrame(() => void tick());
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to start camera.'); stopCamera(); }
  };

  useEffect(() => () => stopCamera(), [stopCamera]);

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      const pair = await api<{ accessToken: string; user: User }>('/auth/web/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
      setToken(pair.accessToken); setUser(pair.user); await loadEvents(pair.accessToken);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to sign in.'); }
    finally { setBusy(false); }
  };
  const signOut = async () => { stopCamera(); await api('/auth/web/logout', { method: 'POST' }).catch(() => undefined); setToken(''); setUser(null); setEvents([]); setEventId(''); };

  if (!API_BASE) return <main className="min-h-screen bg-bg p-8">Configure VITE_API_BASE_URL to use gate scanning.</main>;
  return <main className="min-h-screen bg-bg px-5 py-10 sm:px-8"><div className="mx-auto max-w-3xl">
    <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted"><ArrowLeft className="h-4 w-4" /> HATUENDI home</a>
    <div className="mt-8 flex flex-wrap items-end justify-between gap-4"><div><p className="font-semibold text-accent-text">Event-day operations</p><h1 className="mt-2 font-display text-4xl font-extrabold text-ink">Gate scanner.</h1></div>{user && <button onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold"><LogOut className="h-4 w-4" /> Sign out</button>}</div>
    {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {!user ? <form onSubmit={signIn} className="mt-10 max-w-md rounded-3xl bg-white p-8"><h2 className="font-display text-2xl font-bold">Gate staff sign in</h2><label className="mt-5 block text-sm font-semibold">Email<input name="email" type="email" required className="mt-2 w-full rounded-xl border border-line px-4 py-3" /></label><label className="mt-4 block text-sm font-semibold">Password<input name="password" type="password" required className="mt-2 w-full rounded-xl border border-line px-4 py-3" /></label><button disabled={busy} className="mt-6 w-full rounded-full bg-accent px-5 py-3 font-semibold text-white">Sign in</button></form> : <>
      <p className="mt-4 text-sm text-muted">Signed in as {user.firstName} {user.lastName}. Only events with an active gate-staff assignment appear here. Online connection is required for each scan.</p>
      <section className="mt-7 rounded-3xl bg-white p-6"><label className="block text-sm font-semibold">Assigned event<select value={eventId} onChange={e => { setEventId(e.target.value); setResult(null); lastTokenRef.current = ''; stopCamera(); }} className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3">{events.map(event => <option key={event.id} value={event.id}>{event.title} · {event.venue.name}</option>)}</select></label>
        {events.length === 0 ? <p className="mt-4 text-sm text-muted">No active gate assignments. Ask an event organiser to assign you to an event and gate zone.</p> : <>
          <div className="mt-6 overflow-hidden rounded-2xl bg-ink p-3"><video ref={videoRef} autoPlay muted playsInline className={cameraOn ? 'max-h-80 w-full rounded-xl object-cover' : 'hidden'} />{!cameraOn && <div className="flex min-h-40 flex-col items-center justify-center text-white/80"><ScanLine className="h-10 w-10" /><p className="mt-3 text-sm">Ready to scan QR tickets</p></div>}</div>
          <div className="mt-4 flex gap-2">{cameraOn ? <button onClick={stopCamera} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm font-semibold"><CameraOff className="h-4 w-4" /> Stop camera</button> : <button onClick={() => void startCamera()} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white"><Camera className="h-4 w-4" /> Start camera scanner</button>}</div>
          <form onSubmit={event => { event.preventDefault(); void scanToken(qrToken); }} className="mt-6"><label className="block text-sm font-semibold">Manual QR payload<input value={qrToken} onChange={e => { setQrToken(e.target.value); lastTokenRef.current = ''; }} placeholder="Paste or scan ticket QR payload" className="mt-2 w-full rounded-xl border border-line px-4 py-3 font-mono text-sm" /></label><button disabled={busy || !eventId} className="mt-3 w-full rounded-full bg-accent px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Checking ticket…' : 'Validate and admit'}</button></form>
          {result && <div role="status" className={result.accepted ? 'mt-6 rounded-2xl border border-teal-300 bg-teal-50 p-5' : 'mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5'}><div className="flex items-center gap-3">{result.accepted ? <CheckCircle2 className="h-7 w-7 text-teal-700" /> : <XCircle className="h-7 w-7 text-amber-800" />}<strong className="text-lg">{result.accepted ? 'Ticket accepted' : result.reason === 'ALREADY_SCANNED' ? 'Already scanned' : 'Ticket not valid'}</strong></div><p className="mt-2 font-mono text-sm">{result.ticketCode}</p><button onClick={() => { setResult(null); setQrToken(''); lastTokenRef.current = ''; }} className="mt-4 text-sm font-semibold text-accent-text">Ready for next ticket</button></div>}
        </>}
      </section>
    </>}
  </div></main>;
};
