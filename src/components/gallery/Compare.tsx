import { useState, type CSSProperties, type ReactNode } from 'react';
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

/** Draggable before/after comparison (`.cmp`, ported 1:1 from gallery.js compare()). */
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
  const [pos, setPos] = useState(50);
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
    <div className="cmp" style={style} data-fit={fit} data-state={pos === 100 ? "before" : pos === 0 ? "after" : "compare"}>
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
        onChange={(e) => setPos(Number(e.target.value))}
      />
      {expand}
    </div>
  );
  if (!presets) return comparison;
  return <div className="showcase-comparison">
      {comparison}
      <div className="showcase-states" role="group" aria-label="Before and after">
        {[{label:'Before',pos:100},{label:'Compare',pos:50},{label:'After',pos:0}].map(item =>
          <button type="button" key={item.label} aria-pressed={item.pos === 50 ? pos > 0 && pos < 100 : pos === item.pos} onClick={() => setPos(item.pos)}>{item.label}</button>
        )}
      </div>
    </div>;
}
