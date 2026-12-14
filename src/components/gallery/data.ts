import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import type { ViewerImage, ViewerProject, ViewerSlide } from './types';

export async function toViewerImage(img: ImageMetadata): Promise<ViewerImage> {
  const main = await getImage({ src: img, format: 'webp', widths: [768, 1200] });
  const thumb = await getImage({ src: img, format: 'webp', width: 168 });
  return {
    src: main.src,
    srcset: main.srcSet.attribute,
    w: img.width,
    h: img.height,
    thumb: thumb.src,
  };
}

interface ProjectData {
  title: string;
  slides: (
    | { type: 'compare'; before: ImageMetadata; after: ImageMetadata }
    | { type: 'image'; img: ImageMetadata }
  )[];
}

export async function toViewerProject(id: string, data: ProjectData): Promise<ViewerProject> {
  const slides: ViewerSlide[] = await Promise.all(
    data.slides.map(async (s): Promise<ViewerSlide> =>
      s.type === 'compare'
        ? { type: 'compare', before: await toViewerImage(s.before), after: await toViewerImage(s.after) }
        : { type: 'image', img: await toViewerImage(s.img) },
    ),
  );
  return { id, title: data.title, slides };
}

/** "4 before & after · 16 photos" / "2 photos" / "1 photo" (legacy wording). */
export function projectMeta(slides: ProjectData['slides']): string {
  const cmp = slides.filter((s) => s.type === 'compare').length;
  const photos = slides.reduce((n, s) => n + (s.type === 'compare' ? 2 : 1), 0);
  const p = `${photos} photo${photos === 1 ? '' : 's'}`;
  return cmp ? `${cmp} before & after · ${p}` : p;
}
