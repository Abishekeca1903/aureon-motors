import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { dealerships, priceProposals, reservations, users, vehicles, vehicleVariants } from '@/db/schema';

export const runtime = 'nodejs';
const updateSchema = z.object({
  reservationId: z.uuid(),
  reservationStatus: z.enum(['UNDER_REVIEW', 'APPROVED', 'REJECTED']),
  proposalStatus: z.enum(['ACCEPTED', 'DECLINED', 'COUNTEROFFERED']).optional(),
  salesNote: z.string().trim().max(1000).optional(),
});

export async function GET() {
  try {
    const db = getDb();
    const rows = await db.select({
      id: reservations.id, status: reservations.status, customerNote: reservations.customerNote,
      createdAt: reservations.createdAt, customerName: users.displayName, email: users.email,
      vehicleName: vehicles.name, variantName: vehicleVariants.name, variantPrice: vehicleVariants.price,
      dealershipName: dealerships.name, dealershipCity: dealerships.city,
      proposalId: priceProposals.id, proposedAmount: priceProposals.proposedAmount,
      proposalStatus: priceProposals.status, salesNote: priceProposals.salesNote,
    }).from(reservations)
      .innerJoin(users, eq(reservations.userId, users.id))
      .innerJoin(vehicles, eq(reservations.vehicleId, vehicles.id))
      .innerJoin(vehicleVariants, eq(reservations.variantId, vehicleVariants.id))
      .innerJoin(dealerships, eq(reservations.dealershipId, dealerships.id))
      .leftJoin(priceProposals, eq(priceProposals.reservationId, reservations.id))
      .orderBy(desc(reservations.createdAt));
    return NextResponse.json({ reservations: rows });
  } catch (error) {
    console.error('Unable to load admin reservations:', error);
    return NextResponse.json({ error: 'Unable to load reservations.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid reservation update.' }, { status: 400 });
  const data = parsed.data;
  try {
    const db = getDb();
    const [reservation] = await db.update(reservations).set({ status: data.reservationStatus })
      .where(eq(reservations.id, data.reservationId)).returning({ id: reservations.id });
    if (!reservation) return NextResponse.json({ error: 'Reservation not found.' }, { status: 404 });
    if (data.proposalStatus) {
      await db.update(priceProposals).set({
        status: data.proposalStatus,
        salesNote: data.salesNote || null,
      }).where(eq(priceProposals.reservationId, data.reservationId));
    }
    return NextResponse.json({ message: 'Reservation review updated.' });
  } catch (error) {
    console.error('Unable to update reservation:', error);
    return NextResponse.json({ error: 'Unable to update reservation.' }, { status: 500 });
  }
}
