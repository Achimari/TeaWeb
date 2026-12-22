import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Chakra Petch: strict, upright and chamfered, for the dictionary entry and every label. Self-hosted, Latin.
const display = localFont({
  src: [
    { path: './fonts/chakra-petch-400-latin.woff2', weight: '400' },
    { path: './fonts/chakra-petch-500-latin.woff2', weight: '500' },
    { path: './fonts/chakra-petch-700-latin.woff2', weight: '700' },
  ],
  variable: '--font-display', display: 'swap', adjustFontFallback: 'Arial',
});

export const metadata: Metadata = { title: 'The Tea Party', description: 'Tea. A hot beverage, a sculptural teapot to turn and decorate, one shared tea timer and today’s line.' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#f1e8d8' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={display.variable}><body>{children}</body></html>;
}
