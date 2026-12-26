import { useState } from 'react';
import { Photo } from './Compare';
import type { ViewerImage } from './types';

export default function AshburnDesignDetails({ photos }: { photos: Record<string, ViewerImage> }) {
  const [choice,setChoice] = useState(0);
  const [tone,setTone] = useState(0);
  const design = [
    {label:'Cabinet doors',text:'The recessed panels give the white doors a narrow frame. Long gold-toned pulls meet at the center.',image:'cooktop',alt:'White cabinet doors beside the cooktop'},
    {label:'Cooktop',text:'The slim hood keeps the space over the cooktop open. A strip of counter on each side gives you a place to set a pan.',image:'cooktop',alt:'Cooktop and surrounding counter'},
    {label:'Prep island',text:'The short end of the island faces the cooktop. Turn from the cutting board to face the stove.',image:'island',alt:'Blue prep island and cooktop'},
  ];
  const tones = [
    {label:'Island blue',color:'#294667',image:'blue',alt:'Deep blue drawers with gold-toned pulls'},
    {label:'Warm white',color:'#e6dbcd',image:'cooktop',alt:'White cabinetry beside the range hood'},
    {label:'Wood tones',color:'#9d7759',image:'island',alt:'Wood tones in the floor around the island'},
  ];
  return <>
    <div className="ashburn-detail ashburn-design-note">
      <div><p className="eyebrow">Design details</p><h3>Around the cooktop.</h3>
        <div className="ashburn-choices">{design.map((item,i)=><div key={item.label}><button type="button" aria-expanded={choice===i} aria-controls={'ashburn-choice-'+i} onClick={()=>setChoice(i)}>{item.label}<span aria-hidden="true">{choice===i?'−':'+'}</span></button><p hidden={choice!==i} id={'ashburn-choice-'+i}>{item.text}</p></div>)}</div>
      </div>
      <Photo image={photos[design[choice].image]} alt={design[choice].alt} lazy sizes="(max-width:760px) 92vw, 680px"/>
    </div>
    <div className="ashburn-detail">
      <div><p className="eyebrow">Materials</p><h3>The kitchen palette.</h3><p>The blue island stands apart from the white cabinets. Gold-toned pulls tie the two colors together.</p>
        <div className="ashburn-swatches" role="group" aria-label="Kitchen finishes">{tones.map((item,i)=><button type="button" aria-pressed={tone===i} onClick={()=>setTone(i)} key={item.label}><span style={{background:item.color}} aria-hidden="true"/>{item.label}</button>)}</div>
      </div>
      <Photo image={photos[tones[tone].image]} alt={tones[tone].alt} lazy sizes="(max-width:760px) 92vw, 680px"/>
    </div>
  </>;
}
