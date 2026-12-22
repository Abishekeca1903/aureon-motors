'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';

type Vehicle = { id: string; name: string; category: string };
type Dealership = { id: string; name: string; city: string; address: string };
type Booking = {
  id: string;
  status: string;
  preferredDate: string;
  createdAt: string;
  vehicleName: string;
  dealershipName: string;
  dealershipCity: string;
  notes: string | null;
};

const inputStyle = { width: '100%', padding: '12px 14px', border: '1px solid #d8ddd8', borderRadius: 8, background: '#fff', color: '#17221c', marginTop: 7, font: 'inherit' } as const;
const fieldStyle = { display: 'block', fontSize: 13, fontWeight: 600, color: '#34443a' } as const;

function statusColor(status: string) {
  if (status === 'CONFIRMED' || status === 'COMPLETED') return '#245b36';
  if (status === 'REJECTED' || status === 'CANCELLED') return '#a33225';
  return '#805b16';
}

export default function DashboardPage() {
  const [name, setName] = useState('Demo Customer');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [dealerships, setDealerships] = useState<Dealership[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [historyEmail, setHistoryEmail] = useState('');
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', vehicleId: '', dealershipId: '', preferredDate: '', notes: '' });

  async function loadHistory(email: string) {
    if (!email.trim()) return;
    setLoadingHistory(true);
    setHistoryError('');
    try {
      const response = await fetch(`/api/test-drives?email=${encodeURIComponent(email.trim())}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load booking history.');
      setBookings(data.bookings || []);
      setHistoryEmail(email.trim());
      localStorage.setItem('aureon-customer-email', email.trim());
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : 'Unable to load booking history.');
    } finally {
      setLoadingHistory(false);
    }
  }

  useEffect(() => {
    const savedEmail = localStorage.getItem('aureon-customer-email') || '';
    setName(sessionStorage.getItem('aureon-demo-name') || 'Demo Customer');
    setForm((current) => ({
      ...current,
      name: sessionStorage.getItem('aureon-demo-name') === 'Demo Admin' ? '' : (sessionStorage.getItem('aureon-demo-name') || ''),
      email: savedEmail,
    }));
    if (savedEmail) {
      setHistoryEmail(savedEmail);
      void loadHistory(savedEmail);
    }
    fetch('/api/test-drives')
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load booking options.');
        setVehicles(data.vehicles || []);
        setDealerships(data.dealerships || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingOptions(false));
  }, []);

  const minDate = useMemo(() => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }, []);

  function updateForm(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const response = await fetch('/api/test-drives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Booking request failed.');
      setSuccess(data.message);
      setForm((current) => ({ ...current, notes: '' }));
      await loadHistory(form.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container" style={{ paddingBottom: 60 }}>
      <header className="nav">
        <Link href="/" className="brand">AUREON MOTORS</Link>
        <Link href="/" className="muted">Back to website</Link>
      </header>

      <div style={{ padding: '54px 0 28px' }}>
        <div className="eyebrow">Customer space</div>
        <h1 style={{ fontSize: 38, fontWeight: 500 }}>Welcome, {name}.</h1>
        <p className="muted">Your Aster X journey, all in one place.</p>
      </div>

      <section className="panel" style={{ maxWidth: 850 }}>
        <div className="eyebrow">Test drive experience</div>
        <h2 style={{ fontSize: 28, fontWeight: 500, marginTop: 8 }}>Request your Aster X test drive.</h2>
        <p className="muted" style={{ marginTop: 8 }}>Share your details and preferred date. The Aureon team will review your request and confirm availability.</p>

        {error && <p role="alert" style={{ background: '#fff1ef', color: '#a33225', padding: 12, borderRadius: 8, marginTop: 18 }}>{error}</p>}
        {success && <p role="status" style={{ background: '#edf7ef', color: '#245b36', padding: 14, borderRadius: 8, marginTop: 18 }}>{success} Your latest request appears in booking history below.</p>}

        {loadingOptions ? <p className="muted" style={{ marginTop: 20 }}>Loading vehicles and dealerships…</p> : (
          vehicles.length === 0 || dealerships.length === 0 ? (
            <p className="muted" style={{ marginTop: 20 }}>Booking options are not available yet. The database needs the vehicle and dealership seed data before requests can be submitted.</p>
          ) : (
            <form onSubmit={submitBooking} style={{ marginTop: 24 }}>
              <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>
                <label style={fieldStyle}>Full name
                  <input required minLength={2} maxLength={160} autoComplete="name" value={form.name} onChange={(e) => updateForm('name', e.target.value)} style={inputStyle} placeholder="Your name" />
                </label>
                <label style={fieldStyle}>Email address
                  <input required type="email" autoComplete="email" value={form.email} onChange={(e) => updateForm('email', e.target.value)} style={inputStyle} placeholder="you@example.com" />
                </label>
                <label style={fieldStyle}>Phone number
                  <input required minLength={7} maxLength={30} autoComplete="tel" value={form.phone} onChange={(e) => updateForm('phone', e.target.value)} style={inputStyle} placeholder="Your contact number" />
                </label>
                <label style={fieldStyle}>City
                  <input required minLength={2} maxLength={100} autoComplete="address-level2" value={form.city} onChange={(e) => updateForm('city', e.target.value)} style={inputStyle} placeholder="Your city" />
                </label>
                <label style={fieldStyle}>Vehicle
                  <select required value={form.vehicleId} onChange={(e) => updateForm('vehicleId', e.target.value)} style={inputStyle}>
                    <option value="">Choose a vehicle</option>
                    {vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name} · {vehicle.category}</option>)}
                  </select>
                </label>
                <label style={fieldStyle}>Dealership
                  <select required value={form.dealershipId} onChange={(e) => updateForm('dealershipId', e.target.value)} style={inputStyle}>
                    <option value="">Choose a dealership</option>
                    {dealerships.map((dealer) => <option key={dealer.id} value={dealer.id}>{dealer.name} · {dealer.city}</option>)}
                  </select>
                </label>
                <label style={fieldStyle}>Preferred date
                  <input required type="date" min={minDate} value={form.preferredDate} onChange={(e) => updateForm('preferredDate', e.target.value)} style={inputStyle} />
                </label>
              </div>
              <label style={{ ...fieldStyle, marginTop: 16 }}>Additional notes (optional)
                <textarea maxLength={1000} rows={3} value={form.notes} onChange={(e) => updateForm('notes', e.target.value)} style={{ ...inputStyle, resize: 'vertical' }} placeholder="Any preferences or questions?" />
              </label>
              <button className="btn" type="submit" disabled={submitting} style={{ marginTop: 20, opacity: submitting ? 0.65 : 1 }}>
                {submitting ? 'Submitting request…' : 'Submit test-drive request'}
              </button>
            </form>
          )
        )}
      </section>

      <section className="section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h2>Test-drive booking history</h2>
            <p className="muted" style={{ marginTop: 6 }}>Track the latest status of your requests.</p>
          </div>
          <button className="btn secondary" type="button" disabled={loadingHistory || !historyEmail} onClick={() => void loadHistory(historyEmail)}>{loadingHistory ? 'Refreshing…' : 'Refresh status'}</button>
        </div>
        <form onSubmit={(event) => { event.preventDefault(); void loadHistory(historyEmail); }} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
          <input aria-label="Email used for booking" type="email" required value={historyEmail} onChange={(event) => setHistoryEmail(event.target.value)} placeholder="Enter the email used for your booking" style={{ ...inputStyle, flex: '1 1 260px', marginTop: 0 }} />
          <button className="btn" type="submit" disabled={loadingHistory}>{loadingHistory ? 'Loading…' : 'Find my bookings'}</button>
        </form>
        {historyError && <p role="alert" style={{ color: '#a33225', marginTop: 12 }}>{historyError}</p>}
        {loadingHistory ? <p className="muted" style={{ marginTop: 18 }}>Loading booking history…</p> : bookings.length === 0 ? (
          <div className="panel" style={{ marginTop: 16 }}><p className="muted">{historyEmail ? 'No bookings found for this email.' : 'Enter your booking email to view your requests.'}</p></div>
        ) : (
          <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
            {bookings.map((item) => (
              <article className="panel" key={item.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div className="eyebrow">Request ID · {item.id}</div>
                    <h3 style={{ fontSize: 19, marginTop: 6 }}>{item.vehicleName}</h3>
                    <p className="muted" style={{ fontSize: 13 }}>{item.dealershipName} · {item.dealershipCity}</p>
                  </div>
                  <span style={{ alignSelf: 'flex-start', borderRadius: 999, padding: '7px 11px', background: '#f2f4f1', color: statusColor(item.status), fontSize: 12, fontWeight: 700 }}>{item.status.replaceAll('_', ' ')}</span>
                </div>
                <p style={{ marginTop: 14, fontSize: 14 }}>Preferred date: <strong>{item.preferredDate}</strong></p>
                <p className="muted" style={{ marginTop: 5, fontSize: 12 }}>Submitted: {new Date(item.createdAt).toLocaleString()}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div className="eyebrow">Make it yours</div>
            <h2 style={{ marginTop: 6 }}>Reservations & price proposals</h2>
            <p className="muted" style={{ marginTop: 6, maxWidth: 620 }}>Choose your Aster X variant and preferred dealership, submit a reservation, and share the price you would like to propose.</p>
          </div>
          <Link href="/reservations" className="btn">Explore reservation options</Link>
        </div>
        <div className="panel" style={{ marginTop: 18 }}>
          <p className="muted">Already submitted a reservation? Open your reservation page to check its review status and the sales team's response to your proposal.</p>
          <Link href="/reservations" style={{ display: 'inline-block', marginTop: 12, color: '#245b36', fontWeight: 700 }}>View my reservations →</Link>
        </div>
      </section>
      <p className="muted" style={{ fontSize: 11 }}>Prototype only: booking history lookup uses email and is not secure authentication. Add verified sign-in and server-side authorization before exposing real customer data.</p>
    </main>
  );
}
