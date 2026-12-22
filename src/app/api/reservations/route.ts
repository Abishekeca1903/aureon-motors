import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { customerProfiles, dealerships, priceProposals, reservations, users, vehicles, vehicleVariants } from '@/db/schema';

export const runtime = 'nodejs';

const createSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.email(),
  phone: z.string().trim().min(7).max(30),
  city: z.string().trim().min(2).max(100),
  vehicleId: z.uuid(),
  variantId: z.uuid(),
  dealershipId: z.uuid(),
  customerNote: z.string().trim().max(1000).optional().default(''),
  proposedAmount: z.coerce.number().positive().max(100000000),
});

export async function GET(request: Request) {
  const email = new URL(request.url).searchParams.get('email')?.trim().toLowerCase();
  if (!email || !z.email().safeParse(email).success) {
    return NextResponse.json({ error: 'A valid booking email is required.' }, { status: 400 });
  }
  try {
    const db = getDb();
    const rows = await db.select({
      id: reservations.id,
      status: reservations.status,
      customerNote: reservations.customerNote,
      createdAt: reservations.createdAt,
      vehicleName: vehicles.name,
      variantName: vehicleVariants.name,
      variantPrice: vehicleVariants.price,
      dealershipName: dealerships.name,
      dealershipCity: dealerships.city,
      proposalId: priceProposals.id,
      proposedAmount: priceProposals.proposedAmount,
      proposalStatus: priceProposals.status,
      salesNote: priceProposals.salesNote,
    })
      .from(reservations)
      .innerJoin(users, eq(reservations.userId, users.id))
      .innerJoin(vehicles, eq(reservations.vehicleId, vehicles.id))
      .innerJoin(vehicleVariants, eq(reservations.variantId, vehicleVariants.id))
      .innerJoin(dealerships, eq(reservations.dealershipId, dealerships.id))
      .leftJoin(priceProposals, eq(priceProposals.reservationId, reservations.id))
      .where(eq(users.email, email))
      .orderBy(desc(reservations.createdAt));
    return NextResponse.json({ reservations: rows });
  } catch (error) {
    console.error('Unable to load reservations:', error);
    return NextResponse.json({ error: 'Unable to load reservations.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Please check the reservation details and proposed amount.' }, { status: 400 });
  const data = parsed.data;
  try {
    const db = getDb();
    const [variant] = await db.select({ id: vehicleVariants.id, vehicleId: vehicleVariants.vehicleId, price: vehicleVariants.price })
      .from(vehicleVariants).where(eq(vehicleVariants.id, data.variantId)).limit(1);
    const [dealer] = await db.select({ id: dealerships.id }).from(dealerships).where(eq(dealerships.id, data.dealershipId)).limit(1);
    if (!variant || variant.vehicleId !== data.vehicleId || !dealer) {
      return NextResponse.json({ error: 'The selected variant or dealership is invalid. Refresh and try again.' }, { status: 400 });
    }
    const [customer] = await db.insert(users).values({
      email: data.email.toLowerCase(), displayName: data.name, role: 'CUSTOMER',
    }).onConflictDoUpdate({ target: users.email, set: { displayName: data.name } }).returning({ id: users.id });
    await db.insert(customerProfiles).values({ userId: customer.id, phone: data.phone, city: data.city })
      .onConflictDoUpdate({ target: customerProfiles.userId, set: { phone: data.phone, city: data.city } });
    const [reservation] = await db.insert(reservations).values({
      userId: customer.id, vehicleId: data.vehicleId, variantId: data.variantId,
      dealershipId: data.dealershipId, customerNote: data.customerNote || null, status: 'SUBMITTED',
    }).returning({ id: reservations.id, status: reservations.status, createdAt: reservations.createdAt });
    const [proposal] = await db.insert(priceProposals).values({
      reservationId: reservation.id, proposedAmount: data.proposedAmount, status: 'PENDING_REVIEW',
    }).returning({ id: priceProposals.id, proposedAmount: priceProposals.proposedAmount, status: priceProposals.status });
    return NextResponse.json({ message: 'Your reservation and price proposal have been submitted.', reservation, proposal }, { status: 201 });
  } catch (error) {
    console.error('Unable to create reservation:', error);
    return NextResponse.json({ error: 'We could not submit your reservation. Please try again.' }, { status: 500 });
  }
}
