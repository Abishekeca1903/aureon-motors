'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';

type Vehicle = { id: string; name: string; category: string };
type Dealership = { id: string; name: string; city: string; address: string };
type Booking = { id: string; status: string; preferredDate: string; createdAt: string };

const inputStyle = { width: '100%', padding: '12px 14px', border: '1px solid #d8ddd8', borderRadius: 8, background: '#fff', color: '#17221c', marginTop: 7, font: 'inherit' } as const;
const fieldStyle = { display: 'block', fontSize: 13, fontWeight: 600, color: '#34443a' } as const;

export default function DashboardPage() {
  const [name, setName] = useState('Demo Customer');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [dealerships, setDealerships] = useState<Dealership[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', vehicleId: '', dealershipId: '', preferredDate: '', notes: '' });

  useEffect(() => {
    setName(sessionStorage.getItem('aureon-demo-name') || 'Demo Customer');
    setForm((current) => ({ ...current, name: sessionStorage.getItem('aureon-demo-name') === 'Demo Admin' ? '' : (sessionStorage.getItem('aureon-demo-name') || '') }));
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
      setBooking(data.booking);
      setSuccess(data.message);
      setForm((current) => ({ ...current, notes: '' }));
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
        {success && <div role="status" style={{ background: '#edf7ef', color: '#245b36', padding: 14, borderRadius: 8, marginTop: 18 }}>
          <strong>{success}</strong>
          {booking && <p style={{ marginTop: 6, fontSize: 13 }}>Request ID: {booking.id} · Status: {booking.status.replaceAll('_', ' ')} · Preferred date: {booking.preferredDate}</p>}
        </div>}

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
        <h2>Reservations</h2>
        <div className="panel">
          <p className="muted">Vehicle reservations and price proposals will be implemented as a separate milestone.</p>
        </div>
      </section>
      <p className="muted" style={{ fontSize: 11 }}>Prototype authentication is demo-only. Do not use this flow for real customer data until secure authentication, authorization and privacy controls are implemented.</p>
    </main>
  );
}
