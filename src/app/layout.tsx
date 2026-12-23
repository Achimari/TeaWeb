import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Source Serif 4 (SIL OFL, src/app/fonts/OFL-source-serif-4.txt): the dictionary entry, set like the framed print.
// Two files only: upright 400 for the headword, the pronunciation and the definition, and a true bold italic for
// "noun.". Controls use the system sans. Self-hosted Latin subsets with a metric-matched Times New Roman fallback.
const sourceSerif = localFont({
  src: [
    { path: './fonts/source-serif-4-400-latin.woff2', weight: '400', style: 'normal' },
    { path: './fonts/source-serif-4-700-italic-latin.woff2', weight: '700', style: 'italic' },
  ],
  variable: '--font-serif', display: 'swap', adjustFontFallback: 'Times New Roman',
});

export const metadata: Metadata = { title: 'The Tea Party', description: 'Tea. A hot beverage, a sculptural teapot to turn and decorate, one shared tea timer and today’s line.' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#fbfaf7' };

// Starts the teapot's model download while the page is still parsing, on devices that can draw it (PERF-01/02).
// The same check (WebGL 2, which three.js requires) and the same request as TeapotStage's canRender and preloadModel,
// which reuse this link.
const EARLY_MODEL = `try{var c=document.createElement('canvas'),g=c.getContext('webgl2');if(g){var x=g.getExtension('WEBGL_lose_context');x&&x.loseContext();var l=document.createElement('link');l.rel='preload';l.as='fetch';l.href='/models/teapot.glb';l.crossOrigin='anonymous';document.head.appendChild(l)}}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={sourceSerif.variable}><head><script dangerouslySetInnerHTML={{ __html: EARLY_MODEL }} /></head><body>{children}</body></html>;
}
