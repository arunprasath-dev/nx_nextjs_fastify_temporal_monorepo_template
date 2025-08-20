import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

export const metadata: Metadata = {
  title: 'UI',
  description: 'Next.js App Router in an Nx + pnpm monorepo',
};

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <main style={{ padding: 24 }}>{children}</main>
      </body>
    </html>
  );
}
