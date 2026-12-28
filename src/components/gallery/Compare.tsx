import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { VIEWER_SIZES, type ViewerImage } from './types';

export function photoRatio(image: ViewerImage) { return image.w / image.h; }

// The geometric mean gives unlike orientations a shared, uncropped frame.
export function comparisonRatio(before: ViewerImage, after: ViewerImage) { return Math.sqrt(photoRatio(before) * photoRatio(after)); }

export function Photo({
  image,
  alt,
  lazy = false,
  sizes = VIEWER_SIZES,
  full = false,
}: {
  image: ViewerImage;
  alt: string;
  lazy?: boolean;
  sizes?: string;
  full?: boolean;
}) {
  return (
    <img
      src={image.src}
      srcSet={full ? undefined : image.srcset}
      sizes={full ? undefined : sizes}
      alt={alt}
      width={image.w}
      height={image.h}
      decoding="async"
      loading={lazy ? 'lazy' : undefined}
      draggable={false}
    />
  );
}

const neutral = 50;
const ease = (p: number) => (1 - Math.cos(Math.PI * p)) / 2;

/** Draggable comparison with a one-time discovery cue and fine-mouse preview. */
export function Compare({
  before,
  after,
  title,
  n,
  lazy = false,
  sizes,
  presets = false,
  full = false,
  expand,
}: {
  before: ViewerImage;
  after: ViewerImage;
  title: string;
  n: number;
  lazy?: boolean;
  sizes?: string;
  presets?: boolean;
  full?: boolean;
  expand?: ReactNode;
}) {
  const [pos, setPos] = useState(neutral);
  const frame = useRef<HTMLDivElement>(null);
  const position = useRef(neutral);
  const animation = useRef<number | null>(null);
  const interacted = useRef(false);
  const discovered = useRef(false);
  const hovering = useRef(false);
  const setPosition = useCallback((value: number) => {
    const next = Math.max(0, Math.min(100, Math.round(value)));
    position.current = next;
    setPos(next);
  }, []);
  const cancel = useCallback(() => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
  }, []);
  const stopForInput = useCallback(() => {
    interacted.current = true;
    cancel();
  }, [cancel]);
  const animate = useCallback((duration: number, sample: (p: number) => number) => {
    cancel();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPosition(sample(1));
      return;
    }
    let started: number | null = null;
    const tick = (time: number) => {
      if (started === null) started = time;
      const p = Math.min(1, (time - started) / duration);
      setPosition(sample(p));
      animation.current = p < 1 ? requestAnimationFrame(tick) : null;
    };
    animation.current = requestAnimationFrame(tick);
  }, [cancel, setPosition]);

  // Demonstrate the handle once, when an inline comparison actually enters
  // view. Opening a lightbox is already an intentional interaction, so do not
  // replay the demonstration there or when returning to the same photo.
  useEffect(() => {
    const node = frame.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!node) return;
    let observer: IntersectionObserver | undefined;
    function discover() {
      if (discovered.current || interacted.current || full || motion.matches) return;
      discovered.current = true;
      animate(1280, p => {
        if (p < .30) return neutral - 20 * ease(p / .30);
        if (p < .72) return 30 + 40 * ease((p - .30) / .42);
        return 70 - 20 * ease((p - .72) / .28);
      });
    }
    if (!full && !motion.matches) {
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .30)) {
            observer?.disconnect();
            discover();
          }
        }, { threshold: .30 });
        observer.observe(node);
      } else discover();
    }
    const onPreference = () => {
      if (motion.matches) {
        observer?.disconnect();
        if (animation.current !== null) {
          cancel();
          setPosition(neutral);
        }
      }
    };
    motion.addEventListener('change', onPreference);
    return () => { observer?.disconnect(); motion.removeEventListener('change', onPreference); cancel(); };
  }, [animate, cancel, full, setPosition]);

  function pointerPreview(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    // Native range drag and touch remain native. Do not steal focus or activate
    // the photo's independent expand link while merely moving the pointer.
    if (event.buttons !== 0 || (event.target as Element).closest('.gallery-expand')) return;
    stopForInput();
    hovering.current = true;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (bounds.width > 0) setPosition((event.clientX - bounds.left) / bounds.width * 100);
  }
  function leavePreview(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || !hovering.current) return;
    hovering.current = false;
    const from = position.current;
    animate(220, p => from + (neutral - from) * ease(p));
  }
  function selectPreset(value: number) {
    stopForInput();
    hovering.current = false;
    setPosition(value);
  }
  const ratio = comparisonRatio(before, after);
  const maxAxisCrop = 1 - Math.sqrt(Math.min(photoRatio(before), photoRatio(after)) / Math.max(photoRatio(before), photoRatio(after)));
  // Fill the inline comparison only if both originals lose at most 15%
  // on one axis. Large orientation changes and the full viewer stay uncropped.
  const fit = !full && maxAxisCrop <= .15 ? 'cover' : 'contain';
  const style = {
    '--ratio': String(ratio),
    '--rn': String(ratio),
    '--pos': `${pos}%`,
  } as CSSProperties;
  const comparison = (
    <div ref={frame} className="cmp" style={style} onPointerMove={pointerPreview} onPointerLeave={leavePreview} data-fit={fit} data-state={pos === 100 ? "before" : pos === 0 ? "after" : "compare"}>
      <Photo image={before} alt={`${title}, before view ${n}`} lazy={lazy} sizes={sizes} full={full} />
      <div className="cmp-after">
        <Photo image={after} alt={`${title}, after view ${n}`} lazy={lazy} sizes={sizes} full={full} />
      </div>
      <div className="cmp-handle" aria-hidden="true">
        <span className="cmp-knob">&#8249;&#8203;&#8250;</span>
      </div>
      <span className="cmp-tag cmp-tag-before">Before</span>
      <span className="cmp-tag cmp-tag-after">After</span>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        className="cmp-range"
        aria-label="Slide to compare before and after"
        aria-valuetext={pos === 100 ? "Before photo" : pos === 0 ? "After photo" : `${pos}% before, ${100-pos}% after`}
        onPointerDown={event => {
          stopForInput();
          hovering.current = event.pointerType === 'mouse' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        }}
        onFocus={event => { stopForInput(); if (event.currentTarget.matches(':focus-visible')) hovering.current = false; }}
        onKeyDown={() => { stopForInput(); hovering.current = false; }}
        onChange={(e) => { stopForInput(); setPosition(Number(e.target.value)); }}
      />
      {expand}
    </div>
  );
  if (!presets) return comparison;
  return <div className="showcase-comparison">
      {comparison}
      <div className="showcase-states" role="group" aria-label="Before and after">
        {[{label:'Before',pos:100},{label:'Compare',pos:50},{label:'After',pos:0}].map(item =>
          <button type="button" key={item.label} aria-pressed={item.pos === 50 ? pos > 0 && pos < 100 : pos === item.pos} onClick={() => selectPreset(item.pos)}>{item.label}</button>
        )}
      </div>
    </div>;
}
