/** Serialisable image prepared on the Astro side (astro:assets output). */
export interface ViewerImage {
  /** Largest webp, used as the img src. */
  src: string;
  /** webp srcset (768w, 1200w). */
  srcset: string;
  w: number;
  h: number;
  /** Small webp used for lightbox thumbnails. */
  thumb: string;
}

export type ViewerSlide =
  | { type: 'compare'; before: ViewerImage; after: ViewerImage }
  | { type: 'image'; img: ViewerImage };

export interface ViewerProject {
  /** Content entry id, also the /projects/<id>/ slug. */
  id: string;
  title: string;
  slides: ViewerSlide[];
}

export const VIEWER_SIZES = '(max-width: 860px) 100vw, 1100px';
