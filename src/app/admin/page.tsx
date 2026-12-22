'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

type Booking = {
  id: string;
  preferredDate: string;
  status: string;
  notes: string | null;
  createdAt: string;
  customerName: string;
  email: string;
  vehicleName: string;
  dealershipName: string;
  dealershipCity: string;
};

export default function AdminPage() {
  const [name, setName] = useState('Demo Admin');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/test-drives', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load bookings.');
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setName(sessionStorage.getItem('aureon-demo-name') || 'Demo Admin');
    void loadBookings();
  }, [loadBookings]);

  async function updateStatus(bookingId: string, status: 'CONFIRMED' | 'REJECTED') {
    setBusyId(bookingId);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/admin/test-drives', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to update booking.');
      setMessage(`Booking ${bookingId} updated to ${status.replaceAll('_', ' ')}.`);
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update booking.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <main className="container" style={{ paddingBottom: 60 }}>
      <header className="nav">
        <Link href="/" className="brand">AUREON MOTORS</Link>
        <Link href="/dashboard" className="muted">Customer dashboard</Link>
      </header>

      <div style={{ padding: '54px 0 28px' }}>
        <div className="eyebrow">Launch operations</div>
        <h1 style={{ fontSize: 38, fontWeight: 500 }}>Hello, {name}.</h1>
        <p className="muted">Review customer test-drive requests and update their status.</p>
      </div>

      <section className="cards" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
        <div className="card">
          <p>Total test-drive requests</p>
          <div style={{ fontSize: 34, marginTop: 12 }}>{bookings.length}</div>
        </div>
        <div className="card">
          <p>Awaiting confirmation</p>
          <div style={{ fontSize: 34, marginTop: 12 }}>{bookings.filter((booking) => booking.status === 'PENDING_CONFIRMATION').length}</div>
        </div>
        <div className="card">
          <p>Confirmed</p>
          <div style={{ fontSize: 34, marginTop: 12 }}>{bookings.filter((booking) => booking.status === 'CONFIRMED').length}</div>
        </div>
      </section>

      <section className="section">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <h2>Test-drive requests</h2>
          <button className="btn secondary" type="button" onClick={() => void loadBookings()} disabled={loading}>Refresh</button>
        </div>
        {error && <p role="alert" style={{ background: '#fff1ef', color: '#a33225', padding: 12, borderRadius: 8, marginTop: 16 }}>{error}</p>}
        {message && <p role="status" style={{ background: '#edf7ef', color: '#245b36', padding: 12, borderRadius: 8, marginTop: 16 }}>{message}</p>}
        {loading ? <p className="muted" style={{ marginTop: 18 }}>Loading requests…</p> : bookings.length === 0 ? (
          <div className="panel"><p className="muted">No test-drive requests have been submitted yet.</p></div>
        ) : (
          <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>
            {bookings.map((booking) => (
              <article className="panel" key={booking.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div className="eyebrow">{booking.status.replaceAll('_', ' ')}</div>
                    <h3 style={{ fontSize: 20, marginTop: 7 }}>{booking.customerName}</h3>
                    <p className="muted" style={{ fontSize: 13 }}>{booking.email}</p>
                  </div>
                  <div style={{ fontSize: 13, color: '#536258' }}>Preferred date: <strong>{booking.preferredDate}</strong></div>
                </div>
                <div style={{ display: 'grid', gap: 5, marginTop: 16, fontSize: 14 }}>
                  <p><strong>Vehicle:</strong> {booking.vehicleName}</p>
                  <p><strong>Dealership:</strong> {booking.dealershipName} · {booking.dealershipCity}</p>
                  {booking.notes && <p><strong>Notes:</strong> {booking.notes}</p>}
                  <p className="muted" style={{ fontSize: 11 }}>Request ID: {booking.id}</p>
                </div>
                {booking.status === 'PENDING_CONFIRMATION' && (
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
                    <button className="btn" type="button" disabled={busyId === booking.id} onClick={() => void updateStatus(booking.id, 'CONFIRMED')}>{busyId === booking.id ? 'Updating…' : 'Confirm booking'}</button>
                    <button className="btn secondary" type="button" disabled={busyId === booking.id} onClick={() => void updateStatus(booking.id, 'REJECTED')}>Reject request</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
      <p className="muted" style={{ fontSize: 11 }}>Prototype only: admin routes currently have no authentication or authorization. Add secure server-side role checks before using with real customer data.</p>
    </main>
  );
}
