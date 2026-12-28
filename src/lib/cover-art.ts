/**
 * Bump when files in `public/illustrations` are redrawn. Browsers keep them for 30 days, so the address has to change
 * for returning visitors to see the new artwork.
 */
const ARTWORK_VERSION = '4';

const COVERS = '/illustrations/covers';

/**
 * Small icons that records use as their cover picture, and the full scene that suits a photo frame.
 * An icon is drawn for 64 pixels, so stretched over a card or the home banner it shows only a blown-up corner.
 */
const SCENE_FOR_ICON: Readonly<Record<string, string>> = {
  'badges/education': 'education',
  'city/school': 'education',
  'badges/health': 'health',
  'city/hospital': 'health',
  'badges/water': 'water',
  'nature/water-pump': 'water',
  'badges/nature': 'nature',
  'nature/trees': 'nature',
  'badges/livelihood': 'livelihood',
  'badges/value': 'livelihood',
  'nature/wheat': 'livelihood',
  'nature/farmer': 'livelihood',
  'nature/tractor': 'livelihood',
  'badges/people': 'people',
  'badges/partnership': 'people',
  'badges/verified': 'people',
  'city/handshake': 'people',
  'nature/family': 'people',
  'nature/houses': 'village',
};

const ICON_PATH = /^\/illustrations\/([a-z]+\/[a-z-]+)\.svg(?:\?.*)?$/;

/** Picture address to use in a photo frame: icons become their scene, everything else is returned unchanged. */
export function coverArt(src: string): string {
  const icon = ICON_PATH.exec(src)?.[1];
  const scene = icon ? SCENE_FOR_ICON[icon] : undefined;
  return scene ? `${COVERS}/${scene}.svg` : src;
}

/** Address of a drawing with its version. Any other image address is returned unchanged. */
export const artworkSrc = (src: string): string => (src.startsWith('/illustrations/') && !src.includes('?') ? `${src}?v=${ARTWORK_VERSION}` : src);

/** Address of a record's cover picture, with an icon swapped for its scene. */
export const coverSrc = (src: string): string => artworkSrc(coverArt(src));
