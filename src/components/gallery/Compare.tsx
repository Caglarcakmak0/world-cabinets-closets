import { useState, type CSSProperties } from 'react';
import { VIEWER_SIZES, type ViewerImage } from './types';

export function Photo({
  image,
  alt,
  lazy = false,
  sizes = VIEWER_SIZES,
}: {
  image: ViewerImage;
  alt: string;
  lazy?: boolean;
  sizes?: string;
}) {
  return (
    <img
      src={image.src}
      srcSet={image.srcset}
      sizes={sizes}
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
}: {
  before: ViewerImage;
  after: ViewerImage;
  title: string;
  n: number;
  lazy?: boolean;
  sizes?: string;
  presets?: boolean;
}) {
  const [pos, setPos] = useState(50);
  const style = {
    '--ratio': `${after.w} / ${after.h}`,
    '--rn': String(after.w / after.h),
    '--pos': `${pos}%`,
  } as CSSProperties;
  const comparison = (
    <div className="cmp" style={style}>
      <Photo image={before} alt={`${title}, before view ${n}`} lazy={lazy} sizes={sizes} />
      <div className="cmp-after">
        <Photo image={after} alt={`${title}, after view ${n}`} lazy={lazy} sizes={sizes} />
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
        onChange={(e) => setPos(Number(e.target.value))}
      />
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
