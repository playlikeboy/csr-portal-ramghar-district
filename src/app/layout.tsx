import type {Metadata, Viewport} from 'next';
import {Noto_Sans, Plus_Jakarta_Sans} from 'next/font/google';
import './globals.css';
import {Providers} from '@/components/providers';

const sans = Noto_Sans({variable: '--font-sans', subsets: ['latin', 'devanagari'], display: 'swap'});
const heading = Plus_Jakarta_Sans({variable: '--font-heading', subsets: ['latin'], display: 'swap'});

export const metadata: Metadata = {
  title: {
    default: 'Ramgarh CSR Connect — District CSR Partnership & Impact Portal',
    template: '%s · Ramgarh CSR Connect',
  },
  description:
    'A proposed district platform connecting verified development priorities in Ramgarh, Jharkhand with responsible corporate CSR participation, and monitoring implementation and impact.',
  applicationName: 'Ramgarh CSR Connect',
  robots: {index: false, follow: false},
};

export const viewport: Viewport = {
  themeColor: '#0e5e4f',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${sans.variable} ${heading.variable}`} data-theme="light">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
