import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'AUREON MOTORS | The future moves with you', description: 'Discover the fictional AUREON ASTER X electric SUV launch experience.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
