import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { Compare, Photo } from './Compare';
import type { ViewerProject } from './types';

/** A single project viewer, shared by its hero and each photo-grid island. */
export function useProjectLightbox(project: ViewerProject, scope: string) {
  const [index, setIndex] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  function open(event: MouseEvent<HTMLAnchorElement>, next: number) {
    // Keep working links for no-JS, unsupported browsers and modified clicks.
    if (!window.HTMLDialogElement?.prototype.showModal || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener.current = event.currentTarget;
    setIndex(next);
  }
  return {
    open,
    lightbox: <ProjectLightbox id={`${project.id}-${scope}-viewer`} project={project} index={index} onChange={setIndex} opener={opener} />,
  };
}

export function ExpandIcon() {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-6 6M10 20H4v-6M4 20l6-6"/></svg>;
}

export function ExpandPhoto({ href, onClick, label = 'View larger' }: { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void; label?: string }) {
  return <a className="gallery-expand" href={href} onClick={onClick}><ExpandIcon/><span>{label}</span></a>;
}

function ProjectLightbox({ id, project, index, onChange, opener }: {
  id: string;
  project: ViewerProject;
  index: number | null;
  onChange: (index: number | null) => void;
  opener: RefObject<HTMLElement | null>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const isOpen = index !== null;
  const total = project.slides.length;
  const slide = index !== null ? project.slides[index] : null;
  function go(step: number) {
    if (index !== null && total > 1) onChange((index + step + total) % total);
  }
  function close() { dialog.current?.close(); }

  // Native modal provides focus trapping, inert background and Escape support.
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const onClose = () => {
      document.documentElement.classList.remove('lb-lock');
      onChange(null);
      opener.current?.focus({ preventScroll: true });
    };
    d.addEventListener('close', onClose);
    return () => {
      d.removeEventListener('close', onClose);
      if (d.open) d.close();
      document.documentElement.classList.remove('lb-lock');
    };
  }, [onChange, opener]);

  useEffect(() => {
    const d = dialog.current;
    if (isOpen && d && !d.open) {
      d.showModal();
      document.documentElement.classList.add('lb-lock');
      closeButton.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  useEffect(() => {
    if (index === null) return;
    // Scroll only the thumbnail rail, not the underlying page or dialog.
    const rail = thumbs.current;
    const active = rail?.children[index] as HTMLElement | undefined;
    if (rail && active) {
      if (active.offsetLeft < rail.scrollLeft) rail.scrollLeft = active.offsetLeft;
      else if (active.offsetLeft + active.offsetWidth > rail.scrollLeft + rail.clientWidth) rail.scrollLeft = active.offsetLeft + active.offsetWidth - rail.clientWidth;
    }
  }, [index]);

  return <dialog ref={dialog} className="lb project-lightbox" aria-labelledby={id} onClick={event => {
    if (event.target === dialog.current) close();
  }} onKeyDown={event => {
    if ((event.target as HTMLElement).classList.contains('cmp-range')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); go(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }}>
    <div className="lb-shell">
      <div className="lb-head">
        <p className="lb-title" id={id}>{project.title}</p>
        <p className="lb-count" role="status" aria-live="polite">{index !== null ? `${index + 1} / ${total}` : ''}</p>
        <button type="button" className="lb-close" aria-label="Close gallery" ref={closeButton} onClick={close}><span aria-hidden="true">×</span></button>
      </div>
      <div className="lb-stage">
        {total > 1 && <button type="button" className="lb-nav lb-prev" aria-label="Previous photo" onClick={() => go(-1)}><span aria-hidden="true">‹</span></button>}
        <div className="lb-slide" onPointerDown={event => {
          if (event.pointerType === 'mouse' || (event.target as Element).closest('.cmp,button,a')) return;
          touch.current = { x: event.clientX, y: event.clientY };
        }} onPointerUp={event => {
          const start = touch.current; touch.current = null;
          if (!start) return;
          const dx = event.clientX - start.x, dy = event.clientY - start.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        }} onPointerCancel={() => { touch.current = null; }}>
          {slide && index !== null && (slide.type === 'compare'
            ? <Compare key={index} before={slide.before} after={slide.after} title={project.title} n={index+1} presets full />
            : <div className="lb-photo"><Photo image={slide.img} alt={`${project.title}, photo ${index+1}`} full /></div>)}
        </div>
        {total > 1 && <button type="button" className="lb-nav lb-next" aria-label="Next photo" onClick={() => go(1)}><span aria-hidden="true">›</span></button>}
      </div>
      {total > 1 && <div className="lb-thumbs" role="list" ref={thumbs}>
        {isOpen && project.slides.map((s, i) => <div role="listitem" key={i}>
          <button type="button" className="lb-thumb" aria-label={`${s.type === 'compare' ? 'Before and after' : 'Photo'} ${i+1}`} aria-current={index === i ? 'true' : undefined} onClick={() => onChange(i)}>
            <img src={(s.type === 'compare' ? s.after : s.img).thumb} alt="" width="84" height="60" loading="lazy" />
            {s.type === 'compare' && <span className="lb-thumb-badge" aria-hidden="true">B/A</span>}
          </button>
        </div>)}
      </div>}
    </div>
  </dialog>;
}
