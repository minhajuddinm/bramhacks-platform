import type { Metadata, Viewport } from 'next';
import { Archivo, IBM_Plex_Mono, Public_Sans } from 'next/font/google';
import { StoreProvider } from '@/lib/store';
import { DemoBar } from '@/components/DemoBar';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
const publicSans = Public_Sans({ subsets: ['latin'], variable: '--font-public', display: 'swap' });
const plex = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-plex', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'BramHacks 2027 · City of Brampton', template: '%s · BramHacks 2027' },
  description: 'BramHacks 2027, the City of Brampton hackathon on space technology. March 12 to 14, 2027. Demo build with sample data.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1f3fd1' },
    { media: '(prefers-color-scheme: dark)', color: '#0a1018' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={`${archivo.variable} ${publicSans.variable} ${plex.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to main content</a>
        <StoreProvider>
          <DemoBar />
          {children}
        </StoreProvider>
      </body>
    </html>
  );
}
