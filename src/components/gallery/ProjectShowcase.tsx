import { Compare, Photo, photoRatio } from './Compare';
import { ExpandIcon, ExpandPhoto, useProjectLightbox } from './ProjectLightbox';
import type { CSSProperties } from 'react';
import type { ViewerProject } from './types';

export default function ProjectShowcase({ project, detail = false }: { project: ViewerProject; detail?: boolean }) {
  const { open, lightbox } = useProjectLightbox(project, detail ? 'hero' : 'service');
  const isAshburn = project.id === 'kitchen-remodeling-ashburn-va';
  const initial = isAshburn && project.slides[1]?.type === 'compare' ? 1 : Math.max(0, project.slides.findIndex(s => s.type === 'compare'));
  const slide = project.slides[initial];
  if (!slide) return null;
  const href = detail ? '' : '/projects/' + project.id + '/';
  const viewHref = href + '#view-' + (initial + 1);
  const photoHref = detail && slide.type === 'image' ? slide.img.src : viewHref;
  const sizes = '(max-width: 860px) calc(100vw - 48px), (max-width: 1200px) 60vw, 760px';
  const thumbIndices = isAshburn ? [1,2,3,0] : project.slides.slice(0,4).map((_,i) => i);
  return (
    <div className="showcase-media">
      <div className="showcase-canvas">
        {slide.type === 'compare'
          ? <Compare before={slide.before} after={slide.after} title={project.title} n={initial + 1} lazy={!detail} sizes={sizes} presets expand={<ExpandPhoto href={viewHref} onClick={event => open(event, initial)} />} />
          : <a className="showcase-cover-link" href={photoHref} onClick={event => open(event, initial)} style={{'--ratio': photoRatio(slide.img), '--rn': photoRatio(slide.img)} as CSSProperties} aria-label={`${project.title}: view larger photo`}><Photo image={slide.img} alt={project.title + ', project photo'} lazy={!detail} sizes={sizes}/><span className="gallery-expand" aria-hidden="true"><ExpandIcon/><span>View larger</span></span></a>}
      </div>
      {thumbIndices.length > 1 && <div className="showcase-angles" aria-label="Project viewpoints" style={{'--angle-count': thumbIndices.length} as CSSProperties}>
        {thumbIndices.map((i) => {
          const s = project.slides[i];
          const img = s.type === 'compare' ? s.after : s.img;
          const label = isAshburn ? ['Fridge', 'The room', 'Island', 'Cooktop'][i] : 'View ' + (i + 1);
          return <a href={href + '#view-' + (i + 1)} key={i} aria-label={project.title + ': ' + label}><img src={img.thumb} alt="" width="72" height="48" loading="lazy" decoding="async"/><span>{label}</span></a>;
        })}
      </div>}
      {lightbox}
    </div>
  );
}
