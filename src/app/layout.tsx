import type {Metadata, Viewport} from 'next';
import {Noto_Sans, Plus_Jakarta_Sans} from 'next/font/google';
import './globals.css';
import {Providers} from '@/components/providers';
import {ServiceWorkerRegister} from '@/components/pwa/sw-register';
import {getLocale, getT} from '@/lib/i18n/server';
import {OG_IMAGE, SITE_NAME, siteUrl} from '@/lib/seo';

const sans = Noto_Sans({variable: '--font-sans', subsets: ['latin', 'devanagari'], display: 'swap'});
const heading = Plus_Jakarta_Sans({variable: '--font-heading', subsets: ['latin'], display: 'swap'});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: t.meta.siteTitle,
      template: '%s · Ramgarh CSR Connect',
    },
    description: t.meta.siteDescription,
    applicationName: SITE_NAME,
    // Safe default: pages are NOT indexed unless they opt in (public pages use publicPageMetadata / buildPageMetadata).
    // Workspaces, sign-in pages, /pitch and /offline inherit this.
    robots: {index: false, follow: false},
    icons: {
      icon: [
        {url: '/favicon.ico', sizes: 'any'},
        {url: '/icons/icon-192.png', type: 'image/png', sizes: '192x192'},
      ],
      apple: [{url: '/icons/apple-touch-icon.png', sizes: '180x180'}],
    },
    appleWebApp: {capable: true, title: 'Ramgarh CSR', statusBarStyle: 'default'},
    formatDetection: {telephone: false},
    openGraph: {type: 'website', siteName: SITE_NAME, images: [OG_IMAGE]},
    twitter: {card: 'summary_large_image', images: [OG_IMAGE.url]},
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
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
