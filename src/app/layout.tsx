import type {Metadata, Viewport} from 'next';
import {Noto_Sans, Plus_Jakarta_Sans} from 'next/font/google';
import './globals.css';
import {Providers} from '@/components/providers';
import {getLocale, getT} from '@/lib/i18n/server';

const sans = Noto_Sans({variable: '--font-sans', subsets: ['latin', 'devanagari'], display: 'swap'});
const heading = Plus_Jakarta_Sans({variable: '--font-heading', subsets: ['latin'], display: 'swap'});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: {
      default: t.meta.siteTitle,
      template: '%s · Ramgarh CSR Connect',
    },
    description: t.meta.siteDescription,
    applicationName: 'Ramgarh CSR Connect',
    robots: {index: false, follow: false},
  };
}

export const viewport: Viewport = {
  themeColor: '#0e5e4f',
};

export default async function RootLayout({children}: {children: React.ReactNode}) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${sans.variable} ${heading.variable}`} data-theme="light">
      <body>
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
