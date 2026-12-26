import { Compare, Photo } from './Compare';
import type { ViewerProject } from './types';

/**
 * All photos of one project on its own page. SSR renders every image; the
 * island only makes the comparison sliders draggable.
 */
export default function ProjectPhotos({ project }: { project: ViewerProject }) {
  let n = 0;
  const sizes = '(max-width: 860px) 100vw, 560px';
  return (
    <div className="pp-grid">
      {project.slides.map((s, i) => {
        const lazy = i > 1;
        if (s.type === 'compare') {
          n += 1;
          return (
            <div className="pp-item pp-cmp" id={`view-${i + 1}`} key={i}>
              <Compare before={s.before} after={s.after} title={project.title} n={n} lazy={lazy} sizes={sizes} />
            </div>
          );
        }
        return (
          <div className="pp-item" id={`view-${i + 1}`} key={i}>
            <Photo image={s.img} alt={`${project.title}, photo ${i + 1}`} lazy={lazy} sizes={sizes} />
          </div>
        );
      })}
    </div>
  );
}
