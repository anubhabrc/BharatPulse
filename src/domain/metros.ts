import {cityLabel} from './city-names';

// Metro areas the map and office layer support (owner decisions #88: Delhi NCR and Mumbai MMR join Bengaluru).
// `members` are the city labels that count as the metro; `edge` labels are kept in the metro but flagged as edge-of-city.
// `view` is a UI viewing extent, not an administrative boundary or office evidence. `pinBox` bounds accepted office points.
// `areas` are camera presets for the area dropdown and the city search (19 Dec 2026, #108): member cities first, then
// business districts or neighbourhoods. `cities` lists the city labels an area answers to in search (Gurgaon -> Gurugram).
export interface MetroArea {name:string;center:[number,number];zoom:number;kind:'city'|'district';edge?:boolean;cities?:string[]}
export interface Metro {
  id:string;name:string;short:string;members:string[];edge:string[];covers:string;
  view:{center:[number,number];zoom:number;minZoom:number;bounds:[number,number,number,number];landing?:[number,number,number,number];narrowCenter?:number};
  pinBox:{lat:[number,number];lng:[number,number]};
  areas:readonly MetroArea[];
}
export const METROS=[
  {id:'bengaluru',name:'Bengaluru',short:'BLR',members:['Bengaluru'],edge:[],covers:'Bengaluru city and its edge',
    // Includes the sourced Bengaluru Rural facility at Varadanahalli.
    view:{center:[77.637,12.971],zoom:12.15,minZoom:10.2,bounds:[77.34,12.695,77.94,13.30],landing:[77.495,12.892,77.779,13.050]},pinBox:{lat:[12.7,13.3],lng:[77.3,77.9]},
    areas:[
      {name:'Indiranagar',center:[77.640,12.975],zoom:14.15,kind:'district'},
      {name:'Koramangala',center:[77.622,12.932],zoom:14.05,kind:'district'},
      {name:'HSR Layout',center:[77.640,12.913],zoom:14,kind:'district'},
      {name:'Bellandur / ORR',center:[77.683,12.931],zoom:13.35,kind:'district'},
      {name:'Whitefield',center:[77.728,12.978],zoom:13.4,kind:'district'},
    ]},
  // Landing frames and area centres for the two metros come from the medians of their accepted office points (19 Dec 2026).
  // On phones the landing frame narrows around `narrowCenter` (Gurugram-South Delhi; the Andheri-Powai-Lower Parel spine).
  // minZoom keeps the same zoom-out lock as Bengaluru: about 1.2 levels below the landing frame, never a whole-India view.
  {id:'delhi-ncr',name:'Delhi NCR',short:'NCR',members:['Delhi NCR','Delhi-NCR','Delhi','New Delhi','Gurugram','Noida','Greater Noida','Ghaziabad','Faridabad'],edge:['Manesar','Sonipat'],
    covers:'Delhi, Gurugram, Noida, Greater Noida, Ghaziabad, Faridabad · edge: Manesar, Sonipat',
    view:{center:[77.2,28.53],zoom:10.4,minZoom:9.1,bounds:[76.55,28.1,77.8,29.2],landing:[76.98,28.38,77.45,28.68],narrowCenter:77.135},pinBox:{lat:[28.15,29.15],lng:[76.7,77.7]},
    areas:[
      {name:'Delhi',center:[77.205,28.605],zoom:11.9,kind:'city',cities:['Delhi','New Delhi']},
      {name:'Gurugram',center:[77.07,28.458],zoom:12.6,kind:'city',cities:['Gurugram']},
      {name:'Noida',center:[77.37,28.585],zoom:12.8,kind:'city',cities:['Noida']},
      {name:'Greater Noida',center:[77.46,28.54],zoom:12.2,kind:'city',cities:['Greater Noida']},
      {name:'Ghaziabad',center:[77.44,28.665],zoom:12.6,kind:'city',cities:['Ghaziabad']},
      {name:'Faridabad',center:[77.312,28.39],zoom:12.6,kind:'city',cities:['Faridabad']},
      {name:'Manesar',center:[76.93,28.365],zoom:12.8,kind:'city',edge:true,cities:['Manesar']},
      {name:'Sonipat',center:[77.02,28.99],zoom:12.4,kind:'city',edge:true,cities:['Sonipat']},
      {name:'Cyber City / Golf Course Rd',center:[77.09,28.476],zoom:13.6,kind:'district'},
      {name:'Okhla / Nehru Place',center:[77.256,28.54],zoom:13.6,kind:'district'},
      {name:'Connaught Place',center:[77.218,28.631],zoom:14,kind:'district'},
    ]},
  {id:'mumbai',name:'Mumbai',short:'MMR',members:['Mumbai','Thane','Navi Mumbai'],edge:['Kalyan','Panvel'],
    covers:'Mumbai, Thane, Navi Mumbai · edge: Kalyan, Panvel',
    view:{center:[72.9,19.08],zoom:11,minZoom:9.8,bounds:[72.6,18.75,73.4,19.6],landing:[72.80,18.95,73.05,19.21],narrowCenter:72.87},pinBox:{lat:[18.8,19.5],lng:[72.7,73.3]},
    areas:[
      {name:'Thane',center:[72.965,19.2],zoom:13,kind:'city',cities:['Thane']},
      {name:'Navi Mumbai',center:[73.025,19.065],zoom:12.6,kind:'city',cities:['Navi Mumbai']},
      {name:'Kalyan',center:[73.13,19.24],zoom:13,kind:'city',edge:true,cities:['Kalyan']},
      {name:'Panvel',center:[73.11,18.99],zoom:13,kind:'city',edge:true,cities:['Panvel']},
      {name:'BKC',center:[72.866,19.065],zoom:14.3,kind:'district'},
      {name:'Lower Parel / Worli',center:[72.826,19.0],zoom:14,kind:'district'},
      {name:'Andheri / Marol',center:[72.87,19.112],zoom:13.6,kind:'district'},
      {name:'Powai / Vikhroli',center:[72.912,19.117],zoom:13.8,kind:'district'},
      {name:'Goregaon / Malad',center:[72.852,19.17],zoom:13.8,kind:'district'},
      {name:'Bandra / Santacruz',center:[72.836,19.07],zoom:13.8,kind:'district'},
      {name:'South Mumbai (Fort)',center:[72.832,18.93],zoom:14,kind:'district'},
    ]},
] as const satisfies readonly Metro[];
export type MetroName=typeof METROS[number]['name'];
export const METRO_NAMES=METROS.map(metro=>metro.name) as [MetroName,...MetroName[]];
const byLabel=new Map<string,Metro>();
for(const metro of METROS as readonly Metro[])for(const label of [metro.name,...metro.members,...metro.edge])byLabel.set(label.toLocaleLowerCase('en'),metro);
/** The metro a city label belongs to, or undefined for cities outside the supported metros. */
export function metroOf(value:string|null|undefined):Metro|undefined{
  const label=cityLabel(value);return label?byLabel.get(label.toLocaleLowerCase('en')):undefined;
}
// A selected city value names a metro by its name, its id, or the label cityLabel() gives that name ("Delhi NCR" -> "Delhi-NCR").
export const metroByName=(name:string|null|undefined)=>name?(METROS as readonly Metro[]).find(metro=>metro.name===name||metro.id===name||cityLabel(metro.name)===name):undefined;
/** Whether a city label falls in the selected city. Selecting a metro by name (e.g. "Delhi NCR") includes all its member and
 * edge labels (Gurugram, Noida…); selecting a plain city (e.g. "Delhi") stays an exact label match, as before. */
export function inCity(value:string|null|undefined,selected:string|null|undefined):boolean{
  const label=cityLabel(value);if(!label||!selected)return false;
  if(label===selected)return true;const metro=metroByName(selected);
  return !!metro&&metroOf(label)===metro;
}
export const isEdgeOfMetro=(value:string|null|undefined)=>{const label=cityLabel(value),metro=metroOf(label);return !!metro&&!!label&&metro.edge.includes(label);};

/** Where a city or area name points on the map: its metro, and the area preset when it names one (Noida -> Delhi NCR / Noida).
 * A metro's own name or a member city without a preset (Mumbai) resolves to the whole metro. */
export function placeOnMap(value:string|null|undefined):{metro:Metro;area?:MetroArea}|undefined{
  const label=cityLabel(value);if(!label)return undefined;const key=label.toLocaleLowerCase('en');
  for(const metro of METROS as readonly Metro[]){
    const area=metro.areas.find(a=>a.name.toLocaleLowerCase('en')===key||a.cities?.some(c=>cityLabel(c)?.toLocaleLowerCase('en')===key));
    if(area)return {metro,area};
  }
  const metro=metroOf(label)??metroByName(label);return metro?{metro}:undefined;
}
