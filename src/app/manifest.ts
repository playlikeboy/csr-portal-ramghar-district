import type {MetadataRoute} from 'next';

/** Web app manifest (served at /manifest.webmanifest). Colours come from the Ramgarh theme (src/themes/ramgarh). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Ramgarh CSR Connect — District CSR Partnership Portal (demo)',
    short_name: 'Ramgarh CSR',
    description:
      'A proposed CSR partnership portal for Ramgarh district, Jharkhand: find checked local projects, see the map and follow CSR funding and results. Demo with sample data; not an official government website.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    theme_color: '#0e5e4f',
    background_color: '#f0f1f1',
    lang: 'en-IN',
    dir: 'ltr',
    categories: ['government', 'business', 'productivity'],
    icons: [
      {src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any'},
      {src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any'},
      {src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable'},
      {src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'},
    ],
    shortcuts: [
      {name: 'Projects', short_name: 'Projects', description: 'Browse CSR projects in Ramgarh district', url: '/projects', icons: [{src: '/icons/icon-192.png', sizes: '192x192'}]},
      {name: 'Map', short_name: 'Map', description: 'Projects on the district map', url: '/map', icons: [{src: '/icons/icon-192.png', sizes: '192x192'}]},
      {name: 'Impact', short_name: 'Impact', description: 'CSR funding and results', url: '/impact', icons: [{src: '/icons/icon-192.png', sizes: '192x192'}]},
      {name: 'Sign in', short_name: 'Sign in', description: 'Sign in to your workspace', url: '/login', icons: [{src: '/icons/icon-192.png', sizes: '192x192'}]},
    ],
    screenshots: [
      {src: '/icons/screenshot-wide.png', sizes: '1280x720', type: 'image/png', form_factor: 'wide', label: 'Home page of Ramgarh CSR Connect on a computer'},
      {src: '/icons/screenshot-narrow.png', sizes: '540x1170', type: 'image/png', form_factor: 'narrow', label: 'Projects list on a phone'},
    ],
  };
}
