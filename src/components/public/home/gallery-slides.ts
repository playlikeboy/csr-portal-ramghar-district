/**
 * Home page photo slides: openly licensed photos of places in Ramgarh district, from Wikimedia Commons.
 * Each licence was checked on the file's Commons page. These are places, not portal projects.
 * Files are resized copies in /public/gallery (max 1600 px wide, WebP).
 */
export interface GallerySlide {
  src: string;
  width: number;
  height: number;
  /** Alt text: what the photo shows. */
  alt: string;
  place: string;
  /** Short line about the portal (never claims the photo is a project). */
  message: string;
  cta: {label: string; href: string};
  author: string;
  license: 'CC0' | 'CC BY 2.0' | 'CC BY-SA 3.0' | 'CC BY-SA 4.0' | 'CC BY 4.0';
  licenseUrl: string;
  sourceUrl: string;
}

export const GALLERY_SLIDES: GallerySlide[] = [
  {
    src: '/gallery/rajrappa-temple.webp',
    width: 1600,
    height: 1296,
    alt: 'The colourful Maa Chhinnamastika temple at Rajrappa, with tall striped towers and trees around it',
    place: 'Maa Chhinnamastika temple, Rajrappa (Chitarpur block)',
    message: 'Find projects in your block. See what is planned near you.',
    cta: {label: 'Projects in Chitarpur', href: '/projects?block=Chitarpur'},
    author: 'Flashthomsom',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Chhinnamastika_Temple,_Rajrappa.jpg',
  },
  {
    src: '/gallery/patratu-valley.webp',
    width: 1600,
    height: 1200,
    alt: 'Winding road through green hills in Patratu valley, with the Patratu lake far away',
    place: 'Patratu valley (Patratu block)',
    message: 'Companies can choose a block and a sector, and fund a checked local need.',
    cta: {label: 'Projects in Patratu', href: '/projects?block=Patratu'},
    author: 'TribhuwanKumar',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Patratu_valley.jpg',
  },
  {
    src: '/gallery/damodar-rajrappa.webp',
    width: 1600,
    height: 1200,
    alt: 'Calm water of the Damodar river between rocky banks near Rajrappa, with small boats',
    place: 'Damodar river near Rajrappa',
    message: 'Water and sanitation is one of nine sectors. Look for projects that need support.',
    cta: {label: 'Water & sanitation projects', href: '/projects?sector=WATER_SANITATION'},
    author: 'Kuarun',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Damodar_River_(western_side)Rajrappa_Mandir.jpg',
  },
  {
    src: '/gallery/patratu-dam.webp',
    width: 1600,
    height: 1200,
    alt: 'The concrete spillway gates of Patratu dam under a cloudy sky',
    place: 'Patratu dam',
    message: 'Follow the money: see what is committed, released, spent and checked.',
    cta: {label: 'Open impact dashboard', href: '/impact'},
    author: 'Panigrahiasmitku',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Patratu_dam.jpg',
  },
  {
    src: '/gallery/damodar-bhairavi-confluence.webp',
    width: 983,
    height: 631,
    alt: 'Small waterfalls over flat rocks where the Bhairavi (Bhera) river meets the Damodar river',
    place: 'Where the Bhairavi (Bhera) meets the Damodar, near Rajrappa',
    message: 'See every project on the district map, block by block.',
    cta: {label: 'Open the map', href: '/map'},
    author: 'Prabhakar Banerjee',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Near_Rajrappa_falls_Ramgarh_Jharkhand_India.jpg',
  },
  {
    src: '/gallery/ramgarh-hills.webp',
    width: 1600,
    height: 1200,
    alt: 'Forest and low hills seen from the road between Ramgarh and Chutupalu',
    place: 'Hills between Ramgarh and Chutupalu',
    message: 'Companies and implementing partners can connect directly with the District CSR Cell.',
    cta: {label: 'Contact CSR Cell', href: '/contact'},
    author: 'Kuarun',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:A_View_of_Vally_between_Ramgarh_and_Chutupallu.jpg',
  },
];
