// Descriptions are restricted to features visible in the completed-project photos.
// Image indices refer to the original project slide order (completed view for comparisons).
type Detail = { label: string; text: string; slide: number };
type Tone = { label: string; color: string; slide: number };
type ProjectDesign = { heading: string; details: Detail[]; palette: string; tones: Tone[] };
export const PROJECT_DESIGN_DETAILS: Record<string, ProjectDesign> = {
  'kitchen-remodeling-chantilly-va': {
    heading: 'A built-in display.', details: [
      {label:'Open shelving',text:'Open shelves frame a wide central display area, with lighting set into the shelving on either side.',slide:0},
      {label:'Lower cabinets',text:'Rows of drawers fill the base below the light counter.',slide:0},
      {label:'Framed center',text:'The broad central recess is framed by a symmetrical arrangement of tall side shelves.',slide:0}],
    palette:'Warm wood tones stand out against the pale central backing and light counter.', tones:[{label:'Warm wood',color:'#986441',slide:0},{label:'Light counter',color:'#e4dad0',slide:0},{label:'Pale backing',color:'#c6b8a8',slide:0}],
  },
  'kitchen-remodeling-fairfax-va': {
    heading:'The island and cooking wall.', details:[
      {label:'Island',text:'A white surface extends down the end of the island, with gray veining visible across the face.',slide:0},
      {label:'Cooking wall',text:'The cooktop and hood sit between glass-front and solid white cabinet doors; drawers line the base below.',slide:1},
      {label:'Sink and seating',text:'The sink sits along a long counter near the opening to the seating area.',slide:4}],
    palette:'White cabinetry and gray-veined surfaces are set beside warm wood-toned flooring and gold-toned hardware.', tones:[{label:'White cabinetry',color:'#edeae4',slide:1},{label:'Gray veining',color:'#9e9c98',slide:0},{label:'Gold-toned pulls',color:'#b69761',slide:3}],
  },
  'kitchen-remodeling-great-falls-va': {
    heading:'An island with contrast.', details:[
      {label:'Island',text:'The long island has a gray-veined white top that continues down the end, above wood-toned cabinet fronts.',slide:0},
      {label:'Display cabinets',text:'Tall glass-fronted doors stand beside the sink wall, revealing the shelving inside.',slide:0},
      {label:'Cooking area',text:'A white hood is centered behind the island, with pendant lights overhead.',slide:0}],
    palette:'White cabinet fronts and gray veining contrast with the warmer island fronts and floor.', tones:[{label:'White',color:'#e8e4de',slide:0},{label:'Gray veining',color:'#aaa39d',slide:0},{label:'Wood tones',color:'#a27b5e',slide:0}],
  },
  'kitchen-remodeling-oakton-va': {
    heading:'Cabinetry around the room.', details:[
      {label:'Cooking wall',text:'Glazed upper cabinet doors flank the hood above a patterned backsplash.',slide:0},
      {label:'Tall cabinets',text:'The refrigerator and stacked appliances sit beside tall white cabinet fronts.',slide:1},
      {label:'Window wall',text:'The counter and cabinetry continue along the large window, opening the view to the outside.',slide:2}],
    palette:'White cabinetry and stainless-toned appliances meet a patterned backsplash and warm wood-toned flooring.', tones:[{label:'White cabinetry',color:'#ebe7dd',slide:0},{label:'Patterned backsplash',color:'#b9b1a3',slide:2},{label:'Warm floor',color:'#bc8a55',slide:1}],
  },
  'kitchen-remodeling-sterling-va': {
    heading:'The island and perimeter.', details:[
      {label:'Cooking wall',text:'A white hood rises above the cooktop, with drawers and cabinet doors below the counter.',slide:5},
      {label:'Island seating',text:'The white island includes a sink and an extended counter with seating beneath pendant lights.',slide:1},
      {label:'Appliance wall',text:'Stacked dark ovens and a stainless-toned refrigerator sit beside tall white cabinets.',slide:4}],
    palette:'White cabinet fronts meet gold-toned pulls and a gray-brown floor, alongside dark appliance accents.', tones:[{label:'White',color:'#ece9e2',slide:2},{label:'Gold-toned hardware',color:'#b59968',slide:3},{label:'Gray-brown flooring',color:'#a29a8e',slide:0}],
  },
  'bathroom-remodeling-centreville-va': {
    heading:'Vanity and shower details.', details:[
      {label:'Vanity',text:'A light countertop sits above wood-toned cabinet doors and drawers, with a rectangular illuminated mirror above.',slide:0},
      {label:'Storage',text:'Drawers sit beside the central vanity doors; gold-toned pulls repeat across the cabinet fronts.',slide:1},
      {label:'Shower',text:'A glass shower enclosure with gold-toned trim reveals a light gray veined wall finish.',slide:2}],
    palette:'Wood tones, light gray walls and gold-toned fittings give the bathroom its contrast.',tones:[{label:'Wood tone',color:'#79513c',slide:0},{label:'Light gray',color:'#c5c2bc',slide:2},{label:'Gold tone',color:'#b49a67',slide:2}],
  },
  'bathroom-remodeling-clifton-va': {
    heading:'Vanities and window seating.',details:[
      {label:'Vanity',text:'Round mirrors and wall lights sit above long wood-toned vanity cabinets and light counters.',slide:0},
      {label:'Window seat',text:'A low built-in bench fits beneath the corner windows between the vanity areas.',slide:2},
      {label:'Shower',text:'Gold-toned fittings and trim frame a clear glass enclosure with light veined walls and a recessed niche.',slide:3}],
    palette:'Warm wood-toned cabinets contrast with pale surfaces, while gold-toned accents repeat at the vanity and shower.',tones:[{label:'Warm wood',color:'#805a40',slide:1},{label:'Pale surfaces',color:'#e6ded1',slide:0},{label:'Gold tone',color:'#bba477',slide:3}],
  },
  'bathroom-remodeling-fairfax-va': {
    heading:'A tub and compact vanity.',details:[
      {label:'Tub enclosure',text:'The tub sits behind clear sliding glass on a dark exposed rail, beside a vertically patterned wall finish.',slide:0},
      {label:'Vanity',text:'A light vanity with dark pulls sits below a rectangular illuminated mirror.',slide:1}],
    palette:'Light walls and vanity fronts contrast with black-toned shower and faucet fittings.',tones:[{label:'Light vanity',color:'#e4e3df',slide:1},{label:'Pale wall',color:'#c8c8c3',slide:0},{label:'Dark fittings',color:'#272729',slide:0}],
  },
  'bathroom-remodeling-reston-va': {
    heading:'Glass and dark cabinetry.',details:[
      {label:'Shower screen',text:'A black grid-framed glass screen separates the shower from the rest of the bathroom.',slide:0},
      {label:'Vanity',text:'A light countertop sits above dark paneled cabinet doors with gold-toned vertical pulls.',slide:2},
      {label:'Wall details',text:'A gold-toned mirror frame and wall fittings repeat the warm accents beside the shower.',slide:1}],
    palette:'Black cabinetry and grid lines stand out against light walls and gray-toned flooring; gold-toned details add warmth.',tones:[{label:'Black',color:'#292a2a',slide:2},{label:'Light gray',color:'#c9c7c3',slide:0},{label:'Gold tone',color:'#b49962',slide:1}],
  },
};
