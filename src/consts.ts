export const SITE_URL = 'https://worldcabinetsandclosets.com';
export const BUSINESS_NAME = 'World Cabinets & Closets';
export const PHONE_DISPLAY = '(571) 729-1780';
export const PHONE_TEL = '+15717291780';
export const EMAIL = 'info@worldcabinetsandclosets.com';
export const ADDRESS = {
  street: '11202 Main St, B1',
  city: 'Fairfax',
  region: 'VA',
  postalCode: '22030',
  country: 'US',
};
export const ADDRESS_LOCALITY = `${ADDRESS.city}, ${ADDRESS.region} ${ADDRESS.postalCode}`;
export const SHOWROOM_ADDRESS = `${ADDRESS.street}, ${ADDRESS_LOCALITY}`;
const mapQuery = `${BUSINESS_NAME}, ${SHOWROOM_ADDRESS}`;
// Google Maps > Share > Embed a map. Regenerate if the showroom moves.
export const MAP_EMBED_URL = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3107.108252021842!2d-77.3312977!3d38.852879!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x435d66a4a9f565b%3A0xf179ae310821c89c!2sWorld%20Cabinets%20and%20Closets!5e0!3m2!1sen!2sus!4v1797520246134!5m2!1sen!2sus';
export const DIRECTIONS_URL = `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', destination: mapQuery })}`;

// Public profiles verified for this business. The Maps CID matches MAP_EMBED_URL.
export const REVIEW_PROFILES = {
  google: 'https://www.google.com/maps?cid=17400130160935684252',
  houzz: 'https://www.houzz.com/professionals/custom-closet-designer/world-cabinets-and-closets-pfvwus-pf~1262892962',
  thumbtack: 'https://www.thumbtack.com/va/fairfax/closet-builders/world-cabinets-closets/service/465454314311270403',
} as const;

/**
 * The 11 service pages. `slug` is the new URL (/<slug>/), `legacy` the old
 * GitHub Pages file name (301-redirected), `gallery` the folder under
 * src/assets/projects/ that holds that service's project photos.
 */
export const SERVICES = [
  { slug: 'kitchen-remodeling', name: 'Kitchen Remodeling', legacy: 'Kitchen-Remodeling.html', gallery: 'kitchen' },
  { slug: 'bathroom-remodeling', name: 'Bathroom Remodeling', legacy: 'Bathroom-Remodeling.html', gallery: 'bathroom' },
  { slug: 'walk-in-closets', name: 'Walk-In Closets', legacy: 'Walk-In-Closets.html', gallery: 'walk-in' },
  { slug: 'reach-in-closets', name: 'Reach-In Closets', legacy: 'Reach-In-Closets.html', gallery: 'reach-in' },
  { slug: 'custom-pantries', name: 'Custom Pantries', legacy: 'Custom-Pantries.html', gallery: 'pantry' },
  { slug: 'laundry-rooms', name: 'Laundry Rooms', legacy: 'Laundry-Rooms.html', gallery: 'laundry' },
  { slug: 'mudrooms', name: 'Mudrooms', legacy: 'Mudrooms.html', gallery: 'mudroom' },
  { slug: 'home-libraries', name: 'Home Libraries', legacy: 'Home-Libraries.html', gallery: 'library' },
  { slug: 'tv-center', name: 'TV Center', legacy: 'TV-Center.html', gallery: 'tv-center' },
  { slug: 'kids-closets', name: "Kids' Closets", legacy: 'Kids-Closets.html', gallery: 'kids' },
  { slug: 'basement-remodeling', name: 'Basement Remodeling', legacy: 'Basement-Remodeling.html', gallery: 'basement' },
] as const;

export type ServiceSlug = (typeof SERVICES)[number]['slug'];
export const SERVICE_SLUGS = SERVICES.map((s) => s.slug) as [ServiceSlug, ...ServiceSlug[]];

/** Top-level pages: new path and legacy file. */
export const PAGES = [
  { path: '/', legacy: 'index.html' },
  { path: '/about/', legacy: 'about.html' },
  { path: '/contact/', legacy: 'contact.html' },
  { path: '/portfolio/', legacy: 'portfolio.html' },
  { path: '/process/', legacy: 'process.html' },
] as const;

export type NavKey = 'home' | 'services' | 'portfolio' | 'process' | 'about' | 'contact' | 'projects';
