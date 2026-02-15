import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Second Brain - Hybrid RAG',
  description: 'Local Obsidian vault search with optional AI enhancement',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
