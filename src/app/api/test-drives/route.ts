import { NextResponse } from 'next/server';
import { and, asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { customerProfiles, dealerships, testDriveBookings, users, vehicles } from '@/db/schema';

export const runtime = 'nodejs';

const bookingSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.email(),
  phone: z.string().trim().min(7).max(30),
  city: z.string().trim().min(2).max(100),
  vehicleId: z.uuid(),
  dealershipId: z.uuid(),
  preferredDate: z.iso.date(),
  notes: z.string().trim().max(1000).optional().default(''),
});

export async function GET(request: Request) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email')?.trim().toLowerCase();
    const [vehicleRows, dealershipRows] = await Promise.all([
      db.select({ id: vehicles.id, name: vehicles.name, category: vehicles.category })
        .from(vehicles).where(eq(vehicles.active, true)).orderBy(asc(vehicles.name)),
      db.select({ id: dealerships.id, name: dealerships.name, city: dealerships.city, address: dealerships.address })
        .from(dealerships).where(eq(dealerships.active, true)).orderBy(asc(dealerships.city)),
    ]);

    let bookings: Array<{
      id: string;
      status: string;
      preferredDate: string;
      createdAt: Date;
      vehicleName: string;
      dealershipName: string;
      dealershipCity: string;
      notes: string | null;
    }> = [];

    if (email && z.email().safeParse(email).success) {
      bookings = await db.select({
        id: testDriveBookings.id,
        status: testDriveBookings.status,
        preferredDate: testDriveBookings.preferredDate,
        createdAt: testDriveBookings.createdAt,
        vehicleName: vehicles.name,
        dealershipName: dealerships.name,
        dealershipCity: dealerships.city,
        notes: testDriveBookings.notes,
      })
        .from(testDriveBookings)
        .innerJoin(users, eq(testDriveBookings.userId, users.id))
        .innerJoin(vehicles, eq(testDriveBookings.vehicleId, vehicles.id))
        .innerJoin(dealerships, eq(testDriveBookings.dealershipId, dealerships.id))
        .where(eq(users.email, email))
        .orderBy(desc(testDriveBookings.createdAt));
    }

    return NextResponse.json({ vehicles: vehicleRows, dealerships: dealershipRows, bookings });
  } catch (error) {
    console.error('Unable to load test-drive data:', error);
    return NextResponse.json({ error: 'Unable to load booking options or history.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const parsed = bookingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please check the booking details and try again.', details: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  if (data.preferredDate < new Date().toISOString().slice(0, 10)) {
    return NextResponse.json({ error: 'Please choose today or a future date.' }, { status: 400 });
  }

  try {
    const db = getDb();
    const [vehicle] = await db.select({ id: vehicles.id }).from(vehicles)
      .where(and(eq(vehicles.id, data.vehicleId), eq(vehicles.active, true))).limit(1);
    const [dealership] = await db.select({ id: dealerships.id }).from(dealerships)
      .where(and(eq(dealerships.id, data.dealershipId), eq(dealerships.active, true))).limit(1);
    if (!vehicle || !dealership) {
      return NextResponse.json({ error: 'The selected vehicle or dealership is no longer available. Refresh and try again.' }, { status: 400 });
    }

    const [customer] = await db.insert(users).values({
      email: data.email.toLowerCase(),
      displayName: data.name,
      role: 'CUSTOMER',
    }).onConflictDoUpdate({
      target: users.email,
      set: { displayName: data.name },
    }).returning({ id: users.id });

    await db.insert(customerProfiles).values({
      userId: customer.id,
      phone: data.phone,
      city: data.city,
    }).onConflictDoUpdate({
      target: customerProfiles.userId,
      set: { phone: data.phone, city: data.city },
    });

    const [booking] = await db.insert(testDriveBookings).values({
      userId: customer.id,
      vehicleId: data.vehicleId,
      dealershipId: data.dealershipId,
      preferredDate: data.preferredDate,
      notes: data.notes || null,
      status: 'PENDING_CONFIRMATION',
    }).returning({ id: testDriveBookings.id, status: testDriveBookings.status, preferredDate: testDriveBookings.preferredDate, createdAt: testDriveBookings.createdAt });

    return NextResponse.json({ message: 'Your test-drive request has been submitted.', booking }, { status: 201 });
  } catch (error) {
    console.error('Unable to create test-drive booking:', error);
    return NextResponse.json({ error: 'We could not submit your request. Please verify the database setup and try again.' }, { status: 500 });
  }
}
