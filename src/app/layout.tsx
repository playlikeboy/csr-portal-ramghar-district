import type {Metadata, Viewport} from 'next';
import {Inter, JetBrains_Mono, Noto_Sans_Devanagari, Plus_Jakarta_Sans} from 'next/font/google';
import '@/styles/globals.css';
import {Providers} from '@/components/providers';
import {ServiceWorkerRegister} from '@/components/pwa/sw-register';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {DICTIONARIES} from '@/lib/i18n/dictionaries';
import {OG_IMAGE, SITE_NAME, siteUrl} from '@/lib/seo';
import {cx} from '@/utils/cx';

const inter = Inter({variable: '--font-inter', subsets: ['latin'], display: 'swap'});
const jakarta = Plus_Jakarta_Sans({variable: '--font-jakarta', subsets: ['latin'], weight: ['500', '600', '700'], display: 'swap'});
const devanagari = Noto_Sans_Devanagari({variable: '--font-devanagari', subsets: ['devanagari'], weight: ['400', '500', '600', '700'], display: 'swap'});
const mono = JetBrains_Mono({variable: '--font-mono-source', subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap'});

export function generateMetadata(): Metadata {
  const t = DICTIONARIES[DEFAULT_LOCALE];
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: t.meta.siteTitle,
      template: '%s · Ramgarh CSR Connect',
    },
    description: t.meta.siteDescription,
    applicationName: SITE_NAME,
    // Safe default: pages are NOT indexed unless they opt in (public pages use publicPageMetadata / buildPageMetadata).
    robots: {index: false, follow: false},
    icons: {
      icon: [
        {url: '/favicon.ico', sizes: 'any'},
        {url: '/logo.png', type: 'image/png', sizes: '256x256'},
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
  themeColor: '#08264b',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang={DEFAULT_LOCALE} dir="ltr" className={cx(inter.variable, jakarta.variable, devanagari.variable, mono.variable)}>
      <body className="min-h-dvh bg-background-full font-sans text-body-regular text-text-primary antialiased">
        <Providers locale={DEFAULT_LOCALE}>{children}</Providers>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
