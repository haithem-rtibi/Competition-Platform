import type { Metadata } from 'next';
import { ThemeProvider } from '@competition/ui';
import './globals.css';

export const metadata: Metadata = {
  title: 'Competition Platform',
  description: 'Professional, reusable competition management platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
