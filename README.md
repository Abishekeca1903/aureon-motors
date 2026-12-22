# AUREON MOTORS — New Vehicle Launch Customer Experience

Minimal Next.js prototype for the fictional AUREON ASTER X premium electric SUV launch.

> Demo notice: brand, vehicle, specifications, prices and sample data are fictional. Current sign-in is browser session role selection, not secure authentication. Do not use it for real customer data or production authorization.

## Stack
Next.js App Router, React, TypeScript, Tailwind CSS v4, Neon PostgreSQL, Drizzle ORM, Zod and Lucide.

## Local setup
Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
```
Set DATABASE_URL in .env.local using your Neon connection string. Never commit this file.

Initialize schema and sample data:
```bash
npm run db:push
npm run db:seed
npm run dev
```
Open http://localhost:3000. Health endpoint: /api/health.

## Demo experiences
- Customer: customer@aureon.demo — choose “Continue as demo customer”.
- Admin: admin@aureon.demo — choose “Continue as demo admin”.
These are display identities only; no password or real authentication is implemented.

## Vercel
Import this GitHub repository as a Next.js project. Add DATABASE_URL and DEMO_AUTH_ENABLED=true to Vercel environment variables, then deploy. Apply schema changes using Drizzle before relying on database-backed features.

## Current scope
Landing page, demo customer/admin screens, health endpoint and initial database schema/seed foundation. Booking, reservation and proposal workflows are subsequent milestones.
