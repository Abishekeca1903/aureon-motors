import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { dealerships, testDriveBookings, users, vehicles } from '@/db/schema';

export const runtime = 'nodejs';

const updateSchema = z.object({
  bookingId: z.uuid(),
  status: z.enum(['CONFIRMED', 'REJECTED', 'COMPLETED', 'CANCELLED']),
});

export async function GET() {
  try {
    const db = getDb();
    const rows = await db.select({
      id: testDriveBookings.id,
      preferredDate: testDriveBookings.preferredDate,
      status: testDriveBookings.status,
      notes: testDriveBookings.notes,
      createdAt: testDriveBookings.createdAt,
      customerName: users.displayName,
      email: users.email,
      vehicleName: vehicles.name,
      dealershipName: dealerships.name,
      dealershipCity: dealerships.city,
    })
      .from(testDriveBookings)
      .innerJoin(users, eq(testDriveBookings.userId, users.id))
      .innerJoin(vehicles, eq(testDriveBookings.vehicleId, vehicles.id))
      .innerJoin(dealerships, eq(testDriveBookings.dealershipId, dealerships.id))
      .orderBy(desc(testDriveBookings.createdAt));
    return NextResponse.json({ bookings: rows });
  } catch (error) {
    console.error('Unable to load admin test-drive requests:', error);
    return NextResponse.json({ error: 'Unable to load test-drive requests.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid booking update.' }, { status: 400 });
  }

  try {
    const db = getDb();
    const [updated] = await db.update(testDriveBookings)
      .set({ status: parsed.data.status })
      .where(eq(testDriveBookings.id, parsed.data.bookingId))
      .returning({ id: testDriveBookings.id, status: testDriveBookings.status });

    if (!updated) {
      return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Booking status updated.', booking: updated });
  } catch (error) {
    console.error('Unable to update test-drive request:', error);
    return NextResponse.json({ error: 'Unable to update booking status.' }, { status: 500 });
  }
}
