import { useState } from 'react';
import { Photo } from './Compare';
import type { ViewerProject } from './types';
import { PROJECT_DESIGN_DETAILS } from './designDetailsData';

export default function ProjectDesignDetails({ project, bathroom }: { project: ViewerProject; bathroom: boolean }) {
  const [detail, setDetail] = useState(0);
  const [tone, setTone] = useState(0);
  const data = PROJECT_DESIGN_DETAILS[project.id];
  if (!data) return null;
  const image = (index: number) => {
    const slide = project.slides[index];
    return slide.type === 'compare' ? slide.after : slide.img;
  };
  const selected = data.details[detail];
  const selectedTone = data.tones[tone];
  const room = bathroom ? 'bathroom' : 'kitchen';
  return <div className="project-design-stories">
    <div className="ashburn-detail ashburn-design-note project-design-detail" data-design-section="details">
      <div><p className="eyebrow">Design details</p><h3>{data.heading}</h3>
        <div className="ashburn-choices">{data.details.map((item,i)=><div key={item.label}><button type="button" aria-expanded={detail===i} aria-controls={`${project.id}-detail-${i}`} onClick={()=>setDetail(i)}>{item.label}<span aria-hidden="true">{detail===i?'−':'+'}</span></button><p hidden={detail!==i} id={`${project.id}-detail-${i}`}>{item.text}</p></div>)}</div>
      </div>
      <Photo image={image(selected.slide)} alt={`${selected.label} in the completed ${room} project`} lazy sizes="(max-width:760px) 92vw, 680px"/>
    </div>
    <div className="ashburn-detail project-design-detail" data-design-section="palette">
      <div><p className="eyebrow">Colors &amp; finishes</p><h3>The {room} palette.</h3><p>{data.palette}</p>
        <div className="ashburn-swatches" role="group" aria-label={`${room} color details`}>{data.tones.map((item,i)=><button type="button" aria-pressed={tone===i} onClick={()=>setTone(i)} key={item.label}><span style={{background:item.color}} aria-hidden="true"/>{item.label}</button>)}</div>
        <p className="palette-note">Colors shown are illustrative, based on the project photography.</p>
      </div>
      {project.slides.length > 1 ? <Photo image={image(selectedTone.slide)} alt={`${selectedTone.label} in the completed ${room} project`} lazy sizes="(max-width:760px) 92vw, 680px"/> : <div className="project-palette-sample" aria-label={`${selectedTone.label} color illustration`} style={{background:selectedTone.color}}><span>{selectedTone.label}</span></div>}
    </div>
  </div>;
}
