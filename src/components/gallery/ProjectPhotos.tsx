import { Compare, Photo } from './Compare';
import { ExpandIcon, ExpandPhoto, useProjectLightbox } from './ProjectLightbox';
import type { ViewerProject } from './types';

/** Full-sized original views are available from every static project photo. */
export default function ProjectPhotos({ project }: { project: ViewerProject }) {
  const { open, lightbox } = useProjectLightbox(project, 'photos');
  let n = 0;
  const sizes = '(max-width: 860px) 100vw, 680px';
  return <>
    <div className="pp-grid">
      {project.slides.map((s, i) => {
        const lazy = i > 1;
        if (s.type === 'compare') {
          n += 1;
          return (
            <div className="pp-item pp-cmp" id={`view-${i + 1}`} key={i}>
              <Compare before={s.before} after={s.after} title={project.title} n={n} lazy={lazy} sizes={sizes} presets expand={<ExpandPhoto href={s.after.src} onClick={event => open(event, i)} />} />
            </div>
          );
        }
        return (
          <div className="pp-item" id={`view-${i + 1}`} key={i}>
            <a className="pp-photo-link" href={s.img.src} onClick={event => open(event, i)} aria-label={`${project.title}: view larger photo ${i+1}`}>
              <Photo image={s.img} alt={`${project.title}, photo ${i + 1}`} lazy={lazy} sizes={sizes} />
              <span className="gallery-expand" aria-hidden="true"><ExpandIcon/><span>View larger</span></span>
            </a>
          </div>
        );
      })}
    </div>
    {lightbox}
  </>;
}
