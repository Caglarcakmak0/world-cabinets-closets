import { useCallback, useEffect, useRef, useState } from 'react';
import { Compare, Photo } from './Compare';
import type { ViewerProject } from './types';

interface Props {
  projects: Record<string, ViewerProject>;
}

interface View {
  id: string;
  index: number;
}

/**
 * Lightbox + card-cover hover compare for one `#project-gallery` section.
 * The cards themselves are static Astro HTML; this island only renders the
 * <dialog class="lb"> and wires up behaviour on the existing cards
 * (port of public/assets/js/gallery.js).
 */
export default function GalleryViewer({ projects }: Props) {
  const dlgRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [view, setView] = useState<View | null>(null);

  const project = view ? projects[view.id] : null;
  const total = project?.slides.length ?? 0;

  const go = useCallback(
    (step: number) => {
      setView((v) => {
        if (!v) return v;
        const t = projects[v.id].slides.length;
        if (t < 2) return v;
        return { id: v.id, index: (v.index + step + t) % t };
      });
    },
    [projects],
  );

  const close = useCallback(() => {
    const d = dlgRef.current;
    if (d?.open) d.close();
  }, []);

  // Cards: click opens the lightbox (links stay as no-JS / new-tab fallback),
  // pointer move drives the cover's before/after split.
  useEffect(() => {
    const section = dlgRef.current?.closest('#project-gallery');
    if (!section) return;
    const cleanups: (() => void)[] = [];

    const onClick = (e: Event) => {
      const me = e as MouseEvent;
      const link = (me.target as Element).closest<HTMLAnchorElement>('a.pcard-open');
      if (!link || !section.contains(link)) return;
      if (me.button !== 0 || me.metaKey || me.ctrlKey || me.shiftKey || me.altKey) return;
      const id = link.dataset.project;
      if (!id || !projects[id]) return;
      me.preventDefault();
      openerRef.current = link;
      setView({ id, index: 0 });
      const d = dlgRef.current!;
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
      document.documentElement.classList.add('lb-lock');
      closeRef.current?.focus();
    };
    section.addEventListener('click', onClick);
    cleanups.push(() => section.removeEventListener('click', onClick));

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    section.querySelectorAll<HTMLElement>('.pcard').forEach((card) => {
      const media = card.querySelector<HTMLElement>('.pcard-cmp');
      if (!media) return;
      let easeTimer: ReturnType<typeof setTimeout> | undefined;
      const ease = () => {
        media.classList.add('is-easing');
        clearTimeout(easeTimer);
        easeTimer = setTimeout(() => media.classList.remove('is-easing'), 300);
      };
      const reset = () => {
        if (!media.classList.contains('is-comparing')) return;
        ease();
        media.classList.remove('is-comparing');
        media.style.setProperty('--pos', '0%');
      };
      const move = (e: PointerEvent) => {
        if (!finePointer.matches || e.pointerType !== 'mouse') return;
        const r = media.getBoundingClientRect();
        if (e.clientY > r.bottom || e.clientY < r.top) {
          reset();
          return;
        }
        if (!media.classList.contains('is-comparing')) {
          ease();
          media.classList.add('is-comparing');
        }
        const p = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
        media.style.setProperty('--pos', p.toFixed(1) + '%');
      };
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', reset);
      cleanups.push(() => {
        clearTimeout(easeTimer);
        card.removeEventListener('pointermove', move);
        card.removeEventListener('pointerleave', reset);
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, [projects]);

  // Keep the active thumbnail visible; preload the neighbouring slides.
  useEffect(() => {
    if (!view || !project) return;
    const on = thumbsRef.current?.children[view.index] as HTMLElement | undefined;
    on?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    [view.index - 1, view.index + 1].forEach((j) => {
      const s = project.slides[(j + total) % total];
      const imgs = s.type === 'compare' ? [s.before, s.after] : [s.img];
      imgs.forEach((im) => {
        const x = new Image();
        x.src = im.src;
      });
    });
  }, [view, project, total]);

  // Native listener: React's synthetic onClose did not fire for an Esc close,
  // which left the page scroll-locked (lb-lock) after the lightbox shut.
  useEffect(() => {
    const d = dlgRef.current;
    if (!d) return;
    const onClose = () => {
      document.documentElement.classList.remove('lb-lock');
      setView(null);
      openerRef.current?.focus();
    };
    d.addEventListener('close', onClose);
    return () => d.removeEventListener('close', onClose);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).classList?.contains('cmp-range')) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    }
  };

  // Swipe between photos; the comparison slider keeps its own drag.
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('.cmp') || e.pointerType === 'mouse') return;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    if (!s) return;
    swipe.current = null;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  };

  const slide = project && view ? project.slides[view.index] : null;
  let cmpN = 0;
  if (project && view) for (let k = 0; k <= view.index; k++) if (project.slides[k].type === 'compare') cmpN++;

  return (
    <dialog
      ref={dlgRef}
      className="lb"
      aria-labelledby="lb-title"
      onClick={(e) => {
        if (e.target === dlgRef.current) close();
      }}
      onKeyDown={onKeyDown}
    >
      <div className="lb-shell">
        <div className="lb-head">
          <p className="lb-title" id="lb-title">
            {project?.title}
          </p>
          <p className="lb-count" aria-live="polite">
            {view ? `${view.index + 1} / ${total}` : ''}
          </p>
          <button type="button" className="lb-close" aria-label="Close gallery" ref={closeRef} onClick={close}>
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
        <div className="lb-stage">
          <button type="button" className="lb-nav lb-prev" aria-label="Previous photo" hidden={total < 2} onClick={() => go(-1)}>
            <span aria-hidden="true">&#8249;</span>
          </button>
          <div className="lb-slide" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (swipe.current = null)}>
            {project && slide && view &&
              (slide.type === 'compare' ? (
                <Compare key={`${project.id}-${view.index}`} before={slide.before} after={slide.after} title={project.title} n={cmpN} />
              ) : (
                <div className="lb-photo">
                  <Photo image={slide.img} alt={`${project.title}, photo ${view.index + 1}`} />
                </div>
              ))}
          </div>
          <button type="button" className="lb-nav lb-next" aria-label="Next photo" hidden={total < 2} onClick={() => go(1)}>
            <span aria-hidden="true">&#8250;</span>
          </button>
        </div>
        <div className="lb-thumbs" role="list" hidden={total < 2} ref={thumbsRef}>
          {project?.slides.map((s, i) => {
            const im = s.type === 'compare' ? s.after : s.img;
            return (
              <div role="listitem" key={`${project.id}-${i}`}>
                <button
                  type="button"
                  className="lb-thumb"
                  aria-label={`${s.type === 'compare' ? 'Before and after ' : 'Photo '}${i + 1}`}
                  aria-current={view?.index === i ? 'true' : 'false'}
                  onClick={() => setView({ id: project.id, index: i })}
                >
                  <img src={im.thumb} alt="" loading="lazy" />
                  {s.type === 'compare' && (
                    <span className="lb-thumb-badge" aria-hidden="true">
                      B/A
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
