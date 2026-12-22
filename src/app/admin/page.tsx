"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Booking = {
  id: string; preferredDate: string; status: string; notes: string | null; createdAt: string;
  customerName: string; email: string; vehicleName: string; dealershipName: string; dealershipCity: string;
};
type Reservation = {
  id: string; status: string; customerNote: string | null; createdAt: string; customerName: string; email: string;
  vehicleName: string; variantName: string; variantPrice: string; dealershipName: string; dealershipCity: string;
  proposalId: string | null; proposedAmount: string | null; proposalStatus: string | null; salesNote: string | null;
};

export default function AdminPage() {
  const [name, setName] = useState("Demo Admin");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [counterAmounts, setCounterAmounts] = useState<Record<string, string>>({});
  const [salesNotes, setSalesNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [bookingResponse, reservationResponse] = await Promise.all([
        fetch("/api/admin/test-drives", { cache: "no-store" }),
        fetch("/api/admin/reservations", { cache: "no-store" }),
      ]);
      const bookingData = await bookingResponse.json();
      const reservationData = await reservationResponse.json();
      if (!bookingResponse.ok) throw new Error(bookingData.error || "Unable to load test-drive requests.");
      if (!reservationResponse.ok) throw new Error(reservationData.error || "Unable to load reservations.");
      setBookings(bookingData.bookings || []);
      setReservations(reservationData.reservations || []);
      setCounterAmounts((current) => {
        const next = { ...current };
        for (const item of reservationData.reservations || []) if (next[item.id] === undefined) next[item.id] = item.proposedAmount || "";
        return next;
      });
      setSalesNotes((current) => {
        const next = { ...current };
        for (const item of reservationData.reservations || []) if (next[item.id] === undefined) next[item.id] = item.salesNote || "";
        return next;
      });
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load admin data."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { setName(sessionStorage.getItem("aureon-demo-name") || "Demo Admin"); void loadData(); }, [loadData]);

  async function updateBooking(bookingId: string, status: "CONFIRMED" | "REJECTED") {
    setBusyId(bookingId); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/test-drives", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookingId, status }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to update booking.");
      setMessage("Test-drive request updated."); await loadData();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update booking."); }
    finally { setBusyId(""); }
  }

  async function updateReservation(item: Reservation, action: "APPROVE" | "REJECT" | "COUNTER" | "CLOSE") {
    setBusyId(item.id); setError(""); setMessage("");
    try {
      const counterofferAmount = Number(counterAmounts[item.id]);
      if (action === "COUNTER" && (!Number.isFinite(counterofferAmount) || counterofferAmount <= 0)) throw new Error("Enter a valid counteroffer amount in rupees.");
      const payload = action === "APPROVE"
        ? { reservationId: item.id, reservationStatus: "APPROVED", proposalStatus: "ACCEPTED", salesNote: salesNotes[item.id] || "" }
        : action === "REJECT" || action === "CLOSE"
          ? { reservationId: item.id, reservationStatus: "REJECTED", ...(item.proposalStatus === "DECLINED" ? {} : { proposalStatus: "DECLINED" }), salesNote: salesNotes[item.id] || "" }
          : { reservationId: item.id, reservationStatus: "UNDER_REVIEW", proposalStatus: "COUNTEROFFERED", counterofferAmount, salesNote: salesNotes[item.id] || "" };
      const response = await fetch("/api/admin/reservations", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to update reservation.");
      setMessage(action === "COUNTER" ? "Counteroffer sent to the customer." : action === "CLOSE" ? "Declined reservation closed." : "Reservation review updated.");
      await loadData();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update reservation."); }
    finally { setBusyId(""); }
  }

  const pending = reservations.filter((item) => item.proposalStatus === "PENDING_REVIEW" || item.status === "SUBMITTED" || item.status === "UNDER_REVIEW").length;

  return (
    <main className="container" style={{ paddingBottom: 60 }}>
      <header className="nav"><Link href="/" className="brand">AUREON MOTORS</Link><Link href="/dashboard" className="muted">Customer dashboard</Link></header>
      <div style={{ padding: "54px 0 28px" }}><div className="eyebrow">Launch operations</div><h1 style={{ fontSize: 38, fontWeight: 500 }}>Hello, {name}.</h1><p className="muted">Review test drives, vehicle reservations and customer price proposals.</p></div>

      <section className="cards" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))" }}>
        <div className="card"><p>Total test-drive requests</p><div style={{ fontSize: 34, marginTop: 12 }}>{bookings.length}</div></div>
        <div className="card"><p>Confirmed test drives</p><div style={{ fontSize: 34, marginTop: 12 }}>{bookings.filter((b) => b.status === "CONFIRMED").length}</div></div>
        <div className="card"><p>Reservations to review</p><div style={{ fontSize: 34, marginTop: 12 }}>{pending}</div></div>
      </section>

      {error && <p role="alert" style={{ background: "#fff1ef", color: "#a33225", padding: 12, borderRadius: 8, marginTop: 18 }}>{error}</p>}
      {message && <p role="status" style={{ background: "#edf7ef", color: "#245b36", padding: 12, borderRadius: 8, marginTop: 18 }}>{message}</p>}

      <section className="section">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><h2>Test-drive requests</h2><button className="btn secondary" type="button" onClick={() => void loadData()} disabled={loading}>Refresh all</button></div>
        {bookings.length === 0 ? <div className="panel"><p className="muted">{loading ? "Loading…" : "No test-drive requests."}</p></div> : <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
          {bookings.map((booking) => <article className="panel" key={booking.id}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><div><div className="eyebrow">{booking.status.replaceAll("_", " ")}</div><h3 style={{ fontSize: 20, marginTop: 7 }}>{booking.customerName}</h3><p className="muted" style={{ fontSize: 13 }}>{booking.email}</p></div><div style={{ fontSize: 13 }}>Preferred date: <strong>{booking.preferredDate}</strong></div></div>
            <div style={{ display: "grid", gap: 5, marginTop: 16, fontSize: 14 }}><p><strong>Vehicle:</strong> {booking.vehicleName}</p><p><strong>Dealership:</strong> {booking.dealershipName} · {booking.dealershipCity}</p>{booking.notes && <p><strong>Notes:</strong> {booking.notes}</p>}<p className="muted" style={{ fontSize: 11 }}>Request ID: {booking.id}</p></div>
            {booking.status === "PENDING_CONFIRMATION" && <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}><button className="btn" type="button" disabled={busyId === booking.id} onClick={() => void updateBooking(booking.id, "CONFIRMED")}>Confirm booking</button><button className="btn secondary" type="button" disabled={busyId === booking.id} onClick={() => void updateBooking(booking.id, "REJECTED")}>Reject request</button></div>}
          </article>)}
        </div>}
      </section>

      <section className="section">
        <h2>Vehicle reservations & price proposals</h2>
        {reservations.length === 0 ? <div className="panel" style={{ marginTop: 16 }}><p className="muted">{loading ? "Loading…" : "No vehicle reservations submitted yet."}</p></div> : <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
          {reservations.map((item) => <article className="panel" key={item.id}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><div><div className="eyebrow">{item.status.replaceAll("_", " ")} · {item.proposalStatus?.replaceAll("_", " ") || "NO PROPOSAL"}</div><h3 style={{ fontSize: 20, marginTop: 7 }}>{item.customerName}</h3><p className="muted" style={{ fontSize: 13 }}>{item.email}</p></div><span className="muted" style={{ fontSize: 12 }}>{new Date(item.createdAt).toLocaleString("en-IN")}</span></div>
            <div style={{ display: "grid", gap: 6, marginTop: 14, fontSize: 14 }}><p><strong>Vehicle:</strong> {item.vehicleName} · {item.variantName}</p><p><strong>Dealership:</strong> {item.dealershipName} · {item.dealershipCity}</p><p><strong>Listed price:</strong> ₹{Number(item.variantPrice).toLocaleString("en-IN")}</p><p><strong>Customer proposal:</strong> ₹{Number(item.proposedAmount || 0).toLocaleString("en-IN")}</p>{item.customerNote && <p><strong>Customer note:</strong> {item.customerNote}</p>}<p className="muted" style={{ fontSize: 11 }}>Reservation ID: {item.id}</p></div>
            {item.proposalStatus === "PENDING_REVIEW" || item.status === "SUBMITTED" || item.status === "UNDER_REVIEW" ? <div style={{ display: "grid", gap: 12, marginTop: 18 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600 }}>Counteroffer amount (₹)<input type="number" min="1" step="1" value={counterAmounts[item.id] || ""} onChange={(e) => setCounterAmounts((current) => ({ ...current, [item.id]: e.target.value }))} style={{ width: "100%", maxWidth: 360, padding: "11px 12px", border: "1px solid #d8ddd8", borderRadius: 8, marginTop: 7 }} /></label>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600 }}>Message to customer<textarea rows={2} maxLength={1000} value={salesNotes[item.id] || ""} onChange={(e) => setSalesNotes((current) => ({ ...current, [item.id]: e.target.value }))} style={{ width: "100%", padding: "11px 12px", border: "1px solid #d8ddd8", borderRadius: 8, marginTop: 7, resize: "vertical" }} placeholder="Optional explanation or terms" /></label>
              {item.proposalStatus === "DECLINED" ? <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}><button className="btn secondary" type="button" disabled={busyId === item.id} onClick={() => void updateReservation(item, "CLOSE")}>Close declined reservation</button></div> : <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}><button className="btn" type="button" disabled={busyId === item.id} onClick={() => void updateReservation(item, "APPROVE")}>Approve & accept price</button><button className="btn secondary" type="button" disabled={busyId === item.id} onClick={() => void updateReservation(item, "COUNTER")}>Send counteroffer</button><button className="btn secondary" type="button" disabled={busyId === item.id} onClick={() => void updateReservation(item, "REJECT")}>Reject</button></div>}
            </div> : <p className="muted" style={{ marginTop: 14 }}>Review completed. {item.salesNote || ""}</p>}
          </article>)}
        </div>}
      </section>
      <p className="muted" style={{ fontSize: 11 }}>Prototype only: admin routes currently have no authentication or authorization. Add secure server-side role checks before using with real customer data.</p>
    </main>
  );
}
