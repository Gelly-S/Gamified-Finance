import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Gamified Finance',
  description: 'Save like a game — goals, coins, and cute rewards.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body className="min-h-screen bg-gradient-to-b from-indigo-50 via-white to-pink-50 text-slate-800">
        <div className="max-w-5xl mx-auto p-4 md:p-8">{children}</div>
      </body>
    </html>
  );
}
