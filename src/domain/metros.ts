import {cityLabel} from './city-names';

// Metro areas the map and office layer support (owner decisions #88: Delhi NCR and Mumbai MMR join Bengaluru).
// `members` are the city labels that count as the metro; `edge` labels are kept in the metro but flagged as edge-of-city.
// `view` is a UI viewing extent, not an administrative boundary or office evidence. `pinBox` bounds accepted office points.
export interface Metro {
  id:string;name:string;short:string;members:string[];edge:string[];
  view:{center:[number,number];zoom:number;minZoom:number;bounds:[number,number,number,number];landing?:[number,number,number,number]};
  pinBox:{lat:[number,number];lng:[number,number]};
}
export const METROS=[
  {id:'bengaluru',name:'Bengaluru',short:'BLR',members:['Bengaluru'],edge:[],
    // Includes the sourced Bengaluru Rural facility at Varadanahalli.
    view:{center:[77.637,12.971],zoom:12.15,minZoom:10.2,bounds:[77.34,12.695,77.94,13.30],landing:[77.495,12.892,77.779,13.050]},pinBox:{lat:[12.7,13.3],lng:[77.3,77.9]}},
  {id:'delhi-ncr',name:'Delhi NCR',short:'NCR',members:['Delhi NCR','Delhi-NCR','Delhi','New Delhi','Gurugram','Noida','Greater Noida','Ghaziabad','Faridabad'],edge:['Manesar','Sonipat'],
    view:{center:[77.16,28.56],zoom:10.4,minZoom:8.8,bounds:[76.55,28.1,77.8,29.2]},pinBox:{lat:[28.15,29.15],lng:[76.7,77.7]}},
  {id:'mumbai',name:'Mumbai',short:'MMR',members:['Mumbai','Thane','Navi Mumbai'],edge:['Kalyan','Panvel'],
    view:{center:[72.88,19.08],zoom:11,minZoom:9.2,bounds:[72.6,18.75,73.4,19.6]},pinBox:{lat:[18.8,19.5],lng:[72.7,73.3]}},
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
